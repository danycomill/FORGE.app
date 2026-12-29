# 04 · Arquitectura

> Cómo se conectan la app, la API y la base de datos, cómo se organiza el repo y qué endpoints hay. Es referencia: alcanza con entender la idea general.

## 1. Diagrama

```mermaid
flowchart LR
  subgraph Phone["Teléfono · Expo / React Native"]
    UI["Pantallas FORGE"]
    Pose["Motor de pose<br/>cámara → esqueleto → reps"]
    Local["MMKV<br/>entreno en curso"]
  end
  subgraph Cloud["Railway + Supabase"]
    API["NestJS API (Railway)<br/>REST"]
    DB[("PostgreSQL (Supabase)")]
    Jobs["Trabajos de cada hora<br/>racha · rankings · avisos"]
    RT["Supabase Realtime"]
  end
  Files[("Supabase Storage<br/>fotos")]
  Push["Expo Push"]
  UI -- "HTTPS / JSON" --> API
  UI -- "WebSocket · duelo en vivo" --> RT
  Pose -- "resumen del intento (sin video)" --> API
  UI -- "subida firmada" --> Files
  API --> DB
  Jobs -- "dentro de la API" --> API
  API --> Push --> UI
  UI <--> Local
```

## 2. Estructura del repo

```
GYMAPP/                      ← raíz del repo
├─ apps/
│  ├─ mobile/                Expo + Expo Router
│  │  ├─ app/                rutas: (auth), (tabs)/index (Forja), ligas, arena, social, perfil…
│  │  └─ src/
│  │     ├─ ui/              design system: theme.ts + componentes
│  │     ├─ features/        workout, routines, social, arena, leagues, profile…
│  │     ├─ pose/            cámara, modelo, ángulos, contador de reps
│  │     └─ lib/             cliente API, auth, formato es-AR
│  └─ api/                   NestJS
│     ├─ src/modules/        auth, users, gyms, exercises, workouts, routines,
│     │                      stats, social, duels, leaderboards, uploads, push
│     └─ prisma/             schema.prisma, migraciones, seed
├─ packages/
│  └─ shared/                contratos zod, tipos, ejercicios, reglas de reps y de racha
├─ docs/                     el plan en orden (00 a 16), figma/ y notas/
└─ CLAUDE.md                 contexto para Claude Code
```

## 3. Modelo de datos

