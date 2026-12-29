import type { NotificationType, PushData } from '../contracts/push';

/** Textos y destino de los avisos (T-25). Los usan el push de la API y la campana de la app. */

export type NotificationContent = {
  type: NotificationType;
  /** Nombre de quien lo causó; en un grupo, el último. */
  actorName: string | null;
  count: number;
};

/** "Ana", "Ana y 1 persona más" o "Ana y 4 personas más". */
function who({ actorName, count }: NotificationContent): string {
  const name = actorName ?? 'Alguien';
  if (count <= 1) return name;
  const others = count - 1;
  return `${name} y ${others} ${others === 1 ? 'persona más' : 'personas más'}`;
}

export function notificationText(content: NotificationContent): { title: string; body: string } {
  const several = content.count > 1;
  switch (content.type) {
    case 'new_follower':
      return { title: 'Nuevo seguidor', body: `${who(content)} empezó a seguirte.` };
    case 'likes':
      return {
        title: 'Chispas',
        body: `${who(content)} ${several ? 'le dieron' : 'le dio'} chispas a tu publicación.`,
      };
    case 'comments':
      return {
        title: 'Comentarios',
        body: `${who(content)} ${several ? 'comentaron' : 'comentó'} tu publicación.`,
      };
    case 'streak_at_risk':
      return {
        title: 'Tu racha está en riesgo',
        body: 'Entrena hoy para no perderla ni gastar un escudo.',
      };
    case 'duel_challenge':
      return { title: 'Te retaron', body: `${who(content)} te retó a un duelo.` };
    case 'duel_result':
      return { title: 'Duelo terminado', body: `Mira cómo te fue contra ${who(content)}.` };
    case 'duel_expiring':
      return { title: 'Tu duelo está por vencer', body: 'Todavía te falta hacer tu intento.' };
  }
}

/** Las rutas de la app a las que lleva un aviso. */
export type NotificationPath = `/publicacion/${string}` | `/perfil/${string}` | '/arena' | '/';

/** La pantalla que abre un aviso. */
export function notificationPath({ type, postId, actorId }: PushData): NotificationPath {
  if ((type === 'likes' || type === 'comments') && postId) return `/publicacion/${postId}`;
  if (type === 'new_follower' && actorId) return `/perfil/${actorId}`;
  if (type === 'duel_challenge' || type === 'duel_result' || type === 'duel_expiring') {
    return '/arena';
  }
  return '/';
}
