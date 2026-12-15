# 12 · Tasks · Semana 1 — Fundaciones

> **Demo del viernes:** Login real contra staging, tabs con el diseño FORGE, `/dev/ui` con componentes y el spike contando flexiones (go/no-go).
>
> Si una task dice dos semanas (por ejemplo "1–2"), arranca en esta y termina en la siguiente. Qué significa cada campo: [07-cronograma.md](07-cronograma.md) §2.

### T-00 · Kickoff: cuentas, accesos y decisiones
**Dueño:** A + B · **Semana:** 1 · **Prioridad:** P0 · **Estimación:** 0,5 d · **Área:** Setup · **Depende de:** — · **Figma:** —

**Objetivo:** Resolver el primer día todo lo que después bloquea: cuentas, accesos y las decisiones abiertas del plan.

**Incluye:**
- Repo privado en GitHub con acceso para los dos; `main` protegida y trabajo por PR.
- Cuentas: Expo (EAS), Vercel, Supabase y Sentry. Iniciar ya la inscripción en Apple Developer (USD 99/año, puede tardar 24–48 h) y Google Play Console (USD 25, pago único).
- Acceso al Figma para los dos. Conectar el MCP de Figma a Claude Code, o exportar cada frame como PNG a `docs/figma/`.
- Confirmar las decisiones de [10-antes-de-arrancar.md](10-antes-de-arrancar.md) y anotarlas ahí.
- Mover el proyecto a una ruta corta y sin espacios (p. ej. `C:\dev\forge`) antes de crear el repo: la ruta actual (`…\WEB DEVELOPMENT\GYMAPP`) tiene un espacio y los builds nativos de Android en Windows fallan con espacios o rutas largas.

**Criterios de aceptación:**
- [ ] El proyecto vive en una ruta sin espacios en las dos computadoras.
- [ ] Los dos pueden pushear y abrir PRs.
- [ ] Credenciales guardadas en un gestor compartido, nunca en el repo.
- [ ] Decisiones de [10-antes-de-arrancar.md](10-antes-de-arrancar.md) confirmadas por escrito.

**Notas para Claude:** sin código en esta task.

### T-01 · Monorepo, tooling y CI
**Dueño:** B · **Semana:** 1 · **Prioridad:** P0 · **Estimación:** 0,5 d · **Área:** Setup · **Depende de:** T-00 · **Figma:** —

**Objetivo:** Una sola estructura para la app, la API y el código compartido.

**Incluye:**
- pnpm workspaces: `apps/mobile`, `apps/api`, `packages/shared` (con `node-linker=hoisted` en `.npmrc` para Expo).
- TypeScript estricto con `tsconfig` base, ESLint, Prettier, Husky y lint-staged.
- Scripts raíz: `dev`, `lint`, `typecheck`, `test`, `db:migrate`, `db:seed`.
- GitHub Actions: lint, typecheck y tests en cada PR.
- `.env.example` por app, `.gitignore` y README con cómo levantar todo.

**Criterios de aceptación:**
- [x] `pnpm install && pnpm lint && pnpm typecheck` pasa en limpio en Windows.
- [ ] Un PR de prueba corre la CI en verde.
- [x] `packages/shared` se puede importar desde la app y desde la API.

**Notas para Claude:** Node 22 LTS. Solo estructura y configuración: la app Expo y la API se crean en T-02 y T-03.

### T-02 · App Expo base: navegación, fuentes y dev build
**Dueño:** A · **Semana:** 1 · **Prioridad:** P0 · **Estimación:** 1 d · **Área:** App · **Depende de:** T-01 · **Figma:** todas (tab bar)

**Objetivo:** El esqueleto de la app corriendo en un teléfono real con la navegación del MVP.

**Incluye:**
- Expo SDK 58 (React Native 0.88, Nueva Arquitectura), TypeScript y Expo Router en `apps/mobile`.
- Tabs Forja · Ligas · (+) · Arena · Social con un `TabBar` propio flotante (versión inicial; el estilo final sale de T-04). Perfil se abre desde el avatar.
- Grupo de rutas `(auth)` y guard de sesión (placeholder hasta T-07).
- Carga de Unbounded y Geist con splash screen.
- `eas.json` con perfiles `development`, `preview` y `production`; `app.config.ts` con `API_URL` por entorno.
- Dev build instalado en los Android de los dos.