| Tabla | Campos clave |
|---|---|
| `User` | id, email, passwordHash, username, displayName, avatarUrl, bio, gymId, city, country, timezone, weeklyGoal, bodyweightKg, createdAt |
| `RefreshToken` | id, userId, familyId, tokenHash, expiresAt, revokedAt, createdAt |
| `AuthAttempt` | id, key, createdAt: intentos de auth para el rate limit (en Postgres porque la API no guarda estado en memoria) |
| `Gym` | id, name, address, city, country, lat, lng, createdById |
| `Exercise` | id, slug, name, muscleGroup, equipment, trackingType (`weight_reps` · `reps` · `time`), poseSupported |
| `WorkoutSession` | id, userId, routineId?, gymId?, title, status (`active` · `finished` · `discarded`), startedAt, endedAt, durationSec, volumeKg, setsCount, prCount, verified, checkinDistanceM |
| `WorkoutSet` | id (= clientId), sessionId, exerciseId, order, weightKg, reps, durationSec (ejercicios de tiempo), isPR, completedAt |
| `PersonalRecord` | id, userId, exerciseId, type (`max_weight` · `est_1rm` · `max_reps` · `camera_reps`), value, weightKg?, reps?, sessionId?, attemptId?, verified, achievedAt |
| `Routine` | id, authorId, title, description, isPublic, copiedFromId?, copiesCount, createdAt, updatedAt |
| `RoutineExercise` | routineId, exerciseId, order, targetSets, targetReps, notes |
| `Follow` | followerId, followingId, createdAt (clave compuesta) |
| `Post` | id, authorId, type (`workout` · `routine` · `record` · `duel` · `photo`), workoutSessionId?, routineId?, duelId?, recordId?, text?, imageUrl?, likesCount, commentsCount, createdAt |
| `Like` | postId, userId (clave compuesta) |
| `Comment` | id, postId, authorId, text (vacío si es solo una foto), imageUrl?, createdAt |
| `DailyActivity` | userId + date (clave), sessions, volumeKg, verified, state (`trained` · `rest` · `frozen` · `broken`) |
| `UserStats` | userId, streakDays, streakStartedOn, longestStreak, shields, temperature, level, lastEvaluatedOn |
| `Duel` | id, challengerId, opponentId, exerciseId, mode, status, betText?, expiresAt, winnerId?, createdAt, completedAt |
| `DuelAttempt` | id, duelId?, userId, exerciseId, reps, rejectedReps, durationSec, formScore, repTimestamps (json), angleSummary (json), avgConfidence, device, appVersion, flagged, createdAt |
| `Rating` | userId + exerciseId (clave), elo, wins, losses |
| `PushToken` | id, userId, token (único), platform, createdAt |
| `Run` | id (lo genera el teléfono), userId, startedAt, date, durationSec, distanceM, counts, capturedM2, stolenM2, reinforcedM2 |
| `ZoneHeat` | zone + userId (clave), heat, heatAt, lastOn, lat, lng (el centro de la celda) |
| `LeaderboardSnapshot` | id, metric, scope, scopeKey, period, userId, rank, value, takenAt |

El esquema completo, con tipos, índices y borrados en cascada, está en `apps/api/prisma/schema.prisma`; el diagrama, en [notas/erd.md](notas/erd.md). Los pesos son `Decimal` para que 82,5 kg no se guarde como 82,4999.

**Fase 2 y 3 agregan:** `Group`, `GroupMember`, `GroupChallenge`, `Season`, `Tournament`, `Club`, `ClubEvent`, `Coach`, `CoachPlan`, `Booking`, `Payment`, `Review`, `Report`, `Block`.

## 4. API (resumen)

| Módulo | Endpoints |
|---|---|
| Auth | `POST /auth/register` · `/login` · `/refresh` · `/logout` · `GET /me` |
| Usuarios y social | `GET /users/:id` · `GET /users/search` · `GET /users/suggestions` · `POST/DELETE /users/:id/follow` · `GET /users/:id/followers` · `/following` |
| Gyms | `GET /gyms` · `POST /gyms` · `PUT /me/gym` |
| Ejercicios | `GET /exercises` · `GET /exercises/:id/history` |
| Entrenos | `POST /workouts` · `GET /workouts/active` · `PUT/DELETE /workouts/:id/sets/:clientId` · `POST /workouts/:id/finish` · `GET /workouts/:id/share` · `GET /users/:id/workouts` |
| Rutinas | CRUD `/routines` · `POST /routines/:id/publish` · `POST /routines/:id/copy` · `GET /users/:id/routines` |
| Estadísticas | `GET /me/forge` · `GET /users/:id/stats` · `GET /me/records` · `GET /me/friends-training` |
| Feed | `GET /feed` · `POST /posts` (una foto) · `GET/DELETE /posts/:id` · `POST/DELETE /posts/:id/like` · `GET/POST /posts/:id/comments` · `DELETE /comments/:id` |
| Links | `GET /p/:id`: página pública con el botón "Abrir en FORGE" · `GET /privacidad`: política de privacidad |
| Duelos | `POST /duels` · `POST /duels/:id/accept` · `/decline` · `/cancel` · `POST /duels/:id/attempts` · `GET /duels` · `GET /duels/:id` |
| Rankings | `GET /leaderboards?metric=&scope=&period=` |
| Territorio | `POST /runs` · `GET /runs` · `GET /territory/map` · `GET /territory/me` · `GET /territory/league` · `GET /territory/gyms` · `DELETE /territory/me` |
| Archivos | `POST /uploads/presign` |
| Avisos | `GET /me/notifications` · `GET /me/notifications/unread` · `POST /me/notifications/read` · `GET /me/notification-settings` · `PUT /me/notification-settings` · `POST /me/push-tokens` · `DELETE /me/push-tokens` |
| Tiempo real | Canal de Supabase Realtime por duelo: `join`, `ready`, `countdown`, `rep`, `state`, `finish`, `result` |

