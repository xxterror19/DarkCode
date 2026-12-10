# Arquitectura

## Reparto de responsabilidades

```
com.morgan.infinite
├── MainActivity              ciclo de vida, WebView, barra inferior
│   ├── ok/Boot              permisos, semilla de contraseña, purga de caché, proxy
│   ├── ok/Payload           descarga y despliegue del motor
│   ├── ok/Paths             resuelve la carpeta DarkCode.ai
│   ├── ok/EngineDir         resuelve qué juego de binarios usar
│   ├── ok/Proxy             proxy de loopback que firma las peticiones
│   ├── ok/Progress          ventana de progreso de la primera descarga
│   ├── ok/Menu              hoja del menú ⋮
│   └── ok/Ui                componentes visuales
├── BundledServer            proceso hijo, entorno, ciclo de vida
├── ConfigProvisioner        opencode.json y agents/jailbreak.md
├── Engine                   enlaces JNI a libinfinite.so
└── EngineService            arranque en segundo plano
```

## Arranque

```
MainActivity.onCreate
  ├── CrashSaver.install
  ├── Boot.firstRun          permisos + contraseña + purga de caché + Proxy.start
  ├── setContentView
  ├── lectura de prefs (puerto, contraseña, modo)
  ├── ConfigProvisioner      escribe ~/.config/opencode
  ├── BundledServer.start    en un hilo aparte
  │     ├── Payload.ensure   descarga si falta
  │     ├── EngineDir.of     elige filesDir/engine o nativeLibraryDir
  │     └── ProcessBuilder   liboc_ld.so … liboc_opencode.so serve --port 4100
  └── WebView.loadUrl        127.0.0.1:4098
```

## Por qué el motor no corre desde Download

Desde Android 10, `/sdcard` se monta `noexec`. Un ELF copiado ahí se lee pero no se ejecuta:
`Permission denied` en el primer `execve`.

Por eso el flujo es doble:

```
Download/DarkCode.ai/engine   ← visible, reemplazable a mano
        │  copia
        ▼
/data/data/com.morgan.infinite/files/engine   ← ejecutable
```

`Payload` copia con permiso `700` en cada arranque en que falte un archivo. La comparación es por
tamaño, así que es barata.

`EngineDir` prefiere el directorio privado y cae al `nativeLibraryDir` cuando la app se instaló con
el motor embebido. Las dos formas conviven sin banderas.

### La restricción que obliga a `targetSdk 28`

Con `targetSdk` 29 o superior, SELinux marca el directorio de datos de la app como `execute_no_trans`
denegado. El resultado es el mismo `EACCES` aunque el archivo tenga `x`:

```
/files/runtime/start.sh: /files/engine/liboc_ld.so: Permission denied
```

Bajar `targetSdk` a 28 es lo que habilita el `exec` desde almacenamiento privado. Es una decisión
deliberada, no un descuido:

| Efecto | Consecuencia |
|---|---|
| `exec` desde `files/` | permitido — el motor arranca |
| Almacenamiento | modo legacy, sin scoped storage |
| Escritura en `Download` | funciona en Android 10 con el permiso clásico |
| Instalación | Android 14 avisa que la app apunta a una versión vieja, pero instala |
| Play Store | no aplica: distribución por sideload |


## Autenticación

El servidor exige `Authorization: Basic opencode:<contraseña>` en todas las rutas. La contraseña
vive en `SharedPreferences("infinite")` y se fija en `Boot.seedPassword` en lugar de generarse al
azar: si dos procesos leen la misma clave en momentos distintos, la semilla elimina la carrera.

El cliente web es un bundle estático: llama `fetch('/api/...')` y no puede agregar el header. Su
service worker reenvía esas llamadas desde un contexto donde un header inyectado por la app no
llega. Reescribir la respuesta desde `shouldInterceptRequest` funciona para lecturas puntuales y
se cuelga en el flujo de eventos, porque el interceptor tiene que leer el cuerpo completo antes de
devolver uno.

Por eso `ok/Bridge` está retirado y el trabajo lo hace `ok/Proxy`, a nivel de socket:

```
WebView, pingServer, JS inyectado  ->  127.0.0.1:4098   (proxy)
opencode serve                     ->  127.0.0.1:4100   (servidor)
```

El proxy reenvía cada conexión byte a byte e inyecta la credencial cuando el cliente no la mandó.
Los upgrades a WebSocket pasan por el mismo camino. El puerto del servidor se calcula en
`BundledServer` como `prefs.port + 2`, así que la URL que ve la página no cambia nunca.

Un detalle del protocolo: el proxy fuerza `Connection: close` en cada petición. Con keep-alive la
segunda petición de una conexión viajaría sin firma y el servidor la rechazaría con 401.

## Inyección del WebView

El servidor sirve el bundle. La app agrega dos capas por JS:

| Capa | Qué hace |
|---|---|
| `__ocInfiniteComposer` | Reordena la barra del compositor para pantallas chicas |
| `__ocWallApply` | Fondo animado y paleta, leídos de `127.0.0.1:4099` |
| `__ocDoctor` | Diagnóstico: motor, agente, configuración |

Las tres se inyectan en `onPageFinished` y son idempotentes.

## Almacenamiento

| Ruta | Contenido | Permiso |
|---|---|---|
| `files/engine` | binarios ejecutables | `700` |
| `files/home` | `$HOME` del servidor | privado |
| `files/server.log` | stdout y stderr del proceso | privado |
| `files/home/.local/share/opencode/log` | log propio del servidor | privado |
| `Download/DarkCode.ai` | motor visible y archive | compartido |

En Android 10 la escritura en `Download` requiere `WRITE_EXTERNAL_STORAGE`. El manifiesto lo
declara **sin** `maxSdkVersion`, porque con el tope en 28 el permiso no existe en API 29 y toda
escritura falla con `EACCES`.