**Criterios de aceptación:**
- [ ] El dev build abre en Android con las 5 entradas del tab bar y las fuentes correctas.
- [ ] Fast Refresh funciona contra el dev build.
- [ ] `pnpm --filter mobile typecheck` pasa.

**Notas para Claude:** no usar Expo Go (la cámara con ML necesita dev build). Fondo `#0D0C0A` y status bar clara desde el día 1.

### T-03 · API base NestJS + Postgres + deploy a staging
**Dueño:** B · **Semana:** 1 · **Prioridad:** P0 · **Estimación:** 1 d · **Área:** API · **Depende de:** T-01 · **Figma:** —

**Objetivo:** Una API desplegada desde el día 2, para que la app pruebe siempre contra un servidor real.

**Incluye:**
- NestJS en `apps/api` con un módulo por dominio en `src/modules/`.
- Config validada con zod; Prisma + PostgreSQL (Docker Compose en local).
- `GET /health`, validación global con zod (`nestjs-zod`), errores con formato único `{ error: { code, message } }`, logger pino, helmet, CORS y rate limit.
- Swagger en `/docs`.
- Deploy en Vercel (API) y Supabase (Postgres) con migraciones automáticas en cada deploy de producción.

**Criterios de aceptación:**
- [ ] `GET https://<staging>/health` responde 200.
- [ ] Swagger visible en staging.
- [ ] Una migración nueva se aplica sola al mergear a `main`.

**Notas para Claude:** ver [04-arquitectura.md](04-arquitectura.md) §2 para la estructura de módulos.

### T-04 · Design system en código
**Dueño:** A · **Semana:** 1 · **Prioridad:** P0 · **Estimación:** 2,5 d · **Área:** Diseño · **Depende de:** T-02 · **Figma:** 01–09

**Objetivo:** Todos los componentes del Figma como piezas reutilizables, para que cada pantalla sea armar con piezas ya hechas.

**Incluye:**
- Confirmar colores y medidas en Dev Mode y corregir [16-design-system.md](16-design-system.md) si algo difiere.
- Tema claro y oscuro: sacar los colores del tema claro de la página "FORGE v2 · Light (iOS)" y anotarlos en [16-design-system.md](16-design-system.md) §2.1; `theme.ts` con las dos paletas, `useTheme()` y la preferencia guardada en MMKV (el selector va en Ajustes).
- `src/ui/theme.ts` y componentes: Text (variantes), PrimaryButton, LightButton, IconButton, Card (normal y caliente), Pill, Chip, SegmentedControl, Avatar (iniciales, foto, aro, apilado), StatTiles, ProgressBar, SegmentedProgress, RingGauge, WeekStrip, YearHeatmap, RankingRow, Podium, DuelCard, BottomSheet, Toast, EmptyState, Skeleton y el TabBar final.
- Pantalla `/dev/ui` (solo en desarrollo) que muestra todos los componentes con datos de ejemplo.

**Criterios de aceptación:**
- [ ] `/dev/ui` muestra cada componente y, al lado de las capturas del Figma, coinciden colores, fuentes y radios.
- [x] Ningún color ni fuente hardcodeado fuera de `theme.ts`.
- [ ] `/dev/ui` se ve bien en los dos temas y cambiar de tema se aplica al instante.
- [ ] El RingGauge anima el progreso con Reanimated.

**Notas para Claude:** `expo-linear-gradient` para degradés, `react-native-svg` para el anillo y los mapas de calor, `lucide-react-native` para íconos. Todo lo necesario está en [16-design-system.md](16-design-system.md) §6 y §9.

### T-05 · Spike de detección de pose (go/no-go)
**Dueño:** B · **Semana:** 1 · **Prioridad:** P0 · **Estimación:** 2 d · **Área:** Cámara · **Depende de:** T-02 · **Figma:** —

**Objetivo:** Probar en la semana 1 lo más riesgoso del proyecto: contar flexiones con la cámara en teléfonos reales.

