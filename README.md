# Tienda reutilizable + desarrollo autónomo
Bootstrap local de una plantilla de tienda para Argentina. La ruta inicial de Next.js está en `apps/web` y el paquete reservado para la automatización local está en `tools/orchestrator`.

## Desarrollo local

Desde la raíz, con Node 24.19.0 y Corepack, la primera instalación requiere acceso al registro npm. Luego se puede abrir la web en `http://127.0.0.1:3000`.

```powershell
corepack.cmd pnpm install
corepack.cmd pnpm dev
```

Las verificaciones del workspace se ejecutan desde la misma carpeta.

```powershell
corepack.cmd pnpm lint
corepack.cmd pnpm typecheck
corepack.cmd pnpm test
corepack.cmd pnpm build
```

El informe distingue las comprobaciones ejecutadas de las pendientes por acceso al registro. [Resultados y plan](docs/BOOTSTRAP-LOCAL.md) · [Requisitos vinculantes](docs/REQUIREMENTS.md) · [Backlog con dependencias](backlog/SEED.md)
