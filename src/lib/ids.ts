let counter = 0;

/**
 * Creates a stable, unique-enough id such as `item_lx2k9a01f3k2zq`.
 * Ids are generated once and persisted, so they never change for an object.
 * Time + per-session counter + randomness avoids collisions without a
 * native crypto dependency.
 */
export function createId(prefix: string): string {
  counter = (counter + 1) % 1296;
  const time = Date.now().toString(36);
  const count = counter.toString(36).padStart(2, '0');
  const random = Math.random().toString(36).slice(2, 8).padEnd(6, '0');
  return `${prefix}_${time}${count}${random}`;
}