**Incluye:**
- Ruta `/dev/pose` con VisionCamera v5 (`useFrameOutput`), `react-native-vision-camera-resizer`, `react-native-fast-tflite` 3.x con MoveNet Lightning FP16 (opción principal de [06-camara-y-duelos.md](06-camara-y-duelos.md) §1.2) y el esqueleto dibujado con Skia.
- Ángulo de codo y línea del cuerpo; contador de flexiones con la máquina de estados de [06-camara-y-duelos.md](06-camara-y-duelos.md) §1.1.
- Medir FPS y latencia en los Android de los dos (y en un iPhone si hay).
- Resultados en `docs/notas/pose-spike.md`: librería elegida, FPS por equipo, aciertos, falsos positivos y problemas.

**Criterios de aceptación:**
- [ ] ≥ 20 FPS de inferencia en un Android de gama media.
- [ ] 10 flexiones completas = 10 contadas; 10 medias flexiones = 0 contadas.
- [ ] Decisión go/no-go escrita. Si es no-go, se prueba la opción alternativa de [06-camara-y-duelos.md](06-camara-y-duelos.md) §1.2 antes de terminar la semana 2.

**Notas para Claude:** el código del spike se reutiliza en T-20; mantener la lógica de ángulos y estados separada de la cámara. Liberar cada frame con `frame.dispose()`; cargar el modelo `.tflite` desde un archivo/URI y no con `require()` (falla en release de Android). VisionCamera v5 no tiene config plugin: permisos de cámara en `app.json`. Si MoveNet no llega a los criterios, probar `react-native-executorch` con YOLO26 Pose sobre el mismo pipeline.

### T-06 · Auth API: registro, login y refresh
**Dueño:** B · **Semana:** 1 · **Prioridad:** P0 · **Estimación:** 1 d · **Área:** API · **Depende de:** T-03 · **Figma:** —

**Objetivo:** Cuentas con email y contraseña, seguras desde el principio.

**Incluye:**
- Tabla `User` mínima: email, passwordHash, username único (sin distinguir mayúsculas), displayName.
- `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /me`.
- argon2 para contraseñas; access token JWT de 15 min; refresh token rotativo de 30 días guardado hasheado; logout lo revoca.
- Rate limit en auth guardado en Postgres ([04-arquitectura.md](04-arquitectura.md) §5) y mensajes que no revelan si un email existe.

**Criterios de aceptación:**
- [x] Tests e2e de registro, login, refresh con rotación y logout.
- [x] Credenciales inválidas → 401 con el formato de error estándar.
- [x] Contratos zod de request y response en `packages/shared`.

**Notas para Claude:** nada de librerías de auth externas; `@nestjs/jwt` + guards.

### T-07 · Login, registro y onboarding en la app
**Dueño:** A · **Semana:** 1–2 · **Prioridad:** P0 · **Estimación:** 1,5 d · **Área:** App · **Depende de:** T-04, T-06 · **Figma:** nuevas (`16-design-system.md` §8)

**Objetivo:** Que un usuario nuevo cree su cuenta y quede listo para entrenar en menos de un minuto.

**Incluye:**
- Bienvenida, Registro y Login con el estilo FORGE.
- Onboarding en 4 pasos: usuario + foto (opcional), gym (buscar o crear; con datos simulados hasta que esté T-10), meta semanal (3–6 días) y peso corporal (opcional).
- Cliente HTTP con refresh automático; tokens en `expo-secure-store`.
- Guard de rutas: sin sesión → `(auth)`; sin onboarding → onboarding.
- Cerrar sesión desde Ajustes.

**Criterios de aceptación:**
- [ ] Registro → onboarding → Forja en un dispositivo real contra staging. *(Probado en un Android real contra la API local el 15/12. Falta repetirlo contra staging cuando T-03 esté desplegada.)*
- [x] Cerrar y reabrir la app mantiene la sesión; un access token vencido se renueva solo.
- [x] Los errores de validación aparecen en el campo que corresponde.

**Notas para Claude:** formularios con react-hook-form + los schemas zod de `packages/shared`.

**Cómo quedó (15/12/2026):** el onboarding guarda nombre, meta, peso y zona horaria con `PATCH /me`. La foto llega con T-18 (subida de imágenes), y el gym se elige de una lista simulada que todavía no se guarda, hasta T-10. La API no guarda si el onboarding terminó: la app lo marca por cuenta en el teléfono, así que en un teléfono nuevo vuelve a aparecer, con los datos ya cargados.

---

**Siguiente →** [13 · Tasks · Semana 2](13-tasks-semana-2.md)
