// Seed / demo data. In a real backend these rows would come from Postgres
// tables: users, friendships, workouts, meals, check_ins. Sample profiles
// only — no real people's data.
export type Friend = { id: string; name: string; emoji: string; streak: number; xp: number; done: boolean; note: string };
export type Meal = { name: string; kcal: number };

export const SEED_FRIENDS: Friend[] = [
  { id: 'aarav', name: 'Aarav', emoji: '🦁', streak: 6, xp: 1240, done: true, note: 'Finished Push Day · 18 min' },
  { id: 'meera', name: 'Meera', emoji: '🌸', streak: 4, xp: 980, done: true, note: 'Morning walk + core · 15 min' },
  { id: 'kabir', name: 'Kabir', emoji: '⚡', streak: 2, xp: 760, done: false, note: 'Planned for 7 PM' },
  { id: 'sana', name: 'Sana', emoji: '🌙', streak: 9, xp: 1510, done: false, note: 'Rest day — cheering today' },
];

export const WORKOUT = [
  { name: 'Bodyweight Squats', detail: '3 sets × 10 reps', xp: 30 },
  { name: 'Wall Push-Ups', detail: '3 sets × 8 reps', xp: 30 },
  { name: 'Glute Bridge', detail: '2 sets × 12 reps', xp: 25 },
  { name: 'March in Place', detail: '2 minutes, easy pace', xp: 15 },
];

export const QUICK_MEALS: Meal[] = [
  { name: 'Dal + Rice Bowl', kcal: 450 }, { name: 'Paneer Wrap', kcal: 380 },
  { name: 'Banana + Milk', kcal: 210 }, { name: 'Idli Sambar (2 pc)', kcal: 260 },
  { name: 'Egg Bhurji + Toast', kcal: 320 }, { name: 'Fruit Bowl', kcal: 150 },
];

export const SEED_MEALS: Meal[] = [
  { name: 'Idli Sambar (2 pc)', kcal: 260 }, { name: 'Banana + Milk', kcal: 210 },
];

export const BADGES = [
  { icon: '🌱', name: 'First Rep', why: 'Finish your first workout', need: 1, kind: 'checkins' },
  { icon: '🔥', name: '3-Day Spark', why: 'Show up 3 days in a row', need: 3, kind: 'checkins' },
  { icon: '🤝', name: 'Good Teammate', why: 'Cheer a friend 5 times', need: 5, kind: 'cheers' },
  { icon: '🏆', name: 'Week One Done', why: 'Complete 7 check-ins', need: 7, kind: 'checkins' },
];

export const GOALS = ['Build a habit', 'Get stronger', 'Feel more active', 'Train with friends'];
export const DAILY_KCAL_GOAL = 2000; // gentle demo guide, not medical advice
export const TEAM_CHALLENGE = { title: '20 check-ins this week', done: 13, total: 20 };
