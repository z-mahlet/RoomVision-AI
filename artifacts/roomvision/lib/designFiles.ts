import { Directory, EncodingType, File, Paths } from 'expo-file-system';

export interface PersistedDesignFiles {
  originalUri: string;
  redesignUri: string;
}

function extensionFromUri(uri: string): string {
  const match = uri.split('?')[0].match(/\.([a-zA-Z0-9]{2,5})$/);
  const extension = match?.[1]?.toLowerCase();
  return extension && ['jpg', 'jpeg', 'png', 'webp', 'heic'].includes(extension)
    ? extension
    : 'jpg';
}

function extensionForMimeType(mimeType: string): string {
  if (mimeType === 'image/jpeg') return 'jpg';
  if (mimeType === 'image/webp') return 'webp';
  return 'png';
}

export async function persistDesignFiles(
  id: string,
  sourceUri: string,
  imageBase64: string,
  mimeType: string,
): Promise<PersistedDesignFiles> {
  const directory = new Directory(Paths.document, 'roomvision-designs');
  directory.create({ idempotent: true, intermediates: true });

  const original = new File(
    directory,
    `${id}-original.${extensionFromUri(sourceUri)}`,
  );
  const redesign = new File(
    directory,
    `${id}-redesign.${extensionForMimeType(mimeType)}`,
  );

  try {
    await new File(sourceUri).copy(original, { overwrite: true });
    redesign.create({ overwrite: true, intermediates: true });
    await redesign.write(imageBase64, { encoding: EncodingType.Base64 });
    return { originalUri: original.uri, redesignUri: redesign.uri };
  } catch (error) {
    try {
      original.delete();
    } catch {
      // Keep the original generation error if cleanup is unavailable.
    }
    try {
      redesign.delete();
    } catch {
      // Keep the original generation error if cleanup is unavailable.
    }
    throw error;
  }
}

export function removeDesignFiles(files: PersistedDesignFiles): void {
  for (const uri of [files.originalUri, files.redesignUri]) {
    try {
      const file = new File(uri);
      if (file.exists) file.delete();
    } catch {
      // Removing a stale file should not block opening the saved design.
    }
  }
}
