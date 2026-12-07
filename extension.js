// SPDX-License-Identifier: GPL-2.0-or-later
//
// Window Transparency — GNOME Shell extension.
// Based on transparent-inactive-windows by art.was.here (GPL-2.0-or-later implied
// by the GNOME Shell extension convention; see README for attribution).

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const FULL_OPACITY = 255;

export default class WindowTransparency extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._timeoutId = 0;

        this._focusChangedId = global.display.connect('notify::focus-window',
            () => this._schedule(null));
        this._windowCreatedId = global.display.connect('window-created',
            () => this._schedule(0));
        this._settingsChangedId = this._settings.connect('changed',
            () => this._schedule(0));

        this._apply();
    }

    disable() {
        if (this._timeoutId) {
            GLib.source_remove(this._timeoutId);
            this._timeoutId = 0;
        }

        if (this._focusChangedId) {
            global.display.disconnect(this._focusChangedId);
            this._focusChangedId = 0;
        }
        if (this._windowCreatedId) {
            global.display.disconnect(this._windowCreatedId);
            this._windowCreatedId = 0;
        }
        if (this._settingsChangedId) {
            this._settings.disconnect(this._settingsChangedId);
            this._settingsChangedId = 0;
        }

        for (const window of this._windows())
            this._setOpacity(window, FULL_OPACITY);

        this._settings = null;
    }

    _windows() {
        const windows = [];
        const manager = global.workspace_manager;
        const count = manager.get_n_workspaces();

        for (let i = 0; i < count; i++) {
            const workspace = manager.get_workspace_by_index(i);
            if (!workspace)
                continue;
            for (const window of global.display.get_tab_list(Meta.TabList.NORMAL_ALL, workspace))
                windows.push(window);
        }

        return [...new Set(windows)];
    }

    _schedule(delay) {
        if (this._timeoutId) {
            GLib.source_remove(this._timeoutId);
            this._timeoutId = 0;
        }

        const wait = delay ?? this._settings.get_int('fade-delay');
        if (wait <= 0) {
            this._apply();
            return;
        }

        this._timeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, wait, () => {
            this._timeoutId = 0;
            this._apply();
            return GLib.SOURCE_REMOVE;
        });
    }

    _isExcluded(window) {
        const needleList = this._settings.get_strv('excluded-apps')
            .map(item => item.trim().toLowerCase())
            .filter(item => item.length > 0);

        if (needleList.length === 0)
            return false;

        const haystack = [
            window.get_wm_class() ?? '',
            window.get_wm_class_instance() ?? '',
            window.get_title() ?? '',
        ].join(' ').toLowerCase();

        return needleList.some(needle => haystack.includes(needle));
    }

    _apply() {
        if (!this._settings)
            return;

        const focused = global.display.get_focus_window();
        const percent = Math.max(5, Math.min(100, this._settings.get_int('window-opacity')));
        const faded = Math.round(percent / 100 * FULL_OPACITY);
        const inactiveOnly = this._settings.get_boolean('inactive-only');
        const bypassFullscreen = this._settings.get_boolean('bypass-fullscreen');

        for (const window of this._windows()) {
            let opacity;

            if (bypassFullscreen && window.is_fullscreen())
                opacity = FULL_OPACITY;
            else if (this._isExcluded(window))
                opacity = FULL_OPACITY;
            else if (inactiveOnly && window === focused)
                opacity = FULL_OPACITY;
            else
                opacity = faded;

            this._setOpacity(window, opacity);
        }
    }

    _setOpacity(window, target) {
        const actor = window.get_compositor_private();
        if (!actor)
            return;

        actor.remove_all_transitions();

        const duration = Math.max(0, Math.min(1000, this._settings.get_int('animation-speed')));
        if (duration === 0) {
            actor.set_opacity(target);
            return;
        }

        // Clutter 18 (GNOME 49+) dropped Actor.ease(); PropertyTransition is the
        // supported path. Fall back to an instant change if it ever throws.
        try {
            const transition = new Clutter.PropertyTransition({
                property_name: 'opacity',
                duration,
                progress_mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            });
            transition.set_to(target);
            actor.add_transition('opacity', transition);
        } catch (error) {
            console.warn(`window-transparency: transition failed, setting opacity directly: ${error}`);
            actor.set_opacity(target);
        }
    }
}
