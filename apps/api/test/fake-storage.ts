import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

/** Lo que la API y la app usan de Supabase Storage, en memoria y con los límites del bucket. */
export async function startFakeStorage(key: string) {
  const files = new Map<string, { type: string; data: Buffer }>();
  const signed = new Map<string, string>();
  const base = '/storage/v1/object';

  const server = createServer((req, res) => {
    void (async () => {
      const { pathname, searchParams } = new URL(req.url ?? '/', 'http://storage');
      const send = (status: number, body: unknown) => {
        res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
      };
      const isApi = req.headers.apikey === key && req.headers.authorization === `Bearer ${key}`;
      const signPath = `${base}/upload/sign/fotos/`;
      const publicPath = `${base}/public/fotos/`;

      if (pathname.startsWith(signPath) && req.method === 'POST') {
        if (!isApi) return send(403, { message: 'Unauthorized' });
        const path = pathname.slice(signPath.length);
        const token = randomUUID();
        signed.set(token, path);
        return send(200, { url: `/object/upload/sign/fotos/${path}?token=${token}` });
      }
      if (pathname.startsWith(signPath) && req.method === 'PUT') {
        const path = pathname.slice(signPath.length);
        const type = req.headers['content-type'] ?? '';
        const data = await readBody(req);
        if (signed.get(searchParams.get('token') ?? '') !== path) {
          return send(403, { message: 'Invalid signature' });
        }
        if (!/^image\/(jpeg|png|webp)$/.test(type)) return send(415, { message: 'Invalid type' });
        if (data.length > 5 * 1024 * 1024) return send(413, { message: 'Too large' });
        files.set(path, { type, data });
        return send(200, { Key: `fotos/${path}` });
      }
      if (pathname.startsWith(publicPath) && req.method === 'GET') {
        const file = files.get(pathname.slice(publicPath.length));
        if (!file) return send(404, { message: 'Not found' });
        return res.writeHead(200, { 'content-type': file.type }).end(file.data);
      }
      if (pathname === `${base}/fotos` && req.method === 'DELETE') {
        if (!isApi) return send(403, { message: 'Unauthorized' });
        const { prefixes } = JSON.parse((await readBody(req)).toString()) as { prefixes: string[] };
        prefixes.forEach((path) => files.delete(path));
        return send(200, []);
      }
      return send(404, { message: 'Not found' });
    })();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    stop: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
}
