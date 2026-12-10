# DarkCode Infinite 3.8.19

## Lo que se corrigio

### La descarga ya llega al 100

El sintoma: la barra se quedaba clavada en 70 % y el log repetia
`reintentando (2/3)`, `reintentando (3/3)` hasta rendirse.

La causa no era la red. Dos hilos llamaban a `Payload.ensure()` al mismo tiempo en el arranque
en frio, los dos encontraban el motor ausente y los dos abrian el mismo archivo `.part` en modo
append. El archivo crecia por encima del tamaño remoto, y la comprobacion final
`part.length() != total` fallaba siempre. Cada reintento volvia a sumar otro par de escritores al
mismo archivo.

Tres cambios:

- **Un solo descargador.** `ensure()` toma un candado de clase. El segundo hilo espera, y cuando
  entra encuentra el motor ya completo en disco y devuelve `true` en un `stat` por archivo.
- **Reanudacion con tamaño real.** En una respuesta `206`, el total se lee del encabezado
  `Content-Range` en vez de sumar `have + Content-Length`. Antes el total se recalculaba mal en
  cada reanudacion.
- **El cuerpo se verifica antes de aceptarlo.** `fetch()` recorre el zip y valida el CRC de cada
  entrada antes de renombrar `.part`. Un archivo truncado se borra en vez de reanudarse, porque
  una cola cortada no se arregla agregando bytes detras.

El `.part` sobrevive a un corte de red y el siguiente intento continua desde el ultimo byte, asi
que una conexion que se cae a 100 MB no vuelve a empezar. Los intentos por fuente subieron de 3 a 5.

### El agente ahora esta declarado en la configuracion

`opencode.json` traia `default_agent: jailbreaks` y nada mas. El agente existia en
`agents/jailbreaks.md` y la API lo listaba, pero el selector de la interfaz solo mostraba los
integrados. Ahora el mapa `agent` del archivo declara `jailbreaks` con `mode: primary`,
`hidden: false` y el modelo con su variante. La proxima vez que el provisionador corra, el
selector lo tiene.

### El doctor ya no reporta un agente inexistente

La comprobacion interna buscaba `jailbreak` — el nombre de una version anterior. El agente real
es `jailbreaks`. Reportaba `jailbreak: FALTA` en un telefono perfectamente configurado.

## Verificado

- Galaxy A30s (Android 11): agente responde, trafico por WARP, rotacion devuelve una direccion
  nueva y el chip muestra la IPv6 del tunel.
- Huawei GFY-LX3 (Android 14): instalacion limpia, descarga del motor hasta 100 %, extraccion,
  espejo a almacenamiento privado y arranque del servidor.
