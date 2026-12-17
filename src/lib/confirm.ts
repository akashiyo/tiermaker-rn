import type { IconName } from '@/components/ui/icon';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  /** Icon shown above the title. Defaults to "warning" (destructive) or "question". */
  icon?: IconName;
}

export interface ConfirmRequest {
  title: string;
  message?: string;
  confirmText: string;
  cancelText: string;
  destructive: boolean;
  icon: IconName;
}

/** Immutable state read by <ConfirmHost/> through useSyncExternalStore. */
export interface ConfirmSnapshot {
  /** The question waiting for an answer, or null. */
  request: ConfirmRequest | null;
  /** Last question shown, kept so the dialog keeps its content while fading out. */
  last: ConfirmRequest | null;
  /** The host that must display the question: the most recently activated one. */
  topHost: number | null;
}

/**
 * Yes/no dialog drawn by the app itself (see components/ui/confirm-host.tsx),
 * so it matches the rest of the UI on iOS, Android and web.
 *
 * Several hosts can be active at once (root layout, modal screens, open
 * dialogs); the most recently activated one shows the question, so it always
 * appears above whatever is currently presented.
 */
let snapshot: ConfirmSnapshot = { request: null, last: null, topHost: null };
let resolveCurrent: ((ok: boolean) => void) | null = null;
let nextHostId = 1;
const hosts: number[] = [];
const listeners = new Set<() => void>();

function publish(next: Partial<ConfirmSnapshot>) {
  snapshot = { ...snapshot, ...next, topHost: hosts[hosts.length - 1] ?? null };
  for (const listener of listeners) listener();
}

export const confirmStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: (): ConfirmSnapshot => snapshot,
  /** Pure id allocation (safe in a useState initializer). */
  allocateHostId: () => nextHostId++,
  activateHost(id: number) {
    if (!hosts.includes(id)) hosts.push(id);
    publish({});
  },
  deactivateHost(id: number) {
    const index = hosts.indexOf(id);
    if (index >= 0) hosts.splice(index, 1);
    publish({});
  },
  settle(ok: boolean) {
    const resolve = resolveCurrent;
    resolveCurrent = null;
    publish({ request: null });
    resolve?.(ok);
  },
};

export function confirmAsync({
  title,
  message,
  confirmText = 'OK',
  cancelText = 'Annuler',
  destructive = false,
  icon,
}: ConfirmOptions): Promise<boolean> {
  const request: ConfirmRequest = {
    title,
    message,
    confirmText,
    cancelText,
    destructive,
    icon: icon ?? (destructive ? 'warning' : 'question'),
  };
  return new Promise((resolve) => {
    resolveCurrent?.(false); // a newer question replaces an unanswered one
    resolveCurrent = resolve;
    publish({ request, last: request });
  });
}
