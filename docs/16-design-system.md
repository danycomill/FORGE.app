# 16 · Design system (extraído del Figma)

> **Fuente:** archivo Figma *"PULSE — Gym app prototype (iPhone)"*, página *"FORGE · App"*: 9 pantallas, cada una con su nota. Link: https://www.figma.com/design/9ZNQKqvNiqKUsHJdp2JWwj/ (página "FORGE · App", nodo 0:1).
> **Frame:** iPhone 393 × 852 pt. **Tema:** claro y oscuro, a elección del usuario (ver §2.1). Las pantallas y los componentes salen de "FORGE · App" (oscuro); del "FORGE v2 · Light (iOS)" (nodo 78:2) se toman **solo los colores** del tema claro. Sus funciones extra (Nutrición, registro con mapa) no entran.
> **Fuentes (confirmadas en el archivo):** **Unbounded** (display) y **Geist** (texto).
> **Colores y medidas:** medidos sobre capturas del Figma a 100 %. Son muy cercanos pero **no exactos**: en la task T-04 se confirman con Dev Mode (o con el MCP de Figma) y se corrige este archivo si algo difiere.

---

## 1. Principios visuales

1. **La app "quema".** Fondo negro cálido; todo lo importante va en el degradé de fuego (brasa → naranja → ámbar).
2. **Los números son los protagonistas.** Racha, cronómetro, kilos y puestos van en Unbounded, grandes.
3. **Una acción principal por pantalla:** pastilla con degradé (*Empezar entreno*, *Reservar*) o crema (*Terminar y publicar*).
4. **Cards oscuras de radio grande.** La card "caliente" (la tuya en el ranking, el duelo, el plan destacado) lleva borde naranja y fondo tostado.
5. **Colores semánticos con un solo significado:** verde = en vivo / verificado / subiste; rojo = bajaste; hielo = escudo o día congelado; dorado = mérito (Top 1 %, corona).
6. **Pensado para una mano entre series:** objetivos táctiles grandes, todo lo importante en la mitad inferior.

---

## 2. Color

La tabla es la paleta del **tema oscuro**. Los nombres de los tokens son los mismos en los dos temas; el tema claro cambia solo los valores (§2.1).

| Token | Hex | Uso |
|---|---|---|
| `bg` | `#0D0C0A` | Fondo de todas las pantallas (negro cálido, no gris) |
| `surface` | `#171614` | Cards, filas de ranking, pills oscuras |
| `surfaceRaised` | `#1F1D1A` | Botones-ícono circulares, tab bar flotante |
| `track` | `#2B2723` | Pista del anillo de racha, barras vacías |
| `cellEmpty` | `#231F1C` | Días futuros / sin actividad en mapas de calor |
| `border` | `rgba(255,255,255,0.07)` | Borde sutil de cards |
| `text` | `#F4F1EC` | Texto principal (blanco cálido) |
| `textSecondary` | `#9C958D` | Subtítulos ("días seguidos", "Buenos Aires · 41.902 atletas") |
| `textTertiary` | `#6B655E` | Letras de días (L M M J…), valores "anterior" en la tabla de series |
| `ember` | `#A9360C` | Brasa: inicio del degradé, intensidad baja en mapas de calor |
| `fire` | `#FF4D1A` | **Naranja primario**: ícono activo del tab bar, bordes calientes, botón "Unirme" |
| `flame` | `#FD822B` | Naranja medio (centro del anillo) |
| `amber` | `#FFB23E` | Ámbar: inicio del CTA, eyebrows ("RACHA", "TEMPORADA 4"), "Push day" |
| `glow` | `#FCCA79` | Punta del anillo, máxima intensidad |
| `hotSurface` | `#2A1610` | Fondo de card caliente (duelo, tu fila, plan destacado) |
| `hotSurfaceStrong` | `#331A14` | Hoy pendiente (celda punteada), tile destacado del muro de récords |
| `ice` | `#8FC3DC` | Ícono copo de nieve |
| `onIce` | `#D3EAF5` | Texto sobre `iceSurface` ("×2 escudos") |
| `iceSurface` | `#18222B` | Fondo del día congelado y de la pill de escudos |
| `live` | `#3DDC84` | Punto "en vivo", "▲14", check de verificado del gym |
| `liveSurface` | `#0F2A1C` | Fondo de la pill "En vivo · Iron Club Palermo" |
| `danger` | `#FF5A4F` | "▼" bajaste puestos, errores |
| `gold` | `#FFC53D` | Badge "Top 1 % en Palermo", corona del #1 |
| `knob` | `#FFF1D6` | Perilla del anillo de racha |
| `ringGlow` | `#4E1F0F` | Centro del brillo detrás del número de la racha |
| `cream` | `#F2EEE6` | Botón claro, segmento seleccionado, chip seleccionado |
| `onCream` | `#0D0C0A` | Texto sobre crema |
| `podiumSilver` | `#3A3734` | Bloque del puesto 2 |
| `podiumBronze` | `#5A2A14` | Bloque del puesto 3 (degradé a `#3B1D10`) |

