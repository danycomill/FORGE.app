# 15 · Tasks · Semana 4 — Arena, ligas y beta

> **Demo del viernes:** Duelo 1 vs 1 de flexiones entre dos teléfonos, ligas por gym y ciudad, y la beta instalada por 10–20 personas del gym.
>
> La T-28 dice "4+" porque es un extra: si no entra en esta semana, sigue después de la beta. Qué significa cada campo: [07-cronograma.md](07-cronograma.md) §2.

### T-21 · API de duelos: retos, intentos y ELO
**Dueño:** B · **Semana:** 4 · **Prioridad:** P0 · **Estimación:** 1,5 d · **Área:** Arena · **Depende de:** T-17, T-20 · **Figma:** 04 (estilo) y nuevas

**Objetivo:** Duelos 1 vs 1 asíncronos verificados por cámara.

**Incluye:**
- `POST /duels` (oponente, ejercicio, modalidad "máximo en 60 s", apuesta opcional), `POST /duels/:id/accept`, `/decline`, `/cancel`, `POST /duels/:id/attempts`, `GET /duels?status=`, `GET /duels/:id`.
- Estados y vencimiento según [06-camara-y-duelos.md](06-camara-y-duelos.md) §2.1.
- Validación anti-trampa del intento según [06-camara-y-duelos.md](06-camara-y-duelos.md) §2.3; los intentos sospechosos quedan marcados y no suman a rankings.
- ELO por ejercicio (K = 32), victorias y derrotas; post automático con el resultado.

**Criterios de aceptación:**
- [ ] Flujo completo entre dos cuentas: retar → aceptar → dos intentos → ganador y ELO actualizados.
- [ ] Un duelo sin respuesta vence a las 48 h (job) y se notifica.
- [ ] Tests de ELO y de validación de intentos.

**Notas para Claude:** —

### T-22 · Arena en la app
**Dueño:** A · **Semana:** 4 · **Prioridad:** P0 · **Estimación:** 2 d · **Área:** Arena · **Depende de:** T-20, T-21 · **Figma:** 04 (estilo) y nuevas

**Objetivo:** La tab Arena: retar, competir con la cámara y ver el resultado.

**Incluye:**
- Hub: banner con ELO y récord de cámara, segmentos Retos · En curso · Historial, un `DuelCard` por duelo y CTA "Retar a alguien".
- Crear reto: oponente (entre seguidos) → ejercicio → modalidad → apuesta.
- Integración con el flujo de cámara de T-20 para hacer el intento.
- Resultado: VS, corona, reps y % de técnica, "Revancha" y compartir.

**Criterios de aceptación:**
- [ ] Dos personas completan un duelo de flexiones de punta a punta en dispositivos reales.
- [ ] Estados vacío, cargando y error diseñados.

**Notas para Claude:** el `DuelCard` del Figma 04 es la base visual de toda la Arena.

### T-23 · API de rankings (Ligas)
**Dueño:** B · **Semana:** 4 · **Prioridad:** P0 · **Estimación:** 1,5 d · **Área:** Ligas · **Depende de:** T-14, T-21 · **Figma:** 03

**Objetivo:** Rankings por alcance y métrica, incluido "los más bestias de cada gym".

**Incluye:**
- `GET /leaderboards?metric=&scope=&period=` → podio, filas paginadas y tu posición.
- Alcances y métricas de [05-reglas.md](05-reglas.md) §5.
- Solo cuentan sesiones verificadas e intentos de cámara válidos.
- Snapshot semanal (domingo 23:59) para mostrar "Subiste 14 puestos". El endpoint del job está listo; falta programarlo en Supabase cuando la API tenga URL pública.
- La cámara y el ELO ya tienen su ranking, vacío hasta que existan los intentos (T-20) y los duelos (T-21).

**Criterios de aceptación:**
- [x] Con datos de seed, cada combinación alcance × métrica responde en menos de 300 ms. (Test con 1.000 atletas y 20 entrenos cada uno.)
- [x] Tu posición aparece aunque no estés en la primera página.

**Notas para Claude:** SQL con `RANK() OVER (...)` vía `prisma.$queryRaw`; vistas materializadas recién si hace falta.

### T-24 · Ligas (Pantalla 03)
**Dueño:** A · **Semana:** 4 · **Prioridad:** P0 · **Estimación:** 1,5 d · **Área:** Ligas · **Depende de:** T-23 · **Figma:** 03

**Objetivo:** La pantalla competitiva.

**Incluye:**
- `SegmentedControl` con Amigos · Gym · Ciudad · País · Mundo (se agrega "Gym" al diseño).
- Chips de métrica debajo del banner.
- `SeasonBanner` (temporada fija en el MVP), podio, filas con gym y tendencia, y tu fila fija abajo con el delta semanal.

**Criterios de aceptación:**
- [x] Cambiar alcance o métrica no parpadea (cache con TanStack Query).
- [x] Tocar una fila abre el perfil de ese atleta.

**Notas para Claude:** —

### T-25 · Notificaciones push
**Dueño:** A + B · **Semana:** 4 · **Prioridad:** P1 · **Estimación:** 1 d · **Área:** Social · **Depende de:** T-17, T-21 · **Figma:** —

**Objetivo:** Traer a la gente de vuelta: retos, seguidores y racha en riesgo.

