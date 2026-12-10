# Instalación detallada

## Antes de empezar

| Requisito | Detalle |
|---|---|
| Android | 7.0 (API 24) o superior |
| Arquitectura | `arm64-v8a` |
| Espacio libre | 600 MB (141 MB de descarga + 320 MB descomprimido + copia privada) |
| Red | Wi-Fi recomendado para la primera ejecución |

El motor pesa más que la app. La app son 13 MB; el motor, 141 MB comprimidos.

## Paso a paso

### 1. Descargar el APK

Desde [Releases](../../releases/latest), el archivo `DarkCode-Infinite-vX.Y.Z.apk`.

### 2. Permitir la instalación

El navegador del teléfono pide permiso para instalar aplicaciones de esa fuente. Aceptá y continuá.

Si el sistema bloquea la instalación sin explicación, revisá:

- Ajustes → Seguridad → Orígenes desconocidos
- Ajustes → Aplicaciones → Acceso especial → Instalar apps desconocidas

### 3. Abrir la app

En el primer arranque la app pide:

1. **Archivos y contenido multimedia** — para escribir el motor en `Download/DarkCode.ai`.
2. **Notificaciones** (Android 13+) — para el estado del motor en segundo plano.

Sin el permiso de archivos la descarga falla y el servidor no arranca.

### 4. Esperar la descarga

Aparece una barra de progreso:

```
descargando 34 MB de 141 MB
```

Tarda entre 1 y 6 minutos según la conexión. No cierres la app. Si se interrumpe, el próximo
arranque descarta el archivo parcial y empieza de nuevo.

### 5. Primera conexión

Cuando termina:

```
descomprimiendo
instalando motor
motor listo
```

El servidor arranca, la interfaz carga y WARP conecta. La barra inferior muestra la IP asignada.

## Verificar que quedó bien

`⋮ → Doctor` tiene que mostrar:

```
engine: 2.4.5  pid: <número>
default_agent: jailbreak
agents: build, jailbreak
jailbreak: OK
```

Si `jailbreak: FALTA`, la configuración no se escribió: `⋮ → Reparar configuración` y reiniciá.

## Reinstalar sin perder datos

`adb install -r -d` mantiene los datos. Desde el teléfono, instalar encima del APK viejo también
los conserva, siempre que la firma sea la misma.

Se pierde todo si cambiás de firma o desinstalás.

## Desinstalación limpia

```bash
adb uninstall com.morgan.infinite
```

Eso borra el almacenamiento privado, pero **no** `Download/DarkCode.ai`. Si querés recuperar los
~460 MB:

```
/sdcard/Download/DarkCode.ai/
```

Borrarla a mano es seguro: la app la reconstruye en el próximo arranque.
