# Entorno local de ingeniería

## URL pública de la tienda

`SITE_URL` define el origen utilizado para las URL canónicas, el sitemap y los datos estructurados. Configurarlo con el origen público aprobado, por ejemplo `https://tienda.example`, únicamente en el entorno de producción. Sin ese origen, `robots.txt` solicita que no se rastree el entorno y la tienda omite las URL canónicas. Para probar SEO en local, usar el origen y puerto de la Web local.

## Requisitos

- Windows con PowerShell y Git. Ejecutar los comandos desde la raíz del checkout o del worktree asignado.
- Node.js 24.x, según `engines.node` de [package.json](../../package.json). El proyecto fija Node.js 24.19.0 y el incidente se verificó con esa versión.
- Corepack disponible en `PATH`. Se verificó con Corepack 0.35.0. Usar `corepack.cmd pnpm` desde PowerShell para que Corepack seleccione `pnpm@11.1.2` a partir de `packageManager` en el manifiesto raíz. Esa invocación funciona sin habilitar el shim global `pnpm`.
- Codex CLI autenticado con ChatGPT para el orquestador, según [AUTONOMY.md](../AUTONOMY.md).

```powershell
node --version
corepack.cmd --version
corepack.cmd pnpm --version
```

## Permisos de Codex en Windows

La sesión de instalación necesita escritura en el worktree asignado, acceso de escritura a las cachés de Corepack y pnpm que utilice, y salida HTTPS a `registry.npmjs.org` para resolver o descargar paquetes que falten. Preparar las cachés en rutas permitidas por el perfil efectivo.

Tras el incidente, la configuración local verificada usó el sandbox nativo `unelevated` y un perfil administrado con permisos equivalentes a `workspace-write` y salida de red habilitada. En una instalación de Codex CLI que use la configuración clásica, estas son las claves correspondientes en el `config.toml` local de Codex. Si el cliente usa un perfil administrado, aplicar los permisos equivalentes mediante ese perfil. Los cambios de permisos requieren aprobación humana según [AUTONOMY.md](../AUTONOMY.md). [Referencia de configuración de Codex](https://learn.chatgpt.com/docs/config-file/config-reference)

```toml
sandbox_mode = "workspace-write"

[sandbox_workspace_write]
network_access = true

[windows]
sandbox = "unelevated"
```

## Incidente del 2 de diciembre de 2026

El [registro de arranque local](../BOOTSTRAP-LOCAL.md) recoge un `connect EACCES` al descargar pnpm desde el registro npm, incluso con una caché temporal escribible. En este equipo, la consulta al registro volvió a funcionar después de cambiar el sandbox de Windows de `elevated` a `unelevated`. Se verificó la instalación con la dependencia ya declarada y con la caché existente.

### Ejecución del adaptador en WSL2

La distribución de ejecución necesita `systemd`, un gestor de servicios de usuario activo y `bubblewrap`. El adaptador inicia cada intento en un ámbito de procesos propio y comprueba que quede vacío antes de devolver el resultado. Con bubblewrap oculta los sockets del gestor, los controles de cgroups, los discos de Windows y los procesos externos al ámbito del agente. Activar `systemd` y deshabilitar el lanzamiento de programas de Windows en el `/etc/wsl.conf` de esa distribución, y reiniciar la distribución para aplicar la configuración.

```ini
[boot]
systemd=true

[interop]
enabled=false
appendWindowsPath=false
```

El adaptador comprueba también el estado activo de los manejadores `WSLInterop*` en `/proc/sys/fs/binfmt_misc`. En la distribución de prueba de Caspian, la unidad `caspian-disable-windows-interop.service` desactiva los manejadores residuales después de `systemd-binfmt.service`. Comprobar que Ubuntu rechace ejecutar `cmd.exe` antes de correr los agentes.

La sesión de Codex en Ubuntu se autentica con ChatGPT. El checkout debe quedar bajo el directorio personal de Linux. El adaptador limita las escrituras a ese checkout, un directorio temporal por proceso y, si se configura `CODEX_HOME`, un perfil bajo `~/.local/state/caspian-codex`. Los perfiles de los agentes limitan sus herramientas al checkout asignado. Las credenciales de publicación quedan bajo el control del coordinador.

```powershell
corepack.cmd pnpm view '@radix-ui/react-dialog@1.3.1' version
pnpm --filter '@caspian/web' add -E '@radix-ui/react-dialog@1.3.1'
corepack.cmd pnpm --filter '@caspian/web' list '@radix-ui/react-dialog' --depth 0
corepack.cmd pnpm install --offline --frozen-lockfile
```

La consulta devolvió `1.3.1`. La instalación y la comprobación congelada sin red finalizaron con código 0. La lista de dependencias confirmó `@radix-ui/react-dialog@1.3.1` en `@caspian/web`. También pasaron lint, typecheck, las cinco pruebas unitarias y el build. Quedó pendiente verificar el diff porque Git no reconoció el directorio de esta sesión como un repositorio.

## Uso por el orquestador

Al preparar un worktree, comprobar las versiones y ejecutar `corepack.cmd pnpm install --frozen-lockfile` desde la raíz. Usar `--offline` cuando la caché contenga todas las dependencias. Reservar `pnpm add` para cambios de dependencias previstos en la tarea.

Si falla el acceso al registro, ejecutar primero la consulta `pnpm view` desde la misma sesión con la configuración efectiva. Registrar el comando, el código de salida y el error. Si el perfil bloquea la red o la escritura en caché, informar el bloqueo y seguir el flujo de aprobación de [AUTONOMY.md](../AUTONOMY.md).
