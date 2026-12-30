# 16 · Design system

> **La fuente de verdad es el código:** los valores están en `apps/mobile/src/ui/theme.ts` y los componentes en `apps/mobile/src/ui/`. Acá está el porqué. `/dev` (solo en desarrollo) los muestra todos.
> La primera versión salía del Figma *"PULSE"*; este documento describe el rediseño que la reemplaza. Las pantallas de fase 2 y 3 del Figma (clubes, coaches, retos con cámara) se diseñan con esto cuando toque.

## 1. Principios

1. **La brasa es la protagonista.** Es tu racha hecha personaje: su color es tu temperatura y su cara, cómo va el momento. Te acompaña desde la bienvenida hasta el resumen.
2. **Una sola cosa manda en cada pantalla.** El tamaño, el peso y el aire dan la jerarquía; no los recuadros.
3. **El naranja es esfuerzo.** Va en empezar, marcar, correr, récords y lo tuyo. Los demás botones son negros (claros en el tema oscuro).
4. **Tarjetas blancas, sin tarjetas adentro.** Dan sombra solo las tarjetas y lo que flota.
5. **Lo que dice la brasa va también escrito.** Es un dibujo: nunca es la única forma de enterarse de algo.
6. **Para una mano entre series:** 48 dp como mínimo para el dedo, y lo que más se usa en la mitad de abajo.

## 2. Color

- Dos temas con los mismos tokens (`palettes`, `gradientSets`, `worldSets`). Se leen con `useTheme()` o `makeStyles()`: nunca un valor suelto en una pantalla.
- **Cielos** (`skies`): el degradé de arriba dice en qué parte estás. `ember` entrenar, `gold` Ligas, `field` Territorio, `air` la gente, `plain` el resto.
- **Un significado por color:** naranja esfuerzo, hielo escudo o frío, verde en vivo o conseguido, dorado mérito, rojo error o borrar.
- El texto da 4,5 a 1 o más sobre su fondo en los dos temas.

### 2.1 Tema claro y oscuro

Se elige en Ajustes, queda guardado en el teléfono y se aplica al instante. Por defecto, claro. También se le pasa al sistema: alertas, teclado y hoja de compartir salen del mismo color.

## 3. Tipografía

**Geist** para todo, con cifras del mismo ancho. Los tamaños están en `type`: `hero` (la racha), `timer`, `big`, `title`, `name`, `stat`, `cardTitle`, `value`, `body`, `bodySm`, `label` y `caption`. Se escribe como una oración: sin mayúsculas sostenidas ni rótulos encima de los títulos.

## 4. Espaciado, radios y tamaños

Grilla de 4 y margen lateral de 20. Radio de 28 en las tarjetas, 34 en las hojas, 18 en los campos y pastilla en los botones. Todo en `space`, `radius`, `size` y `shadow`.

## 5. Iconografía

**Lucide**, con el grosor que fija `app/_layout.tsx`. Lucide es para los controles (volver, cerrar, compartir). Lo que representa una cosa —una liga, un ajuste, un alimento— lleva un dibujo nuestro: `Emblem`, con los trazos en `emblem-art.ts`. Nunca emojis.

## 6. Componentes propios

| Componente | Qué hace |
|---|---|
| `Brasa` | El personaje. `heat` es el color (`cold`, `hot`, `molten`) y `mood` la cara (`calm`, `happy`, `asleep`, `effort`, `worried`). Respira, parpadea y salta con `cheer`; con `playful`, también al tocarla |
| `Scene` | El paisaje. El cielo sigue la hora del teléfono; la brasa sube el camino según cuánto le falta para el próximo metal, y la bandera lo dice con palabras |
| `SceneSheet` | La hoja con el contenido, que sube por delante del cerro |
| `Sky`, `Screen` | El fondo de las demás pantallas, márgenes y zonas seguras |
| `PaceChart` | Tus últimos 30 días sobre tu ritmo habitual. Se recorre con el dedo |
| `EmptyState` | Vacío o error: la brasa, qué pasa y qué se puede hacer. Con `broken`, se preocupa |
| `Poster` | La publicación sin foto: un color entero según lo que se trabajó (naranja empuje, azul tirón, verde pierna, dorado récord), el número que manda y un disco con la mejor marca grabada. Entra rodando |
| `MediaPager` | La foto de la publicación, de borde a borde, con los números encima; al deslizar, los ejercicios |
| `Island` | Lo que está en curso, sobre la barra de tabs: negra en los dos temas, con el descanso que se vacía. Es la versión de la app de la isla dinámica (iPhone) y de la notificación fija (Android), que salen de `src/lib/live` |
| `ShareCard`, `RouteCard` | Lo que sale de la app como imagen: `shareColors`, iguales en los dos temas |

Dónde está la brasa: Forja, perfil y resumen (en el paisaje); bienvenida, login (cierra los ojos mientras se escribe la contraseña), registro y primeros pasos; el entreno, con vincha mientras haces la serie y tranquila en el descanso; avisos, vacíos y errores.

## 7. Movimiento

Resortes y duraciones en `src/ui/motion.ts`. Se responde al dedo al instante, las salidas son más rápidas que las entradas y casi nada rebota. Hay **un** momento grande: el resumen, donde tu entreno golpea tres veces la brasa y sube por el cerro. Con "Reducir movimiento" todo aparece en su lugar, sin recorrido.

## 8. Pantallas

Con paisaje: Bienvenida, Forja, Perfil y Resumen. Con cielo: el resto. Territorio usa un mapa real con áreas lisas (docs/17). Toda pantalla con datos tiene sus estados cargando, vacío, error y sin conexión.

## 9. Figuras de los ejercicios

Dibujos propios, hechos con un modelo 3D nuestro; no se usan imágenes de terceros sin licencia. El músculo que trabaja va en naranja.

## 10. Formatos y copy

- **Locale es-AR:** miles con punto (`8.420`), decimales con coma (`82,5 kg`), fechas "VIERNES 27 NOV". Usar `Intl.NumberFormat('es-AR')` en un helper único.
- **Unidades:** kg por defecto; lbs en Fase 2.
- **Tono:** segunda persona, cercano y motivador, frases cortas. El Figma mezcla tuteo ("Hoy puedes superarla") y voseo ("Cerca tuyo"). Decidido: **tuteo** en toda la app ([10-antes-de-arrancar.md](10-antes-de-arrancar.md) §2.5).

---

**Volver al inicio →** [00 · Empezá acá](00-EMPEZA-ACA.md)
