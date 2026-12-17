import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { TagChip } from '@/components/ui/tag-chip';
import { TextField } from '@/components/ui/text-field';
import { LIMITS } from '@/constants/limits';
import { Spacing } from '@/constants/theme';
import { parseTags, validateTag } from '@/lib/validation';

interface TagEditorProps {
  tags: readonly string[];
  onChange: (tags: string[]) => void;
  /** Text typed but not added yet; controlled so a parent can include it on submit. */
  draft: string;
  onDraftChange: (draft: string) => void;
}

/**
 * Adds and removes "#tags". Several can be typed at once ("#films #2024").
 * Tags are shown as chips with a remove button.
 */
export function TagEditor({ tags, onChange, draft, onDraftChange }: TagEditorProps) {
  const [error, setError] = useState<string | null>(null);
  const atLimit = tags.length >= LIMITS.maxTags;

  const add = () => {
    const parsed = parseTags(draft);
    if (parsed.length === 0) {
      setError(validateTag(draft, tags));
      return;
    }
    const next = [...tags];
    for (const tag of parsed) {
      const problem = validateTag(tag, next);
      if (problem) {
        setError(problem);
        continue;
      }
      next.push(tag);
    }
    if (next.length > tags.length) {
      onChange(next);
      onDraftChange('');
      if (next.length - tags.length === parsed.length) setError(null);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.field}>
          <TextField
            label={`Tags · ${tags.length}/${LIMITS.maxTags}`}
            placeholder={atLimit ? 'Nombre maximum atteint' : 'ex. #films #2024'}
            value={draft}
            onChangeText={(t) => {
              onDraftChange(t);
              setError(null);
            }}
            editable={!atLimit}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            submitBehavior="submit"
            onSubmitEditing={add}
            error={error}
            hint="Facultatif. Sert à filtrer tes listes sur l’accueil."
          />
        </View>
        <Button
          label="Ajouter"
          icon="tag"
          variant="secondary"
          onPress={add}
          disabled={atLimit || draft.trim() === ''}
          style={styles.addButton}
        />
      </View>
      {tags.length > 0 ? (
        <View style={styles.chips}>
          {tags.map((tag) => (
            <TagChip key={tag} tag={tag} onRemove={() => onChange(tags.filter((t) => t !== tag))} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  field: { flex: 1 },
  // Align with the input (below the field label).
  addButton: { marginTop: 22 },
});
