# 14 · Tasks · Semana 3 — Progreso, social y cámara

> **Demo del viernes:** Forja con racha real, perfil con récords, seguir gente y ver su feed; la cámara cuenta flexiones y sentadillas validando el recorrido.
>
> Si una task dice dos semanas (por ejemplo "3–4"), arranca en esta y termina en la siguiente. Qué significa cada campo: [07-cronograma.md](07-cronograma.md) §2.

### T-15 · Forja / Home (Pantalla 01)
**Dueño:** A · **Semana:** 3 · **Prioridad:** P0 · **Estimación:** 1,5 d · **Área:** Entreno · **Depende de:** T-04, T-14 · **Figma:** 01

**Objetivo:** La pantalla principal: tu racha como calor.

**Incluye:**
- Header con fecha, logo, campana y avatar (abre Perfil).
- `RingGauge` con racha, nivel actual y siguiente; `InfoPill` con temperatura.
- `WeekStrip` con meta y escudos; hoy punteado hasta que entrenás.
- CTA "Empezar entreno" y línea de gym / check-in.
- Card "N amigos entrenando ahora" que abre la lista.
- Estados de carga (skeleton), vacío (usuario nuevo) y error.

**Criterios de aceptación:**
- [x] Con datos reales se ve como el Figma 01 (revisión lado a lado). (En el emulador, con la misma escena del Figma. La línea del gym dice "Tu gym: …": "Estás en … · check-in automático" llega con T-10.)
- [x] Al terminar un entreno y volver, el anillo y la semana se actualizan sin reiniciar la app. (Sin señal, Forja avisa que el entreno está guardado y se actualiza cuando sube.)

**Notas para Claude:** la campana abre la pantalla Notificaciones, vacía hasta T-25.

### T-16 · Perfil y progreso (Pantalla 08)
**Dueño:** A · **Semana:** 3 · **Prioridad:** P0 · **Estimación:** 1,5 d · **Área:** Social · **Depende de:** T-14, T-17 · **Figma:** 08

**Objetivo:** Tu carta de presentación: lo que ve la gente cuando te encuentra en un ranking.

**Incluye:**
- `ProfileHeader` (avatar con aro si hay racha activa, nombre, @usuario · gym, nivel, entrenos, seguidores y seguidos).
- `YearHeatmap`, `RecordsWall` (total y "Top X %"), rutinas publicadas y últimos entrenos.
- Perfil ajeno: misma pantalla con "Seguir / Siguiendo"; listas de seguidores y seguidos.
- Ajustes: editar perfil y foto, gym, meta, cerrar sesión.

**Criterios de aceptación:**
- [ ] Perfil propio y ajeno se ven como el Figma 08 con datos reales.
- [ ] Seguir y dejar de seguir actualiza los contadores al instante (optimistic update).

**Notas para Claude:** el Balance muscular del Figma queda para Fase 2.

### T-17 · API social: seguir, buscar, feed, likes y comentarios
**Dueño:** B · **Semana:** 3 · **Prioridad:** P0 · **Estimación:** 2 d · **Área:** Social · **Depende de:** T-09, T-12 · **Figma:** 08 y nuevas

**Objetivo:** La red social: seguir atletas y ver su actividad, estilo Strava.

**Incluye:**
- `POST/DELETE /users/:id/follow`, `GET /users/:id/followers`, `GET /users/:id/following`, `GET /users/search?q=` (usuario, nombre o gym), `GET /users/:id` con contadores e `isFollowing`.
- Posts automáticos: entreno terminado (con PRs destacados), rutina publicada, resultado de duelo.
- `GET /feed` (seguidos + propios, paginado por cursor), `GET /posts/:id`, `POST/DELETE /posts/:id/like`, `GET/POST /posts/:id/comments`, `DELETE /comments/:id` (autor del comentario o dueño del post).
- Seguir, dejar de seguir y los likes son idempotentes. Nadie se sigue a sí mismo. La búsqueda ignora mayúsculas y acentos, no te incluye a vos y pone primero las coincidencias de usuario.

