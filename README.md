# DarkCode Infinite

**A complete coding agent that runs on your phone.**

**[Download the APK](https://xxterror19.github.io/DarkCode/)** — one file, checksum on the page.

DarkCode Infinite is a self-contained Android application. It ships a compact launcher that
downloads its engine on first launch, keeps everything on the device, and opens a full agent
workspace in a native window. No terminal, no root, no companion computer, no API key of your own.

| | |
|---|---|
| Package | `com.morgan.infinite` |
| Version | 3.9.16 (build 209) |
| Size | 15 756 094 bytes (15.0 MB) |
| Engine | OpenCode Infinite main `06f7b994` (plugin v0.8.0), `aarch64-linux-android` |
| Toolchain | git 2.47.3 (Alpine, musl) bundled in the payload |
| Platform | Android 7.0 or newer · arm64-v8a |
| Published | 27 December 2026 |
| Price | Free |
| Internet | Required on first launch and while working |

---

## What it does

- **Runs the engine locally.** The app downloads its engine once, verifies it, and starts it inside
  the application sandbox. Nothing is exposed to your local network.
- **Opens straight into the conversation.** A single screen, a composer, a menu, and a status bar
  that reports the live connection.
- **Ships with a ready agent.** The `DarkCode` agent is installed and selected on first launch,
  bound to a free model. You can start typing immediately.
- **Rotates its outbound address.** When a free tier runs out of quota, the app obtains a new
  address and keeps working. The current address is always visible in the status bar and in the
  history panel.
- **Compacts before spending a fresh address.** When a resume on a new address hits the free limit
  right away, the session is compacted once before the next resume. **+ → Ruta → Auto-compact**
  and **+ → Plugins y skills → OpenCode Infinite 0.6.1** toggle the same switch; it is on by
  default and needs no restart.
- **Stays in the background.** The engine runs inside a foreground service, and the app asks the
  system for the battery-optimisation exemption on first start. **Menu → Segundo plano** shows
  whether the package is exempt and opens the manufacturer auto-launch list in one tap.
- **Updates itself.** A newer release is announced inside the app, downloaded from the same card
  that announces it, and handed to the system installer. No computer, no file manager, no manual
  download.
- **Dark by default.** The interface opens in dark mode on a fresh install and remembers whatever
  you choose afterwards.

---

## Requirements

- An arm64 Android device running Android 7.0 (API 24) or newer.
- About 500 MB of free space for the engine and its working files.
- Permission to install applications from your browser or file manager.
- Storage access on first launch, so the engine can unpack its files.

---

## Installation

1. Open **[xxterror19.github.io/DarkCode](https://xxterror19.github.io/DarkCode/)** and press
   **Download APK**.
2. Open the file and allow installation from unknown sources when Android asks.
3. Launch **DarkCode Infinite** and grant storage access on the first screen.
4. Choose how the engine arrives: **descargar** pulls the 143 MB payload from the release with
   range resume, **importar** takes a `.zip` you already have through the system picker. Both paths
   verify every entry before unpacking.
5. The workspace opens on its own.

Updates install over the top and keep your sessions, settings, and downloaded engine.

---

## Updating

Two ways in, one behaviour:

- **From the app.** When a release is published, a card appears at the top of the workspace with
  the new version. **actualizar** fills a progress bar inside that same card; when the bytes are
  whole the button becomes **instalar**; the card is gone as soon as the system installer takes the
  file. The check runs at most once every four hours, and **Menu → Buscar actualización** forces it.
- **From the website.** Download the new APK and open it. Installing over the previous version
  keeps your data, because the signing identity never changes.

Only a build signed with a different key requires an uninstall, and that build refuses to start by
design.

| Version | Build | SHA-256 (prefix) | Notes |
|---|---|---|---|
| 3.9.16 | 209 | `e9289de1...5a43286` | A working exit clears the quota mark and a refused one takes it: `Rotate.judge()` and `hopForClean()` call `Quota.clear()` when `probe()` answers `works`, so the address that just served a real turn is no longer held as limited; `Quota.mark(ip)` pins a 60-minute hold to the address the gateway answered 429 for and `Rotation` calls it on `r.refused` (also recording `last`), so `Quota.hit()` keeps reading the refusal and the hunt keeps going instead of stopping until the next chat failure; `refusedWait(n)` doubles `REFUSED_RETRY_MS = 120 000` only to `REFUSED_CEILING_MS = 300 000` instead of the 15-minute registration ceiling; live on the Honor, 14:00 UTC: `Pong316` -> 429, fresh exit `2a09:bac1:7940:18::11:232` -> `limit`, hop 1 `2a09:bac5:d3d3:323c::501:3a` -> `works` in 12.3 s, `Quota.clear()`, then `Pong318` from the chat got a real reply ("DarkCode: rail's clear, shop hum steady. pong, pong, pong — 316, 316, 318 back at you. what's the order?") on `deepseek-v4.1-flash-free`, `finish: stop`, 39 output tokens; `libinfinite.so` unchanged |
| 3.9.15 | 208 | `a8e1ec67...a7c347` | Quota probe now runs a real turn: `Rotate.probe()` creates a throwaway session on the bundled server (`POST /api/session` title `IP probe`, model `deepseek-v4.1-flash-free`, `variant: default`), prompts `Reply with exactly: pong` through `/api/session/<id>/prompt`, polls `/api/session/<id>/message?limit=8` for up to 20 s and deletes the session in a `finally`; `verdictOf()` maps `free-limit`/429/403 to `limit`, any non-empty text part to `works`; the raw `gate()` POST (`Bearer public`, `max_tokens: 1`, no `tools`, no `x-opencode-session`) is gone because the gateway answers 429 to that shape on every address and said nothing about quota; `judge()` settles on `works`, hops on `limit`, keeps the exit alive otherwise; `hopForClean()` capped at `GATE_HOPS = 2` (was 8) cached `warp_reconnect` hops with a probe after each, returning `Result(ip, true, null, false, refused = true)` when every hop still answers limit (tunnel stays up, `every exit still answers limit, keeping <ip> alive`); `Result.refused` keeps the `Quota` mark and toasts `Salida nueva <ip> en límite gratis; vuelve a probar cuando reinicie.`; `Rotation` replaces `SAME_EXIT_RETRY_MS` (20 s) with `REFUSED_RETRY_MS = 120 000` doubling through `refusedWait(n)` to the 15-minute ceiling for both `recycled` and `refused`, so the route stops hopping every 20 s and stops leaving the proxy in 502 mid-chat; live on the Honor: `Pong315` from the chat → 429 → probe `2a09:bac5:a6f4:197d::28a:1b` → limit, hops 1–2 limit, exit parked alive, next in 120 s; `libinfinite.so` unchanged |
| 3.9.12 | 205 | `39e108a6...ffd6ff` | Fresh registration path stops killing the tunnel: `verify_tunnel_trace` with `warp_stable` off probes the live proxy with a direct `api.ipify.org` request over 127.0.0.1:18120 instead of returning `Ok(None)`, so a dead or silent edge is dropped in ~7 s and `try_profile_endpoints` walks to the next candidate (`wait_warp_proxy` + its 30 s curl shim no longer delays the rotation and tears the wireproxy down mid-registration); `try_profile_endpoints` persists the endpoint that actually carried traffic and `connect_builtin` no longer overwrites it with the hostname; `probe_warp_ip` timeouts cut to 1.5 s connect / 3 s read / 1.5 s write; `warp_reconnect` added to the JNI surface and used by `Rotate` on a 429 (`Rotate.Call` keeps the reply, `warp_reconnect` redials the cached profile without `/reg`); `Rotate` runs single-shot `rotate` instead of `new_ip` (no runaway rotation loop on `provider.free-limit`); smoke on the Honor PASS 3/3, timings 3.4 s / 3.5 s / 7.1 s |
| 3.9.11 | 204 | `76799c85...1b6b236f` | New IP no longer stuck on 429: `Rotate.Call` keeps the `new_ip` reply, `waitForChange` breaks on `rateLimited`, `afterRateLimited` restores the snapshot, hops the cached profile to the next WARP endpoint (`WarpTune.hopEndpoint`, 8 literals, index in prefs `warp.hop`) and asks `switch_mode WARP` — a different exit in ~2 s, the cooldown note only when the address holds (`probe=0ms`); `engine/warp.rs` converts a refused `connect_builtin(true)` into `rateLimited` plus a `shout`; `Rotation` `BASE_RETRY_MS` 45 s→15 s and same-exit-with-quota capped at 20 s instead of `registrationWait`; `Quota.GAP_MS` 10 s→5 s; smali/manifest untouched, zip and manifest unchanged |
| 3.9.10 | 203 | `a3409ded...f45fd28c` | Engine merged to upstream main 06f7b994 (plugin v0.8.0): a blocked Auto sets `auto_blocked` and keeps the saved route instead of reconnecting a dead one (cleared by a working result, a manual switch or turning Auto/fail-closed off); `auto_route_plan(preferred)` tries the saved route first and every route in `AUTO_ORDER` once, `auto_connect_preferring` / `auto_at_startup` spawn through `prepare_mode`; status notes persisted to `state_dir/recent-status.json`; `warp_live_port` / `warp_builtin_live` take the live listener on 40001 as tie-breaker after a restart, `warp_status_connected` needs a real Connected line, `should_warp_direct` rebuilt on `WarpEngineChoice`; three-way merge on `engine/mod.rs` and `engine/warp.rs` with zero conflicts, Android patches carried over; New IP reads the `new_ip` reply (`Rotate.Call`), cuts the poll on `rateLimited`, restores the snapshot and toasts the 429 cooldown instead of 40 s of polls ending in "no cambió"; engine shouts the cooldown; smali/manifest untouched, zip and manifest unchanged |
| 3.9.9 | 202 | `78bb06db...3bb6e1c8` | Engine merged to upstream main d86225e9 (plugin v0.7.1): Auto's own route switches no longer cancel the active rotation, fixed attempt budget spent in full, `ok` only after the fresh exit answers, WARP 429 cooldown honored under Auto (up to 16 min) without spending retries, `/auto-connect` rotates and verifies under Auto; failed compaction no longer counts as compacted, compaction hitting `provider.free-limit` aborts resume and re-queues the chat for another rotation, failed rotation no longer retries on the same limited IP; Java/smali untouched, zip and manifest unchanged |
| 3.9.8 | 201 | `06730767...d72a830e` | Boot prep (proxy bind, WarpTune, tunnel, shim, git unpack, cache wipe) moved to the ocboot-prep worker, Boot.awaitPrep gates EngineHost.ensure, old-payload adopt off the UI thread, Shim skips the chmod fork when the file is fresh and executable; MainActivity onDestroy shutdown + Progress.detach, singleTop + widened configChanges + onNewIntent; EngineService.onTaskRemoved arms a 2 s wake-up alarm to BootReceiver (com.morgan.infinite.RESTART); libinfinite.so, zip and manifest unchanged |
| 3.9.7 | 200 | `bee45b4d...23c8c0ee` | Engine dead-exit ledger in Rust: probe limit and the app's quota reader (etryAfterMs) mark the exit with its own window (Saved.dead, JNI mark_dead), rotation skips known-spent addresses without spending a probe, says so when the whole pool came back dead, clear_burned clears both lists; WARP pool, zip and manifest unchanged |
| 3.9.6 | 199 | `5a5280cf...b665c07b` | Engine merged to upstream main 2d43de90 (plugin v0.6.1): stop generation and latch, pending purge on Stop, fail-closed session and cleanup checks, watches with generation guard, quarantined stores and token file, auto-compact before resuming on a fresh address (`OPENCODE_INFINITE_COMPACT_TOKENS`); switches in Ruta and Plugins y skills (`plugin.compact`, `plugin.env`, JNI `set_env`); history keyed by address with ×N per row, rotations counted apart from unique IPs, duplicates folded |
| 3.9.5 | 198 | `9a8bc42d...e2e46e00` | Engine merged to upstream main f7f1fa09 (plugin v0.5.0): save lock and egress epoch, public-IP/DNS validation on fetch_list, WARP registers before downloading and survives a 429, rotate-forever counter base, recovery hook and limit session excluded from blockers, auto-resume markers, provider keys in an Android vault, atomic token flushes; warp_direct.rs and net.rs unchanged, Java/smali untouched |
| 3.9.4 | 197 | `c21d7a8e...5849ca` | Engine merged to upstream main fcb1c40b: 429 cooldown for WARP registrations, rate-limited Auto, rotate-forever keeps retrying, rotation waits for parallel sessions; warp_direct.rs and net.rs unchanged, Java/smali untouched |
| 3.9.3 | 196 | `13502272...e73a22` | Boot finishes after the first frame; resume redraw no longer hides the WebView; release builds ship WebView debugging off; wallpaper blur filters stripped; pollers read `textContent`; cyan accent, collapsed native bar, violet launch window |
| 3.9.2 | 195 | `fab12484…f0c95` | Bundled git shipped as `.tgz` instead of `.apk`; same bytes, no nested-APK pattern |

Full notes for each build live in `RELEASE-NOTES-<version>.md` and on the
[releases page](../../releases).

---

## The agent

The app ships with one agent, `DarkCode`, already selected:

- Bound to a free model out of the box, with no account and no key.
- Allowed to read, write, search and run commands inside the workspace.
- Present in the agent picker on every install.

The model picker lists the free models available at that moment. You can change model at any time
without losing the conversation.

---

## Connection and address rotation

The status bar shows the address the app is currently using. When a free tier reports that its
quota is exhausted, the app requests a new identity, reconnects, and measures the new address
before handing it to the engine. **New IP** forces that cycle; **Auto** keeps it running in the
background. **History** lists one row per address used so far, `×N` for how many times it came
back, and a header that counts rotations apart from the unique addresses.

An address the free lane refuses is remembered in the engine with the gateway's own retry window
(`retryAfterMs`): the next rotation skips it instead of probing a spent exit, and when the pool
hands back only known-dead addresses the status says so. **Ajustes → Avanzado → IPs quemadas**
counts them; **Limpiar quemadas** empties both the burned and dead lists.

The route is kept warm: one small request through the tunnel every forty seconds, because an idle
free-plan session is what expires, and the turn that finds it expired is the one the engine kills.
The bar stays green; a route that misses four times in a row, one per twenty seconds, is what
triggers a registration.

Recovery is rate limited on purpose: a tunnel that is merely down comes back on the stored
registration, a fresh one waits four minutes, and a route that will not come back starts its retry
at five minutes. The bar is red only when the route cannot carry a byte; a spent free-plan address
is a separate mark and does not paint the chip.

Four routes exist under **+ → Ruta**:

| Route | Behaviour |
|---|---|
| **WARP integrado** | The bundled tunnel. Needs nothing else. |
| **Proxy local** | Stops the bundled tunnel and sends everything through whatever listens on `127.0.0.1:40000`. The port is editable; a request with nothing listening is refused instead of leaving on the phone's own address. |
| **PROXY / SOCKS5** | Take lists of endpoints. |
| **Ninguna** | The plain connection. |

The same panel carries **Auto-compact**: after a resume on a fresh address hits the free limit
right away, the session is compacted once before the next resume instead of spending the new
address on the same context. On by default; **+ → Plugins y skills → OpenCode Infinite 0.6.1**
flips the same switch.

---

## Tracking upstream

The engine this app carries is built from
[OpenCode Infinite](https://gitlab.com/jekooo/opencode-infinite), which is where the route, the
tunnel and the free-lane behaviour actually live. The tree moves on its own schedule, so the
baseline is recorded and checked instead of remembered:

```powershell
.\tools\upstream.ps1            # compare with docs/upstream.json, exit 2 when something moved
.\tools\upstream.ps1 -Record    # accept the current upstream state as the new baseline
```

`docs/upstream.json` holds the commit, the release tag and the moment it was taken. The check runs
every three days and reports one line, not a diff. What it exists to catch, in this order:

| File | Why it matters here |
|---|---|
| `engine/warp.rs` | Endpoint pool, registration order, `warpStable` defaults |
| `engine/mod.rs` | `new_ip`, `rotate_until_answer`, the saved settings keys |
| `warp_direct.rs` | How the tunnel is started, stopped and rotated |
| `engine/net.rs` | The gate, socket options, timeouts |

When it moves: read the diff of those four first, rebuild with
`build.ps1 -Version <next> -Code <next>`, publish, then re-record the baseline.

---

## Security and licence

DarkCode Infinite is proprietary software, distributed under the licence shown inside the
application under **Menu → Licence**.

What the build does to protect itself and you:

- **Signed release identity.** The package is signed with the developer key and verifies its own
  certificate on every launch. A copy re-signed with another key stops on a blocking screen instead
  of running.
- **Hardened code.** The application dex is compiled with shrinking and renaming enabled; class and
  method names in the release build do not match the source.
- **Not debuggable.** The manifest forbids debugging and the app refuses to run with a debugger
  attached or on a debuggable copy.
- **Integrity over tampering.** Modifying the package breaks its signature; the system will not
  install it, and a patched copy cannot pass the in-app check.
- **No telemetry.** The app does not include analytics, crash reporting, or advertising SDKs.

Reverse engineering, repackaging, and redistribution are prohibited by the licence. The engine
bundle includes open-source components that keep their own licences.

---

## Verification

Every published APK lists its SHA-256 next to the download. Compute the hash of the file you
received with the checksum tool of your system and compare the two strings. A single different
character means the file was not the one published here.

The download page does this for you: it streams the file, hashes the bytes in the browser and
compares them with the published digest before handing the package to Android.

---

## Troubleshooting

| Symptom | What to do |
|---|---|
| The app shows a blocking screen about the signature | The copy was modified. Uninstall it and install the APK from the official release. |
| The download bar does not move | Check the connection; the transfer resumes from the last byte. |
| The update card never appears | **Menu → Buscar actualización** re-reads the release feed and forces the check. |
| The app reloads after switching to another app | **Menu → Segundo plano**: grant the battery exemption and allow auto-launch and background activity in the manufacturer list. |
| The workspace does not load | Open **Menu → Doctor** and read the report. |
| The agent does not appear in the picker | **Menu → Repair configuration**, then reopen the app. |
| A new address does not change anything | Turn **Auto** off, press **New IP**, and turn **Auto** back on. |

---

## Links

- Website and download: [xxterror19.github.io/DarkCode](https://xxterror19.github.io/DarkCode/)
- Downloads: [releases](../../releases)
- Issues: [issues](../../issues)

---

© 2026 xxterror19. All rights reserved.
