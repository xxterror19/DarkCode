## The terminal connects, and Cambios has a git to read

Two panels were broken on the phone and both were our fault, not the engine's. Neither one needed
a new engine build: the engine is still upstream **v2.66.0** with the four Android patches.

### Terminal: the proxy was dropping the handshake

The web client talks to the terminal over a WebSocket at
`/api/experimental/persistent-pty/<id>/connect`. It dials `127.0.0.1:4098`, which is `Proxy`, and
`Proxy` rewrites every request head before handing it to the engine on `4100` so the bundled
server's Basic auth is always signed.

That rewrite stripped `Connection` from every head and appended `Connection: close`, on the
assumption that one request per connection keeps the signature correct. RFC 6455 disagrees: a
WebSocket upgrade is only valid when `Connection` carries the `Upgrade` token. The engine saw a
plain GET, `server.upgrade()` returned false, and the answer was a bare **400 Bad Request** with an
empty body. The panel rendered that as `Error de conexión del terminal` and never attached.

`Proxy` now keeps the token when the request is an upgrade and answers `Connection: Upgrade`; every
other request still gets `Connection: close`. The result is the handshake the engine expects:

```
HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=

{"type":"attached", ..., "role":"controller", "generation":1}
{"type":"replay_complete","endOffset":5}
```

The panel opens on a live shell with the replay already drawn. No engine change, no smali touched.

### Cambios: there was no `git` anywhere on the device

`/api/vcs/init` answers `503 ServiceUnavailableError "VCS initialization failed"` because every
route under `/api/vcs` shells out to `git`, and the engine's `PATH` is
`files/engine/bin:/system/bin`. Android's `/system/bin` is toybox and nothing else, and the payload
zip never shipped a `git`. So the panel had nothing to open and the Crear repositorio button could
not answer.

The APK now carries a complete aarch64 git: **2.47.3**, Alpine v3.21's musl build, with its closure
of 15 packages — musl, libcurl, OpenSSL, brotli, c-ares, expat, idn2, psl, unistring, nghttp2,
pcre2, zlib, zstd and the CA bundle. 8.9 MB of packages, 16 assets, unpacked once on first launch by
the device's own `tar` (a Windows builder cannot reproduce the symlinks and hardlinks the tree
needs).

Two details make musl live inside an app sandbox:

- **The ELF interpreter is retargeted, not wrapped.** The binary points at
  `/lib/ld-musl-aarch64.so.1`, a path that does not exist on Android and cannot be created without
  root. Invoking it through `--library-path` would work for one process and break the 183
  `git-core` hardlinks, because the loader owns `argv[0]`. Instead `PT_INTERP` is rewritten at
  extraction time: the longer path is appended past the end of the file and the program header is
  repointed at it. The kernel reads the interpreter from that offset, every hardlink runs directly,
  and `git-add`, `git-diff`, `git-commit` and the rest keep their names.
- **`LD_LIBRARY_PATH` does the rest.** musl honours it, so the wrapper in `files/engine/bin` exports
  the library directory, `GIT_EXEC_PATH`, `GIT_TEMPLATE_DIR`, `GIT_CONFIG_NOSYSTEM` and the CA
  bundle, then execs the binary. `git --version` answers on the device and `/api/vcs/init` returns
  `200`.

Unpacking runs on its own thread at first run, guarded by a `.ready` marker, so a half-written tree
is deleted and rebuilt rather than half-used.

### Also in this build

- The Cambios panel creates the repository from its own button: `Cambios de Git` renders instead of
  the error screen.
- Everything from 3.8.71 stays: the DarkCode persona in `assets/darkcode.md` with `default_agent`
  pointing at it, the terminal PTY bridge via `OPENCODE_PTY_BIN` and `OPENCODE_PTY_SOCKET_DIR`, WARP
  with its chip and notification, the background fleet re-armed from `EngineService`, one 500 ms
  `Ticker`, timed rotations, **Buscar actualización** and **Diagnóstico**.

### Published APK

| | |
|---|---|
| Version | 3.8.72 |
| Version code | 177 |
| Size | 15 665 998 bytes |
| SHA-256 | `7c21e52847cf19e21610e754c74300ae5a6c525a29a1135dfbb80e2ea8bf1801` |
| Engine | OpenCode Infinite v2.66.0, `aarch64-linux-android` |
| git | 2.47.3 (Alpine v3.21, musl) |
