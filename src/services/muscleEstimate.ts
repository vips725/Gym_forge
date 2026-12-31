// Muscle-gain estimate service.
// HONEST NOTE: no vision model runs in this demo. The estimate is computed
// from the user's own logged data — weight change, measurements, workout
// volume and photo timeline length. A real body-composition vision API
// plugs into estimateMuscleChange() later; the UI stays the same.
// This is a motivational estimate, not a medical measurement.
export type MuscleEstimateInput = {
  weeks: number; workoutsPerWeek: number; weightChangeKg: number;
  armChangeCm: number; chestChangeCm: number; volumeReps: number; proteinOk: boolean;
};
export type MuscleGroupEstimate = { group: string; changePct: number; note: string };

export function estimateMuscleChange(input: MuscleEstimateInput) {
  const consistency = Math.min(1, (input.workoutsPerWeek / 4)) * Math.min(1, input.weeks / 8);
  const nutrition = input.proteinOk ? 1 : 0.7;
  const base = consistency * nutrition;
  const groups: MuscleGroupEstimate[] = [
    { group: 'Chest', changePct: +(base * 6 + input.chestChangeCm * 1.2).toFixed(1), note: 'Push work + chest measurement' },
    { group: 'Arms', changePct: +(base * 5 + input.armChangeCm * 2).toFixed(1), note: 'Push/pull volume + arm measurement' },
    { group: 'Shoulders', changePct: +(base * 4.5).toFixed(1), note: 'Overhead + push consistency' },
    { group: 'Legs', changePct: +(base * 7).toFixed(1), note: 'Squat volume — legs respond fastest' },
  ];
  const strengthGainPct = +(Math.min(45, input.volumeReps / 60 + base * 18)).toFixed(0);
  const retained = input.weightChangeKg >= 0
    ? 'Weight is stable/up while training — muscle likely retained or gained.'
    : 'Weight is down while training — strength work helps retain muscle.';
  return { groups, strengthGainPct, retained,
    disclaimer: 'Estimate from your logged data, not a medical scan. Photos + measurements make it sharper over time.' };
}
