// GymForge — SKG Round 2. One idea: friends keep each other consistent.
// Design: Lyfta-style gym log (Vipul's reference) — pure black, charcoal
// rounded cards, huge white numbers, ring progress, dot calendar, minimal
// line icons. Landing keeps his editorial "THE GRIND NEVER STOPS" screen.
// Pure black / white / charcoal only — no neon accent (Vipul override).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Polyline, Line as SvgLine } from 'react-native-svg';
import { LayoutGrid, CalendarDays, BarChart3, MessageCircle, SlidersHorizontal, Plus, Search,
  ChevronRight, ArrowLeft, Check, Send, Camera, Timer, Settings, Dumbbell, Users, Utensils,
  BookOpen, Play, Pause, Trophy, Flame, Wind, TriangleAlert, X, Gift, UserPlus, Copy, Share2, Coins, Zap, HeartHandshake, Shuffle, TrendingUp, Clock3 } from 'lucide-react';

import { BADGES, DAILY_KCAL_GOAL, GOALS, QUICK_MEALS, SEED_FRIENDS, TEAM_CHALLENGE, type Friend } from '../data/seed';
import { XP_CHEER, XP_MEAL, XP_ONBOARDING, badgeEarned, leaderboard as buildLeaderboard,
  levelOf, levelProgress, teamProgress, totalCalories, xpToNextLevel } from '../services/game';
import { loadState, saveState } from '../services/storage';
import { useFonts } from 'expo-font';
import { EXERCISE_DETAILS } from '../data/exercises';
import { ACTIVATION, BEGINNER_MODES, EX_ACTIVATION, EX_FORM, FRIEND_LIFTS, LIBRARY, MUSCLES, PHOTOS, ROUTINES, emptySets, kgHistory, type LibExercise, type SetLog } from '../data/library';
import { FOOD_DB, PORTIONS, estimateMealFromPhoto, mealTotals, type FoodItem } from '../services/mealVision';
import { ExerciseScene, ExerciseThumb, MuscleIcon } from '../components/ExerciseScene';
import { estimateMuscleChange } from '../services/muscleEstimate';
import { Hero3D } from '../components/figures';
import { LIVE_SCRIPT, SEED_FEED, type LiveEvent } from '../services/realtime';
import { QUICK_PROMPTS, askCoach } from '../services/coach';
import { downloadFlexCard, shareFlexCard } from '../services/shareCard';

const C = { bg: '#000000', card: '#17171A', card2: '#1E1E22', card3: '#26262C',
  accent: '#FFFFFF', accentText: '#000000', text: '#FFFFFF', sub: '#9B9BA1', faint: '#5F5F66',
  line: 'rgba(255,255,255,0.07)' };
const DISPLAY = 'Manrope'; const LIME = '#B7FF00';
const BODY = 'Manrope';

