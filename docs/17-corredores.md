# 17 · Territorio: la sección para corredores

> Salir a correr como un juego de conquistar tu ciudad. **Construido el 29/12/2026**, antes de lo previsto, salvo lo que §7 deja pendiente. Falta probarlo corriendo con un teléfono de verdad.

## 1. La idea en una frase
Corres, cierras una vuelta y **lo que queda adentro es tuyo**. **Juega cualquiera que corra, vaya o no a un gym.** Si tienes gym, además suma para él. Si no vuelves, tu territorio se **enfría** y cualquiera lo puede forjar de nuevo.

## 2. Qué mejora frente a INTVL
INTVL es la referencia: tu ruta reclama espacio en el mapa y otros te lo quitan. Lo que sabemos sale de su ficha en la tienda, de una reseña y de resúmenes de terceros; no encontramos su reglamento oficial. Antes de construir hay que usarla una semana y corregir esta tabla.

| INTVL, según reseñas | Territorio en FORGE |
| --- | --- |
| Es de corredores: la fuerza no cuenta | Entrenar en tu gym **protege** tu territorio. Es lo que otra app de correr no puede copiar fácil |
| Se puede volver repetitivo | El territorio se enfría, y cada semana hay una guerra de gyms distinta |
| El GPS se corta sin avisar y se pierde la carrera | Avisa con vibración, guarda tramo a tramo y la carrera se recupera |
| Se puede ocultar la puerta de tu casa | Nunca se muestra dónde empezaste ni a qué hora, y la imagen para publicar sale recortada. Las zonas privadas quedaron pendientes (§7) |
| Más terreno para quien más corre | Ligas por kilómetros semanales: compites con gente de tu nivel |

## 3. Reglas del juego
- **Quién juega:** cualquiera. Conquistar, robar, cerrar circuitos, las ligas y los duelos no piden gym ni entrenos de fuerza. El gym solo agrega: el blindaje y la guerra de gyms.
- **Conquistar:** cerrar una vuelta de 1 a 10 km hace tuyo todo lo que queda adentro. Está cerrada al volver a menos de 50 m de un punto anterior de la carrera. Ir y volver por la misma calle no gana nada.
- **Áreas lisas, como en INTVL:** el mapa muestra una sola área por persona, con el borde pegado a las calles por donde corrió (a unos 5 m). Por dentro hay una grilla de celdas de unos 33 m que **nunca se dibuja**: permite robar un pedazo, enfriarlo y medirlo. Es propia (`packages/shared/src/domain/territory.ts`): H3 pesa 7 MB y no asegura andar en el motor de JavaScript del teléfono.
- **Grados:** cada vuelta suma **100°** a lo de adentro, una vez por día y con tope de 300°. Cada pedazo es de quien tenga más grados ahí.
- **Enfriamiento:** tus grados bajan a la mitad cada 7 días. Por debajo de 10° el lugar queda libre. Nadie es dueño para siempre, y quien llega tarde siempre puede entrar.
- **Robar:** rodeas un lugar ajeno y, si quedas con más grados que el dueño, es tuyo. Puede ser solo un pedazo. Al dueño le quedan los suyos: puede volver por él.
- **Blindaje (extra, con gym):** un entreno verificado en tu gym frena el enfriamiento de todo tu territorio por 48 h.
- **Racha:** correr 10 minutos o más cuenta como día entrenado, igual que un entreno.

*(Números iniciales: se ajustan con datos de la beta.)*

## 4. Con quién se juega
- **El mapa abre donde estás** (si no das la ubicación, en tu gym; sin gym, en el mundo) y se aleja hasta el planeta entero. De lejos cada lugar conquistado es un punto con la cara de quien más tiene y cuánto hay (`GET /territory/world`, de a cuadros); al tocarlo se acerca hasta ver las áreas. "Quiénes mandan aquí" lista a los dueños de lo que hay en pantalla.
- **Tu mapa:** tu territorio en naranja, y el barrio que te falta.
- **Guerra de gyms (solo con gym):** tu territorio suma también para tu gym. De lunes a domingo gana el gym con más km² de la ciudad; se cuenta el promedio por corredor activo, para que un gym chico le gane a uno grande.
- **Ligas por nivel:** menos de 10 km, de 10 a 25 y más de 25 km por semana.
- **Duelo de barrio:** retas a un amigo por un barrio durante 3 días.

## 5. Juego limpio y seguridad
- **Bici, moto o auto:** un tramo a más de 25 km/h no conquista. La API además descarta las carreras imposibles: demasiado rápidas de promedio, con más terreno del que puede encerrar esa distancia o de hace más de 7 días. La carrera se guarda igual.
- **Ubicación simulada:** no conquista.
- **Calle:** parar en un semáforo no cuesta nada, no hay premio por ritmo ni avisos de "te están robando ahora" que empujen a salir corriendo. De noche no hay bonos.

