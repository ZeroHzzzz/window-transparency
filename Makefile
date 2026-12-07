UUID   := window-transparency@zerohzzzz.github.io
VERSION := 1.0
ZIP    := window-transparency-$(VERSION)-gnome50.zip
DEST   := $(HOME)/.local/share/gnome-shell/extensions/$(UUID)
DOMAIN := window-transparency
LINGUAS := zh_CN

.PHONY: build translations install enable prefs clean uninstall

build: translations
	glib-compile-schemas schemas
	rm -f $(ZIP)
	zip -q -r $(ZIP) . -x '*.git*' '$(ZIP)' 'tools/*'
	@echo "built $(ZIP)"
	@unzip -l $(ZIP) | tail -3

translations:
	@for lang in $(LINGUAS); do \
	  mkdir -p locale/$$lang/LC_MESSAGES; \
	  python3 tools/compile-mo.py po/$$lang.po locale/$$lang/LC_MESSAGES/$(DOMAIN).mo; \
	done

install: build
	mkdir -p $(DEST)
	cp -r metadata.json extension.js prefs.js schemas README.md LICENSE locale $(DEST)/
	glib-compile-schemas $(DEST)/schemas
	@echo "installed to $(DEST) — log out and back in on Wayland"

enable:
	gnome-extensions enable $(UUID)

prefs:
	gnome-extensions prefs $(UUID)

uninstall:
	-gnome-extensions disable $(UUID)
	rm -rf $(DEST)

clean:
	rm -f $(ZIP)
	rm -rf locale
	rm -f schemas/gschemas.compiled
