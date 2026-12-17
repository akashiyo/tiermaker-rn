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

export const imagesSupported = Platform.OS === 'ios' || Platform.OS === 'android';

/** Longest edge kept for the *shorter* side of an image, in pixels. */
const IMAGE_MAX_SIDE = 400;
/** List covers fill a whole card, so they keep a bit more detail. */
const COVER_MAX_SIDE = 720;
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
async function importAsset(asset: ImagePicker.ImagePickerAsset, maxSide = IMAGE_MAX_SIDE): Promise<string> {
  const isPng = asset.mimeType === 'image/png' || /\.png$/i.test(asset.fileName ?? asset.uri);
  const { width, height } = asset;

  let context = ImageManipulator.manipulate(asset.uri);
  if (width > 0 && height > 0) {
    if (Math.min(width, height) > maxSide) {
      context = context.resize(width <= height ? { width: maxSide } : { height: maxSide });
    }
  } else {
    context = context.resize({ width: maxSide }); // unknown size: cap the width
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

/**
 * Lets the user pick a list cover, cropped to 4:3 (the shape of the home
 * card preview). Returns the stored file name, or null if canceled.
 */
export async function pickCoverImage(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: 1,
  });
  if (result.canceled || !result.assets[0]) return null;
  return importAsset(result.assets[0], COVER_MAX_SIDE);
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