Errores siempre con el formato `{ "error": { "code": "...", "message": "..." } }`. Paginación por cursor (`?cursor=&limit=`).

**Links para compartir (T-26):** WhatsApp no deja tocar un link `forge://`, así que "Copiar link" copia `{API_URL}/p/<id del post>`. La página no consulta la base ni dice de quién es el entreno: solo tiene el botón que abre la publicación en la app. Con un dominio propio se puede pasar a App Links y Universal Links, que abren la app directo.

## 5. Reglas por usar Railway y Supabase

- **La API no guarda estado en memoria:** Railway la reinicia en cada deploy, y puede haber más de una instancia. Nada de timers, `@nestjs/schedule` ni salas en memoria.
- **Conexión a la base:** `DATABASE_URL` usa el pooler en modo sesión (5432), siempre cifrada, y sirve también para las migraciones. La API deja abiertas hasta 5 conexiones durante 10 minutos sin uso, porque abrir una nueva suma casi un segundo al pedido. Si algún día hay muchas instancias, pasa al modo transacción (6543) y las migraciones usan `DIRECT_URL` (5432).
- **Migraciones:** se aplican en Railway antes de publicar cada versión. Tienen que ser compatibles con la versión anterior de la API, que sigue atendiendo hasta que termina el deploy.
- **Jobs:** en producción la API los corre sola una vez por hora (`JobsService`), porque Railway la tiene siempre prendida: rachas, rankings y después los recordatorios de racha. Todos son idempotentes. También se pueden correr a mano por endpoints internos protegidos con `CRON_SECRET`: `POST /internal/jobs/streak-reminders` (T-25) avisa, entre las 19 y las 22 de cada persona, a quien se le corta la racha o gasta un escudo si hoy no entrena. `POST /internal/jobs/streaks` (T-14) se llama una vez por hora con `Authorization: Bearer <CRON_SECRET>`: evalúa a quienes ya terminaron su día en su zona horaria. `POST /internal/jobs/leaderboards` (T-23) también se llama una vez por hora: guarda los rankings de la última semana cerrada, y si ya los guardó no hace nada.
- **Rate limit:** el general cuenta por instancia y es solo una primera barrera. El de auth (T-06) tiene que guardar los intentos en Postgres.
- **Data API de Supabase apagada:** la app nunca consulta la base directo. Si quedara prendida, las tablas de `public` sin RLS podrían leerse con la clave pública.
- **Fotos (T-18):** van a un bucket público de Storage, `fotos`, con tope de 5 MB y solo JPG, PNG y WebP: esos límites los hace cumplir el bucket. La API firma la subida de un archivo en `<tipo>/<id del usuario>/<uuid>`, y al guardar la foto comprueba que el link sea de esa carpeta. Quien tenga el link puede ver la foto. `SUPABASE_SECRET_KEY` vive solo en la API.
- **Región:** base en São Paulo (`sa-east-1`) y API en US East, porque Railway no tiene región en Sudamérica. Cada consulta suma unos 130 ms: conviene hacer pocas por pedido, y en paralelo. Dentro de una transacción van de a una, y se corta a los 15 segundos: nada de una consulta por fila. Con los 5 segundos que trae Prisma y un récord por consulta, un primer entreno de 12 ejercicios no se podía terminar.

---

**Siguiente →** [05 · Reglas de la app](05-reglas.md)
