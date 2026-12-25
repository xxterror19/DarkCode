# DarkCode Infinite 3.9.6

**The engine absorbs upstream plugin v0.6.1: Stop is a latch instead of a race, pending work is
purged when a turn is stopped, watches survive behind a generation guard, an unreadable token
store is quarantined instead of overwritten, and a resume that hits the limit on a fresh address
compacts the session before trying again. The app gets a switch for that compact, and the address
history stops counting the same WARP address as a new rotation every time it comes back.**

Build 199. Same signing certificate, installs over 3.9.5, keeps sessions, settings, downloaded
engine. Java changes are additive: one new class (`Plugin`), one switch in **Ruta**, one switch in
**Plugins y skills**, and the History header now separates rotations from unique addresses.

## What changed

Upstream main `2d43de90` (plugin v0.6.1) merged into the Android engine tree from its `f7f1fa09`
base, zero conflicts. The Android patches in `PATCHES.md` are re-applied on top: tunnel paths and
flat `lib/arm64-v8a` lookup, `/proc` walk for `kill_lingering`, `shout()` to logcat,
literal-only `endpoint_candidates`, `AUTO_ORDER = ["WARP"]`, no CLI gate in
`rotate_until_answer_from`, `sidecar()` getter, `apply_env_file()` and the `set_env` action. The
Android `secret_vault.rs` backend is carried untouched.

### Engine (upstream `2d43de90`)

- `engine/probe.rs` (+441): `maybe_compact_before_resume`, `CompactPolicy`, `session_needs_compact`
  and `barren_resume_hit_limit`. When a resume on a new address reports the limit within the first
  message, the session is compacted once (`POST /api/session/<id>/compact`, cooldown per session)
  before the next resume instead of burning the fresh address on the same bloated context. The
  policy reads `OPENCODE_INFINITE_COMPACT_TOKENS`: absent or non-numeric compacts any uncompacted
  context, a number is the minimum token count, `0` turns it off.
- `engine/mod.rs` (+385): stop generation and latch so a Stop issued while a turn is starting
  cannot be lost, pending input purged when a turn is stopped, active-session and cleanup checks
  fail closed, credential and routing updates synchronised.
- `watch.rs` (+865): async results carry a generation and are dropped if the watch moved on,
  stopped turns purge their pending work, stores are quarantined rather than reset, and the
  limit-recovery hook is routed through the existing scheduler.
- `infinite-tokens/src/lib.rs` (+640): an unreadable token file is renamed aside and kept instead
  of overwritten, and the store is synchronised.
- `engine/net.rs` (+32): same public surface, hardened checks.
- New `crates/infinite-core/tests/stop_reset.rs` covering the stop latch and the reset path.
- `engine/warp.rs`, `warp_direct.rs`, `host.rs`, `lib.rs`, `providers.rs`, `secret_vault.rs` and
  `engine/urnetwork.rs` did not move upstream in this range; their Android patches were carried
  through untouched. `engine/net.rs`, `engine/probe.rs`, `watch.rs` and
  `infinite-tokens/src/lib.rs` carry no Android patch and were taken byte for byte from `2d43de90`;
  only `engine/mod.rs` needed the three-way merge.

### The plugin switch (new Java + JNI)

Upstream ships the engine again as an OpenCode plugin (`plugin-v0.6.1`). On this phone the engine
is the app, so the only thing left to expose is the one behaviour v0.6.1 added - compact before
resuming when the free limit hits on a fresh address - and the app owns it directly:

- `Plugin.java` (new): prefs key `infinite` / `plugin.compact`, default **on**. When it changes,
  the value is written to `filesDir/plugin.env` (`OPENCODE_INFINITE_COMPACT_TOKENS=`, empty means
  the engine default, `0` means off) through a temp file and rename, then pushed to the running
  engine through the new JNI action `{"action":"set_env","key":..,"value":..}` so a toggle lands
  without restarting the process.
- `crates/infinite-jni/src/lib.rs`: `apply_env_file()` runs at `nativeInit` and loads
  `filesDir/plugin.env` into the process environment before any engine call can read it (key
  restricted to `A-Z` and `_`); `set_env` sets or clears (empty value) a variable in the live
  process.
- **+ -> Ruta** gets a row **Auto-compact** (`Encendido · compacta al topar el límite en la IP
  nueva` / `Apagado · la sesión sigue tal cual`).
- **+ -> Plugins y skills** gets a row **OpenCode Infinite 0.6.1** (`plugin integrado · auto-compact
  activado/desactivado`) that toggles the same switch. Both rows read and write the same key.

### Address history

WARP hands out a small pool: the same IPv4 (104.28.x) and IPv6 (2a09:bac...) addresses keep coming
back, and the rotation measurement alternates between the two families, so the old list showed the
same address as a new sighting every time it returned. The list is now keyed by address:

- `Net.java`: a publish whose address already has a row moves that row to the top with the new
  timestamp and increments its `n` counter instead of adding a duplicate; only a genuinely new
  address adds a row. `Net.rotationCount()` (`net.rotations`) keeps the honest total of changes
  separately from the number of distinct addresses. `scrub()` runs at store open and folds any
  duplicates the old layout left behind (`ocnet: history scrubbed, dropped N folded M`).
- `History.java`: the header reads **`<cambios> rotaciones · <direcciones> IPs`** plus the mode
  (`WARP`), the cards show distinct addresses and the two counters, and each row carries `×N` for
  how many times that address came back. **Limpiar** clears both counters.

### Untouched

`warp_direct.rs`, the engine zip (`darkcode-engine-arm64.zip`) and `MANIFEST.json` are unchanged:
`libinfinite.so` ships in the APK, not in the zip. `targetSdk` stays 28. Same signing certificate.

## Files

```
crates/infinite-jni/src/lib.rs                  apply_env_file + set_env action
crates/infinite-core/src/engine/mod.rs          upstream 2d43de90 + Android patches re-applied
crates/infinite-core/src/engine/net.rs          upstream 2d43de90 (byte for byte)
crates/infinite-core/src/engine/probe.rs        upstream 2d43de90 (byte for byte)
crates/infinite-core/src/watch.rs               upstream 2d43de90 (byte for byte)
crates/infinite-tokens/src/lib.rs               upstream 2d43de90 (byte for byte)
crates/infinite-core/tests/stop_reset.rs        new upstream test
PATCHES.md                                      baseline 2d43de90, apply_env_file/set_env section
extra/src/com/morgan/infinite/ok/Plugin.java    new; compact switch, plugin.env, set_env
extra/src/com/morgan/infinite/ok/Route.java     Auto-compact row
extra/src/com/morgan/infinite/ok/Plugins.java   OpenCode Infinite 0.6.1 row
extra/src/com/morgan/infinite/ok/Net.java       dedupe by address, rotationCount, scrub fold
extra/src/com/morgan/infinite/ok/History.java   rotaciones vs IPs, xN per row
```

## Build

```
build.ps1 -Version 3.9.6 -Code 199
APK 15756094 bytes  sha256 5a5280cf35be85fc38115610db54d7bbb322d49d939fc08d3fa95acdb665c07b
Signer #1 certificate SHA-256 digest: 51b364ace84452d672f4a659889b47319cb6c9c30ccf6565f217f5db2d44b995
libinfinite.so 4402808 bytes  sha256 7c8f9fdff42287df22def7eb15f5a7e74b028a3176f26fd656bd3c3e5acf6be7
```
