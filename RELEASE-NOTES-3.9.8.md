# DarkCode Infinite 3.9.8

**The window draws before the disk work starts, and leaving through Back, Home or Recents no
longer tears the session down. The engine service survives the swipe and is woken again by an
alarm.**

Build 201. Same signing certificate, installs over 3.9.7, keeps sessions, settings, downloaded
engine. The changes live in the app layer only (Java, smali, manifest); `libinfinite.so`, the
engine zip and `MANIFEST.json` are unchanged.

## What changed

### Boot (Java)

- `Boot.firstRun` used to do every disk job on the UI thread before the window could draw: proxy
  bind, WARP tuning, tunnel install, shim write plus a `chmod` fork, git unpack and the web cache
  wipe. Now only the three cheap, order-sensitive steps stay synchronous (`Guard.verify`,
  `sidecarPort`, `seedPassword`); the disk half runs on one daemon worker `ocboot-prep`
  (`Proxy.start`, `WarpTune.tune`, `Tunnel.install`, `Shim.install`, `Git.install`,
  `wipeWebCaches`).
- `Boot.awaitPrep(ctx)` gates every engine door: `EngineHost.ensure` waits up to 20 s for
  `ocboot-prep` before touching the files, so the activity, the sticky service and a boot receiver
  waking without a window all wait on the same worker and no reader sees a half-written file. If
  `Guard.verify` fails the prep stays blocked and `awaitPrep` returns immediately.
- `Boot.deferred` (`Paths.adoptOldPayload`) moved off the main thread to its own daemon
  `ocboot-adopt`.
- `Shim.install` skips the `/system/bin/chmod` spawn when the script was just written and is
  already executable; the app-private mode survives launches, so the fork only happens on a fresh
  write or a lost bit.

### Background (smali + manifest)

- `MainActivity.onDestroy` uses `ExecutorService.shutdown()` instead of `shutdownNow()`, so a
  teardown no longer interrupts an in-flight `BundledServer.start` or engine call. It also calls
  the new `Progress.detach(activity)`: the old dialog is closed and its reference dropped, so the
  recreated activity's `Progress.attach` builds a fresh one around the live snapshot instead of
  finding `current != null` with a stale dialog.
- `MainActivity` is `launchMode="singleTop"` and keeps the activity across configuration changes:
  `configChanges` covers keyboard, keyboardHidden, navigation, orientation, screenLayout, uiMode,
  screenSize, smallestScreenSize, density, fontScale and layoutDirection. `onNewIntent` sets the
  new intent and replays `applyLaunchIntent`.
- `EngineService.onTaskRemoved` arms a one-shot wake-up 2 s out:
  `AlarmManager.setAndAllowWhileIdle(ELAPSED_REALTIME_WAKEUP, now + 2000, PendingIntent ->
  BootReceiver, action com.morgan.infinite.RESTART)`. `BootReceiver` now handles
  `com.morgan.infinite.RESTART` alongside `BOOT_COMPLETED` and `MY_PACKAGE_REPLACED` and starts
  `EngineService` as a foreground service.
- `rules.pro` keeps `com.morgan.infinite.ok.Progress` so R8 does not strip the detach path.

### Untouched

`libinfinite.so` is byte-identical to 3.9.7 (4 411 768 bytes). No Rust source changed, the engine
zip and `MANIFEST.json` are unchanged, `targetSdk` stays 28, same signing certificate.

## Files

```
extra/src/com/morgan/infinite/ok/Boot.java       firstRun split, ocboot-prep worker, awaitPrep, async adopt
extra/src/com/morgan/infinite/ok/Progress.java   detach(activity) closes and drops the stale dialog
extra/src/com/morgan/infinite/ok/Shim.java       chmod only when the script is fresh or not executable
extra/rules.pro                                  keep Progress
smali2/com/morgan/infinite/EngineHost.smali      ensure waits on Boot.awaitPrep
smali2/com/morgan/infinite/MainActivity.smali    onDestroy shutdown + detach, onNewIntent
smali2/com/morgan/infinite/EngineService.smali   onTaskRemoved alarm -> BootReceiver RESTART
smali2/com/morgan/infinite/BootReceiver.smali    accepts com.morgan.infinite.RESTART
apktool-lite/AndroidManifest.xml                 singleTop, widened configChanges
```

## Build

```
build.ps1 -Version 3.9.8 -Code 201
APK 15760190 bytes  sha256 06730767a32e6efdd23608c791be1bd2f2022344376f3a328759a52fd72a830e
Signer #1 certificate SHA-256 digest: 51b364ace84452d672f4a659889b47319cb6c9c30ccf6565f217f5db2d44b995
libinfinite.so 4411768 bytes  sha256 1e4b7db96551d2ad7a6b7610b31500ee300ad7b78cb46baebdda6fcc793e44dd
```
