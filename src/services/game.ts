// Game rules — pure functions, no UI. Each function maps 1:1 to a future
// backend endpoint, e.g. POST /check-ins, POST /friends/:id/cheer.
// Keeping rules here means the UI only displays state and calls services.
import type { Friend, Meal } from '../data/seed';

export const XP_PER_LEVEL = 500;
export const levelOf = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1;
export const levelProgress = (xp: number) => (xp % XP_PER_LEVEL) / XP_PER_LEVEL;
export const xpToNextLevel = (xp: number) => XP_PER_LEVEL - (xp % XP_PER_LEVEL);

// Check-in: finishing today's workout. Soft comeback = streak pauses on a
// missed day instead of resetting to zero, so returning never feels like loss.
export function applyCheckIn(state: { xp: number; streak: number; checkins: number }, workoutXp: number) {
  return { xp: state.xp + workoutXp, streak: state.streak + 1, checkins: state.checkins + 1 };
}

export const XP_CHEER = 5;
export const XP_MEAL = 10;
export const XP_ONBOARDING = 20;

export function teamProgress(friends: Friend[], doneToday: boolean) {
  const done = friends.filter((f) => f.done).length + (doneToday ? 1 : 0);
  return { done, total: friends.length + 1, ratio: done / (friends.length + 1) };
}

export function leaderboard(friends: Friend[], you: Friend) {
  return [...friends, you].sort((a, b) => b.xp - a.xp);
}

export function totalCalories(meals: Meal[]) {
  return meals.reduce((sum, m) => sum + m.kcal, 0);
}

export function badgeEarned(badge: { need: number; kind: string }, checkins: number, cheers: number) {
  return badge.kind === 'cheers' ? cheers >= badge.need : checkins >= badge.need;
}
