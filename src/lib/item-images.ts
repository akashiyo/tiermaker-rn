/**
 * Item pictures stored on the device.
 *
 * - Picked with expo-image-picker (no permission prompt needed for the library).
 * - Shrunk once with expo-image-manipulator so the shortest side is at most
 *   IMAGE_MAX_SIDE px (tiles are small; this keeps storage and memory low).
 *   PNGs stay PNG to keep transparency; everything else becomes JPEG.
 * - Saved under <app documents>/item-images/<generated name>. Lists only store
 *   the file *name*, resolved to a URI at render time with `imageUri`.
 *
 * Images are not supported on web (no persistent file system there).
 */
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { createId } from './ids';
import { IMAGE_NAME_PATTERN } from './tierlist';
import { labelFromFileName } from './validation';

export const imagesSupported = Platform.OS === 'ios' || Platform.OS === 'android';

/** Longest edge kept for the *shorter* side of an image, in pixels. */
const IMAGE_MAX_SIDE = 400;
const FOLDER = 'item-images';

function imagesDir(): Directory {
  const dir = new Directory(Paths.document, FOLDER);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

/** URI to display a stored image (or null if the name is unusable). */
export function imageUri(name: string): string | null {
  if (!imagesSupported || !IMAGE_NAME_PATTERN.test(name)) return null;
  return new File(Paths.document, FOLDER, name).uri;
}

/** Resizes and copies a picked image into app storage. Returns the stored file name. */
async function importAsset(asset: ImagePicker.ImagePickerAsset): Promise<string> {
  const isPng = asset.mimeType === 'image/png' || /\.png$/i.test(asset.fileName ?? asset.uri);
  const { width, height } = asset;

  let context = ImageManipulator.manipulate(asset.uri);
  if (width > 0 && height > 0) {
    if (Math.min(width, height) > IMAGE_MAX_SIDE) {
      context = context.resize(width <= height ? { width: IMAGE_MAX_SIDE } : { height: IMAGE_MAX_SIDE });
    }
  } else {
    context = context.resize({ width: IMAGE_MAX_SIDE }); // unknown size: cap the width
  }
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    format: isPng ? SaveFormat.PNG : SaveFormat.JPEG,
    compress: isPng ? 1 : 0.8,
  });

  const name = `${createId('img')}.${isPng ? 'png' : 'jpg'}`;
  const source = new File(saved.uri);
  await source.copy(new File(imagesDir(), name));
  try {
    source.delete(); // temporary manipulator output
  } catch {
    // Cache files are cleaned up by the OS anyway.
  }
  return name;
}

/**
 * Lets the user pick one image, with the system square-crop editor so they
 * choose what shows in the tile. Returns the stored file name, or null if canceled.
 */
export async function pickItemImage(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  if (result.canceled || !result.assets[0]) return null;
  return importAsset(result.assets[0]);
}

export interface ImportedImage {
  /** Stored file name. */
  image: string;
  /** Name suggested from the original file name (may need de-duplicating). */
  suggestedLabel: string;
}

/**
 * Lets the user pick several images at once (no crop; tiles center-crop).
 * `startIndex` numbers fallback names: "Image 1", "Image 2", …
 */
export async function pickManyItemImages(limit: number, startIndex = 1): Promise<ImportedImage[]> {
  if (limit <= 0) return [];
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    quality: 1,
  });
  if (result.canceled) return [];
  const imported: ImportedImage[] = [];
  for (const [i, asset] of result.assets.slice(0, limit).entries()) {
    const image = await importAsset(asset);
    imported.push({ image, suggestedLabel: labelFromFileName(asset.fileName, `Image ${startIndex + i}`) });
  }
  return imported;
}

/** Deletes stored image files by name. Missing files are ignored. */
export function deleteItemImages(names: Iterable<string>): void {
  if (!imagesSupported) return;
  for (const name of names) {
    if (!IMAGE_NAME_PATTERN.test(name)) continue;
    try {
      const file = new File(Paths.document, FOLDER, name);
      if (file.exists) file.delete();
    } catch {
      // Best effort: an undeleted file is only wasted space.
    }
  }
}

/** Deletes every stored image not in `referenced` (leftovers from crashes or discarded forms). */
export function deleteOrphanItemImages(referenced: ReadonlySet<string>): void {
  if (!imagesSupported) return;
  try {
    const dir = new Directory(Paths.document, FOLDER);
    if (!dir.exists) return;
    for (const entry of dir.list()) {
      if (entry instanceof File && !referenced.has(entry.name)) entry.delete();
    }
  } catch {
    // Best effort.
  }
}
