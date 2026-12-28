# DarkCode Infinite 3.9.16

**A working exit clears the quota mark; a refused exit takes it; the hunt checks the gateway every five minutes instead of sleeping fifteen. Three small changes in `ok/Rotate.java`, `ok/Quota.java` and `ok/Rotation.java` that make the free-tier rotation keep moving when the gateway is answering 429 to every address.**

Build 209. Same signing certificate, installs over 3.9.15 and keeps sessions, settings and the downloaded engine. `libinfinite.so` unchanged, smali and manifest untouched.

## What changed

### The quota mark follows the exit (`ok/Quota.java`, `ok/Rotate.java`)

- **`Quota.mark(ip)`** pins a 60-minute hold (`MARK_HOLD_MS`) to the address the gateway answered 429 for. `Quota.hit()` reads it the same way as the recorded refusal, so the next rotation sees the mark without waiting for a new chat failure.
- **`Rotate.judge()` and `hopForClean()` call `Quota.clear()`** as soon as `probe()` answers `works`, so the address that just served a real turn is no longer held as limited.
- **`Rotation` calls `Quota.mark(r.ip)` on `r.refused`** and records `last = r.ip`. Before this, `Result.refused` parked the exit alive while `Quota.hit()` read the 429 as belonging to the old address, the loop went idle, and the next message hit the same wall.

### Backoff ceiling (`ok/Rotation.java`)

- **`refusedWait(n)`** doubles `REFUSED_RETRY_MS = 120 000` only up to `REFUSED_CEILING_MS = 300 000` (was the 15-minute registration ceiling). The hunt checks the free window every five minutes instead of sleeping for fifteen.

### Live on the Honor, 14:00 UTC

- `Pong316` from the chat → 429 `provider.free-limit` (`hold=62min`).
- Rotation alone: fresh exit `2a09:bac1:7940:18::11:232` → `limit`, hop 1 `2a09:bac5:d3d3:323c::501:3a` → **`works`** in 12.3 s (`total=16851ms`), `Quota.clear()`, state `quota=-`.
- `Pong318` from the chat → real reply: **“DarkCode: rail's clear, shop hum steady. pong, pong, pong — 316, 316, 318 back at you. what's the order?”** on `deepseek-v4.1-flash-free`, `finish: stop`, 39 output tokens.

## Verification

- `javac --release 11` over the six `ok` sources against `android.jar`: clean.
- Build: `build.ps1 -Version 3.9.16 -Code 209`, APK `15 756 094` bytes, `sha256 e9289de13e911d18a0ddb8e345796c57ab0288d0ca949456ebc34411e5a43286`.
- Installed over 3.9.15 on the Honor over wireless adb, launched, sent a real message, confirmed the reply in the bundled server (`GET /api/session/<id>/message`).
