// SPDX-License-Identifier: GPL-2.0-or-later

import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const KEYS = [
    'window-opacity',
    'inactive-only',
    'animation-speed',
    'fade-delay',
    'bypass-fullscreen',
    'excluded-apps',
];

export default class WindowTransparencyPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        window.set_default_size(620, 720);
        window.set_search_enabled(true);

        const page = new Adw.PreferencesPage();
        window.add(page);

        const appearance = new Adw.PreferencesGroup({
            title: 'Transparency',
            description: 'How transparent windows become and how fast they change.',
        });
        page.add(appearance);

        appearance.add(this._sliderRow(settings, {
            key: 'window-opacity',
            title: 'Opacity',
            subtitle: 'How transparent a window becomes — 100% is fully opaque',
            lower: 5,
            upper: 100,
            step: 5,
            unit: '%',
        }));

        appearance.add(this._switchRow(settings, {
            key: 'inactive-only',
            title: 'Only inactive windows',
            subtitle: 'On: the window you are using stays opaque. Off: every window becomes transparent.',
        }));

        appearance.add(this._sliderRow(settings, {
            key: 'animation-speed',
            title: 'Fade speed',
            subtitle: 'How long the transition takes — 0 ms switches instantly',
            lower: 0,
            upper: 1000,
            step: 50,
            unit: ' ms',
        }));

        appearance.add(this._sliderRow(settings, {
            key: 'fade-delay',
            title: 'Delay before applying',
            subtitle: 'Wait this long after a focus change — 0 ms reacts immediately',
            lower: 0,
            upper: 2000,
            step: 50,
            unit: ' ms',
        }));

        const exceptions = new Adw.PreferencesGroup({
            title: 'Exceptions',
            description: 'Windows that should always stay fully opaque.',
        });
        page.add(exceptions);

        exceptions.add(this._switchRow(settings, {
            key: 'bypass-fullscreen',
            title: 'Keep fullscreen windows opaque',
            subtitle: 'Videos, presentations and games stay readable',
        }));

        exceptions.add(this._excludedRow(settings));

        const about = new Adw.PreferencesGroup({title: 'Maintenance'});
        page.add(about);
        about.add(this._resetRow(settings));

        window._settings = settings;
        window.connect('close-request', () => {
            window._settings = null;
            return false;
        });
    }

    _sliderRow(settings, {key, title, subtitle, lower, upper, step, unit}) {
        const row = new Adw.ActionRow({title, subtitle});

        const scale = Gtk.Scale.new_with_range(Gtk.Orientation.HORIZONTAL, lower, upper, step);
        scale.set_hexpand(true);
        scale.set_size_request(240, -1);
        scale.set_draw_value(false);
        scale.set_value(settings.get_int(key));

        const value = new Gtk.Label({
            label: `${settings.get_int(key)}${unit}`,
            xalign: 1,
            width_chars: 6,
        });
        value.add_css_class('dim-label');

        const box = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            spacing: 12,
            valign: Gtk.Align.CENTER,
        });
        box.append(scale);
        box.append(value);
        row.add_suffix(box);

        scale.connect('value-changed', () => {
            const next = Math.round(scale.get_value());
            value.set_label(`${next}${unit}`);
            if (settings.get_int(key) !== next)
                settings.set_int(key, next);
        });

        const sync = () => {
            const current = settings.get_int(key);
            if (Math.round(scale.get_value()) !== current)
                scale.set_value(current);
            value.set_label(`${current}${unit}`);
        };
        settings.connect(`changed::${key}`, sync);
        row._sync = sync;

        return row;
    }

    _switchRow(settings, {key, title, subtitle}) {
        const row = new Adw.SwitchRow({title, subtitle});
        settings.bind(key, row, 'active', Gio.SettingsBindFlags.DEFAULT);
        return row;
    }

    _excludedRow(settings) {
        const row = new Adw.EntryRow({
            title: 'Excluded apps',
            show_apply_button: true,
        });
        row.set_text(settings.get_strv('excluded-apps').join(', '));

        let syncing = false;

        const commit = () => {
            if (syncing)
                return;
            const next = row.get_text()
                .split(',')
                .map(item => item.trim())
                .filter(item => item.length > 0);
            settings.set_strv('excluded-apps', next);
        };

        row.connect('apply', commit);
        row.connect('changed', commit);

        settings.connect('changed::excluded-apps', () => {
            const current = settings.get_strv('excluded-apps').join(', ');
            if (row.get_text() === current)
                return;
            syncing = true;
            row.set_text(current);
            syncing = false;
        });

        return row;
    }

    _resetRow(settings) {
        const row = new Adw.ActionRow({
            title: 'Reset all settings',
            subtitle: 'Restore every option to its default value',
        });

        const button = new Gtk.Button({label: 'Reset', valign: Gtk.Align.CENTER});
        button.add_css_class('destructive-action');
        button.connect('clicked', () => {
            for (const key of KEYS)
                settings.reset(key);
        });

        row.add_suffix(button);
        row.activatable_widget = button;
        return row;
    }
}
