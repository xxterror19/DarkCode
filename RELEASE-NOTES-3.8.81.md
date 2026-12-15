## The release the banner was built for

3.8.80 added the update check and the banner. This is the release it points at.

Same build as 3.8.80 apart from `versionName` and `versionCode`: no code changed between them. It
exists so the watcher, the banner, the installer sheet and the download path can be exercised end
to end against a real tag, and so the version that ships next has somewhere to land.

### What 3.8.80 already does, restated

`Update.watch(context)` runs from `Boot.firstRun`, on its own thread, once every four hours. It
reads `releases/latest`, compares the tag against the installed `versionName`, and writes what it
finds into `infinite.update.tag` / `.url` / `.asset` / `.size`. No screen, no toast, no wake lock.

`Skin` reads that box on every `onPageFinished` and draws the banner into the document body:

- its own stacking context at `2147483000`, its own font stack, its own palette — it inherits
  nothing from the page and an upstream restyle cannot break it;
- gradient hairline border, radial glass card, a pulsing cyan dot on the `actualización disponible`
  label, `v3.8.81` in violet, two buttons;
- `actualizar` calls `window.ocUpdate.open()` — a `@JavascriptInterface` bound to the activity —
  which runs the same sheet the menu uses: re-reads the feed, shows the size, downloads with a
  progress line, hands the file to the system installer through `ApkProvider`;
- `ahora no` writes the version to `localStorage`, so the banner stays down for that tag across
  reloads without another prefs write;
- a warm start repaints through `Skin.refresh()`, so a page that is already open when the watcher
  lands gets the banner without being reloaded.

The watcher is silent on failure. A phone with no route boots exactly as it did before.

### Published APK

| | |
|---|---|
| Version | 3.8.81 |
| Version code | 186 |
| Size | 15 674 174 bytes |
| SHA-256 | `ca12d578c6b3724dddb6fb03eb9fa534d3150055acd346ef720168bba95e5b67` |
| Engine | OpenCode Infinite v2.66.0, `aarch64-linux-android` |
| git | 2.47.3 (Alpine v3.21, musl) |

### Everything from 3.8.80 stays

The first-run fork drawn inside the progress sheet (`descargar` / `importar`, picker pinned to
`Download` with `EXTRA_LOCAL_ONLY`), the gate at `Payload.ensureLocked`, the permission batch before
the transfer, the raster icon byte for byte, and `Net.lastIp` in the shade.
