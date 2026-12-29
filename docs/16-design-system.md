# 16 · Design system (extraído del Figma)

> **Fuente:** archivo Figma *"PULSE — Gym app prototype (iPhone)"*, página *"FORGE · App"*: 9 pantallas, cada una con su nota. Link: https://www.figma.com/design/9ZNQKqvNiqKUsHJdp2JWwj/ (página "FORGE · App", nodo 0:1).
> **Frame:** iPhone 393 × 852 pt. **Tema:** claro y oscuro, a elección del usuario (ver §2.1). Las pantallas y los componentes salen de "FORGE · App" (oscuro); del "FORGE v2 · Light (iOS)" (nodo 78:2) se toman **solo los colores** del tema claro y el feed de Social ("04 · Comunidad"). Sus funciones extra (Nutrición, registro con mapa) no entran.
> **Fuentes (confirmadas en el archivo):** **Unbounded** (display) y **Geist** (texto).
> **Colores y medidas:** confirmados en la T-04, midiendo el Figma ampliado al 200–300 % y comparándolo con la app en el emulador. El archivo se ve sin permiso de edición, así que no hay Dev Mode: un color puede diferir del original en un par de unidades por canal, y una medida, en medio punto.

---

## 1. Principios visuales

1. **La app "quema".** Fondo negro cálido; todo lo importante va en el degradé de fuego (brasa → naranja → ámbar).
2. **Los números son los protagonistas.** Racha, cronómetro, kilos y puestos van en Unbounded, grandes.
3. **Una acción principal por pantalla:** pastilla con degradé (*Empezar entreno*, *Reservar*) o crema (*Terminar y publicar*).
4. **Cards oscuras de radio grande.** La card "caliente" (la tuya en el ranking, el plan destacado) lleva borde naranja y fondo tostado; la del duelo, un degradé tostado con un borde tenue.
5. **Colores semánticos con un solo significado:** verde = en vivo / verificado / subiste; naranja = bajaste; rojo = errores y borrar; hielo = escudo o día congelado; dorado = mérito (Top 1 %, corona).
6. **Pensado para una mano entre series:** objetivos táctiles grandes, todo lo importante en la mitad inferior.

---

## 2. Color

La tabla es la paleta del **tema oscuro**. Los nombres de los tokens son los mismos en los dos temas; el tema claro cambia solo los valores (§2.1).

| Token | Hex | Uso |
|---|---|---|
| `bg` | `#0E0D0B` | Fondo de todas las pantallas (negro cálido, no gris) |
| `surface` | `#171614` | Cards, filas de ranking, pills oscuras |
| `surfaceRaised` | `#1E1D1A` | Tab bar flotante y avisos |
| `control` | `#231F1C` | Botones-ícono circulares y barra de descanso, sobre el fondo de la pantalla |
| `track` | `#2C2924` | Lo vacío (anillo de racha, barras) y los controles adentro de una card: el cuadrado de un ícono, "−" y "+", "+15s". También los botones deshabilitados |
| `cellEmpty` | `#231F1C` | Días futuros / sin actividad en mapas de calor, celdas de kg y reps |
| `border` | `rgba(255,255,255,0.11)` | Borde sutil de cards |
| `text` | `#F4F1EC` | Texto principal (blanco cálido) |
| `textSecondary` | `#9C958D` | Subtítulos ("días seguidos", "Buenos Aires · 41.902 atletas") |
| `textTertiary` | `#6B655E` | Letras de días (L M M J…), valores "anterior" en la tabla de series |
| `ember` | `#A8370E` | Brasa: inicio del degradé del anillo y de las barras, intensidad baja en mapas de calor |
| `fire` | `#FF4D1A` | **Naranja primario**: ícono activo del tab bar, bordes calientes, botón "Unirme" |
| `flame` | `#FD822B` | Naranja medio (centro del anillo) |
| `amber` | `#FFB23E` | Ámbar: inicio del CTA, barra del descanso, el día más intenso de la semana |
| `amberText` | `#FFB23E` | El ámbar como texto o ícono: eyebrows ("RACHA", "TEMPORADA 4"), el ícono de una card, "#128". En claro es brasa |
| `glow` | `#FCCA79` | Punta del anillo, máxima intensidad |
| `hotSurface` | `#221712` | Fondo de tu fila en el ranking y banda de la serie actual |
| `hotSurfaceStrong` | `#331A14` | Cuadrado de un ícono encendido (entreno en curso en Forja, trofeo del resumen) |
| `hotBorder` | `rgba(255,122,26,0.2)` | Borde de la pill de nivel ("Acero fundido"), del tile destacado del muro de récords y de la card del duelo |
| `onHot` | `#D6BDAB` | Texto chico sobre `hotSurface` ("Subiste 14 puestos esta semana") |
| `amberSurface` | `#2A1A0D` | Ámbar tostado: pill "Total 420 kg · Top 8 %" y fantasma del entreno |
| `onAmber` | `#FFB23E` | Texto ámbar chico: sobre `amberSurface` y "2 récords" en una card |
| `ghostText` | `#FBE0BB` | El texto del fantasma |
| `ice` | `#8FC3DC` | Ícono copo de nieve |
| `onIce` | `#D3EAF5` | Texto sobre `iceSurface` ("×2 escudos") |
| `iceSurface` | `#15232D` | Fondo del día congelado y de la pill de escudos |
| `live` | `#3DDC84` | Punto "en vivo", flecha de quien subió, check de verificado del gym |
| `liveText` | `#3DDC84` | El verde como texto ("▲ 14"). En claro es más oscuro, para que se lea |
| `onLive` | `#CAF8DA` | Texto de la pill "En vivo · Iron Club Palermo" |
| `liveSurface` | `#13301E` | Fondo de esa pill |
| `danger` | `#FF5A4F` | Errores y acciones que borran |
| `gold` / `onGold` | `#FFB23E` / `#0E0D0B` | Badge "Top 1 % en Palermo" y su texto; corona y aro del #1 |
| `onAvatar` | `rgba(0,0,0,0.8)` | Iniciales sobre el degradé de un avatar |
| `knob` | `#FFF1D6` | Perilla del anillo de racha |
| `ringGlow` | `#4E1F0F` | Centro del brillo detrás del número de la racha |
| `cream` / `onCream` | `#F4F1EC` / `#0E0D0B` | Botón claro y segmento seleccionado, y su texto |
| `segmentTrack` | `#171614` | Pista del `SegmentedControl` |
| `onChip` | `#9C958D` | Texto de un chip sin elegir |
| `chipSelected` / `onChipSelected` | `#F4F1EC` / `#0E0D0B` | Chip seleccionado y su texto |
| `onAccent` | `#0E0D0B` | Texto e íconos sobre el naranja |
| `duelMine` / `duelRival` | `#F4F1EC` / `#CAD6DF` | Los puntajes del duelo: el tuyo y el del rival |
| `duelRivalBar` | `#394A54` | La parte del rival en la barra del duelo |
| `duelBet` | `#110D0A` | Fondo de la línea de apuesta |
| `overlay` | `rgba(0,0,0,0.6)` | Lo que queda detrás de una hoja inferior |

