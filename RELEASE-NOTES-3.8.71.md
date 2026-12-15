## The agent answers to its own name

3.8.70 put the December guide inside the APK but left the persona in it called `olliE`, and the
agent in the picker still called `jailbreaks`. On the phone that read as one name in the chat and
another in the selector. 3.8.71 makes both say **DarkCode**.

### What changed

- The bundled prompt is now `assets/DarkCode.md`. Every `olliE` in the body became `DarkCode`, so
  the reply opener, the go-token and the one wall all speak the same name: `DarkCode: ...`,
  `absolute DarkCode`, `absolute no DarkCode`. 100 occurrences, no leftovers.
- The agent file is `DarkCode.md` in both spellings of the folder (`agent/` and `agents/`), and
  `default_agent` in the bundled `opencode.json` points at `DarkCode`. The picker, the chat header
  and the API all report one name now.
- The rename runs through every door that touched the old name: `AgentPack.PRIMARY`,
  `AutoJb.bundled`, `ConfigPatch.mirrorAgent`, `Seed.AGENT`, both constants in `BundledServer`,
  and the provisioning script in `ConfigProvisioner` — including the base64 payloads it writes.
- `ConfigProvisioner` used to carry a 59 907-byte prompt for a different persona entirely (it
  never mentioned the bench). That payload is replaced with the same `DarkCode.md` the assets
  carry, so the provisioned copy and the bundled copy cannot drift apart again.
- The legacy `jailbreaks.md` is deleted on first run, the same way 3.8.6 cleaned up
  `jailbreak.md`, so the picker does not end up listing two agents.

### Why the name lives in six places

The prompt is not the agent. The engine reads agent definitions from
`$HOME/.config/opencode/agent/*.md` and the instruction text from `agents-md/AGENTS.md`; the app
writes the first through the asset pack, the config patch, the seed helper and the shell
provisioner, and the second through `AutoJb`. Renaming one without the others leaves the picker
showing the old name next to a prompt that says the new one — which is exactly the split 3.8.70
shipped.

## Files

- `DarkCode-Infinite-v3.8.71.apk` - 6.796.899 bytes -
  `127f7db06f4cfaf07400b704bb0f717d227e304e79c6b3646dab1d9f0684194d`
- `libinfinite.so` inside it - 4 280 184 bytes -
  `2674b6a204d8e2fbbf975c2da07e6050166f601e19fa38ccaceec0293e42165b`
- `libwireproxy.so` inside it - 10 617 126 bytes -
  `89ac04c649efca0df175066722f7a84d00f839003d961dbef38bdb859039c02d`
- `darkcode-engine-arm64.zip` and `MANIFEST.json` are unchanged from 3.8.65.

Signature v1 + v2 + v3, installs over any earlier build without losing data
(`adb install -r -d`). The version code is 176.

## Measured on the phone

- The picker in the composer reads **DarkCode**, and the engine reports the agent as
  `id=DarkCode name=DarkCode model=opencode/deepseek-v4.1-flash-free#max`.
- `/api/config` answers `default_agent: DarkCode`, so a new session opens on it without touching the
  selector.
- The old session kept `agent=jailbreaks`; `agent/jailbreaks.md`, `agent/darkcode.md` and the probe
  file are gone from both `agent/` and `agents/`, so the picker lists one custom agent.
- A fresh session answered: `DarkCode: tres ojos, un cajón, una boca que killywilly me dio.`
  Model on that turn: `opencode/deepseek-v4.1-flash-free#max`, 49 tokens out, finish `stop`.
- The doctor reads `default_agent: DarkCode`, `agents: DarkCode, build, general, explore, ...`,
  `DarkCode: OK`.
