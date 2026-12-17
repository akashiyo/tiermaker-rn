/**
 * Offline sample packs offered on the "New tier list" screen.
 * Add, remove, or edit packs freely — they are plain text.
 */
export interface SamplePack {
  id: string;
  name: string;
  emoji: string;
  title: string;
  items: string[];
}

export const SAMPLE_PACKS: readonly SamplePack[] = [
  {
    id: 'fruits',
    name: 'Fruits',
    emoji: '🍓',
    title: 'Meilleurs fruits',
    items: ['Mangue', 'Fraise', 'Banane', 'Pomme', 'Ananas', 'Kiwi', 'Raisin', 'Pastèque', 'Poire', 'Cerise'],
  },
  {
    id: 'breakfast',
    name: 'Petit-déj',
    emoji: '🥞',
    title: 'Petits-déjeuners',
    items: ['Crêpes', 'Gaufres', 'Croissant', 'Céréales', 'Omelette', 'Tartines', 'Yaourt', 'Porridge', 'Pain au chocolat'],
  },
  {
    id: 'pizza',
    name: 'Garnitures de pizza',
    emoji: '🍕',
    title: 'Garnitures de pizza',
    items: ['Mozzarella', 'Pepperoni', 'Champignons', 'Olives', 'Ananas', 'Oignons', 'Poivrons', 'Basilic', 'Jambon', 'Anchois'],
  },
  {
    id: 'weekend',
    name: 'Week-end',
    emoji: '🏕️',
    title: 'Activités du week-end',
    items: ['Randonnée', 'Soirée film', 'Jeux de société', 'Brunch', 'Grasse matinée', 'Musée', 'Journée plage', 'Cuisine', 'Jeux vidéo'],
  },
  {
    id: 'seasons',
    name: 'Saisons et météo',
    emoji: '🌦️',
    title: 'Saisons et météo',
    items: ['Printemps', 'Été', 'Automne', 'Hiver', 'Jour de pluie', 'Jour de neige', 'Canicule', 'Matin brumeux'],
  },
];