## 6. Privacidad
- El recorrido exacto se queda **en el teléfono**. A la API llegan las celdas que encerró (sin orden, sin hora y sin decir dónde empezó), la distancia, el tiempo y las señales de juego limpio.
- **Lo que esto no oculta:** el borde del área se parece a la vuelta, y si alguien sale de su casa, su cuadra puede quedar adentro o en el borde. No se deja un hueco alrededor de la salida porque señalaría justo la casa. Por eso las vueltas de menos de 1 km no cuentan.
- Publicar la imagen del recorrido es decisión de cada uno, carrera por carrera. La imagen que arma la app sale sin los primeros ni los últimos 300 m, y viaja como cualquier foto (T-18).
- Lo que conquistaste se ve al terminar, nunca en vivo, y sin la hora.
- Guardar el área **es** guardar por dónde anda alguien, aunque sea aproximado. Por eso [05-reglas.md](05-reglas.md) §4 tiene la excepción escrita, la pantalla de empezar lo explica antes de cada carrera y todo el historial se borra desde Mis carreras.

## 7. Decisiones y pendientes
**Decidido el 29/12/2026**, con lo que recomendaba este documento:
1. Se guarda el área encerrada, con lo de §6.
2. Se adelantó a antes de la beta, por pedido de Daniel.
3. Correr 10 minutos suma a la racha desde el primer día. No suma en "entrenos" ni en kilos.
4. **Mapa:** MapLibre con las calles de OpenFreeMap: gratis, sin clave y con estilo claro y oscuro.
5. Un gym compite en la guerra desde los 3 corredores en la semana: con uno solo, el promedio no dice nada.
6. **Estilo INTVL, por pedido de Daniel:** la primera versión mostraba los hexágonos y ganaba por donde se pasaba. Se cambió por áreas lisas que se ganan solo cerrando una vuelta.
7. La tab Arena pasa a llamarse Territorio. Los duelos (T-22) van a vivir en la misma tab.

**Pendiente:** podómetro como segunda señal contra bicis, zonas privadas, duelo de barrio, e historial de qué gym ganó cada semana.

## 8. Tareas

### T-29 · Correr: grabar una carrera
**Dueño:** por definir · **Semana:** Fase 2 · **Prioridad:** P1 · **Estimación:** 4 d · **Área:** Correr · **Depende de:** T-10, T-27 · **Figma:** nuevas

**Objetivo:** Grabar una carrera completa sin perderla, con distancia, tiempo y ritmo.

**Incluye:**
- GPS en segundo plano (permiso nuevo y development build nueva), pausa y guardado tramo a tramo.
- Mapa de la carrera en el teléfono y resumen al terminar.
- Publicar la imagen del recorrido en Social o en un comentario, con las fotos de T-18 y recortada como dice §6.
- La carrera suma a la racha.

**Criterios de aceptación:**
- [ ] 30 minutos con la pantalla apagada se graban completos en iOS y Android.
- [ ] Si la app se cierra a mitad, la carrera se recupera.
- [ ] Si se pierde el GPS, avisa en menos de 30 segundos.

**Notas para Claude:** el recorrido exacto no sale del teléfono. El GPS está en `src/lib/run-tracking.ts` y se registra en `index.ts`, antes que las pantallas; la carrera, en `src/lib/run.ts`. Los tres criterios piden correr con un teléfono: están en [notas/bug-bash.md](notas/bug-bash.md).

### T-30 · Territorio: conquistar y robar terreno
**Dueño:** por definir · **Semana:** Fase 2 · **Prioridad:** P1 · **Estimación:** 5 d · **Área:** Correr · **Depende de:** T-29 · **Figma:** nuevas

**Objetivo:** Que cada carrera gane terreno en un mapa compartido.

**Incluye:**
- Reglas de §3 como funciones puras en `packages/shared`, con tests: vueltas, contornos, enfriamiento, robo y blindaje.
- API de carreras y territorios, mapa con los dueños, privacidad de §6 y juego limpio de §5.

**Criterios de aceptación:**
- [x] Dos cuentas se roban terreno y el mapa muestra al dueño correcto (tests).
- [x] Una cuenta sin gym conquista, roba y entra a las ligas igual que las demás (tests).
- [x] La API nunca recibe el recorrido (tests).
- [x] Un tramo en auto no conquista.

**Notas para Claude:** guardar los grados y su fecha, y calcular el enfriamiento al leer: sin tareas programadas. Los contornos los arma la API en `GET /territory/map`; el resumen de la carrera usa la misma función.

### T-31 · Guerra de gyms y ligas de corredores
**Dueño:** por definir · **Semana:** Fase 2 · **Prioridad:** P2 · **Estimación:** 3 d · **Área:** Correr · **Depende de:** T-30, T-23 · **Figma:** nuevas

**Objetivo:** Que correr sea un juego de equipo.

**Incluye:**
- Guerra semanal por ciudad y ligas por kilómetros (§4). El duelo de barrio quedó pendiente (§7).

**Criterios de aceptación:**
- [x] Un gym de 5 corredores activos le puede ganar a uno de 50 (tests).

**Notas para Claude:** la liga sale de los kilómetros de la semana pasada, así nadie cambia de liga a mitad de semana.
