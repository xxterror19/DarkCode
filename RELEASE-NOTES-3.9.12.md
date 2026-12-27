# DarkCode Infinite 3.9.12

**A fresh WARP registration no longer sits on a dead edge for thirty seconds and kills the
tunnel that was already connecting: the engine now probes the live proxy with a direct
`api.ipify.org` request, drops a silent endpoint in about seven seconds, walks to the next
candidate, and keeps the verified profile. New IP reconnects the cached profile through a
dedicated `warp_reconnect` action and runs a single `rotate` per press instead of `new_ip`.**

Build 205. Same signing certificate, installs over 3.9.11, keeps sessions, settings, downloaded
engine. `libinfinite.so` rebuilt, `ok` Java sources updated (`Rotate`), smali and manifest untouched.

## What changed

### Fresh registration path (`engine/warp.rs`)

- **Direct proxy probe when `warp_stable` is off** (`verify_tunnel_trace`): the old branch returned
  `Ok(None)` immediately, leaving `wait_warp_proxy` to poll the shim `curl` (which only answers
  `api.ipify.org` and never emits the `warp=` line) for 30 s and then kill the wireproxy with
  `warp started but no address came through the tunnel`. Now it calls `wait_proxy_ip(port, 7 s,
  cancel_at)`, which opens a TCP connection to `127.0.0.1:18120`, sends
  `CONNECT api.ipify.org:443` + the HTTPS GET, and returns the egress address. A blackholed edge
  that answers `CONNECT` and swallows bytes is rejected in ~7 s, and `try_profile_endpoints` walks
  to the next candidate instead of burning the rotation.
- **Verified endpoint is what gets persisted** (`try_profile_endpoints`): every successful
  candidate writes `profile.endpoint = <the endpoint that actually carried traffic>` into
  `warp-direct.json`, including the `warp_stable == false` path where the hop used to stay only in
  memory. `connect_builtin` no longer re-writes `fresh` over the verified profile.
- **`warp_reconnect`** (`engine/mod.rs`, `infinite-jni` dispatch `"warp_reconnect"`,
  `reconnect_warp_cached`): redials the cached profile on the current endpoint without a new
  `/reg`, guarded by `should_warp_direct()` and `read_cached_profile` (requires a non-empty
  `address6`), with a 14 s `wait_proxy_ip` budget; shouts `warp reconnected on the cached
  profile: ip=…` or `warp reconnect failed: …`.
- **`probe_warp_ip` timeouts tightened**: 4 s/6 s/4 s → 1.5 s connect, 3 s read, 1.5 s write, so a
  silent endpoint costs one budget pass instead of three.
- **`wait_proxy_ip` budget parameterised** (`Duration::from_secs(14)` for `warp_reconnect`, `7 s`
  for `verify_tunnel_trace`).

### New IP (`ok/Rotate.java`)

- **Single rotation per press**: `Rotate.restartAndMeasure` calls `{"action":"rotate"}` instead of
  `{"action":"new_ip"}`. `new_ip` kept rotating internally while the free model still answered
  `provider.free-limit` (fresh registration + tunnel teardown every couple of seconds), competing
  with the poll loop, flapping the exit and burning registrations into a 429. The single-shot
  `rotate` returns its reply, and the next attempt is decided in `Rotate` under `Quota` and
  `Auto` cadence.
- **429 path** (`afterRateLimited` / `reconnectCached`): restores the `WarpReset` snapshot, hops
  the cached profile, and calls `warp_reconnect` (through `call(...)`) instead of
  `switch_mode WARP`, which was a no-op on an already-WARP route.

### Build

```
build.ps1 -Version 3.9.12 -Code 205
APK 15756094 bytes  sha256 39e108a6881d57a7f2ecdcbc1d705ff6d1b5f02171c6d7bcc074606482ffd6ff
Signer #1 certificate SHA-256 digest: 51b364ace84452d672f4a659889b47319cb6c9c30ccf6565f217f5db2d44b995
libinfinite.so 4404728 bytes  sha256 761f77780eadb7eec023e88fd033589c801fe5dcf60cd38e0df1cbd4227c1986
```

Smoke on the Honor: route ready in 18.5 s, 3 / 3 rotations, `warp start failed : 0`,
`miss lines : 0`, timings `3.4 s / 3.5 s / 7.1 s` — PASS.

The engine zip and `MANIFEST.json` are unchanged, `targetSdk` stays 28.
