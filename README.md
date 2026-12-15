# DarkCode Infinite

**A complete coding agent that runs on your phone.**

**[Download the APK](https://xxterror19.github.io/DarkCode/)** — one button, one file, checksum on the page.

DarkCode Infinite is a self-contained Android application. It ships a compact launcher that
downloads its engine on first launch, keeps everything on the device, and opens a full agent
workspace in a native window. No terminal, no root, no companion computer, no API key of your own.

| | |
|---|---|
| Package | `com.morgan.infinite` |
| Version | 3.8.66 |
| Size | 2.4 MB |
| Engine | OpenCode Infinite v2.66.0, `aarch64-linux-android` |
| Platform | Android 7.0 or newer · arm64-v8a |
| Price | Free |
| Internet | Required on first launch and while working |

---

## What it does

- **Runs the engine locally.** The app downloads its engine once, verifies it, and starts it inside
  the application sandbox. Nothing is exposed to your local network.
- **Opens straight into the conversation.** A single screen, a composer, a menu, and a status bar
  that reports the live connection.
- **Ships with a ready agent.** The `jailbreaks` agent is installed and selected on first launch,
  bound to a free model. You can start typing immediately.
- **Rotates its outbound address.** When a free tier runs out of quota, the app obtains a new
  address and keeps working. The current address is always visible in the status bar and in the
  history panel.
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

1. Open **[xxterror19.github.io/DarkCode](https://xxterror19.github.io/DarkCode/)** and press **Download APK**.
2. Open the file and allow installation from unknown sources when Android asks.
3. Launch **DarkCode Infinite** and grant storage access on the first screen.
4. Wait for the first-run download to reach 100 %. It resumes where it stopped if the connection
   drops, and it verifies every file before using it.
5. The workspace opens on its own.

Updates install over the top and keep your sessions, settings, and downloaded engine.

---

## The agent

The app ships with one agent, `jailbreaks`, already selected:

- Bound to a free model out of the box, with no account and no key.
- Allowed to read, write, search and run commands inside the workspace.
- Present in the agent picker on every install.

The model picker lists the free models available at that moment. You can change model at any time
without losing the conversation.

---

## Connection and address rotation

The status bar shows the address the app is currently using. When a free tier reports that its
quota is exhausted, the app requests a new identity, reconnects, and measures the new address
before handing it to the engine. The **New IP** button forces that cycle; **Auto** keeps it running
in the background. **History** lists the addresses used so far and how many requests each one
served.

The route is also kept warm: one small request through the tunnel every forty seconds, because an idle free-plan session is what expires and the turn that finds it expired is the one the engine kills. The bar stays green; a route that misses four times in a row, one per twenty seconds, is what triggers a registration.

Recovery is rate limited on purpose: a tunnel that is merely down comes back on the stored registration, a fresh one waits four minutes, and a route that will not come back starts its retry at five minutes. The bar is red only when the route cannot carry a byte; a spent free-plan address is a separate mark and does not paint the chip.

Four routes exist under **+ → Ruta**. **WARP integrado** is the bundled tunnel and needs nothing
else. **Proxy local** stops the bundled tunnel and sends everything through whatever listens on
`127.0.0.1:40000`, the same port a desktop Cloudflare client exposes in proxy-local mode; the port
is editable, and a request with nothing listening is refused instead of leaving on the phone's own
address. **PROXY** and **SOCKS5** take lists. **Ninguna** is the plain connection.

---

## Updating

Every release publishes a new APK. Installing it over the previous version keeps your data,
because the signing identity never changes. Only a build signed with a different key requires an
uninstall, and that build will refuse to start by design.

**Menu → Buscar actualización** checks the latest GitHub release from inside the app, downloads
the new APK to the app's own folder and opens the system installer. On Android 8 and newer the
first attempt opens the per-app *Install unknown apps* screen; return to the app and tap
**Buscar actualización** again (the button reads **Instalar** once the download is on disk).
Releases are also listed on the [releases page](../../releases).

---

## Tracking upstream

The engine this app carries is built from [OpenCode Infinite](https://gitlab.com/jekooo/opencode-infinite),
which is where the route, the tunnel and the free-lane behaviour actually live. The tree moves on
its own schedule, so the baseline is recorded and checked instead of remembered:

```powershell
.\tools\upstream.ps1            # compare with docs/upstream.json, exit 2 when something moved
.\tools\upstream.ps1 -Record    # accept the current upstream state as the new baseline
```

`docs/upstream.json` holds the commit, the release tag and the moment it was taken. The check runs
every three days and reports one line, not a diff. What it exists to catch, in this order:

| File | Why it matters here |
|---|---|
| `engine/warp.rs` | endpoint pool, registration order, `warpStable` defaults |
| `engine/mod.rs` | `new_ip`, `rotate_until_answer`, the saved settings keys |
| `warp_direct.rs` | how the tunnel is started, stopped and rotated |
| `engine/net.rs` | the gate, socket options, timeouts |

When it moves: read the diff of those four first, rebuild with
`build.ps1 -Version <next> -Code <next>`, publish, then re-record the baseline.

---

## Security and licence

DarkCode Infinite is proprietary software, distributed under the licence shown inside the
application under **Menu → Licence**.

What the build does to protect itself and you:

- **Signed release identity.** The package is signed with the developer key and verifies its own
  certificate on every launch. A copy re-signed with another key stops on a blocking screen
  instead of running.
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

For a repeatable device check there is `tools/smoke.ps1`: it installs the APK with `-r -d`, clears
logcat, launches the app, waits for the WARP route to answer, taps **New IP** three times and fails
when `warp start failed` appears in the log. Tap coordinates default to the bench phone and can be
overridden with `-ToggleX/-ToggleY/-NewX/-NewY`.

```powershell
.\tools\smoke.ps1 -Apk .\docs\dl\DarkCode-Infinite.apk
```

---

## Troubleshooting

| Symptom | What to do |
|---|---|
| The app shows a blocking screen about the signature | The copy was modified. Uninstall it and install the APK from the official release. |
| The progress bar does not move | Check the connection; the download resumes from the last byte. |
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