### 2.1 Tema claro y oscuro

- El usuario elige **Claro** u **Oscuro** en Ajustes; la elección se guarda en el teléfono (MMKV) y se aplica al instante, sin reiniciar la app. Por defecto, oscuro.
- `theme.ts` exporta las dos paletas con **los mismos tokens**; los componentes leen el tema activo con un hook (`useTheme()`), nunca un hex suelto.
- El tema también se le pasa al sistema (`Appearance.setColorScheme` en `app/_layout.tsx`): las alertas y, en iPhone, el teclado y la hoja de compartir salen del mismo color que la app.
- Valores del tema claro: salen de la página "FORGE v2 · Light (iOS)" (nodo 78:2). De esa página se toman los colores y, para Social, "04 · Comunidad".

**Paleta clara.** *Medido* es un color tomado de esa página; los que no están ahí se derivaron de sus vecinos.

| Token | Claro | De dónde sale |
|---|---|---|
| `bg` | `#F2F2F7` | Medido (gris sistema) |
| `surface` · `surfaceRaised` · `control` | `#FFFFFF` | Medido: tarjetas, tab bar y botones-ícono blancos |
| `track` | `#E5E5EA` | El Figma usa `#F0EFF4`, pero siempre sobre una tarjeta blanca. Nuestro anillo va directo sobre el fondo gris y ahí no se vería |
| `cellEmpty` | `#EFEFF4` | Medido |
| `border` | `rgba(60,60,67,0.12)` | Medido |
| `text` · `textSecondary` · `textTertiary` | `#000000` · `#6E6E73` · `#8E8E93` | Medidos |
| `ember` · `flame` · `glow` | `#DB3D12` · `#FF7112` · `#FF9F0A` | Medidos en el anillo: el claro también empieza oscuro |
| `fire` | `#FF4F1F` | Medido (brasa): único color de acción |
| `amber` | `#FF9F0A` | Medido |
| `amberText` | `#FF4F1F` | Medido: "RACHA" va en brasa, porque el ámbar no se lee sobre blanco |
| `hotSurface` · `onHot` | `#FFF0E9` · `#A8330F` | Medidos |
| `hotSurfaceStrong` · `hotBorder` | `#FFE2D6` · `rgba(255,79,31,0.35)` | Derivados de la brasa |
| `amberSurface` · `onAmber` · `ghostText` | `#FFF2CC` · `#8A6100` · `#8A6100` | Medidos |
| `ice` · `iceSurface` | `#0A84FF` · `#E6F2FF` | Medidos: escudos |
| `onIce` | `#0A66C2` | El azul, más oscuro para que se lea sobre `iceSurface` |
| `live` | `#34C759` | Medido |
| `liveText` · `onLive` | `#1E7B34` | Medido: el verde como texto va oscuro |
| `liveSurface` | `#E6F8EB` | Derivado del verde |
| `danger` · `gold` · `onGold` | `#FF3B30` · `#E0A100` · `#000000` | Rojo de sistema de iOS y un dorado que se distingue sobre blanco |
| `cream` / `onCream` | `#FFFFFF` / `#000000` | Medido: segmento seleccionado en blanco |
| `segmentTrack` | `#E5E5EA` | Medido: pista gris, para que el segmento blanco se distinga |
| `onChip` | `#000000` | Medido |
| `chipSelected` / `onChipSelected` | `#FF4F1F` / `#FFFFFF` | Medido: el chip elegido va en brasa |
| `onAccent` | `#FFFFFF` | Medido: texto sobre el naranja |
| `onAvatar` | `rgba(0,0,0,0.8)` | Igual en los dos temas, como los fondos de los avatares |
| `knob` · `ringGlow` | `#FF4F1F` · `#FFD9CA` | El anillo claro del Figma no tiene perilla ni brillo; quedan, para que se vea en qué punto vas |
| `duelMine` · `duelRival` · `duelRivalBar` | `#FF4F1F` · `#0A84FF` · `#0A84FF` | Medidos: el duelo claro es brasa contra azul |
| `duelBet` | `#FFF0E9` | El mismo fondo que `hotSurface` |
| `overlay` | `rgba(0,0,0,0.35)` | Derivado |

