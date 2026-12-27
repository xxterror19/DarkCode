# DarkCode Infinite 3.9.11

**New IP reads the native reply, and when Cloudflare is cooling down fresh registrations (HTTP 429)
it no longer sits on the old address for fifteen minutes: the snapshot is restored, the cached
profile hops to the next WARP endpoint and the engine reconnects on it — no registration spent.
The automatic loop retries a burnt exit in seconds instead of minutes.**

Build 204. Same signing certificate, installs over 3.9.10, keeps sessions, settings, downloaded
engine. `libinfinite.so` rebuilt, `ok` Java sources updated (`Rotate`, `Rotation`, `Quota`,
`WarpTune`), smali and manifest untouched.

## What changed

### New IP

- **Native reply is kept** (`ok.Rotate`): `call("{\"action\":\"new_ip\"}")` returns a `Call` whose
  engine thread stores the `JSONObject`. `waitForChange` breaks as soon as `pending.rateLimited()`
  is true, and the fresh branch routes a `rateLimited` reply to `afterRateLimited`.
- **Cached reconnect instead of a dead end** (`Rotate.afterRateLimited` / `reconnectCached`):
  restores the `WarpReset` snapshot, calls `WarpTune.hopEndpoint`, pins the endpoint, sends
  `switch_mode WARP`, waits for the sidecar and measures up to six polls. A different address
  returns `Result(ip, true)` and records the timing line; only an unchanged address falls through
  to `rateLimited()` — the cooldown note (`Cloudflare rechaza registros nuevos (HTTP 429) durante
  ~N min. La ruta sigue en la IP actual.`) with the timing line at `probe=0ms`.
- **Endpoint hop** (`WarpTune.hopEndpoint`): walks the eight literal WARP edge endpoints
  (`162.159.192.1:2408`, `162.159.195.1:2408`, `162.159.193.1:2408`, `188.114.97.1:4500`,
  `188.114.96.1:2408`, `162.159.192.1:500`, `162.159.192.1:1701`, `162.159.192.1:4500`),
  rewriting `endpoint` in `warp-direct.json` and `Endpoint =` in `warp-direct.conf`. The index is
  persisted in prefs (`warp.hop`) so a restart continues the walk.
- **Engine converts a refused fresh attempt to `rateLimited`** (`engine/warp.rs`): the
  `connect_builtin(true)` return path in `new_warp_registration_cancellable` now checks
  `registration_blocked()` and sets `ok:false, rateLimited:true` with the cooldown message plus a
  `shout("warp registration cooling down: …")` line, matching the pre-check branch.

### Automatic rotation

- **`Rotation.BASE_RETRY_MS` 45 s → 15 s**: after a rotation that changed the address, the next
  check runs in 15 s, so an exit the gateway refuses at once is replaced in seconds, not after 45 s
  plus detection.
- **`Rotation.SAME_EXIT_RETRY_MS` = 20 s**: same exit with `Quota.hit()` now waits
  `min(registrationWait(fails), 20 s)` instead of the 5-minute registration backoff; the cached
  reconnect does not spend a registration, so only the fresh attempt is rate-limited.
- **`Quota.GAP_MS` 10 s → 5 s**: `/api/session` is polled twice as often, so a `provider.free-limit`
  refusal is classified sooner.

### Build

```
build.ps1 -Version 3.9.11 -Code 204
APK 15747902 bytes  sha256 76799c852a85e81db6d7bcccf887c5bced7f8210796fadd2ce17093e1b6b236f
Signer #1 certificate SHA-256 digest: 51b364ace84452d672f4a659889b47319cb6c9c30ccf6565f217f5db2d44b995
libinfinite.so 4390904 bytes  sha256 b7959e5fd6fbdfeaf1436b974bbf7fccc8bad540f019170c1cfafa2c63689386
```

The engine zip and `MANIFEST.json` are unchanged, `targetSdk` stays 28.
