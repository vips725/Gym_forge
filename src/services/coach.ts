// AI coach service.
// HONEST NOTE: demo coach is rule-based, grounded in the app's own exercise
// library and the user's live state (calories left, streak, done today).
// An LLM API plugs into askCoach() later — same interface, smarter answers.
// General form/food guidance only, no medical advice.
import { EXERCISE_DETAILS } from '../data/exercises';

export type CoachContext = { name: string; streak: number; doneToday: boolean; kcalLeft: number; goal: string };

export const QUICK_PROMPTS = [
  'Fix my squat form', 'What should I eat today?', 'I missed 3 days',
  'Push-up form tips', 'Motivate me', 'How much protein?',
];

export async function askCoach(question: string, ctx: CoachContext): Promise<string> {
  await new Promise((r) => setTimeout(r, 800)); // typing feel
  const q = question.toLowerCase();
  const ex = EXERCISE_DETAILS.find((e) =>
    q.includes(e.name.split(' ')[1]?.toLowerCase() || '___') || q.includes(e.name.toLowerCase().split(' ')[0]));
  if (q.includes('squat')) return formAnswer(EXERCISE_DETAILS[0]);
  if (q.includes('push')) return formAnswer(EXERCISE_DETAILS[1]);
  if (q.includes('bridge') || q.includes('glute')) return formAnswer(EXERCISE_DETAILS[2]);
  if (q.includes('march') || q.includes('walk')) return formAnswer(EXERCISE_DETAILS[3]);
  if (ex && (q.includes('form') || q.includes('how'))) return formAnswer(ex);
  if (q.includes('eat') || q.includes('food') || q.includes('meal') || q.includes('calorie')) {
    if (ctx.kcalLeft > 900) return `You have about ${ctx.kcalLeft} kcal left today, ${ctx.name}. A solid home meal works: dal + rice + curd, or paneer wrap + banana. Log it in Meals — photo scan makes it one tap.`;
    if (ctx.kcalLeft > 350) return `About ${ctx.kcalLeft} kcal left. Keep it light and protein-first: boiled eggs, curd bowl, or idli sambar. You are on track.`;
    return `You are near today's guide (${ctx.kcalLeft} kcal left). Water, a fruit, or a small milk glass is enough. No guilt — tomorrow resets.`;
  }
  if (q.includes('protein')) return 'Simple rule for beginners: a palm-size protein at each meal — dal, paneer, egg, chicken, curd, or milk. No powder needed to start.';
  if (q.includes('miss') || q.includes('skip') || q.includes('break') || q.includes('comeback'))
    return `Missed days do not erase progress, ${ctx.name}. Your ${ctx.streak}-day streak pauses, it does not reset. Do the 5-minute comeback in Playbook today — that single session restarts the habit.`;
  if (q.includes('motivat') || q.includes('quit') || q.includes('bore') || q.includes('tired'))
    return ctx.doneToday
      ? `You already showed up today. That is the whole game. Rest, eat well, and let your circle carry tomorrow's motivation.`
      : `Motivation follows action, not the other way. Put shoes on, do 10 squats. If you still want to stop after that, stop — you still moved forward.`;
  if (q.includes('streak')) return `Your streak is ${ctx.streak} days. Protect it with the smallest session on hard days — 5 minutes counts the same as 50 for the habit.`;
  if (q.includes('weight') || q.includes('muscle'))
    return 'Compare body photos every 4 weeks in Playbook, same light and pose. Weight moves daily; photos and measurements tell the real story over a month.';
  return `Good question. For your goal (${ctx.goal.toLowerCase()}), the highest-value move today is ${ctx.doneToday ? 'a protein-rich meal and good sleep' : "today's 15-minute session"}. Ask me about form, food, or comeback days and I will go deeper.`;
}

function formAnswer(e: typeof EXERCISE_DETAILS[number]) {
  return `${e.name} — ${e.sets}, rest ${e.restSec}s.\n${e.form.map((f, i) => `${i + 1}. ${f}`).join('\n')}\nWatch out: ${e.mistakes[0].toLowerCase()}.\n${e.breathing} Open the exercise to see the 3D form.`;
}
