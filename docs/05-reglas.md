# 05 · Reglas de la app

> Cómo se calculan la racha, la temperatura, los récords, el check-in y los rankings.

## 1. Racha y escudos
- Cada usuario elige su **meta semanal** (de 3 a 6 días; por defecto 4). La semana va de lunes a domingo, en su zona horaria.
- Un día **sin entrenar no corta la racha** mientras todavía se pueda cumplir la meta de esa semana.
- Si una semana ya no se puede cumplir, se usa **1 escudo** y la semana queda **congelada** (los días sin entrenar se pintan con hielo).
- Sin escudos, la racha vuelve a 0 ese día.
- **Racha (días)** = días corridos desde que empezó la racha actual.
- **Escudos:** se empieza con 1, se gana 1 cada 10 días entrenados, máximo 3.
- Hoy suma a la racha cuando entrenás; un día sin entrenar suma recién cuando termina. La semana en que la racha empieza no se exige si ya no quedaban días para cumplir la meta.
- Cambiar la meta vale desde esa misma semana. Si hay un entreno en curso que empezó ayer, ese día queda abierto hasta que termine (24 h como máximo).
- Cuenta como día entrenado: un entreno terminado de al menos 10 minutos, una carrera de al menos 10 minutos o un intento de cámara válido. El entreno cuenta para el día en que empezó, en la zona horaria del usuario.

## 2. Temperatura y niveles de metal
- **Temperatura (°)** = 10 × racha + volumen de los últimos 7 días ÷ 100 + 20 × sesiones verificadas de los últimos 7 días. *(Fórmula inicial; se ajusta con datos de la beta.)*
- **Niveles:** Hierro (< 500°) → Acero (500–1.499°) → Titanio (1.500–2.999°) → Obsidiana (≥ 3.000°).
- **Estado dentro del nivel:** frío (primer tercio), caliente (segundo) y fundido (último). Ejemplo: "Acero fundido".
- Obsidiana no tiene techo: sus tercios usan el ancho de Titanio (frío < 3.500°, caliente < 4.000°).
- **"Titanio en 3 días"** = grados que faltan ÷ promedio diario de los últimos 7 días, redondeado para arriba. El promedio son los grados que sumó esa semana ÷ 7: 10 por día de racha (hasta 7 días), más volumen y sesiones verificadas.
- **Intensidad de un día** en la semana: su volumen ÷ el mayor de los últimos 28 días, con un mínimo de un tercio si entrenó.
- **Intensidad en el calendario del perfil:** de 1 a 4 según su volumen ÷ el mayor de los últimos 365 días, por cuartos (hasta el 25 % es 1, hasta el 50 % es 2, hasta el 75 % es 3 y más es 4). Un día entrenado sin volumen (solo peso corporal) es 1; uno sin entrenar, 0. "312 entrenos en 2026" cuenta los entrenos terminados del año en su zona horaria, también los de menos de 10 minutos.

## 3. Récords (PR)
- Por ejercicio con peso: **peso máximo** levantado (cualquier cantidad de reps) y **1RM estimado** con Epley: `peso × (1 + reps / 30)`.
- Por ejercicio de peso corporal: **reps máximas** en una serie; con cámara, `camera_reps` (verificado).
- Una serie es PR si supera cualquiera de las marcas anteriores del ejercicio. El récord es **verificado** si la sesión tenía check-in o si vino de la cámara.
- Solo cuentan las series marcadas con ✓, en el orden del entreno. **Igualar** una marca no es PR. La **primera** marca de cada ejercicio sí es PR, porque no hay una anterior que superar. Los ejercicios por tiempo no tienen récords en el MVP.
- Al terminar un entreno, las series sin marcar se descartan: empezar una rutina y hacer solo una parte no deja ejercicios que no hiciste.
- **Volumen** de un entreno = suma de kg × reps de sus series marcadas. Las de peso corporal sin peso extra suman 0.
- El **total** existe cuando hay marca en los tres básicos. El percentil compara solo marcas verificadas de atletas con total en la misma ciudad.
- Una publicación y el resumen al terminar muestran **un récord por ejercicio**: el peso máximo, y el 1RM estimado solo si fue lo único que mejoró.
- El muro de récords muestra el peso máximo de sentadilla, banca y peso muerto, su total y el percentil del atleta en su ciudad ("Top 8 %").

## 4. Check-in por ubicación
- Al empezar un entreno, la app pide la ubicación (solo en primer plano).
- Si está a **≤ 150 m** de su gym o de cualquier gym cargado, la sesión queda **verificada** y asociada a ese gym.
- Si hay varios gyms dentro del radio, gana el tuyo; si no, el más cercano.
- Se guarda solo la distancia y el resultado, nunca coordenadas del usuario. A más de 1 km de cualquier gym no se guarda ni la distancia.
- Sin permiso, sin GPS o con una precisión peor que 100 m se entrena igual, sin verificar. La ubicación se toma al empezar: si no hay señal espera en memoria, y si la app se cierra antes de subir el inicio, el entreno queda sin verificar.
- Solo las sesiones verificadas suman a los rankings públicos.
- **Excepción, las carreras** ([17-corredores.md](17-corredores.md) §6): se guarda el área que encerró cada vuelta, nunca el recorrido, su orden ni dónde empezó. Cada persona puede borrar todo su historial.

## 5. Rankings (Ligas)
- **Alcances:** Amigos (a quienes seguís + vos) · **Gym** · Ciudad · País · Mundo.
- **Métricas:** racha actual · volumen de la semana · asistencia de la semana · banca · sentadilla · peso muerto · total · flexiones (cámara) · sentadillas (cámara) · ELO de duelos.
- **Fuente:** solo sesiones verificadas e intentos de cámara no marcados como sospechosos.
- **Período:** volumen y asistencia son siempre de esta semana; racha y ELO, siempre los de ahora. Los levantamientos y las flexiones y sentadillas con cámara se pueden ver de siempre (así arrancan) o de esta semana. La semana es la de cada atleta, en su zona horaria.
- **Volumen** suma los kg de las sesiones verificadas. **Asistencia** cuenta los días con una sesión verificada de al menos 10 minutos.
- **Levantamientos:** el peso máximo de una serie marcada en una sesión verificada. Si tu récord fue sin check-in, cuenta tu mejor marca con check-in. El **total** pide marca en los tres básicos dentro del mismo período.
- **Racha:** es la misma de Forja, y para aparecer hace falta al menos una sesión verificada dentro de esa racha.
- **ELO:** el más alto entre sus ejercicios, con al menos un duelo jugado.
- **Empates:** comparten puesto y el siguiente se saltea (1, 2, 2, 4).
- **Gym, ciudad y país** salen del perfil. Sin ese dato, el ranking de ese alcance viene vacío. La ciudad y el país se toman del gym elegido y cambian con él, salvo que la persona escriba otros en su perfil. Dos ciudades con el mismo nombre en distintos países no se mezclan.
- **Movimiento semanal:** snapshot cada domingo a las 23:59 de Buenos Aires; "Subiste 14 puestos" compara contra el último snapshot. Se guarda un solo ranking, el mundial, y el puesto anterior en cada alcance se calcula con esos valores entre quienes lo integran hoy. Los snapshots se borran a las 8 semanas.
- **Temporadas:** en el MVP hay una sola, fija: Temporada 1 · Verano, hasta el 20 de marzo de 2027 inclusive. El banner cuenta los días que faltan, no promete premios y desaparece cuando termina. El reinicio cada 8 semanas con premios es Fase 2.

---

**Siguiente →** [06 · Cámara y duelos](06-camara-y-duelos.md)
