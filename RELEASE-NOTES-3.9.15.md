# DarkCode Infinite 3.9.15

**The rotation asks the gateway with the same request a chat message uses, instead of a bare
curl-shaped POST that answers 429 on every exit. A real turn on a throwaway session through the
bundled server decides whether an exit works: `works` settles the rotation, `limit` hops the
cached profile through two endpoints and then parks the exit alive with the quota mark, and the
hunt backs off from 2 minutes to 15 instead of re-rotating every 20 seconds.**

Build 208. 3.9.13 and 3.9.14 were internal builds (the raw gate probe); this is the first
published one after 3.9.12. Same signing certificate, installs over 3.9.12, keeps sessions,
settings, downloaded engine. `libinfinite.so` unchanged, `ok` Java sources updated (`Rotate`,
`Rotation`), smali and manifest untouched.

## What changed

### Quota probe (`ok/Rotate.java`)

- **`Rotate.probe()` replaces the raw `gate()` POST.** The old probe opened `opencode.ai:443`
  through the tunnel and posted `deepseek-v4.1-flash-free` with `Authorization: Bearer public`,
  `max_tokens: 1`, no `tools` and no `x-opencode-session` — the gateway answers
  `429 FreeUsageLimitError` to that shape on every address, so the verdict said nothing about
  quota and every rotation ended in `refused`. The new probe runs a real turn through the bundled
  server on `127.0.0.1:4098`:
  `POST /api/session` (`title: "IP probe"`, `model: {providerID: "opencode", id:
  "deepseek-v4.1-flash-free", variant: "default"}`) →
  `POST /api/session/<id>/prompt` with `Reply with exactly: pong` →
  `GET /api/session/<id>/message?limit=8` polled for up to 20 s → `DELETE /api/session/<id>` in a
  `finally`. Same client shape, same gates, same tunnel as a chat message, so the verdict is the
  one the person would see.
- **`verdictOf()`** reads the message rows: `free-limit` / `quota` / `rate` / status 429 or 403
  / `free usage limit` text → `limit`; any non-empty `text` part on a non-user row → `works`;
  another error → `error`; nothing yet → `wait`. Unparseable or unanswered → `other`/`down`.
- **`judge()`**: `works` returns the exit as settled; `limit` runs `hopForClean`; anything else
  keeps the measured exit alive and leaves the decision to the next quota report.
- **`hopForClean()`** walks at most `GATE_HOPS = 2` (was 8) cached reconnects —
  `WarpTune.hopEndpoint` + `WarpTune.pinEndpoint` + `{"action":"warp_reconnect"}` — measures the
  exit and probes again after each one. A hop that answers `works` records its timing and settles;
  every hop still on `limit` returns `Result(ip, true, null, false, refused = true)` and logs
  `every exit still answers limit, keeping <ip> alive` — the tunnel stays up on the exit that was
  measured instead of being left flapping.
- **`Result.refused`** is the new flag: alive, measured, gateway still 429. `Rotate` only clears
  `Quota` when `!r.refused` and the IP changed, and toasts
  `Salida nueva <ip> en límite gratis; vuelve a probar cuando reinicie.` on a refused result.
- **Cached reconnect path** (`!fresh` in `restartAndMeasure`) also probes through `judge()` when
  `Quota.hit()` before reporting the old exit as good.

### Automatic loop (`ok/Rotation.java`)

- **No more 20-second churn.** `SAME_EXIT_RETRY_MS` (20 s) is gone. `REFUSED_RETRY_MS = 120 000`
  with `refusedWait(n)` doubling towards the 15-minute `REG_CEILING_MS` ceiling, and `settled()`
  drives both `recycled` and `refused` through it. The route stops hopping every 20 s, stops
  burning registrations and stops leaving the proxy in `502` mid-chat.
- **`refused` keeps the quota mark.** `Quota` is not cleared on a refused exit; the message stays
  limited until a real answer or an IP the gateway accepts.

### Build

```
build.ps1 -Version 3.9.15 -Code 208
APK 15756094 bytes  sha256 a8e1ec672c9e9dfa0f096ac8f6a9950655b5d729903506ad7be659ddcca7c347
Signer #1 certificate SHA-256 digest: 51b364ace84452d672f4a659889b47319cb6c9c30ccf6565f217f5db2d44b995
libinfinite.so 4404728 bytes (unchanged)
```

Live test on the Honor, 17:56 local: message `Pong315` sent from the chat → 429
(`provider.free-limit`, `hold=62min`, banner `Límite gratuito alcanzado … se restablecen a las
18:58`) → rotation on its own →

```
ocrotate: timing restore=8ms spawn=8ms connect=230ms probe=13744ms total=13753ms ip=2a09:bac5:a6f4:197d::28a:1b
ocrotate: probe 2a09:bac5:a6f4:197d::28a:1b -> limit
ocrotate: hop 1 ip=2a09:bac5:a6f4:292d::41a:c probe=limit
ocrotate: hop 2 ip=2a09:bac5:a6f1:292d::41a:f probe=limit
ocrotate: every exit still answers limit, keeping 2a09:bac5:a6f4:197d::28a:1b alive
ocrotate: renew refused 2a09:bac5:a6f4:197d::28a:1b, gateway still 429
ocautorotate: gateway-refused exit 2a09:bac5:a6f4:197d::28a:1b, next in 120s
ocautorotate: state spent=true pulse=false quota=provider.free-limit warm=ok misses=1 auto=true local=false busy=false turn=true wait=118977
```

Tunnel stayed up on `2a09:bac5:a6f4:197d::28a:1b`, `auto` on, next attempt in two minutes.

**Note on the gateway:** every exit tried today — home IPv4, WARP PC (MIA), the Honor on WARP
across several `/64` blocks, seven public proxies — answers `429 FreeUsageLimitError` on every
free model, fresh session included. opencode#59387 (27 Dec) reports the same free-tier quota
fault with zero usage. The app now reports that honestly instead of flapping the tunnel.