### 2.1 Tema claro y oscuro

- El usuario elige **Claro** u **Oscuro** en Ajustes; la elección se guarda en el teléfono (MMKV) y se aplica al instante, sin reiniciar la app. Por defecto, oscuro.
- `theme.ts` exporta las dos paletas con **los mismos tokens**; los componentes leen el tema activo con un hook (`useTheme()`), nunca un hex suelto.
- Valores del tema claro: salen de la página "FORGE v2 · Light (iOS)" (nodo 78:2). De esa página se toman solo los colores.

**Paleta clara (T-04).** Confirmados en la cabecera "Sistema visual" del Figma: Brasa `#FF4F1F`, Ámbar `#FF9F0A`, Verde `#34C759`, Azul `#0A84FF` y Gris sistema `#F2F2F7`. El resto (*provisorio*) sigue los grises de sistema de iOS que usa esa página; se confirma con Dev Mode cuando se pueda leer cada pantalla.

| Token | Claro | Nota |
|---|---|---|
| `bg` | `#F2F2F7` | Gris sistema (confirmado) |
| `surface` / `surfaceRaised` | `#FFFFFF` | Tarjetas blancas |
| `track` / `cellEmpty` | `#E5E5EA` | Provisorio |
| `border` | `rgba(60,60,67,0.12)` | Provisorio |
| `text` · `textSecondary` · `textTertiary` | `#000000` · `#6E6E73` · `#AEAEB2` | Provisorio |
| `fire` | `#FF4F1F` | Brasa (confirmado): único color de acción |
| `amber` | `#FF9F0A` | Confirmado |
| `live` | `#34C759` | Verde (confirmado) |
| `ice` / `onIce` | `#0A84FF` | Azul (confirmado): escudos |
| `knob` · `ringGlow` | `#FF4F1F` · `#FFD9CA` | Provisorio: una perilla blanca no se ve sobre el fondo claro |
| `hotSurface` · `hotSurfaceStrong` | `#FFF0EA` · `#FFE2D6` | Provisorio |
| `iceSurface` · `liveSurface` | `#E5F1FF` · `#E6F8EB` | Provisorio |
| `danger` · `gold` | `#FF3B30` · `#E0A100` | Provisorio |
| `cream` / `onCream` | `#FFFFFF` / `#000000` | Segmento y chip seleccionados en blanco |
| `onAccent` | `#FFFFFF` | Texto sobre el naranja (en oscuro es `#0D0C0A`) |

Los degradés claros (`primary`, `ring`, `heat`, podio, avatar) están en `apps/mobile/src/ui/theme.ts` (`gradientSets.light`).
- La barra de estado acompaña al tema: clara sobre el tema oscuro, oscura sobre el claro.

### Degradés

| Token | Paradas | Uso |
|---|---|---|
| `gradientPrimary` | `#FFB23E → #FF4D1A` (izq → der) | CTA principal, botón "+" del tab bar (vertical), bloque del #1 en el podio |
| `gradientRing` | `#A9360C → #FF4D1A → #FD822B → #FFB23E → #FCCA79` | Anillo de racha, a lo largo del arco: cada color va en el 0, 30, 50, 66 y 80 % del recorrido, así el anillo se pone más claro cuanto más cerca está el nivel siguiente |
| `gradientHeat` | 5 niveles: `#231F1C`, `#A9360C`, `#FF4D1A`, `#FFB23E`, `#FCCA79` | Mapa de calor semanal y calendario anual (menos → más) |
| `gradientShare` | `#FF5A1F → #C2310E` (arriba → abajo, aprox.) | Tarjeta 9:16 para historias |
| Brillo del anillo | radial `ringGlow` → transparente | Detrás del número de la racha; se apaga a 1,3 veces el diámetro del anillo |
| `avatars` | 6 verticales: arena `#E8CDB9 → #BC8F70`, azul `#C9DAE3 → #73879A`, verde `#D3E4C9 → #768F63`, durazno `#F7CCB5 → #B8694D`, crudo `#E9E3D5 → #8F8876`, oro `#EDE0A8 → #937D4B` | Fondo del avatar sin foto, igual en los dos temas. El nombre decide cuál: cada persona tiene siempre el mismo |

