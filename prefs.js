// SPDX-License-Identifier: GPL-2.0-or-later

import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const DOMAIN = 'window-transparency';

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
        const _ = this._translator();

        window.set_default_size(620, 720);
        window.set_search_enabled(true);

        const page = new Adw.PreferencesPage();
        window.add(page);

        const transparency = new Adw.PreferencesGroup({
            title: _('Transparency'),
            description: _('How transparent windows become and how fast they change.'),
        });
        page.add(transparency);

        transparency.add(this._sliderRow(settings, {
            key: 'window-opacity',
            title: _('Opacity'),
            subtitle: _('How transparent a window becomes — 100% is fully opaque'),
            lower: 5,
            upper: 100,
            step: 5,
            unit: '%',
        }));

        transparency.add(this._switchRow(settings, {
            key: 'inactive-only',
            title: _('Only inactive windows'),
            subtitle: _('On: the window you are using stays opaque. Off: every window becomes transparent.'),
        }));

        transparency.add(this._sliderRow(settings, {
            key: 'animation-speed',
            title: _('Fade speed'),
            subtitle: _('How long the transition takes — 0 ms switches instantly'),
            lower: 0,
            upper: 1000,
            step: 50,
            unit: ' ms',
        }));

        transparency.add(this._sliderRow(settings, {
            key: 'fade-delay',
            title: _('Delay before applying'),
            subtitle: _('Wait this long after a focus change — 0 ms reacts immediately'),
            lower: 0,
            upper: 2000,
            step: 50,
            unit: ' ms',
        }));

        const exceptions = new Adw.PreferencesGroup({
            title: _('Exceptions'),
            description: _('Windows that should always stay fully opaque.'),
        });
        page.add(exceptions);

        exceptions.add(this._switchRow(settings, {
            key: 'bypass-fullscreen',
            title: _('Keep fullscreen windows opaque'),
            subtitle: _('Videos, presentations and games stay readable'),
        }));

        exceptions.add(this._excludedRow(settings, _));

        const maintenance = new Adw.PreferencesGroup({title: _('Maintenance')});
        page.add(maintenance);
        maintenance.add(this._resetRow(settings, _));
    }

    // Translations follow the session language (LC_MESSAGES). ExtensionPreferences
    // binds the domain from metadata's gettext-domain; GLib.dgettext is the
    // fallback for shells that only bind the locale dir.
    _translator() {
        return msgid => {
            try {
                if (typeof this.gettext === 'function') {
                    const translated = this.gettext(msgid);
                    if (translated && translated !== msgid)
                        return translated;
                }
            } catch (_error) {
                /* fall through */
            }

            try {
                const translated = GLib.dgettext(DOMAIN, msgid);
                if (translated)
                    return translated;
            } catch (_error) {
                /* fall through */
            }

            return msgid;
        };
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

        return row;
    }

    _switchRow(settings, {key, title, subtitle}) {
        const row = new Adw.SwitchRow({title, subtitle});
        settings.bind(key, row, 'active', Gio.SettingsBindFlags.DEFAULT);
        return row;
    }

    _excludedRow(settings, _) {
        const row = new Adw.EntryRow({
            title: _('Excluded apps'),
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

    _resetRow(settings, _) {
        const row = new Adw.ActionRow({
            title: _('Reset all settings'),
            subtitle: _('Restore every option to its default value'),
        });

        const button = new Gtk.Button({label: _('Reset'), valign: Gtk.Align.CENTER});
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
