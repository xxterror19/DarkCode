## A splash that paints instantly, a proxy that waits, and an icon without a bitmap

Three things got measured on the phone before anything was touched, and all three changed.

### Cold start: 2.0 s of black, now 1.1 s of logo

`am start -W` on 3.8.73 reported `TotalTime=1978…2468 ms`. The window background was a flat
`#0b0f14`, so the first frame the launcher handed over was an empty dark rectangle and the app only
looked alive once the activity had inflated the WebView.

`windowBackground` is now a `layer-list`: a vertical gradient with the launcher glyph centred on it.
The launch window paints that the instant the task is created, before a single view exists, so the
brand is on screen while the engine boots behind it.

```
3.8.73   2468 ms / 1978 ms / 2006 ms
3.8.74   1615 ms / 1085 ms / 1092 ms
```

Same device, same `am force-stop` before each run, three runs each.

### The proxy was killing its own first page load

`Proxy` forwards `127.0.0.1:4098` to the engine on `4100`. The engine is a separate process that
takes seconds to come up, and the WebView starts dialling the proxy before it exists. A bare
`connect()` to a closed port answers `ECONNREFUSED` in about a millisecond, so the page got a dead
socket, painted its connection error and had to be reloaded — and every one of those attempts
printed a full Java stack trace.

Now the upstream dial waits out the boot window: 40 ms doubling to 250 ms, capped at 12 s, and only
inside the 25 s that opens when the proxy binds. Outside it the engine is either up (first connect
wins, no wait) or genuinely stopped, and failing fast is correct again. Failures log one line, not a
trace.

```
before   14 × "ocproxy: handle" + ConnectException stack traces per boot
after     0
```

### Buffered sockets

`readHead()` walked the request head one `read()` syscall per byte, on an unbuffered
`Socket.getInputStream()`. The page opens dozens of requests before it paints, so that was tens of
thousands of syscalls on the critical path. Both sides are now wrapped in 16 KB
`BufferedInputStream` / `BufferedOutputStream`.

### The icon lost its bitmap

`ic_launcher_foreground.png` was 267 783 bytes — a raster of two strokes. It is now a vector: the
same `>` and `_`, drawn as a wide low-alpha pass, a bright stroke on top and a thin highlight, which
gives the neon glow without a filter and without a density bucket. Sharp at every size, and the APK
dropped from 15 665 998 to 15 399 742 bytes — 266 256 less, all of it that PNG.

The pre-26 icon in `mipmap-anydpi` got the same treatment, so both paths agree.

### The page got a skin

`Skin.java` is armed from `onPageFinished` next to `Keep.arm`. It adds one `<style id="oc-skin">`
that only touches what the theme tokens cannot reach: scrollbar width and colour, selection colour,
`-webkit-tap-highlight-color` (the blue flash on every tap), the focus ring, and the radius on code
blocks and images. No layout property is set, so an upstream restyle cannot fight it.

### Published APK

| | |
|---|---|
| Version | 3.8.74 |
| Version code | 179 |
| Size | 15 399 742 bytes |
| SHA-256 | `986fe639dd7efee4d782b5b3d4ed0b8c627a54bbc858be0c1d68f23ee38514b2` |
| Engine | OpenCode Infinite v2.66.0, `aarch64-linux-android` |
| git | 2.47.3 (Alpine v3.21, musl) |
