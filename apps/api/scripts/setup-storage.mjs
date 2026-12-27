import { StorageClient } from '@supabase/storage-js';

/**
 * Crea el bucket de las fotos (T-18) en el proyecto de Supabase de `.env`, o le corrige los límites
 * si ya existe. Se puede correr las veces que haga falta: `pnpm --filter api storage:setup`.
 */
const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
if (!url || !key) throw new Error('Faltan SUPABASE_URL y SUPABASE_SECRET_KEY en apps/api/.env.');

const bucket = 'fotos';
// Los mismos límites que `presignUploadRequestSchema`: acá se cumplen aunque el teléfono mienta.
const options = {
  public: true,
  fileSizeLimit: 5 * 1024 * 1024,
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
};

const storage = new StorageClient(`${url.replace(/\/+$/, '')}/storage/v1`, {
  apikey: key,
  Authorization: `Bearer ${key}`,
});
const { data: buckets, error: listError } = await storage.listBuckets();
if (listError) throw listError;
const exists = buckets.some(({ id }) => id === bucket);
const { error } = exists
  ? await storage.updateBucket(bucket, options)
  : await storage.createBucket(bucket, options);
if (error) throw error;
console.log(`Bucket "${bucket}" ${exists ? 'actualizado' : 'creado'} en ${new URL(url).host}.`);
