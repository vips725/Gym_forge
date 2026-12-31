// Exercise library — form detail like big training apps (Nike Training /
// Strong / Fitbod layout pattern, original content). Poses are joint points
// [x,y] in a 200x220 box; the UI animates start -> mid -> end -> start.
export type Pose = Record<'head'|'neck'|'hip'|'kneeF'|'ankleF'|'kneeB'|'ankleB'|'shoulder'|'elbow'|'hand', [number, number]>;
export type ExerciseDetail = {
  name: string; detail: string; xp: number; sets: string; restSec: number;
  muscles: string[]; breathing: string; form: string[]; mistakes: string[];
  poses: [Pose, Pose, Pose];
};
const P = (head:[number,number],neck:[number,number],hip:[number,number],kneeF:[number,number],ankleF:[number,number],
  kneeB:[number,number],ankleB:[number,number],shoulder:[number,number],elbow:[number,number],hand:[number,number]): Pose =>
  ({ head, neck, hip, kneeF, ankleF, kneeB, ankleB, shoulder, elbow, hand });

export const EXERCISE_DETAILS: ExerciseDetail[] = [
  {
    name: 'Bodyweight Squats', detail: '3 sets × 10 reps', xp: 30, sets: '3 × 10', restSec: 45,
    muscles: ['Quads', 'Glutes', 'Core'],
    breathing: 'Breathe in as you sit down. Breathe out as you stand up.',
    form: ['Feet shoulder-width apart, toes slightly out.', 'Push hips back like sitting on a chair.',
      'Knees track over toes, chest stays tall.', 'Go as low as comfortable — thighs near parallel.',
      'Drive through heels to stand, squeeze glutes at top.'],
    mistakes: ['Knees caving inward', 'Heels lifting off the floor', 'Rounding the lower back', 'Dropping down too fast'],
    poses: [
      P([100,28],[100,48],[100,105],[102,150],[100,198],[96,150],[94,198],[100,56],[122,86],[140,84]),
      P([104,52],[102,72],[86,118],[116,146],[104,198],[110,150],[96,198],[102,80],[128,96],[150,92]),
      P([108,74],[104,94],[72,128],[124,142],[106,198],[118,148],[96,198],[104,102],[132,108],[156,100]),
    ],
  },
  {
    name: 'Wall Push-Ups', detail: '3 sets × 8 reps', xp: 30, sets: '3 × 8', restSec: 40,
    muscles: ['Chest', 'Triceps', 'Shoulders'],
    breathing: 'Breathe in as you lean toward the wall. Breathe out as you push away.',
    form: ['Hands on wall at shoulder height, shoulder-width.', 'Step feet back, body in one straight line.',
      'Bend elbows, bring chest toward the wall.', 'Keep core tight — no sagging hips.',
      'Push through palms back to straight arms.'],
    mistakes: ['Hips sagging or sticking out', 'Elbows flaring wide', 'Only moving the head, not the chest', 'Holding your breath'],
    poses: [
      P([128,44],[118,62],[82,112],[66,156],[52,198],[60,156],[44,198],[116,68],[140,92],[168,84]),
      P([140,52],[128,70],[86,116],[68,158],[52,198],[62,158],[44,198],[126,76],[146,104],[168,84]),
      P([150,60],[138,78],[90,120],[70,160],[52,198],[64,160],[44,198],[136,84],[152,116],[168,84]),
    ],
  },
  {
    name: 'Glute Bridge', detail: '2 sets × 12 reps', xp: 25, sets: '2 × 12', restSec: 40,
    muscles: ['Glutes', 'Hamstrings', 'Core'],
    breathing: 'Breathe out as hips lift. Breathe in as they lower slowly.',
    form: ['Lie on your back, knees bent, feet flat near hips.', 'Arms by your sides, palms down.',
      'Push through heels, lift hips to a straight line.', 'Squeeze glutes hard for 1 second at top.',
      'Lower slowly — do not just drop.'],
    mistakes: ['Pushing through toes instead of heels', 'Arching the lower back at top', 'Knees falling outward', 'Rushing the lowering phase'],
    poses: [
      P([34,168],[52,172],[104,176],[138,146],[150,196],[130,150],[140,196],[56,176],[44,192],[30,196]),
      P([34,168],[52,170],[106,156],[140,142],[150,196],[132,146],[140,196],[56,174],[44,192],[30,196]),
      P([34,166],[52,168],[108,138],[142,138],[150,196],[134,142],[140,196],[56,172],[44,192],[30,196]),
    ],
  },
  {
    name: 'March in Place', detail: '2 minutes, easy pace', xp: 15, sets: '2 min', restSec: 30,
    muscles: ['Hip flexors', 'Calves', 'Heart & lungs'],
    breathing: 'Steady rhythm — breathe in for 2 steps, out for 2 steps.',
    form: ['Stand tall, shoulders relaxed.', 'Lift one knee toward hip height.',
      'Swing the opposite arm, like walking.', 'Land softly on the ball of your foot.',
      'Keep a pace where you can still talk.'],
    mistakes: ['Leaning back as knees lift', 'Stomping flat-footed', 'Holding breath', 'Going too fast to keep form'],
    poses: [
      P([100,28],[100,48],[100,105],[104,150],[102,198],[96,150],[94,198],[100,56],[84,84],[76,112]),
      P([100,26],[100,46],[100,103],[126,122],[118,164],[94,150],[92,198],[100,54],[120,78],[134,100]),
      P([100,28],[100,48],[100,105],[96,150],[94,198],[74,122],[82,164],[100,56],[80,78],[66,100]),
    ],
  },
];
