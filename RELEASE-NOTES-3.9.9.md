# DarkCode Infinite 3.9.9

**The engine moves to upstream main `d86225e9` (plugin v0.7.1). Auto no longer cancels its own
rotation, a fixed budget is spent in full, success is claimed only when the fresh exit answers,
WARP's 429 cooldown is waited out under Auto, and a compaction that fails on the free limit
re-queues the chat instead of dropping it.**

Build 202. Same signing certificate, installs over 3.9.8, keeps sessions, settings, downloaded
engine. Only `libinfinite.so` is rebuilt; Java, smali and the manifest are untouched.

## What changed

### Engine (Rust, upstream `be3313ff`)

- **Auto/WARP rotation**
  - `switch_mode_inner(next, cancel_active_rotation)`: Auto's own route switches no longer bump the
    rotation cancel token, so a live fallback is only cancelled by an explicit user switch.
  - `rotate_until_answer_from`: a fixed attempt budget is spent in full (the early `route_is_spent`
    break now applies only to the unlimited loop); a rotation sets `ok` only after the new exit
    actually answers, and the Auto hand-off runs once through `auto_next`. `auto_connect` switches
    through the inner path too, so `/auto-connect` under Auto rotates and verifies a fresh exit
    instead of reporting the limited address as ready.
  - WARP HTTP 429 under Auto: the watch waits out `warp_registration_blocked_remaining_ms` up to 16
    minutes (`WARP_COOLDOWN_WAIT_MAX_MS`) without spending the three automatic retries; the cooldown
    guard now checks the route (`WARP`), not `autoRoute`.
- **Failed auto-compaction**
  - A failed `compaction` row no longer counts as already compacted
    (`trailing_failed_compaction_hit_limit`, `clean_trailing_retries.failed_compaction`).
  - After queuing `/compact`, `probe.rs` waits for and classifies the result (`CompactOutcome`,
    `classify_compaction_result`).
  - A compaction that hits `provider.free-limit` records the failure; the watch loop sees
    `take_compact_limit_failure`, re-queues the chat and retries after 1.5 s, while other compaction
    failures skip auto-resume instead of burning the fresh IP. A failed rotation no longer re-runs
    the request on the same limited IP.

### Android patches over the new tree

The three-way merge on `engine/mod.rs` had zero conflicts; `engine/probe.rs` and `watch.rs` carried
no Android patch and were taken byte for byte from `d86225e9`. All Android patches stay in place
(`shout`, `AUTO_ORDER`, the CLI-less rotation probe, `Saved.dead` / `mark_dead`, `sidecar()`), and
`engine/warp.rs`, `warp_direct.rs`, `host.rs`, `providers.rs`, `secret_vault.rs`, `urnetwork.rs` and
`infinite-tokens` did not move in this range. `PATCHES.md` records the new baseline.

### Untouched

Java, smali and the manifest are untouched (the 3.9.8 app-layer changes stay in). The engine zip and
`MANIFEST.json` are unchanged, `targetSdk` stays 28, same signing certificate.

## Files

```
crates/infinite-core/src/engine/mod.rs      upstream 0.7.1 merge (switch_mode_inner, budget, ok proof, cooldown hand-off, take_compact_limit_failure)
crates/infinite-core/src/engine/probe.rs    upstream 0.7.1 (CompactOutcome, failed compaction detection, result classification)
crates/infinite-core/src/watch.rs           upstream 0.7.1 (WARP cooldown under Auto, compact-limit re-queue)
apktool-lite/lib/arm64-v8a/libinfinite.so   rebuilt
PATCHES.md                                  baseline bumped to d86225e9 (plugin v0.7.1)
```

## Build

```
build.ps1 -Version 3.9.9 -Code 202
APK 15747902 bytes  sha256 78bb06db11dab517eac1285f69e5197c4e9374616591c8c0f611c6953bb6e1c8
Signer #1 certificate SHA-256 digest: 51b364ace84452d672f4a659889b47319cb6c9c30ccf6565f217f5db2d44b995
libinfinite.so 4393336 bytes  sha256 37d7bba3cc8f6995172efbe2960c6068dce529784523ae9a4d353afcbc67d3d7
```
