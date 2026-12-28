# 13 · Tasks · Semana 2 — Entrenar

> **Demo del viernes:** Registrar un entreno completo desde una rutina, con check-in verificado y PRs.
>
> Si una task dice dos semanas (por ejemplo "2–3"), arranca en esta y termina en la siguiente. Qué significa cada campo: [07-cronograma.md](07-cronograma.md) §2.

### T-08 · Modelo de datos, contratos compartidos y seeds
**Dueño:** B · **Semana:** 2 · **Prioridad:** P0 · **Estimación:** 1 d · **Área:** API · **Depende de:** T-03, T-06 · **Figma:** —

**Objetivo:** Todo el esquema del MVP y los contratos de la API listos el lunes de la semana 2, para que la app avance con datos simulados sin esperar al backend.

**Incluye:**
- Prisma con las tablas de [04-arquitectura.md](04-arquitectura.md) §3.
- `packages/shared`: schemas zod y tipos de todos los endpoints de las semanas 2–4, aunque todavía no estén implementados.
- Seed: ~80 ejercicios en español (grupo muscular, equipo, tipo de registro y `poseSupported` para flexiones, sentadillas y dominadas), gyms de ejemplo y usuarios demo solo para desarrollo.
- Diagrama ER en `docs/notas/erd.md` (mermaid).

**Criterios de aceptación:**
- [ ] `pnpm db:migrate && pnpm db:seed` funciona en local y en staging. (Local: listo. Staging: las migraciones corren en cada deploy, y los ejercicios y gyms de ejemplo ya están cargados.)
- [x] La app compila importando todos los contratos de `packages/shared`.

**Notas para Claude:** los contratos son la frontera entre Dev A y Dev B: cualquier cambio posterior se acuerda en el PR.

### T-09 · API de entrenos, series y récords (PR)
**Dueño:** B · **Semana:** 2 · **Prioridad:** P0 · **Estimación:** 2 d · **Área:** Entreno · **Depende de:** T-08 · **Figma:** 02, 08

**Objetivo:** Guardar entrenos serie por serie sin perder datos y detectar récords.

**Incluye:**
- `POST /workouts` (iniciar, con `routineId`, `gymId` y ubicación opcionales; el check-in con la ubicación llega en T-10), `GET /workouts/active`, `PUT /workouts/:id/sets/:clientId` (crear o editar, idempotente), `DELETE /workouts/:id/sets/:clientId`, `POST /workouts/:id/finish`, `DELETE /workouts/:id`, `GET /workouts/:id`, `GET /users/:id/workouts` (paginado).
- `GET /exercises` (búsqueda y filtros) y `GET /exercises/:id/history` (última vez y mejor marca, para la columna "Anterior" y el Modo Fantasma).
- Al terminar: duración, volumen (kg × reps), series, récords ([05-reglas.md](05-reglas.md) §3), actividad del día y post en el feed si `publish = true`.
- `GET /me/records`.

**Criterios de aceptación:**
- [x] Tests unitarios de volumen y detección de PR (empates y ejercicios de peso corporal incluidos).
- [x] Reenviar la misma serie (mismo `clientId`) no la duplica.
- [x] Terminar un entreno actualiza récords y actividad en una sola transacción.

**Notas para Claude:** el cliente genera los `clientId` (UUID) para que la sincronización offline sea idempotente.

### T-10 · Gyms y check-in por ubicación
**Dueño:** B · **Semana:** 2 · **Prioridad:** P0 · **Estimación:** 0,75 d · **Área:** Entreno · **Depende de:** T-08 · **Figma:** 01, 02

**Objetivo:** Que cada atleta pertenezca a un gym y que las sesiones hechas ahí queden verificadas.

**Incluye:**
- `GET /gyms?query=&near=lat,lng` (distancia haversine), `POST /gyms` (nombre, dirección, ciudad, país, lat, lng), `PUT /me/gym`.
- Check-in según [05-reglas.md](05-reglas.md) §4.
- Guardar solo la distancia y el resultado, nunca la ubicación cruda del usuario.

**Criterios de aceptación:**
- [x] Crear, buscar y elegir gym funciona desde el onboarding (T-07). (Probado en la vista previa con ubicación simulada; falta en un teléfono, con el GPS y la búsqueda por dirección reales.)
- [x] Una sesión iniciada a 400 m no se verifica y a 50 m sí (tests).

**Notas para Claude:** sin PostGIS en el MVP; con índices sobre lat/lng alcanza. Con el check-in listo, la línea del gym en Forja (T-15) pasa de "Tu gym: …" a "Estás en … · check-in automático". La tarjeta "Tu gym" de Ajustes (T-16) muestra el gym y abre el mismo buscador del onboarding (`GymPicker`). `expo-location` es un módulo nativo: viene en la development build desde el 23/12/2026; con una anterior la app anda, pero sin ubicación. Con esa build el check-in quedó probado en el emulador, con la ubicación simulada en el gym: pide el permiso y el entreno sale verificado. Con sesiones verificadas, el perfil empieza a mostrar el "Top X %" del muro de récords.

### T-11 · Entreno en vivo (Pantalla 02)
**Dueño:** A · **Semana:** 2 · **Prioridad:** P0 · **Estimación:** 3 d · **Área:** Entreno · **Depende de:** T-04, T-08, T-09 · **Figma:** 02

**Objetivo:** Registrar un entreno con una mano, más rápido que anotarlo en el celular.

