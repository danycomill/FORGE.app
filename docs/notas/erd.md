# Diagrama entidad-relación (MVP)

Generado a mano desde `apps/api/prisma/schema.prisma` (T-08). Si cambia el esquema, actualizar este diagrama en el mismo PR. Los campos de cada tabla están en [04-arquitectura.md](../04-arquitectura.md) §3; acá van solo las claves y las relaciones.

```mermaid
erDiagram
  User ||--o{ RefreshToken : "sesiones"
  User ||--o{ PushToken : "teléfonos"
  User }o--o| Gym : "entrena en"
  User ||--o| UserStats : "racha y nivel"
  User ||--o{ DailyActivity : "un día"
  User ||--o{ Run : "corre"
  User ||--o{ ZoneHeat : "grados en una celda"

  Gym ||--o{ WorkoutSession : "check-in"
  User ||--o{ WorkoutSession : "entrena"
  Routine |o--o{ WorkoutSession : "se arma desde"
  WorkoutSession ||--o{ WorkoutSet : "series"
  Exercise ||--o{ WorkoutSet : ""

  User ||--o{ PersonalRecord : "récords"
  Exercise ||--o{ PersonalRecord : ""
  WorkoutSession |o--o{ PersonalRecord : "logrado en"
  DuelAttempt |o--o{ PersonalRecord : "verificado por cámara"

  User ||--o{ Routine : "autor"
  Routine |o--o{ Routine : "copiada de"
  Routine ||--o{ RoutineExercise : "ejercicios"
  Exercise ||--o{ RoutineExercise : ""

  User ||--o{ Follow : "sigue (followerId)"
  User ||--o{ Follow : "lo siguen (followingId)"

  User ||--o{ Post : "publica"
  WorkoutSession |o--o{ Post : ""
  Routine |o--o{ Post : ""
  Duel |o--o{ Post : ""
  PersonalRecord |o--o{ Post : ""
  Post ||--o{ Like : ""
  User ||--o{ Like : ""
  Post ||--o{ Comment : ""
  User ||--o{ Comment : ""

  User ||--o{ Duel : "reta (challengerId)"
  User ||--o{ Duel : "es retado (opponentId)"
  User |o--o{ Duel : "gana (winnerId)"
  Exercise ||--o{ Duel : ""
  Duel |o--o{ DuelAttempt : "intentos (sin duelo = test de récord)"
  User ||--o{ DuelAttempt : ""
  Exercise ||--o{ DuelAttempt : ""

  User ||--o{ Rating : "ELO por ejercicio"
  Exercise ||--o{ Rating : ""

  User ||--o{ LeaderboardSnapshot : "puesto semanal"

  User {
    uuid id PK
    string email UK
    string username UK
    uuid gymId FK
  }
  RefreshToken {
    uuid id PK
    uuid userId FK
    uuid familyId
    string tokenHash UK
  }
  AuthAttempt {
    bigint id PK
    string key
  }
  PushToken {
    uuid id PK
    uuid userId FK
    string token UK
  }
  Gym {
    uuid id PK
    uuid createdById FK
    float lat
    float lng
  }
  Exercise {
    uuid id PK
    string slug UK
    bool poseSupported
  }
  WorkoutSession {
    uuid id PK
    uuid userId FK
    uuid routineId FK
    uuid gymId FK
    enum status
  }
  WorkoutSet {
    uuid id PK "clientId de la app"
    uuid sessionId FK
    uuid exerciseId FK
  }
  PersonalRecord {
    uuid id PK
    uuid userId FK
    uuid exerciseId FK
    enum type
  }
  Routine {
    uuid id PK
    uuid authorId FK
    uuid copiedFromId FK
  }
  RoutineExercise {
    uuid routineId PK
    int order PK
    uuid exerciseId FK
  }
  Follow {
    uuid followerId PK
    uuid followingId PK
  }
  Post {
    uuid id PK
    uuid authorId FK
    enum type
  }
  Like {
    uuid postId PK
    uuid userId PK
  }
  Comment {
    uuid id PK
    uuid postId FK
    uuid authorId FK
  }
  DailyActivity {
    uuid userId PK
    date date PK
    enum state
  }
  UserStats {
    uuid userId PK
  }
  Duel {
    uuid id PK
    uuid challengerId FK
    uuid opponentId FK
    uuid winnerId FK
    enum status
  }
  DuelAttempt {
    uuid id PK
    uuid duelId FK
    uuid userId FK
    bool flagged
  }
  Rating {
    uuid userId PK
    uuid exerciseId PK
    int elo
  }
  Run {
    uuid id PK
    uuid userId FK
  }
  ZoneHeat {
    string zone PK
    uuid userId PK
  }
  LeaderboardSnapshot {
    uuid id PK
    uuid userId FK
    enum metric
    enum scope
  }
```

`AuthAttempt` no tiene relaciones: guarda claves de rate limit (email o IP), no usuarios.
