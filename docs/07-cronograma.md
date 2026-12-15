# 07 · Cronograma y reparto

> Qué hace cada uno cada semana, qué muestran el viernes y la lista de las 29 tasks.

## 1. Las 4 semanas

| Semana | Dev A (App) | Dev B (Backend + Cámara) | Demo del viernes |
|---|---|---|---|
| **1 · Fundaciones** | T-00 kickoff · T-02 app base · T-04 design system · arranca T-07 | T-00 · T-01 monorepo · T-03 API + deploy · T-06 auth · T-05 spike de pose | Login real contra staging, tabs con el diseño FORGE, `/dev/ui` con componentes y el spike contando flexiones (go/no-go) |
| **2 · Entrenar** | T-07 onboarding · T-11 entreno en vivo · T-13 rutinas | T-08 datos y contratos · T-09 entrenos y PR · T-10 gyms · T-12 rutinas · arranca T-14 | Registrar un entreno completo desde una rutina, con check-in verificado y PRs |
| **3 · Progreso, social y cámara** | T-15 Forja · T-16 Perfil · T-19 Social | T-14 racha · T-17 social · T-18 fotos · T-20 motor de pose | Forja con racha real, perfil con récords, seguir gente y ver su feed; la cámara cuenta flexiones y sentadillas validando el recorrido |
| **4 · Arena, ligas y beta** | T-22 Arena · T-24 Ligas · T-25 push (app) · T-26 story · T-27 beta | T-21 duelos · T-23 rankings · T-25 push (API) · T-27 beta · T-28 si sobra | Duelo 1 vs 1 de flexiones entre dos teléfonos, ligas por gym y ciudad, y la beta instalada por 10–20 personas del gym |

**Ritual:** 15 minutos de sincronización cada mañana (qué hice, qué hago, qué me bloquea), PRs chicos revisados por el otro el mismo día y demo cada viernes contra los criterios de aceptación.

**Contrato primero:** el lunes de la semana 2 (T-08) se cierran todos los contratos de la API en `packages/shared`. Desde ahí Dev A trabaja con datos simulados sin esperar al backend, y los cambios de contrato se acuerdan en el PR.

## 2. Las 29 tasks

- **Dev A = App** (React Native: diseño, pantallas, navegación). **Dev B = Backend + Cámara** (API, base de datos, detección de pose, duelos). Sus nombres se anotan en [10-antes-de-arrancar.md](10-antes-de-arrancar.md).
- **Prioridad:** P0 = sin esto no hay beta · P1 = entra si van en fecha · P2 = stretch / Fase 2.
- **Estimación:** días ideales de una persona trabajando con Claude Code (≈ 6 h efectivas).
- **Cada task** tiene dueño, semana, prioridad, estimación, dependencias, pantalla del Figma, objetivo, qué incluye y criterios de aceptación. Están en los archivos 12 a 15, una semana por archivo.
- **Estado:** marquen `[x]` los criterios a medida que se cumplen. Una task está terminada cuando cumple todos sus criterios, pasa lint/typecheck/tests y está subida con push directo a `main`.

| ID | Task | Dueño | Semana | Prioridad | Est. |
|---|---|---|---|---|---|
| T-00 | Kickoff: cuentas, accesos y decisiones | A + B | 1 | P0 | 0,5 d |
| T-01 | Monorepo, tooling y CI | B | 1 | P0 | 0,5 d |
| T-02 | App Expo base: navegación, fuentes y dev build | A | 1 | P0 | 1 d |
| T-03 | API base NestJS + Postgres + deploy a staging | B | 1 | P0 | 1 d |
| T-04 | Design system en código | A | 1 | P0 | 2,5 d |
| T-05 | Spike de detección de pose (go/no-go) | B | 1 | P0 | 2 d |
| T-06 | Auth API: registro, login y refresh | B | 1 | P0 | 1 d |
| T-07 | Login, registro y onboarding en la app | A | 1–2 | P0 | 1,5 d |
| T-08 | Modelo de datos, contratos compartidos y seeds | B | 2 | P0 | 1 d |
| T-09 | API de entrenos, series y récords (PR) | B | 2 | P0 | 2 d |
| T-10 | Gyms y check-in por ubicación | B | 2 | P0 | 0,75 d |
| T-11 | Entreno en vivo (Pantalla 02) | A | 2 | P0 | 3 d |
| T-12 | API de rutinas | B | 2 | P0 | 0,75 d |
| T-13 | Rutinas en la app | A | 2–3 | P0 | 1,5 d |
| T-14 | Motor de racha, escudos, temperatura y estadísticas | B | 2–3 | P0 | 1,5 d |
| T-15 | Forja / Home (Pantalla 01) | A | 3 | P0 | 1,5 d |
| T-16 | Perfil y progreso (Pantalla 08) | A | 3 | P0 | 1,5 d |
| T-17 | API social: seguir, buscar, feed, likes y comentarios | B | 3 | P0 | 2 d |
| T-18 | Subida de imágenes (avatar y fotos) con R2 | B | 3 | P1 | 0,5 d |
| T-19 | Social en la app: feed, posts, comentarios y búsqueda | A | 3–4 | P0 | 2 d |
| T-20 | Motor de pose: conteo de reps con validación de rango | B | 3–4 | P0 | 2,5 d |
| T-21 | API de duelos: retos, intentos y ELO | B | 4 | P0 | 1,5 d |
| T-22 | Arena en la app | A | 4 | P0 | 2 d |
| T-23 | API de rankings (Ligas) | B | 4 | P0 | 1,5 d |
| T-24 | Ligas (Pantalla 03) | A | 4 | P0 | 1,5 d |
| T-25 | Notificaciones push | A + B | 4 | P1 | 1 d |
| T-26 | Compartir sesión como story (Pantalla 09) | A | 4 | P1 | 1 d |
| T-27 | Beta cerrada: QA, monitoreo y builds | A + B | 4 | P0 | 1 d c/u |
| T-28 | (Stretch) Duelo en vivo en tiempo real | B | 4+ | P2 | 2,5 d |

**Carga:** Dev A ≈ 21 d · Dev B ≈ 20,5 d (sin T-28). La capacidad es 20 d cada uno: P0 llena el mes y las P1 entran solo si van en fecha (ver [08-riesgos-y-recortes.md](08-riesgos-y-recortes.md) §2).

---

**Siguiente →** [08 · Riesgos y recortes](08-riesgos-y-recortes.md)