---

## 3. Tipografía

| Rol | Fuente | Peso | Tamaño / interlineado (pt) | Ejemplos |
|---|---|---|---|---|
| `hero` | Unbounded | 900 | 84 / 88, tracking −2 | "47" (racha) |
| `timer` | Unbounded | 800 | 60 / 64, tracking −1 | "48:12" |
| `stat` | Unbounded | 800 | 28 / 32 | "8.420", "32.400", "140 kg", "187 días" |
| `title` | Unbounded | 800 | 30 / 34 | "Ligas", "Perfil", "Encuentra tu coach" |
| `logo` | Unbounded | 900 | 24 / 28, tracking +1 | "FORGE" en la cabecera de Forja |
| `name` | Unbounded | 700 | 22 / 26 | "Daniel C.", "Martina Ríos" |
| `cardTitle` | Geist | 600 | 17 / 22 | "Esta semana", "Press banca con barra" |
| `rowTitle` | Geist | 600 | 14 / 20 | "4 amigos entrenando ahora" |
| `body` | Geist | 400 | 15 / 21 | Texto general |
| `bodySm` | Geist | 400 | 13 / 18 | Subtítulos de filas ("SmartFit Belgrano") |
| `label` | Geist | 600 | 11 / 14, MAYÚSCULAS, tracking +1,2 | "RACHA", "VIERNES 27 NOV", "SERIE · ANTERIOR · KG · REPS" |
| `button` | Geist | 600 | 17 | "Empezar entreno" |
| `tab` | Geist | 500 | 11 / 14 | "Forja", "Ligas": nombres del tab bar |
| `number` | Geist | 600, `tabular-nums` | 15–17 | Celdas de kg y reps |

En Expo: `@expo-google-fonts/unbounded` y `@expo-google-fonts/geist` (si el paquete de Geist no está disponible, bajar los `.ttf` de Google Fonts y cargarlos con `expo-font`).

---

## 4. Espaciado, radios y tamaños

- **Grilla de 4 pt.** Escala: 4, 8, 12, 16, 20, 24, 32.
- **Margen lateral de pantalla:** 16. **Padding de card:** 16. **Separación entre cards:** 12.
- **Radios:** celdas de día 12 · celdas chicas, tags y esqueletos 8 · inputs de la tabla 10 · cards 20 · bottom sheet 28 · pills, chips, CTA y tab bar: totalmente redondos.
- **Tamaños aproximados:** CTA principal 60 de alto · botón-ícono circular 44 · botón "+" del tab bar 56 · tab bar flotante 66 de alto con 12 de margen inferior · avatar de header 46 · celda de día 38 × 38 · anillo de racha 232 de diámetro con trazo 12.
- **Elevación:** no hay sombras duras; la profundidad sale del contraste `bg` → `surface` → `surfaceRaised` y del brillo naranja en elementos calientes.

---

## 5. Iconografía

Íconos de línea de ~1,75 de trazo, estilo **Lucide** (`lucide-react-native`): Bell, Flame, Trophy, Flag, UserCheck, Plus, MapPin, Zap, Snowflake, Search, Settings, Share, Heart, Download, X, ChevronDown, ChevronRight, MoreHorizontal, Timer, TrendingUp, ShieldCheck, Link, Swords, Crown, Camera, MessageCircle, Dumbbell. Activo = `fire`, inactivo = `textSecondary`.

---

## 6. Componentes (inventario del Figma)

