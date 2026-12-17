# TierMaker — Project Guide

A guide for people who **use** and **maintain** this app. It is not a programming course.

---

## 1. What the app does

TierMaker is an offline tier-list maker for phones. You can:

- Keep a **library of tier lists** on the home screen.
- **Create a list** from a title and items. Each item is added with a **name** and an optional **image** from your photo library; built-in sample packs and a quick "many names at once" field are also available.
- **Use images as items:** an item can show a picture that fills its square tile. Every item still has a name, which is used for screen readers and shown in the tile when there's no image.
- **Rank items by dragging them** into tiers (S, A, B, C, D by default) or back to **Unranked**.
- **Customize tiers**: add, rename, recolor, reorder, and delete them.
- **Edit the list**: rename it, add, rename, or delete items, or reset all rankings.
- **Delete a list**, after a confirmation.

Everything is saved **automatically on the device**. There is no account, server, database, image API, or network access.

---

## 2. Install and run

### Requirements

- **Node.js 22.13 or newer.** Expo SDK 58 requires at least 22.13. The project was checked with Node 26.
- A phone with **Expo Go** for SDK 58 (from the App Store or Play Store), _or_ an Android emulator or iOS simulator.

The app uses only modules that ship with Expo Go (AsyncStorage, Gesture Handler, Reanimated, Image Picker, Image Manipulator, File System, Image). **No development build is needed.**

### Commands

Run these from the project folder:

```bash
npm install          # install dependencies (uses package-lock.json)
npx expo start       # start the dev server, then scan the QR code with Expo Go
```

## 3. Using the app

### Home screen ("Rank It!")

