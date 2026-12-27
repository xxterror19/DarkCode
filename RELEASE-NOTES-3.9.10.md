# DarkCode Infinite 3.9.10

**The engine moves to upstream main `06f7b994` (plugin v0.8.0). A blocked Auto now says so and
keeps its saved route instead of reconnecting a dead one, Auto tries the saved route first once
per route, recent status notes survive a restart, and WARP reads the live listener on 40001 as
the tie-breaker after a restart. New IP stops burning 40 s when Cloudflare is cooling down
registrations: the native reply is read, the poll is cut, the snapshot goes back and the toast
says 429.**

Build 203. Same signing certificate, installs over 3.9.9, keeps sessions, settings, downloaded
engine. `libinfinite.so` is rebuilt and `Rotate.java` (`ok` layer, R8'd into `classes2.dex`) is
updated; the smali half and the manifest are untouched.

## What changed

### Engine (Rust, upstream `06f7b994` / plugin v0.8.0)

- **Fail-closed Auto is visible and sticky**
  - `State.auto_blocked` with `set_auto_blocked` / `auto_blocked`: set when the fail-closed branch
    of `auto_next` leaves Auto with no route, cleared by a working result (`remember_result` on
    `ok`), by a manual `switch_mode`, by `set_auto_route(false)` and by turning `failClosed` off.
  - The fail-closed branch keeps the current route saved and marks `auto_blocked` instead of
    reconnecting the dead route; the gate tunnels are dropped and the egress epoch is bumped.
- **Auto tries the saved route first, once each**
  - `auto_route_plan(preferred)` puts the saved route at the head of `AUTO_ORDER` and visits every
    route exactly once (new test `auto_route_plan_tries_the_saved_route_first_once`).
  - `auto_connect_preferring(preferred, startup)` gives each route a single attempt; `prepare_mode`
    spawns `auto_at_startup` when Auto has a saved route.
  - `auto_status` records "Auto: checking X…" and "Auto: X active" notes.
- **Status notes survive a restart**
  - Recent notes are persisted to `state_dir/recent-status.json` (`ensure_notes_loaded`,
    `save_notes`), with `status_note` / `format_age` and log tails carrying the file age.
  - `check_ip` reports WARP down from `warp::warp_live_port()`.
- **WARP reads the live listener**
  - `warp_builtin_live` / `warp_live_port`: after a restart the in-memory `warp_tunnel` flag is
    false even when the bundled wireproxy is still listening on 40001, so the listener decides.
  - `warp_status_connected` requires a real `Connected` line (`Status update: Connected` or
    `Connected`), not a substring match.
  - `should_warp_direct` is rebuilt on `WarpEngineChoice` / `warp_engine_choice`, which never
    silently swaps an explicit engine and remembers `warpStable`'s built-in preference; `trace_warp`
    and `remember_client_mode` use the new helpers.

### Android patches over the new tree

The three-way merge had zero conflicts on both files that moved upstream, `engine/mod.rs` and
`engine/warp.rs`; the Android patches were carried over untouched (`shout`, `AUTO_ORDER`,
`rotate_until_answer` without the CLI gate, `Saved.dead` / `is_dead` / `mark_dead`,
`warp_tunnel_path` / `libwireproxy.so`, `kill_lingering` over `/proc`, `endpoint_candidates`
literal, `sidecar()`). `engine/probe.rs`, `watch.rs`, `warp_direct.rs`, `host.rs`, `lib.rs`,
`providers.rs`, `secret_vault.rs`, `engine/urnetwork.rs`, `engine/net.rs` and `infinite-tokens`
did not move in this range and kept their patches byte for byte. The plugin GUI's usage dashboard
and update notes live in `plugin/` upstream and are not part of this app. `PATCHES.md` records the
new baseline.

### Rotation stops waiting on a refused registration (HTTP 429)

- **Java (`ok.Rotate`)**: `call("{\"action\":\"new_ip\"}")` now returns a `Call` handle whose reply
  is kept by the engine thread instead of thrown away. `waitForChange` checks `pending.rateLimited()`
  before each poll and breaks at once; after the wait, a `rateLimited` reply goes to `rateLimited()`,
  which restores the `WarpReset` snapshot, pins the endpoint again, records the timing line with
  `probe=0ms`, and returns `Result(before, true, note)`. The sheet toasts the cooldown
  (`Cloudflare rechaza registros nuevos (HTTP 429) durante ~N min. La ruta sigue en la IP actual.`)
  instead of "no cambió, vuelve a intentar". A real rotation that lands on the same IP still says
  the same thing as before.
- **Engine (`engine/warp.rs`)**: every `rateLimited` branch of `new_warp_registration_cancellable`
  and the non-direct fallback now calls `shout("warp registration cooling down: …")`, so
  `logcat -s infinite` names the cooldown that used to be silent.
- Before this: with a live sidecar on 40001 and `REG_BLOCKED_UNTIL` set, `new_ip` returned
  `ok:false, rateLimited:true` immediately, the tunnel stayed up on the old exit, and the Java
  side polled 22 × ~1.8 s (~40 s) before reporting the unchanged IP as a timed-out rotation.

### Untouched

The smali half and the manifest are untouched (the 3.9.8/3.9.9 app-layer changes stay in); the
`ok` Java sources changed only in `Rotate.java`. The engine zip and `MANIFEST.json` are unchanged,
`targetSdk` stays 28, same signing certificate.

## Files

```
crates/infinite-core/src/engine/mod.rs      upstream 0.8.0 merge (auto_blocked, auto_route_plan, auto_connect_preferring, auto_at_startup, notes persistence, warp_live_port in check_ip)
crates/infinite-core/src/engine/warp.rs     upstream 0.8.0 merge (warp_builtin_live / warp_live_port, warp_status_connected, WarpEngineChoice / warp_engine_choice, should_warp_direct rewrite) + shout on rateLimited cooldown
apk-work/extra/src/com/morgan/infinite/ok/Rotate.java   Call handle, waitForChange rate-limit break, rateLimited() restore + note, cooldownMinutes
apktool-lite/lib/arm64-v8a/libinfinite.so   rebuilt
PATCHES.md                                  baseline bumped to 06f7b994 (plugin v0.8.0)
```

## Build

```
build.ps1 -Version 3.9.10 -Code 203
APK 15747902 bytes  sha256 a3409dedc2fd33b10d9cd00017b3bfc4717d1355d5bbe90aa6f3e97ef45fd28c
Signer #1 certificate SHA-256 digest: 51b364ace84452d672f4a659889b47319cb6c9c30ccf6565f217f5db2d44b995
libinfinite.so 4390392 bytes  sha256 eb3d772e8746da199b5159907f45479dac0615c9d8692ce2117c86bf2e55ec73
```
