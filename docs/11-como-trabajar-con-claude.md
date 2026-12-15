# 11 · Cómo trabajar con Claude Code

> Cómo encarar cada task con Claude Code, del prompt al push.

1. **Una task, una sesión.** Se trabaja sobre `main` y se hace push directo, sin ramas ni PRs. Abran una sesión nueva de Claude Code por task.
2. **Prompt de arranque** (copiar y pegar; en el tablero, el botón "Copiar prompt" de cada task lo arma solo):
   > Implementá la task **T-11**, que está en `docs/13-tasks-semana-2.md`. Antes, leé `CLAUDE.md`, los archivos de `docs/` que la task menciona y el frame del Figma indicado. Proponé un plan corto, implementalo, cumplí los criterios de aceptación y corré lint, typecheck y tests. Al terminar, marcá los criterios cumplidos en ese mismo archivo.
3. **Diseño:** para tasks de pantalla, conecten el MCP de Figma a Claude Code para que lea el frame directamente, o exporten el frame como PNG a `docs/figma/` y menciónenlo en el prompt.
4. **Revisión:** antes del push pueden correr `/code-review`. Commits con el ID de la task y concretos (`feat(T-11): ...`).
5. **Terminado** = criterios cumplidos + lint, typecheck y tests en verde + probado en un Android real + push a `main`.
6. **Si algo cambia** (una regla, un contrato, el alcance), se actualiza primero el doc y después el código, para que la próxima sesión no trabaje con información vieja.

---

**Siguiente →** [12 · Tasks · Semana 1](12-tasks-semana-1.md)
