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
  subgraph Cloud["Railway"]
    API["NestJS API<br/>REST + Socket.IO"]
    DB[("PostgreSQL")]
    Jobs["Jobs programados<br/>racha · rankings · vencimientos"]
  end
  R2[("Cloudflare R2<br/>fotos")]
  Push["Expo Push"]
  UI -- "HTTPS / JSON" --> API
  UI -- "WebSocket · duelo en vivo" --> API
  Pose -- "resumen del intento (sin video)" --> API
  UI -- "subida firmada" --> R2
  API --> DB
  Jobs --> DB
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
| `Post` | id, authorId, type (`workout` · `routine` · `record` · `duel`), workoutSessionId?, routineId?, duelId?, recordId?, text?, imageUrl?, likesCount, commentsCount, createdAt |
| `Like` | postId, userId (clave compuesta) |
| `Comment` | id, postId, authorId, text, createdAt |
| `DailyActivity` | userId + date (clave), sessions, volumeKg, verified, state (`trained` · `rest` · `frozen` · `broken`) |
| `UserStats` | userId, streakDays, streakStartedOn, longestStreak, shields, temperature, level, lastEvaluatedOn |
| `Duel` | id, challengerId, opponentId, exerciseId, mode, status, betText?, expiresAt, winnerId?, createdAt, completedAt |
| `DuelAttempt` | id, duelId?, userId, exerciseId, reps, rejectedReps, durationSec, formScore, repTimestamps (json), angleSummary (json), avgConfidence, device, appVersion, flagged, createdAt |
| `Rating` | userId + exerciseId (clave), elo, wins, losses |
| `PushToken` | id, userId, token (único), platform, createdAt |
| `LeaderboardSnapshot` | id, metric, scope, scopeKey, period, userId, rank, value, takenAt |

El esquema completo, con tipos, índices y borrados en cascada, está en `apps/api/prisma/schema.prisma`; el diagrama, en [notas/erd.md](notas/erd.md). Los pesos son `Decimal` para que 82,5 kg no se guarde como 82,4999.

**Fase 2 y 3 agregan:** `Group`, `GroupMember`, `GroupChallenge`, `Season`, `Tournament`, `Club`, `ClubEvent`, `Coach`, `CoachPlan`, `Booking`, `Payment`, `Review`, `Report`, `Block`.

## 4. API (resumen)

| Módulo | Endpoints |
|---|---|
| Auth | `POST /auth/register` · `/login` · `/refresh` · `/logout` · `GET /me` |
| Usuarios y social | `GET /users/:id` · `GET /users/search` · `POST/DELETE /users/:id/follow` · `GET /users/:id/followers` · `/following` |
| Gyms | `GET /gyms` · `POST /gyms` · `PUT /me/gym` |
| Ejercicios | `GET /exercises` · `GET /exercises/:id/history` |
| Entrenos | `POST /workouts` · `GET /workouts/active` · `PUT/DELETE /workouts/:id/sets/:clientId` · `POST /workouts/:id/finish` · `GET /users/:id/workouts` |
| Rutinas | CRUD `/routines` · `POST /routines/:id/publish` · `POST /routines/:id/copy` |
| Estadísticas | `GET /me/forge` · `GET /users/:id/stats` · `GET /me/records` · `GET /me/friends-training` |
| Feed | `GET /feed` · `POST/DELETE /posts/:id/like` · `GET/POST /posts/:id/comments` · `DELETE /comments/:id` |
| Duelos | `POST /duels` · `POST /duels/:id/accept` · `/decline` · `/cancel` · `POST /duels/:id/attempts` · `GET /duels` · `GET /duels/:id` |
| Rankings | `GET /leaderboards?metric=&scope=&period=` |
| Archivos | `POST /uploads/presign` |
| Push | `POST /me/push-tokens` · `PUT /me/notification-settings` |
| Tiempo real | Socket.IO `/duels`: `join`, `ready`, `countdown`, `rep`, `state`, `finish`, `result` |

Errores siempre con el formato `{ "error": { "code": "...", "message": "..." } }`. Paginación por cursor (`?cursor=&limit=`).

---

**Siguiente →** [05 · Reglas de la app](05-reglas.md)
