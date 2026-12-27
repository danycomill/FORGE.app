# 17 · Territorio: la sección para corredores

> Salir a correr como un juego de conquistar tu ciudad. **Propuesta de la Fase 2:** nada de esto está construido y las decisiones de §7 están abiertas.

## 1. La idea en una frase
Corres, **calientas** las zonas del mapa por donde pasas y las haces tuyas. **Juega cualquiera que corra, vaya o no a un gym.** Si tienes gym, además suman para él. Si nadie vuelve, se **enfrían** y cualquiera las puede forjar de nuevo.

## 2. Qué mejora frente a INTVL
INTVL es la referencia: tu ruta reclama espacio en el mapa y otros te lo quitan. Lo que sabemos sale de su ficha en la tienda, de una reseña y de resúmenes de terceros; no encontramos su reglamento oficial. Antes de construir hay que usarla una semana y corregir esta tabla.

| INTVL, según reseñas | Territorio en FORGE |
| --- | --- |
| Es de corredores: la fuerza no cuenta | Entrenar en tu gym **protege** tus zonas. Es lo que otra app de correr no puede copiar fácil |
| Se puede volver repetitivo | Las zonas se enfrían, y cada semana hay una guerra de gyms distinta |
| El GPS se corta sin avisar y se pierde la carrera | Avisa con vibración, guarda tramo a tramo y la carrera se recupera |
| Se puede ocultar la puerta de tu casa | Oculto **por defecto**, sin tener que buscarlo en ajustes |
| Más terreno para quien más corre | Ligas por kilómetros semanales: compites con gente de tu nivel |

## 3. Reglas del juego
- **Quién juega:** cualquiera. Conquistar, robar, cerrar circuitos, las ligas y los duelos no piden gym ni entrenos de fuerza. El gym solo agrega: el blindaje y la guerra de gyms.
- **Zonas:** el mapa se divide en hexágonos de unos 150 m de punta a punta (H3, resolución 10).
- **Conquistar:** cruzar una zona le suma **100°** tuyos, una vez por día y con tope de 300°. La zona es de quien tenga más grados ahí.
- **Cerrar un circuito** de hasta 5 km también suma 50° a las zonas de adentro. Uno más largo suma solo por donde pasaste.
- **Enfriamiento:** tus grados en una zona bajan a la mitad cada 7 días. Por debajo de 10° la zona queda libre. Nadie es dueño para siempre, y quien llega tarde siempre puede entrar.
- **Robar:** pasas y, si quedas con más grados que el dueño, es tuya. Al dueño le quedan los suyos: puede volver por ella.
- **Blindaje (extra, con gym):** un entreno verificado en tu gym frena el enfriamiento de todas tus zonas por 48 h.
- **Racha:** correr 10 minutos o más cuenta como día entrenado, igual que un entreno.

*(Números iniciales: se ajustan con datos de la beta.)*

## 4. Con quién se juega
- **Tu mapa:** tus zonas con tu nivel de metal, y el barrio que te falta.
- **Guerra de gyms (solo con gym):** cada zona suma también para tu gym. De lunes a domingo gana el gym con más zonas de la ciudad; se cuenta el promedio por corredor activo, para que un gym chico le gane a uno grande.
- **Ligas por nivel:** menos de 10 km, de 10 a 25 y más de 25 km por semana.
- **Duelo de barrio:** retas a un amigo por un grupo de zonas durante 3 días.

## 5. Juego limpio y seguridad
- **Bici, moto o auto:** un tramo a más de 25 km/h, o rápido y sin pasos del podómetro, no conquista. La carrera se guarda igual.
- **Ubicación simulada:** no conquista.
- **Calle:** parar en un semáforo no cuesta nada, no hay premio por ritmo ni avisos de "te están robando ahora" que empujen a salir corriendo. De noche no hay bonos.

## 6. Privacidad
- El recorrido exacto se queda **en el teléfono**. A la API llegan las zonas, la distancia, el tiempo y las señales de juego limpio.
- Las zonas a menos de 300 m de donde empieza y termina la carrera no se conquistan ni se mandan. Se puede agregar una zona privada, como el trabajo.
- Publicar la imagen del recorrido es decisión de cada uno, carrera por carrera. La imagen que arma la app sale sin los primeros ni los últimos 300 m, y viaja como cualquier foto (T-18).
- Lo que conquistaste se ve al terminar, nunca en vivo, y sin la hora.
- Guardar zonas **es** guardar por dónde anda alguien, aunque sea aproximado. Hoy la regla es no guardar nunca la ubicación ([05-reglas.md](05-reglas.md) §4): hay que cambiarla a propósito, pedir permiso aparte y dejar borrar el historial.

## 7. Decisiones abiertas
1. **¿Se acepta guardar zonas aproximadas?** Sin eso no hay juego. Recomendado: sí, con lo de §6.
2. **¿Cuándo?** Recomendado: después de la beta (T-27), para no atrasar el MVP.
3. **¿Correr suma a la racha desde el primer día?** Recomendado: sí.
4. **Mapa:** falta comparar costo y estilo oscuro de `react-native-maps` y MapLibre.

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

**Notas para Claude:** el recorrido exacto no sale del teléfono.

### T-30 · Territorio: conquistar y robar zonas
**Dueño:** por definir · **Semana:** Fase 2 · **Prioridad:** P1 · **Estimación:** 5 d · **Área:** Correr · **Depende de:** T-29 · **Figma:** nuevas

**Objetivo:** Que cada carrera gane terreno en un mapa compartido.

**Incluye:**
- Reglas de §3 como funciones puras en `packages/shared`, con tests: conquista, circuito, enfriamiento, robo y blindaje.
- API de carreras y zonas, mapa con los dueños, privacidad de §6 y juego limpio de §5.

**Criterios de aceptación:**
- [ ] Dos cuentas se roban una zona y el mapa muestra al dueño correcto (tests).
- [ ] Una cuenta sin gym conquista, roba y entra a las ligas igual que las demás (tests).
- [ ] La API nunca recibe el recorrido ni las zonas cerca del inicio y del final (tests).
- [ ] Un tramo en auto no conquista.

**Notas para Claude:** guardar los grados y su fecha, y calcular el enfriamiento al leer: sin tareas programadas por zona.

### T-31 · Guerra de gyms y ligas de corredores
**Dueño:** por definir · **Semana:** Fase 2 · **Prioridad:** P2 · **Estimación:** 3 d · **Área:** Correr · **Depende de:** T-30, T-23 · **Figma:** nuevas

**Objetivo:** Que correr sea un juego de equipo.

**Incluye:**
- Guerra semanal por ciudad, ligas por kilómetros y duelo de barrio (§4).

**Criterios de aceptación:**
- [ ] Un gym de 5 corredores activos le puede ganar a uno de 50 (tests).

**Notas para Claude:** —
