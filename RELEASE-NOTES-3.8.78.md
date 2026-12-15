## Permissions before the transfer, and the icon the app actually had

### The download now waits for its grants

The bootstrap started the transfer first and let the permission prompts arrive whenever the
activity got around to them. On this device that meant the progress sheet opened a download into a
directory it could not write to, sat at 2 %, and failed — with `POST_NOTIFICATIONS` never
requested at all, so the service that reports on the download had no channel and the shade stayed
silent.

`Grants.await(activity)` is now called at the top of the bootstrap worker, before
`BundledServer.start` and therefore before `Payload.ensure`:

- collects what is actually missing — `READ`/`WRITE_EXTERNAL_STORAGE` on API 23–29, where ColorOS
  grants them as two separate switches, and `POST_NOTIFICATIONS` on API 33+;
- posts one batch request and blocks the worker until the dialog is answered;
- releases on `onRequestPermissionsResult`, on grant, or after 180 s, so a phone left face-down
  still boots;
- a refusal is not retried: Android stops showing the dialog after the second one, and a loop there
  would only stall the download behind a screen that never appears.

`Payload` already sets the executable bit on every `.so` it mirrors into app-private storage, so
the extraction was never the part that failed.

### The icon was the raster all along

3.8.72 and 3.8.73 shipped **two** files under one resource name:

```
res/drawable/ic_launcher_foreground.png   267 783 B   <- what 0x7f020004 points at
res/drawable/ic_launcher_foreground.xml     1 000 B   <- dead bytes
```

`aapt2 dump resources` on the shipped APK proved the PNG was live. 3.8.74 removed the PNG and
redrew the vector, which is what put a green `>` on the launcher: the wrong file winning by
default. The raster is back byte for byte — `65804f0d79e8f99e…` — and the ghost is deleted, so the
resource has nowhere else to fall.

The launch window lost its centred glyph too: a 512 px raster with no density bucket has an
intrinsic size of 512 dp and would have covered the screen. It is the gradient plus a violet
radial glow now.

### The shade keeps the address the app measured

`EngineService.notifyEngine` read the address out of the engine's own status, which the engine
measures on its own socket and which goes stale the moment the route rotates. It prefers
`Net.lastIp` — the value the chip paints — and `Rotate` fires the service's `"refresh"` action the
instant it publishes, instead of waiting out a 300 s reserve.

### Published APK

| | |
|---|---|
| Version | 3.8.78 |
| Version code | 183 |
| Size | 15 670 078 bytes |
| SHA-256 | `d3a7afb4622d061542d85dd4d8daf7c3ae019aa5bc0f233d65c202b3e7a7e733` |
| Engine | OpenCode Infinite v2.66.0, `aarch64-linux-android` |
| git | 2.47.3 (Alpine v3.21, musl) |
