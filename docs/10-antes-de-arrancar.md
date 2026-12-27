# 10 · Antes de arrancar

> Lo que tienen que decidir y dejar listo antes de escribir código. Es la task T-00 ([12-tasks-semana-1.md](12-tasks-semana-1.md)). Lo que decidan, anótenlo acá.

## 1. Quién hace qué

- **Dev A = App** (React Native: diseño, pantallas, navegación): `____`
- **Dev B = Backend + Cámara** (API, base de datos, detección de pose, duelos): `____`
- **Dedicación:** el plan supone a los dos a tiempo completo (~6 h efectivas por día con Claude Code) y dura 4 semanas. Si es part-time, el mismo plan en el mismo orden lleva unas 8 semanas.

## 2. Las 6 decisiones

Cada una trae una recomendación. Si están de acuerdo, anoten "sí" en **Decidido**.

### 2.1 Tabs del MVP
- **Recomendación:** Forja · Ligas · (+) · Arena · Social. Clubes vuelve al tab bar en la Fase 2 y Coaches en la Fase 3. Perfil se abre desde el avatar de Forja, como en el Figma.
- **Decidido:** sí (08/12/2026). El "+" abre Empezar entreno · Empezar rutina · Retar a alguien.

### 2.2 Regla de racha
- **Recomendación:** la de [05-reglas.md](05-reglas.md) §1. Cada uno elige una meta de 3 a 6 días por semana (4 por defecto). Un día sin entrenar no corta la racha mientras la meta de la semana se pueda cumplir. Si ya no se puede, se gasta un escudo y la semana queda congelada. Se arranca con 1 escudo, se gana 1 cada 10 días entrenados y se pueden tener hasta 3.
- **Decidido:** ____

### 2.3 Duelos en el MVP
- **Recomendación:** asíncronos. Cada uno hace su intento de 60 segundos cuando puede, dentro de las 48 horas. La competencia es la misma, pero no tienen que estar conectados al mismo tiempo ni depender de la señal del gym. El duelo en vivo queda como extra (T-28).
- **Decidido:** ____

### 2.4 Nombre
- **Recomendación:** FORGE, porque ya está en todas las pantallas (el archivo de Figma se llama PULSE). Conviene decidirlo ahora: el nombre va en el identificador de la app (`com.algo.forge`), que no se puede cambiar una vez publicada.
- **Decidido:** sí, FORGE con el identificador `com.forgeapp.forge` en Android e iOS (08/12/2026). Los builds de desarrollo y preview usan `com.forgeapp.forge.dev` y `com.forgeapp.forge.preview` para poder convivir en el mismo teléfono.

### 2.5 Idioma y tono
- **Recomendación:** español de Argentina (es-AR), kilos y voseo ("Entrená hoy", "Tenés 3 días"). Si desde el principio apuntan a toda Latinoamérica, mejor tuteo. El Figma mezcla los dos, así que hay que elegir uno.
- **Decidido:** español neutro con tuteo ("Entrena hoy", "Tienes 3 días") y kilos (08/12/2026). Los textos de ejemplo de `docs/` que están con voseo se pasan a tuteo al construir cada pantalla.

### 2.6 Perfiles
- **Recomendación:** públicos por defecto. Con perfiles privados, los rankings por gym y el feed arrancan vacíos. Las cuentas privadas llegan en la Fase 2, junto con reportar y bloquear usuarios, que el App Store exige antes del lanzamiento público.
- **Decidido:** ____

## 3. Cuentas, costos y teléfonos

Créenlas el primer día. La de Apple puede tardar 24–48 h en aprobarse: regístrense como persona y no como empresa, así no les piden el número D-U-N-S.

| Servicio | Para qué | Costo |
|---|---|---|
| GitHub | Repo, PRs, CI | Gratis |
| Expo / EAS | Builds y actualizaciones | Gratis con cupo mensual de builds (plan pago si se quedan cortos) |
| Apple Developer Program | Instalar en iPhone y TestFlight | USD 99/año |
| Google Play Console | Testing interno y publicación | USD 25, pago único |
| Railway | API | Prueba de 30 días o USD 5. Después, el plan gratis apaga la API cuando nadie la usa: pasar a un plan pago antes de lanzar |
| Supabase | Postgres, fotos, jobs y tiempo real | Plan gratis para empezar; pausa los proyectos inactivos |
| Sentry | Errores | Gratis |
| Figma | Diseño y Dev Mode | El plan que ya tengan |

**Equipos:** al menos un Android por persona para probar la cámara (gama media o mejor) y un iPhone para la prueba de iOS. No hace falta Mac.

## 4. La carpeta del proyecto

Muevan el proyecto a una ruta corta y sin espacios, por ejemplo `C:\dev\forge`, en las dos computadoras. La ruta actual (`…\WEB DEVELOPMENT\GYMAPP`) tiene un espacio, y los builds nativos de Android en Windows fallan con espacios o con rutas largas. Activen también las rutas largas de Windows y corran `git config --global core.longpaths true`.

---

**Siguiente →** [11 · Cómo trabajar con Claude Code](11-como-trabajar-con-claude.md)
