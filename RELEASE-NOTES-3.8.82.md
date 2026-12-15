## The updater lives in the card

The banner that announces a new version now carries the whole update: the transfer, the bar, the
install button, and its own removal. Nothing opens a second surface, and nothing survives the
install.

### What changed

**One surface.** `actualizar` used to open a sheet, and the sheet opened another sheet with a
progress line. That is three taps and two kinds of chrome for a 15 MB file. The card itself is now
the state machine: tap once and the bar fills where the copy was.

**The bar is real.** `Update` streams the APK to app-private storage and publishes
`update.phase` / `.pct` / `.got` to prefs every 250 ms. The page polls `/__oc/progress` on the same
loopback socket the app already proxies and repaints only what changed — percentage, megabytes,
the gradient fill. The rail glows while bytes are moving and stops when they are not.

**`instalar` is the same button.** When the file is whole the label, the copy and the handler
switch. No dialog to confirm, no download sheet to dismiss, no trip through the menu.

**And then it goes away.** `pending()` compares the offered tag against the version actually
installed, so the card cannot outlive its own answer. It is also silenced the moment the installer
takes the file, which means backing out of the system installer does not bring it back. Before
this, the offer sat there until the next feed read — up to four hours of a banner advertising the
version you were already running.

**Read from the feed, not from a stale box.** The menu entry (`Buscar actualización`) re-reads
`releases/latest`, writes the tag, and rolls straight into the transfer, so both entry points end
in the same place.

### Published APK

| | |
|---|---|
| Version | 3.8.82 |
| Version code | 187 |
| Size | 15 674 174 bytes |
| SHA-256 | `9cdc3abe92006adacd067e9e3c15cddcf6e61a3bbc6bd3157175c7b4a0f436ef` |
| Engine | OpenCode Infinite v2.66.0, `aarch64-linux-android` |
| git | 2.47.3 (Alpine v3.21, musl) |

### Everything before it stays

The first-run fork drawn inside the progress sheet (`descargar` / `importar`, picker pinned to
`Download` with `EXTRA_LOCAL_ONLY`), the gate at `Payload.ensureLocked`, the permission batch
before the transfer, the raster icon byte for byte, and `Net.lastIp` in the shade.

### Upgrading

3.8.80 and 3.8.81 carry the same updater, so the chain works from either: the card offers this
build, `actualizar` fills the bar in place, `instalar` hands the file to the system installer, and
the card is gone when the app comes back.
