# FORGE

App de gimnasio con red social, récords, rankings por gym y duelos 1 vs 1 donde la cámara cuenta las repeticiones. El plan completo está en [docs/00-EMPEZA-ACA.md](docs/00-EMPEZA-ACA.md).

## Estructura

| Carpeta           | Qué es                                                            |
| ----------------- | ----------------------------------------------------------------- |
| `apps/mobile`     | App Expo (SDK 58, Expo Router): rutas en `app/`, código en `src/` |
| `apps/api`        | API NestJS + Prisma + PostgreSQL                                  |
| `packages/shared` | Contratos zod y lógica de dominio, usados por la app y por la API |
| `docs`            | El plan, las reglas y las tasks                                   |

## Requisitos

- Node 22 LTS (22.22.1 o superior)
- pnpm 10: `npm install -g pnpm@10.34.9`
- Docker Desktop, o cualquier PostgreSQL 17 local
- En Windows, una ruta corta y sin espacios (`C:\dev\forge`) y `git config core.longpaths true`

## Levantar todo

```sh
pnpm install
docker compose up -d
cp apps/api/.env.example apps/api/.env
pnpm db:migrate
pnpm db:seed
pnpm dev
```

- API: http://localhost:3000/health
- Swagger: http://localhost:3000/docs

## Comandos

| Comando           | Qué hace                                            |
| ----------------- | --------------------------------------------------- |
| `pnpm dev`        | Compila `shared` y levanta la API, los dos en watch |
| `pnpm lint`       | ESLint y Prettier                                   |
| `pnpm format`     | Formatea el código (no toca `docs/`)                |
| `pnpm typecheck`  | TypeScript en todos los paquetes                    |
| `pnpm test`       | Tests; no necesitan base de datos                   |
| `pnpm build`      | Build de `shared` y de la API                       |
| `pnpm db:migrate` | Crea y aplica migraciones en local                  |
| `pnpm db:seed`    | Carga datos de desarrollo (vacío hasta T-08)        |

## App en el teléfono

La app corre en un dev build de EAS, no en Expo Go: la cámara usa módulos nativos.

1. Instalar el dev build en el Android: abrir desde el teléfono el link del último build `development` en expo.dev.
2. Copiar `apps/mobile/.env.example` como `apps/mobile/.env` y poner en `API_URL` la IP de la computadora en la red local.
3. Con el teléfono en la misma red Wi-Fi, correr `pnpm --filter mobile start` y abrir el proyecto desde el dev build o escaneando el QR con la cámara. Los cambios de JS se ven enseguida con Fast Refresh.

Hace falta un dev build nuevo solo si cambia algo nativo: una dependencia con código nativo, un plugin o `app.config.ts`. Se genera desde `apps/mobile` con `npx eas-cli@latest build --profile development --platform android`.

| Perfil de EAS | App en el teléfono                           | Para qué                                  |
| ------------- | -------------------------------------------- | ----------------------------------------- |
| `development` | FORGE Dev (`com.forgeapp.forge.dev`)         | Desarrollo: el JS viene de la computadora |
| `preview`     | FORGE Preview (`com.forgeapp.forge.preview`) | APK interno para probar sin computadora   |
| `production`  | FORGE (`com.forgeapp.forge`)                 | Tiendas                                   |

Cada perfil define su `API_URL` en `apps/mobile/eas.json`. Hasta que la API tenga URL pública, `preview` y `production` apuntan a `https://forge-api.invalid`, un dominio que nunca resuelve.

## Cómo trabajamos

Una task por rama (`feat/T-11-entreno-en-vivo`) y siempre por PR a `main`. La CI corre lint, typecheck, migraciones, tests y build en cada PR. Las credenciales van en `.env` (ignorado por git) o en Vercel, nunca en el repo.

## Deploy en Vercel y Supabase

**Supabase**

1. Crear un proyecto en São Paulo (`sa-east-1`).
2. Apagar la Data API en la configuración de API. La app solo habla con nuestra API; con la Data API prendida, las tablas sin RLS quedarían expuestas.
3. En **Connect**, copiar las dos conexiones del pooler: transacción (6543) y sesión (5432).

**Vercel**

1. Importar este repo con **Root Directory** `apps/api` y permitir archivos fuera de esa carpeta.
2. Cargar las variables, solo en el entorno Production:
   - `DATABASE_URL`: la conexión 6543, con `?uselibpqcompat=true&sslmode=require` al final.
   - `DIRECT_URL`: la conexión 5432, con `?sslmode=require` al final.
   - `SUPABASE_URL` y `SUPABASE_SECRET_KEY`: para las fotos (T-18). El bucket se crea una vez con `pnpm --filter api storage:setup`.
3. Desplegar y abrir `/health` y `/docs`.

Cada merge a `main` compila, aplica las migraciones pendientes y publica. Si una migración falla, sigue en línea la versión anterior. Los previews no migran y necesitan una `DATABASE_URL` de otra base para arrancar. Reglas completas en [docs/04-arquitectura.md](docs/04-arquitectura.md) §5.
