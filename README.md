# GymForge — Every rep moves you forward

A mobile-first fitness app for beginners who stay consistent **together**.
Friends check in daily, cheer each other, earn XP/levels/badges, join a team
challenge, and log home meals in one tap. Missed a day? No guilt — a
5-minute soft comeback keeps the streak alive.

Built for the SKG Round 2 challenge. Opens in any browser, no login, no
install: onboarding is just name + goal (skippable), saved on the device.

## Run it

```bash
npm install
npx expo start --web        # develop
npx expo export --platform web   # production web build -> dist/
```

## Architecture (how the code is organised)

```
src/
  app/index.tsx        UI screens only: onboarding, Home, Workout flow,
                       Friends circle, Meals, Progress. Displays state,
                       calls services. No game rules live here.
  data/seed.ts         Demo data + types (friends, workout, meals, badges).
                       In production these are Postgres rows.
  services/game.ts     Pure game rules: XP/levels, check-in + soft-comeback
                       streak, team progress, leaderboard, calories, badges.
  services/storage.ts  Persistence layer: load/save app state as JSON
                       (localStorage on web; AsyncStorage on native).
```

Data flow: UI event → service function computes new state → React state
updates → `storage.saveState()` persists it → refresh restores everything.

## How a real backend plugs in

The service layer is the seam. Each local function maps to one REST endpoint,
so swapping local storage for a server does not touch the UI:

| Today (local)              | Production backend                          |
|----------------------------|---------------------------------------------|
| `storage.loadState()`      | `GET /me/state` (JWT auth)                  |
| `applyCheckIn()`           | `POST /check-ins`                           |
| cheer / nudge              | `POST /friends/:id/cheer` · `/nudge` (+push)|
| `addMeal()`                | `POST /meals`                               |
| `seed.ts` friends/workouts | Postgres tables: users, friendships,        |
|                            | workouts, check_ins, meals, badges          |

Planned stack: Node.js (Express/Nest) or Spring Boot API + PostgreSQL +
JWT auth (phone OTP, kept optional so first open stays instant), Redis for
leaderboard/streak jobs, push notifications for nudges. XP rules stay
server-side in production so they cannot be tampered with.

## Design

Exact SKG guide tokens: background `#050706`, cards `#0E1410–#151F16`,
pure black/white/charcoal Lyfta theme, no neon accent, Manrope font, phone-width
frame (max 430px) on desktop, floating glass bottom bar, solid white main
button. One clear action per screen.

## Honest notes

- Friends, meals and progress shown are sample/demo data, labelled in-app.
- Calorie target is a gentle guide, not medical or diet advice.
- Base Expo project + logo were pre-existing; screens, game rules, data and
  service layers were built for this challenge with AI assistance.

## API layer — install later
All AI features run through service files, so real APIs plug in without UI changes:
- `src/services/mealVision.ts` — `estimateMealFromPhoto()` → food vision API
- `src/services/coach.ts` — `askCoach()` → LLM API
- `src/services/shareCard.ts` — flex/share card: after a workout, a
  1080×1920 story image (day split, volume, streak, Forge Points) to
  share to Instagram Stories like Strava, or download as PNG. Public
  progress is the anti-lonely loop — friends see it and pull you back.
- `src/services/muscleEstimate.ts` — `estimateMuscleChange()` → body-composition vision API
Copy `.env.example` to `.env`, add keys there (never commit `.env`), then replace
each service body with the API call. Current demo logic is honest and labelled in-app:
food suggestions are user-confirmed, coach is rule-based on the form library,
muscle change is estimated from logged data. No keys are in this repo.

## Rewards, invite & anti-quit design (v6)
- Points: workout +50, streak day +20, new PR +100, friend joins +50,
  meal +10, cheer +5. Rewards store: Protein Bar 500 pts, shaker, guest
  pass, towel, form-check session. Redeem shows an in-app code (demo).
- Invite: personal code (GF-XXXX-0000), copy link, WhatsApp share,
  add friend by code (+50 pts).
- Why people quit, solved in-app: Comeback Mode (5-min, no guilt, streak
  never resets), daily variety, friend accountability, visible kg graphs,
  beginner 5-minute start. Quests with claimable points on Workouts.

## Real-time friends + gamification (v8)
- Live activity feed on Workouts + Circle: friends check in, hit PRs and
  complete quests in real time; toasts announce each event, PRs trigger a
  celebration overlay. Leaderboard and team challenge update from the same
  event stream. Circle chat shows typing indicators and live replies.
- Calendar: today carries a green tick; completed days keep white fill.
- Landing: Three.js rotating dumbbell hero (orbit rings + particles),
  black premium theme.
- Demo honesty: this build runs a local event simulator
  (`src/services/realtime.ts`) emitting the exact event shapes production
  will use. Production architecture: Socket.io gateway (auth via JWT) ->
  Redis pub/sub for fan-out across servers -> Postgres for durable
  check-ins/chat/PRs; presence + typing via ephemeral socket events;
  XP/points awarded server-side in a transaction so they cannot be faked;
  push notifications (FCM/APNs) for nudges when the app is closed.

## Refinements (Jan 2, pre-interview)
- **Food scanner**: camera/upload scan frame, item confirmation with quantity
  steppers, portion size, food-database search (22 Indian foods), meal delete.
  Demo scanner suggests items (filename-aware); user confirms — totals are real.
- **Beginner session choice**: Muscle Building vs Cardio Burn, different moves.
- **Weight log**: one entry/day (re-log updates), +/- steppers, delete, delta.
- **Rewards**: new drop of 4 every Monday (real-date rotation), next-week preview.
- **Form a Team** (left TEAM button, Coach on right): name team, pick friends,
  weekly goal, join by code, Duolingo-style friend codes.
- **Streak restore that works**: missed day puts streak at risk; Comeback
  session restores it (+1), freeze protects it, calendar marks restored days.
  "Demo: simulate missed day" button shows the flow live.
- **Personal records**: beat a starter record and it becomes YOUR PR with date,
  updated live when a set is ticked.
- **Playbook**: daily missions with claimable points, weekly boss, adventure
  shuffle, streak rescue center, tappable plan days.
- **Persistence**: meals, weight, PRs, streak/restored days, team, points,
  missions and plan all save to the device database (localStorage) and survive
  reload. Cloud backend plugs into the same storage seam (see table above).
