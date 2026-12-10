# DarkCode Infinite 3.8.13

## Lo que se corrigio

### El agente ya responde en cualquier telefono

El motor (`liboc_opencode.so`) corre bajo el glibc que viaja en el payload, y ese libc lee
`/etc/resolv.conf`. En Android ese archivo no existe, asi que `getaddrinfo` devolvia
`EAI_AGAIN` para cada hostname y ninguna peticion salia del proceso. El chat se quedaba con la
fila del usuario y un indicador girando para siempre.

Ahora la app levanta un tunel propio en `127.0.0.1:18130` que resuelve con el resolver de
Android y reenvia bytes. El motor siempre apunta ahi.

### La IP rota de verdad, y se ve

`libwireproxy.so` ahora viaja dentro del APK en `lib/arm64-v8a`. Antes no estaba y el tunel
nativo se negaba a arrancar con *"the built-in tunnel is missing from this build"*.

El tunel local intenta salir por WARP en **cada conexion**, no al arrancar: la ruta sube unos
segundos despues del boot y cambia en cada rotacion, mientras que el entorno del motor se
escribe una sola vez.

El boton **New IP** lo maneja la app, no el nativo. El nativo reinicia el tunel y despues lo
derriba cuando su propia comprobacion falla, y esa comprobacion depende de `curl`, que no
existe en `/system/bin`. Ahora el ciclo es `NONE` -> `WARP`, la medicion se hace en Java por el
sidecar y la direccion medida se escribe en el chip.

### curl

Se instala un sustituto en `files/engine/bin/curl`: pide `http://api.ipify.org` por el proxy con
`nc` y devuelve el cuerpo, que es una direccion. Sin TLS, sin dependencias.

## Verificado

- Galaxy A30s (Android 11): agente responde, trafico por WARP, rotacion devuelve una direccion nueva.
- Huawei GFY-LX3 (Android 14): instalacion y arranque.