| Componente | Dónde aparece | Notas |
|---|---|---|
| `ScreenHeader` | 01, 03, 06, 08 | Eyebrow opcional (fecha) + título Unbounded + botones-ícono a la derecha |
| `IconButton` | todas | Círculo `surfaceRaised` 44 pt |
| `Avatar` | todas | Iniciales en Geist sobre uno de los 6 fondos de `avatars`, o foto; variante con aro naranja (racha activa); variante apilada (amigos) |
| `RingGauge` | 01 | Arco de ~270° de puntas rectas con `gradientRing` y el resto en `track`, perilla `knob` con borde del color del fondo en el progreso, brillo en el centro, etiquetas de nivel actual y siguiente en los extremos ("ACERO" / "TITANIO"), centro: eyebrow + número `hero` + caption |
| `InfoPill` | 01, 02 | `Pill` con `tone="info"`: ícono `fire` + texto principal en pill `surface` con borde ("1.240° · Acero fundido · Titanio en 3 días") |
| `WeekStrip` | 01 | Card con título, pills ("4/5 meta", "×2 escudos") y 7 celdas: intensidad 1-3 (`ember`, `fire`, `amber`), congelado (hielo), hoy pendiente (borde punteado `fire` + "+"), vacío. La letra de hoy va en `fire` |
| `PrimaryButton` | 01, 07 | Pastilla `gradientPrimary`, ícono + texto oscuro |
| `LightButton` | 02 | Pastilla `cream` con texto `onCream` |
| `TabBar` | todas | Pastilla flotante `surfaceRaised`, 4 tabs con ícono y nombre + botón central "+" con degradé, adentro de la barra. Tab activa: ícono `fire` y nombre en `text` |
| `LivePill` | 02 | Punto verde + "En vivo · {gym}" + escudo de verificado |
| `StatTiles` | 02, 08 | 3 tiles con número `stat` + etiqueta; el destacado en `fire` |
| `ExerciseCard` | 02 | Ícono en tile, nombre, "Pecho · Ejercicio 2 de 5", menú; contiene `GhostBanner` y `SetsTable` |
| `GhostBanner` | 02 | Fondo ámbar tostado, ícono TrendingUp: "Fantasma: tu mejor marca es 82,5 kg × 6. Hoy puedes superarla." |
| `SetsTable` | 02 | Columnas SERIE · ANTERIOR · KG · REPS · ✓. Fila actual resaltada con inputs de borde naranja; serie PR con tag "PR"; check naranja relleno cuando está hecha. Con menos de 410 pt de ancho, KG y REPS de los steppers van arriba del número |
| `RestBar` | 02 | Ícono timer + "Descanso 1:24" + barra de progreso + chip "+15s" |
| `SeasonBanner` | 03 | Tile con trofeo + eyebrow ámbar + texto + contador "12d restan" |
| `SegmentedControl` | 03 | Pista `surface`; segmento activo en `cream` |
| `Podium` | 03 | 3 avatares (corona en el #1), nombre, valor y bloques: oro (degradé), plata, bronce |
| `RankingRow` | 03, 04 | Puesto, avatar, nombre + gym, valor `stat` + flecha de tendencia; variante "tuya" con borde naranja, "#128" y delta "▲14" |
| `DuelCard` | 04 | Eyebrow "⚔ DUELO · VOLUMEN SEMANAL" + tiempo restante, VS con dos avatares, puntajes, barra dividida, línea de apuesta |
| `SegmentedProgress` | 04 | Barra de N segmentos (reto grupal 14/20) |
| `ProfileHeader` | 08 | Avatar grande con aro, nombre, @usuario · gym, badge de nivel, fila de 3 contadores |
| `YearHeatmap` | 08 | Grilla día a día con `gradientHeat`, rango "jun → nov", leyenda "Menos … Más" |
| `RecordsWall` | 08 | Encabezado + pill "Total 420 kg · Top 8 %" + 3 tiles (sentadilla, banca, peso muerto) |
| `MuscleBalance` | 08 | Alerta ámbar + barras por grupo muscular con % |
| `ShareCard` | 09 | Tarjeta 9:16 con logo, número de sesión, kilos, recibo de ejercicios con tags PR, racha y @usuario; chips de plantilla y botones de destino |
| `MapPins`, `ClubCard` | 05 | Fase 2 |
| `CoachCard`, `CoachHero`, `PlanCard`, `ReviewCard`, `BookingBar` | 06, 07 | Fase 3 |

---

## 7. Pantallas del Figma (de arriba hacia abajo)

**01 · Forja (Home).** Fecha + "FORGE" · campana + avatar → `RingGauge` (RACHA 47, días seguidos, ACERO/TITANIO) → `InfoPill` de temperatura → `WeekStrip` → CTA "Empezar entreno" → línea de check-in ("Estás en Iron Club Palermo · check-in automático") → card "4 amigos entrenando ahora" → tab bar.

**02 · Entreno en vivo.** Botón colapsar + `LivePill` + menú → cronómetro "48:12" + "Push · Pecho, hombro y tríceps" → `StatTiles` (kg volumen, series, récords) → `ExerciseCard` con `GhostBanner` y `SetsTable` → `RestBar` → botón crema "Terminar y publicar".

**03 · Ligas.** "Ligas" + "Buenos Aires · 41.902 atletas" + buscar → `SeasonBanner` → `SegmentedControl` (Amigos · Ciudad · País · Mundo) → ubicación + "Semana 47" → `Podium` → `RankingRow` × N → tu fila fija abajo → tab bar.

**04 · Espacio privado + Duelos** *(Fase 2)*. Header del grupo (ícono, nombre, "Espacio privado · 8 miembros") → link de invitación + "Invitar" → `DuelCard` → reto grupal 14/20 → "Rachas del grupo" con botón "Empujar".

**05 · Clubes deportivos** *(Fase 2)*. Buscador + mapa oscuro con pines → sheet "Cerca tuyo · 23 clubes" con chips por deporte → cards de club con asistentes y "Unirme".

**06 · Encuentra tu coach** *(Fase 3)*. Título + buscador + chips de objetivo → banner verde de reseñas reales → card destacada con foto, badge "Top 1 %", disponibilidad y precio → lista.

**07 · Perfil del coach** *(Fase 3)*. Foto a sangre + nombre verificado → métricas de confianza → planes (sesión 1:1 / plan mensual "Más elegido") → reseña con pago verificado → chat + "Reservar $89.000".

**08 · Perfil.** "Perfil" + ajustes → `ProfileHeader` → `YearHeatmap` ("312 entrenos en 2026") → `RecordsWall` → `MuscleBalance` → tab bar.

**09 · Compartir sesión (story).** Cerrar + "Comparte tu sesión" + descargar → `ShareCard` → chips Calor · Recibo · Minimal · Foto + datos → destinos Historias · WhatsApp · Copiar link · Guardar.

---

## 8. Pantallas nuevas (no existen en el Figma)

Se diseñan con estos mismos componentes. Si hay diseñador, que las haga en Figma durante la semana 1; si no, se construyen directo en código siguiendo este documento.

| Pantalla | Contenido | Reutiliza |
|---|---|---|
| Bienvenida / Login / Registro | Logo FORGE sobre el brillo del anillo, CTA degradé "Crear cuenta", link "Ya tengo cuenta" | `PrimaryButton`, inputs oscuros |
| Onboarding (4 pasos) | Usuario y foto → gym (buscar o crear) → meta semanal (3–6 días) → peso corporal opcional | `SegmentedControl`, `RankingRow` como resultado de búsqueda |
| Social (feed) | Cards de post: entreno (stats + PRs), rutina, récord, resultado de duelo; likes y comentarios | `StatTiles`, `DuelCard`, `Avatar` |
| Buscar personas / perfil ajeno | Pantalla 08 con botón "Seguir" en el header | `ProfileHeader` |
| Rutinas | Lista, detalle (ejercicios × series × reps), editor, "Empezar rutina", "Guardar en mis rutinas" | `ExerciseCard` en modo lectura |
| Arena (hub) | Banner con tu ELO y récord de cámara, segmentos Retos · En curso · Historial, lista de `DuelCard`, CTA "Retar a alguien" | `SeasonBanner`, `SegmentedControl`, `DuelCard` |
| Crear reto | Oponente → ejercicio (flexiones, sentadillas, dominadas) → modalidad (máximo en 60 s) → apuesta opcional | Chips, `PrimaryButton` |
| Preparar cámara | Silueta guía + checklist que se pone verde: cuerpo completo, buena luz, una sola persona; cuenta 3-2-1 automática | `LivePill` en verde |
| Intento con cámara | Cámara a pantalla completa, esqueleto naranja, contador `hero`, cronómetro en anillo, avisos ("Bajá más", "Extendé completo") | `RingGauge`, toasts |
| Resultado del duelo | VS con puntajes, corona al ganador, % de técnica, "Revancha", compartir | `DuelCard`, `ShareCard` |
| Ajustes | Perfil, gym, meta, privacidad, cerrar sesión | `RankingRow` como fila de lista |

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
