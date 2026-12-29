import { withDefaultSettings } from '../contracts/push';
import { notificationPath, notificationText } from './notifications';

const id = '0b6c6f3e-6a3b-4b8e-9d1a-2f4c5e6a7b8c';

describe('notificationText', () => {
  it.each([
    [1, 'Ana le dio chispas a tu publicación.'],
    [2, 'Ana y 1 persona más le dieron chispas a tu publicación.'],
    [5, 'Ana y 4 personas más le dieron chispas a tu publicación.'],
  ])('agrupa las chispas de %i', (count, body) => {
    expect(notificationText({ type: 'likes', actorName: 'Ana', count }).body).toBe(body);
  });

  it('conjuga los comentarios', () => {
    const text = (count: number) =>
      notificationText({ type: 'comments', actorName: 'Ana', count }).body;
    expect(text(1)).toBe('Ana comentó tu publicación.');
    expect(text(3)).toBe('Ana y 2 personas más comentaron tu publicación.');
  });
});

describe('notificationPath', () => {
  it.each([
    ['likes', `/publicacion/${id}`],
    ['comments', `/publicacion/${id}`],
    ['new_follower', `/perfil/${id}`],
    ['streak_at_risk', '/'],
    ['duel_result', '/arena'],
  ] as const)('%s abre %s', (type, path) => {
    expect(notificationPath({ type, postId: id, actorId: id })).toBe(path);
  });
});

it('lo que falta en los ajustes cuenta como prendido', () => {
  expect(withDefaultSettings({ likes: false })).toMatchObject({ likes: false, comments: true });
});
