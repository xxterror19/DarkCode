# DarkCode Infinite

Cliente Android para un motor **OpenCode** empaquetado. Trae la interfaz web completa, un agente
preconfigurado y un motor de rotación de IP sobre WARP que cambia de dirección cuando una se agota.

Todo vive dentro de la app. No hace falta Termux, ni root, ni una PC.

```
com.morgan.infinite  ·  arm64-v8a  ·  Android 7.0+ (API 24)
```

---

## Índice

- [Qué es](#qué-es)
- [Cómo funciona](#cómo-funciona)
- [Instalación](#instalación)
- [Primer arranque](#primer-arranque)
- [La carpeta DarkCode.ai](#la-carpeta-darkcodeai)
- [El motor de rotación](#el-motor-de-rotación)
- [Releases](#releases)
- [Solución de problemas](#solución-de-problemas)
- [Compilar desde cero](#compilar-desde-cero)
- [Aviso](#aviso)

---

## Qué es

DarkCode Infinite es una app que levanta un servidor OpenCode **dentro del teléfono** y lo muestra
en un WebView a pantalla completa. El servidor escucha sólo en `127.0.0.1`, así que nada de esto
sale a la red local.

Encima del servidor corre un motor nativo escrito en Rust que:

- levanta un proxy WARP local en `127.0.0.1:18120`
- verifica la IP de salida antes de darla por buena
- cuando una IP se agota, registra una identidad nueva en Cloudflare y vuelve a conectar
- repite el ciclo hasta encontrar una dirección que responda

Entre el motor y WARP hay un túnel de Java en `127.0.0.1:18130` que resuelve nombres con el
resolver de Android. Sin él, el glibc del payload no tiene `/etc/resolv.conf` y ninguna petición
sale del proceso.

El agente `jailbreaks` viene escrito y activo de fábrica, con
`opencode/deepseek-v4.1-flash-free#max` fijo. El servidor arranca solo. La app abre directo en la
conversación.

| Pieza | Dónde vive | Qué hace |
|---|---|---|
| Interfaz | WebView → `127.0.0.1:4098` | UI completa de OpenCode |
| Servidor | `liboc_opencode.so` | API, sesiones, agentes, herramientas |
| Cargador | `liboc_ld.so` | Enlaza el servidor con su libc propia |
| WARP | `libwireproxy.so` | Transporte por el sidecar en `18120` |
| Túnel | Java, `18130` | Resuelve DNS y reenvía bytes hacia el sidecar |
| Rotador | Java, `ok/Rotate` | Ciclo `NONE` → `WARP`, medición, chip de IP |
| Barra | Java nativo | Estado, `New IP`, `Auto`, `History`, menú `⋮` |

---

## Cómo funciona

```
┌──────────────────────────────────────────────────┐
│  MainActivity                                    │
│  ├─ Bootstrap      permisos, caché, motor        │
│  ├─ Payload        descarga del motor (1ª vez)   │
│  ├─ BundledServer  lanza el proceso              │
│  └─ WebView        http://127.0.0.1:4098         │
└──────────────────────────────────────────────────┘
        │
        ├── liboc_ld.so  →  liboc_opencode.so serve --port 4098
        │
        └── libinfinite.so  →  WARP  →  rotación de IP
```

En el primer arranque, si el motor no está en el teléfono, `Payload` descarga el archivo de la
release, lo descomprime en `Download/DarkCode.ai/engine` y lo replica en el almacenamiento privado
de la app. A partir de ahí el arranque es instantáneo y no vuelve a tocar la red.

La descarga muestra porcentaje, megabytes, velocidad y tiempo restante, y termina siempre en 100:
el archivo parcial sobrevive a un corte y el siguiente intento continúa desde el último byte. Si
el archivo llega completo pero no pasa la verificación, se borra y se vuelve a pedir.

---

## Instalación

1. Descargá `DarkCode-Infinite.apk` desde la pestaña [Releases](../../releases/latest).
2. Permití la instalación de orígenes desconocidos cuando el sistema lo pida.
3. Abrí la app y aceptá el permiso de archivos.

El APK pide almacenamiento porque la primera ejecución escribe en `Download/DarkCode.ai`. En
Android 11 o superior el sistema oculta la carpeta compartida detrás de un selector; aceptá el
acceso completo para que el motor pueda descomprimirse ahí.

> **Nota:** no se puede instalar sobre una versión firmada con otra clave. Si venís de una compilación
> propia, desinstalá primero y volvé a entrar. Perderás las sesiones guardadas.

---

## Primer arranque

Lo que pasa, en orden:

1. La app pide los permisos que necesita.
2. Si falta el motor, aparece una barra de progreso y empieza la descarga (**≈141 MB**).
3. El archivo se descomprime en `Download/DarkCode.ai/engine`.
4. Los binarios se copian al almacenamiento privado, que es el único lugar ejecutable.
5. El servidor arranca y el WebView carga la interfaz.
6. WARP conecta y muestra la primera IP.

Si cerrás la app a mitad de la descarga, el archivo parcial queda en el almacenamiento privado y el
próximo arranque continúa desde ese byte. Si el archivo llegó entero pero el descomprimido falla,
se borra y se reintenta desde cero.

---

## La carpeta DarkCode.ai

```
/sdcard/Download/DarkCode.ai/
├── engine/                       motor listo para usar
│   ├── liboc_ld.so               cargador
│   ├── liboc_opencode.so         servidor OpenCode
│   ├── liboc_libc.so             libc portátil
│   ├── liboc_libm.so             matemática
│   ├── liboc_libdl.so            cargador dinámico
│   ├── liboc_libpthread.so       hilos
│   ├── liboc_librt.so            tiempo real
│   ├── liboc_libutil.so          utilidades
│   ├── liboc_libgcc_s.so         soporte de gcc
│   ├── liboc_libresolv.so        resolución DNS
│   ├── liboc_libnss_dns.so       DNS vía NSS
│   ├── liboc_libnss_files.so     /etc/hosts vía NSS
│   ├── liboc_libnss_compat.so    NSS de compatibilidad
│   ├── liboc_rg.so               ripgrep
│   ├── liboc_rgx.so              extensión de ripgrep
│   ├── libwireproxy.so           WARP
│   ├── libseed.so                semilla del entorno
│   └── librestore.so             restauración del entorno
├── darkcode-engine-arm64.zip     archivo original (se borra al instalar)
└── MANIFEST.json                 tamaños y hashes
```

La carpeta es tuya. Podés reemplazar el motor a mano: si dejás un juego de binarios válido en
`engine/` y borrás el almacenamiento privado de la app, el próximo arranque los toma de ahí sin
descargar nada.

`MANIFEST.json` no es obligatorio para que la app funcione, pero sirve para auditar qué versión del
motor tenés instalada.

---

## El motor de rotación

| Control | Qué hace |
|---|---|
| **New IP** | Fuerza una rotación inmediata. Tiene 10 minutos de margen antes de rendirse. |
| **Auto: on / off** | Rota sola cuando el proveedor devuelve límite alcanzado. |
| **History** | Últimas direcciones usadas y cuántas peticiones aguantó cada una. |
| **⋮ → Doctor** | Estado del motor, del agente y de la configuración. |

Cuando un pedido choca con el límite de una dirección, el motor:

1. da esa IP por agotada y la anota
2. registra una identidad nueva en Cloudflare, con espera creciente si el registro falla
3. levanta el túnel otra vez
4. comprueba la dirección contra un endpoint de eco
5. repite hasta que una responda

No hay techo de intentos. Un `0` en el contador significa exactamente eso: sin límite. Si una IP no
aparece, el motor sigue girando hasta que aparezca.

---

## Releases

Cada release publica dos cosas:

| Archivo | Tamaño | Contenido |
|---|---|---|
| `DarkCode-Infinite-vX.Y.Z.apk` | ~4 MB | App completa, sin motor |
| `darkcode-engine-arm64.zip` | ~141 MB | Motor para `Download/DarkCode.ai/engine` |

El APK liviano consulta siempre:

```
https://github.com/xxterror19/DarkCode/releases/latest/download/darkcode-engine-arm64.zip
```

Ese enlace se resuelve solo contra la última release publicada. Si subís un motor nuevo, la app lo
baja en el siguiente arranque sin actualizar el APK.

Para publicar una versión nueva hace falta el token de GitHub con permiso `repo`:

```bash
gh release create v1.0.0 \
  --title "DarkCode Infinite 1.0.0" \
  --notes-file docs/RELEASE-NOTES.md \
  dist/DarkCode-Infinite-v1.0.0.apk \
  dist/darkcode-engine-arm64.zip \
  dist/MANIFEST.json
```

---

## Solución de problemas

| Síntoma | Causa | Qué hacer |
|---|---|---|
| «No se puede acceder a este servidor» | El servidor no arrancó o el WebView conserva una respuesta vieja | `⋮ → Doctor`. Si el motor no aparece, `⋮ → Log del servidor`. |
| La descarga no pasa del 0 % | Sin red, o el proxy interceptando | Probá con datos móviles; el motor usa WARP pero la descarga va directo. |
| «falta liboc_…» en el log | Descompresión incompleta | Borrá `Download/DarkCode.ai` y volvé a abrir la app. |
| El agente `jailbreaks` no aparece en el selector | Configuración sin escribir | `⋮ → Reparar configuración`, después reiniciá. |
| WARP conecta pero la IP no cambia | El túnel quedó con la sesión anterior | `Auto: off` → `New IP` → `Auto: on`. |
| Instalación rechazada | Firma distinta | Desinstalá la versión anterior. |

El log del servidor está en `⋮ → Log del servidor`. Se lee en pantalla, sin cable.

---

## Compilar desde cero

```bash
# motor nativo (Rust, aarch64)
cargo build --release --target aarch64-linux-android -p infinite-core

# código Java de apoyo
javac --release 11 -encoding UTF-8 -classpath android.jar -d classes $(find src -name '*.java')
d8 --release --min-api 24 --lib android.jar --output dex classes/**/*.class

# empaquetar, alinear y firmar
zipalign -f -p 4 app-raw.apk app-aligned.apk
apksigner sign --ks oc-v23.key --ks-key-alias oc --out DarkCode-Infinite.apk app-aligned.apk
```

El resultado es un APK sin motor: la primera ejecución descarga el zip de la release.

---

## Aviso

Este repositorio publica únicamente el binario compilado y su motor. No incluye el código fuente de
la app ni del servidor. El uso queda bajo responsabilidad de quien instala.
