# DarkCode Infinite 3.8.6

## Qué es nuevo

Instalación limpia probada de punta a punta en un Galaxy A30s (Android 11) y en un OPPO A54
(Android 10). La interfaz carga, el agente responde y WARP entrega la primera dirección.

### El servidor arranca sin `shouldInterceptRequest`

La versión anterior firmaba las peticiones del WebView reescribiendo la respuesta desde
`shouldInterceptRequest`. Ese camino tiene que bufferear el cuerpo completo antes de devolverlo, y
el flujo de eventos del servidor nunca termina: el hilo del interceptor quedaba tomado para
siempre y la página dejaba de cargar cualquier cosa.

Ahora el WebView dialoga con un proxy de loopback (`ok/Proxy`) que reenvía byte a byte e inyecta
la credencial, y el servidor escucha dos puertos más arriba:

```
127.0.0.1:4098   proxy   (lo que ve la página)
127.0.0.1:4100   server
```

Los upgrades a WebSocket pasan por el mismo camino.

### Motor descargable

El APK pesa 4 MB. En el primer arranque baja `darkcode-engine-arm64.zip` (141 MB) desde esta
release, lo descomprime en `Download/DarkCode.ai/engine` y lo replica en el almacenamiento privado,
que es el único lugar ejecutable.

### Arranque desde almacenamiento privado

Desde Android 10 SELinux marca el directorio de datos de la app como `execute_no_trans`. Con
`targetSdk 28` el `exec` está permitido y además `Download` vuelve al modo legacy, sin scoped
storage. Es una decisión deliberada: sin ella el motor no arranca, con o sin permisos.

### Permisos

`WRITE_EXTERNAL_STORAGE` ya no lleva `maxSdkVersion="28"`. En Android 10 el permiso no existía y
toda escritura en `Download` fallaba con `EACCES`.

## Instalación

1. Instalá `DarkCode-Infinite-v3.8.6.apk`.
2. Abrí la app y aceptá el permiso de archivos.
3. Esperá la barra de progreso (≈141 MB).
4. Listo: la interfaz carga y WARP conecta.

## Verificación

`⋮ → Doctor` debe mostrar `engine: 2.4.5` y `jailbreak: OK`.

## Requisitos

Android 7.0+, `arm64-v8a`, 600 MB libres.
