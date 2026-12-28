import { MAX_UPLOAD_BYTES, presignUploadResponseSchema, type UploadKind } from '@forge/shared';
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import { api, ApiRequestError } from './api';

/**
 * Fotos (T-18): se eligen de la galería, se achican en el teléfono y van directo al storage. La API
 * solo da el permiso.
 */

/** Una foto elegida, ya lista para subir. */
export type Photo = { uri: string; width: number; height: number };

/** Lado más largo, en píxeles. Una foto de perfil nunca se ve grande. */
const MAX_SIDE: Record<UploadKind, number> = { avatar: 640, post_image: 1600, comment_image: 1280 };
const QUALITY = 0.8;

/** Una development build anterior a T-18 no trae los módulos: la app sigue y avisa. */
const available =
  Platform.OS === 'web' ||
  (requireOptionalNativeModule('ExponentImagePicker') !== null &&
    requireOptionalNativeModule('ExpoImageManipulator') !== null);

const photoError = (code: string, message: string) => new ApiRequestError(0, code, message);

/**
 * Abre la galería y devuelve la foto elegida, o `null` si la persona se arrepintió. No pide permiso:
 * el selector del sistema le pasa a la app solo esa foto. Se guarda de nuevo como JPG, y así pierde
 * la ubicación y los demás datos de la cámara.
 */
export async function pickPhoto(kind: UploadKind): Promise<Photo | null> {
  if (!available) {
    throw photoError('PHOTOS_UNAVAILABLE', 'Actualiza la app para poder elegir fotos.');
  }
  const [Picker, { ImageManipulator, SaveFormat }] = await Promise.all([
    import('expo-image-picker'),
    import('expo-image-manipulator'),
  ]);
  try {
    // También falla si la foto elegida no se puede leer: dañada, o en la nube y sin señal.
    const result = await Picker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      // El recorte del sistema es cuadrado en iPhone: solo sirve para el perfil.
      ...(kind === 'avatar' ? { allowsEditing: true, aspect: [1, 1] as [number, number] } : {}),
    });
    const asset = result.assets?.[0];
    if (!asset) return null;

    const context = ImageManipulator.manipulate(asset.uri);
    const max = MAX_SIDE[kind];
    if (Math.max(asset.width, asset.height) > max) {
      context.resize(asset.width >= asset.height ? { width: max } : { height: max });
    }
    const image = await context.renderAsync();
    const { uri, width, height } = await image.saveAsync({
      compress: QUALITY,
      format: SaveFormat.JPEG,
    });
    return { uri, width, height };
  } catch {
    throw photoError('PHOTO_UNREADABLE', 'No pudimos abrir esa foto. Prueba con otra.');
  }
}

/** Sube la foto y devuelve el link para guardarla en el perfil, la publicación o el comentario. */
export async function uploadPhoto(kind: UploadKind, { uri }: Photo): Promise<string> {
  const file = await (await fetch(uri)).blob();
  if (file.size > MAX_UPLOAD_BYTES) {
    throw photoError('PHOTO_TOO_LARGE', 'Esa foto pesa más de 5 MB. Prueba con otra.');
  }
  const { uploadUrl, headers, publicUrl } = await api('/uploads/presign', {
    method: 'POST',
    body: { kind, contentType: 'image/jpeg', sizeBytes: file.size },
    schema: presignUploadResponseSchema,
  });
  const response = await fetch(uploadUrl, { method: 'PUT', headers, body: file }).catch(() => null);
  if (!response?.ok) {
    throw photoError('UPLOAD_FAILED', 'No pudimos subir la foto. Revisa tu conexión y reintenta.');
  }
  return publicUrl;
}
