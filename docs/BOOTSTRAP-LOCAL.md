# Bootstrap local · 2 de diciembre de 2026

La carpeta contiene una web mínima con App Router y Tailwind, un paquete privado reservado para el orquestador y una prueba de independencia entre sus manifiestos. El [backlog](../backlog/SEED.md) registra el estado por issue.

**Verificación posterior a UI-01.** Se encontraron pnpm 11.1.2, el lockfile y las dependencias instaladas. `corepack.cmd pnpm install --offline --frozen-lockfile` devolvió 0. También pasaron lint, typecheck con los tipos de Next, cinco pruebas unitarias y el build de Next 16.4.6. Las tablas siguientes conservan la evidencia del primer intento. [Resultados actuales](design/backlog.md)

## BOOT-01 · Entorno observado en PowerShell

| Comando | Evidencia |
|---|---|
| `node --version`, `npm.cmd --version`, `corepack.cmd --version` | v24.19.0, 11.17.0 y 0.35.0 respectivamente |
| `git --version`, `git rev-parse --show-toplevel` | Git 2.55.0.windows.3. La carpeta carece de metadatos Git. La configuración efectiva contiene nombre y correo. |
| `Get-Command pnpm,docker,gh,supabase,vercel -ErrorAction SilentlyContinue` | Ninguno de esos cinco ejecutables se encontró en PATH. `wsl.exe -l -q` informó que WSL no está instalado. |
| `corepack.cmd pnpm install` | Código 1. Corepack intentó descargar pnpm 11.1.2 desde registry.npmjs.org y obtuvo `connect EACCES`. Reproducido con una caché temporal escribible. |
| `codex.cmd --version`, `codex.cmd login status` | CLI 0.167.0, método ChatGPT confirmado. En este sandbox el primer intento falló al resolver el perfil. Se repitió indicando al proceso hijo su directorio real de Codex. |
| `codex.cmd exec --help`, `codex.cmd features list` | La CLI reconoce ejecución efímera, JSONL, sandbox de lectura, resume y review. La característica `multi_agent` aparece estable y habilitada. |

Se hizo un intento efímero de sólo lectura con el método de login fijado a ChatGPT, sin claves API en el entorno del proceso hijo y sin cargar configuración de proveedores del usuario. Comando reproducible desde una terminal con el perfil correcto:

```powershell
'Responde OK sin usar herramientas.' | codex.cmd -a never exec --ignore-user-config -c forced_login_method=chatgpt -s read-only --ephemeral --skip-git-repo-check --json -
```

