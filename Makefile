UUID   := window-transparency@zerohzzzz.github.io
VERSION := 1.0
ZIP    := window-transparency-$(VERSION)-gnome50.zip
DEST   := $(HOME)/.local/share/gnome-shell/extensions/$(UUID)

.PHONY: build install enable prefs clean uninstall

build:
	glib-compile-schemas schemas
	rm -f $(ZIP)
	zip -q -r $(ZIP) . -x '*.git*' '$(ZIP)'
	@echo "built $(ZIP)"
	@unzip -l $(ZIP) | tail -3

install: build
	mkdir -p $(DEST)
	cp -r metadata.json extension.js prefs.js schemas README.md LICENSE $(DEST)/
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
	rm -f schemas/gschemas.compiled
