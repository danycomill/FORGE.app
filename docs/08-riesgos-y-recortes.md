# 08 · Riesgos y recortes

> Lo que puede salir mal, cómo se previene y qué se recorta primero si se atrasan.

## 1. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| La detección de pose falla o va lenta en teléfonos baratos | Alto | Spike en la semana 1 con go/no-go, alternativa definida ([06-camara-y-duelos.md](06-camara-y-duelos.md) §1.2), 3 ejercicios con cámara fija de costado o de frente, umbrales ajustables sin publicar |
| iOS sin Mac | Medio | EAS compila en la nube; la cuenta de Apple Developer se pide el día 1 (registrarse como persona, no como empresa, para evitar el D-U-N-S) |
| Builds nativos de Android en Windows | Medio | Trabajar en una ruta corta y sin espacios (p. ej. `C:\dev\forge`): la carpeta actual está dentro de `WEB DEVELOPMENT`, con espacio, y Gradle/CMake fallan con espacios o rutas largas. Activar rutas largas en Windows y `git config --global core.longpaths true` |
| Trampas en rankings | Medio | Solo sesiones verificadas, conteo por cámara, validación del intento en la API y marcado de sospechosos |
| Red social vacía al lanzar | Medio | Beta con la gente de su gym, link para invitar y story para compartir (P09) |
| Alcance que crece durante el mes | Alto | El alcance es [02-que-entra-al-mvp.md](02-que-entra-al-mvp.md); lo nuevo va a Fase 2. Cortes definidos en §2 |
| Los dos tocan los mismos archivos | Bajo | Carpetas por feature, contratos primero y PRs chicos |
| Revisión de App Store para redes sociales | Medio (en lanzamiento público) | Apple pide reportar y bloquear usuarios y filtrar contenido en apps con contenido de usuarios: obligatorio antes del lanzamiento público (Fase 2), no para TestFlight |

## 2. Qué recortar si van atrasados

Revisen el viernes de la semana 2. Si van más de 2 días atrasados, recorten en este orden:

1. Duelo en vivo (T-28): ya es stretch.
2. Dominadas: quedan flexiones y sentadillas.
3. Story para compartir (T-26).
4. Fotos en posts (T-18 queda solo para el avatar).
5. Temperatura y niveles de metal: Forja muestra solo la racha.
6. Comentarios: quedan solo los likes.
7. Movimiento semanal en rankings ("Subiste 14 puestos").
8. Alcances País y Mundo: quedan Amigos, Gym y Ciudad.

---

**Siguiente →** [09 · Después del MVP](09-despues-del-mvp.md)
