# 02 · Qué entra al MVP

> Qué pantallas del Figma entran, cómo entran las ideas que ustedes sumaron y qué queda para después.

## 1. Qué hay en el Figma y qué entra

| # | Pantalla | Qué hace | En el MVP |
|---|---|---|---|
| 01 | Forja (Home) | Anillo de racha, temperatura y niveles de metal, escudos, semana, check-in, amigos entrenando ahora | ✅ Sí |
| 02 | Entreno en vivo | Series con "anterior", cronómetro, Modo Fantasma, PR, descanso, terminar y publicar | ✅ Sí |
| 03 | Ligas | Rankings Amigos/Ciudad/País/Mundo por racha, volumen, asistencia o PR; podio; tu posición fija | ✅ Sí, + alcance **Gym** |
| 04 | Espacio privado + Duelos | Grupos cerrados, invitación, duelo semanal por volumen, apuesta, reto grupal, "Empujar" | ⏭ Fase 2 (la Arena usa su estilo de duelo) |
| 05 | Clubes deportivos | Mapa de clubes, filtros por deporte, salidas y cupos | ⏭ Fase 2 |
| 06 | Encuentra tu coach | Marketplace de coaches con reseñas verificadas | ⏭ Fase 3 |
| 07 | Perfil del coach | Planes, reseñas con pago verificado, pago protegido, reservar | ⏭ Fase 3 |
| 08 | Perfil | Nivel, seguidores, calendario de calor, muro de récords, balance muscular | ✅ Sí (balance muscular en Fase 2) |
| 09 | Compartir sesión | Tarjeta 9:16 para historias con plantillas y destinos | 🟡 P1: entra si van en fecha |

**Lo que ustedes suman y cómo entra:**

| Idea | Cómo entra al MVP |
|---|---|
| Red social: agregar a otros usuarios | Seguir / seguidores (modelo Strava), buscador, perfil ajeno |
| Publicaciones orientadas a rutinas | Las rutinas son posts: se publican, se guardan en "mis rutinas" y se empiezan con un toque. El feed muestra entrenos, rutinas, récords y duelos |
| Récords por ejercicio | PR automático al registrar series, muro de récords y récords verificados por cámara |
| El gym de cada uno y "los más bestias" | Gym en el perfil, check-in por ubicación y alcance **Gym** en Ligas: ranking de banca, sentadilla, peso muerto, total, flexiones, ELO de duelos… |
| Competencias 1 vs 1 con cámara | Nueva tab **Arena**: duelos de flexiones, sentadillas y dominadas; la cámara sigue el esqueleto y solo cuenta reps con recorrido completo |
| Torneos | Fase 2: llaves de 8 o 16 por gym, armadas sobre los duelos del MVP |

## 2. Alcance del MVP

### 2.1 Entra
- **Cuenta:** registro y login con email y contraseña; onboarding con usuario, foto, gym, meta semanal y peso corporal (opcional).
- **Entrenar:** entreno en vivo (P02), ~80 ejercicios, rutinas, PR automáticos, Modo Fantasma y check-in por ubicación.
- **Progreso:** Forja (P01) con racha, escudos, temperatura y niveles; Perfil (P08) con calendario de calor y muro de récords.
- **Social:** seguir, buscar, feed, likes, comentarios, rutinas publicadas y "amigos entrenando ahora".
- **Arena:** duelos 1 vs 1 **asíncronos** con cámara (flexiones y sentadillas; dominadas si da el tiempo), test de récord en solitario y ELO.
- **Ligas (P03):** alcances Amigos · Gym · Ciudad · País · Mundo; métricas racha, volumen semanal, asistencia, banca, sentadilla, peso muerto, total, flexiones, sentadillas y ELO.
- **P1 (si van en fecha):** notificaciones push, story para compartir (P09) y fotos.
- **Beta cerrada:** Android (Play internal testing o APK) e iOS por TestFlight si la cuenta de Apple está aprobada.

### 2.2 No entra, y por qué
- **Espacios privados, duelo semanal por volumen, apuestas, reto grupal y "Empujar" (P04):** son la segunda capa social; necesitan la primera funcionando. Fase 2.
- **Clubes con mapa (P05):** feature independiente con mapas y eventos. Fase 2.
- **Coaches, reservas y pagos (P06–07):** pagos con comisión (Mercado Pago con split), verificación de identidad, reembolsos y temas legales. No se hace bien en un mes. Fase 3.
- **Duelo en vivo en tiempo real:** queda como stretch (T-28). El asíncrono resuelve el caso de uso sin que los dos estén conectados a la vez.
- **Torneos con llaves, temporadas que se reinician, balance muscular, login con Google/Apple y libras.** (El modo claro sí entra: tema claro y oscuro a elección del usuario, ver [16-design-system.md](16-design-system.md) §2.1.)

### 2.3 Navegación
Mismo tab bar del Figma (pastilla flotante con "+" central), con estas entradas para el MVP:

**Forja · Ligas · (+) · Arena · Social**

- Clubes y Coaches vuelven al tab bar cuando se construyan.
- Perfil se abre desde el avatar de Forja, como en el Figma.
- El "+" abre: Empezar entreno · Empezar rutina · Retar a alguien.

### 2.4 Pantallas nuevas
No están en el Figma: auth y onboarding, Rutinas, Arena (hub, crear reto, preparar cámara, intento, resultado) y Ajustes. Se arman con los componentes existentes; detalle en [16-design-system.md](16-design-system.md) §8. El feed de Social sí tiene diseño: "04 · Comunidad", en la página clara del Figma.

---

**Siguiente →** [03 · Tecnologías](03-tecnologias.md)
