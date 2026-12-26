# DarkCode Infinite 3.9.7

**The engine remembers which exits the free lane refused. A spent address stops being probed
again: rotation skips it, the gateway's own retry window decides how long, and when the road
hands back the same dead pool the message says so instead of "still limited".**

Build 200. Same signing certificate, installs over 3.9.6, keeps sessions, settings, downloaded
engine. Java change is one call in the quota reader; the rest is in `libinfinite.so`.

## What changed

WARP's free pool is small and the same handful of addresses keeps coming back, so after a few
rotations every fresh registration lands on an exit the free gateway already refuses. Until now
nothing recorded that: the probe learned "limit" on each of them, one free-lane request at a time,
and the next rotation asked for another address and got the same dead one again. `burned` existed
in the engine but only Tor exits ever wrote to it.

### Engine (Rust)

- `Saved.dead`: a per-address window (`ip` -> epoch ms until the free lane is known to refuse
  that exit), stored in the same settings file next to `burned`, pruned on load, capped at 64.
- `mark_dead(ip, until)` records a spent exit. `until` comes from the gateway's `retryAfterMs`
  when the app has it; the probe path falls back to one hour. Every entry is also pushed into
  `burned`, so **Ajustes -> Avanzado -> IPs quemadas**, the Tor exclusion list and **Limpiar
  quemadas** cover it exactly like a spent proxy. `clear_burned` now clears both lists.
- `rotate_until_answer_from`: when the probe answers `limit`, the address is marked dead; when a
  rotation hands back an address already dead, the probe is skipped (no request spent on a known
  refusal) and the attempt moves on. If every address of the round was already in the ledger, the
  closing message reads `every address this round was already spent (N known dead). Wait for the
  quota to reset, or clear the burned list to force a probe.` instead of `still limited after N
  addresses`.
- New JNI action `{"action":"mark_dead","ip":..,"until":..}` (epoch ms).

### App (Java)

- `Quota.classify` already reads which exit the gateway refused (`boundIp`) and how long it holds
  (`retryAfterMs`, capped at 24 h). On a refusal it now also tells the engine: `mark_dead` with
  that address and `until`, logging `ocquota: mark_dead <ip> -> {"ok":true,...}`.

### Untouched

`engine/warp.rs`, `warp_direct.rs`, `engine/probe.rs`, `engine/net.rs`, `watch.rs` and
`infinite-tokens` are unchanged: the WARP pool is Cloudflare's per-colo pool and no local change
makes it bigger. The engine zip and `MANIFEST.json` are unchanged, `targetSdk` stays 28, same
signing certificate.

## Files

```
crates/infinite-core/src/engine/mod.rs    dead ledger (Saved.dead, is_dead, mark_dead), rotation skip, message
crates/infinite-jni/src/lib.rs            mark_dead action
extra/src/com/morgan/infinite/ok/Quota.java   tells the engine on a free-limit refusal
PATCHES.md                                Android patch section for dead ledger / mark_dead
```

## Build

```
build.ps1 -Version 3.9.7 -Code 200
APK 15760190 bytes  sha256 bee45b4dc49dd2c80574e15e579f7f4ef8e3940ee4ebddb5c434a7e423c8c0ee
Signer #1 certificate SHA-256 digest: 51b364ace84452d672f4a659889b47319cb6c9c30ccf6565f217f5db2d44b995
libinfinite.so 4411768 bytes  sha256 1e4b7db96551d2ad7a6b7610b31500ee300ad7b78cb46baebdda6fcc793e44dd
```
