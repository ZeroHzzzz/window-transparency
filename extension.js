// SPDX-License-Identifier: GPL-2.0-or-later
//
// Window Transparency for GNOME Shell.
// Copyright (C) 2026 ZeroHzzzz

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const OPAQUE = 255;
const MIN_PERCENT = 5;
const MAX_PERCENT = 100;
const MAX_FADE_MS = 1000;
const MAX_DELAY_MS = 2000;

export default class WindowTransparencyExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._timerId = 0;
        this._connections = [
            [global.display, global.display.connect('notify::focus-window',
                () => this._schedule(null))],
            [global.display, global.display.connect('window-created',
                () => this._schedule(0))],
            [this._settings, this._settings.connect('changed',
                () => this._schedule(0))],
        ];

        this._refresh();
    }

    disable() {
        this._cancelTimer();

        for (const [object, id] of this._connections)
            object.disconnect(id);
        this._connections = [];

        for (const actor of this._transparentActors())
            actor.set_opacity(OPAQUE);

        this._settings = null;
    }

    // Every top-level window the compositor owns, minus shells and docks.
    // Going through the actor list keeps the actor we need to paint.
    _transparentActors() {
        const actors = [];

        for (const actor of global.get_window_actors()) {
            const window = actor.meta_window;
            if (!window)
                continue;

            const type = window.get_window_type();
            if (type !== Meta.WindowType.NORMAL && type !== Meta.WindowType.MODAL_DIALOG)
                continue;

            actors.push(actor);
        }

        return actors;
    }

    _schedule(delay) {
        this._cancelTimer();

        const wait = delay ?? this._settings.get_int('fade-delay');
        if (wait <= 0) {
            this._refresh();
            return;
        }

        this._timerId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, Math.min(wait, MAX_DELAY_MS), () => {
            this._timerId = 0;
            this._refresh();
            return GLib.SOURCE_REMOVE;
        });
    }

    _cancelTimer() {
        if (!this._timerId)
            return;

        GLib.source_remove(this._timerId);
        this._timerId = 0;
    }

    _isExcluded(window, needles) {
        if (needles.length === 0)
            return false;

        const haystack = [
            window.get_wm_class() ?? '',
            window.get_wm_class_instance() ?? '',
            window.get_title() ?? '',
        ].join(' ').toLowerCase();

        return needles.some(needle => haystack.includes(needle));
    }

    _refresh() {
        if (!this._settings)
            return;

        const percent = Math.min(MAX_PERCENT, Math.max(MIN_PERCENT,
            this._settings.get_int('window-opacity')));
        const faded = Math.round(percent * OPAQUE / 100);
        const inactiveOnly = this._settings.get_boolean('inactive-only');
        const skipFullscreen = this._settings.get_boolean('bypass-fullscreen');
        const excluded = this._settings.get_strv('excluded-apps')
            .map(needle => needle.trim().toLowerCase())
            .filter(needle => needle.length > 0);
        const focused = global.display.get_focus_window();

        for (const actor of this._transparentActors()) {
            const window = actor.meta_window;
            let opacity = faded;

            if (skipFullscreen && window.is_fullscreen())
                opacity = OPAQUE;
            else if (this._isExcluded(window, excluded))
                opacity = OPAQUE;
            else if (inactiveOnly && window === focused)
                opacity = OPAQUE;

            this._paint(actor, opacity);
        }
    }

    _paint(actor, target) {
        actor.remove_all_transitions();

        const duration = Math.min(MAX_FADE_MS, Math.max(0,
            this._settings.get_int('animation-speed')));

        if (duration === 0) {
            actor.set_opacity(target);
            return;
        }

        // Clutter 18 (GNOME 49+) removed Actor.ease(); transitions are the
        // supported way to animate a property now.
        try {
            const transition = new Clutter.PropertyTransition({
                property_name: 'opacity',
                duration,
                progress_mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            });
            transition.set_to(target);
            actor.add_transition('opacity', transition);
        } catch (error) {
            console.warn(`window-transparency: transition failed, painting directly (${error})`);
            actor.set_opacity(target);
        }
    }
}