**Criterios de aceptación:**
- [x] El feed devuelve posts de seguidos en orden y pagina sin duplicados.
- [x] Likes idempotentes y contadores correctos bajo concurrencia (tests).

**Notas para Claude:** contadores denormalizados en `Post` actualizados en la misma transacción.

### T-18 · Subida de imágenes (avatar y fotos) con R2
**Dueño:** B · **Semana:** 3 · **Prioridad:** P1 · **Estimación:** 0,5 d · **Área:** API · **Depende de:** T-03 · **Figma:** —

**Objetivo:** Fotos de perfil (y opcionalmente de posts) sin pasar archivos por la API.

**Incluye:**
- `POST /uploads/presign` con tipo y tamaño validados → URL firmada de subida a Supabase Storage y URL pública para leer.
- En la app: `expo-image-picker`, compresión y subida directa.

**Criterios de aceptación:**
- [ ] Cambiar la foto de perfil se refleja en Forja, Perfil y feed.
- [ ] Se rechazan archivos de más de 5 MB o de otro tipo.

**Notas para Claude:** el título menciona R2, pero se usa Supabase Storage (decisión del 03/12/2026). La clave secreta de Supabase vive solo en la API.

### T-19 · Social en la app: feed, posts, comentarios y búsqueda
**Dueño:** A · **Semana:** 3–4 · **Prioridad:** P0 · **Estimación:** 2 d · **Área:** Social · **Depende de:** T-17 · **Figma:** nuevas

**Objetivo:** La tab Social.

**Incluye:**
- Feed con cards por tipo (entreno, rutina, récord, duelo), like con doble toque y botón, contador de comentarios.
- Detalle de post con comentarios.
- Buscar personas y sugerencias "de tu gym".
- Pull-to-refresh y scroll infinito.

**Criterios de aceptación:**
- [ ] Seguir a alguien hace que sus entrenos aparezcan en el feed.
- [ ] Likes y comentarios se ven al instante y persisten al recargar.

**Notas para Claude:** `FlashList` si el feed se pone lento.

### T-20 · Motor de pose: conteo de reps con validación de rango
**Dueño:** B · **Semana:** 3–4 · **Prioridad:** P0 · **Estimación:** 2,5 d · **Área:** Cámara · **Depende de:** T-05 · **Figma:** nuevas (Arena)

**Objetivo:** Convertir el spike en un módulo confiable que solo cuenta la rep si el movimiento es completo.

**Incluye:**
- `src/pose/`: cámara, modelo, suavizado de puntos, ángulos y máquina de estados por ejercicio; reglas en `packages/shared/src/exercises/rules.ts` ([06-camara-y-duelos.md](06-camara-y-duelos.md) §1).
- Ejercicios: flexiones y sentadillas (P0), dominadas (P1).
- Pantalla "Preparar cámara": checklist (cuerpo completo, luz, una persona) y cuenta 3-2-1 automática.
- Pantalla de intento: esqueleto, contador gigante, cronómetro, avisos de técnica, vibración y sonido por rep.
- Resumen del intento: reps válidas, reps rechazadas con motivo, duración, timestamps por rep, ángulos mínimos y máximos, confianza media.
- Modo "Test de récord" en solitario (récord verificado por cámara).

**Criterios de aceptación:**
- [ ] Con 3 personas distintas: ≥ 95 % de reps completas contadas y ≤ 1 falso positivo cada 20 reps incompletas.
- [ ] Si el cuerpo sale de cuadro, el conteo se pausa y avisa.
- [ ] Los umbrales se ajustan sin recompilar (config remota).

**Notas para Claude:** todo el análisis corre en el teléfono; el video nunca sale del dispositivo.

---

**Siguiente →** [15 · Tasks · Semana 4](15-tasks-semana-4.md)
