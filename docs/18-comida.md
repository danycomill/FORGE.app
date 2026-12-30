# 18 · Comida (T-32)

Contar calorías y macros dentro de Forge. Las funciones siguen a [OpenNutriTracker](https://github.com/simonoppowa/OpenNutriTracker); el código y el diseño son nuestros. Ese proyecto es GPLv3: **no se copia código suyo**, porque obligaría a publicar Forge con esa licencia.

## Qué hace

| Pantalla | Para qué |
|---|---|
| `/comida` | El día: cuánto te queda, macros, comidas, agua y movimiento |
| `/comida/agregar` | Buscar y anotar, por nombre o escribiendo el código de barras |
| `/comida/alimento` | Cuánto comiste y qué te da |
| `/comida/crear`, `/comida/receta` | Alimentos y recetas propios |
| `/comida/meta` | La meta, a partir de edad, altura, peso, actividad y objetivo |
| `/comida/progreso`, `/comida/peso` | Promedios, vitaminas y minerales, e historial de peso |
| `/comida/ayuno`, `/comida/actividad`, `/comida/ajustes` | Reloj de ayuno, lo que hiciste fuera de Forge, y unidades y respaldo |

Los entrenos y las carreras de Forge suman lo que gastaste sin anotar nada.

**Afuera por ahora:** escanear con la cámara, reconocer un plato por foto y Apple Health o Health Connect.

## Dónde está cada cosa

- Cuentas (meta, macros, gasto, ayuno): `packages/shared/src/domain/nutrition.ts`, con tests.
- Lo anotado: `apps/mobile/src/lib/food.ts`. **Vive solo en el teléfono**, separado por cuenta; el respaldo es copiar y pegar. A la API solo va el último peso.
- Dibujos: `apps/mobile/src/features/food/food-art.ts`. Cada alimento básico tiene el suyo, elegido por su nombre. Lo que no tiene lleva los cubiertos, nunca otro alimento.

## Reglas de cuidado

- Sin déficit ni ayuno antes de los 18.
- Sin objetivos de peso por debajo de un IMC de 18,5, y con un mínimo de calorías.
- El ayuno avisa a quién no le conviene antes de empezar.

## Datos

- **USDA FoodData Central:** 91 alimentos básicos que funcionan sin señal. Dominio público.
- **Open Food Facts:** productos envasados. Licencia ODbL: hay que nombrarlos, y la app lo hace. Permiten unas 10 búsquedas por minuto.
