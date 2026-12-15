# 06 · Cámara y duelos

> Cómo la cámara sigue el esqueleto y cuenta solo las repeticiones completas, y cómo funciona un duelo 1 vs 1.

## 1. Detección de pose y conteo de repeticiones

### 1.1 Cómo funciona
1. **Cámara:** VisionCamera entrega frames a ~30 fps.
2. **Modelo de pose en el teléfono:** un *frame processor* corre el modelo y devuelve los puntos del cuerpo (nariz, hombros, codos, muñecas, caderas, rodillas, tobillos) con su confianza.
3. **Suavizado:** filtro One Euro (o media móvil) para sacar el temblor de los puntos.
4. **Ángulos:** se calculan los ángulos de las articulaciones que importan para cada ejercicio.
5. **Máquina de estados:** `ARRIBA → BAJANDO → ABAJO → SUBIENDO → ARRIBA` suma 1 rep **solo si** se alcanzó la profundidad abajo, la extensión arriba y la postura fue correcta durante toda la rep.
6. **Interfaz:** esqueleto encima de la cámara, contador gigante, avisos de técnica, vibración y sonido por rep.
7. **Resultado:** se manda a la API un resumen (reps, timestamps, ángulos, confianza). **El video nunca sale del teléfono.**

### 1.2 Librería (investigado el 28/11/2026; el spike T-05 lo confirma)

**Base, sea cual sea el modelo:** `react-native-vision-camera` **v5** (5.2.x; la v4 ya no se mantiene). En v5 los frames se procesan con `useFrameOutput`, un worklet síncrono en el hilo de la cámara donde cada frame se libera con `frame.dispose()`. Necesita `react-native-nitro-modules`, `react-native-nitro-image`, `react-native-vision-camera-worklets` y `react-native-worklets` de Software Mansion (el mismo que usa Reanimated 4, así que conviven). La v5 no trae config plugin de Expo: los permisos de cámara van en `app.json` y el proyecto nativo se genera con prebuild / EAS.

- **Opción principal:** `react-native-fast-tflite` 3.x con **MoveNet SinglePose Lightning (FP16)**: 17 puntos, entrada de 192 × 192 y el **mismo modelo y los mismos umbrales en iOS y Android**, lo que hace justos los duelos entre plataformas. Sin código nativo propio. El frame se achica en GPU con `react-native-vision-camera-resizer` y el esqueleto se dibuja con Skia. Ojo: en builds *release* de Android, un modelo cargado con `require()` falla (el arreglo está mergeado pero sin publicar): cargarlo desde un archivo/URI.
- **Alternativa:** `react-native-executorch` (Software Mansion, mantenida y compatible con Expo SDK 58) con **YOLO26 Pose** sobre el mismo pipeline. Es más lenta en Android (~10 fps en un Pixel 10), suficiente para contar reps si se sube la duración mínima por rep.
- **Salida comercial:** QuickPose (`@quickpose/react-native`), con flexiones y sentadillas listas; gratis hasta 100 dispositivos activos por mes.
- **Descartadas por ahora:** `react-native-mediapipe` (sin releases desde 2024 y pensada para VisionCamera v4) y los plugins de ML Kit para v5 (ML Kit Pose sigue en beta, los wrappers son proyectos chicos y usan modelos distintos en iOS y Android). Se pueden reevaluar en el spike.
- **Plan C si nada llega a 20 fps:** analizar 1 de cada 2 frames y bajar la resolución; el conteo sigue siendo fiable a ~15 fps.

### 1.3 Reglas por ejercicio (umbrales iniciales, se ajustan en el spike)

| Ejercicio | Dónde va el teléfono | Cuenta la rep cuando… | No cuenta si… |
|---|---|---|---|
| **Flexiones** | En el piso, de costado, a 1,5–2 m | Codo (hombro–codo–muñeca) < 90° abajo y > 160° arriba | La cadera cae o sube (hombro–cadera–tobillo < 160°) o las rodillas están flexionadas (cadera–rodilla–tobillo < 160°) |
| **Sentadillas** | De costado o de frente, a 2–3 m | Rodilla (cadera–rodilla–tobillo) < 100° o cadera por debajo de la rodilla abajo, y > 160° arriba | No llega a la profundidad o no extiende arriba |
| **Dominadas** (P1) | En el piso apuntando a la barra, de frente, a 2–3 m | Nariz por encima de las muñecas arriba y codo > 150° abajo (colgado) | No extiende abajo (medias reps) o hay balanceo excesivo de cadera |

**Para todos:** los puntos necesarios con confianza > 0,5 (si no, el conteo se pausa y avisa); duración mínima por rep de 0,6 s (flexiones), 0,8 s (sentadillas) y 1 s (dominadas). Las reglas viven en `packages/shared/src/exercises/rules.ts` y los umbrales se pueden ajustar sin publicar una versión nueva.

## 2. Duelos

### 2.1 Duelo asíncrono (MVP)
1. A reta a B: ejercicio, modalidad (**máximo de reps en 60 s**) y apuesta opcional en texto ("el que pierde paga los batidos").
2. A hace su intento con la cámara (puede ser en el momento o más tarde).
3. B recibe el reto (push) y lo acepta o lo rechaza. Si acepta, tiene **48 h** para hacer su intento.
4. Cuando están los dos intentos, gana el de más reps válidas; si empatan, el de mejor % de técnica.
5. Se actualiza el **ELO** del ejercicio (K = 32), se publica el resultado en el feed y se puede pedir revancha.

**Estados:** `pending` → `accepted` → `completed` · o `declined` · `expired` (48 h sin respuesta o sin intento) · `cancelled`.

### 2.2 Duelo en vivo (stretch, T-28)
- Canal de Supabase Realtime por duelo; los dos marcan "listo".
- El servidor manda `startAt` (ahora + 5 s) y cada teléfono hace la cuenta regresiva con su reloj sincronizado.
- Cada rep viaja como evento `{ count, t }` y se reenvía al rival.
- Desconexión de más de 10 s = abandono. El resultado final siempre se calcula en el servidor con los dos resúmenes.

### 2.3 Anti-trampa (MVP)
- El conteo solo pasa por la máquina de estados del §1.1: nadie "carga" un número a mano.
- La API valida el resumen: cadencia máxima (p. ej. ≤ 1,5 flexiones por segundo), duración mínima por rep, confianza media de los puntos y coherencia entre timestamps, reps y duración.
- Los intentos sospechosos quedan marcados: el duelo se resuelve, pero no suman a rankings ni récords hasta revisión.
- **Fase 2:** guardar un video corto del intento en el teléfono y permitir que el rival lo pida; botón de reportar.

---

**Siguiente →** [07 · Cronograma y reparto](07-cronograma.md)
