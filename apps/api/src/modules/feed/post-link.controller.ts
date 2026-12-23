import { Controller, Get, Header, Param } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { IdParamsDto } from '../../common/params';
import { Public } from '../auth/public.decorator';

/**
 * La página de un link compartido (T-26): WhatsApp no deja tocar un link `forge://`, y el botón de
 * acá sí abre la publicación en la app. La ve cualquiera, así que no dice de quién es ni qué hizo.
 */
@ApiExcludeController()
@Public()
@Controller('p')
export class PostLinkController {
  @Get(':id')
  @Header('Content-Type', 'text/html; charset=utf-8')
  page(@Param() params: IdParamsDto): string {
    return postLinkPage(`forge://publicacion/${params.id}`);
  }
}

const title = 'Un entreno en FORGE';
const description = 'Ábrelo en la app para ver los kilos, las series y los récords.';

/** Colores del tema oscuro de la app (docs/16 §2). Sin fuentes ni archivos de afuera. */
const postLinkPage = (appUrl: string): string => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0D0C0A">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<title>${title}</title>
<style>
body { margin: 0; background: #0D0C0A; color: #F4F1EC; font: 17px/1.45 system-ui, sans-serif; }
main {
  box-sizing: border-box; display: flex; flex-direction: column; justify-content: center;
  max-width: 420px; min-height: 100vh; min-height: 100dvh; margin: 0 auto; padding: 32px 24px;
}
b { font-size: 24px; font-weight: 900; letter-spacing: 1px; }
h1 { margin: 40px 0 8px; font-size: 32px; line-height: 1.15; }
p { margin: 0; color: #9C958D; }
a {
  margin: 32px 0; padding: 18px; border-radius: 999px; color: #0D0C0A; font-weight: 600;
  text-align: center; text-decoration: none; background: linear-gradient(90deg, #FFB23E, #FF4D1A);
}
</style>
</head>
<body>
<main>
<b>FORGE</b>
<h1>Te compartieron un entreno</h1>
<p>${description}</p>
<a href="${appUrl}">Abrir en FORGE</a>
<p>¿Todavía no tienes la app? Pídele una invitación a quien te pasó este link.</p>
</main>
</body>
</html>
`;
