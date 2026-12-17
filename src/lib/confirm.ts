import { Alert, Platform } from 'react-native';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
}

export interface ConfirmRequest extends Required<Pick<ConfirmOptions, 'confirmText' | 'cancelText'>> {
  title: string;
  message?: string;
  destructive: boolean;
}

/**
 * Yes/no dialog drawn by the app itself (see components/ui/confirm-host.tsx),
 * so it matches the rest of the UI on iOS, Android and web.
 *
 * Several <ConfirmHost/> can be mounted (root layout, modal screens, inside
 * dialogs); the most recently mounted one shows the request, so the dialog
 * always appears on top of whatever is currently presented.
 * If no host is mounted, falls back to the platform dialog.
 */
let current: { request: ConfirmRequest; resolve: (ok: boolean) => void } | null = null;
/** Last request shown, kept so the dialog keeps its content while fading out. */
let last: ConfirmRequest | null = null;
let version = 0;
let nextHostId = 1;
const hosts: number[] = [];
const listeners = new Set<() => void>();

function emit() {
  version++;
  for (const listener of listeners) listener();
}

export const confirmStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getVersion: () => version,
  getRequest: () => current?.request ?? null,
  getLastRequest: () => last,
  topHost: () => hosts[hosts.length - 1] ?? null,
  /** Pure id allocation (safe in a useState initializer). */
  allocateHostId: () => nextHostId++,
  registerHost(id: number) {
    hosts.push(id);
    emit();
  },
  unregisterHost(id: number) {
    const index = hosts.indexOf(id);
    if (index >= 0) hosts.splice(index, 1);
    emit();
  },
  settle(ok: boolean) {
    const pending = current;
    current = null;
    emit();
    pending?.resolve(ok);
  },
};

export function confirmAsync({
  title,
  message,
  confirmText = 'OK',
  cancelText = 'Annuler',
  destructive = false,
}: ConfirmOptions): Promise<boolean> {
  const request: ConfirmRequest = { title, message, confirmText, cancelText, destructive };
  if (hosts.length === 0) return platformConfirm(request);
  return new Promise((resolve) => {
    current?.resolve(false); // a newer question replaces an unanswered one
    current = { request, resolve };
    last = request;
    emit();
  });
}

/** Fallback: native Alert on iOS/Android, window.confirm on web. */
function platformConfirm({ title, message, confirmText, cancelText, destructive }: ConfirmRequest): Promise<boolean> {
  if (Platform.OS === 'web') {
    const text = message ? `${title}\n\n${message}` : title;
    return Promise.resolve(typeof window !== 'undefined' && window.confirm(text));
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
        { text: confirmText, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
