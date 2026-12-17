import { useRef } from 'react';

import { confirmAsync } from '@/lib/confirm';

import { PromptForm, type PromptFormProps } from './prompt-form';
import { Sheet } from './sheet';

interface TextPromptSheetProps extends Omit<PromptFormProps, 'onCancel' | 'onDirtyChange'> {
  visible: boolean;
  title: string;
  onClose: () => void;
}

/**
 * Cross-platform text prompt in a bottom sheet (Alert.prompt is iOS-only).
 * Closing via backdrop/back with unsaved typing asks before discarding.
 */
export function TextPromptSheet({ visible, title, onClose, ...form }: TextPromptSheetProps) {
  const dirty = useRef(false);

  const requestClose = async () => {
    if (dirty.current) {
      const discard = await confirmAsync({
        title: 'Discard your changes?',
        message: 'What you typed hasn’t been saved.',
        confirmText: 'Discard',
        cancelText: 'Keep editing',
        destructive: true,
      });
      if (!discard) return;
    }
    dirty.current = false;
    onClose();
  };

  return (
    <Sheet visible={visible} title={title} onRequestClose={requestClose}>
      {visible ? (
        <PromptForm
          {...form}
          onCancel={() => {
            dirty.current = false;
            onClose();
          }}
          onDirtyChange={(d) => {
            dirty.current = d;
          }}
        />
      ) : null}
    </Sheet>
  );
}