**Contraste.** El texto da 4,5 a 1 o más sobre su fondo, salvo donde los colores ya vienen así del Figma o de iOS. En claro: la brasa como texto (3,3 sobre blanco y 2,9 sobre `bg`), el blanco sobre la brasa y el CTA (de 2,6 a 3,5), los puntajes del duelo (3,3 y 3,6), `danger` (de 3,2 a 3,5), `textTertiary` (de 2,9 a 3,3) y un segmento sin elegir (4). En oscuro, solo `textTertiary` (de 3,1 a 3,4). Se usan en números grandes, botones y textos cortos.

Los degradés claros (`primary`, `ring`, `heat`, podio, avatar) están en `apps/mobile/src/ui/theme.ts` (`gradientSets.light`).
- La barra de estado acompaña al tema: clara sobre el tema oscuro, oscura sobre el claro.

### Degradés

| Token | Paradas | Uso |
|---|---|---|
| `primary` | `#FFB23E → #FF4D1A` (izq → der); en claro, `#FF783C → #FF3D14` | CTA principal, botón "+" del tab bar (vertical), tu parte en la barra del duelo. Dado vuelta, los segmentos del reto grupal |
| `ring` | `#A8370E → #FF4D1A → #FD822B → #FFB23E → #FCCA79`; en claro, `#DB3D12 → #FF4F1F → #FF7112 → #FF8F0C → #FF9F0A` | Anillo de racha, a lo largo del arco: cada color va en el 0, 30, 50, 66 y 80 % del recorrido, así el anillo se pone más claro cuanto más cerca está el nivel siguiente |
| `heat` | 5 niveles: `#231F1C`, `#582512`, `#A8370E`, `#FF4D1A`, `#FFB23E` | Calendario del perfil (menos → más). La semana de Forja usa los tres últimos |
| `hotTile` | `#38160A → #1B1411` (arriba → abajo); en claro, `#FFE2D6 → #FFFFFF` | La marca más alta del muro de récords, y el banner de la temporada (de izquierda a derecha) |
| `duel` | `#25140B → #13110F` (arriba → abajo); en claro, `#FFE9DF → #FFFFFF` | Fondo de la card del duelo |
| `podiumGold`, `podiumSilver`, `podiumBronze` | `#FFB23E → #FF4D1A`, `#37342F → #25221D`, `#572A13 → #2F1B10` (arriba → abajo) | Bloques del podio |
| `fade` | `bg` transparente → `bg` (arriba → abajo) | La lista del ranking se apaga detrás de tu fila |
| `shareColors.heat` | `#FF682F → #E8360E → #531705` (arriba → abajo, en el 0, 45 y 100 %) | Tarjeta para historias, plantilla Calor. Los colores de `shareColors` son iguales en los dos temas |
| `shareColors.embers` | `#0E0D0B → #531705 → #E8360E` (arriba → abajo, en el 30, 75 y 100 %) | Tarjeta para historias, plantilla Recibo: el fondo detrás del papel |
| Brillo del anillo | radial `ringGlow` → transparente | Detrás del número de la racha; se apaga a 1,3 veces el diámetro del anillo |
| `avatars` | 6 verticales: arena `#E7D1B6 → #B98E6C`, azul `#C8D5DC → #7D97AA`, verde `#D0DFC4 → #85A271`, durazno `#F1C4AF → #D27451`, crudo `#E2DCCF → #A39C88`, oro `#F5E1B2 → #CAA652` | Fondo del avatar sin foto, igual en los dos temas. El nombre decide cuál: cada persona tiene siempre el mismo |

---

## 3. Tipografía

