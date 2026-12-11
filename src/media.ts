// Acceso a la galería de Android: leer fotos/videos, calcular tamaño y borrar.
import * as MediaLibrary from 'expo-media-library/legacy';
import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { Media } from './store';

export async function ensurePermission(): Promise<boolean> {
  const current = await MediaLibrary.getPermissionsAsync(false, ['photo', 'video']);
  if (current.granted) return true;
  const res = await MediaLibrary.requestPermissionsAsync(false, ['photo', 'video']);
  return res.granted;
}

export async function loadAll(onProgress?: (n: number) => void): Promise<Media[]> {
  const out: Media[] = [];
  let after: string | undefined;
  for (;;) {
    const page = await MediaLibrary.getAssetsAsync({
      first: 500,
      after,
      mediaType: [MediaLibrary.MediaType.photo, MediaLibrary.MediaType.video],
      sortBy: [[MediaLibrary.SortBy.creationTime, false]],
    });
    for (const a of page.assets) {
      out.push({
        id: a.id,
        uri: a.uri,
        type: a.mediaType === MediaLibrary.MediaType.video ? 'video' : 'photo',
        filename: a.filename,
        duration: a.duration,
        creationTime: a.creationTime,
      });
    }
    onProgress?.(out.length);
    if (!page.hasNextPage) break;
    after = page.endCursor;
  }
  return out;
}

export async function sizeOf(m: Media): Promise<number> {
  try {
    const info = await MediaLibrary.getAssetInfoAsync(m.id);
    const uri = info.localUri ?? m.uri;
    const f = new File(uri);
    return f.exists ? f.size ?? 0 : 0;
  } catch {
    return 0;
  }
}

/** Android muestra su propio diálogo de confirmación. Devuelve true si se borró. */
export async function deleteForever(ids: string[]): Promise<boolean> {
  if (!ids.length) return true;
  try {
    return await MediaLibrary.deleteAssetsAsync(ids);
  } catch {
    // puede fallar si algo ya se borró desde otra app: se reintenta solo con lo que sigue existiendo
    const alive = await stillExisting(ids);
    if (alive.length === ids.length) return false;
    if (!alive.length) return true;
    try {
      return await MediaLibrary.deleteAssetsAsync(alive);
    } catch {
      return false;
    }
  }
}

async function stillExisting(ids: string[]): Promise<string[]> {
  const checks = await Promise.all(
    ids.map(async (id) => {
      try {
        return (await MediaLibrary.getAssetInfoAsync(id)) ? id : null;
      } catch {
        return null;
      }
    }),
  );
  return checks.filter((id): id is string => id !== null);
}

/** Abre el menú de compartir de Android (WhatsApp, Drive, Instagram…). La app no se conecta a nada: solo entrega el archivo. */
export async function shareMedia(m: Media): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) return;
  let uri = m.uri;
  try {
    const info = await MediaLibrary.getAssetInfoAsync(m.id);
    if (info.localUri) uri = info.localUri;
  } catch {
    // si falla, se usa la ruta original
  }
  try {
    await Sharing.shareAsync(uri, {
      mimeType: m.type === 'video' ? 'video/*' : 'image/*',
      dialogTitle: 'Compartir con…',
    });
  } catch {
    // el usuario cerró el menú o la app destino rechazó el archivo
  }
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const isScreenshot = (m: Media) => /screenshot|captura/i.test(m.filename);
