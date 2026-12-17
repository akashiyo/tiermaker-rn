/**
 * Local persistence for tier lists, using AsyncStorage (on-device key/value
 * storage; no network). All lists live under one key as a versioned JSON
 * envelope: { version: 1, lists: TierList[] }.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { repairTierList } from './tierlist';
import type { TierList } from './types';

export const STORAGE_KEY = 'rankit.tierlists.v1';
/** Where unreadable data is copied before the user chooses to start fresh. */
export const BACKUP_KEY = 'rankit.tierlists.corrupt-backup';
const SCHEMA_VERSION = 1;

interface Envelope {
  version: number;
  lists: unknown[];
}

export class StorageReadError extends Error {
  constructor(
    message: string,
    /** True when data exists but can't be parsed (vs. a device read error). */
    readonly corrupt: boolean,
  ) {
    super(message);
    this.name = 'StorageReadError';
  }
}

export async function loadTierLists(): Promise<TierList[]> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(STORAGE_KEY);
  } catch (e) {
    throw new StorageReadError(`Impossible de lire les listes enregistrées sur cet appareil. ${errorText(e)}`, false);
  }
  if (raw === null) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new StorageReadError('Les données enregistrées sur cet appareil sont endommagées et illisibles.', true);
  }
  const envelope = parsed as Partial<Envelope> | null;
  if (!envelope || !Array.isArray(envelope.lists)) {
    throw new StorageReadError('Les données enregistrées sur cet appareil ont un format inattendu.', true);
  }
  if (typeof envelope.version === 'number' && envelope.version > SCHEMA_VERSION) {
    throw new StorageReadError(
      'Vos listes ont été enregistrées par une version plus récente de l’app. Mettez l’app à jour pour les ouvrir.',
      false,
    );
  }
  return envelope.lists.map(repairTierList).filter((l): l is TierList => l !== null);
}

export async function saveTierLists(lists: readonly TierList[]): Promise<void> {
  const envelope: Envelope = { version: SCHEMA_VERSION, lists: [...lists] };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
}

/** Copies unreadable data to a backup key, then clears the main key. */
export async function backupAndResetStorage(): Promise<void> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw !== null) await AsyncStorage.setItem(BACKUP_KEY, raw);
  await AsyncStorage.removeItem(STORAGE_KEY);
}

export function errorText(e: unknown): string {
  if (e instanceof Error && e.message) return e.message;
  return 'Erreur inconnue.';
}
