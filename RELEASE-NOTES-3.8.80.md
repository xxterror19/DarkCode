## Two doors into the engine, and one of them is yours

### The first run asks before it spends four minutes of your line

The bootstrap had exactly one way to get the 143 MB archive: pull it from the release. On a bad
line that is four minutes of screen sitting at 2 %. On a phone that already has the file on its SD
card it is four minutes of nothing.

The progress sheet now carries two buttons:

| | |
|---|---|
| **descargar** | the release URL, with range resume and five attempts |
| **importar** | the system document picker, into exactly the path the download would have used |

The fork is drawn inside that sheet, not over it. It is already the app's own full-screen surface —
rain, accent, monospace stats — and a platform dialog on top of it was two kinds of chrome for one
question. Same rounded shapes, same green, same sheet.

Both answers end in the same installer. An imported file still goes through the CRC pass over every
entry, the unpack, the mirror into app-private storage and the executable bits — unproven bytes
never reach the launcher. The picker opens on `Download` rather than Recents, and carries
`EXTRA_LOCAL_ONLY`, because a cloud provider answers a 143 MB read with a stream that dies halfway
through.

### The gate is at the choke point, not at a worker

The previous build put the ask in the bootstrap runnable. It did not fire, because that runnable is
not the only door: `ServerManager` starts `BundledServer` from the engine service as well, and both
of them call `Payload.ensure`. A guard on one caller is not a guard.

`FirstRun.gate(context)` is now the first statement inside `Payload.ensureLocked`, past the
already-installed check:

- every transfer in the app funnels through that lock — `BundledServer`, the engine service and
  the retry button;
- it waits on a condition, not on a sleep loop, and is released by the answer the instant it lands;
- a timeout is a controlled failure with a message, not a download that opens anyway;
- the dialog itself is posted from `Boot.firstRun`, which runs on every cold start before any
  component can ask for the engine.

Worker threads only. The UI thread never blocks on the gate.

### What was wrong with the icon, again

Restated here because it took three builds: 3.8.72 shipped two files under one resource name,
`aapt2 dump resources` proved the 267 783-byte PNG was the one `0x7f020004` pointed at, and 3.8.74
removed the PNG and redrew the vector nobody was reading. The raster is back byte for byte and the
ghost file is gone.

### Published APK

| | |
|---|---|
| Version | 3.8.80 |
| Version code | 185 |
| Size | 15 670 078 bytes |
| SHA-256 | `de48a43e9ab42eabf6223c15a2b8d226c8731fb6b6f1a2fc7c2a98042a886876` |
| Engine | OpenCode Infinite v2.66.0, `aarch64-linux-android` |
| git | 2.47.3 (Alpine v3.21, musl) |

### Everything from 3.8.78 stays

Permission batch before the transfer (`Grants.await`, storage on API 23–29, notifications on 33+),
`Net.lastIp` in the shade instead of the engine's stale copy, `Rotate` firing the service
`refresh` the instant an address is published, the 16 KB proxy buffers with the engine-boot retry,
and the splash without a centred glyph.
