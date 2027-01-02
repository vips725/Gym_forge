// Meal photo estimation service.
// HONEST NOTE: there is no paid vision API key in this demo, so
// estimateMealFromPhoto does NOT truly recognise the photo yet. It returns
// common Indian home-food suggestions for the user to confirm, and the
// calorie/macro math below is real. A real vision API (e.g. a food
// recognition model) plugs into this one function later — the UI and the
// totals logic stay exactly the same.
export type FoodItem = { id: string; name: string; kcal: number; protein: number; carbs: number; fat: number; unit: string };
export type MealEstimate = { items: FoodItem[]; source: 'demo-suggestions' | 'vision-api' };

export const FOOD_DB: FoodItem[] = [
  { id: 'rice', name: 'Rice (1 cup cooked)', kcal: 205, protein: 4, carbs: 45, fat: 0, unit: 'cup' },
  { id: 'dal', name: 'Dal (1 bowl)', kcal: 180, protein: 9, carbs: 28, fat: 4, unit: 'bowl' },
  { id: 'roti', name: 'Roti (1 pc)', kcal: 105, protein: 3, carbs: 18, fat: 3, unit: 'pc' },
  { id: 'paneer', name: 'Paneer sabzi (1 bowl)', kcal: 280, protein: 14, carbs: 10, fat: 20, unit: 'bowl' },
  { id: 'chicken', name: 'Chicken curry (1 bowl)', kcal: 320, protein: 28, carbs: 8, fat: 19, unit: 'bowl' },
  { id: 'egg', name: 'Boiled egg (1 pc)', kcal: 78, protein: 6, carbs: 1, fat: 5, unit: 'pc' },
  { id: 'idli', name: 'Idli (2 pc) + sambar', kcal: 260, protein: 8, carbs: 48, fat: 3, unit: 'plate' },
  { id: 'dosa', name: 'Masala dosa (1 pc)', kcal: 380, protein: 8, carbs: 58, fat: 12, unit: 'pc' },
  { id: 'banana', name: 'Banana (1 pc)', kcal: 105, protein: 1, carbs: 27, fat: 0, unit: 'pc' },
  { id: 'milk', name: 'Milk (1 glass)', kcal: 150, protein: 8, carbs: 12, fat: 8, unit: 'glass' },
  { id: 'curd', name: 'Curd (1 bowl)', kcal: 120, protein: 6, carbs: 9, fat: 6, unit: 'bowl' },
  { id: 'salad', name: 'Salad (1 bowl)', kcal: 60, protein: 2, carbs: 10, fat: 1, unit: 'bowl' },
  { id: 'rajma', name: 'Rajma (1 bowl)', kcal: 230, protein: 12, carbs: 34, fat: 5, unit: 'bowl' },
  { id: 'chole', name: 'Chole (1 bowl)', kcal: 260, protein: 11, carbs: 36, fat: 8, unit: 'bowl' },
  { id: 'poha', name: 'Poha (1 plate)', kcal: 280, protein: 6, carbs: 48, fat: 7, unit: 'plate' },
  { id: 'upma', name: 'Upma (1 plate)', kcal: 300, protein: 7, carbs: 45, fat: 10, unit: 'plate' },
  { id: 'paratha', name: 'Aloo Paratha (1 pc)', kcal: 320, protein: 7, carbs: 42, fat: 14, unit: 'pc' },
  { id: 'biryani', name: 'Chicken Biryani (1 plate)', kcal: 650, protein: 32, carbs: 78, fat: 22, unit: 'plate' },
  { id: 'sprouts', name: 'Sprouts Chaat (1 bowl)', kcal: 180, protein: 11, carbs: 28, fat: 3, unit: 'bowl' },
  { id: 'whey', name: 'Whey Shake (1 scoop)', kcal: 120, protein: 24, carbs: 3, fat: 2, unit: 'scoop' },
  { id: 'peanut', name: 'Peanuts (30g)', kcal: 170, protein: 8, carbs: 5, fat: 14, unit: 'handful' },
  { id: 'oats', name: 'Oats + Milk (1 bowl)', kcal: 320, protein: 13, carbs: 48, fat: 8, unit: 'bowl' },
];

export const PORTIONS = [
  { id: 'small', label: 'SMALL', mult: 0.7 },
  { id: 'medium', label: 'MEDIUM', mult: 1 },
  { id: 'large', label: 'LARGE', mult: 1.4 },
] as const;

// Demo scanner: filename keywords first (egg.jpg, biryani.png...), else a
// common home-plate suggestion set. User confirms/edits every item and
// quantity before logging — totals math is real, recognition is demo.
export async function estimateMealFromPhoto(_photoUri: string, fileName = ''): Promise<MealEstimate> {
  await new Promise((r) => setTimeout(r, 1400)); // scanning feel
  const n = fileName.toLowerCase();
  const hits = FOOD_DB.filter((f) => n.includes(f.id) || n.includes(f.name.split(' ')[0].toLowerCase()));
  const pick = hits.length ? [...hits.map((f) => f.id), 'salad', 'curd']
    : ['rice', 'dal', 'roti', 'paneer', 'salad', 'curd'];
  return { items: FOOD_DB.filter((f) => [...new Set(pick)].includes(f.id)), source: 'demo-suggestions' };
}

export function mealTotals(items: FoodItem[], portionMult: number) {
  const sum = (k: keyof FoodItem) => Math.round(items.reduce((a, f) => a + (f[k] as number), 0) * portionMult);
  return { kcal: sum('kcal'), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat') };
}