type ChatMsg = { id: number; from: string; text: string; kind?: 'cheer' | 'nudge' | 'invite' };
const SEED_CHAT: ChatMsg[] = [
  { id: 1, from: 'Sana', text: 'Day 9 done. Rest day today, cheering for everyone.' },
  { id: 2, from: 'Aarav', text: 'Push day finished in 18 min. Who is in for tomorrow 7 AM?', kind: 'invite' },
  { id: 3, from: 'Meera', text: 'I am in. Morning walk + core again.' },
  { id: 4, from: 'Kabir', text: 'Mine is planned for 7 PM. Nudge me if I go quiet.' },
];
const WEEK_PLAN = [
  ['MON', 'Back + bicep + legs', '35 min'], ['TUE', 'Walk + Core', '12 min'],
  ['WED', 'Beginner Full Body', '15 min'], ['THU', 'Rest / Stretch', '5 min'],
  ['FRI', 'Chest + tricep', '35 min'], ['SAT', 'Walk With a Friend', '20 min'],
  ['SUN', 'Rest. Plan the week.', '—'],
];
const USP = [
  ['Forge Points, real rewards', 'Workout +50, PR +100. Rewards rotate every week — protein bar, protein shake, guest pass. Progress you can actually collect, not just watch.'],
  ['Duolingo-style streak restoring', 'Missed a day? Streak-freeze + 5-minute Comeback Mode restores your streak — never resets to zero, no guilt. Other apps punish you. We bring you back.'],
  ['Friends, not followers', 'Your circle sees check-ins live, cheers, nudges and trains together. Nobody notices a skipped day in other apps — here they do, kindly.'],
  ['Learn the muscle', 'Every exercise shows which muscle switches on, 3D machine form and your kg graph. Beginners stop guessing.'],
  ['Weekly team quest', 'One shared goal with friends, winnable every week. Collection of badges and rewards keeps day 2 and day 7 exciting.'],
  ['Flex your progress', 'Finish a workout and share a story card — chest day, volume, streak, points — like Strava. Friends see it, reply, and you never train feeling alone.'],
];
const initials = (n: string) => n.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const pad = (n: number) => String(n).padStart(2, '0');
const lbs = (kg: number) => Math.round(kg * 2.20462);
// Real-time calendar helpers — everything derives from the actual today.
const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const TODAY = new Date(); const TODAY_ISO = isoOf(TODAY);
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const fmtDay = (d: Date) => `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
// Monday-start week containing today, with real dates.
const weekDates = () => { const mon = new Date(TODAY); const shift = (TODAY.getDay() + 6) % 7;
  mon.setDate(TODAY.getDate() - shift);
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d; }); };

// Lyfta ring: thin white arc on dark track, number in the middle.
function Ring({ value, size = 74, label }: { value: number; size?: number; label: string }) {
  const r = (size - 8) / 2, circ = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#2C2C32" strokeWidth={4} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={LIME} strokeWidth={4} fill="none"
          strokeDasharray={`${circ}`} strokeDashoffset={circ * (1 - Math.min(1, Math.max(0, value)))}
          strokeLinecap="round" />
      </Svg>
      <Text style={s.ringLabel}>{label}</Text>
    </View>
  );
}
function Card({ children, style }: any) { return <View style={[s.card, style]}>{children}</View>; }
function Label({ children }: any) { return <Text style={s.label}>{children}</Text>; }
function Bar({ value }: { value: number }) {
  return <View style={s.barTrack}><View style={[s.barFill, { width: `${Math.min(100, Math.max(0, value * 100))}%`,
    backgroundColor: LIME }]} /></View>;
}
function MainButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [s.mainBtn, pressed && { opacity: 0.85 }]}>
    <Text style={s.mainBtnText}>{label}</Text></Pressable>;
}
function GhostButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [s.ghostBtn, pressed && { opacity: 0.7 }]}>
    <Text style={s.ghostBtnText}>{label}</Text></Pressable>;
}
function Avatar({ name, done, size = 42 }: { name: string; done?: boolean; size?: number }) {
  return <View style={[s.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
    <Text style={s.avatarText}>{initials(name)}</Text>
    {done ? <View style={s.doneDot} /> : null}
  </View>;
}
function ScreenHead({ title, onPlus, onSliders }: { title: string; onPlus?: () => void; onSliders?: () => void }) {
  return (
    <View style={s.headRow}>
      <Text style={s.headTitle}>{title}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {onSliders ? <Pressable onPress={onSliders} style={s.headBtn}><SlidersHorizontal size={18} color={C.text} /></Pressable> : null}
        {onPlus ? <Pressable onPress={onPlus} style={s.headBtn}><Plus size={20} color={C.text} /></Pressable> : null}
      </View>
    </View>
  );
}

// Muscle activation map: front body diagram, primary muscles white-hot,
// secondary grey. Lyfta anatomy-diagram pattern, original shapes.
function MuscleMap({ primary, secondary }: { primary: string[]; secondary: string[] }) {
  const fill = (m: string) => primary.includes(m) ? '#FFFFFF' : secondary.includes(m) ? '#6E6E76' : '#2A2A30';
  const R = ({ x, y, w, h, m, rx = 9 }: any) => (
    <View style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: rx, backgroundColor: fill(m) }} />);
  return (
    <View style={{ flexDirection: 'row', gap: 18, alignItems: 'center' }}>
      <View style={{ width: 120, height: 230 }}>
        <View style={{ position: 'absolute', left: 46, top: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: '#3A3A41' }} />
        <R x={18} y={38} w={26} h={20} m="Shoulders" /><R x={76} y={38} w={26} h={20} m="Shoulders" />
        <R x={38} y={40} w={44} h={34} m="Chest" rx={12} />
        <R x={12} y={62} w={18} h={52} m="Arms" /><R x={90} y={62} w={18} h={52} m="Arms" />
        <R x={14} y={66} w={14} h={30} m="Triceps" /><R x={92} y={66} w={14} h={30} m="Triceps" />
        <R x={16} y={96} w={14} h={26} m="Biceps" /><R x={90} y={96} w={14} h={26} m="Biceps" />
        <R x={40} y={76} w={40} h={18} m="Back" rx={9} />
        <R x={42} y={96} w={36} h={28} m="Core" rx={10} />
        <R x={36} y={126} w={48} h={20} m="Glutes" rx={10} />
        <R x={36} y={150} w={20} h={76} m="Legs" rx={10} /><R x={64} y={150} w={20} h={76} m="Legs" rx={10} />
      </View>
      <View style={{ flex: 1, gap: 10 }}>
        <Text style={s.rowFine}>PRIMARY — FULL ACTIVATION</Text>
        {primary.map((m, i) => <View key={m} style={{ gap: 5 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#FFFFFF' }} />
            <Text style={[s.rowName, { flex: 1 }]}>{m}</Text>
            <Text style={s.rowFine}>{100 - i * 12}%</Text>
          </View>
          <View style={s.actTrack}><View style={[s.actFill, { width: `${100 - i * 12}%` }]} /></View>
        </View>)}
        <Text style={[s.rowFine, { marginTop: 6 }]}>SECONDARY — SUPPORT</Text>
        {secondary.map((m) => <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#6E6E76' }} />
          <Text style={[s.rowName, { color: C.sub }]}>{m}</Text></View>)}
      </View>
    </View>
  );
}


// Kg lifted bar graph (Lyfta/Hevy per-exercise chart pattern).
function KgGraph({ values, labels }: { values: number[]; labels?: string[] }) {
  const max = Math.max(...values, 1);
  return (
    <View style={s.chartRow}>
      {values.map((v, i) => (
        <View key={i} style={s.chartCol}>
          <Text style={[s.rowFine, i === values.length - 1 && { color: '#FFFFFF', fontWeight: '800' }]}>{v}</Text>
          <View style={[s.chartBar, { height: 14 + (v / max) * 86 },
            i === values.length - 1 && { backgroundColor: LIME }]} />
          <Text style={s.rowFine}>{labels?.[i] || `W${i + 1}`}</Text>
        </View>
      ))}
    </View>
  );
}

// Lyfta-style line chart (body weight / strength trend).
function LineChart({ values, unit }: { values: number[]; unit: string }) {
  const W = 320, H = 120, min = Math.min(...values), max = Math.max(...values);
  const span = Math.max(1, max - min);
  const pts = values.map((v, i) => [18 + (i * (W - 36)) / Math.max(1, values.length - 1),
    H - 18 - ((v - min) / span) * (H - 44)] as const);
  return (
    <View>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        {[0.25, 0.55, 0.85].map((f) => (
          <SvgLine key={f} x1={10} y1={H * f} x2={W - 10} y2={H * f} stroke="rgba(255,255,255,0.08)" strokeWidth={1} />))}
        <Polyline points={pts.map((q) => q.join(',')).join(' ')} fill="none"
          stroke="#FFFFFF" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((q, i) => (
          <Circle key={i} cx={q[0]} cy={q[1]} r={i === pts.length - 1 ? 6 : 3.5}
            fill={i === pts.length - 1 ? '#FF3B1F' : '#FFFFFF'} />))}
      </Svg>
      <View style={s.rowBetween}>
        <Text style={s.rowFine}>{values[0]} {unit}</Text>
        <Text style={[s.rowFine, { color: '#FFFFFF', fontWeight: '800' }]}>{values[values.length - 1]} {unit} · latest</Text>
      </View>
    </View>
  );
}
function Spark({ values }: { values: number[] }) {
  const W = 62, H = 36, min = Math.min(...values), max = Math.max(...values), span = Math.max(1, max - min);
  const pts = values.map((v, i) => `${4 + (i * (W - 8)) / Math.max(1, values.length - 1)},${H - 5 - ((v - min) / span) * (H - 12)}`).join(' ');
  return (
    <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <Polyline points={pts} fill="none" stroke="#FF7A00" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}
// Per-exercise muscle activation: kaha sabse zyada activation hota hai.
function ActivationBars({ exId }: { exId: string }) {
  const rows = EX_ACTIVATION[exId] || [];
  if (!rows.length) return null;
  return (
    <View style={{ gap: 8 }}>
      {rows.map(([m, pct], i) => (
        <View key={m} style={{ gap: 4 }}>
          <View style={s.rowBetween}>
            <Text style={[s.rowName, i > 0 && { color: C.sub }]}>{m}{i === 0 ? '  ·  highest' : ''}</Text>
            <Text style={[s.rowName, i > 0 && { color: C.sub }]}>{pct}%</Text>
          </View>
          <View style={s.actTrack}><View style={[s.actFill,
            { width: `${pct}%`, backgroundColor: i === 0 ? '#FFFFFF' : '#5F5F66' }]} /></View>
        </View>
      ))}
    </View>
  );
}
const PPT_SOLUTIONS: [string, string][] = [
  ['Consistency', 'Streak + real calendar + 5-minute comeback. Day 2 and day 7 feel winnable, a missed day never brings guilt.'],
  ['Fun', 'XP, levels, daily quests, badges and PR celebrations turn every session into a game you want to finish.'],
  ['Friends', 'Circle chat, cheer/nudge, team challenge and friend lift progression — more than a group chat, you train together.'],
  ['Gen Z', '3D form, photo calories, body-photo progress and shareable streaks — built to show friends, not to lecture.'],
];

// Rewards rotate every week — a new drop keeps points exciting, so there
// is always a fresh reason to show up this week (protein bar one week,
// protein shake the next, guest pass after that...).
const REWARD_POOL = [
  { id:'protein-bar', name:'Protein Bar', cost:500, note:'20g protein · redeem at partner gym counter', tag:'MOST WANTED' },
  { id:'protein-shake', name:'Protein Shake', cost:450, note:'Ready-to-drink shake after your session', tag:'THIS WEEK' },
  { id:'shaker', name:'GymForge Shaker', cost:900, note:'700 ml · leak-proof', tag:'GEAR' },
  { id:'guest-pass', name:'1-Day Guest Pass', cost:1500, note:'Bring a friend free for one session', tag:'WITH FRIENDS' },
  { id:'towel', name:'Training Towel', cost:700, note:'Quick-dry microfibre', tag:'GEAR' },
  { id:'coach-check', name:'Form Check Session', cost:2000, note:'15-min coach review of your lifts', tag:'COACH' },
  { id:'creatine', name:'Creatine Trial Pack', cost:800, note:'7-day trial sachets from partner store', tag:'SUPPLEMENT' },
  { id:'smoothie', name:'Recovery Smoothie', cost:600, note:'Banana-peanut smoothie at partner cafe', tag:'RECOVERY' },
  { id:'freeze', name:'Streak Freeze', cost:300, note:'Protects your streak on a missed day', tag:'STREAK SAVER' },
  { id:'socks', name:'Training Socks', cost:650, note:'Cushioned ankle socks', tag:'GEAR' },
  { id:'yoga', name:'Yoga + Mobility Class', cost:1100, note:'One partner-studio class', tag:'RECOVERY' },
  { id:'mealprep', name:'High-Protein Meal Box', cost:1800, note:'Partner kitchen meal, 40g protein', tag:'FOOD' },
];
const weekIndex = (() => { const d = new Date(); const start = new Date(d.getFullYear(), 0, 1);
  return Math.floor(((d.getTime() - start.getTime()) / 86400000 + start.getDay()) / 7); })();
// Weekly drop: a DIFFERENT set of 4 rewards every week (Mon-Sun), then it
// rotates. Week is derived from the real date, so it changes on its own.
const rewardsForWeek = (w: number) => Array.from({ length: 4 }, (_, i) => REWARD_POOL[(w * 4 + i) % REWARD_POOL.length]);
const REWARDS = rewardsForWeek(weekIndex);
const NEXT_WEEK_REWARDS = rewardsForWeek(weekIndex + 1);
const NEXT_WEEK_REWARD = NEXT_WEEK_REWARDS[0];
const weekMonday = (() => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; })();
const weekSunday = (() => { const d = new Date(weekMonday); d.setDate(d.getDate() + 6); return d; })();
const daysLeftInWeek = Math.max(0, 6 - ((new Date().getDay() + 6) % 7));
const QUIT_FIXES: [string,string,string][] = [
  ['Missed a day, guilt starts','Comeback Mode','No streak reset, no guilt. One 5-minute session and you are back.'],
  ['Workout feels boring','New split every day','Chest, back, legs, variety + quests, so no two days feel same.'],
  ['Training alone, no push','Friends keep you honest','Invite friends, cheer, nudge, compare Lat Pulldown progress.'],
  ['No progress visible','Every kg is graphed','Sets, volume, PRs and body photos show proof you are moving.'],
  ['Too hard on day one','Start at 5 minutes','Beginner full body, no equipment. Small wins first, heavy later.'],
];
export default function App() {
  const [fontsLoaded] = useFonts({ Manrope: require('../../assets/fonts/Manrope.ttf') });
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 560;
  const [stage, setStage] = useState<'landing' | 'onboarding' | 'app'>('landing');
  const [tab, setTab] = useState<'workouts' | 'history' | 'progress' | 'circle'>('workouts');
  const [onboarded, setOnboarded] = useState(false);
  const [name, setName] = useState(''); const [goal, setGoal] = useState(GOALS[0]);
  const [xp, setXp] = useState(0); const [streak, setStreak] = useState(0);
  const [checkins, setCheckins] = useState(0); const [cheers, setCheers] = useState(0);
  const [friends, setFriends] = useState(SEED_FRIENDS);
  const [points, setPoints] = useState(0); const [redeemed, setRedeemed] = useState<string[]>([]);
  const [pointsLog, setPointsLog] = useState<{label:string;pts:number}[]>([]);
  const [showRewards, setShowRewards] = useState(false); const [showInvite, setShowInvite] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState(''); const [claimedQuests, setClaimedQuests] = useState<string[]>([]);
  const [cheered, setCheered] = useState<string[]>([]); const [nudged, setNudged] = useState<string[]>([]);
  const [meals, setMeals] = useState<{ name: string; kcal: number; protein?: number }[]>([]);
  const [customMeal, setCustomMeal] = useState(''); const [customKcal, setCustomKcal] = useState('');
  const [doneToday, setDoneToday] = useState(false);
  const [completedDates, setCompletedDates] = useState<string[]>([]);
  const [streakIntro, setStreakIntro] = useState<number | null>(null);
  const [introCount, setIntroCount] = useState(0);
  const introAnim = useRef(new Animated.Value(0)).current; const [toast, setToast] = useState('');
  const [detailIdx, setDetailIdx] = useState<number | null>(null);
  const [restLeft, setRestLeft] = useState(0); const [restTotal, setRestTotal] = useState(60);
  const [chat, setChat] = useState<ChatMsg[]>(SEED_CHAT); const [chatInput, setChatInput] = useState('');
  const [photoUri, setPhotoUri] = useState(''); const [scanning, setScanning] = useState(false);
  const [suggested, setSuggested] = useState<FoodItem[]>([]); const [picked, setPicked] = useState<string[]>([]);
  const [portion, setPortion] = useState<typeof PORTIONS[number]>(PORTIONS[1]);
  const [bodyPhotos, setBodyPhotos] = useState<{ uri: string; date: string }[]>([]);
  const [compare, setCompare] = useState(50);
  const [weights, setWeights] = useState<{ date: string; kg: number }[]>([]);
  const [weightInput, setWeightInput] = useState('');
  const [waist, setWaist] = useState(''); const [chest, setChest] = useState(''); const [arm, setArm] = useState('');
  const [bigText, setBigText] = useState(false);
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'create' | 'login'>('create'); const [authError, setAuthError] = useState('');
  const [coachOpen, setCoachOpen] = useState(false);
  const [coachMsgs, setCoachMsgs] = useState<{ from: 'you' | 'coach'; text: string }[]>([
    { from: 'coach', text: 'I am your GymForge coach. Ask me about form, food, or comeback days.' }]);
  const [coachInput, setCoachInput] = useState(''); const [coachTyping, setCoachTyping] = useState(false);
  // Lyfta logging state
  const [muscleFilter, setMuscleFilter] = useState('All'); const [libQuery, setLibQuery] = useState('');
  const [showLibrary, setShowLibrary] = useState(false);
  const [activeRoutine, setActiveRoutine] = useState<string | null>(null);
  const [sessionStart, setSessionStart] = useState<number | null>(null); const [sessionSec, setSessionSec] = useState(0);
  const [logs, setLogs] = useState<Record<string, SetLog[]>>({});
  const [history, setHistory] = useState<{ date: string; title: string; volume: number; sets: number }[]>([]);
  const [prs, setPrs] = useState<Record<string, number>>({});
  const [selectedDay, setSelectedDay] = useState('r1'); const [workoutPhoto, setWorkoutPhoto] = useState('');
  const [showMeals, setShowMeals] = useState(false); const [showPlaybook, setShowPlaybook] = useState(false);
  const [routineDetail, setRoutineDetail] = useState<string | null>(null);
  const [libDetail, setLibDetail] = useState<string | null>(null);
  const [friendDetail, setFriendDetail] = useState<string | null>(null);
  const pop = useRef(new Animated.Value(1)).current;
  const [feed, setFeed] = useState<LiveEvent[]>(SEED_FEED);
  const [typingFriend, setTypingFriend] = useState('');
  const [celebration, setCelebration] = useState('');
  const [slideNotif, setSlideNotif] = useState('');
  const [finishSummary, setFinishSummary] = useState<null | {title:string;sets:number;volume:number;mins:number;pts:number;newStreak:number}>(null);
  const [beginnerDone, setBeginnerDone] = useState<string[]>([]);
  const [timerRunning, setTimerRunning] = useState(true);
  const [teamJoined, setTeamJoined] = useState(false);
  const [teamWeek, setTeamWeek] = useState(TEAM_CHALLENGE.done);
  const [teamContrib, setTeamContrib] = useState(0);
  const [planDays, setPlanDays] = useState(3); const [planMins, setPlanMins] = useState(15);
  const [planEquip, setPlanEquip] = useState('No equipment'); const [savedPlan, setSavedPlan] = useState<string[]>([]);
  const [freezeTokens, setFreezeTokens] = useState(1);
  const [beginnerMode, setBeginnerMode] = useState<'muscle' | 'cardio'>('muscle');
  const [comebackMode, setComebackMode] = useState(false);
  const [restoredDates, setRestoredDates] = useState<string[]>([]);
  const [pendingRestore, setPendingRestore] = useState(0); // streak waiting to be restored
  const [showTeam, setShowTeam] = useState(false);
  const [teamName, setTeamName] = useState(''); const [teamGoal, setTeamGoal] = useState(20);
  const [teamMembers, setTeamMembers] = useState<string[]>([]);
  const [teamCodeInput, setTeamCodeInput] = useState('');
  const [foodQty, setFoodQty] = useState<Record<string, number>>({});
  const [foodSearch, setFoodSearch] = useState(''); const [scanStep, setScanStep] = useState('');
  const [missionsDone, setMissionsDone] = useState<string[]>([]);
  const [adventure, setAdventure] = useState(0);
  const [prDates, setPrDates] = useState<Record<string, string>>({});
  const chatScroll = useRef<ScrollView>(null);
  const liveIdx = useRef(0);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.body.style.background = '#000000';
    const saved = loadState();
    if (saved) { setName(saved.name); setGoal(saved.goal); setXp(saved.xp); setStreak(saved.streak);
      setCheckins(saved.checkins); setCheers(saved.cheers); setCheered(saved.cheered);
      setNudged(saved.nudged); setCompletedDates(saved.completedDates || []);
      setDoneToday((saved.completedDates || []).includes(TODAY_ISO)); setMeals(saved.meals); setPoints((saved as any).points||0); setRedeemed((saved as any).redeemed||[]);
      const x = saved as any;
      if (x.weights) setWeights(x.weights); if (x.prs) setPrs(x.prs); if (x.prDates) setPrDates(x.prDates);
      if (x.history) setHistory(x.history); if (x.friends?.length) setFriends(x.friends);
      if (typeof x.freezeTokens === 'number') setFreezeTokens(x.freezeTokens);
      if (x.restoredDates) setRestoredDates(x.restoredDates); if (x.pendingRestore) setPendingRestore(x.pendingRestore);
      if (x.teamName) { setTeamName(x.teamName); setTeamJoined(true); }
      if (x.teamMembers) setTeamMembers(x.teamMembers); if (x.teamGoal) setTeamGoal(x.teamGoal);
      if (typeof x.teamWeek === 'number') setTeamWeek(x.teamWeek); if (x.teamContrib) setTeamContrib(x.teamContrib);
      if (x.pointsLog) setPointsLog(x.pointsLog); if (x.claimedQuests) setClaimedQuests(x.claimedQuests);
      if (x.savedPlan) setSavedPlan(x.savedPlan); if (x.beginnerMode) setBeginnerMode(x.beginnerMode);
      if (x.missionsDone) setMissionsDone(x.missionsDone);
      setOnboarded(true); }
    try { const raw = localStorage.getItem('gymforge-body-photos');
      if (raw) setBodyPhotos(JSON.parse(raw)); } catch {}
  }, []);
  useEffect(() => { if (!onboarded) return;
    saveState({ name, goal, xp, streak, checkins, cheers, cheered, nudged, doneToday, meals, completedDates, points, redeemed,
      weights, prs, prDates, history, friends, freezeTokens, restoredDates, pendingRestore,
      teamName, teamMembers, teamGoal, teamWeek, teamContrib, pointsLog, claimedQuests,
      savedPlan, beginnerMode, missionsDone } as any);
    try { const em = localStorage.getItem('gymforge-session');
      if (em) { const all = accounts(); if (all[em]) {
        all[em].state = { name, goal, xp, streak, checkins, cheers, cheered, nudged, doneToday, meals, completedDates };
        localStorage.setItem('gymforge-accounts', JSON.stringify(all)); } } } catch {}
  }, [onboarded, name, goal, xp, streak, checkins, cheers, cheered, nudged, doneToday, meals, completedDates, points, redeemed,
    weights, prs, prDates, history, friends, freezeTokens, restoredDates, pendingRestore, teamName, teamMembers,
    teamGoal, teamWeek, teamContrib, pointsLog, claimedQuests, savedPlan, beginnerMode, missionsDone]);
  useEffect(() => { if (restLeft <= 0) return;
    const id = setTimeout(() => setRestLeft(restLeft - 1), 1000); return () => clearTimeout(id); }, [restLeft]);
  useEffect(() => { if (!sessionStart) return;
    const id = setInterval(() => { if (timerRunning) setSessionSec((v) => v + 1); }, 1000);
    return () => clearInterval(id); }, [sessionStart, timerRunning]);
  // Live circle simulator: same event shapes the production WebSocket
  // gateway will emit (src/services/realtime.ts). Friends check in, hit
  // PRs and earn XP in real time — feed, leaderboard and team challenge
  // all update from this one stream.
  useEffect(() => { if (stage !== 'app') return;
    const fire = () => { const ev = LIVE_SCRIPT[liveIdx.current % LIVE_SCRIPT.length]; liveIdx.current += 1;
      const full: LiveEvent = { ...ev, id: Date.now(), at: 'now' };
      setFeed((f) => [full, ...f.map((x) => x.at === 'now' ? { ...x, at: 'just now' } : x)].slice(0, 8));
      setFriends((fs) => fs.map((f) => f.id === ev.friendId
        ? { ...f, done: ev.kind === 'checkin' ? true : f.done, xp: f.xp + ev.xp,
            streak: ev.kind === 'streak' ? f.streak + 1 : f.streak,
            note: ev.text.replace(ev.friendName + ' ', '') } : f));
      setSlideNotif(ev.text + '  ·  +' + ev.xp + ' XP');
      setTimeout(() => setSlideNotif(''), 4200);
      if (ev.kind === 'checkin') setTeamWeek((v) => Math.min(TEAM_CHALLENGE.total, v + 1));
    };
    const first = setTimeout(fire, 7000);
    const id = setInterval(fire, 26000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [stage]);

  const playStreakIntro = (value: number) => { setStreakIntro(value); setIntroCount(0);
    introAnim.setValue(0);
    Animated.timing(introAnim, { toValue: 1, duration: 1400, useNativeDriver: false }).start();
    const steps = Math.max(1, value); let i = 0;
    const id = setInterval(() => { i += 1; setIntroCount(Math.min(value, i));
      if (i >= steps) clearInterval(id); }, Math.max(60, 1100 / steps));
    setTimeout(() => setStreakIntro(null), 2400); };
  const showToast = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); };
  const gainXp = (n: number) => { setXp((x) => x + n);
    Animated.sequence([Animated.timing(pop, { toValue: 1.15, duration: 150, useNativeDriver: true }),
      Animated.timing(pop, { toValue: 1, duration: 220, useNativeDriver: true })]).start(); };
  const award = (pts:number,label:string) => { setPoints((v)=>v+pts); setPointsLog((l)=>[{label,pts},...l].slice(0,8)); };
  const inviteCode = 'GF-' + ((name||'YOU').replace(/[^A-Za-z]/g,'').slice(0,4).toUpperCase()||'YOU') + '-' + String(1000 + ((name||'You').length*137)%9000);
  const copyInvite = async () => { const link = `https://gymforge.app/join/${inviteCode}`;
    try { await (navigator as any).clipboard.writeText(`Train with me on GymForge. Join my circle: ${link} (code ${inviteCode})`); } catch {}
    showToast('INVITE LINK COPIED · SHARE WITH A FRIEND'); };
  const redeem = (r:any) => { const key = `${r.id}-w${weekIndex}`;
    if (redeemed.includes(key)) { showToast('ALREADY REDEEMED THIS WEEK · SHOW CODE AT COUNTER'); return; }
    if (points < r.cost) { showToast(`NEED ${r.cost-points} MORE POINTS FOR ${r.name.toUpperCase()}`); return; }
    if (r.id === 'freeze') setFreezeTokens((v) => v + 1);
    setPoints((v)=>v-r.cost); setRedeemed([...redeemed,key]);
    setPointsLog((l)=>[{label:`Redeemed ${r.name}`,pts:-r.cost},...l].slice(0,8));
    showToast(`${r.name.toUpperCase()} UNLOCKED · CODE GF-${r.id.toUpperCase()}-2026`); };
  const addFriendByCode = () => { const code=inviteCodeInput.trim().toUpperCase();
    if (code.length<4) { showToast('ENTER A FRIEND CODE LIKE GF-AARA-1234'); return; }
    const fname = code.replace('GF-','').split('-')[0]; const pretty = fname.charAt(0)+fname.slice(1).toLowerCase();
    if (friends.some(f=>f.name.toLowerCase()===pretty.toLowerCase())) { showToast('ALREADY IN YOUR CIRCLE'); return; }
    setFriends([...friends,{id:pretty.toLowerCase()+Date.now(),name:pretty,emoji:'',streak:1,xp:120,done:false,note:'Just joined your circle'}]);
    setInviteCodeInput(''); award(50,'Friend joined your circle'); gainXp(20);
    showToast(`${pretty.toUpperCase()} ADDED · +50 POINTS · +20 XP`); };
  const hashPw = (str: string) => { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return String(h); };
  const accounts = (): Record<string, any> => { try { return JSON.parse(localStorage.getItem('gymforge-accounts') || '{}'); } catch { return {}; } };
  const freshUser = () => { setXp(0); setStreak(0); setCheckins(0); setCheers(0); setCheered([]);
    setNudged([]); setDoneToday(false); setCompletedDates([]); setMeals([]); setHistory([]); setLogs({}); setWeights([]); setPoints(0); setRedeemed([]); setPointsLog([]); setClaimedQuests([]); setFriends(SEED_FRIENDS);
    setPrs({}); setPrDates({}); setFreezeTokens(1); setRestoredDates([]); setPendingRestore(0); setComebackMode(false);
    setTeamName(''); setTeamMembers([]); setTeamJoined(false); setTeamWeek(TEAM_CHALLENGE.done); setTeamContrib(0); setMissionsDone([]); setSavedPlan([]); };
  const submitAuth = () => {
    const em = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { setAuthError('Enter a valid email address.'); return; }
    if (password.length < 6) { setAuthError('Password needs at least 6 characters.'); return; }
    if (authMode === 'create' && !name.trim()) { setAuthError('Tell us your name first.'); return; }
    const all = accounts();
    if (authMode === 'create') {
      if (all[em]) { setAuthError('Account already exists. Switch to Log in.'); return; }
      all[em] = { name: name.trim(), goal, pw: hashPw(password),
        state: { name: name.trim(), goal, xp: 0, streak: 0, checkins: 0, cheers: 0, cheered: [], nudged: [], doneToday: false, meals: [], completedDates: [] } };
      localStorage.setItem('gymforge-accounts', JSON.stringify(all));
      localStorage.setItem('gymforge-session', em);
      freshUser(); setOnboarded(true); setStage('app'); playStreakIntro(0);
      showToast('ACCOUNT CREATED · DAY 01 STARTS NOW');
    } else {
      const acc = all[em];
      if (!acc || acc.pw !== hashPw(password)) { setAuthError('Email or password does not match.'); return; }
      localStorage.setItem('gymforge-session', em);
      const st = acc.state;
      setName(st.name); setGoal(st.goal); setXp(st.xp); setStreak(st.streak); setCheckins(st.checkins);
      setCheers(st.cheers); setCheered(st.cheered); setNudged(st.nudged); setCompletedDates(st.completedDates || []);
      setDoneToday((st.completedDates || []).includes(TODAY_ISO)); setMeals(st.meals);
      setOnboarded(true); setStage('app'); playStreakIntro(st.streak); showToast(`WELCOME BACK, ${st.name.toUpperCase()}`);
    }
    setAuthError('');
  };
  const logout = () => { try { localStorage.removeItem('gymforge-session'); } catch {}
    setOnboarded(false); setStage('landing'); setTab('workouts'); setPassword(''); };
  const finishOnboarding = () => { setName('Friend'); freshUser();
    setOnboarded(true); setStage('app'); playStreakIntro(0); gainXp(XP_ONBOARDING); showToast('DEMO ACCOUNT · STREAK 0 · DAY 01'); };
  const cheer = (f: Friend) => { if (cheered.includes(f.id)) return;
    setCheered([...cheered, f.id]); setCheers((c) => c + 1); gainXp(XP_CHEER);
    award(5,'Cheered a friend'); showToast(`YOU CHEERED ${f.name.toUpperCase()} · +5 XP · +5 PTS`); };
  const nudge = (f: Friend) => { if (nudged.includes(f.id)) return;
    setNudged([...nudged, f.id]); showToast(`GENTLE NUDGE SENT TO ${f.name.toUpperCase()}`); };
  const PROTEIN_MAP: Record<string, number> = { 'Dal + Rice Bowl': 18, 'Paneer Wrap': 16, 'Banana + Milk': 9, 'Idli Sambar (2 pc)': 8, 'Egg Bhurji + Toast': 18, 'Fruit Bowl': 3 };
  const addMeal = (n: string, k: number, protein?: number) => { if (!n || !k || k <= 0) return;
    setMeals([{ name: n, kcal: k, protein: protein ?? PROTEIN_MAP[n] ?? Math.round(k / 45) }, ...meals]); gainXp(XP_MEAL); award(10,'Meal logged'); showToast('MEAL LOGGED · +10 XP · +10 PTS'); };

  // ── Streak restore (Duolingo-style, actually working) ──
  // Missed day = last completed day is 2+ days ago and today not done.
  const yesterday = (() => { const d = new Date(TODAY); d.setDate(d.getDate() - 1); return isoOf(d); })();
  const lastDone = [...completedDates].filter((d) => d < TODAY_ISO).sort().pop() || '';
  const missedDay = !doneToday && streak > 0 && lastDone !== '' && lastDone < yesterday
    && !restoredDates.includes(yesterday);
  const restoreTarget = pendingRestore || (missedDay ? streak : 0);
  const startComeback = () => { setComebackMode(true); setBeginnerDone([]);
    setRoutineDetail(null); setShowPlaybook(false); startRoutine('r3');
    showToast('COMEBACK MODE · FINISH THIS, STREAK RESTORES'); };
  const simulateMissedDay = () => { const base = streak > 0 ? streak : 6;
    if (streak === 0) setStreak(base);
    setPendingRestore(base); setDoneToday(false);
    setCompletedDates((d) => d.filter((x) => x !== TODAY_ISO));
    showToast(`DEMO: YOU MISSED YESTERDAY · ${base}-DAY STREAK AT RISK`); };
  const useFreeze = () => { if (!restoreTarget) { showToast('NO MISSED DAY RIGHT NOW · STREAK IS SAFE'); return; }
    if (!freezeTokens) { showToast('NO FREEZE LEFT · DO THE 5-MIN COMEBACK INSTEAD'); return; }
    setFreezeTokens(freezeTokens - 1); setRestoredDates([...new Set([...restoredDates, yesterday])]);
    setPendingRestore(0); showToast(`FREEZE USED · ${restoreTarget}-DAY STREAK PROTECTED`); };

  // ── Lyfta logging helpers ──
  const setsFor = (ex: LibExercise): SetLog[] => logs[ex.id] || emptySets(ex);
  const updateSet = (ex: LibExercise, i: number, patch: Partial<SetLog>) => {
    const next = setsFor(ex).map((st, j) => (j === i ? { ...st, ...patch } : st));
    setLogs({ ...logs, [ex.id]: next });
    if (patch.done) { setRestTotal(60); setRestLeft(60);
      const w = parseFloat(next[i].weight) || 0; const old = prs[ex.id] ?? ex.pr;
      if (w > old) { setPrs({ ...prs, [ex.id]: w }); setPrDates({ ...prDates, [ex.id]: TODAY_ISO });
        setSlideNotif(`New PR — ${ex.name} ${w} kg (was ${old}) · +100 pts on finish`);
        setTimeout(() => setSlideNotif(''), 4200); } }
  };
  const addSet = (ex: LibExercise) => setLogs({ ...logs,
    [ex.id]: [...setsFor(ex), { weight: ex.prevWeight ? String(ex.prevWeight) : '', reps: String(ex.prevReps), rpe: '8', done: false, type: 'work' }] });
  const sessionVolume = useMemo(() => Object.values(logs).flat()
    .filter((st) => st.done).reduce((sum, st) => sum + (parseFloat(st.weight) || 0) * (parseInt(st.reps, 10) || 0), 0), [logs]);
  const sessionSets = useMemo(() => Object.values(logs).flat().filter((st) => st.done).length, [logs]);
  const weekVolume = history.reduce((a, h) => a + h.volume, 0) + sessionVolume;
  const bodyKg = weights.length ? weights[weights.length - 1].kg : 0;
  const startRoutine = (id: string) => { setActiveRoutine(id); setSessionStart(Date.now()); setSessionSec(0); };
  const finishSession = () => {
    const routine = ROUTINES.find((r) => r.id === activeRoutine);
    const isBeginner = activeRoutine === 'r3';
    const beginnerIds = BEGINNER_MODES[beginnerMode].exerciseIds as unknown as string[];
    const plannedSets = isBeginner ? Math.max(1, beginnerDone.length) * 2
      : (routine?.exerciseIds.length || 1) * 3;
    const effSets = sessionSets > 0 ? sessionSets : plannedSets;
    const effVolume = sessionVolume > 0 ? sessionVolume
      : (isBeginner ? beginnerIds : routine?.exerciseIds || []).reduce((a, id) => { const e = LIBRARY.find((x) => x.id === id);
          return a + (e ? e.prevWeight * e.prevReps * 3 : 0); }, 0);
    const newPrs = { ...prs }; const prHits: string[] = [];
    Object.entries(logs).forEach(([id, sets]) => { const ex = LIBRARY.find((e) => e.id === id);
      if (!ex) return; const best = Math.max(...sets.filter((x) => x.done).map((x) => parseFloat(x.weight) || 0), 0);
      const old = ex.pr; // beat the static record -> it becomes YOUR record
      if (best > old && (prs[id] ?? 0) <= best) { newPrs[id] = best; prHits.push(`${ex.name} ${best}kg`); } });
    setPrs(newPrs);
    if (prHits.length) setPrDates({ ...prDates, ...Object.fromEntries(
      Object.keys(newPrs).filter((id) => prHits.some((h) => h.startsWith(LIBRARY.find((e) => e.id === id)?.name || '§')))
        .map((id) => [id, TODAY_ISO])) });
    const prHit = prHits[0] || '';
    setHistory([{ date: fmtDay(TODAY), title: routine?.name || 'Workout',
      volume: Math.round(effVolume), sets: effSets }, ...history]);
    // Comeback restores the old streak (+1 for today) instead of resetting.
    const restored = comebackMode && restoreTarget > 0;
    const newStreak = doneToday && !restored ? streak
      : restored ? restoreTarget + 1
      : missedDay && !restoredDates.includes(yesterday) ? 1
      : streak + 1;
    if (!doneToday || restored) { setDoneToday(true); setCompletedDates((d) => [...new Set([...d, TODAY_ISO])]);
      setStreak(newStreak); setCheckins((c) => c + 1);
      if (restored) { setRestoredDates([...new Set([...restoredDates, yesterday])]); setPendingRestore(0); }
      if (teamJoined) { setTeamContrib((v) => v + 1); setTeamWeek((v) => Math.min(teamGoal, v + 1)); } }
    setComebackMode(false);
    gainXp(100);
    const earned = 50 + prHits.length * 100 + (!doneToday ? 20 : 0) + (restored ? 50 : 0);
    award(earned, restored ? `Streak restored (${newStreak} days)` : prHit ? `Workout + new PR (${prHit})` : 'Workout finished');
    const mins = Math.max(1, Math.round(sessionSec / 60));
    setActiveRoutine(null); setSessionStart(null); setLogs({}); setBeginnerDone([]); setTimerRunning(true);
    setFinishSummary({ title: restored ? 'Comeback complete — streak restored' : isBeginner ? `Beginner · ${BEGINNER_MODES[beginnerMode].label}` : routine?.name || 'Workout', sets: effSets, volume: Math.round(effVolume), mins, pts: earned, newStreak });
    playStreakIntro(newStreak);
    if (prHit) { setSlideNotif(`New PR — ${prHit} · +100 pts`); setTimeout(() => setSlideNotif(''), 4200); }
    setFeed((f) => [{ id: Date.now(), kind: (prHit ? 'pr' : 'checkin') as LiveEvent['kind'], friendId: 'you',
      friendName: name || 'You', text: prHit ? `You hit a new PR — ${prHit}` : 'You finished today\'s workout',
      xp: earned, at: 'now' }, ...f].slice(0, 8));
  };
  const sendChat = (text: string, kind?: ChatMsg['kind']) => { if (!text.trim()) return;
    setChat((c) => [...c, { id: Date.now(), from: name || 'You', text: text.trim(), kind }]); setChatInput('');
    if (kind) gainXp(XP_CHEER);
    setTimeout(() => setTypingFriend('Meera'), 500);
    setTimeout(() => { setTypingFriend('');
      setChat((c) => [...c, { id: Date.now() + 1, from: 'Meera',
        text: kind === 'invite' ? 'Count me in. See you there.' : 'Nice. Small steps, every day.' }]); }, 2100); };
  const pickPhoto = (camera = false) => { if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*';
    if (camera) input.setAttribute('capture', 'environment');
    input.onchange = async () => { const file = input.files?.[0]; if (!file) return;
      const uri = URL.createObjectURL(file); setPhotoUri(uri); setScanning(true); setSuggested([]); setPicked([]); setFoodQty({});
      setScanStep('Reading your plate…');
      const steps = ['Detecting food items…', 'Matching Indian food database…', 'Calculating calories + protein…'];
      steps.forEach((st, i) => setTimeout(() => setScanStep(st), 450 * (i + 1)));
      const est = await estimateMealFromPhoto(uri, file.name);
      setSuggested(est.items); setPicked(est.items.slice(0, 3).map((f) => f.id));
      setFoodQty(Object.fromEntries(est.items.map((f) => [f.id, 1])));
      setScanning(false); setScanStep(''); showToast('SCAN DONE · CONFIRM ITEMS + QUANTITY'); };
    input.click(); };
  const addBodyPhoto = () => { if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*';
    input.onchange = () => { const file = input.files?.[0]; if (!file) return;
      if (file.size > 2_500_000) { showToast('PHOTO TOO LARGE — PICK UNDER 2.5 MB'); return; }
      const reader = new FileReader();
      reader.onload = () => { const uri = String(reader.result);
        const next = [...bodyPhotos, { uri, date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) }];
        setBodyPhotos(next);
        try { localStorage.setItem('gymforge-body-photos', JSON.stringify(next.slice(-6))); } catch {}
        showToast('PROGRESS PHOTO SAVED ON THIS DEVICE'); };
      reader.readAsDataURL(file); };
    input.click(); };
  const totalKcal = useMemo(() => totalCalories(meals), [meals]);
  const totalProtein = meals.reduce((a, m) => a + (m.protein || 0), 0); const PROTEIN_GOAL = 90;
  const ask = async (q: string) => { if (!q.trim() || coachTyping) return;
    setCoachMsgs((m) => [...m, { from: 'you', text: q.trim() }]); setCoachInput(''); setCoachTyping(true);
    const answer = await askCoach(q, { name: name || 'Friend', streak, doneToday,
      kcalLeft: Math.max(0, DAILY_KCAL_GOAL - totalKcal), goal });
    setCoachMsgs((m) => [...m, { from: 'coach', text: answer }]); setCoachTyping(false); };
  const pickedFoods = suggested.filter((f) => picked.includes(f.id));
  const estimate = mealTotals(pickedFoods.flatMap((f) =>
    Array.from({ length: foodQty[f.id] || 1 }, () => f)), portion.mult);
  const { done: teamDone, total: teamTotal, ratio: teamRatio } = teamProgress(friends, doneToday);
  const leaderboard = buildLeaderboard(friends, { id: 'you', name: name || 'You', emoji: '', streak, xp, done: doneToday, note: '' });
  const muscle = estimateMuscleChange({ weeks: Math.max(1, weights.length), workoutsPerWeek: 3,
    weightChangeKg: weights.length > 1 ? +(weights[weights.length - 1].kg - weights[0].kg).toFixed(1) : 0,
    armChangeCm: parseFloat(arm) ? 0.4 : 0, chestChangeCm: parseFloat(chest) ? 0.6 : 0,
    volumeReps: checkins * 420, proteinOk: totalKcal > 1200 });
  const libFiltered = LIBRARY.filter((e) => (muscleFilter === 'All' || e.muscle === muscleFilter)
    && e.name.toLowerCase().includes(libQuery.toLowerCase()));

  const frame = (children: React.ReactNode) => (
    <View style={s.page}>
      <View style={[s.phone, isDesktop && { height: Math.min(880, height - 36), borderRadius: 48,
        borderWidth: 10, borderColor: '#1A1A1E', shadowColor: '#000', shadowOpacity: 0.9,
        shadowRadius: 40, shadowOffset: { width: 0, height: 18 } }]}>
        {isDesktop ? <>
          <View style={s.notch} />
          <View style={s.statusBar}>
            <Text style={s.statusTime}>{pad(TODAY.getHours())}:{pad(TODAY.getMinutes())}</Text>
            <View style={{ flexDirection: 'row', gap: 5, alignItems: 'flex-end' }}>
              {[5, 8, 11, 14].map((h) => <View key={h} style={{ width: 3, height: h, borderRadius: 1, backgroundColor: C.text }} />)}
              <View style={s.battery}><View style={s.batteryFill} /></View>
            </View>
          </View>
        </> : null}
        {children}
      </View>
    </View>
  );

  const friendRow = (f: Friend) => (
    <View key={f.id} style={s.listRow}>
      <Pressable onPress={() => setFriendDetail(f.id)}><Avatar name={f.name} done={f.done} /></Pressable>
      <Pressable style={{ flex: 1 }} onPress={() => setFriendDetail(f.id)}>
        <Text style={s.rowName}>{f.name}{f.done ? <Text style={{ color: C.accent }}>  ·  Done</Text> : null}</Text>
        <Text style={s.rowSub}>{f.note}</Text>
        <Text style={s.rowFine}>{f.streak} day streak · {f.xp} XP · Lat Pulldown {FRIEND_LIFTS[f.id]?.[0]?.kg ?? '—'} kg — tap to compare</Text>
      </Pressable>
      <Pressable onPress={() => (f.done ? cheer(f) : nudge(f))}
        style={[s.pill, (f.done ? cheered.includes(f.id) : nudged.includes(f.id)) && s.pillOn]}>
        <Text style={[s.pillText, (f.done ? cheered.includes(f.id) : nudged.includes(f.id)) && { color: '#000000' }]}>
          {f.done ? (cheered.includes(f.id) ? 'Cheered' : 'Cheer') : (nudged.includes(f.id) ? 'Nudged' : 'Nudge')}
        </Text>
      </Pressable>
    </View>
  );

  if (!fontsLoaded) return frame(<View style={{ flex: 1, backgroundColor: '#000' }} />);
  // ── Landing: Vipul's original editorial screen ──
  if (stage === 'landing') return frame(
    <ScrollView contentContainerStyle={s.landingScroll} showsVerticalScrollIndicator={false}>
      <View style={s.headRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Image source={require('../../assets/images/gym_app_logo.png')} style={s.logo} resizeMode="contain" />
          <Text style={s.brand}>GYMFORGE</Text>
        </View>
        <View style={s.headBtn}><Settings size={18} color={C.sub} /></View>
      </View>
      <View style={{ height: 14 }} />
      <Text style={s.eyebrow}>— EST. 2026</Text>
      <Text style={s.grind}>THE{'\n'}GRIND{'\n'}NEVER{'\n'}STOPS.</Text>
      <Hero3D height={170} />
      <View style={s.landingRule} />
      <Text style={s.landingKicker}>TRAIN TOGETHER · STAY CONSISTENT</Text>
      <Text style={s.landingSub}>Make your body <Text style={{ color: C.sub }}>healthier</Text>{'\n'}and stronger</Text>
      <Text style={s.landingBody}>Log workouts like a pro, build habits with your friends — and never train alone again.</Text>
      <View style={s.landingStats}>
        {[['50','pts / workout'],['100','pts / new PR'],['500','pts = protein bar']].map(([n,l])=>(
          <View key={l} style={{flex:1}}><Text style={s.landingStatNum}>{n}</Text><Text style={s.rowFine}>{l}</Text></View>))}
      </View>
      <View style={{ height: 18 }} />
      <Pressable onPress={() => setStage(onboarded ? 'app' : 'onboarding')} style={s.darkBtn}>
        <Text style={s.darkBtnText}>Get Started  →</Text></Pressable>
      <Pressable onPress={() => setStage(onboarded ? 'app' : 'onboarding')} style={{ alignItems: 'center', paddingVertical: 16 }}>
        <Text style={s.signIn}>Already have an account? <Text style={{ color: C.text, fontWeight: '800' }}>Sign In</Text></Text>
      </Pressable>
    </ScrollView>
  );

  // ── Account ──
  if (stage === 'onboarding') return frame(
    <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
      <ScreenHead title={authMode === 'create' ? 'Create account' : 'Log in'} />
      <Text style={s.body}>Your streak starts at 0. Every rep moves you forward.</Text>
      <Card style={{ gap: 4 }}>
        <TextInput value={name} onChangeText={setName} placeholder="First name"
          placeholderTextColor={C.faint} style={s.field} />
        <View style={s.divider} />
        <TextInput value={email} onChangeText={setEmail} placeholder="Email address"
          placeholderTextColor={C.faint} keyboardType="email-address" autoCapitalize="none" style={s.field} />
        <View style={s.divider} />
        <TextInput value={password} onChangeText={setPassword} placeholder="Password (6+ characters)"
          placeholderTextColor={C.faint} secureTextEntry style={s.field} />
      </Card>
      {authError ? <Text style={s.authError}>{authError}</Text> : null}
      <Text style={s.sectionLabel}>Your goal</Text>
      <Card style={{ paddingVertical: 6 }}>
        {GOALS.map((g, i) => (
          <Pressable key={g} onPress={() => setGoal(g)} style={[s.listRow, i === GOALS.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={[s.rowName, { flex: 1, color: goal === g ? C.text : C.sub }]}>{g}</Text>
            {goal === g ? <Check size={18} color={C.accent} /> : null}
          </Pressable>
        ))}
      </Card>
      <View style={{ height: 8 }} />
      <MainButton label={authMode === 'create' ? 'Create account' : 'Log in'} onPress={submitAuth} />
      <Pressable onPress={() => { setAuthMode(authMode === 'create' ? 'login' : 'create'); setAuthError(''); }}
        style={{ alignItems: 'center', paddingVertical: 14 }}>
        <Text style={s.signIn}>{authMode === 'create' ? 'Already have an account? ' : 'New here? '}
          <Text style={{ color: C.text, fontWeight: '800' }}>{authMode === 'create' ? 'Log in' : 'Create account'}</Text></Text>
      </Pressable>
      <GhostButton label="Demo account — instant entry" onPress={finishOnboarding} />
      <Text style={s.fine}>Demo needs no sign-up. Accounts are stored only on this device in this demo build.</Text>
    </ScrollView>
  );


  // ── Routine detail: click Chest+Tricep -> EXERCISE LIST first (Hevy/Lyfta) ──
  if (routineDetail && !libDetail) { const r = ROUTINES.find((x) => x.id === routineDetail)!;
    const exs = (r.id === 'r3' ? BEGINNER_MODES[beginnerMode].exerciseIds as unknown as string[] : r.exerciseIds)
      .map((id) => LIBRARY.find((e) => e.id === id)!).filter(Boolean);
    const act = ACTIVATION[r.id]; return frame(
    <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: 60 }]} showsVerticalScrollIndicator={false}>
      <View style={s.headRow}>
        <Pressable onPress={() => setRoutineDetail(null)} style={s.headBtn}><ArrowLeft size={18} color={C.text} /></Pressable>
        <Text style={s.rowFine}>{r.day.toUpperCase()} · {exs.length} EXERCISES</Text>
        <View style={{ width: 44 }} />
      </View>
      <Text style={s.detailTitle}>{r.name}</Text>
      <Text style={s.body}>Tap any exercise — see the machine, how to do it, muscle highlighted, your kg graph.</Text>
      {r.id === 'r3' ? <>
        <Text style={s.sectionLabel}>Choose your session type</Text>
        <View style={s.grid2}>
          {(['muscle', 'cardio'] as const).map((m) => (
            <Pressable key={m} style={{ flex: 1 }} onPress={() => setBeginnerMode(m)}>
              <Card style={{ flex: 1, borderColor: beginnerMode === m ? LIME : C.line, borderWidth: beginnerMode === m ? 2 : 1 }}>
                {m === 'muscle' ? <Dumbbell size={26} color={LIME} /> : <Flame size={26} color={LIME} />}
                <Text style={s.cardTitle}>{BEGINNER_MODES[m].label}</Text>
                <Text style={s.rowSub}>{BEGINNER_MODES[m].mins} min · {BEGINNER_MODES[m].exerciseIds.length} moves</Text>
                <Text style={s.fine}>{BEGINNER_MODES[m].note}</Text>
                <Text style={[s.rowFine, beginnerMode === m && { color: LIME, fontWeight: '800' }]}>
                  {beginnerMode === m ? 'SELECTED' : 'TAP TO SELECT'}</Text>
              </Card></Pressable>))}
        </View>
      </> : null}
      <Text style={s.sectionLabel}>Exercises</Text>
      <Card style={{ paddingVertical: 6 }}>
        {exs.map((ex, i) => { const doneSets = (logs[ex.id] || []).filter((x) => x.done).length;
          const totalSets = (logs[ex.id] || emptySets(ex)).length; return (
          <Pressable key={ex.id} onPress={() => setLibDetail(ex.id)}
            style={[s.listRow, i === exs.length - 1 && { borderBottomWidth: 0 }]}>
            <ExerciseThumb id={ex.id} size={72} />
            <View style={{ flex: 1 }}>
              <Text style={s.rowName}>{ex.name}</Text>
              <Text style={s.rowSub}>{ex.muscle} · {ex.equipment} · {EX_ACTIVATION[ex.id]?.[0]?.[0]} {EX_ACTIVATION[ex.id]?.[0]?.[1]}% activation</Text>
              <Text style={s.rowFine}>{doneSets}/{totalSets} sets done · PR {prs[ex.id] ?? ex.pr} kg · prev {ex.prevWeight ? `${ex.prevWeight} kg × ${ex.prevReps}` : `${ex.prevReps} reps`}</Text>
            </View>
            {doneSets > 0 ? <Check size={17} color="#FFFFFF" /> : <ChevronRight size={17} color={C.faint} />}
          </Pressable> ); })}
      </Card>
      <MainButton label={r.id === 'r3' ? `Start ${BEGINNER_MODES[beginnerMode].label} · guided + timer` : `Start ${r.name} session`} onPress={() => { setRoutineDetail(null); startRoutine(r.id); }} />
      <Text style={s.sectionLabel}>Muscles activating today</Text>
      <Card>
        <MuscleMap primary={act.primary} secondary={act.secondary} />
        <Text style={s.body}>{act.note}</Text>
      </Card>
      <Image source={{ uri: PHOTOS.gym }} style={s.heroPhoto} resizeMode="cover" />
    </ScrollView> ); }

  // ── Library exercise detail: photo, 3D, activation %, kg graph, form ──
  if (libDetail) { const ex = LIBRARY.find((e) => e.id === libDetail)!;
    const todayBest = Math.max(...(logs[ex.id] || []).filter((x) => x.done).map((x) => parseFloat(x.weight) || 0), 0);
    const hist = kgHistory(ex); const graph = todayBest > 0 ? [...hist.slice(1), todayBest] : hist;
    const form = EX_FORM[ex.id] || (ex.detailIdx !== undefined ? EXERCISE_DETAILS[ex.detailIdx].form
      : ['Set up tall and braced before the first rep.', 'Move slow — 2 seconds up, 2 seconds down.',
         'Squeeze the target muscle at the hardest point.', 'Stop 1-2 reps before form breaks.']);
    const host = ROUTINES.find((r) => r.exerciseIds.includes(ex.id)); return frame(
    <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: 60 }]} showsVerticalScrollIndicator={false}>
      <View style={s.headRow}>
        <Pressable onPress={() => setLibDetail(null)} style={s.headBtn}><ArrowLeft size={18} color={C.text} /></Pressable>
        <Text style={s.rowFine}>{ex.muscle.toUpperCase()} · {ex.equipment.toUpperCase()}</Text>
        <Text style={s.rowName}>PR {prs[ex.id] ?? ex.pr} kg</Text>
      </View>
      <Text style={s.detailTitle}>{ex.name}</Text>
      <Text style={s.sectionLabel}>How to do it — {ex.equipment}</Text>
      <Card style={{ padding: 10 }}><ExerciseScene id={ex.id} name={ex.name} /></Card>
      <Text style={s.sectionLabel}>Muscles — sabse zyada activation kahan</Text>
      <Card>
        <MuscleMap primary={[(EX_ACTIVATION[ex.id]?.[0]?.[0] as string) || ex.muscle]}
          secondary={(EX_ACTIVATION[ex.id] || []).slice(1).map((x) => x[0] as string)} />
        <View style={s.divider} />
        <ActivationBars exId={ex.id} />
        <Text style={s.fine}>White = highest activation in this exercise. Grey = support muscles.</Text>
      </Card>
      <Text style={s.sectionLabel}>Your sets today</Text>
      <Card>
        <View style={s.setHead}>
          <Text style={[s.setHeadText, { width: 28, textAlign: 'center' }]}>SET</Text>
          <Text style={[s.setHeadText, { width: 92 }]}>PREVIOUS</Text>
          <Text style={[s.setHeadText, { flex: 1, textAlign: 'center' }]}>KG</Text>
          <Text style={[s.setHeadText, { flex: 1, textAlign: 'center' }]}>REPS</Text>
          <View style={{ width: 34 }} />
        </View>
        {setsFor(ex).map((st, i) => (
          <View key={i} style={[s.setRow, st.done && s.setRowDone]}>
            <Text style={[s.setNum, { width: 28 }]}>{i + 1}</Text>
            <Text numberOfLines={1} style={[s.prevText, { width: 92 }]}>{ex.prevWeight ? `${ex.prevWeight} kg × ${ex.prevReps}` : `${ex.prevReps} reps`}</Text>
            <TextInput value={st.weight} onChangeText={(v) => updateSet(ex, i, { weight: v })}
              keyboardType="numeric" style={[s.setInput, { flex: 1 }]} placeholderTextColor={C.faint} />
            <TextInput value={st.reps} onChangeText={(v) => updateSet(ex, i, { reps: v })}
              keyboardType="numeric" style={[s.setInput, { flex: 1 }]} placeholderTextColor={C.faint} />
            <Pressable onPress={() => updateSet(ex, i, { done: !st.done })}
              style={[s.doneBtn, st.done && s.doneBtnOn]}>
              <Check size={16} color={st.done ? '#000000' : C.faint} /></Pressable>
          </View>))}
        <Pressable onPress={() => addSet(ex)} style={s.addSet}>
          <Plus size={15} color={C.sub} /><Text style={s.addSetText}>Add set</Text></Pressable>
        <Text style={s.fine}>{setsFor(ex).filter((x) => x.done).length}/{setsFor(ex).length} sets done — tick a set and today's kg bar updates below.</Text>
      </Card>
      <Text style={s.sectionLabel}>Kg lifted — last 6 sessions</Text>
      <Card>
        <View style={s.rowBetween}><Text style={s.cardTitle}>Top set</Text>
          <Text style={s.hugeNum}>{graph[graph.length - 1]} <Text style={s.hugeUnit}>kg</Text></Text></View>
        <KgGraph values={graph} />
        <Text style={s.fine}>{todayBest > 0 ? 'Last bar is your set today, live.' : 'Log a set in session and today\'s bar appears here live.'}</Text>
      </Card>
      <Text style={s.sectionLabel}>Form</Text>
      <Card style={{ paddingVertical: 6 }}>
        {form.map((step, i) => (
          <View key={i} style={[s.listRow, i === form.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={s.num}>{i + 1}</Text>
            <Text style={[s.rowName, { flex: 1, fontWeight: '600' }]}>{step}</Text>
          </View>))}
      </Card>
      <MainButton label={host ? `Log it in ${host.name}` : 'Log this exercise'}
        onPress={() => { setLibDetail(null); setRoutineDetail(null); setShowLibrary(false);
          if (host) startRoutine(host.id); }} />
    </ScrollView> ); }

  // ── Friend detail: progression + compare lifts ──
  if (friendDetail) { const f = friends.find((x) => x.id === friendDetail)!;
    const lifts = FRIEND_LIFTS[f.id] || []; return frame(
    <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: 60 }]} showsVerticalScrollIndicator={false}>
      <View style={s.headRow}>
        <Pressable onPress={() => setFriendDetail(null)} style={s.headBtn}><ArrowLeft size={18} color={C.text} /></Pressable>
        <Text style={s.rowFine}>FRIEND PROGRESSION</Text><View style={{ width: 44 }} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Avatar name={f.name} done={f.done} size={64} />
        <View style={{ flex: 1 }}>
          <Text style={s.detailTitle}>{f.name}</Text>
          <Text style={s.rowSub}>{f.note}</Text>
          <Text style={s.rowFine}>{f.streak} day streak · {f.xp} XP</Text>
        </View>
      </View>
      <Image source={{ uri: PHOTOS.training }} style={s.heroPhoto} resizeMode="cover" />
      {lifts.map((l) => { const mine = LIBRARY.find((e) => e.name === l.exercise);
        const myKg = mine ? (prs[mine.id] ?? mine.prevWeight) : 0; return (
        <Card key={l.exercise}>
          <View style={s.rowBetween}>
            <View><Text style={s.cardTitle}>{l.exercise}</Text>
              <Text style={s.rowSub}>{f.name} lifts</Text></View>
            <Text style={s.hugeNum}>{l.kg} <Text style={s.hugeUnit}>kg</Text></Text>
          </View>
          <KgGraph values={l.trend} />
          <View style={s.divider} />
          <View style={s.rowBetween}>
            <Text style={s.rowSub}>You · {myKg} kg</Text>
            <Text style={s.rowName}>{myKg >= l.kg ? 'You are ahead — keep it friendly' : `${(l.kg - myKg).toFixed(1)} kg to catch ${f.name}`}</Text>
          </View>
          <Bar value={Math.min(1, myKg / Math.max(l.kg, 1))} />
        </Card> ); })}
      <MainButton label={f.done ? `Cheer ${f.name} · +5 XP` : `Nudge ${f.name}`}
        onPress={() => (f.done ? cheer(f) : nudge(f))} />
      <GhostButton label="Invite to together session" onPress={() => { setFriendDetail(null); setTab('circle');
        sendChat(`${f.name}, together session tomorrow 7 AM?`, 'invite'); }} />
    </ScrollView> ); }

  // ── Exercise detail: 3D + form (Lyfta About tab pattern) ──
  if (detailIdx !== null) { const ex = EXERCISE_DETAILS[detailIdx]; return frame(
    <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: 60 }]} showsVerticalScrollIndicator={false}>
      <View style={s.headRow}>
        <Pressable onPress={() => setDetailIdx(null)} style={s.headBtn}><ArrowLeft size={18} color={C.text} /></Pressable>
        <Text style={s.rowFine}>Exercise {detailIdx + 1} of {EXERCISE_DETAILS.length}</Text>
        <Text style={s.rowName}>{ex.sets}</Text>
      </View>
      <Text style={s.detailTitle}>{ex.name}</Text>
      <View style={s.chipRow}>
        {ex.muscles.map((m) => <View key={m} style={s.chip}><Text style={s.chipText}>{m}</Text></View>)}
        <View style={s.chip}><Text style={[s.chipText, { color: C.accent }]}>+{ex.xp} XP</Text></View>
      </View>
      <Card style={{ padding: 10 }}><ExerciseScene id={['squat','wall-push','bridge','march'][detailIdx]} name={ex.name} /></Card>
      <Text style={s.sectionLabel}>How to do it</Text>
      <Card style={{ paddingVertical: 6 }}>
        {ex.form.map((step, i) => (
          <View key={i} style={[s.listRow, i === ex.form.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={s.num}>{i + 1}</Text><Text style={[s.rowName, { flex: 1, fontWeight: '600' }]}>{step}</Text>
          </View>
        ))}
      </Card>
      <Text style={s.sectionLabel}>Breathing</Text>
      <Card><View style={{ flexDirection: 'row', gap: 12 }}><Wind size={18} color={C.sub} />
        <Text style={[s.body, { flex: 1 }]}>{ex.breathing}</Text></View></Card>
      <Text style={s.sectionLabel}>Common mistakes</Text>
      <Card style={{ paddingVertical: 6 }}>
        {ex.mistakes.map((m, i) => (
          <View key={m} style={[s.listRow, i === ex.mistakes.length - 1 && { borderBottomWidth: 0 }]}>
            <TriangleAlert size={16} color={C.sub} />
            <Text style={[s.rowName, { flex: 1, fontWeight: '600', color: C.sub }]}>{m}</Text>
          </View>
        ))}
      </Card>
      <Text style={s.sectionLabel}>Rest between sets</Text>
      <Card>
        <View style={s.rowBetween}><Timer size={20} color={C.text} />
          <Text style={s.bigNum}>{restLeft > 0 ? `${restLeft}s` : `${ex.restSec}s`}</Text></View>
        <Bar value={restLeft > 0 ? restLeft / restTotal : 1} />
        <GhostButton label={restLeft > 0 ? 'Resting…' : `Start ${ex.restSec}s rest timer`}
          onPress={() => { setRestTotal(ex.restSec); setRestLeft(ex.restSec); }} />
      </Card>
      <MainButton label="Log this exercise" onPress={() => { setDetailIdx(null); setShowLibrary(true); }} />
    </ScrollView>
  ); }

  // ── Beginner session: watch how, timer, tick exercises (no set tables) ──
  if (activeRoutine === 'r3') { const exs = (BEGINNER_MODES[beginnerMode].exerciseIds as unknown as string[]).map((id) => LIBRARY.find((e) => e.id === id)!).filter(Boolean);
    return frame(
      <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: 60 }]} showsVerticalScrollIndicator={false}>
        <View style={s.headRow}>
          <Pressable onPress={() => { setActiveRoutine(null); setSessionStart(null); }} style={s.headBtn}><X size={18} color={C.text} /></Pressable>
          <Text style={s.rowName}>{comebackMode ? 'Comeback Mode' : `Beginner · ${BEGINNER_MODES[beginnerMode].label}`}</Text><View style={{ width: 44 }} />
        </View>
        <Card style={{ alignItems: 'center', gap: 6 }}>
          <Text style={s.rowFine}>WORKOUT TIMER</Text>
          <Text style={[s.hugeNum, { fontSize: 56 }]}>{pad(Math.floor(sessionSec / 60))}:{pad(sessionSec % 60)}</Text>
          <Text style={s.rowSub}>{beginnerDone.length}/{exs.length} exercises done · about {BEGINNER_MODES[beginnerMode].mins} minutes{comebackMode && restoreTarget ? ` · finish to restore your ${restoreTarget}-day streak` : ''}</Text>
          <Bar value={beginnerDone.length / exs.length} />
          <Pressable onPress={() => setTimerRunning(!timerRunning)} style={s.pill}>
            <Text style={s.pillText}>{timerRunning ? 'Pause timer' : 'Resume timer'}</Text></Pressable>
        </Card>
        <View style={s.chipRow}>
          {(['muscle', 'cardio'] as const).map((m) => (
            <Pressable key={m} onPress={() => { setBeginnerMode(m); setBeginnerDone([]); }}
              style={[s.chip, beginnerMode === m && s.chipOn]}>
              <Text style={[s.chipText, beginnerMode === m && { color: '#000' }]}>
                {m === 'muscle' ? 'Muscle Building' : 'Cardio Burn'}</Text></Pressable>))}
        </View>
        <Text style={s.body}>{BEGINNER_MODES[beginnerMode].note} Watch the figure, copy it, tick it. No weights, no pressure.</Text>
        {exs.map((ex) => { const done = beginnerDone.includes(ex.id);
          const detail = ex.detailIdx !== undefined ? EXERCISE_DETAILS[ex.detailIdx] : null; return (
          <Card key={ex.id} style={{ padding: 12 }}>
            <View style={s.rowBetween}>
              <View style={{ flex: 1 }}><Text style={s.cardTitle}>{ex.name}</Text>
                <Text style={s.rowSub}>{detail ? detail.sets : `${ex.prevReps} reps`} · watch, then do it</Text></View>
              <Pressable onPress={() => setBeginnerDone(done ? beginnerDone.filter((x) => x !== ex.id) : [...beginnerDone, ex.id])}
                style={[s.doneBtn, done && { backgroundColor: LIME, width: 44, height: 44, borderRadius: 22 }]}>
                <Check size={20} color={done ? '#000' : C.faint} /></Pressable>
            </View>
            <ExerciseScene id={ex.id} name={ex.name} />
            {detail ? <Text style={s.fine}>{detail.form[0]} {detail.breathing}</Text> : null}
            <Text style={[s.rowFine, done && { color: LIME, fontWeight: '800' }]}>{done ? 'DONE — nice, next one' : 'Tap the tick when you finish this move'}</Text>
          </Card> ); })}
        <MainButton label={comebackMode && restoreTarget ? `Finish comeback · restore ${restoreTarget}-day streak`
          : beginnerDone.length ? `Finish workout · ${beginnerDone.length}/${exs.length} done` : 'Finish workout'} onPress={finishSession} />
        <Text style={s.fine}>Finishing saves today, grows your streak and earns points — even a short session counts.</Text>
      </ScrollView> ); }

  // ── Active session: Lyfta set logging ──
  if (activeRoutine) { const routine = ROUTINES.find((r) => r.id === activeRoutine)!;
    const exs = routine.exerciseIds.map((id) => LIBRARY.find((e) => e.id === id)!).filter(Boolean);
    return frame(
      <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: 60 }]} showsVerticalScrollIndicator={false}>
        <View style={s.headRow}>
          <Pressable onPress={() => { setActiveRoutine(null); setSessionStart(null); }} style={s.headBtn}>
            <X size={18} color={C.text} /></Pressable>
          <Text style={s.rowName}>{routine.name}</Text>
          <Text style={s.timer}>{pad(Math.floor(sessionSec / 60))}:{pad(sessionSec % 60)}</Text>
        </View>
        <View style={s.grid2}>
          <Card style={{ flex: 1 }}><Text style={s.bigNum}>{Math.round(sessionVolume).toLocaleString()}</Text>
            <Text style={s.rowSub}>Volume · kg</Text></Card>
          <Card style={{ flex: 1 }}><Text style={s.bigNum}>{sessionSets}</Text>
            <Text style={s.rowSub}>Sets done</Text></Card>
        </View>
        <Card>
          <Text style={s.cardTitle}>Muscles activating today</Text>
          <MuscleMap primary={ACTIVATION[routine.id].primary} secondary={ACTIVATION[routine.id].secondary} />
          <Text style={s.body}>{ACTIVATION[routine.id].note}</Text>
        </Card>
        <Card>
          <View style={s.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>Volume so far</Text>
              <Text style={s.rowSub}>sets × reps × weight, auto-calculated</Text>
            </View>
            <Text style={s.hugeNum}>{lbs(sessionVolume).toLocaleString()} <Text style={s.hugeUnit}>lbs</Text></Text>
          </View>
          <Text style={s.fine}>{Math.round(sessionVolume).toLocaleString()} kg total · {sessionSets} sets checked</Text>
        </Card>
        {workoutPhoto ? <Image source={{ uri: workoutPhoto }} style={s.photoPreview} resizeMode="cover" /> : null}
        <GhostButton label={workoutPhoto ? 'Retake workout photo' : 'Click workout photo'} onPress={() => {
          if (Platform.OS !== 'web' || typeof document === 'undefined') return;
          const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*';
          input.onchange = () => { const f = input.files?.[0]; if (!f) return;
            setWorkoutPhoto(URL.createObjectURL(f)); gainXp(10);
            showToast('PHOTO SAVED TO THIS WORKOUT · +10 XP'); };
          input.click(); }} />
        {restLeft > 0 ? <Card><View style={s.rowBetween}>
          <Text style={s.rowName}>Rest</Text><Text style={s.bigNum}>{restLeft}s</Text></View>
          <Bar value={restLeft / restTotal} /></Card> : null}
        {exs.map((ex) => (
          <View key={ex.id}>
            <View style={s.rowBetween}>
              <Pressable onPress={() => setLibDetail(ex.id)}>
                <Text style={s.exTitle}>{ex.name}</Text>
                <Text style={s.rowFine}>{ex.muscle} · {ex.equipment} · PR {prs[ex.id] ?? ex.pr} kg · tap for machine guide + activation</Text>
              </Pressable>
              <Trophy size={17} color={C.faint} />
            </View>
            <Card style={{ paddingVertical: 8 }}>
              <View style={s.setHead}>
                <Text style={[s.setHeadText, { width: 34 }]}>SET</Text>
                <Text style={[s.setHeadText, { flex: 1 }]}>PREVIOUS</Text>
                <Text style={[s.setHeadText, { width: 58, textAlign: 'center' }]}>KG</Text>
                <Text style={[s.setHeadText, { width: 52, textAlign: 'center' }]}>REPS</Text>
                <Text style={[s.setHeadText, { width: 44, textAlign: 'center' }]}>RPE</Text>
                <View style={{ width: 34 }} />
              </View>
              {setsFor(ex).map((st, i) => (
                <View key={i} style={[s.setRow, st.done && s.setRowDone]}>
                  <Pressable style={{ width: 34 }} onPress={() => updateSet(ex, i,
                    { type: st.type === 'work' ? 'warm' : st.type === 'warm' ? 'drop' : 'work' })}>
                    <Text style={[s.setNum, st.type !== 'work' && { color: C.accent }]}>
                      {st.type === 'warm' ? 'W' : st.type === 'drop' ? 'D' : i + 1}</Text>
                  </Pressable>
                  <Text style={[s.prevText, { flex: 1 }]}>{ex.prevWeight ? `${ex.prevWeight} kg × ${ex.prevReps}` : `${ex.prevReps} reps`}</Text>
                  <TextInput value={st.weight} keyboardType="numeric" placeholder="0" placeholderTextColor={C.faint}
                    onChangeText={(v) => updateSet(ex, i, { weight: v })} style={[s.setInput, { width: 58 }]} />
                  <TextInput value={st.reps} keyboardType="numeric" placeholder="0" placeholderTextColor={C.faint}
                    onChangeText={(v) => updateSet(ex, i, { reps: v })} style={[s.setInput, { width: 52 }]} />
                  <TextInput value={st.rpe} keyboardType="numeric" placeholder="8" placeholderTextColor={C.faint}
                    onChangeText={(v) => updateSet(ex, i, { rpe: v })} style={[s.setInput, { width: 44 }]} />
                  <Pressable onPress={() => updateSet(ex, i, { done: !st.done })}
                    style={[s.doneBtn, st.done && s.doneBtnOn]}>
                    <Check size={16} color={st.done ? '#000' : C.faint} /></Pressable>
                </View>
              ))}
              <Pressable onPress={() => addSet(ex)} style={s.addSet}>
                <Plus size={15} color={C.sub} /><Text style={s.addSetText}>Add set</Text></Pressable>
            </Card>
            <Card>
              <View style={s.rowBetween}>
                <Text style={s.cardTitle}>Kg lifted</Text>
                <Text style={s.rowSub}>last 6 sessions · today live</Text>
              </View>
              {(() => { const tb = Math.max(...setsFor(ex).filter((x) => x.done)
                  .map((x) => parseFloat(x.weight) || 0), 0);
                const h = kgHistory(ex);
                return <KgGraph values={tb > 0 ? [...h.slice(1), tb] : h} />; })()}
              <View style={s.divider} />
              <Text style={s.rowFine}>MUSCLE ACTIVATION — HIGHEST FIRST</Text>
              <ActivationBars exId={ex.id} />
            </Card>
          </View>
        ))}
        <Text style={s.fine}>Tap a set number to tag warm-up (W) or drop set (D). Checking a set starts your rest timer.</Text>
        <MainButton label="Finish workout" onPress={finishSession} />
      </ScrollView>
    ); }

  // ── Library overlay ──
  if (showLibrary) return frame(
    <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: 60 }]} showsVerticalScrollIndicator={false}>
      <View style={s.headRow}>
        <Text style={s.headTitle}>Exercises</Text>
        <Pressable onPress={() => setShowLibrary(false)} style={s.headBtn}><X size={18} color={C.text} /></Pressable>
      </View>
      <View style={s.searchRow}><Search size={17} color={C.faint} />
        <TextInput value={libQuery} onChangeText={setLibQuery} placeholder="Search exercises"
          placeholderTextColor={C.faint} style={s.searchInput} /></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {MUSCLES.map((m) => (
          <Pressable key={m} onPress={() => setMuscleFilter(m)}
            style={[s.muscleFilter, muscleFilter === m && s.muscleFilterOn]}>
            <MuscleIcon muscle={m} active={muscleFilter === m} />
            <Text style={[s.muscleFilterText, muscleFilter === m && { color: '#FFFFFF' }]}>{m}</Text></Pressable>
        ))}
      </ScrollView>
      <Card style={{ paddingVertical: 6 }}>
        {libFiltered.map((ex, i) => (
          <Pressable key={ex.id}
            onPress={() => { setShowLibrary(false); setLibDetail(ex.id); }}
            style={[s.listRow, i === libFiltered.length - 1 && { borderBottomWidth: 0 }]}>
            <ExerciseThumb id={ex.id} size={72} />
            <View style={{ flex: 1 }}>
              <Text style={s.rowName}>{ex.name}</Text>
              <Text style={s.rowSub}>{ex.muscle} · {ex.equipment}</Text>
              <Text style={s.rowFine}>PR {prs[ex.id] ?? ex.pr} kg · prev {ex.prevWeight ? `${ex.prevWeight} kg × ${ex.prevReps}` : `${ex.prevReps} reps`}</Text>
            </View>
            <ChevronRight size={17} color={C.faint} />
          </Pressable>
        ))}
      </Card>
      <Text style={s.fine}>Every card shows its own machine and highlighted muscle. Tap for the full guide.</Text>
    </ScrollView>
  );

  // ── Rewards store: points -> protein bar etc ──
  if (showRewards) return frame(
    <ScrollView contentContainerStyle={[s.scroll,{paddingBottom:60}]} showsVerticalScrollIndicator={false}>
      <View style={s.headRow}><Text style={s.headTitle}>Rewards</Text>
        <Pressable onPress={()=>setShowRewards(false)} style={s.headBtn}><X size={18} color={C.text}/></Pressable></View>
      <Card>
        <View style={s.rowBetween}><View><Text style={s.rowSub}>Your points balance</Text>
          <Text style={s.hugeNum}>{points} <Text style={s.hugeUnit}>pts</Text></Text></View>
          <Coins size={34} color={C.text}/></View>
        <Bar value={Math.min(1,points/500)}/>
        <Text style={s.fine}>{points>=500?'Protein Bar unlocked — redeem below.':`${500-points} pts to a free Protein Bar.`} Workout +50 · streak day +20 · new PR +100 · friend joins +50.</Text>
      </Card>
      <Text style={s.sectionLabel}>This week's drop · {fmtDay(weekMonday)} – {fmtDay(weekSunday)}</Text>
      <Text style={s.fine}>Rewards change every Monday — a new set of 4 every week, so points always have a fresh target. {daysLeftInWeek === 0 ? 'Last day of this drop!' : `${daysLeftInWeek} day${daysLeftInWeek === 1 ? '' : 's'} left in this drop.`}</Text>
      {REWARDS.map(r=>{const got=redeemed.includes(`${r.id}-w${weekIndex}`); const can=points>=r.cost; return (
        <Card key={r.id}>
          <View style={s.rowBetween}><Text style={s.rowFine}>{r.tag}</Text><Text style={s.rowName}>{r.cost} pts</Text></View>
          <Text style={s.cardTitle}>{r.name}</Text><Text style={s.rowSub}>{r.note}</Text>
          <Bar value={Math.min(1,points/r.cost)}/>
          <Pressable onPress={()=>redeem(r)} style={[s.mainBtn, !can&&!got&&{backgroundColor:C.card3}]}>
            <Text style={[s.mainBtnText,!can&&!got&&{color:C.sub}]}>{got?`Redeemed · code GF-${r.id.toUpperCase()}-2026`:can?`Redeem ${r.name}`:`${r.cost-points} pts more`}</Text>
          </Pressable>
        </Card>);})}
      <Text style={s.sectionLabel}>Next week's drop (from Monday)</Text>
      <Card style={{paddingVertical:6}}>
        {NEXT_WEEK_REWARDS.map((r,i,a)=>(
          <View key={r.id} style={[s.listRow,i===a.length-1&&{borderBottomWidth:0}, {opacity:0.65}]}>
            <Gift size={16} color={C.faint}/><Text style={[s.rowName,{flex:1}]}>{r.name}</Text>
            <Text style={s.rowSub}>{r.cost} pts · locked</Text></View>))}
      </Card>
      <Text style={s.sectionLabel}>How points are earned</Text>
      <Card style={{paddingVertical:6}}>
        {[['Finish a workout','+50 pts'],['New personal record (PR)','+100 pts'],['Streak day check-in','+20 pts'],['Friend joins your circle','+50 pts'],['Log a meal / cheer a friend','+10 / +5 pts']].map(([a,b],i,arr)=>(
          <View key={a} style={[s.listRow,i===arr.length-1&&{borderBottomWidth:0}]}>
            <Zap size={16} color={C.sub}/><Text style={[s.rowName,{flex:1}]}>{a}</Text><Text style={s.rowName}>{b}</Text></View>))}
      </Card>
      {pointsLog.length?<><Text style={s.sectionLabel}>Recent points</Text>
        <Card style={{paddingVertical:6}}>{pointsLog.map((l,i)=>(
          <View key={i} style={[s.listRow,i===pointsLog.length-1&&{borderBottomWidth:0}]}>
            <Text style={[s.rowName,{flex:1}]}>{l.label}</Text>
            <Text style={s.rowName}>{l.pts>0?'+':''}{l.pts} pts</Text></View>))}</Card></>:null}
      <Text style={s.fine}>Demo rewards store — codes are shown in-app. A real launch connects partner gyms and stores.</Text>
    </ScrollView>);

  // ── Invite friends ──
  if (showInvite) return frame(
    <ScrollView contentContainerStyle={[s.scroll,{paddingBottom:60}]} showsVerticalScrollIndicator={false}>
      <View style={s.headRow}><Text style={s.headTitle}>Invite</Text>
        <Pressable onPress={()=>setShowInvite(false)} style={s.headBtn}><X size={18} color={C.text}/></Pressable></View>
      <Text style={s.body}>People quit alone. Invite friends, train together, keep each other consistent — and earn +50 points when a friend joins.</Text>
      <Card>
        <Text style={s.rowFine}>YOUR INVITE CODE</Text>
        <Text style={s.inviteCode}>{inviteCode}</Text>
        <Text style={s.rowSub}>gymforge.app/join/{inviteCode}</Text>
        <MainButton label="Copy invite link" onPress={copyInvite}/>
        <GhostButton label="Share on WhatsApp" onPress={()=>{try{window.open(`https://wa.me/?text=${encodeURIComponent('Train with me on GymForge — join my circle: gymforge.app/join/'+inviteCode)}`,'_blank');}catch{}}}/>
      </Card>
      <Text style={s.sectionLabel}>Add a friend by code</Text>
      <Card>
        <TextInput value={inviteCodeInput} onChangeText={setInviteCodeInput} placeholder="GF-AARA-1234"
          placeholderTextColor={C.faint} autoCapitalize="characters" style={s.field}/>
        <MainButton label="Add friend · +50 pts" onPress={addFriendByCode}/>
      </Card>
      <Text style={s.sectionLabel}>More ways to add friends</Text>
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <View style={s.qrBox}>{Array.from({ length: 25 }).map((_, i) => (
            <View key={i} style={{ width: 13, height: 13, backgroundColor: (i * 7 + inviteCode.length) % 3 ? '#000' : '#fff' }} />))}</View>
          <View style={{ flex: 1 }}><Text style={s.rowName}>Scan at the gym</Text>
            <Text style={s.rowSub}>Show this code — a friend scans and lands in your circle. (Demo visual)</Text></View>
        </View>
        <GhostButton label="Share via other apps" onPress={async () => {
          try { await (navigator as any).share({ title: 'GymForge', text: `Train with me on GymForge: gymforge.app/join/${inviteCode}` }); }
          catch { copyInvite(); } }} />
        <GhostButton label="Find friends from contacts" onPress={() => showToast('CONTACTS CONNECT IN THE FULL APP · USE CODE OR LINK HERE')} />
      </Card>
      <Text style={s.sectionLabel}>People you may know</Text>
      <Card style={{ paddingVertical: 6 }}>
        {[['Dev','Trains mornings · 5 day streak'],['Isha','Beginner · walk + core'],['Rohan','Leg day regular']].map(([n, note], i, arr) => {
          const added = friends.some((f) => f.name === n); return (
          <View key={n} style={[s.listRow, i === arr.length - 1 && { borderBottomWidth: 0 }]}>
            <Avatar name={n} size={40} />
            <View style={{ flex: 1 }}><Text style={s.rowName}>{n}</Text><Text style={s.rowSub}>{note}</Text></View>
            <Pressable disabled={added} onPress={() => { setFriends([...friends,
              { id: n.toLowerCase() + Date.now(), name: n, emoji: '', streak: 3, xp: 300, done: false, note: 'Just joined your circle' }]);
              award(50, 'Friend joined your circle'); showToast(`${n.toUpperCase()} ADDED · +50 POINTS`); }}
              style={[s.pill, added && s.pillOn]}>
              <Text style={[s.pillText, added && { color: '#000' }]}>{added ? 'Added' : 'Add'}</Text></Pressable>
          </View> ); })}
      </Card>
      <Text style={s.sectionLabel}>Your circle ({friends.length+1})</Text>
      <Card style={{paddingVertical:6}}>{friends.map(friendRow)}</Card>
    </ScrollView>);

  // ── Form a team (left button, like Coach on the right) ──
  if (showTeam) return frame(
    <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: 60 }]} showsVerticalScrollIndicator={false}>
      <View style={s.headRow}><Text style={s.headTitle}>Team</Text>
        <Pressable onPress={() => setShowTeam(false)} style={s.headBtn}><X size={18} color={C.text} /></Pressable></View>
      <Text style={s.body}>Duolingo-style friends + team quest: form a team, everyone checks in, the shared bar moves. Nobody wants to be the one who breaks the team streak.</Text>
      {teamName ? <Card>
        <Text style={s.rowFine}>YOUR TEAM</Text>
        <Text style={s.cardTitle}>{teamName}</Text>
        <Text style={s.rowSub}>{teamWeek}/{teamGoal} check-ins this week · you contributed {teamContrib}</Text>
        <Bar value={teamWeek / Math.max(1, teamGoal)} />
        <View style={s.avatarRow}>
          <Avatar name={name || 'You'} done={doneToday} size={40} />
          {friends.filter((f) => teamMembers.includes(f.id)).map((f) => <Avatar key={f.id} name={f.name} done={f.done} size={40} />)}
        </View>
        <Text style={s.fine}>Team code: GF-TEAM-{teamName.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() || 'FORGE'} — friends join with this code.</Text>
        <GhostButton label="Leave team" onPress={() => { setTeamName(''); setTeamJoined(false); setTeamMembers([]); showToast('LEFT TEAM'); }} />
      </Card> : <>
        <Text style={s.sectionLabel}>1 · Name your team</Text>
        <Card><TextInput value={teamName} onChangeText={setTeamName} placeholder="e.g. 7 AM Forge Squad"
          placeholderTextColor={C.faint} style={s.field} /></Card>
        <Text style={s.sectionLabel}>2 · Pick teammates</Text>
        <Card style={{ paddingVertical: 6 }}>
          {friends.map((f, i) => { const on = teamMembers.includes(f.id); return (
            <Pressable key={f.id} onPress={() => setTeamMembers(on ? teamMembers.filter((x) => x !== f.id) : [...teamMembers, f.id])}
              style={[s.listRow, i === friends.length - 1 && { borderBottomWidth: 0 }]}>
              <Avatar name={f.name} done={f.done} size={40} />
              <View style={{ flex: 1 }}><Text style={s.rowName}>{f.name}</Text>
                <Text style={s.rowSub}>{f.streak}-day streak · {f.done ? 'checked in today' : 'not yet today'}</Text></View>
              <View style={[s.checkBox, on && s.checkBoxOn]}>{on ? <Check size={13} color="#000" /> : null}</View>
            </Pressable> ); })}
        </Card>
        <Text style={s.sectionLabel}>3 · Weekly team goal</Text>
        <View style={s.chipRow}>{[10, 20, 30].map((g) => (
          <Pressable key={g} onPress={() => setTeamGoal(g)} style={[s.chip, teamGoal === g && s.chipOn]}>
            <Text style={[s.chipText, teamGoal === g && { color: '#000' }]}>{g} check-ins</Text></Pressable>))}</View>
        <MainButton label="Form my team" onPress={() => {
          if (!teamName.trim()) { showToast('GIVE YOUR TEAM A NAME FIRST'); return; }
          if (!teamMembers.length) { showToast('PICK AT LEAST ONE FRIEND'); return; }
          setTeamName(teamName.trim()); setTeamJoined(true); award(50, 'Formed a team'); gainXp(30);
          showToast(`TEAM ${teamName.trim().toUpperCase()} FORMED · +50 PTS`);
          sendChat(`I formed team "${teamName.trim()}" — ${teamGoal} check-ins this week. Who is in?`, 'invite'); }} />
      </>}
      <Text style={s.sectionLabel}>Join a friend's team</Text>
      <Card>
        <TextInput value={teamCodeInput} onChangeText={setTeamCodeInput} placeholder="GF-TEAM-XXXX"
          placeholderTextColor={C.faint} autoCapitalize="characters" style={s.field} />
        <GhostButton label="Join with code" onPress={() => {
          if (teamCodeInput.trim().length < 6) { showToast('ENTER A TEAM CODE LIKE GF-TEAM-FORGE'); return; }
          setTeamName('Forge Squad'); setTeamJoined(true);
          setTeamMembers(friends.slice(0, 3).map((f) => f.id)); setTeamCodeInput('');
          showToast('JOINED TEAM · YOUR CHECK-INS COUNT NOW'); }} />
      </Card>
      <Text style={s.sectionLabel}>Add friends (Duolingo-style)</Text>
      <Card>
        <Text style={s.rowSub}>Your code</Text>
        <Text style={s.inviteCode}>{inviteCode}</Text>
        <MainButton label="Copy invite link · +50 pts when they join" onPress={copyInvite} />
        <View style={s.divider} />
        <TextInput value={inviteCodeInput} onChangeText={setInviteCodeInput} placeholder="Friend code · GF-AARA-1234"
          placeholderTextColor={C.faint} autoCapitalize="characters" style={s.field} />
        <GhostButton label="Add friend by code" onPress={addFriendByCode} />
      </Card>
      <Text style={s.sectionLabel}>Your circle ({friends.length + 1})</Text>
      <Card style={{ paddingVertical: 6 }}>{friends.map(friendRow)}</Card>
    </ScrollView>);

  // ── Meals overlay ──
  if (showMeals) return frame(
    <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: 60 }]} showsVerticalScrollIndicator={false}>
      <View style={s.headRow}><Text style={s.headTitle}>Meals</Text>
        <Pressable onPress={() => setShowMeals(false)} style={s.headBtn}><X size={18} color={C.text} /></Pressable></View>
      <Card>
        <View style={s.rowBetween}>
          <View><Text style={s.hugeNum}>{totalKcal}</Text><Text style={s.rowSub}>of {DAILY_KCAL_GOAL} kcal today</Text></View>
          <Ring value={totalKcal / DAILY_KCAL_GOAL} size={84} label={`${Math.round((totalKcal / DAILY_KCAL_GOAL) * 100)}%`} />
        </View>
        <Bar value={totalKcal / DAILY_KCAL_GOAL} />
        <Text style={s.fine}>Home food counts. A gentle guide, not a diet rule.</Text>
      </Card>
      <Text style={s.sectionLabel}>Food scanner</Text>
      <Card style={{ padding: 12, gap: 10 }}>
        <View style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: '#101013', minHeight: 210,
          alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: scanning ? LIME : C.line }}>
          {photoUri ? <Image source={{ uri: photoUri }} style={{ width: '100%', height: 240 }} resizeMode="cover" />
            : <View style={{ alignItems: 'center', gap: 10, padding: 28 }}>
                <Camera size={40} color={LIME} />
                <Text style={s.cardTitle}>Point at your plate</Text>
                <Text style={[s.fine, { textAlign: 'center' }]}>Scan a photo, confirm the items and quantity, and calories + protein fill your rings.</Text>
              </View>}
          {scanning ? <View style={{ position: 'absolute', left: 14, right: 14, top: '48%', height: 3,
            backgroundColor: LIME, borderRadius: 2 }} /> : null}
          <View style={{ position: 'absolute', top: 12, left: 12, backgroundColor: 'rgba(0,0,0,0.7)',
            borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Text style={[s.rowFine, { color: LIME, fontWeight: '800', marginTop: 0 }]}>
              {scanning ? (scanStep || 'SCANNING…').toUpperCase() : 'GYMFORGE FOOD SCANNER'}</Text>
          </View>
        </View>
        <View style={s.grid2}>
          <View style={{ flex: 1 }}><MainButton label="Scan with camera" onPress={() => pickPhoto(true)} /></View>
          <View style={{ flex: 1 }}><GhostButton label="Upload photo" onPress={() => pickPhoto(false)} /></View>
        </View>
        <Text style={s.fine}>Saved on this device database — meals survive closing the app. Demo scanner suggests items; you confirm quantity before logging, so totals stay honest.</Text>
      </Card>
      {suggested.length > 0 && <>
        <Text style={s.fine}>Confirm what is actually on your plate — estimate, not medical advice.</Text>
        <Card style={{ paddingVertical: 6 }}>
          {suggested.map((f, i) => { const on = picked.includes(f.id); return (
            <Pressable key={f.id} onPress={() => setPicked(on ? picked.filter((x) => x !== f.id) : [...picked, f.id])}
              style={[s.listRow, i === suggested.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={[s.checkBox, on && s.checkBoxOn]}>{on ? <Check size={13} color="#000" /> : null}</View>
              <View style={{ flex: 1 }}>
                <Text style={[s.rowName, !on && { color: C.faint }]}>{f.name}</Text>
                <Text style={s.rowSub}>{f.kcal} kcal · {f.protein}g protein / {f.unit}</Text>
              </View>
              {on ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable onPress={() => setFoodQty({ ...foodQty, [f.id]: Math.max(1, (foodQty[f.id] || 1) - 1) })}
                  style={s.qtyBtn}><Text style={s.rowName}>−</Text></Pressable>
                <Text style={s.rowName}>×{foodQty[f.id] || 1}</Text>
                <Pressable onPress={() => setFoodQty({ ...foodQty, [f.id]: Math.min(6, (foodQty[f.id] || 1) + 1) })}
                  style={s.qtyBtn}><Text style={s.rowName}>+</Text></Pressable>
              </View> : null}
            </Pressable> ); })}
        </Card>
        <View style={s.chipRow}>
          {PORTIONS.map((po) => (
            <Pressable key={po.id} onPress={() => setPortion(po)} style={[s.chip, portion.id === po.id && s.chipOn]}>
              <Text style={[s.chipText, portion.id === po.id && { color: '#000' }]}>{po.label}</Text></Pressable>
          ))}
        </View>
        <View style={s.grid2}>
          <Card style={{ flex: 1 }}><Text style={s.bigNum}>{estimate.kcal}</Text><Text style={s.rowSub}>kcal est.</Text></Card>
          <Card style={{ flex: 1 }}><Text style={s.bigNum}>{estimate.protein}g</Text><Text style={s.rowSub}>protein</Text></Card>
          <Card style={{ flex: 1 }}><Text style={s.bigNum}>{estimate.carbs}g</Text><Text style={s.rowSub}>carbs</Text></Card>
          <Card style={{ flex: 1 }}><Text style={s.bigNum}>{estimate.fat}g</Text><Text style={s.rowSub}>fat</Text></Card>
        </View>
        <MainButton label={`Log scanned meal · ${estimate.kcal} kcal · +10 XP`} onPress={() => {
          if (estimate.kcal > 0) { addMeal(pickedFoods.map((f) => `${f.name.split(' (')[0]} ×${foodQty[f.id] || 1}`).join(', '), estimate.kcal, estimate.protein);
            setPhotoUri(''); setSuggested([]); setPicked([]); setFoodQty({}); } }} />
      </>}
      <Text style={s.sectionLabel}>Search food database</Text>
      <View style={s.searchRow}><Search size={17} color={C.faint} />
        <TextInput value={foodSearch} onChangeText={setFoodSearch} placeholder="Search rice, paneer, egg, biryani…"
          placeholderTextColor={C.faint} style={s.searchInput} /></View>
      {foodSearch.trim() ? <Card style={{ paddingVertical: 6 }}>
        {FOOD_DB.filter((f) => f.name.toLowerCase().includes(foodSearch.toLowerCase())).slice(0, 8).map((f, i, a) => (
          <Pressable key={f.id} onPress={() => { addMeal(f.name, f.kcal, f.protein); setFoodSearch(''); }}
            style={[s.listRow, i === a.length - 1 && { borderBottomWidth: 0 }]}>
            <View style={{ flex: 1 }}><Text style={s.rowName}>{f.name}</Text>
              <Text style={s.rowSub}>{f.protein}g protein · {f.carbs}g carbs · {f.fat}g fat</Text></View>
            <Text style={s.rowSub}>{f.kcal} kcal</Text><Plus size={17} color={LIME} />
          </Pressable>))}
        {!FOOD_DB.some((f) => f.name.toLowerCase().includes(foodSearch.toLowerCase()))
          ? <Text style={[s.fine, { padding: 14 }]}>Not in database yet — add it below with your own calories.</Text> : null}
      </Card> : null}
      <Text style={s.sectionLabel}>Quick add · +10 XP each</Text>
      <Card style={{ paddingVertical: 6 }}>
        {QUICK_MEALS.map((m, i) => (
          <Pressable key={m.name} onPress={() => addMeal(m.name, m.kcal)}
            style={[s.listRow, i === QUICK_MEALS.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={[s.rowName, { flex: 1 }]}>{m.name}</Text>
            <Text style={s.rowSub}>{m.kcal} kcal</Text><Plus size={17} color={C.sub} />
          </Pressable>
        ))}
      </Card>
      <Text style={s.sectionLabel}>Add your own</Text>
      <Card style={{ gap: 4 }}>
        <TextInput value={customMeal} onChangeText={setCustomMeal} placeholder="e.g. Mom's rajma chawal"
          placeholderTextColor={C.faint} style={s.field} />
        <View style={s.divider} />
        <TextInput value={customKcal} onChangeText={setCustomKcal} placeholder="Approx. calories"
          placeholderTextColor={C.faint} keyboardType="numeric" style={s.field} />
      </Card>
      <MainButton label="Log meal" onPress={() => { addMeal(customMeal.trim(), parseInt(customKcal, 10));
        setCustomMeal(''); setCustomKcal(''); }} />
      {meals.length ? <><Text style={s.sectionLabel}>Today's meals</Text>
        <Card style={{ paddingVertical: 6 }}>
          {meals.map((m, i) => (
            <View key={`${m.name}-${i}`} style={[s.listRow, i === meals.length - 1 && { borderBottomWidth: 0 }]}>
              <Text style={s.num}>{i + 1}</Text>
              <Text style={[s.rowName, { flex: 1 }]}>{m.name}</Text>
              <Text style={s.rowSub}>{m.kcal} kcal · {m.protein || 0}g</Text>
              <Pressable onPress={() => { setMeals(meals.filter((_, j) => j !== i)); showToast('MEAL REMOVED'); }}>
                <X size={16} color={C.faint} /></Pressable>
            </View>
          ))}
        </Card></> : <Text style={s.fine}>No meals logged yet today.</Text>}
    </ScrollView>
  );

  // ── Playbook overlay ──
  if (showPlaybook) return frame(
    <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: 60 }]} showsVerticalScrollIndicator={false}>
      <View style={s.headRow}><Text style={s.headTitle}>Playbook</Text>
        <Pressable onPress={() => setShowPlaybook(false)} style={s.headBtn}><X size={18} color={C.text} /></Pressable></View>
      <Text style={s.body}>Starting is easy. Staying is the game. Play today's missions, rescue your streak, beat the weekly boss:</Text>
      <Text style={s.sectionLabel}>Today's missions · tap to claim</Text>
      <Card style={{ paddingVertical: 6 }}>
        {([['water', 'Drink 2L water', 10, true], ['protein', 'Hit 90g protein', 20, totalProtein >= PROTEIN_GOAL],
           ['cheer', 'Cheer a friend', 10, cheers > 0], ['meal', 'Scan or log a meal', 10, meals.length > 0],
           ['move', 'Finish any workout', 30, doneToday]] as const).map(([id, label, pts, ready], i, a) => {
          const key = `${id}-${TODAY_ISO}`; const claimed = missionsDone.includes(key); return (
          <View key={id} style={[s.listRow, i === a.length - 1 && { borderBottomWidth: 0 }]}>
            <Zap size={16} color={claimed ? LIME : C.faint} />
            <View style={{ flex: 1 }}><Text style={s.rowName}>{label}</Text>
              <Text style={s.rowFine}>+{pts} points{ready ? '' : ' · not done yet'}</Text></View>
            <Pressable disabled={!ready || claimed} onPress={() => { setMissionsDone([...missionsDone, key]);
              award(pts, `Mission: ${label}`); gainXp(10); showToast(`MISSION COMPLETE · +${pts} PTS`); }}
              style={[s.pill, claimed && s.pillOn, !ready && { opacity: 0.4 }]}>
              <Text style={[s.pillText, claimed && { color: '#000' }]}>{claimed ? 'Claimed' : ready ? 'Claim' : 'Locked'}</Text></Pressable>
          </View> ); })}
      </Card>
      <Card>
        <View style={s.rowBetween}><Text style={s.cardTitle}>Weekly Boss: 5 check-ins</Text>
          <Text style={s.bigNum}>{Math.min(5, checkins % 6)}/5</Text></View>
        <Bar value={Math.min(1, (checkins % 6) / 5)} />
        <Text style={s.fine}>Beat the boss with your team — every check-in, meal scan and cheer damages it. Reward: bragging rights + points.</Text>
        <GhostButton label={teamName ? `Team: ${teamName} · ${teamWeek}/${teamGoal}` : 'Form a team to fight together'}
          onPress={() => { setShowPlaybook(false); setShowTeam(true); }} />
      </Card>
      <Card>
        <Text style={s.rowFine}>TODAY'S ADVENTURE</Text>
        <Text style={s.cardTitle}>{['Walk with a friend for 15 minutes', 'Try one new exercise from the library',
          'Beat one starter PR by 2.5 kg', 'Scan your highest-protein meal today',
          'Invite one friend to your circle'][adventure % 5]}</Text>
        <GhostButton label="Shuffle adventure" onPress={() => setAdventure(adventure + 1)} />
      </Card>
      <Card>
        <View style={s.rowBetween}><View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>Streak Rescue Center</Text>
          <Text style={s.rowSub}>{restoreTarget ? `${restoreTarget}-day streak at risk — comeback or freeze saves it.`
            : `Streak safe (${streak}). Freezes: ${freezeTokens}. Missed a day? Rescue it here, never reset.`}</Text></View>
          <Flame size={28} color={LIME} /></View>
        <MainButton label={restoreTarget ? `Comeback now · restore ${restoreTarget} days` : '5-minute comeback'} onPress={startComeback} />
        <View style={s.grid2}>
          <View style={{ flex: 1 }}><GhostButton label={`Use freeze (${freezeTokens})`} onPress={useFreeze} /></View>
          <View style={{ flex: 1 }}><GhostButton label="Demo: missed day" onPress={simulateMissedDay} /></View>
        </View>
      </Card>
      <Text style={s.sectionLabel}>Your week plan</Text>
      <Card style={{ paddingVertical: 6 }}>
        {WEEK_PLAN.map(([d, w, m], i) => (
          <View key={d} style={[s.listRow, i === WEEK_PLAN.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={[s.num, { width: 44 }]}>{d}</Text>
            <Text style={[s.rowName, { flex: 1 }]}>{w}</Text><Text style={s.rowSub}>{m}</Text>
          </View>
        ))}
      </Card>
      <Text style={s.sectionLabel}>Consistency rules</Text>
      <Card style={{ paddingVertical: 6 }}>
        {['Never miss twice. One missed day is life, two is a new habit.',
          '5 minutes counts. A comeback session beats a perfect plan skipped.',
          'Same time, same place. Attach it to chai, class, or a friend message.',
          'Tell your circle. A nudge from a friend beats willpower alone.',
          'Track sets and reps. Progress you can see keeps you coming back.'].map((r, i, a) => (
          <View key={r} style={[s.listRow, i === a.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={s.num}>{i + 1}</Text>
            <Text style={[s.rowName, { flex: 1, fontWeight: '600' }]}>{r}</Text>
          </View>
        ))}
      </Card>
      <Text style={s.sectionLabel}>Form basics</Text>
      <Card style={{ paddingVertical: 6 }}>
        {['Warm up 2 minutes — march, arm circles, easy squats.',
          'Slow beats fast. Control every rep, especially on the way down.',
          'Breathe out on effort, in on return. Never hold your breath.',
          'Pain is a stop sign. Muscle burn is fine, joint pain is not.',
          'Tap any exercise to see its 3D form before you start.'].map((r, i, a) => (
          <View key={r} style={[s.listRow, i === a.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={s.num}>{i + 1}</Text>
            <Text style={[s.rowName, { flex: 1, fontWeight: '600' }]}>{r}</Text>
          </View>
        ))}
      </Card>
      <Text style={s.sectionLabel}>Forge Plan — build your week in 20 seconds</Text>
      <Card>
        <Text style={s.body}>Real life first: how many days, how many minutes, what equipment? GymForge builds a week you can actually finish — short days included, never an all-or-nothing plan.</Text>
        <Text style={s.rowFine}>DAYS PER WEEK</Text>
        <View style={s.chipRow}>{[2,3,4,5].map((d) => (
          <Pressable key={d} onPress={() => setPlanDays(d)} style={[s.chip, planDays === d && { backgroundColor: LIME }]}>
            <Text style={[s.chipText, planDays === d && { color: '#000' }]}>{d} days</Text></Pressable>))}</View>
        <Text style={s.rowFine}>MINUTES PER SESSION</Text>
        <View style={s.chipRow}>{[5,15,30,45].map((m) => (
          <Pressable key={m} onPress={() => setPlanMins(m)} style={[s.chip, planMins === m && { backgroundColor: LIME }]}>
            <Text style={[s.chipText, planMins === m && { color: '#000' }]}>{m} min</Text></Pressable>))}</View>
        <Text style={s.rowFine}>EQUIPMENT</Text>
        <View style={s.chipRow}>{['No equipment','Dumbbells','Full gym'].map((e) => (
          <Pressable key={e} onPress={() => setPlanEquip(e)} style={[s.chip, planEquip === e && { backgroundColor: LIME }]}>
            <Text style={[s.chipText, planEquip === e && { color: '#000' }]}>{e}</Text></Pressable>))}</View>
        <MainButton label="Generate my week" onPress={() => {
          const pool = planEquip === 'No equipment' ? ['Beginner Full Body','Walk + Core','Rest / Stretch','Beginner Full Body','Walk With a Friend']
            : planEquip === 'Dumbbells' ? ['Shoulders + arms','Beginner Full Body','Walk + Core','Legs + glutes','Chest + tricep']
            : ['Chest + tricep','Back + bicep + legs','Rest / Stretch','Legs + glutes','Shoulders + arms'];
          const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
          const picks = [0,2,4,1,5].slice(0, planDays);
          setSavedPlan(days.map((d, i) => picks.includes(i) ? `${d} · ${pool[picks.indexOf(i) % pool.length]} · ${planMins} min` : `${d} · Rest / walk · 5 min`));
          showToast('YOUR WEEK IS READY · SHORT DAYS COUNT TOO'); }} />
        {savedPlan.length ? <View style={{ gap: 8, marginTop: 6 }}>
          {savedPlan.map((row) => <Pressable key={row} style={s.rowBetween}
            onPress={() => { if (row.includes('Rest')) { showToast('REST DAY · WALK + STRETCH COUNTS'); return; }
              setShowPlaybook(false); setRoutineDetail(row.includes('Beginner') || row.includes('Walk') ? 'r3' : 'r1'); }}>
            <Text style={[s.rowName, { flex: 1 }]}>{row}</Text>
            {row.includes('Rest') ? <Text style={s.rowFine}>REST</Text> : <Play size={15} color={LIME} />}</Pressable>)}
          <Text style={s.fine}>Busy day? Swap any session for the 5-minute comeback — the week still counts.</Text>
        </View> : null}
      </Card>
      <Card>
        <View style={s.rowBetween}><View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>Duolingo-style Streak Restore</Text>
          <Text style={s.rowSub}>Life happens. Use a freeze and your streak is restored after a missed day — count intact, no guilt, no reset to zero.</Text></View>
          <Text style={s.hugeNum}>{freezeTokens}</Text></View>
        <GhostButton label={freezeTokens ? `Use freeze (${freezeTokens} owned)` : 'No freeze — earn one in Rewards (300 pts)'}
          onPress={useFreeze} />
      </Card>
      <Image source={{ uri: PHOTOS.dumbbells }} style={s.heroPhoto} resizeMode="cover" />
      <MainButton label={restoreTarget ? `Comeback · restore ${restoreTarget}-day streak` : '5-minute comeback'} onPress={startComeback} />
    </ScrollView>
  );

  // ── Main app ──
  // Real-time calendar: actual current month, today highlighted,
  // white-filled only on days a workout was really completed.
  const calYear = TODAY.getFullYear(), calMonth = TODAY.getMonth();
  const firstOfMonth = new Date(calYear, calMonth, 1);
  const leadBlanks = (firstOfMonth.getDay() + 6) % 7; // Monday-start
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const thisWeek = weekDates();
  const todayPlan = WEEK_PLAN[(TODAY.getDay() + 6) % 7];
  const dotCalendar = (
    <Card>
      <View style={s.rowBetween}>
        <View>
          <Text style={s.cardTitle}>{MONTHS[calMonth]} {calYear}</Text>
          <Text style={s.rowSub}>Today · {DAYS[TODAY.getDay()]} {TODAY.getDate()} {MONTHS[calMonth]}</Text>
        </View>
        <Ring value={checkins > 0 ? Math.min(1, checkins / 20) : 0.04} size={56} label={String(streak)} />
      </View>
      <View style={s.calWeekHead}>
        {['M','T','W','T','F','S','S'].map((d, i) => <Text key={i} style={s.calWeekDay}>{d}</Text>)}
      </View>
      <View style={s.calGrid}>
        {Array.from({ length: leadBlanks }).map((_, i) => <View key={'b' + i} style={s.calCell} />)}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1; const iso = isoOf(new Date(calYear, calMonth, day));
          const done = completedDates.includes(iso); const isToday = iso === TODAY_ISO;
          const restoredDay = restoredDates.includes(iso);
          const future = day > TODAY.getDate();
          return (
            <View key={iso} style={s.calCell}>
              <View style={[s.calDay, done && s.calDayDone, restoredDay && { borderColor: LIME, borderWidth: 2 }, isToday && s.calDayToday]}>
                <Text style={[s.calDayText, done && { color: '#000000' },
                  future && !isToday && { color: C.faint }]}>{day}</Text>
                {isToday || done ? <View style={s.greenTick}><Check size={11} color="#FFFFFF" strokeWidth={3.4} /></View> : null}
              </View>
            </View> );
        })}
      </View>
      <View style={s.divider} />
      <Text style={s.rowFine}>THIS WEEK · REAL DATES</Text>
      {thisWeek.map((d, i) => { const iso = isoOf(d); const isToday = iso === TODAY_ISO;
        const done = completedDates.includes(iso); const plan = WEEK_PLAN[i];
        return (
          <View key={iso} style={[s.weekRow, isToday && s.weekRowToday]}>
            <Text style={[s.weekDate, isToday && { color: '#FFFFFF' }]}>{fmtDay(d)}</Text>
            <Text style={[s.rowName, { flex: 1, fontWeight: isToday ? '800' : '600' },
              !isToday && { color: C.sub }]}>{plan[1]}</Text>
            {isToday || done ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={s.greenTickInline}><Check size={11} color="#FFFFFF" strokeWidth={3.4} /></View>
              <Text style={[s.rowFine, { color: '#22C55E', fontWeight: '800' }]}>{done ? 'DONE' : 'TODAY'}</Text></View>
              : <Text style={s.rowFine}>{plan[2]}</Text>}
          </View> ); })}
      <Text style={s.fine}>Today is {todayPlan[1]}. White = workout done. Lime ring = streak-restored day (freeze/comeback). Nothing is pre-filled.</Text>
    </Card>
  );

  const liveFeed = (
    <Card style={{ paddingVertical: 6 }}>
      <View style={[s.listRow, { borderBottomWidth: 0, paddingBottom: 2 }]}>
        <View style={s.liveDot} />
        <Text style={[s.rowName, { flex: 1 }]}>Live in your circle</Text>
        <Text style={s.rowFine}>REAL-TIME</Text>
      </View>
      {feed.slice(0, 4).map((ev, i) => (
        <View key={ev.id} style={[s.listRow, i === Math.min(3, feed.length - 1) && { borderBottomWidth: 0 }]}>
          <Avatar name={ev.friendName} done size={36} />
          <View style={{ flex: 1 }}>
            <Text style={s.rowName}>{ev.text}</Text>
            <Text style={s.rowFine}>{ev.at} · +{ev.xp} XP</Text>
          </View>
          {ev.kind === 'pr' ? <Trophy size={17} color="#FFFFFF" /> : <Zap size={16} color={C.faint} />}
        </View>))}
    </Card>
  );

  return frame(
    <>
      <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: 130 }]} showsVerticalScrollIndicator={false}>
        {tab === 'workouts' && <>
          <ScreenHead title="Workouts" onSliders={() => setShowPlaybook(true)} onPlus={() => setShowLibrary(true)} />
          <Card style={s.gameStrip}>
            <Ring value={levelProgress(xp)} size={62} label={String(levelOf(xp))} />
            <View style={{ flex: 1 }}>
              <View style={s.rowBetween}>
                <Text style={s.rowName}>Level {levelOf(xp)} · {xp} XP</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Flame size={16} color={C.text} /><Text style={s.rowName}>{streak}</Text>
                </View>
              </View>
              <Bar value={levelProgress(xp)} />
              <Text style={s.rowFine}>{xpToNextLevel(xp)} XP to Level {levelOf(xp) + 1} · {checkins} check-ins · {BADGES.filter((b) => badgeEarned(b, checkins, cheers)).length}/{BADGES.length} badges · daily quest below</Text>
            </View>
          </Card>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 4 }}>
            {ROUTINES.map((r) => (
              <Pressable key={r.id} onPress={() => { setSelectedDay(r.id); setRoutineDetail(r.id); }}
                style={[s.chip, selectedDay === r.id && s.chipOn]}>
                <Text style={[s.chipText, selectedDay === r.id && { color: '#000' }]}>{r.name}</Text></Pressable>
            ))}
          </ScrollView>
          {(() => { const r = ROUTINES.find((x) => x.id === selectedDay)!; const act = ACTIVATION[r.id]; return (
            <Card>
              <View style={s.rowBetween}><Text style={s.cardTitle}>Muscles activating today</Text>
                <Text style={s.rowFine}>{r.name.toUpperCase()}</Text></View>
              <MuscleMap primary={act.primary} secondary={act.secondary} />
              <Text style={s.body}>{act.note}</Text>
            </Card> ); })()}
          <Card>
            <Text style={s.cardTitle}>Why you will stick here</Text>
            <Text style={s.body}>Forge Points collect into real rewards · streak never dies, comeback counts · friends notice kindly · weekly team quest. Built for the first 90 days, when 63% of people quit.</Text>
          </Card>
          <View style={s.grid2}>
            <Pressable style={{flex:1}} onPress={()=>setShowRewards(true)}><Card style={{flex:1}}>
              <View style={s.rowBetween}><Gift size={20} color={C.text}/><Text style={s.rowFine}>REWARDS</Text></View>
              <Text style={s.hugeNum}>{points}</Text><Text style={s.rowSub}>points · {points>=500?'protein bar unlocked':`${500-points} to protein bar`}</Text>
              <Bar value={Math.min(1,points/500)}/></Card></Pressable>
            <Pressable style={{flex:1}} onPress={()=>setShowInvite(true)}><Card style={{flex:1}}>
              <View style={s.rowBetween}><UserPlus size={20} color={C.text}/><Text style={s.rowFine}>INVITE</Text></View>
              <Text style={s.bigNum}>Bring a friend</Text><Text style={s.rowSub}>Code {inviteCode} · +50 pts when they join</Text>
            </Card></Pressable>
          </View>
          <Card>
            <View style={s.rowBetween}><Text style={s.cardTitle}>Comeback Mode · Streak Restore</Text><Clock3 size={20} color={C.sub}/></View>
            <Text style={s.body}>{restoreTarget
              ? `You missed a day — your ${restoreTarget}-day streak is at risk. Finish one short session now and it restores to ${restoreTarget + 1} days. No guilt, no reset.`
              : `Streak safe at ${streak} day${streak === 1 ? '' : 's'}. Miss a day and Comeback Mode restores it instead of resetting to zero. Freezes owned: ${freezeTokens}.`}</Text>
            <MainButton label={restoreTarget ? `Restore my ${restoreTarget}-day streak now` : 'Start 5-minute comeback'} onPress={startComeback}/>
            <View style={s.grid2}>
              <View style={{ flex: 1 }}><GhostButton label={`Use freeze (${freezeTokens})`} onPress={useFreeze} /></View>
              <View style={{ flex: 1 }}><GhostButton label="Demo: simulate missed day" onPress={simulateMissedDay} /></View>
            </View>
          </Card>
          <View>
            <Image source={{ uri: PHOTOS.gym }} style={s.heroPhoto} resizeMode="cover" />
            <Text style={s.heroCaption}>Every rep moves you forward.</Text>
          </View>
          {(() => { const r = ROUTINES.find((x) => x.id === selectedDay)!; const act = ACTIVATION[r.id]; return (
            <Card>
              <View style={s.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={s.cardTitle}>{r.name}</Text>
                  <Text style={s.rowSub}>{r.day} · {r.exerciseIds.length} exercises</Text>
                </View>
                <Pressable onPress={() => setRoutineDetail(r.id)} style={s.playBtn}>
                  <Play size={20} color="#000" /></Pressable>
              </View>
              {liveFeed}
              <Text style={s.fine}>Tap play, log every set — volume (sets × reps × weight) adds up live.</Text>
              <GhostButton label={`See ${r.exerciseIds.length} exercises — Peck Deck, Cable Fly, machine guides`} onPress={() => setRoutineDetail(r.id)} />
            </Card> ); })()}
          <View style={s.grid2}>
            <Pressable style={{ flex: 1 }} onPress={() => setRoutineDetail('r1')}>
              <Card style={{ flex: 1, minHeight: 168, justifyContent: 'space-between' }}>
                <View style={s.rowBetween}><Ring value={doneToday ? 1 : 0.08} label="1" />
                  <SlidersHorizontal size={16} color={C.faint} /></View>
                <View><Text style={s.cardTitle}>{ROUTINES[0].name}</Text>
                  <Text style={s.rowSub}>{ROUTINES[0].day}</Text></View>
              </Card>
            </Pressable>
            <Card style={{ flex: 1, minHeight: 168, justifyContent: 'space-between' }}>
              <View style={s.rowBetween}><View />
                <SlidersHorizontal size={16} color={C.faint} /></View>
              <View>
                <Text style={s.hugeNum}>{bodyKg ? lbs(bodyKg) : '—'} <Text style={s.hugeUnit}>lbs</Text></Text>
                <Text style={s.cardTitle}>Body weight</Text>
                <Text style={s.rowSub}>{bodyKg ? 'Latest log' : 'Log it in Progress'}</Text>
              </View>
            </Card>
          </View>
          {dotCalendar}
          <Card>
            <View style={s.rowBetween}>
              <View>
                <Text style={s.cardTitle}>Volume lifted</Text>
                <Text style={s.rowSub}>Last 7 days</Text>
              </View>
              <Text style={s.hugeNum}>{lbs(weekVolume).toLocaleString()} <Text style={s.hugeUnit}>lbs</Text></Text>
            </View>
          </Card>
          <Pressable onPress={() => setRoutineDetail('r3')}>
            <Card style={s.startCard}>
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle}>{ROUTINES[2].name}</Text>
                <Text style={s.rowSub}>{ROUTINES[2].day} · no equipment · with your circle</Text>
                <Text style={[s.rowFine, doneToday && { color: C.accent }]}>
                  {doneToday ? 'Done today — see you tomorrow' : 'Tap to start logging sets'}</Text>
              </View>
              <View style={s.playBtn}><Play size={20} color="#000" /></View>
            </Card>
          </Pressable>
          <View style={s.grid2}>
            <Card style={{ flex: 1 }}>
              <View style={s.rowBetween}><Flame size={18} color={C.sub} />
                <Text style={s.rowFine}>Level {levelOf(xp)}</Text></View>
              <Text style={s.bigNum}>{streak}</Text>
              <Text style={s.rowSub}>day streak · {xp} XP</Text>
              <Bar value={levelProgress(xp)} />
              <Text style={s.fine}>{xpToNextLevel(xp)} XP to next level. Missed a day? No guilt.</Text>
            </Card>
            <Pressable style={{ flex: 1 }} onPress={() => setShowMeals(true)}>
              <Card style={{ flex: 1 }}>
                <View style={s.rowBetween}><Utensils size={18} color={C.sub} />
                  <ChevronRight size={16} color={C.faint} /></View>
                <Text style={s.bigNum}>{totalKcal}</Text>
                <Text style={s.rowSub}>kcal today · photo scan</Text>
                <Bar value={totalKcal / DAILY_KCAL_GOAL} />
                <Text style={s.fine}>Tap to log a meal.</Text>
              </Card>
            </Pressable>
          </View>
          <Text style={s.sectionLabel}>Daily quest · move together</Text>
          <Card>
            <View style={s.rowBetween}>
              <Text style={s.cardTitle}>{teamDone} of {teamTotal} checked in</Text>
              <Text style={s.bigNum}>{teamDone}/{teamTotal}</Text>
            </View>
            <Bar value={teamRatio} />
            <View style={s.avatarRow}>
              {friends.map((f) => <Avatar key={f.id} name={f.name} done={f.done} size={40} />)}
              <Avatar name={name || 'You'} done={doneToday} size={40} />
            </View>
            <Text style={s.fine}>One more makes it a team win. Team challenge {TEAM_CHALLENGE.done}/{TEAM_CHALLENGE.total}.</Text>
          </Card>
          <View style={s.rowBetween}>
            <Text style={s.sectionLabel}>Routines</Text>
            <Pressable onPress={() => setShowLibrary(true)}><Text style={s.linkText}>Exercise library</Text></Pressable>
          </View>
          <Card style={{ paddingVertical: 6 }}>
            {ROUTINES.map((r, i) => (
              <Pressable key={r.id} onPress={() => setRoutineDetail(r.id)}
                style={[s.listRow, i === ROUTINES.length - 1 && { borderBottomWidth: 0 }]}>
                <Ring value={r.id === 'r3' && doneToday ? 1 : 0.08 + i * 0.05} size={46} label={String(r.ring)} />
                <View style={{ flex: 1 }}>
                  <Text style={s.rowName}>{r.name}</Text>
                  <Text style={s.rowSub}>{r.day} · {r.exerciseIds.length} exercises</Text>
                </View>
                <ChevronRight size={17} color={C.faint} />
              </Pressable>
            ))}
          </Card>
          <Text style={s.sectionLabel}>Friends today</Text>
          <Card style={{ paddingVertical: 6 }}>
            {friends.slice(0, 3).map((f, i) => (
              <View key={f.id} style={i === 2 ? { borderBottomWidth: 0 } : undefined}>{friendRow(f)}</View>
            ))}
          </Card>
          <Text style={s.sectionLabel}>Quests · earn points</Text>
          <Card style={{paddingVertical:6}}>
            {([['q1','Finish today\'s workout',50,doneToday],['q2','Cheer a friend',5,cheers>0],['q3','Log a meal',10,meals.length>0],['q4','Invite a friend to your circle',50,false]] as const).map(([id,label,pts,ready],i,arr)=>{
              const claimed=claimedQuests.includes(id); return (
              <View key={id} style={[s.listRow,i===arr.length-1&&{borderBottomWidth:0}]}>
                <Trophy size={17} color={claimed?C.text:C.faint}/>
                <View style={{flex:1}}><Text style={s.rowName}>{label}</Text><Text style={s.rowFine}>+{pts} points</Text></View>
                <Pressable disabled={!ready||claimed} onPress={()=>{setClaimedQuests([...claimedQuests,id]);award(pts,label);showToast(`QUEST COMPLETE · +${pts} PTS`);}}
                  style={[s.pill,claimed&&s.pillOn,!ready&&{opacity:0.4}]}>
                  <Text style={[s.pillText,claimed&&{color:'#000'}]}>{claimed?'Claimed':ready?'Claim':'Locked'}</Text></Pressable>
              </View>);})}
          </Card>
        </>}

        {tab === 'history' && <>
          <ScreenHead title="History" onPlus={() => setRoutineDetail('r3')} />
          {dotCalendar}
          <View style={s.grid2}>
            <Card style={{ flex: 1 }}><Text style={s.bigNum}>{checkins}</Text>
              <Text style={s.rowSub}>total check-ins</Text></Card>
            <Card style={{ flex: 1 }}><Text style={s.bigNum}>{streak}</Text>
              <Text style={s.rowSub}>day streak</Text></Card>
          </View>
          <Text style={s.sectionLabel}>Past workouts</Text>
          {history.length ? <Card style={{ paddingVertical: 6 }}>
            {history.map((h, i) => (
              <View key={i} style={[s.listRow, i === history.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowName}>{h.title}</Text>
                  <Text style={s.rowSub}>{h.date} · {h.sets} sets</Text>
                </View>
                <Text style={s.rowName}>{lbs(h.volume).toLocaleString()} lbs</Text>
              </View>
            ))}
          </Card> : <Card><Text style={s.body}>No workouts yet. Your calendar starts empty — finish one and today lights up.</Text>
            <View style={{ height: 12 }} />
            <MainButton label="See first workout exercises" onPress={() => setRoutineDetail('r3')} /></Card>}
          <Text style={s.sectionLabel}>Personal records</Text>
          <Text style={s.fine}>Beat the starter record in any session and it becomes YOUR record here, with the date. Saved on device.</Text>
          <Card style={{ paddingVertical: 6 }}>
            {[...LIBRARY].filter((e) => e.pr > 0)
              .sort((a, b) => ((prs[b.id] ?? 0) > b.pr ? 1 : 0) - ((prs[a.id] ?? 0) > a.pr ? 1 : 0))
              .map((ex, i, a) => { const mine = (prs[ex.id] ?? 0) > ex.pr; return (
              <View key={ex.id} style={[s.listRow, i === a.length - 1 && { borderBottomWidth: 0 }]}>
                <Trophy size={16} color={mine ? LIME : C.faint} />
                <View style={{ flex: 1 }}>
                  <Text style={s.rowName}>{ex.name}{mine ? <Text style={{ color: LIME }}>  ·  YOUR PR</Text> : null}</Text>
                  <Text style={s.rowSub}>{mine ? `Set ${prDates[ex.id] || 'recently'} · starter record was ${ex.pr} kg` : `Starter record — lift over ${ex.pr} kg to claim it`}</Text>
                </View>
                <Text style={[s.rowName, mine && { color: LIME }]}>{prs[ex.id] ?? ex.pr} kg</Text>
              </View> ); })}
          </Card>
        </>}

        {tab === 'progress' && <>
          <ScreenHead title="Progress" onSliders={() => setShowPlaybook(true)} />
          <Text style={s.sectionLabel}>Today's fuel — calories & protein</Text>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
              <View style={{ width: 132, height: 132, alignItems: 'center', justifyContent: 'center' }}>
                <Svg width={132} height={132} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
                  <Circle cx={66} cy={66} r={58} stroke="#2C2C32" strokeWidth={11} fill="none" />
                  <Circle cx={66} cy={66} r={58} stroke={LIME} strokeWidth={11} fill="none" strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 58}`} strokeDashoffset={2 * Math.PI * 58 * (1 - Math.min(1, totalKcal / DAILY_KCAL_GOAL))} />
                  <Circle cx={66} cy={66} r={42} stroke="#2C2C32" strokeWidth={9} fill="none" />
                  <Circle cx={66} cy={66} r={42} stroke="#FFFFFF" strokeWidth={9} fill="none" strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 42}`} strokeDashoffset={2 * Math.PI * 42 * (1 - Math.min(1, totalProtein / PROTEIN_GOAL))} />
                </Svg>
                <Text style={[s.bigNum, { fontSize: 24 }]}>{totalKcal}</Text>
                <Text style={s.rowFine}>kcal today</Text>
              </View>
              <View style={{ flex: 1, gap: 8 }}>
                <View style={s.rowBetween}><Text style={s.rowName}>Calories</Text>
                  <Text style={s.rowSub}>{totalKcal}/{DAILY_KCAL_GOAL}</Text></View>
                <View style={s.actTrack}><View style={[s.actFill, { width: `${Math.min(100, totalKcal / DAILY_KCAL_GOAL * 100)}%`, backgroundColor: LIME }]} /></View>
                <View style={s.rowBetween}><Text style={s.rowName}>Protein</Text>
                  <Text style={s.rowSub}>{totalProtein}/{PROTEIN_GOAL}g</Text></View>
                <View style={s.actTrack}><View style={[s.actFill, { width: `${Math.min(100, totalProtein / PROTEIN_GOAL * 100)}%`, backgroundColor: '#FFFFFF' }]} /></View>
                <Text style={s.fine}>{totalProtein >= PROTEIN_GOAL ? 'Protein goal hit — muscles fed.' :
                  `${PROTEIN_GOAL - totalProtein}g protein to go. Dal, paneer, eggs or milk get you there.`}</Text>
              </View>
            </View>
            <MainButton label="Log food · photo scan" onPress={() => setShowMeals(true)} />
            {meals.length ? <Text style={s.fine}>Today: {meals.map((m) => `${m.name} (${m.kcal} kcal · ${m.protein || 0}g)`).join('  ·  ')}</Text>
              : <Text style={s.fine}>Nothing logged yet — snap your plate, confirm items, rings fill up.</Text>}
          </Card>
          <Card>
            <Text style={s.cardTitle}>Next best move</Text>
            <Text style={s.body}>{!doneToday ? 'A 5-minute comeback today beats a perfect plan tomorrow. Your circle will see it live.'
              : totalProtein < PROTEIN_GOAL ? 'Workout done. Now feed it — hit your protein ring before dinner.'
              : 'Workout and protein both done. Cheer a friend and lock the day in.'}</Text>
          </Card>
          <Pressable onPress={()=>setShowRewards(true)}><Card>
            <View style={s.rowBetween}><View><Text style={s.cardTitle}>Points & rewards</Text>
              <Text style={s.rowSub}>PR +100 · workout +50 · protein bar at 500</Text></View>
              <Text style={s.hugeNum}>{points}</Text></View>
            <Bar value={Math.min(1,points/500)}/><Text style={s.fine}>Tap to open rewards store.</Text>
          </Card></Pressable>
          <View style={s.grid2}>
            <Card style={{ flex: 1, minHeight: 150, justifyContent: 'space-between' }}>
              <Ring value={levelProgress(xp)} label={String(levelOf(xp))} />
              <View><Text style={s.cardTitle}>Level {levelOf(xp)}</Text>
                <Text style={s.rowSub}>{xp} XP · {xpToNextLevel(xp)} to next</Text></View>
            </Card>
            <Card style={{ flex: 1, minHeight: 150, justifyContent: 'space-between' }}>
              <View />
              <View>
                <Text style={s.hugeNum}>{bodyKg ? lbs(bodyKg) : '—'} <Text style={s.hugeUnit}>lbs</Text></Text>
                <Text style={s.cardTitle}>Body weight</Text>
                <Text style={s.rowSub}>{weights.length ? `${weights.length} logs` : 'No logs yet'}</Text>
              </View>
            </Card>
          </View>
          <Card>
            <View style={s.rowBetween}>
              <View><Text style={s.cardTitle}>Volume lifted</Text>
                <Text style={s.rowSub}>Last 7 days</Text></View>
              <Text style={s.hugeNum}>{lbs(weekVolume).toLocaleString()} <Text style={s.hugeUnit}>lbs</Text></Text>
            </View>
            <View style={s.chartRow}>
              {[0.25, 0.4, 0.32, 0.55, 0.48, 0.7, Math.min(1, 0.25 + weekVolume / 4000)].map((v, i) => (
                <View key={i} style={s.chartCol}>
                  <View style={[s.chartBar, { height: 16 + v * 84 }, i === 6 && { backgroundColor: LIME }]} />
                  <Text style={s.rowFine}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}</Text>
                </View>
              ))}
            </View>
          </Card>
          <Text style={s.sectionLabel}>Body weight trend</Text>
          <Card>
            <View style={s.rowBetween}>
              <View><Text style={s.cardTitle}>Body weight</Text>
                <Text style={s.rowSub}>{weights.length ? `${weights.length} logs · real entries` : 'Log below — chart builds from your entries'}</Text></View>
              <Text style={s.hugeNum}>{bodyKg ? bodyKg : '—'} <Text style={s.hugeUnit}>kg</Text></Text>
            </View>
            {weights.length >= 2
              ? <LineChart values={weights.map((w) => w.kg)} unit="kg" />
              : <Text style={s.fine}>Add two weight logs and your trend line appears here, Lyfta-style.</Text>}
          </Card>
          <Text style={s.sectionLabel}>Strength — PR per exercise</Text>
          <Card style={{ paddingVertical: 6 }}>
            {['bench', 'lat-pull', 'leg-press', 'peck-deck', 'pushdown'].map((id, i, arr) => {
              const ex = LIBRARY.find((e) => e.id === id)!;
              const hist = kgHistory(ex);
              return (
                <Pressable key={id} onPress={() => setLibDetail(id)}
                  style={[s.listRow, i === arr.length - 1 && { borderBottomWidth: 0 }]}>
                  <ExerciseThumb id={id} size={48} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.rowName}>{ex.name}</Text>
                    <Text style={s.rowSub}>{ex.muscle} · top set {hist[hist.length - 1]} kg</Text>
                  </View>
                  <Spark values={hist} />
                  <View style={{ alignItems: 'flex-end', minWidth: 64 }}>
                    <Text style={s.bigNum}>{prs[id] ?? ex.pr}</Text>
                    <Text style={s.rowFine}>PR kg</Text>
                  </View>
                </Pressable> );
            })}
          </Card>
          <Text style={s.sectionLabel}>Muscle volume distribution</Text>
          <Card>
            {(() => {
              const vol: Record<string, number> = {};
              Object.entries(logs).forEach(([id, sets]) => {
                const ex = LIBRARY.find((e) => e.id === id); if (!ex) return;
                const v = sets.filter((x) => x.done).reduce((a, x) => a + (parseFloat(x.weight) || 0) * (parseFloat(x.reps) || 0), 0);
                if (v > 0) vol[ex.muscle] = (vol[ex.muscle] || 0) + v;
              });
              const real = Object.keys(vol).length > 0;
              const rows = real ? Object.entries(vol).sort((a, b) => b[1] - a[1])
                : [['Chest', 4200], ['Back', 3600], ['Legs', 5100], ['Arms', 1800], ['Shoulders', 1500]] as [string, number][];
              const max = Math.max(...rows.map((r) => r[1]), 1);
              const total = rows.reduce((a, r) => a + r[1], 0);
              return (<>
                <Text style={s.fine}>{real ? 'From your logged sets this week.' : 'Planned split volume — log sets and this becomes your real distribution.'}</Text>
                {rows.map(([m, v]) => (
                  <View key={m} style={{ gap: 5, marginTop: 12 }}>
                    <View style={s.rowBetween}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                        <MuscleIcon muscle={m} active />
                        <Text style={s.rowName}>{m}</Text>
                      </View>
                      <Text style={s.rowSub}>{Math.round(v).toLocaleString()} kg · {Math.round((v / total) * 100)}%</Text>
                    </View>
                    <View style={s.actTrack}><View style={[s.actFill,
                      { width: `${(v / max) * 100}%`, backgroundColor: '#FF3B1F' }]} /></View>
                  </View>
                ))}
              </>);
            })()}
          </Card>
          <Text style={s.sectionLabel}>Weight log</Text>
          <Card>
            <View style={s.rowBetween}>
              <View><Text style={s.cardTitle}>{bodyKg ? `${bodyKg} kg` : 'No weight yet'}</Text>
                <Text style={s.rowSub}>{weights.length > 1
                  ? `${weights[weights.length - 1].kg - weights[0].kg >= 0 ? '+' : ''}${(weights[weights.length - 1].kg - weights[0].kg).toFixed(1)} kg since first log · ${weights.length} entries`
                  : 'One entry per day — logging again today updates it.'}</Text></View>
              {bodyKg ? <Text style={s.rowSub}>{lbs(bodyKg)} lbs</Text> : null}
            </View>
            <View style={s.inputRow}>
              <Pressable style={s.qtyBtn} onPress={() => setWeightInput(String(Math.max(20, (parseFloat(weightInput) || bodyKg || 60) - 0.5)))}>
                <Text style={s.rowName}>−</Text></Pressable>
              <TextInput value={weightInput} onChangeText={setWeightInput} placeholder={bodyKg ? String(bodyKg) : "Today's weight (kg)"}
                placeholderTextColor={C.faint} keyboardType="numeric" style={[s.pillInput, { textAlign: 'center' }]} />
              <Pressable style={s.qtyBtn} onPress={() => setWeightInput(String(Math.min(300, (parseFloat(weightInput) || bodyKg || 60) + 0.5)))}>
                <Text style={s.rowName}>+</Text></Pressable>
              <Pressable style={s.roundBtn} onPress={() => { const kg = Math.round(parseFloat(weightInput) * 10) / 10;
                if (!(kg > 20 && kg < 300)) { showToast('ENTER A WEIGHT BETWEEN 20 AND 300 KG'); return; }
                const rest = weights.filter((w) => w.date !== TODAY_ISO);
                setWeights([...rest, { date: TODAY_ISO, kg }].sort((a, b) => a.date.localeCompare(b.date)));
                setWeightInput(''); gainXp(10); showToast(rest.length === weights.length ? 'WEIGHT LOGGED · SAVED · +10 XP' : 'TODAY UPDATED · SAVED'); }}>
                <Check size={18} color="#000" /></Pressable>
            </View>
            {weights.length ? <View style={{ gap: 4, marginTop: 8 }}>
              {[...weights].reverse().slice(0, 6).map((w) => (
                <View key={w.date} style={s.rowBetween}>
                  <Text style={s.rowSub}>{w.date === TODAY_ISO ? 'Today' : w.date}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Text style={s.rowName}>{w.kg} kg</Text>
                    <Pressable onPress={() => setWeights(weights.filter((x) => x.date !== w.date))}>
                      <X size={15} color={C.faint} /></Pressable>
                  </View>
                </View>))}
            </View> : null}
          </Card>
          <Text style={s.sectionLabel}>Body progress photos</Text>
          <Text style={s.fine}>Private by design — photos stay on this device only.</Text>
          {bodyPhotos.length >= 2 ? (
            <View style={s.compareWrap}>
              <Image source={{ uri: bodyPhotos[bodyPhotos.length - 1].uri }} style={s.compareImg} resizeMode="cover" />
              <View style={[s.compareClip, { width: `${compare}%` }]}>
                <Image source={{ uri: bodyPhotos[0].uri }} style={[s.compareImg, { width: 348 }]} resizeMode="cover" />
              </View>
              <View style={[s.compareLine, { left: `${compare}%` }]} />
              <Text style={[s.compareTag, { left: 12 }]}>BEFORE · {bodyPhotos[0].date}</Text>
              <Text style={[s.compareTag, { right: 12 }]}>NOW · {bodyPhotos[bodyPhotos.length - 1].date}</Text>
            </View>
          ) : bodyPhotos.length === 1 ? (
            <Image source={{ uri: bodyPhotos[0].uri }} style={s.photoPreview} resizeMode="cover" />
          ) : (
            <Card style={s.photoEmpty}><Camera size={26} color={C.faint} />
              <Text style={s.fine}>Add your first photo today. In 4 weeks, compare and see the change.</Text></Card>
          )}
          {bodyPhotos.length >= 2 ? <View style={s.chipRow}>
            {[0, 25, 50, 75, 100].map((v) => (
              <Pressable key={v} onPress={() => setCompare(v)} style={[s.chip, compare === v && s.chipOn]}>
                <Text style={[s.chipText, compare === v && { color: '#000' }]}>{v}%</Text></Pressable>
            ))}</View> : null}
          {bodyPhotos.length > 0 ? <View style={s.timelineRow}>
            {bodyPhotos.map((bp, i) => (
              <View key={i} style={{ alignItems: 'center', gap: 5 }}>
                <Image source={{ uri: bp.uri }} style={s.timelineImg} resizeMode="cover" />
                <Text style={s.rowFine}>{bp.date.toUpperCase()}</Text>
              </View>
            ))}</View> : null}
          <GhostButton label="Add body photo" onPress={addBodyPhoto} />
          <Text style={s.sectionLabel}>Measurements (optional, cm)</Text>
          <View style={s.grid2}>
            {[['Waist', waist, setWaist], ['Chest', chest, setChest], ['Arm', arm, setArm]].map(([label, val, set]: any) => (
              <Card key={label} style={{ flex: 1 }}>
                <Text style={s.rowSub}>{label}</Text>
                <TextInput value={val} onChangeText={set} placeholder="—" placeholderTextColor={C.faint}
                  keyboardType="numeric" style={s.measureInput} />
              </Card>
            ))}
          </View>
          <Text style={s.sectionLabel}>Muscle change estimate</Text>
          <Card>
            <Text style={s.fine}>Vs last month, from photos, weight, measurements and volume. Estimate only.</Text>
            {muscle.groups.map((g) => (
              <View key={g.group} style={{ gap: 5, marginTop: 12 }}>
                <View style={s.rowBetween}><Text style={s.rowName}>{g.group}</Text>
                  <Text style={s.rowName}>+{g.changePct}%</Text></View>
                <Bar value={Math.min(1, g.changePct / 10)} />
                <Text style={s.fine}>{g.note}</Text>
              </View>
            ))}
            <View style={s.divider} />
            <Text style={s.rowSub}>Strength gain estimate</Text>
            <Text style={s.hugeNum}>+{muscle.strengthGainPct}<Text style={s.hugeUnit}>%</Text></Text>
            <Text style={s.fine}>{muscle.retained}</Text>
            <Text style={s.fine}>{muscle.disclaimer}</Text>
          </Card>
          <Text style={s.sectionLabel}>Badges</Text>
          <Card style={{ paddingVertical: 6 }}>
            {BADGES.map((b, i) => { const earned = badgeEarned(b, checkins, cheers); return (
              <View key={b.name} style={[s.listRow, i === BADGES.length - 1 && { borderBottomWidth: 0 }, !earned && { opacity: 0.45 }]}>
                <Text style={[s.num, earned && { color: C.accent }]}>{earned ? '✓' : i + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowName}>{b.name}</Text>
                  <Text style={s.rowSub}>{earned ? 'Earned' : b.why}</Text>
                </View>
              </View> ); })}
          </Card>
          <Card>
            <Text style={s.cardTitle}>Your data is saved</Text>
            <Text style={s.rowSub}>Meals, weight, PRs, streak, team and points save on this device database and survive closing the app. Cloud backend plugs into the same save layer at launch.</Text>
          </Card>
          <Card>
            <Text style={s.rowName}>{name || 'Friend'}</Text>
            <Text style={s.rowSub}>{email || 'Demo account'} · Goal: {goal}</Text>
            <View style={{ height: 12 }} />
            <GhostButton label="Log out / switch account" onPress={logout} />
          </Card>
        </>}

        {tab === 'circle' && <>
          <ScreenHead title="Circle" onPlus={() => setShowInvite(true)} />
          <Card>
            <View style={s.rowBetween}>
              <Text style={s.cardTitle}>Team challenge · live</Text>
              <Text style={s.bigNum}>{teamDone}/{teamTotal}</Text>
            </View>
            <Text style={s.rowSub}>{TEAM_CHALLENGE.title} — {teamWeek}/{TEAM_CHALLENGE.total} this week. Live: friend check-ins and your finished workouts move this bar.</Text>
            <Bar value={teamWeek / TEAM_CHALLENGE.total} />
            <View style={s.rowBetween}><Text style={s.rowFine}>YOUR CONTRIBUTION</Text>
              <Text style={s.rowName}>{teamContrib} check-in{teamContrib === 1 ? '' : 's'}</Text></View>
            {friends.map((f) => <View key={f.id} style={s.rowBetween}>
              <Text style={s.rowSub}>{f.name}</Text>
              <Text style={s.rowFine}>{f.done ? 'checked in today · +1' : 'not yet today'}</Text></View>)}
            {teamWeek >= TEAM_CHALLENGE.total
              ? <Text style={[s.rowName, { color: LIME }]}>Team goal smashed — everyone earns 100 pts.</Text>
              : teamJoined
              ? <Text style={s.fine}>{TEAM_CHALLENGE.total - teamWeek} to go. Finish a workout or cheer a friend to push the team.</Text>
              : <MainButton label="Join team challenge" onPress={() => { setTeamJoined(true);
                  showToast('JOINED · YOUR CHECK-INS NOW COUNT FOR THE TEAM'); }} />}
            <View style={s.avatarRow}>
              {friends.map((f) => <Avatar key={f.id} name={f.name} done={f.done} size={40} />)}
              <Avatar name={name || 'You'} done={doneToday} size={40} />
            </View>
          </Card>
          <Card>
            <View style={s.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle}>Connect with friends</Text>
                <Text style={s.rowSub}>Share your invite link — friends join your circle, see streaks and lift progression.</Text>
              </View>
              <Users size={22} color={C.sub} />
            </View>
            <Text style={s.inviteCode}>{inviteCode}</Text>
            <MainButton label="Invite friends · +50 pts when they join" onPress={() => setShowInvite(true)} />
            <GhostButton label="Copy invite link" onPress={copyInvite} />
          </Card>
          {liveFeed}
          <Text style={s.sectionLabel}>Friends progression — who lifts how much</Text>
          <Card style={{ paddingVertical: 6 }}>
            {friends.map((f, i) => (
              <Pressable key={f.id} onPress={() => setFriendDetail(f.id)}
                style={[s.listRow, i === friends.length - 1 && { borderBottomWidth: 0 }]}>
                <Avatar name={f.name} done={f.done} size={40} />
                <View style={{ flex: 1 }}>
                  <Text style={s.rowName}>{f.name}</Text>
                  <Text style={s.rowSub}>Lat Pulldown {FRIEND_LIFTS[f.id][0].kg} kg · Bench {FRIEND_LIFTS[f.id][1].kg} kg</Text>
                </View>
                <Text style={s.rowFine}>COMPARE</Text><ChevronRight size={16} color={C.faint} />
              </Pressable>))}
          </Card>
          <Text style={s.sectionLabel}>Friends today</Text>
          <Card style={{ paddingVertical: 6 }}>{friends.map(friendRow)}</Card>
          <Text style={s.sectionLabel}>Leaderboard</Text>
          <Card style={{ paddingVertical: 6 }}>
            {leaderboard.map((p, i) => (
              <View key={p.id} style={[s.listRow, i === leaderboard.length - 1 && { borderBottomWidth: 0 }]}>
                <Text style={[s.num, p.id === 'you' && { color: C.accent }]}>{i + 1}</Text>
                <Avatar name={p.name} done={p.done} size={36} />
                <Text style={[s.rowName, { flex: 1 }, p.id === 'you' && { color: C.accent }]}>
                  {p.name}{p.id === 'you' ? ' (you)' : ''}</Text>
                <Text style={s.rowSub}>{p.xp} XP</Text>
              </View>
            ))}
          </Card>
          <Text style={s.fine}>Friendly, not fierce — last place still earns team XP.</Text>
          <Text style={s.sectionLabel}>Circle chat</Text>
          <Card>
            <ScrollView ref={chatScroll} style={{ height: 340 }} nestedScrollEnabled
              onContentSizeChange={() => chatScroll.current?.scrollToEnd({ animated: true })}
              showsVerticalScrollIndicator={false}>
            {chat.filter((m, i, a) => i === 0 || !(m.from === a[i-1].from && m.text === a[i-1].text)).map((m) => { const mine = m.from === (name || 'You'); return (
              <View key={m.id} style={[s.msgRow, mine && { flexDirection: 'row-reverse' }]}>
                {!mine ? <Avatar name={m.from} size={32} /> : null}
                <View style={[s.bubble, mine && s.bubbleMine]}>
                  {!mine ? <Text style={s.msgFrom}>{m.from}{m.kind ? ` · ${m.kind}` : ''}</Text> : null}
                  <Text style={[s.msgText, mine && { color: '#000' }]}>{m.text}</Text>
                </View>
              </View> ); })}
            {typingFriend ? <View style={s.msgRow}><Avatar name={typingFriend} size={32} />
              <View style={s.bubble}><Text style={s.msgText}>{typingFriend} is typing…</Text></View></View> : null}
            </ScrollView>
            <View style={s.chipRow}>
              <Pressable style={s.chip} onPress={() => sendChat('Cheering for everyone who showed up today.', 'cheer')}>
                <Text style={s.chipText}>Cheer circle</Text></Pressable>
              <Pressable style={s.chip} onPress={() => sendChat('Gentle nudge — 5 minutes counts. Who is in?', 'nudge')}>
                <Text style={s.chipText}>Nudge</Text></Pressable>
              <Pressable style={s.chip} onPress={() => sendChat('Together session tomorrow 7 AM — 15 min full body. Join?', 'invite')}>
                <Text style={s.chipText}>Together session</Text></Pressable>
            </View>
            <View style={s.inputRow}>
              <TextInput value={chatInput} onChangeText={setChatInput} placeholder="Message your circle…"
                placeholderTextColor={C.faint} style={s.pillInput} onSubmitEditing={() => sendChat(chatInput)} />
              <Pressable onPress={() => sendChat(chatInput)} style={s.roundBtn}>
                <Send size={17} color="#000" /></Pressable>
            </View>
          </Card>
          <Pressable onPress={() => setShowPlaybook(true)}>
            <Card><BookOpen size={20} color={C.sub} />
              <Text style={s.cardTitle}>Playbook</Text><Text style={s.rowSub}>Forge Plan, streak freeze, how to never quit</Text></Card>
          </Pressable>
        </>}
      </ScrollView>

      {slideNotif ? <Pressable onPress={() => setSlideNotif('')} style={s.slideNotif}>
        <Trophy size={18} color={LIME} />
        <Text style={[s.rowName, { flex: 1 }]}>{slideNotif}</Text>
        <X size={15} color={C.faint} />
      </Pressable> : null}
      {finishSummary && streakIntro === null ? (
        <View style={s.introOverlay}>
          <ScrollView contentContainerStyle={{ alignItems: 'center', gap: 12, paddingVertical: 24 }} showsVerticalScrollIndicator={false}>
            <View style={s.introRing}><Check size={44} color={LIME} strokeWidth={2.4} /></View>
            <Text style={s.introLabel}>WORKOUT SAVED</Text>
            <Text style={[s.detailTitle, { textAlign: 'center' }]}>{finishSummary.title}</Text>
            <Text style={s.body}>{finishSummary.mins} min · {finishSummary.sets} sets · {finishSummary.volume.toLocaleString()} kg volume</Text>
            <Text style={[s.hugeNum, { color: LIME }]}>+{finishSummary.pts} pts</Text>
            <Text style={s.rowName}>Streak now {finishSummary.newStreak} day{finishSummary.newStreak === 1 ? '' : 's'} — calendar ticked green.</Text>
            {/* Flex card — Strava-style story share, so progress is seen and friends pull you back */}
            <View style={{ width: 260, borderRadius: 22, backgroundColor: '#0B0F0B', borderWidth: 1, borderColor: 'rgba(183,255,0,0.35)', padding: 20, gap: 6, marginTop: 8 }}>
              <Text style={[s.rowFine, { color: LIME, fontWeight: '800' }]}>GYMFORGE · FLEX YOUR PROGRESS</Text>
              <Text style={[s.cardTitle, { fontSize: 24 }]}>{finishSummary.title}</Text>
              <Text style={s.body}>{finishSummary.volume.toLocaleString()} kg volume · {finishSummary.mins} min</Text>
              <Text style={s.body}>{finishSummary.newStreak}-day streak · +{finishSummary.pts} Forge Points</Text>
              <Text style={s.fine}>Every rep moves you forward.</Text>
            </View>
            <View style={{ width: 260, gap: 10 }}>
              <Pressable style={{ backgroundColor: LIME, borderRadius: 14, paddingVertical: 14, alignItems: 'center' }}
                onPress={async () => { try {
                  const r = await shareFlexCard({ name: name || 'Friend', title: finishSummary.title, mins: finishSummary.mins, sets: finishSummary.sets, volume: finishSummary.volume, pts: finishSummary.pts, streak: finishSummary.newStreak, dateLabel: `${DAYS[TODAY.getDay()]} ${TODAY.getDate()} ${MONTHS[TODAY.getMonth()]}` });
                  showToast(r === 'shared' ? 'FLEX CARD SHARED' : 'FLEX CARD DOWNLOADED · POST IT TO YOUR STORY');
                } catch { showToast('SHARE CANCELLED'); } }}>
                <Text style={{ color: '#101800', fontFamily: BODY, fontWeight: '800', fontSize: 15 }}>Flex on Instagram Story</Text>
              </Pressable>
              <Pressable style={{ borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', borderRadius: 14, paddingVertical: 13, alignItems: 'center' }}
                onPress={async () => { try {
                  await downloadFlexCard({ name: name || 'Friend', title: finishSummary.title, mins: finishSummary.mins, sets: finishSummary.sets, volume: finishSummary.volume, pts: finishSummary.pts, streak: finishSummary.newStreak, dateLabel: `${DAYS[TODAY.getDay()]} ${TODAY.getDate()} ${MONTHS[TODAY.getMonth()]}` });
                  showToast('FLEX CARD DOWNLOADED · 1080×1920 STORY SIZE');
                } catch { showToast('DOWNLOAD FAILED'); } }}>
                <Text style={{ color: C.text, fontFamily: BODY, fontWeight: '700', fontSize: 15 }}>Download share card</Text>
              </Pressable>
              <Pressable onPress={() => setFinishSummary(null)} style={{ alignItems: 'center', paddingVertical: 6 }}>
                <Text style={s.fine}>Done</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>) : null}
      {toast ? <View style={s.toast}><Text style={s.toastText}>{toast}</Text></View> : null}
      {coachOpen ? (
        <View style={s.coachPanel}>
          <View style={s.headRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={s.coachMark}><Text style={s.coachMarkText}>GF</Text></View>
              <View><Text style={s.headTitle}>Forge Coach</Text>
                <Text style={s.rowFine}>YOUR FORM + FOOD COACH</Text></View>
            </View>
            <Pressable onPress={() => setCoachOpen(false)} style={s.headBtn}><X size={18} color={C.text} /></Pressable>
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingVertical: 16 }}
            showsVerticalScrollIndicator={false}>
            {coachMsgs.map((m, i) => (
              <View key={i} style={[s.bubble, m.from === 'you' && s.bubbleMine,
                m.from === 'you' ? { alignSelf: 'flex-end' } : { alignSelf: 'flex-start' }]}>
                <Text style={[s.msgText, m.from === 'you' && { color: '#000' }]}>{m.text}</Text>
              </View>
            ))}
            {coachTyping ? <Text style={s.fine}>Coach is typing…</Text> : null}
          </ScrollView>
          <View style={s.chipRow}>
            {QUICK_PROMPTS.map((q) => (
              <Pressable key={q} style={s.chip} onPress={() => ask(q)}>
                <Text style={s.chipText}>{q}</Text></Pressable>
            ))}
          </View>
          <View style={s.inputRow}>
            <TextInput value={coachInput} onChangeText={setCoachInput} placeholder="Ask about form or food…"
              placeholderTextColor={C.faint} style={s.pillInput} onSubmitEditing={() => ask(coachInput)} />
            <Pressable onPress={() => ask(coachInput)} style={s.roundBtn}><Send size={17} color="#000" /></Pressable>
          </View>
          <Text style={[s.fine, { marginTop: 10 }]}>Demo coach — general guidance, not medical advice.</Text>
        </View>
      ) : (<>
        <Pressable onPress={() => setShowTeam(true)} style={[s.coachFab, { right: undefined, left: 18 }]}>
          <Users size={22} color="#FFFFFF"/>
          <Text style={s.coachFabSub}>TEAM</Text>
        </Pressable>
        <Pressable onPress={() => setCoachOpen(true)} style={s.coachFab}>
          <Dumbbell size={22} color="#FFFFFF"/>
          <Text style={s.coachFabSub}>COACH</Text>
        </Pressable>
      </>)}
      {streakIntro !== null ? (
        <Pressable onPress={() => setStreakIntro(null)} style={s.introOverlay}>
          <Animated.View style={{ alignItems: 'center', gap: 14,
            opacity: introAnim,
            transform: [{ scale: introAnim.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) }] }}>
            <View style={s.introRing}>
              <Flame size={44} color={LIME} strokeWidth={1.6} />
            </View>
            <Text style={s.introNum}>{introCount}</Text>
            <Text style={s.introLabel}>{streakIntro === 0 ? 'DAY ONE STARTS NOW' : 'DAY STREAK'}</Text>
            <Text style={s.body}>{fmtDay(TODAY)} · {todayPlan[1]}</Text>
            <View style={s.introBarTrack}>
              <Animated.View style={[s.introBarFill, { width: introAnim.interpolate(
                { inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
            </View>
            <Text style={s.fine}>Tap to continue</Text>
          </Animated.View>
        </Pressable>
      ) : null}
      <View style={s.bottomBar}>
        {([['workouts', LayoutGrid], ['history', CalendarDays], ['progress', BarChart3], ['circle', MessageCircle]] as const)
          .map(([key, Icon]) => (
            <Pressable key={key} onPress={() => setTab(key)} style={s.tabBtn}>
              <Icon size={24} color={tab === key ? '#FFFFFF' : C.faint} strokeWidth={tab === key ? 2.2 : 1.7} />
            </Pressable>
          ))}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
  phone: { flex: 1, width: '100%', maxWidth: 400, backgroundColor: C.bg, overflow: 'hidden' },
  notch: { position: 'absolute', top: 8, alignSelf: 'center', width: 104, height: 26, borderRadius: 13, backgroundColor: '#000000', zIndex: 9 },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 42, zIndex: 8,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 26 },
  statusTime: { color: C.text, fontFamily: BODY, fontSize: 13, fontWeight: '800' },
  battery: { width: 24, height: 12, borderRadius: 4, borderColor: 'rgba(255,255,255,0.5)', borderWidth: 1, padding: 2, marginLeft: 4 },
  batteryFill: { flex: 1, borderRadius: 2, backgroundColor: '#FFFFFF' },
  scroll: { paddingHorizontal: 18, paddingTop: 56, paddingBottom: 40, gap: 14 },
  landingScroll: { paddingHorizontal: 26, paddingTop: 56, paddingBottom: 36 },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headTitle: { color: C.text, fontFamily: DISPLAY, fontSize: 38, fontWeight: '800', letterSpacing: 0.3, textTransform: 'uppercase' },
  headBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' },
  brand: { color: C.text, fontFamily: BODY, fontSize: 12, fontWeight: '800', letterSpacing: 2.5 },
  logo: { width: 30, height: 30, borderRadius: 7 },
  eyebrow: { color: C.sub, fontFamily: BODY, fontSize: 11, fontWeight: '800', letterSpacing: 2.4 },
  grind: { color: C.text, fontFamily: DISPLAY, fontSize: 64, fontWeight: '800', lineHeight: 66, letterSpacing: 0.5, marginTop: 16, textTransform: 'uppercase' },
  landingRule: { width: 44, height: 3, backgroundColor: '#FFFFFF', marginTop: 30 },
  landingKicker: { color: C.sub, fontFamily: BODY, fontSize: 11, fontWeight: '800', letterSpacing: 3, marginTop: 16 },
  welcome: { color: C.sub, fontFamily: BODY, fontSize: 14, marginTop: 18 },
  tagPill: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start',
    borderColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, marginTop: 22 },
  tagDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.accent },
  tagText: { color: C.text, fontFamily: BODY, fontSize: 10, fontWeight: '800', letterSpacing: 1.8 },
  landingSub: { color: C.text, fontFamily: DISPLAY, fontSize: 30, fontWeight: '800', lineHeight: 36, letterSpacing: 0.3, marginTop: 28, textTransform: 'uppercase' },
  landingBody: { color: C.sub, fontFamily: BODY, fontSize: 14, lineHeight: 21, marginTop: 14, maxWidth: 300 },
  darkBtn: { backgroundColor: C.card2, borderRadius: 16, paddingVertical: 18, alignItems: 'center' },
  darkBtnText: { color: C.text, fontFamily: BODY, fontSize: 15, fontWeight: '700' },
  signIn: { color: C.sub, fontFamily: BODY, fontSize: 13 },
  // Lyfta cards
  card: { backgroundColor: C.card, borderRadius: 24, padding: 20, gap: 10 },
  grid2: { flexDirection: 'row', gap: 14 },
  cardTitle: { color: C.text, fontFamily: BODY, fontSize: 18, fontWeight: '800', letterSpacing: -0.2 },
  hugeNum: { color: C.text, fontFamily: BODY, fontSize: 44, fontWeight: '800', letterSpacing: -1, lineHeight: 48 },
  hugeUnit: { color: C.sub, fontSize: 18, fontWeight: '700' },
  bigNum: { color: C.text, fontFamily: BODY, fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  ringLabel: { color: C.text, fontFamily: BODY, fontSize: 22, fontWeight: '800' },
  label: { color: C.sub, fontFamily: BODY, fontSize: 11, fontWeight: '800', letterSpacing: 1.8 },
  sectionLabel: { color: C.text, fontFamily: BODY, fontSize: 17, fontWeight: '800', marginTop: 14 },
  body: { color: C.sub, fontFamily: BODY, fontSize: 14, lineHeight: 21 },
  fine: { color: C.faint, fontFamily: BODY, fontSize: 12, lineHeight: 17 },
  rowName: { color: C.text, fontFamily: BODY, fontSize: 15, fontWeight: '700' },
  rowSub: { color: C.sub, fontFamily: BODY, fontSize: 13, lineHeight: 18 },
  rowFine: { color: C.faint, fontFamily: BODY, fontSize: 11, fontWeight: '600', marginTop: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14,
    borderBottomColor: C.line, borderBottomWidth: 1 },
  num: { color: C.faint, fontFamily: BODY, fontSize: 15, fontWeight: '700', width: 30 },
  divider: { height: 1, backgroundColor: C.line, marginVertical: 8 },
  barTrack: { height: 5, borderRadius: 3, backgroundColor: '#2C2C32', marginVertical: 8, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  mainBtn: { backgroundColor: '#B7FF00', borderRadius: 16, paddingVertical: 17, alignItems: 'center' },
  mainBtnText: { color: '#000000', fontFamily: BODY, fontSize: 15, fontWeight: '800' },
  ghostBtn: { backgroundColor: C.card2, borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  ghostBtnText: { color: C.text, fontFamily: BODY, fontSize: 14, fontWeight: '700' },
  field: { color: C.text, fontFamily: BODY, fontSize: 16, fontWeight: '600', paddingVertical: 13 },
  authError: { color: '#FF6B5E', fontFamily: BODY, fontSize: 13, fontWeight: '700' },
  avatar: { backgroundColor: C.card3, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: C.text, fontFamily: BODY, fontSize: 12, fontWeight: '800' },
  doneDot: { position: 'absolute', bottom: -1, right: -1, width: 10, height: 10, borderRadius: 5,
    backgroundColor: C.accent, borderColor: '#000', borderWidth: 2 },
  avatarRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  pill: { backgroundColor: C.card3, borderRadius: 999, paddingHorizontal: 15, paddingVertical: 9 },
  pillOn: { backgroundColor: '#FFFFFF' },
  pillText: { color: C.text, fontFamily: BODY, fontSize: 12, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  chip: { backgroundColor: C.card2, borderRadius: 999, paddingHorizontal: 15, paddingVertical: 9 },
  chipOn: { backgroundColor: '#FFFFFF' },
  chipText: { color: C.sub, fontFamily: BODY, fontSize: 13, fontWeight: '700' },
  linkText: { color: C.sub, fontFamily: BODY, fontSize: 13, fontWeight: '700' },
  calWeekHead: { flexDirection: 'row', marginTop: 6 },
  calWeekDay: { flex: 1, textAlign: 'center', color: C.faint, fontFamily: BODY, fontSize: 11, fontWeight: '800' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: '14.28%', alignItems: 'center', paddingVertical: 3 },
  calDay: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  calDayDone: { backgroundColor: '#FFFFFF' },
  calDayToday: { borderColor: '#22C55E', borderWidth: 2 },
  greenTick: { position: 'absolute', top: -5, right: -5, width: 17, height: 17, borderRadius: 9,
    backgroundColor: '#22C55E', alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#000000' },
  greenTickInline: { width: 17, height: 17, borderRadius: 9, backgroundColor: '#22C55E',
    alignItems: 'center', justifyContent: 'center' },
  liveDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#22C55E' },
  celebrate: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40,
    backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center',
    gap: 14, paddingHorizontal: 36 },
  celebrateTitle: { color: C.text, fontFamily: DISPLAY, fontSize: 30, letterSpacing: 2 },
  celebrateText: { color: C.sub, fontFamily: BODY, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  calDayText: { color: C.text, fontFamily: BODY, fontSize: 13, fontWeight: '700' },
  weekRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8,
    paddingHorizontal: 10, borderRadius: 12 },
  weekRowToday: { backgroundColor: '#26262C' },
  weekDate: { color: C.sub, fontFamily: BODY, fontSize: 12, fontWeight: '800', width: 72 },
  actTrack: { height: 4, borderRadius: 2, backgroundColor: '#2C2C32', overflow: 'hidden' },
  actFill: { height: '100%', borderRadius: 2, backgroundColor: '#FFFFFF' },
  introOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 20,
    backgroundColor: 'rgba(0,0,0,0.94)', alignItems: 'center', justifyContent: 'center', padding: 32 },
  introRing: { width: 104, height: 104, borderRadius: 52, borderColor: 'rgba(255,255,255,0.35)',
    borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', backgroundColor: '#17171A' },
  introNum: { color: C.text, fontFamily: BODY, fontSize: 88, fontWeight: '800', letterSpacing: -2, lineHeight: 92 },
  introLabel: { color: C.sub, fontFamily: BODY, fontSize: 12, fontWeight: '800', letterSpacing: 3 },
  introBarTrack: { width: 180, height: 4, borderRadius: 2, backgroundColor: '#2C2C32', overflow: 'hidden' },
  introBarFill: { height: '100%', backgroundColor: '#B7FF00', borderRadius: 2 },
  startCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  playBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  thumb: { width: 56, height: 56, borderRadius: 16, backgroundColor: C.card3, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: 16, paddingHorizontal: 16 },
  searchInput: { flex: 1, color: C.text, fontFamily: BODY, fontSize: 15, paddingVertical: 15 },
  detailTitle: { color: C.text, fontFamily: DISPLAY, fontSize: 36, fontWeight: '800', letterSpacing: 0.3, textTransform: 'uppercase' },
  exTitle: { color: C.text, fontFamily: BODY, fontSize: 19, fontWeight: '800', marginTop: 10 },
  timer: { color: C.text, fontFamily: BODY, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] },
  setHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 8 },
  setHeadText: { color: C.faint, fontFamily: BODY, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7, borderRadius: 12 },
  setRowDone: { backgroundColor: 'rgba(255,255,255,0.06)' },
  setNum: { color: C.text, fontFamily: BODY, fontSize: 15, fontWeight: '800', textAlign: 'center' },
  prevText: { color: C.faint, fontFamily: BODY, fontSize: 12, fontWeight: '600' },
  setInput: { minWidth: 0, backgroundColor: C.card3, borderRadius: 10, color: C.text, fontFamily: BODY,
    fontSize: 15, fontWeight: '700', textAlign: 'center', paddingVertical: 10 },
  doneBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: C.card3, alignItems: 'center', justifyContent: 'center' },
  doneBtnOn: { backgroundColor: C.accent },
  addSet: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 12 },
  addSetText: { color: C.sub, fontFamily: BODY, fontSize: 13, fontWeight: '700' },
  msgRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-end', marginVertical: 5 },
  bubble: { maxWidth: '80%', backgroundColor: C.card2, borderRadius: 20, borderBottomLeftRadius: 6, paddingHorizontal: 15, paddingVertical: 11, gap: 3 },
  bubbleMine: { backgroundColor: '#FFFFFF', borderBottomLeftRadius: 20, borderBottomRightRadius: 6 },
  msgFrom: { color: C.faint, fontFamily: BODY, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  msgText: { color: C.text, fontFamily: BODY, fontSize: 14, lineHeight: 20 },
  inputRow: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 14 },
  pillInput: { flex: 1, backgroundColor: C.card2, borderRadius: 999, color: C.text, fontFamily: BODY, fontSize: 14, paddingHorizontal: 17, paddingVertical: 14 },
  roundBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  photoPreview: { width: '100%', height: 220, borderRadius: 24, marginTop: 4 },
  checkBox: { width: 23, height: 23, borderRadius: 7, backgroundColor: C.card3, alignItems: 'center', justifyContent: 'center' },
  checkBoxOn: { backgroundColor: C.accent },
  compareWrap: { height: 340, borderRadius: 24, overflow: 'hidden', backgroundColor: C.card },
  compareImg: { position: 'absolute', top: 0, left: 0, width: '100%', height: 340 },
  compareClip: { position: 'absolute', top: 0, left: 0, height: 340, overflow: 'hidden' },
  compareLine: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: '#FFFFFF' },
  compareTag: { position: 'absolute', bottom: 12, color: '#FFFFFF', fontFamily: BODY, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  photoEmpty: { height: 170, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  timelineRow: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  timelineImg: { width: 64, height: 80, borderRadius: 14 },
  chartRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, height: 140, marginTop: 12 },
  chartCol: { flex: 1, alignItems: 'center', gap: 6, justifyContent: 'flex-end' },
  chartBar: { width: 24, borderRadius: 7, backgroundColor: '#3A3A41' },
  measureInput: { color: C.text, fontFamily: BODY, fontSize: 22, fontWeight: '800', paddingVertical: 6 },
  toast: { position: 'absolute', bottom: 104, alignSelf: 'center', backgroundColor: '#FFFFFF',
    borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, maxWidth: '92%', zIndex: 6 },
  toastText: { color: '#000000', fontFamily: BODY, fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  coachFab: { position: 'absolute', right: 18, bottom: 104, width: 64, height: 64, alignItems: 'center', justifyContent: 'center', gap: 2,
    backgroundColor: '#17171A', borderRadius: 32, borderColor: 'rgba(255,255,255,0.28)', borderWidth: 1, zIndex: 7,
    shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  coachMark: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#000000',
    alignItems: 'center', justifyContent: 'center', borderColor: 'rgba(255,255,255,0.35)', borderWidth: 1 },
  coachMarkText: { color: '#FFFFFF', fontFamily: DISPLAY, fontSize: 15, fontWeight: '700', letterSpacing: 0.5 },
  coachFabTitle: { color: '#000000', fontFamily: BODY, fontSize: 13, fontWeight: '800', lineHeight: 16 },
  coachFabSub: { color: '#FFFFFF', fontFamily: BODY, fontSize: 8, fontWeight: '800', letterSpacing: 1.6 },
  inviteCode: { color: C.text, fontFamily: DISPLAY, fontSize: 34, fontWeight: '700', letterSpacing: 2 },
  landingStats: { flexDirection: 'row', gap: 14, marginTop: 30, borderTopColor: C.line, borderTopWidth: 1, paddingTop: 18 },
  landingStatNum: { color: C.text, fontFamily: DISPLAY, fontSize: 34, fontWeight: '700' },
  heroPhoto: { width: '100%', height: 190, borderRadius: 24, backgroundColor: C.card2 },
  heroCaption: { position: 'absolute', left: 18, bottom: 16, color: '#FFFFFF', fontFamily: DISPLAY,
    fontSize: 24, fontWeight: '600', letterSpacing: 0.4, textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 8 },
  exPhoto: { width: 56, height: 56, borderRadius: 16, backgroundColor: C.card3 },
  muscleFilter: { alignItems: 'center', gap: 3, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 18,
    backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  muscleFilterOn: { borderColor: '#FF3B1F', backgroundColor: C.card3 },
  muscleFilterText: { color: C.sub, fontSize: 11.5, fontWeight: '700' },
  gameStrip: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  coachPanel: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.bg,
    zIndex: 8, paddingHorizontal: 18, paddingTop: 56, paddingBottom: 28 },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row',
    backgroundColor: '#000000', borderTopColor: C.line, borderTopWidth: 1, paddingTop: 14, paddingBottom: 28 },
  tabBtn: { flex: 1, alignItems: 'center' },
  slideNotif: { position: 'absolute', top: 52, left: 14, right: 14, zIndex: 30, flexDirection: 'row',
    alignItems: 'center', gap: 10, backgroundColor: '#1E1E22', borderRadius: 18, paddingHorizontal: 16,
    paddingVertical: 14, borderColor: 'rgba(183,255,0,0.45)', borderWidth: 1,
    shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  qtyBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.card3, alignItems: 'center', justifyContent: 'center' },
  qrBox: { width: 78, height: 78, backgroundColor: '#fff', borderRadius: 10, padding: 6,
    flexDirection: 'row', flexWrap: 'wrap', gap: 1 },
});
