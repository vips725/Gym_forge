// Lyfta-style training data: routines, exercise library, set logging.
// Original content; layout pattern learned from Lyfta (routines, previous
// performance beside today's sets, RPE, rest timer, PRs, volume).
export type LibExercise = {
  id: string; name: string; muscle: string; equipment: string;
  prevWeight: number; prevReps: number; pr: number; detailIdx?: number;
};
export const MUSCLES = ['All', 'Chest', 'Back', 'Legs', 'Arms', 'Shoulders', 'Glutes', 'Core'];
export const LIBRARY: LibExercise[] = [
  { id: 'bench', name: 'Bench Press', muscle: 'Chest', equipment: 'Barbell', prevWeight: 60, prevReps: 8, pr: 75 },
  { id: 'incline-db', name: 'Incline Dumbbell Press', muscle: 'Chest', equipment: 'Dumbbell', prevWeight: 22, prevReps: 10, pr: 28 },
  { id: 'wall-push', name: 'Wall Push-Ups', muscle: 'Chest', equipment: 'Bodyweight', prevWeight: 0, prevReps: 8, pr: 15, detailIdx: 1 },
  { id: 'lat-pull', name: 'Lat Pulldown', muscle: 'Back', equipment: 'Cable', prevWeight: 45, prevReps: 10, pr: 60 },
  { id: 'row', name: 'Seated Cable Row', muscle: 'Back', equipment: 'Cable', prevWeight: 40, prevReps: 12, pr: 55 },
  { id: 'deadlift', name: 'Romanian Deadlift', muscle: 'Back', equipment: 'Barbell', prevWeight: 70, prevReps: 8, pr: 100 },
  { id: 'squat', name: 'Bodyweight Squats', muscle: 'Legs', equipment: 'Bodyweight', prevWeight: 0, prevReps: 10, pr: 25, detailIdx: 0 },
  { id: 'leg-press', name: 'Leg Press', muscle: 'Legs', equipment: 'Machine', prevWeight: 120, prevReps: 10, pr: 160 },
  { id: 'lunge', name: 'Walking Lunges', muscle: 'Legs', equipment: 'Dumbbell', prevWeight: 14, prevReps: 12, pr: 20 },
  { id: 'curl', name: 'Dumbbell Curl', muscle: 'Arms', equipment: 'Dumbbell', prevWeight: 12, prevReps: 12, pr: 16 },
  { id: 'pushdown', name: 'Tricep Pushdown', muscle: 'Arms', equipment: 'Cable', prevWeight: 25, prevReps: 12, pr: 35 },
  { id: 'ohp', name: 'Overhead Press', muscle: 'Shoulders', equipment: 'Barbell', prevWeight: 35, prevReps: 8, pr: 45 },
  { id: 'lateral', name: 'Lateral Raise', muscle: 'Shoulders', equipment: 'Dumbbell', prevWeight: 8, prevReps: 14, pr: 12 },
  { id: 'bridge', name: 'Glute Bridge', muscle: 'Glutes', equipment: 'Bodyweight', prevWeight: 0, prevReps: 12, pr: 30, detailIdx: 2 },
  { id: 'hip-thrust', name: 'Hip Thrust', muscle: 'Glutes', equipment: 'Barbell', prevWeight: 60, prevReps: 10, pr: 90 },
  { id: 'march', name: 'March in Place', muscle: 'Core', equipment: 'Bodyweight', prevWeight: 0, prevReps: 2, pr: 5, detailIdx: 3 },
  { id: 'plank', name: 'Plank', muscle: 'Core', equipment: 'Bodyweight', prevWeight: 0, prevReps: 45, pr: 90 },
];
export type Routine = { id: string; name: string; day: string; exerciseIds: string[]; ring: number };
export const ROUTINES: Routine[] = [
  { id: 'r1', name: 'Chest + tricep', day: 'Fridays', exerciseIds: ['bench', 'incline-db', 'pushdown'], ring: 1 },
  { id: 'r2', name: 'Back + bicep + legs', day: 'Mondays', exerciseIds: ['lat-pull', 'row', 'curl', 'leg-press'], ring: 2 },
  { id: 'r3', name: 'Beginner Full Body', day: 'Any day · 15 min', exerciseIds: ['squat', 'wall-push', 'bridge', 'march'], ring: 3 },
  { id: 'r4', name: 'Shoulders + arms', day: 'Wednesdays', exerciseIds: ['ohp', 'lateral', 'curl', 'pushdown'], ring: 4 },
  { id: 'r5', name: 'Legs + glutes', day: 'Saturdays', exerciseIds: ['leg-press', 'lunge', 'hip-thrust', 'bridge'], ring: 5 },
];
export type SetLog = { weight: string; reps: string; rpe: string; done: boolean; type: 'warm' | 'work' | 'drop' };
export const emptySets = (ex: LibExercise): SetLog[] => [1, 2, 3].map(() => ({
  weight: ex.prevWeight ? String(ex.prevWeight) : '', reps: String(ex.prevReps), rpe: '8', done: false, type: 'work' as const,
}));

// Muscle activation per routine: primary = full activation, secondary = support.
export const ACTIVATION: Record<string, { primary: string[]; secondary: string[]; note: string }> = {
  r1: { primary: ['Chest', 'Triceps'], secondary: ['Shoulders', 'Core'],
    note: 'Full chest activation — upper, mid and lower fibres — with triceps finishing every press.' },
  r2: { primary: ['Back', 'Biceps', 'Legs'], secondary: ['Glutes', 'Core'],
    note: 'Lats and upper back pull first, biceps assist, legs drive the biggest volume of the week.' },
  r3: { primary: ['Legs', 'Chest', 'Glutes'], secondary: ['Core', 'Shoulders'],
    note: 'Whole body switches on gently — perfect first day, no equipment.' },
  r4: { primary: ['Shoulders', 'Arms'], secondary: ['Triceps', 'Core'],
    note: 'Delts cap the shoulder, arms fill the sleeves — controlled reps, full range.' },
  r5: { primary: ['Legs', 'Glutes'], secondary: ['Core', 'Back'],
    note: 'Quads, hamstrings and glutes — the biggest muscles, the biggest volume.' },
};