**Incluye:**
- Iniciar desde "+" o desde "Empezar entreno", vacío o desde una rutina.
- Selector de ejercicios en bottom sheet con búsqueda y filtros.
- `ExerciseCard` con `SetsTable` (anterior, kg, reps, ✓), agregar y borrar series, steppers rápidos.
- Al marcar ✓ arranca el descanso (90 s, "+15s", vibración y notificación local aunque la app esté en segundo plano). Si la pantalla del entreno está abierta, vibra; si no, llega la notificación con la serie que sigue, y al tocarla vuelve al entreno.
- Header con cronómetro, volumen, series y récords; `LivePill` con el gym y el escudo si la sesión está verificada. (El gym y el escudo salen del check-in de T-10.)
- Modo Fantasma con la mejor marca del ejercicio y tag "PR" en vivo al superarla.
- Estado persistido en el teléfono (Zustand + MMKV) y sincronizado serie por serie con cola de reintentos.
- "Terminar y publicar" → resumen → compartir (T-26, opcional).

**Criterios de aceptación:**
- [ ] Un entreno de 5 ejercicios se completa sin cortes en un Android real. (Emulador Android 15: listo. Falta el Android real.)
- [x] Si se mata la app a mitad de entreno, al abrirla se recupera tal cual.
- [x] Sin conexión las series se guardan y se sincronizan al volver la señal. (También con más de 15 minutos sin señal, cuando ya venció el token. Si la sesión vence de verdad, el entreno espera en el teléfono a que esa cuenta vuelva a entrar; si se cierra sesión a mano o entra otra cuenta, se descarta.)
- [x] El tag PR aparece al superar la marca y coincide con lo que calcula el servidor.

**Notas para Claude:** es la pantalla más usada de la app; priorizar velocidad de carga de datos sobre animaciones.

### T-12 · API de rutinas
**Dueño:** B · **Semana:** 2 · **Prioridad:** P0 · **Estimación:** 0,75 d · **Área:** Social · **Depende de:** T-08 · **Figma:** nuevas

**Objetivo:** Las rutinas son el contenido central de la red social: se crean, se publican y se copian.

**Incluye:**
- CRUD de `/routines` (título, descripción, ejercicios con series × reps objetivo, notas).
- `POST /routines/:id/publish` (crea un post), `POST /routines/:id/copy` (copia con referencia al original y contador de copias), `GET /users/:id/routines`.
- Una rutina nace privada y pasa a pública al publicarla. Una privada ajena responde 404, como si no existiera.
- Publicar y copiar son idempotentes: repetir el pedido devuelve el mismo post o la misma copia, sin duplicar ni sumar al contador. Las rutinas propias no se copian.
- Borrar una rutina borra sus posts; las copias y los entrenos hechos con ella quedan.

**Criterios de aceptación:**
- [x] Solo el autor edita o borra su rutina.
- [x] Copiar una rutina ajena la deja en "mis rutinas" y suma 1 al contador del original.

**Notas para Claude:** —

### T-13 · Rutinas en la app
**Dueño:** A · **Semana:** 2–3 · **Prioridad:** P0 · **Estimación:** 1,5 d · **Área:** Social · **Depende de:** T-11, T-12 · **Figma:** nuevas

**Objetivo:** Crear, ver, publicar y empezar rutinas.

**Incluye:**
- "Mis rutinas" (desde el "+" y desde el perfil), editor (agregar y ordenar ejercicios, series × reps) y detalle con autor y contador de copias.
- Botones "Empezar rutina" (abre T-11 precargado), "Publicar" y "Guardar en mis rutinas".
- El entreno arranca con las series y reps de la rutina y el peso de la última vez. En los ejercicios por tiempo el objetivo son segundos.

**Criterios de aceptación:**
- [x] Crear una rutina, publicarla, y que otro usuario la guarde y la empiece. (Probado en el emulador con dos cuentas. Hasta que lleguen el feed, T-19, y el perfil, T-16, una rutina ajena se abre con su link: `forge://rutinas/<id>`.)

**Notas para Claude:** reutilizar `ExerciseCard` en modo lectura.

### T-14 · Motor de racha, escudos, temperatura y estadísticas
**Dueño:** B · **Semana:** 2–3 · **Prioridad:** P0 · **Estimación:** 1,5 d · **Área:** Entreno · **Depende de:** T-09 · **Figma:** 01, 08

**Objetivo:** Calcular lo que muestra Forja con reglas claras y testeadas.

**Incluye:**
- Racha y escudos según [05-reglas.md](05-reglas.md) §1; temperatura y niveles según [05-reglas.md](05-reglas.md) §2.
- Job diario por zona horaria (Supabase Cron, [04-arquitectura.md](04-arquitectura.md) §5) y evaluación idempotente al abrir la app. El endpoint está listo; falta programarlo en Supabase cuando la API tenga URL pública.
- `GET /me/forge`: racha, nivel, temperatura, días al próximo nivel, semana (7 celdas con estado e intensidad), escudos y meta.
- `GET /users/:id/stats`: calendario anual, totales, récords de sentadilla, banca y peso muerto, total y percentil en su ciudad.
- `GET /me/friends-training`: seguidos con un entreno activo que empezó hace menos de 6 horas y su última serie.

**Criterios de aceptación:**
- [x] Tests de racha: semana cumplida, semana salvada con escudo, semana sin escudo (reinicio) y cambio de zona horaria.
- [x] `/me/forge` coincide con un caso calculado a mano.

**Notas para Claude:** la regla vive en una función pura en `packages/shared` para que la app pueda previsualizarla.

---

**Siguiente →** [14 · Tasks · Semana 3](14-tasks-semana-3.md)