Terminó con código 1 y `failed to initialize in-process app-server client: Acceso denegado. (os error 5)`. Se observaron cero eventos JSONL. El uso por turno, la cuota restante y el momento de reinicio de la suscripción quedaron sin medir. La documentación describe el objeto `usage` de un turno completado. La política de admisión propuesta está en ADR-002. [Modo no interactivo de Codex](https://developers.openai.com/codex/noninteractive) · [Subagentes](https://developers.openai.com/codex/subagents) · [Decisiones](DECISIONS.md)

## BOOT-02 · Verificaciones

| Verificación ejecutada | Resultado |
|---|---|
| `npm.cmd test` | Código 0. Una prueba pasó. Comprueba que el manifiesto de la tienda puede instalarse sin una dependencia directa del orquestador. |
| `npm.cmd run lint` con el binario de Oxlint 1.78.0 de la caché | Código 0. La salida adicional con `--format json` registró 4 archivos, 136 reglas y 0 diagnósticos. |
| `tsc.cmd --project web/tsconfig.json --noEmit` en copia temporal de las fuentes | Código 0 con TypeScript 5.9.3 y tipos de React 19. Las rutas generadas por Next quedan pendientes. |
| Render de `RootLayout` y `HomePage` con `react-dom/server` 19.2.8 | Código 0. El HTML incluyó `lang="es-AR"`, el elemento principal y el mensaje de apertura. Esta prueba aislada omitió procesar el CSS. |
| `npm.cmd run typecheck`, `npm.cmd run build` | Código 1 en ambos casos. Corepack no pudo obtener pnpm, por lo que `next typegen` y `next build` no llegaron a ejecutarse. |

Para reproducir los checks parciales offline desde la raíz, la caché npm debe contener las versiones indicadas. Estos comandos usan una carpeta temporal y no modifican la instalación del usuario:

```powershell
$probe = New-Item -Type Directory -Path (Join-Path $env:TEMP ("caspian-" + [guid]::NewGuid()))
$cache = New-Item -Type Directory -Path (Join-Path $probe.FullName 'cache')
Copy-Item -LiteralPath (Join-Path $env:LOCALAPPDATA 'npm-cache/_cacache') -Destination $cache.FullName -Recurse
npm.cmd install --offline --ignore-scripts --no-audit --no-fund --prefix $probe.FullName --cache $cache.FullName oxlint@1.78.0 typescript@5.9.3 @types/react@19.2.18 @types/react-dom@19.2.4 react@19.2.8 react-dom@19.2.8
Copy-Item -LiteralPath apps/web -Destination (Join-Path $probe.FullName 'web') -Recurse
& (Join-Path $probe.FullName 'node_modules/.bin/oxlint.cmd') --format json --react-plugin --nextjs-plugin --deny-warnings apps tools tests
& (Join-Path $probe.FullName 'node_modules/.bin/tsc.cmd') --project (Join-Path $probe.FullName 'web/tsconfig.json') --noEmit
npm.cmd test
```

**Para completar BOOT-02.** En una terminal con acceso al registro, generar el lockfile, comprobar que pnpm lo acepta congelado y ejecutar los cuatro checks. Conservar el lockfile generado y registrar el resultado del build antes de avanzar. El build local de esta página no necesita cuentas de GitHub, Supabase ni Vercel.

```powershell
corepack.cmd pnpm install
corepack.cmd pnpm install --frozen-lockfile
corepack.cmd pnpm lint
corepack.cmd pnpm typecheck
corepack.cmd pnpm test
corepack.cmd pnpm build
```

## Plan de implementación

La tabla de dependencias y los criterios iniciales de cada issue están en el [backlog](../backlog/SEED.md). Se propone avanzar en este orden, con un máximo de dos tareas independientes y evitando cambios simultáneos al lockfile.

1. Cerrar las verificaciones pendientes de BOOT-01 y BOOT-02. Crear el historial Git y asociar el remoto cuando se conozca el repositorio autorizado.
2. Priorizar SEC-01 para delimitar permisos. En paralelo puede prepararse UI-01 sobre la web. CI-01 y DB-01 dependen de SEC-01. El esquema local de DB-01 habilita AUTH-01.
3. Construir la automatización local con ejecuciones supervisadas. AUTO-01 prueba el adaptador con datos sintéticos, AUTO-02 verifica la recuperación y habilita AUTO-03 y AUTO-04. AUTO-05 requiere ambos y CI-01. El piloto AUTO-06 requiere revisión humana para pasar a modo continuo. EXP-01 queda para después del piloto.
4. CMS-01 reúne autenticación e interfaz. A partir de ahí se pueden dividir duplicación (CMS-02), promociones (PROMO-01) y catálogo (SHOP-01). MEDIA-01 parte de AUTH-01 y DB-01. CMS-03 integra media y configuración. SHOP-02 reúne catálogo, media y promociones, y habilita CART-01. CHECKOUT-01 necesita carrito y configuración.
5. Completar la portada SHOP-03, SEO-01 y QA-01 con la revisión manual prevista. REL-01 depende de QA-01 y CI-01, más la autorización humana del entorno productivo.

**SEC-01, prioridad alta.** La propuesta de activos, límites de confianza, paths protegidos y responsables está disponible para revisión. La aceptación requiere contrastarla con los permisos efectivos del repositorio elegido y obtener aprobación humana y revisión independiente. La implementación de CI corresponde a CI-01. [Propuesta de seguridad](SECURITY.md)

## Configuración a cargo del titular

- **GitHub.** Identificar propietario, repositorio y rama principal. Autenticar la herramienta elegida localmente y comprobar permisos y protecciones al preparar SEC-01 y CI-01.
- **Codex.** Repetir el turno mínimo con la cuenta de ChatGPT en un sandbox operativo. Verificar reporte de uso y parada ante el límite de Codex. La operación continua queda pendiente del piloto y su aprobación.
- **Supabase.** Para DB-01 en Windows hacen falta el CLI y un motor compatible con Docker. El stack local puede arrancar sin vincular un proyecto remoto. El login y la selección de proyecto corresponden a una integración remota autorizada. [Desarrollo local de Supabase](https://supabase.com/docs/guides/local-development)
- **Vercel.** Elegir y autenticar la cuenta de desarrollo cuando se autorice una preview. Verificar allí elegibilidad y coste cero. La elección del proveedor y dominio comercial corresponde a REL-01. Gestionar las credenciales en sus herramientas locales. [Plan Hobby de Vercel](https://vercel.com/docs/plans/hobby)
