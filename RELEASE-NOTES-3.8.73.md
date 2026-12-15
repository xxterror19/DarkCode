## All-files access is declared, so Android will actually grant it

3.8.72 shipped without `MANAGE_EXTERNAL_STORAGE` in the manifest. That one missing line is why the
**Acceso a todos los archivos** screen on Honor showed a switch that refused to move, and why
`appops set … MANAGE_EXTERNAL_STORAGE allow` silently stayed at `default` no matter how many times it
was sent.

The setting the system opens from
`Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION` is a per-app row that only exists when the
package asks for the permission. The launcher deep-linked into it (`Paths.java`), the activity
resolved, the switch rendered — and it was bound to nothing, because the app had never declared the
permission. Taps drew the thumb pressed-in state and the ROM discarded the write. The appops service
did the same: a package that does not request the op has no row to flip, so `appops get` kept
answering `default; rejectTime=…`.

`AndroidManifest.xml` now carries the line next to the rest of the storage permissions:

```xml
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE"/>
<uses-permission android:name="android.permission.MANAGE_EXTERNAL_STORAGE"/>
<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES"/>
```

With it declared, the grant behaves:

```
$ adb shell appops set com.morgan.infinite MANAGE_EXTERNAL_STORAGE allow
$ adb shell appops get com.morgan.infinite MANAGE_EXTERNAL_STORAGE
MANAGE_EXTERNAL_STORAGE: allow
```

And the engine can reach the shared storage it was always supposed to reach — listing `/sdcard/Download`
from inside the app UID:

```
$ id
uid=10320(u0_a320) ... groups=10320(u0_a320),1077(external_storage),1079(ext_obb_rw),3003(inet),...
$ ls /sdcard/Download
DarkCode-Crack.prompt.txt
DarkCode-Infinite-3.8.66.apk
DarkCode-Infinite-3.8.72.apk
...
```

`targetSdk` stays at 28, which is deliberate: the whole app relies on legacy storage semantics and on
the payload's own boot probe in `Download/.ocboot-probe`, and raising it would change adapter paths the
engine hard-codes. Declaring the permission is what the pre-30 branch of the platform checks; keeping
28 is what the rest of the boot path expects.

### Also in this build

- Everything from 3.8.72 stays: the proxy keeps `Connection: Upgrade` so the terminal WebSocket
  handshake returns `101`, and git **2.47.3** (Alpine v3.21, musl) ships in the APK with `PT_INTERP`
  retargeted at extraction, so `/api/vcs` has something to shell out to.
- The DarkCode persona in `assets/darkcode.md` with `default_agent` pointing at it, the PTY bridge
  through `OPENCODE_PTY_BIN` and `OPENCODE_PTY_SOCKET_DIR`, WARP with its chip and notification, the
  background fleet re-armed from `EngineService`, one 500 ms `Ticker`, timed rotations, **Buscar
  actualización** and **Diagnóstico**.

### Published APK

| | |
|---|---|
| Version | 3.8.73 |
| Version code | 178 |
| Size | 15 665 998 bytes |
| SHA-256 | `fc426ad5a249f269fddb2dbd47829ee89c9530ade23a944a4e193d10d7994edd` |
| Engine | OpenCode Infinite v2.66.0, `aarch64-linux-android` |
| git | 2.47.3 (Alpine v3.21, musl) |
