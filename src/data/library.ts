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
  { id: 'peck-deck', name: 'Peck Deck Fly', muscle: 'Chest', equipment: 'Machine', prevWeight: 35, prevReps: 12, pr: 50 },
  { id: 'cable-fly', name: 'Cable Fly', muscle: 'Chest', equipment: 'Cable', prevWeight: 15, prevReps: 14, pr: 22 },
  { id: 'dips', name: 'Chest Dips', muscle: 'Chest', equipment: 'Bodyweight', prevWeight: 0, prevReps: 8, pr: 20 },
  { id: 'chest-press', name: 'Machine Chest Press', muscle: 'Chest', equipment: 'Machine', prevWeight: 45, prevReps: 10, pr: 65 },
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
  { id: 'jumping-jacks', name: 'Jumping Jacks', muscle: 'Legs', equipment: 'Bodyweight · Cardio', prevWeight: 0, prevReps: 30, pr: 60 },
  { id: 'high-knees', name: 'High Knees', muscle: 'Legs', equipment: 'Bodyweight · Cardio', prevWeight: 0, prevReps: 40, pr: 80 },
  { id: 'mountain-climber', name: 'Mountain Climbers', muscle: 'Core', equipment: 'Bodyweight · Cardio', prevWeight: 0, prevReps: 30, pr: 60 },
  { id: 'step-touch', name: 'Step Touch + Reach', muscle: 'Core', equipment: 'Bodyweight · Cardio', prevWeight: 0, prevReps: 40, pr: 80 },
];
export type Routine = { id: string; name: string; day: string; exerciseIds: string[]; ring: number };
export const ROUTINES: Routine[] = [
  { id: 'r1', name: 'Chest + tricep', day: 'Fridays', exerciseIds: ['bench', 'incline-db', 'peck-deck', 'cable-fly', 'dips', 'pushdown'], ring: 1 },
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

// ── Final build: per-exercise activation, kg history, photos, friend lifts ──
// Photos: Unsplash (stable CDN URLs, verified HTTP 200).
const U = (id: string) => `https://images.unsplash.com/photo-${id}?w=900&q=80&auto=format&fit=crop`;
export const PHOTOS = {
  gym: U('1534438327276-14e5300c3a48'), dumbbells: U('1517836357463-d25dfeac3438'),
  training: U('1571019613454-1cb2f99b2d8b'), home: U('1583454110551-21f2fa2afe61'),
  woman: U('1581009146145-b5ef050c2e1e'), barbell: U('1526506118085-60ce8714f8c5'),
  deadlift: U('1605296867304-46d5465a13f1'), kettlebell: U('1594381898411-846e7d193883'),
};
export const EX_PHOTO: Record<string, string> = {
  Chest: PHOTOS.barbell, Back: PHOTOS.deadlift, Legs: PHOTOS.dumbbells,
  Arms: PHOTOS.training, Shoulders: PHOTOS.woman, Glutes: PHOTOS.home, Core: PHOTOS.kettlebell,
};
// Where activation is highest in THIS exercise (primary first, %).
export const EX_ACTIVATION: Record<string, [string, number][]> = {
  bench: [['Chest', 100], ['Triceps', 78], ['Shoulders', 64], ['Core', 30]],
  'incline-db': [['Chest', 100], ['Shoulders', 82], ['Triceps', 66]],
  'peck-deck': [['Chest', 100], ['Shoulders', 38], ['Biceps', 18]],
  'cable-fly': [['Chest', 100], ['Shoulders', 52], ['Core', 34]],
  dips: [['Chest', 92], ['Triceps', 100], ['Shoulders', 70]],
  'chest-press': [['Chest', 100], ['Triceps', 72], ['Shoulders', 55]],
  'wall-push': [['Chest', 100], ['Triceps', 74], ['Shoulders', 58], ['Core', 40]],
  'lat-pull': [['Back', 100], ['Biceps', 76], ['Shoulders', 44]],
  row: [['Back', 100], ['Biceps', 68], ['Core', 36]],
  deadlift: [['Back', 88], ['Glutes', 100], ['Legs', 84], ['Core', 62]],
  squat: [['Legs', 100], ['Glutes', 86], ['Core', 54]],
  'leg-press': [['Legs', 100], ['Glutes', 78], ['Core', 28]],
  lunge: [['Legs', 100], ['Glutes', 82], ['Core', 48]],
  curl: [['Biceps', 100], ['Arms', 84]],
  pushdown: [['Triceps', 100], ['Shoulders', 30]],
  ohp: [['Shoulders', 100], ['Triceps', 72], ['Core', 44]],
  lateral: [['Shoulders', 100], ['Arms', 32]],
  bridge: [['Glutes', 100], ['Legs', 58], ['Core', 46]],
  'hip-thrust': [['Glutes', 100], ['Legs', 72], ['Core', 40]],
  march: [['Legs', 78], ['Core', 64], ['Glutes', 52]],
  plank: [['Core', 100], ['Shoulders', 56], ['Glutes', 42]],
  'jumping-jacks': [['Legs', 92], ['Shoulders', 70], ['Core', 48]],
  'high-knees': [['Legs', 100], ['Core', 72], ['Glutes', 60]],
  'mountain-climber': [['Core', 100], ['Legs', 78], ['Shoulders', 62]],
  'step-touch': [['Legs', 76], ['Core', 64], ['Shoulders', 58]],
};
// Last 6 sessions top-set kg (demo history; today's logged set appends live).
export const kgHistory = (ex: LibExercise): number[] => {
  const top = ex.prevWeight || ex.pr || 10;
  return [0.72, 0.78, 0.82, 0.88, 0.94, 1].map((f) => Math.round(top * f * 2) / 2);
};
export const BEGINNER_MODES = {
  muscle: { label: 'Muscle Building', mins: 15, exerciseIds: ['squat', 'wall-push', 'bridge', 'plank'],
    note: 'Slow reps, squeeze the muscle. Strength first, no jumping.' },
  cardio: { label: 'Cardio Burn', mins: 12, exerciseIds: ['march', 'step-touch', 'jumping-jacks', 'high-knees'],
    note: 'Keep moving, breathe hard, low impact options always allowed.' },
} as const;
export const EX_FORM: Record<string, string[]> = {
  'jumping-jacks': ['Stand tall, feet together, arms by your sides.', 'Jump feet wide while arms reach overhead.', 'Land soft on the front of your feet.', 'Low impact: step one foot out at a time.'],
  'high-knees': ['March fast, lifting knees toward hip height.', 'Pump opposite arm with each knee.', 'Stay tall — do not lean back.', 'Slow it down if form breaks; speed comes later.'],
  'mountain-climber': ['Hands under shoulders, body in one straight line.', 'Drive one knee to chest, then switch fast.', 'Hips stay level, core tight.', 'Step instead of run for the easy version.'],
  'step-touch': ['Step right, touch left foot beside it, reach arms up.', 'Step left and repeat — find a rhythm.', 'Add a small bounce when it feels easy.', 'Smile. Cardio you enjoy is cardio you repeat.'],
  'peck-deck': ['Seat set so handles sit at chest height.', 'Back flat on pad, chest tall, slight bend in elbows.',
    'Bring handles together in a wide hug — squeeze chest 1 second.', 'Open slowly until you feel a gentle chest stretch. Do not slam the stack.'],
  'cable-fly': ['Pulleys at shoulder height, one step forward, split stance.', 'Soft elbows, arms wide like hugging a tree.',
    'Bring hands together in front of chest, squeeze.', 'Return slowly — cables keep tension the whole way.'],
  bench: ['Feet planted, shoulder blades pinched into bench.', 'Grip just outside shoulders, wrists straight.',
    'Lower bar to mid-chest with control, elbows ~45 degrees.', 'Press up and slightly back. Lock out without bouncing.'],
  dips: ['Grip bars, shoulders down away from ears.', 'Lean chest slightly forward for more chest.',
    'Lower until upper arms are near parallel.', 'Press through palms, squeeze chest and triceps at top.'],
};
// Friends progression (demo circle data): top set kg per lift + 6-week trend.
export type FriendLift = { exercise: string; kg: number; trend: number[] };
export const FRIEND_LIFTS: Record<string, FriendLift[]> = {
  aarav: [
    { exercise: 'Lat Pulldown', kg: 55, trend: [40, 42.5, 45, 47.5, 52.5, 55] },
    { exercise: 'Bench Press', kg: 70, trend: [55, 57.5, 60, 62.5, 67.5, 70] },
    { exercise: 'Leg Press', kg: 140, trend: [110, 115, 120, 128, 134, 140] }],
  meera: [
    { exercise: 'Lat Pulldown', kg: 40, trend: [28, 30, 32.5, 35, 37.5, 40] },
    { exercise: 'Bench Press', kg: 42.5, trend: [30, 32.5, 35, 37.5, 40, 42.5] },
    { exercise: 'Hip Thrust', kg: 80, trend: [55, 60, 65, 70, 75, 80] }],
  kabir: [
    { exercise: 'Lat Pulldown', kg: 47.5, trend: [38, 40, 42.5, 42.5, 45, 47.5] },
    { exercise: 'Bench Press', kg: 60, trend: [48, 50, 52.5, 55, 57.5, 60] },
    { exercise: 'Leg Press', kg: 120, trend: [95, 100, 105, 110, 115, 120] }],
  sana: [
    { exercise: 'Lat Pulldown', kg: 50, trend: [36, 39, 42.5, 45, 47.5, 50] },
    { exercise: 'Bench Press', kg: 55, trend: [40, 44, 47.5, 50, 52.5, 55] },
    { exercise: 'Romanian Deadlift', kg: 85, trend: [60, 66, 70, 76, 80, 85] }],
};
