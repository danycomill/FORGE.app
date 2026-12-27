# FORGE — contexto para Claude Code

App móvil de gimnasio con red social, récords, rankings por gym y duelos 1 vs 1 donde la cámara cuenta las repeticiones. Estado: plan terminado; el código arranca con la task T-01.

## Leer antes de trabajar
El plan está en `docs/`, un tema por archivo y numerado en orden de lectura. El índice es `docs/00-EMPEZA-ACA.md`.
- Tasks T-00 a T-28, una semana por archivo: `docs/12-tasks-semana-1.md` a `docs/15-tasks-semana-4.md`. Cada una tiene dueño, dependencias y criterios de aceptación. Una task por sesión y por rama (`feat/T-11-entreno-en-vivo`).
- Alcance: `docs/02-que-entra-al-mvp.md`. Stack, repo, modelo de datos y API: `docs/03-tecnologias.md` y `docs/04-arquitectura.md`.
- Reglas de negocio (racha, temperatura, récords, check-in, rankings): `docs/05-reglas.md`. Detección de pose, reglas de reps, duelos y anti-trampa: `docs/06-camara-y-duelos.md`.
- Decisiones del equipo (tabs, racha, duelos, nombre, idioma, perfiles): `docs/10-antes-de-arrancar.md`.
- `docs/16-design-system.md`: colores, tipografías, medidas y componentes extraídos del Figma. Las pantallas tienen que verse como el Figma.
- Figma: https://www.figma.com/design/9ZNQKqvNiqKUsHJdp2JWwj/ (archivo "PULSE — Gym app prototype (iPhone)"; la app se llama FORGE en las pantallas).
  - Página "FORGE · App" (nodo 0:1), frames 01 a 09: pantallas, componentes y **tema oscuro**. Es la referencia de diseño.
  - Página "FORGE v2 · Light (iOS)" (nodo 78:2): de acá se toman **solo los colores del tema claro**. Sus funciones extra (Nutrición, registro con mapa) no entran.
  - Página "FORGE v2 · Pitch completo" (nodo 52:2): no se usa para la app.
- Temas: la app tiene **tema claro y oscuro** y el usuario elige cuál ve desde Ajustes. Ningún color fuera de los tokens de `theme.ts`, así las dos paletas cambian juntas.

## Stack
- App: Expo SDK 58 (React Native 0.88, Nueva Arquitectura), TypeScript, Expo Router, TanStack Query, Zustand + MMKV, Reanimated 4, Skia, VisionCamera v5 + react-native-fast-tflite (MoveNet Lightning).
- API: NestJS + Prisma + PostgreSQL, zod (`nestjs-zod`). API en Railway; base, archivos, jobs y tiempo real en Supabase (reglas en `docs/04-arquitectura.md` §5).
- Monorepo pnpm: `apps/mobile`, `apps/api`, `packages/shared`.

## Reglas
- TypeScript estricto.
- Contratos de request/response solo en `packages/shared` (zod), usados por la app y por la API.
- Lógica de dominio pura (racha, PR, reglas de reps, ELO) en `packages/shared`, con tests.
- UI: colores (de la paleta del tema activo, claro u oscuro), fuentes, radios y espaciados solo desde `apps/mobile/src/ui/theme.ts`. Unbounded para números y títulos, Geist para texto.
- Formato es-AR (`8.420`, `82,5 kg`) con un único helper de formato.
- Errores de la API con forma `{ "error": { "code", "message" } }`; paginación por cursor.
- Sin Expo Go: dev builds con EAS (la cámara usa módulos nativos).
- La cámara procesa todo en el teléfono: nunca subir video. La ubicación solo se usa para el check-in y no se guarda.
- Si cambia una regla, un contrato o el alcance, actualizar primero el doc en `docs/` y después el código.
- Los archivos de `docs/` alimentan el tablero compartido: no cambiar sus nombres ni el formato de las tasks (`### T-xx · Título` y la línea `**Dueño:** … · **Semana:** …`) sin republicar el tablero.

## Comandos (se crean en T-01)
`pnpm dev` · `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm db:migrate` · `pnpm db:seed`

## Terminado
Criterios de la task cumplidos y marcados en su archivo de tasks (`docs/12-…` a `docs/15-…`), lint + typecheck + tests en verde, probado en un Android real y subido con push directo a `main`.

## Git
- Sin pull requests: se commitea y se hace push directo a `main`. Nunca force push a `main`.
- Antes de cada push: lint + typecheck + tests en verde.
- Cada commit lleva el ID de la task y dice concretamente qué se hizo: `feat(T-07): pantalla de registro con validación de usuario y email`. Nada de mensajes genéricos.
- Tests de la API: necesitan Postgres en `localhost:5432` con usuario, contraseña y base `forge` (docker-compose o Postgres instalado en la máquina).