**Incluye:**
- Registro del token con `expo-notifications` (A) y envío con `expo-server-sdk` (B).
- Eventos: nuevo seguidor, likes y comentarios (agrupados), te retaron, tu rival terminó, duelo por vencer y "tu racha está en riesgo hoy" (job diario).
- Tocar la notificación abre la pantalla correcta (deep link).

**Criterios de aceptación:**
- [ ] Cada evento llega a un dispositivo real y abre la pantalla correcta.
- [x] Desde Ajustes se puede apagar cada tipo.

**Notas para Claude:** un like o un comentario abre `/publicacion/<id>` (T-19) y un seguidor nuevo, `/perfil/<id>` (T-16). La campana de Forja guarda la lista (tabla `Notification`) y funciona sin push: lo apagado en Ajustes no suena, pero queda ahí. Las chispas y los comentarios de una publicación son un solo aviso que suena como mucho una vez por hora, y seguir a alguien avisa una sola vez. Se manda directo a Expo Push, sin su SDK: es un solo pedido. Para que el push llegue en Android falta cargar en EAS las credenciales de Firebase (FCM); los eventos de duelos ya están en el contrato y se conectan con T-21.

### T-26 · Compartir sesión como story (Pantalla 09)
**Dueño:** A · **Semana:** 4 · **Prioridad:** P1 · **Estimación:** 1 d · **Área:** Social · **Depende de:** T-11 · **Figma:** 09

**Objetivo:** Marketing gratis: cada entreno se convierte en una historia.

**Incluye:**
- `ShareCard` 9:16 generada al terminar el entreno (volumen, ejercicios, PRs, racha y @usuario).
- Plantillas Calor y Recibo en el MVP; Minimal y Foto + datos en Fase 2.
- Destinos: guardar en galería, hoja de compartir del sistema (Instagram, WhatsApp) y copiar link.

**Criterios de aceptación:**
- [x] La imagen exportada mide 1080 × 1920 y se ve igual que el Figma 09. (Probado en el emulador: mide lo mismo exportada desde un teléfono chico, uno mediano y uno grande, y al lado del Figma al 300 % las diferencias son de menos de 1 pt. Falta en un teléfono real, sobre todo en iPhone.)

**Notas para Claude:** `react-native-view-shot` + `expo-sharing` + `expo-media-library` + `expo-clipboard`: son módulos nativos y vienen en la development build desde el 23/12/2026; con una anterior la pantalla abre, pero no puede exportar. Se llega desde el resumen y desde el ícono de compartir de tus entrenos en Social. La tarjeta (`src/ui/share-card.tsx`) se dibuja a 1080 × 1920 píxeles y en pantalla se ve achicada, así la imagen no depende del teléfono ni del tamaño de letra. La lista tiene 6 renglones: si no entran todos los ejercicios, quedan primero los que tienen récord y el último renglón dice cuántos faltan. La racha es la de hoy, aunque el entreno sea viejo. Los botones "Historias" y "WhatsApp" del Figma quedan para la Fase 2: abrir Historias directo pide una app registrada en Meta, y mientras tanto las dos están en la hoja del sistema. El link abre `GET /p/:id` ([04-arquitectura.md](04-arquitectura.md) §4) y le sirve a otra gente recién cuando la API esté publicada.

### T-27 · Beta cerrada: QA, monitoreo y builds
**Dueño:** A + B · **Semana:** 4 · **Prioridad:** P0 · **Estimación:** 1 d c/u · **Área:** Release · **Depende de:** todas las P0 · **Figma:** —

**Objetivo:** Poner la app en manos de 10–20 personas del gym.

**Incluye:**
- Sentry en app y API; alertas básicas.
- Bug bash con checklist de flujos: registro, entreno, social, duelo y ligas.
- Builds `preview` con EAS: Android (Play internal testing o APK) e iOS (TestFlight si la cuenta de Apple está aprobada).
- Textos de permisos (cámara, ubicación, notificaciones), política de privacidad simple, ícono y splash.
- Seed de producción: ejercicios y gyms de la zona.

**Criterios de aceptación:**
- [ ] Cero crashes conocidos en los flujos P0.
- [ ] 10 o más testers instalaron la app y completaron al menos un entreno.

**Notas para Claude:** hecho: builds de Android, textos de permisos, ícono y splash, ejercicios en producción, política de privacidad (`GET /privacidad`, enlazada en el registro y en Ajustes) y la checklist en [notas/bug-bash.md](notas/bug-bash.md). Falta lo que necesita cuentas o personas: Sentry (una cuenta), los gyms reales de la zona, TestFlight (cuenta de Apple) y los testers.

### T-28 · (Stretch) Duelo en vivo en tiempo real
**Dueño:** B · **Semana:** 4+ · **Prioridad:** P2 · **Estimación:** 2,5 d · **Área:** Arena · **Depende de:** T-21, T-22 · **Figma:** nuevas

**Objetivo:** Que los dos compitan al mismo tiempo y vean las reps del otro en vivo.

**Incluye:**
- Canal de Supabase Realtime por duelo según [06-camara-y-duelos.md](06-camara-y-duelos.md) §2.2: sala por duelo, "listo", cuenta regresiva sincronizada por el servidor, eventos de rep y manejo de desconexiones.
- En la app: contador del rival en vivo sobre la cámara.

**Criterios de aceptación:**
- [ ] Dos teléfonos en redes distintas ven el contador del otro con menos de 500 ms de retraso.

**Notas para Claude:** si no entra en el mes, es la primera task de la Fase 2.

---

**Siguiente →** [16 · Design system](16-design-system.md)