- Shows your lists in a **two-column grid**, most recently edited first. Each card's picture is the list's **cover image** if it has one; otherwise (or if the file is missing) it falls back to the default miniature of the tier table: colored labels, plus one small block per ranked item. Under it are the title, its tags (e.g. `#films #2024`), the item and ranked counts, and when the list was last edited.
- **Filter by tag:** when at least one list has tags, a row of chips appears under the heading: **All** plus every tag with how many lists use it (most used first). Tap a tag to show only the lists that have it; tap it again, or **All**, to show everything. The filter is not saved; it resets when you leave the screen.
- **Tap a card** to open the editor.
- **Tap the X icon** (top-right of the thumbnail) to delete the list. You are asked to confirm, because deletion cannot be undone.
- **New tier list** (the floating button) opens the create screen.
- **States:**
  - _Loading_: an animation of a tier list being made (tiles rise from the Unranked tray into the S–D rows, in a loop) while saved lists are read. It is still when the device's Reduce Motion setting is on. The same animation shows while a list or the items screen opens.
  - _Empty_: a friendly message with a "Create a tier list" button.
  - _Error_: "Couldn't load your lists", with **Try again**. If the stored data is damaged, there is also **Start fresh (keeps a backup)**. See [Storage](#4-where-your-data-is-stored).

### Create screen ("New tier list")

1. Enter a **title** (required, up to 60 characters).
   - Optionally add **tags** (`#films`, `#2024`…): type one or several (separated by `#`, commas or semicolons) and tap **Add** or press Enter. Tags are lowercased, spaces become `-`, and only letters (accents included), digits, `-` and `_` are kept, so `#Jeux Vidéo` becomes `#jeux-vidéo`. Up to 10 tags per list, 24 characters each; duplicates are refused. A tag still typed in the field when you create the list is added too.
   - Optionally pick a **cover image** (iOS/Android): it opens the photo library with a 4:3 crop, the shape of the home card. The preview shows exactly what the card will look like; without a cover it shows the default miniature.
2. Add **items one by one** in the "New item" card: type a **name** (required, up to 40 characters) and optionally **pick an image** (tap the tile or the image button; a square crop opens). The preview tile shows the picture, or the name when there's no image. Tap **Add item** (or press Enter). Added items appear above as tiles with an X button to remove them (at least 1, up to 200 items).
3. **Quick add** (collapsed by default): type several names, one per line, to add them without images.
4. Or tap a **sample pack** (Fruits, Breakfast, Pizza toppings, …). It fills an empty title and **adds** its items without creating duplicates. The sample-pack card can be closed with its X button; this is remembered on the device, and a small "Show sample packs" link brings it back.
5. Duplicates are refused regardless of case, extra spaces, or accents, so "Café" and "cafe " count as the same item. The quick-add hint shows what will be skipped: blanks, duplicates, over-long names, or items over the limit.
6. Tap **Create tier list** (if a name is still typed in the "New item" card, the app asks you to add or clear it first). You go straight to the editor, and every item starts in **Unranked**.

If you leave this screen after typing something, the app asks before discarding it.

### Editor screen

The layout, from top to bottom:

- **Top:** the list title as a page heading, and an **Options** button in the navigation bar.
- **Save indicator:** "Saving…", "Saved on this device" (with a check icon), or a red **"Couldn't save … Retry"** banner.
- **Tier table:** full-width rows separated by black grid lines. Each row has:
  - a pastel **label cell** with the tier name in black text,
  - the row's items as **square tiles**,
  - a black **control column** on the right: the **gear** icon opens row settings, the **up / down chevrons** move the row.
- **Add a row** button below the table.
- **Unranked pool**, fixed at the bottom (about two rows of tiles visible, scrollable), holding the items you haven't placed yet. It also has a **Items** shortcut.

**Moving items**

- **Drag:** long-press an item for about a quarter of a second until it lifts, then move it. The tier under your finger highlights, and the floating chip shows "Tier S" next to an arrow icon (or "Release to cancel" when it is not over a target). Release to drop. Where you drop _within_ a row sets the item's order.
- If you drag near the **top or bottom edge** of the tier area, it **auto-scrolls**, so you can reach any tier.
- **Tap instead of drag:** tap an item to open its sheet. **Move to** lists every tier plus Unranked, with the current one marked. You can rename or delete the item from the same sheet. This is also how screen-reader users move items, so dragging is never required.

**Editing tiers**

Tap a row's **label cell** or its **gear** icon to open the **Row settings** dialog. From there you can:

- rename it (up to 12 characters; no two tiers can share a name). Saving the label closes the dialog and shows a short "Label saved" bubble with a check icon (same for renaming an item or the list, and adding a row),
- pick a label background color from 12 named pastel swatches (the name is read aloud and shown as "Selected: Lime"),
- delete it. The tier's items go back to Unranked, after a confirmation. A list always keeps at least one tier.

**Options menu**

- _Rename list_
- _Add a cover_ / _Change the cover_: choose, change or remove the list's cover image (saved right away, with a live preview of the card). Removing it asks for confirmation and brings back the default miniature.
- _Add tags_ / _Edit tags (n)_: add or remove tags; changes apply right away, **Done** closes the dialog (and adds a tag still typed in the field). The list's tags are also shown as chips under its title in the editor; tapping them opens the same dialog.
- _Add or edit items_: opens the Items screen
- _Add a row_: up to 12 tiers
- _Reset all to Unranked_: asks for confirmation; your tiers are kept
- _Delete list_: asks for confirmation

### Items screen ("Items · ‹list›")

- Add an item with the same **"New item" card** as on the create screen (name + optional image). It goes to Unranked. **Quick add** (collapsed) still accepts many names at once, one per line. Duplicates are checked against items already in the list.
- Every item is listed with its location (for example "Tier A" or "Unranked"), plus **Rename** (pencil icon) and **Delete** (X icon) (with a confirmation).
- The **thumbnail** at the left of each row shows the item's tile. Tap it to add, change or remove that item's image.
- If you leave with a name, image or text typed but not added, the app asks before discarding it.

### Images

- **Where to add them:**
  - When adding an item (Create screen or Items screen), in the "New item" card.
  - On the Items screen, per item via its thumbnail.
  - In the editor: tap an item, then **Image → Choose / Change image**.
- **Crop:** the system crop tool opens with a square frame, so you choose exactly what shows in the tile. Images are always picked one at a time, next to the item's name (no bulk import, so no names guessed from file names).
- **Fit:** pictures always fill the square (like a thumbnail) and are resized automatically. When you drag an item, the floating tile shows the picture too.
- **Names are kept:** removing an image (**Remove image**) makes the tile show the name again. If an image file is ever missing or unreadable, the tile automatically falls back to the name.
- **Permissions:** picking from the library doesn't need a permission prompt on current iOS and Android. Only the photo library is used; camera and microphone permissions are disabled in `app.json`.
- **Web:** images aren't available (no persistent file storage there). Items show their names.

### How your edits are protected

- **Every change autosaves immediately.** There is no Save button to forget.
- If writing to storage **fails**, you see a red banner with **Retry**. Your changes stay in memory, and leaving the editor asks for confirmation.
- Text you typed in a sheet or form is **never silently dropped**. Closing by tapping the backdrop or pressing Android Back asks before discarding it. An explicit **Cancel** button discards without asking.
- If saved data can't be read, the app **refuses to write** until it is resolved. This prevents an empty library from overwriting your real data.

### Accessibility

- Tiers are always identified by their **text label**, never by color alone. Colors also have spoken names.
- Every control has an accessible label. Items announce their location (for example "Mango, in tier S") and offer an "activate" action that opens the Move sheet.
- Touch targets are at least 44 × 44 pt wherever possible. Tier labels and tiles use black text on light colors; the rest of the app is light text on a dark background.

---

## 4. Where your data is stored

- **Mechanism:** [AsyncStorage](https://react-native-async-storage.github.io/) (`@react-native-async-storage/async-storage`). This is on-device key/value storage: a SQLite/Room database on Android, files in the app sandbox on iOS, and `localStorage` on web.
- **Key:** `rankit.tierlists.v1`. It holds one JSON value: `{ "version": 1, "lists": [ ... ] }`.
- **Backup key:** `rankit.tierlists.corrupt-backup`. It is only written when you choose **Start fresh** after a "damaged data" error. The unreadable data is copied there before the main key is cleared.
- **Self-repair:** when lists load, each one is checked (`repairTierList`). References to items that don't exist are dropped. Duplicated placements keep the first one. Items that aren't placed anywhere go to Unranked, so nothing is lost.
- **Images:** stored as files in the app's private documents folder, under `item-images/`. Each picture is shrunk once at import (shorter side ≤ 400 px for item pictures, ≤ 720 px for list covers; JPEG at 80% quality, or PNG to keep transparency), so a picture usually takes tens of KB. Lists store only the file _name_, never a full path.
  - Files that no longer belong to any item or list cover are deleted automatically, but only after the change that removed them has been saved. This happens when you remove or replace an image or a cover, delete an item, or delete a list.
  - On startup, leftover files are also removed, for example from a discarded "New tier list" form or a crash.
  - The originals in your photo library are never modified.
- **Uninstalling the app deletes all lists and their images.** "Clear data/storage" on Android does too. Nothing is synced or backed up to a server. Platform device backups (iCloud or Android Auto Backup) _may_ include app data, depending on the user's device settings. The app does not rely on that.
- **Expo Go note:** while developing in Expo Go, data belongs to Expo Go's sandbox for this project. A standalone build starts with empty storage.

---

## 5. Project structure

```
TierMaker/
├── app.json                 # Expo config: app name, icons, splash, plugins
├── package.json             # dependencies and npm scripts
├── tsconfig.json            # TypeScript (strict, "@/..." → src/)
├── eslint.config.js         # ESLint flat config (eslint-config-expo)
├── assets/images/           # app icon, splash icon, favicon (template art)
├── PROJECT_GUIDE.md         # this file
└── src/
    ├── app/                 # ROUTES (Expo Router): every file is a screen
    │   ├── _layout.tsx      # root: gesture root, data provider, Stack navigator
    │   ├── index.tsx        # Home: list library
    │   ├── new.tsx          # Create list (modal)
    │   └── list/[id]/
    │       ├── index.tsx    # Tier editor
    │       └── items.tsx    # Add / rename / delete items
    ├── components/
    │   ├── editor/
    │   │   ├── drag-context.tsx   # drag-and-drop engine (hit-testing, auto-scroll, drop index)
    │   │   ├── item-chip.tsx      # draggable item + ChipFace tile (image or name fallback)
    │   │   ├── drag-ghost.tsx     # floating chip that follows the finger
    │   │   ├── tier-row.tsx       # one tier: label box + items (a drop zone)
    │   │   ├── unranked-tray.tsx  # bottom tray (a drop zone)
    │   │   └── editor-sheet.tsx   # editor dialog: options, row settings, item actions
    │   ├── ui/                    # generic UI: button, icon (all app icons, via expo-symbols),
    │   │                          #   icon-button, tag-chip, text-field, sheet, toast,
    │   │                          #   confirm-host (in-app yes/no dialog behind confirmAsync),
    │   │                          #   prompt-form, text-prompt-sheet, state-view (loading/empty/error),
    │   │                          #   tier-loading (animated loading screen: tiles dropping into S–D)
    │   ├── list-card.tsx          # Home list card
    │   ├── list-cover.tsx         # card picture: cover image, or the tier-table miniature
    │   ├── cover-editor.tsx       # preview + Choose/Change/Remove list cover
    │   ├── item-composer.tsx      # "New item" card: name + optional image
    │   ├── tag-editor.tsx         # add/remove #tags (create screen, editor dialog)
    │   ├── item-image-editor.tsx  # preview + Choose/Change/Remove image for one item
    │   └── save-status.tsx        # autosave indicator / failure banner
    ├── constants/
    │   ├── app.ts           # APP_NAME, tagline
    │   ├── theme.ts         # colors, spacing, radii, type scale
    │   ├── tiers.ts         # DEFAULT_TIERS + color palette
    │   ├── samples.ts       # sample packs on the Create screen
    │   └── limits.ts        # max lengths and counts
    ├── lib/
    │   ├── types.ts         # data model (TierList, Tier, TierItem, UNRANKED)
    │   ├── tierlist.ts      # all list operations (pure functions) + data repair
    │   ├── validation.ts    # input normalization, duplicate checks, parsing
    │   ├── storage.ts       # AsyncStorage load/save/backup
    │   ├── item-images.ts   # pick, resize, store, resolve and delete item pictures
    │   ├── ids.ts           # stable id generator
    │   ├── confirm.ts       # confirmAsync() + store read by ConfirmHost (in-app dialog, all platforms)
    │   └── __tests__/       # unit tests (node:test)
    └── state/
        ├── tier-lists-context.tsx  # app state: load, autosave queue, save status
        └── use-dismissed.ts        # remembers closed hints/blocks (AsyncStorage)
```

### Which file controls what

| Concern                                                         | File(s)                                                                                                                                                 |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Navigation and screen titles**                                | `src/app/_layout.tsx` (Stack + per-route options). Routes are the file paths under `src/app/`.                                                          |
| **Home screen**                                                 | `src/app/index.tsx`, `src/components/list-card.tsx`                                                                                                     |
| **Create screen**                                               | `src/app/new.tsx`                                                                                                                                       |
| **Editor screen**                                               | `src/app/list/[id]/index.tsx` + everything in `src/components/editor/`                                                                                  |
| **Items screen**                                                | `src/app/list/[id]/items.tsx`                                                                                                                           |
| **Tier-list logic** (move, add, remove, rename, reorder, reset) | `src/lib/tierlist.ts`                                                                                                                                   |
| **Validation rules**                                            | `src/lib/validation.ts`, `src/constants/limits.ts`                                                                                                      |
| **Storage**                                                     | `src/lib/storage.ts` (format and keys), `src/state/tier-lists-context.tsx` (when it saves)                                                              |
| **Item images**                                                 | `src/lib/item-images.ts` (picker, resize, files), `ChipFace` in `src/components/editor/item-chip.tsx` (display), `src/components/item-image-editor.tsx` |
| **Drag and drop**                                               | `src/components/editor/drag-context.tsx`, `item-chip.tsx`, `drag-ghost.tsx`                                                                             |
| **Styling**                                                     | `src/constants/theme.ts` (tokens). Each component has its own `StyleSheet` at the bottom of its file.                                                   |

### How data flows

```
Screen ──update(list => moveItem(list, …))──> tier-lists-context
                                              │  1. apply pure function from lib/tierlist.ts
                                              │  2. update React state (UI re-renders)
                                              └─ 3. queue write → lib/storage.ts → AsyncStorage
```

Screens never mutate lists directly. They pass a pure function from `lib/tierlist.ts` to `updateList`.

---

## 6. Common customizations

### Change the app name

1. `src/constants/app.ts` → `APP_NAME` (used in the home header) and `APP_TAGLINE`.
2. `app.json` → `expo.name` (the name under the icon).
3. Optional: `expo.slug` (the EAS project id, so change it **before** your first EAS build) and `expo.scheme` (the deep-link scheme).
4. Optional: change the storage key prefix in `src/lib/storage.ts`. **Warning:** changing `STORAGE_KEY` makes existing saved lists invisible. Only do this before release, or add a migration.

### Change colors

- **App UI:** edit `Colors` in `src/constants/theme.ts` (page background, grid lines, row background, tile colors, the control column, primary, danger, and so on). Every screen reads from it. Tile and row sizes are `TILE_SIZE`, `TIER_LABEL_WIDTH` and `ROW_MIN_HEIGHT` in the same file.
- **Tier swatches:** edit `TIER_PALETTE` in `src/constants/tiers.ts`. Keep the colors **light pastels**, because tier text is black (`Colors.tierInk`). Give every swatch a `name`, since screen readers use it.
- **Splash and Android icon background:** `app.json` → `expo-splash-screen` plugin `backgroundColor`, and `android.adaptiveIcon.backgroundColor`.

### Change the default tiers

Edit `DEFAULT_TIERS` in `src/constants/tiers.ts`. For example, add `{ label: 'F', color: '#CED4DA' }`. This affects **new** lists only. Existing lists keep their own tiers.

### Change sample content

Edit `SAMPLE_PACKS` in `src/constants/samples.ts`. Each pack has an `id` (unique), a `name`, a `title`, and `items` (plain strings, 40 characters max each).

### Change limits

Edit `src/constants/limits.ts`: title length, item length, tier-name length, max tiers, and max items. Validation and the input counters update automatically.

### Change the app icon or splash

Replace the files in `assets/images/` (`icon.png`, `android-icon-*.png`, `splash-icon.png`, `favicon.png`), or point `app.json` at new files. The iOS icon uses `assets/expo.icon`. These are still the Expo template's art; see [Known limitations](#9-known-limitations).

---

## 7. Adding a feature (recipe)

Example: a "Duplicate list" action.

1. **Logic:** add a pure function to `src/lib/tierlist.ts`, for example `duplicateTierList(list): TierList`. Give it new ids via `createId`. Never mutate the input.
2. **Test it:** add a case to `src/lib/__tests__/tierlist.test.ts`, then run `npm test`. Tests import with explicit `.ts` extensions so Node can run them directly. Keep `lib/tierlist.ts`, `lib/validation.ts`, `lib/ids.ts`, `lib/types.ts`, and `constants/{tiers,limits}.ts` free of React Native imports.
3. **State:** if it creates or removes lists, add a method to `src/state/tier-lists-context.tsx` that goes through `commit(...)`, so it autosaves and respects the "don't write before load" guard. If it changes a single list, just call `updateList(id, fn)`.
4. **UI:** add a button, for example in `MenuBody` inside `src/components/editor/editor-sheet.tsx`, or on `list-card.tsx`.
5. **New screen?** Add a file under `src/app/` (for example `src/app/list/[id]/share.tsx`) and register its title in `src/app/_layout.tsx`. Keep non-screen code outside `src/app/`.
6. Run `npm run typecheck`, `npm run lint`, and `npm test`.

**If you change the stored data shape**, bump `SCHEMA_VERSION` in `src/lib/storage.ts` and update `repairTierList` to convert old data. Never just rename fields, or users lose their lists.

**React Compiler is enabled** (`app.json` → `experiments.reactCompiler`). The lint rules enforce its constraints. For example, Reanimated shared values must use `.get()` and `.set()` rather than `.value` inside components, and you can't read refs during render. Fix lint errors rather than disabling them.

---

## 8. Troubleshooting

| Problem                                            | Fix                                                                                                                                                                           |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Expo Go says the project is incompatible           | Install the Expo Go version for **SDK 58**, or use an emulator. Run `npx expo-doctor`.                                                                                        |
| "Unable to resolve module …" after pulling changes | `npm install`, then `npx expo start -c` (clears the Metro cache).                                                                                                             |
| Version mismatch warnings                          | `npx expo install --fix`                                                                                                                                                      |
| Dragging doesn't start                             | Hold the item still for about 0.25 s before moving. Moving immediately scrolls instead, which is intended. You can also tap the item and use **Move to**.                     |
| The dragged chip appears offset from your finger   | It positions relative to the editor's root view, measured on layout. Rotating the device or changing split-screen size mid-drag can cause a brief offset. Drop and try again. |
| Edits show "Couldn't save … Retry"                 | Storage write failed (rare: full disk, OS restrictions). Free up space and tap **Retry**. Your changes are kept in memory meanwhile.                                          |
| Home shows "Saved data is damaged"                 | Tap **Try again**. If it persists, **Start fresh (keeps a backup)**. The old data stays under `rankit.tierlists.corrupt-backup` for manual recovery.                          |
| Lint complains about `react-hooks/...` rules       | These are React Compiler rules; see §7.                                                                                                                                       |
| Web: confirm dialogs look plain                    | Web uses the browser's `window.confirm`. This is intentional: React Native's `Alert` has no buttons on web.                                                                   |

---

## 9. Known limitations

- **Images come from the photo library only.** There's no camera capture and no web image search (there is no network or image API by design). On web, items are text only.
- Lists are stored in AsyncStorage and images as files. They can't be exported together yet, so moving to a new phone isn't supported.
- **No sharing, export, or import** yet. Lists exist only on one device.
- **One list at a time is edited.** There is no undo history, although Reset and the confirmations prevent accidents.
- Drag-and-drop drops the item **where your finger is**. There is no animated "make room" preview inside rows; the target row highlights instead.
- Auto-scroll works for the tier area. The Unranked pool scrolls normally but doesn't auto-scroll while dragging. It shows about 2 rows of tiles, so long unranked lists need a quick scroll before you pick up an item.
- **Fixed dark theme.** `userInterfaceStyle` is set to `dark`, and there is no light mode.
- **Template art:** the app icon and splash image are still the Expo template's. Replace them before publishing (§6).
- Some template dependencies are unused (`expo-device`, `expo-symbols`, `expo-glass-effect`, `@expo/ui`, `expo-image`, `expo-web-browser`). They are harmless and were left so the template still builds as generated. Remove them with `npm uninstall` if you want a leaner install.
- **Web works** (it bundles successfully) but is not the primary target. Drag-and-drop with a mouse uses the same long-press rule.

### Checks that were and weren't run

| Check                                                                                                          | Result                                                                                                                                                                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx tsc --noEmit`                                                                                             | Passes                                                                                                                                                                                                                                                                                                           |
| `npx expo lint` (ESLint + React Compiler rules)                                                                | Passes: 0 errors, 0 warnings                                                                                                                                                                                                                                                                                     |
| `npm test` (28 unit tests: moves, ordering, tiers, items, images, covers, tags, data repair, validation, duplicates, limits) | Passes: all pass                                                                                                                                                                                                                                                                                                 |
| `npx expo-doctor`                                                                                              | Passes: 20/20 checks                                                                                                                                                                                                                                                                                             |
| `npx expo export` for Android, iOS and web (full Metro + Babel + Reanimated/worklets bundle)                   | Passes: all three bundle                                                                                                                                                                                                                                                                                         |
| **Running on a physical device or emulator**                                                                   | **Not run.** The build environment has no phone, emulator, or simulator. Gestures (long-press drag, auto-scroll), the photo picker / crop / resize flow, layout on specific screen sizes, and VoiceOver/TalkBack behavior were **not** tested interactively. Do a hands-on pass in Expo Go before relying on it. |
| Component/UI tests (Jest + Testing Library)                                                                    | Not set up, to keep dependencies minimal. Only the pure logic is unit-tested.                                                                                                                                                                                                                                    |

---

## 10. Technical decisions (for maintainers)

- **Expo SDK 58**, React Native 0.88, React 19.3, TypeScript (strict), and **Expo Router** with a Stack.
- **Drag and drop** is built directly on **react-native-gesture-handler 3** (`usePanGesture` with `activateAfterLongPress`, `useTapGesture`, `useExclusiveGestures`) plus **react-native-reanimated 4**. Both are maintained by Software Mansion and already bundled with SDK 58, so they added **zero new dependencies**. `react-native-reanimated-dnd` was evaluated and rejected for three reasons:
  - it uses Gesture Handler's legacy builder API,
  - it leaves dropped items translated onto the drop slot instead of reflowing them into rows,
  - it measures drop zones only on layout, so they go stale inside a scrolling editor.
- **Storage:** one AsyncStorage key with a versioned JSON envelope, autosaved through a serialized write queue. The newest snapshot always wins, writes never overlap, failures are reported, and nothing writes before a successful load.
- **IDs:** `createId(prefix)` combines time, a counter, and randomness. IDs are created once and persisted, and they never change.
- **One modal at a time:** the editor uses a single centered dialog whose content switches (menu → rename → …). Stacking native modals is unreliable on iOS.
