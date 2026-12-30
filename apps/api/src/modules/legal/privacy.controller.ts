import { Controller, Get, Header, Module } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from '../auth/public.decorator';

/** Política de privacidad de la beta (T-27). La enlazan el registro y Ajustes de la app. */
@ApiExcludeController()
@Public()
@Controller('privacidad')
export class PrivacyController {
  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  page(): string {
    return privacyPage;
  }
}

@Module({ controllers: [PrivacyController] })
export class LegalModule {}

/** Si cambia qué datos se guardan, cambia acá en el mismo commit. */
const sections: readonly { title: string; items: readonly string[] }[] = [
  {
    title: 'Qué guardamos',
    items: [
      'Tu cuenta: email, nombre, usuario y contraseña. La contraseña se guarda cifrada: nadie la puede leer.',
      'Lo que haces en la app: entrenos, récords, rutinas, publicaciones, comentarios, chispas y a quién sigues.',
      'Las fotos que eliges subir. Antes de salir de tu teléfono pierden la ubicación y los demás datos de la cámara.',
      'Tu gym y, en cada entreno, a cuántos metros estabas de él.',
      'Un identificador de tu teléfono para mandarte avisos, si los activas.',
    ],
  },
  {
    title: 'Tu ubicación',
    items: [
      'En un entreno se usa una vez, al empezar, para verificar que estás en el gym. No guardamos dónde estabas.',
      'Cuando sales a correr se usa hasta que terminas, también con la pantalla apagada. Tu recorrido exacto se queda en tu teléfono.',
      'De cada carrera guardamos la distancia, el tiempo, la fecha y el área que encerraste con tus vueltas.',
      'Esa área tiene una forma parecida a tu vuelta. Si sales de tu casa, tu cuadra puede quedar adentro o en el borde, pero no guardamos ni mostramos dónde empezaste.',
      'Las demás personas ven en el mapa qué territorio es tuyo, sin la hora en que pasaste.',
      'Puedes borrar todas tus carreras y tu territorio desde Territorio, en Mis carreras.',
    ],
  },
  {
    title: 'Lo que comes',
    items: [
      'Tus comidas, recetas, agua, ayunos, tu meta y tu historial de peso se quedan en tu teléfono, igual que tu fecha de nacimiento y tu altura. No los recibimos.',
      'Tu último peso sí se guarda en tu cuenta, porque los rankings por peso lo usan. Lo puedes cambiar en Ajustes.',
    ],
  },
  {
    title: 'Quién ve tus cosas',
    items: [
      'Tu perfil, tus entrenos publicados y tus puestos en las ligas los pueden ver las demás personas que usan FORGE.',
      'Tu email no lo ve nadie más.',
      'No vendemos tus datos ni mostramos publicidad.',
    ],
  },
  {
    title: 'Con qué servicios funciona',
    items: [
      'Supabase guarda la base de datos y las fotos. Railway hace funcionar el servidor. Expo y Google entregan los avisos.',
      'OpenFreeMap entrega las calles del mapa: recibe qué parte del mapa miras, sin saber quién eres.',
      'Open Food Facts busca los productos de Comida: recibe lo que escribes en el buscador, sin saber quién eres.',
    ],
  },
  {
    title: 'Tus derechos',
    items: [
      'Puedes cambiar tus datos desde Ajustes y borrar tus publicaciones, comentarios y carreras.',
      'Para borrar tu cuenta con todo lo que tiene, o pedir una copia, escríbele a quien te invitó a la beta.',
      'FORGE es para mayores de 13 años.',
    ],
  },
];

/** Colores del tema oscuro de la app (docs/16 §2). Sin fuentes ni archivos de afuera. */
const privacyPage = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0E0D0B">
<title>Privacidad en FORGE</title>
<style>
body { margin: 0; background: #0E0D0B; color: #F4F1EC; font: 17px/1.5 system-ui, sans-serif; }
main { max-width: 640px; margin: 0 auto; padding: 32px 24px 64px; }
b { font-size: 24px; font-weight: 900; letter-spacing: 1px; }
h1 { margin: 32px 0 8px; font-size: 32px; line-height: 1.15; }
h2 { margin: 32px 0 8px; font-size: 20px; color: #FFB23E; }
ul { margin: 0; padding-left: 20px; }
li { margin: 8px 0; }
p { margin: 0; color: #9C958D; }
</style>
</head>
<body>
<main>
<b>FORGE</b>
<h1>Tu privacidad</h1>
<p>Versión de la beta · 29 de diciembre de 2026</p>
${sections
  .map(
    ({ title, items }) =>
      `<h2>${title}</h2>\n<ul>\n${items.map((item) => `<li>${item}</li>`).join('\n')}\n</ul>`,
  )
  .join('\n')}
</main>
</body>
</html>
`;
