// Real-time circle layer.
// Demo build: a local event simulator emits the same event shapes the
// production WebSocket gateway will send, so the UI is already wired for
// live data (feed, toasts, leaderboard, team challenge, chat typing).
// Production plan (see README): Socket.io gateway -> Redis pub/sub ->
// Postgres; events below are the wire contract.
export type LiveEvent = {
  id: number; kind: 'checkin' | 'pr' | 'streak' | 'chat' | 'quest';
  friendId: string; friendName: string; text: string; xp: number; at: string;
};
export const LIVE_SCRIPT: Omit<LiveEvent, 'id' | 'at'>[] = [
  { kind: 'checkin', friendId: 'kabir', friendName: 'Kabir', text: 'Kabir checked in — Back + bicep started', xp: 40 },
  { kind: 'pr', friendId: 'aarav', friendName: 'Aarav', text: 'Aarav hit a new PR — Bench Press 77.5 kg', xp: 100 },
  { kind: 'streak', friendId: 'sana', friendName: 'Sana', text: 'Sana is on a 10-day streak', xp: 20 },
  { kind: 'checkin', friendId: 'sana', friendName: 'Sana', text: 'Sana finished Walk With a Friend · 20 min', xp: 50 },
  { kind: 'quest', friendId: 'meera', friendName: 'Meera', text: 'Meera completed the daily quest', xp: 30 },
  { kind: 'pr', friendId: 'kabir', friendName: 'Kabir', text: 'Kabir hit a new PR — Lat Pulldown 60 kg', xp: 100 },
];
export const SEED_FEED: LiveEvent[] = [
  { id: 1, kind: 'checkin', friendId: 'aarav', friendName: 'Aarav', text: 'Aarav finished Push Day · 18 min', xp: 50, at: '12 min ago' },
  { id: 2, kind: 'checkin', friendId: 'meera', friendName: 'Meera', text: 'Meera finished Morning walk + core', xp: 50, at: '38 min ago' },
  { id: 3, kind: 'streak', friendId: 'sana', friendName: 'Sana', text: 'Sana is cheering today — rest day', xp: 5, at: '1 hr ago' },
];