| Rol | Fuente | Peso | Tamaño / interlineado (pt) | Ejemplos |
|---|---|---|---|---|
| `hero` | Unbounded | 900 | 84 / 88, tracking −2 | "47" (racha) |
| `timer` | Unbounded | 800 | 64 / 68 | "48:12" |
| `place` | Unbounded | 900 | 32 / 36 | El "1" del podio; el "2" y el "3" van en `record` |
| `title` | Unbounded | 800 | 30 / 34 | "Ligas", "Encuentra tu coach" |
| `score` | Unbounded | 800 | 26 / 30 | "32.400" en el duelo |
| `record` | Unbounded | 900 | 24 / 28 | "140 kg" en el muro de récords |
| `name` | Unbounded | 700 | 22 / 26 | "Daniel C.", "Martina Ríos" |
| `titleSm` | Unbounded | 700 | 20 / 24 | "Perfil" en la pantalla 08 |
| `stat` | Unbounded | 700 | 20 / 24 | "8.420" en los tiles de números |
| `counter` | Unbounded | 700 | 18 / 22 | "312", "1.284" en los contadores del perfil, "1:24" del descanso |
| `number` | Unbounded | 700 | 15 / 20 | Celdas de kg y reps, el puesto en el ranking |
| `value` | Unbounded | 800 | 13 / 18 | "187 días", "5.200 kg" al final de una fila |
| `cardTitle` | Geist | 600 | 17 / 22 | "Esta semana", "Press banca con barra" |
| `button` | Geist | 600 | 17 / 22 | "Empezar entreno" |
| `sectionTitle` | Geist | 600 | 15 / 20 | "Muro de récords", "312 entrenos en 2026" |
| `body` | Geist | 400 | 15 / 21 | Texto general |
| `rowTitle` | Geist | 600 | 14 / 20 | "4 amigos entrenando ahora", nombres en el ranking, segmentos |
| `bodySm` | Geist | 400 | 13 / 18 | Subtítulos, chips. En 600, los nombres del podio |
| `caption` | Geist | 500 | 12 / 16 | "seguidores", "Sentadilla", "jun → nov", pills chicas |
| `label` | Geist | 600 | 11 / 14, MAYÚSCULAS, tracking +1,2 | "VIERNES 27 NOV", "SERIE · ANTERIOR · KG · REPS" |
| `eyebrow` | Geist | 600 | 11 / 14, MAYÚSCULAS, tracking +2,4 | "RACHA" adentro del anillo |
| `tab` | Geist | 500 | 10,5 / 14 | "Forja", "Ligas": nombres del tab bar. La activa va en 600. En 400, el "restan" de la temporada |

En Expo: `@expo-google-fonts/unbounded` y `@expo-google-fonts/geist` (si el paquete de Geist no está disponible, bajar los `.ttf` de Google Fonts y cargarlos con `expo-font`).

---

## 4. Espaciado, radios y tamaños

- **Grilla de 4 pt.** Escala: 4, 8, 12, 16, 20, 24, 32.
- **Margen lateral de pantalla:** 20 (medido en los frames 01, 02, 03 y 08); la tab bar flotante va a 16. **Padding de card:** 16. **Separación entre cards:** 12.
- **Radios** (`radius` en `theme.ts`): celdas del calendario del perfil 2,5 · la parte de abajo del podio 5 · tags y esqueletos 8 · celdas de kg y reps, ✓ e inputs 10 · celdas de día 12 · cuadrado de un ícono y avisos adentro de una card 14 · filas del ranking 16 · tiles de números y podio 18 · muro de récords y tu fila en el ranking 20 · cards de una sola fila (amigos, un entreno, una rutina) 22 · cards 24 · bottom sheet y duelo 28 · pills, chips, CTA, barra de descanso y tab bar: totalmente redondos.
- **Tamaños:** CTA principal 60 de alto · botón-ícono circular 42 · cuadrado de un ícono 46 · botón redondo con nombre 58 · tab bar flotante 68 de alto con 12 de margen inferior, y su "+" de 56 · barra de descanso 52 · avatar de header 46 · avatar de perfil 84 · celda de día 38 × 38 · celda del calendario del perfil 10,4 · anillo de racha 232 de diámetro con trazo 12.
- **Elevación:** no hay sombras duras; la profundidad sale del contraste `bg` → `surface` → `surfaceRaised` y del brillo naranja en elementos calientes.

---

## 5. Iconografía

Íconos de línea, estilo **Lucide** (`lucide-react-native`). El trazo es de **2 pt a cualquier tamaño** (lo fija `LucideProvider` en `app/_layout.tsx`) y de 2,75 en los que tienen que pesar más: el "+" del tab bar, el "+" de hoy, el ✓ de una serie y las flechas del ranking. Tamaños (`iconSize` en `theme.ts`): 14 en pills y junto a un texto chico, 16 adentro de una card, 18 al final de una fila, 20 en botones, 22 en el cuadrado de una card y en las tabs, 24 en los botones redondos con nombre, 26 el "+" del tab bar y 28 en un estado vacío.

Los que usa la app: Bell, Flame, Trophy, Flag, UserCheck, Plus, MapPin, Zap, Snowflake, Search, Settings, Share, Heart, Download, X, ChevronDown, ChevronRight, MoreHorizontal, Timer, TrendingUp, ShieldCheck, Link, Swords, Crown, Camera, MessageCircle, Dumbbell, ChevronUp, Globe, Users. Activo = `fire`, inactivo = `textSecondary`.

