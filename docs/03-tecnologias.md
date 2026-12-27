# 03 · Tecnologías

> Con qué se hace cada parte de FORGE y por qué el backend va con Node.js y NestJS.

## 1. Recomendación

| Capa | Elección | Por qué |
|---|---|---|
| App | **React Native con Expo SDK 58** (React Native 0.88, Nueva Arquitectura obligatoria) + TypeScript + Expo Router | Un solo código para iOS y Android; Expo resuelve builds, permisos y actualizaciones |
| Builds | **EAS Build** con *development builds* | La cámara con ML usa módulos nativos y no corre en Expo Go. EAS compila iOS en la nube: no hace falta Mac |
| Backend | **Node.js + TypeScript con NestJS** | Ver §2 |
| Base de datos | **PostgreSQL + Prisma** | Datos relacionales (seguidores, rankings con funciones de ventana), migraciones y cliente tipado |
| Tiempo real | **Supabase Realtime** | Duelo en vivo (T-28). La API se reinicia en cada deploy y puede tener varias instancias, así que las salas no pueden vivir en su memoria |
| Archivos | **Supabase Storage** + URLs firmadas | Mismo proveedor que la base |
| Push | **Expo Notifications** | Un servicio para iOS y Android, gratis |
| Hosting | **Railway** (API) + **Supabase** (Postgres) | Decidido el 27/12/2026 (antes, Vercel). Deploy desde GitHub; consecuencias en [04-arquitectura.md](04-arquitectura.md) §5 |
| Errores | **Sentry** (app + API) | El plan gratis alcanza para la beta |
| Pose | Ver [06-camara-y-duelos.md](06-camara-y-duelos.md) | Corre en el teléfono: el servidor nunca ve video |

## 2. Backend: Node.js, Spring Boot o C#

**Recomendación: Node.js con NestJS.**

1. **Un solo lenguaje en todo el proyecto.** La app ya es TypeScript; los contratos y validaciones (zod) viven en `packages/shared` y los usan la app y la API. Si cambia un contrato, TypeScript marca el error en los dos lados.
2. **Velocidad.** Con 4 semanas y 2 personas, menos ceremonia es más features, y cualquiera de los dos puede tocar la API o la app.
3. **Tiempo real.** Los duelos en vivo usan Supabase Realtime, que tiene cliente oficial en TypeScript para la app y la API.
4. **Estructura de framework serio.** NestJS tiene módulos, inyección de dependencias, guards y pipes, igual que Spring. El proyecto crece ordenado.
5. **Claude Code escribe NestJS + Prisma con mucha soltura**, y eso acelera cada task.

Spring Boot y .NET son excelentes y en servidor rinden igual o mejor, pero para este MVP cuestan más tiempo y rompen el código compartido con la app. Los elegiría si alguno de los dos ya los domina mucho más que TypeScript. Además, lo pesado de esta app (la cámara) corre en el teléfono, así que el backend no es el cuello de botella.

## 3. Librerías principales

**App:** `expo-router`, `@tanstack/react-query`, `zustand`, `react-native-mmkv`, `react-hook-form`, `zod`, `react-native-svg`, `expo-linear-gradient`, `react-native-reanimated`, `react-native-gesture-handler`, `@shopify/react-native-skia`, `react-native-vision-camera` v5 + `react-native-nitro-modules` + `react-native-nitro-image` + `react-native-vision-camera-worklets` + `react-native-worklets` + `react-native-vision-camera-resizer` + `react-native-fast-tflite` (pose, ver [06-camara-y-duelos.md](06-camara-y-duelos.md)), `expo-location`, `expo-notifications`, `expo-secure-store`, `expo-image`, `expo-image-picker`, `expo-haptics`, `expo-audio`, `react-native-view-shot`, `expo-sharing`, `expo-media-library`, `lucide-react-native`, `@expo-google-fonts/unbounded`, `@expo-google-fonts/geist`, `@supabase/supabase-js` (solo Realtime, T-28), `@sentry/react-native`.

**API:** `@nestjs/*` (config, jwt, swagger, throttler), `prisma`, `argon2`, `nestjs-zod`, `nestjs-pino`, `@supabase/supabase-js` (Storage y Realtime), `expo-server-sdk`, `@sentry/nestjs`.

---

**Siguiente →** [04 · Arquitectura](04-arquitectura.md)
