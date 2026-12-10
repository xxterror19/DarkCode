# DarkCode Infinite

**A complete coding agent that runs on your phone.**

DarkCode Infinite is a self-contained Android application. It ships a compact launcher that
downloads its engine on first launch, keeps everything on the device, and opens a full agent
workspace in a native window. No terminal, no root, no companion computer, no API key of your own.

| | |
|---|---|
| Package | `com.morgan.infinite` |
| Version | 3.8.28 |
| Size | 8.2 MB |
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
- About 400 MB of free space for the engine and its working files.
- Permission to install applications from your browser or file manager.
- Storage access on first launch, so the engine can unpack its files.

---

## Installation

1. Download `DarkCode-Infinite-v3.8.28.apk` from the [latest release](../../releases/latest).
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

---

## Updating

Every release publishes a new APK. Installing it over the previous version keeps your data,
because the signing identity never changes. Only a build signed with a different key requires an
uninstall, and that build will refuse to start by design.

---

## Security and licence

DarkCode Infinite is proprietary software, distributed under the licence included in the
application and reproduced here in `LICENSE.txt` terms inside the app (**Menu → Licence**).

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

Every published APK lists its SHA-256. To check a download on a computer:

```
sha256sum DarkCode-Infinite-v3.8.28.apk
```

The result must match the value published with the release. On Windows:

```powershell
Get-FileHash .\DarkCode-Infinite-v3.8.28.apk -Algorithm SHA256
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

- Downloads: [releases](../../releases)
- Issues: [issues](../../issues)

---

© 2026 xxterror19. All rights reserved.