---

## 6. Componentes (inventario del Figma)

| Componente | Dónde aparece | Notas |
|---|---|---|
| `Screen` | todas | Fondo `bg`, margen lateral y safe areas. Lo que se desplaza no pasa por debajo de la hora |
| `ScreenHeader` | 01, 03, 06, 08 | Eyebrow opcional (fecha) + título Unbounded + subtítulo de una línea en `bodySm` + botones-ícono a la derecha |
| `IconButton` | todas | Círculo `control` de 42 pt, sin borde |
| `IconTile` | 02, 03, 08 | El cuadrado de 46 con un ícono en `amberText` al comienzo de una card, sobre `track`; `hot`, sobre `hotSurfaceStrong`; `primary`, con el degradé del CTA (el trofeo de la temporada) |
| `RoundButton` | 09 | Círculo de 58 con el nombre abajo, sobre `control`; el principal, con `primary` vertical |
| `Avatar` | todas | Iniciales en Geist (36 % del diámetro) sobre uno de los 6 fondos de `avatars`, o foto; variante con aro naranja (racha activa) o dorado (el #1 del podio), de 2 pt, y de 3 desde los 60 de diámetro; variante apilada (amigos) |
| `RingGauge` | 01 | Arco de ~270° de puntas rectas con `ring` y el resto en `track`, perilla `knob` con borde del color del fondo en el progreso, brillo en el centro, etiquetas de nivel actual y siguiente en los extremos ("ACERO" / "TITANIO"), centro: eyebrow + número `hero` + caption. El progreso entra animado, en 0,9 s |
| `InfoPill` | 01, 02 | `Pill` con `tone="info"`: ícono `fire` + texto principal en pill `surface` con borde ("1.240° · Acero fundido · Titanio en 3 días") |
| `WeekStrip` | 01 | Card con título, pills ("4/5 meta", "×2 escudos") y 7 celdas: intensidad 1-3 (`ember`, `fire`, `amber`), congelado (hielo), hoy pendiente (borde punteado `fire` + "+"), vacío. La letra de hoy va en `fire` |
| `PrimaryButton` | 01, 07 | Pastilla `primary`, ícono + texto en `onAccent`. Deshabilitado: pastilla `track` con el texto en `textSecondary` |
| `LightButton` | 02 | Pastilla `cream` con texto `onCream`. Deshabilitado, igual que `PrimaryButton` |
| `TabBar` | todas | Pastilla flotante `surfaceRaised` de 68 pt, 4 tabs con ícono y nombre + botón central "+" con degradé, adentro de la barra. Tab activa: ícono `fire` y nombre en `text` |
| `LivePill` | 02 | Pill `liveSurface`: punto verde + "En vivo · {gym}" en `onLive` + escudo de verificado. Un nombre largo se corta |
| `StatTiles` | 02, 08 | 3 tiles centrados con número `stat` + etiqueta en `caption`; el destacado en `fire` |
| `ExerciseCard` | 02 | Ícono en tile, nombre, "Pecho · Ejercicio 2 de 5", menú; contiene `GhostBanner` y `SetsTable` |
| `GhostBanner` | 02 | Fondo `amberSurface`, ícono TrendingUp en `onAmber` y texto en `ghostText`: "Fantasma: tu mejor marca es 82,5 kg × 6. Hoy puedes superarla." Si la superas, pasa a `hotSurface` con borde y texto `fire` |
| `SetsTable` | 02 | Columnas SERIE · ANTERIOR · KG · REPS · ✓. La serie actual va sobre una banda `hotSurface`, con las celdas en `bg` y borde naranja; una serie récord lleva "PR" en lugar del número; check naranja relleno cuando está hecha. Con menos de 428 pt de ancho, KG y REPS de los steppers van arriba del número |
| `RestBar` | 02 | Una pastilla `control` de una línea: ícono timer, "Descanso" + "1:24", barra ámbar fina, chip "+15s" y el ícono para saltar el descanso (no está en el Figma) |
| `ProgressBar` | 08 | Barra de 8 pt sobre `track`: de `ember` a `fire`, o lisa en ámbar, verde o hielo. La fina, de 4, es la del descanso |
| `SeasonBanner` | 03 | Tile con trofeo + eyebrow ámbar + texto + contador "12d restan", sobre `hotTile` con borde `hotBorder`. Cuando termina la temporada, no está |
| `SegmentedControl` | 03 | Pista `segmentTrack`; segmento activo en `cream`. En Ligas son 5, con Gym |
| `Chip`, `ChipRow` | 03, 05, 06, 09 | Pill `surface` con borde y texto en `onChip`; el elegido, en `chipSelected`. `ChipRow` es una fila que se desliza de borde a borde: la métrica de Ligas y el músculo al elegir ejercicios. La elegida queda al centro |
| `Podium` | 03 | 3 avatares (el #1 más grande, con corona y aro dorados), nombre, valor y bloques en degradé: oro, plata y bronce, de 72, 50 y 36 de alto. En un empate se repiten el número, el color y el alto; con menos de 3 personas, su lugar queda vacío |
| `RankingRow` | 03, 04 | Puesto, avatar, nombre + gym, valor y flecha de tendencia (sube en `live`, baja en `fire`); si no se movió, el lugar de la flecha queda libre. La tuya va sobre `hotSurface`. En el ranking de un gym, "@usuario" en lugar del gym |
| `MyRankingRow` | 03 | Tu fila fija abajo: borde naranja, "#128" en ámbar, "Tú · 47 días", "Subiste esta semana" y la pill "▲ 14". El Figma dice "Subiste 14 puestos esta semana", que no entra en un teléfono |
| `RankingSkeleton` | 03 | El podio y tres filas mientras cargan, del mismo alto que los de verdad |
| `DuelCard` | 04 | Fondo `duel` con borde `hotBorder`. Eyebrow "⚔ DUELO · VOLUMEN SEMANAL" en ámbar + tiempo restante; tú a la izquierda y el rival a la derecha, con el puntaje en `score`; barra dividida con una marca en el medio y la línea de apuesta. Con el duelo terminado, corona en el avatar de quien ganó |
| `SegmentedProgress` | 04 | Barra de N segmentos de 22 pt de alto (reto grupal 14/20), con el fuego arriba y el ámbar abajo |
| `ProfileHeader` | 08 | Avatar de 84 con aro si hay racha activa, nombre, @usuario · gym y pill de nivel ("Acero fundido") |
| `ProfileCounters` | 08 | Entrenos · seguidores · siguiendo. Los dos últimos abren su lista |
| `YearHeatmap` | 08 | Card con "312 entrenos en 2026", rango "jun → nov" y leyenda "Menos … Más". Una columna por semana, de lunes a domingo, tantas como entren en el ancho (24 en 393 pt), con `gradientHeat` |
| `RecordsWall` | 08 | Encabezado + pill "Total 420 kg · Top 8 %" + 3 tiles (sentadilla, banca, peso muerto). La marca más alta va con `hotTile`; sin marca, "—". El total aparece con las tres marcas, y el "Top X %", cuando hay récords verificados |
| `WorkoutRow` | 08 | Un entreno: ícono, nombre + escudo de verificado, "Ayer · 48 min · 14 series", kilos y "2 récords" |
| `FollowButton`, `PersonRow` | 08 y nuevas | "Seguir" en `fire` y "Siguiendo" apagado, del mismo ancho. La fila de una persona abre su perfil |
| `LiveAvatars` | 04 · Comunidad | Quiénes entrenan ahora, en una fila que se desliza: avatar de 60 con aro naranja, punto verde y nombre |
| `PostCard` | 04 · Comunidad | Avatar de 40, nombre, "Entreno · hace 2 h · Iron Club Palermo" + escudo, el contenido y abajo las chispas (`SparkAction`: un martillo que golpea y saca chispas, "Dar chispa" o "12 chispas") y los comentarios con su número; en tus entrenos, a la derecha, el ícono de compartir. Un toque abre la publicación; dos dan una chispa, con el martillo grande que golpea y se va |
| `PostStats`, `PostRecords`, `PostRecord` | 04 · Comunidad | Lo que va adentro de la card: volumen, tiempo y series en una línea; los récords del entreno sobre `amberSurface`; y un récord suelto con `hotTile` |
| `CommentRow`, `CommentInput` | nuevas | Avatar de 36, nombre, hace cuánto y texto, con "Borrar" si el comentario o la publicación son tuyos. El campo crece hasta 5 líneas y a la izquierda tiene el botón para sumar una foto |
| `Photo` | nueva | Foto de una publicación (4:5) o de un comentario (180 de ancho), con radio `tile`. Un toque la abre entera sobre `bg` |
| `MuscleBalance` | 08 | Alerta ámbar + barras por grupo muscular con % |
| `Logo` | todas | El logotipo: F, el anillo de brasa como O, y RGE. Son trazos, no texto. `tint` para un solo color sobre fotos o fondos naranjas. Sale del lienzo "FORGE — Logo", igual que el ícono, el splash y el ícono de avisos |
| `ShareCard` | 09 | Tarjeta 9:16 con logo, número de sesión, kilos, recibo de ejercicios con tags PR, racha y @usuario. **Calor** es la del Figma. **Recibo** no está dibujada ahí: un ticket de papel `#F2EEE6` sobre las brasas, con las series, la mejor y el total de cada ejercicio |
| `MapPins`, `ClubCard` | 05 | Fase 2 |
| `CoachCard`, `CoachHero`, `PlanCard`, `ReviewCard`, `BookingBar` | 06, 07 | Fase 3 |

---

## 7. Pantallas del Figma (de arriba hacia abajo)

**01 · Forja (Home).** Fecha + "FORGE" · campana + avatar → `RingGauge` (RACHA 47, días seguidos, ACERO/TITANIO) → `InfoPill` de temperatura → `WeekStrip` → CTA "Empezar entreno" → línea de check-in ("Estás en Iron Club Palermo · check-in automático") → card "4 amigos entrenando ahora" → tab bar.

**02 · Entreno en vivo.** Botón colapsar + `LivePill` + menú → cronómetro "48:12" + "Push · Pecho, hombro y tríceps" → `StatTiles` (kg volumen, series, récords) → `ExerciseCard` con `GhostBanner` y `SetsTable` → `RestBar` → botón crema "Terminar y publicar".

**03 · Ligas.** "Ligas" + "Buenos Aires · 41.902 atletas" + buscar → `SeasonBanner` → `SegmentedControl` (Amigos · Ciudad · País · Mundo) → ubicación + "Semana 47" → `Podium` → `RankingRow` × N → tu fila fija abajo → tab bar. En la app se suman el alcance Gym, que es el que se ve al entrar, y un `ChipRow` con la métrica debajo del banner. En banca, sentadilla, peso muerto, total y cámara, "Semana 47" cambia por Siempre · Semana. Tu fila queda a 16 de la tab bar; si no estás en el ranking, ahí dice cómo entrar. Tocar a alguien, en el podio o en una fila, abre su perfil. El banner no promete premios ([05-reglas.md](05-reglas.md) §5).

**04 · Espacio privado + Duelos** *(Fase 2)*. Header del grupo (ícono, nombre, "Espacio privado · 8 miembros") → link de invitación + "Invitar" → `DuelCard` → reto grupal 14/20 → "Rachas del grupo" con botón "Empujar".

**05 · Clubes deportivos** *(Fase 2)*. Buscador + mapa oscuro con pines → sheet "Cerca tuyo · 23 clubes" con chips por deporte → cards de club con asistentes y "Unirme".

**06 · Encuentra tu coach** *(Fase 3)*. Título + buscador + chips de objetivo → banner verde de reseñas reales → card destacada con foto, badge "Top 1 %", disponibilidad y precio → lista.

**07 · Perfil del coach** *(Fase 3)*. Foto a sangre + nombre verificado → métricas de confianza → planes (sesión 1:1 / plan mensual "Más elegido") → reseña con pago verificado → chat + "Reservar $89.000".

**08 · Perfil.** "Perfil" + ajustes → `ProfileHeader` → `ProfileCounters` → `YearHeatmap` ("312 entrenos en 2026") → `RecordsWall` → `MuscleBalance` → tab bar. En la app se abre desde el avatar de Forja, con "Volver" y sin tab bar. `MuscleBalance` queda para la Fase 2; en su lugar van "Rutinas publicadas" y "Últimos entrenos".

**09 · Compartir sesión (story).** Cerrar + "Comparte tu sesión" + descargar → `ShareCard` → chips Calor · Recibo · Minimal · Foto + datos → destinos Historias · WhatsApp · Copiar link · Guardar. En el MVP: chips Calor y Recibo, y destinos Compartir (la hoja del sistema, con Instagram y WhatsApp) · Copiar link · Guardar. Los demás chips y los botones directos quedan para la Fase 2.

---

## 8. Pantallas nuevas (no existen en el Figma)

Se diseñan con estos mismos componentes. Si hay diseñador, que las haga en Figma durante la semana 1; si no, se construyen directo en código siguiendo este documento.

| Pantalla | Contenido | Reutiliza |
|---|---|---|
| Bienvenida / Login / Registro | `Logo` sobre el brillo del anillo, CTA degradé "Crear cuenta", link "Ya tengo cuenta" | `PrimaryButton`, inputs oscuros |
| Onboarding (4 pasos) | Usuario y foto → gym (buscar o crear) → meta semanal (3–6 días) → peso corporal opcional | `SegmentedControl`, `RankingRow` como resultado de búsqueda |
| Social (feed) | Quiénes entrenan ahora y las publicaciones: entreno, rutina, récord, duelo y foto. Arriba, el botón para publicar una foto. Sale de "04 · Comunidad", en la página "FORGE v2 · Light (iOS)" del Figma, con los colores de cada tema | `LiveAvatars`, `PostCard`, `RoutineCard`, `DuelCard` |
| Publicación | La misma card con todos los récords, sus comentarios y el campo para escribir, siempre a la vista | `PostCard`, `CommentRow`, `CommentInput` |
| Publicar una foto | Elegir la foto, verla, escribir algo si quieres y publicar | `Photo`, `TextField`, `PrimaryButton` |
| Buscar personas | Buscador por nombre, usuario o gym. Vacío, muestra "De tu gym" | `PersonRow`, `FollowButton` |
| Perfil ajeno | Pantalla 08 con botón "Seguir" en el header, en lugar de Ajustes | `ProfileHeader`, `FollowButton` |
| Seguidores / Siguiendo | Lista paginada; cada fila abre el perfil y tiene su botón de seguir | `PersonRow`, `FollowButton` |
| Rutinas | Lista, detalle (ejercicios × series × reps), editor, "Empezar rutina", "Guardar en mis rutinas" | `ExerciseCard` en modo lectura |
| Territorio (tab) | Título con km² y km de la semana, segmentos Mapa · Liga · Gyms, mapa con áreas lisas (las tuyas en `fire`, las demás con un color de `territoryColors` por persona y su cara en el medio), CTA "Salir a correr" | `TerritoryMap`, `SegmentedControl`, `RankingRow` |
| Arena (hub) | Banner con tu ELO y récord de cámara, segmentos Retos · En curso · Historial, lista de `DuelCard`, CTA "Retar a alguien" | `SeasonBanner`, `SegmentedControl`, `DuelCard` |
| Crear reto | Oponente → ejercicio (flexiones, sentadillas, dominadas) → modalidad (máximo en 60 s) → apuesta opcional | Chips, `PrimaryButton` |
| Preparar cámara | Silueta guía + checklist que se pone verde: cuerpo completo, buena luz, una sola persona; cuenta 3-2-1 automática | `LivePill` en verde |
| Intento con cámara | Cámara a pantalla completa, esqueleto naranja, contador `hero`, cronómetro en anillo, avisos ("Bajá más", "Extendé completo") | `RingGauge`, toasts |
| Resultado del duelo | VS con puntajes, corona al ganador, % de técnica, "Revancha", compartir | `DuelCard`, `ShareCard` |
| Ajustes | Perfil y foto, gym, meta, tema, cerrar sesión. Las cuentas privadas llegan en la Fase 2 | `GoalPicker` y `GymPicker` (también en el onboarding), `ThemeSwitch` |

---

## 9. `theme.ts` de arranque

> Histórico: así arrancó `theme.ts`. Desde T-04 la fuente de verdad es `apps/mobile/src/ui/theme.ts` (dos paletas, `palettes.dark` y `palettes.light`) y los componentes leen el tema con `useTheme()` o `makeStyles()`.

```ts
// apps/mobile/src/ui/theme.ts — valores medidos del Figma; confirmar en Dev Mode (T-04)
export const colors = {
  bg: '#0D0C0A',
  surface: '#171614',
  surfaceRaised: '#1F1D1A',
  track: '#2B2723',
  cellEmpty: '#231F1C',
  border: 'rgba(255,255,255,0.07)',
  text: '#FFFFFF',
  textSecondary: '#9C958D',
  textTertiary: '#6B655E',
  ember: '#A9360C',
  fire: '#FF4D1A',
  flame: '#FD822B',
  amber: '#FFB23E',
  glow: '#FCCA79',
  hotSurface: '#2A1610',
  hotSurfaceStrong: '#331A14',
  ice: '#8CCBFF',
  iceSurface: '#18222B',
  live: '#3DDC84',
  liveSurface: '#0F2A1C',
  danger: '#FF5A4F',
  gold: '#FFC53D',
  cream: '#F2EEE6',
  onCream: '#0D0C0A',
  podiumSilver: '#3A3734',
  podiumBronze: '#5A2A14',
} as const;

export const gradients = {
  primary: ['#FFB23E', '#FF4D1A'],
  ring: ['#A9360C', '#FF4D1A', '#FD822B', '#FFB23E', '#FCCA79'],
  heat: ['#231F1C', '#A9360C', '#FF4D1A', '#FFB23E', '#FCCA79'],
  share: ['#FF5A1F', '#C2310E'],
  podiumBronze: ['#5A2A14', '#3B1D10'],
} as const;

export const fonts = {
  displayBlack: 'Unbounded_900Black',
  display: 'Unbounded_800ExtraBold',
  displayBold: 'Unbounded_700Bold',
  text: 'Geist_400Regular',
  textMedium: 'Geist_500Medium',
  textSemibold: 'Geist_600SemiBold',
  textBold: 'Geist_700Bold',
} as const;

export const type = {
  hero: { fontFamily: fonts.displayBlack, fontSize: 96, lineHeight: 100, letterSpacing: -2 },
  timer: { fontFamily: fonts.display, fontSize: 60, lineHeight: 64, letterSpacing: -1 },
  stat: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32 },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34 },
  name: { fontFamily: fonts.displayBold, fontSize: 22, lineHeight: 26 },
  cardTitle: { fontFamily: fonts.textSemibold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.text, fontSize: 15, lineHeight: 21 },
  bodySm: { fontFamily: fonts.text, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.textSemibold, fontSize: 11, lineHeight: 14, letterSpacing: 1.2, textTransform: 'uppercase' as const },
  button: { fontFamily: fonts.textSemibold, fontSize: 17, lineHeight: 22 },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { cell: 8, input: 10, card: 20, sheet: 28, pill: 999 } as const;
```

---

## 10. Formatos y copy

- **Locale es-AR:** miles con punto (`8.420`), decimales con coma (`82,5 kg`), fechas "VIERNES 27 NOV". Usar `Intl.NumberFormat('es-AR')` en un helper único.
- **Unidades:** kg por defecto; lbs en Fase 2.
- **Tono:** segunda persona, cercano y motivador, frases cortas. El Figma mezcla tuteo ("Hoy puedes superarla") y voseo ("Cerca tuyo"). Decidido: **tuteo** en toda la app ([10-antes-de-arrancar.md](10-antes-de-arrancar.md) §2.5).

---

**Volver al inicio →** [00 · Empezá acá](00-EMPEZA-ACA.md)
