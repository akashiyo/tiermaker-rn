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
    title: 'Best fruits',
    items: ['Mango', 'Strawberry', 'Banana', 'Apple', 'Pineapple', 'Kiwi', 'Grapes', 'Watermelon', 'Pear', 'Cherry'],
  },
  {
    id: 'breakfast',
    name: 'Breakfast',
    emoji: '🥞',
    title: 'Breakfast foods',
    items: ['Pancakes', 'Waffles', 'Croissant', 'Cereal', 'Omelette', 'Toast', 'Yogurt', 'Porridge', 'Bagel'],
  },
  {
    id: 'pizza',
    name: 'Pizza toppings',
    emoji: '🍕',
    title: 'Pizza toppings',
    items: ['Mozzarella', 'Pepperoni', 'Mushrooms', 'Olives', 'Pineapple', 'Onions', 'Peppers', 'Basil', 'Ham', 'Anchovies'],
  },
  {
    id: 'weekend',
    name: 'Weekend plans',
    emoji: '🏕️',
    title: 'Weekend activities',
    items: ['Hiking', 'Movie night', 'Board games', 'Brunch', 'Sleeping in', 'Museum', 'Beach day', 'Cooking', 'Gaming'],
  },
  {
    id: 'seasons',
    name: 'Seasons & weather',
    emoji: '🌦️',
    title: 'Seasons and weather',
    items: ['Spring', 'Summer', 'Autumn', 'Winter', 'Rainy day', 'Snow day', 'Heatwave', 'Foggy morning'],
  },
];
