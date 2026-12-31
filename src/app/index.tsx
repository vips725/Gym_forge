// GymForge — SKG Round 2. One idea: friends keep each other consistent.
// Design: Vipul's own landing aesthetic — pure black, huge condensed type,
// small-caps labels, thin borders, empty space. Lime is a small accent only.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';

const C = { bg: '#050706', panel: '#0A0D0B', lime: '#B7FF00', limeText: '#101800',
  text: '#F4F7F2', sub: '#9AA39B', faint: '#5C665E', border: 'rgba(255,255,255,0.10)' };
const DISPLAY = Platform.OS === 'web' ? 'Oswald, "Arial Narrow", sans-serif' : undefined;
const BODY = Platform.OS === 'web' ? 'Manrope, system-ui, sans-serif' : undefined;

import { BADGES, DAILY_KCAL_GOAL, GOALS, QUICK_MEALS, SEED_FRIENDS, SEED_MEALS, TEAM_CHALLENGE, WORKOUT as EXERCISES, type Friend } from '../data/seed';
import { XP_CHEER, XP_MEAL, XP_ONBOARDING, badgeEarned, leaderboard as buildLeaderboard, levelOf, levelProgress, teamProgress, totalCalories, xpToNextLevel } from '../services/game';
import { loadState, saveState } from '../services/storage';
import { EXERCISE_DETAILS, type Pose } from '../data/exercises';
import { FOOD_DB, PORTIONS, estimateMealFromPhoto, mealTotals, type FoodItem } from '../services/mealVision';
import { Home, Users, MessageCircle, Utensils, BookOpen, Settings, Plus, Send, Camera, Check, ChevronRight, Play, Flame, Trophy, Dumbbell, ArrowLeft, Timer, Wind, TriangleAlert } from 'lucide-react';
import { Figure3D, AnimatedForm, PoseFigure } from '../components/figures';
import { estimateMuscleChange } from '../services/muscleEstimate';
import { QUICK_PROMPTS, askCoach } from '../services/coach';
import { Sparkles } from 'lucide-react';

type ChatMsg = { id: number; from: string; text: string; kind?: 'cheer' | 'nudge' | 'invite' };
const SEED_CHAT: ChatMsg[] = [
  { id: 1, from: 'Sana', text: 'Day 9 done. Rest day today, cheering for everyone.' },
  { id: 2, from: 'Aarav', text: 'Push day finished in 18 min. Who is in for tomorrow 7 AM?', kind: 'invite' },
  { id: 3, from: 'Meera', text: 'I am in. Morning walk + core again.' },
  { id: 4, from: 'Kabir', text: 'Mine is planned for 7 PM. Nudge me if I go quiet.' },
];
const WEEK_PLAN = [
  ['MON', 'Beginner Full Body', '15 min'], ['TUE', 'Walk + Core', '12 min'],
  ['WED', 'Beginner Full Body', '15 min'], ['THU', 'Rest / Stretch', '5 min'],
  ['FRI', 'Circle Challenge Day', '20 min'], ['SAT', 'Walk With a Friend', '20 min'],
  ['SUN', 'Rest. Plan the week.', '—'],
];

const initials = (n: string) => n.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const pad = (n: number) => String(n).padStart(2, '0');

function Label({ children, lime }: any) {
  return <Text style={[s.label, lime && { color: C.lime }]}>{children}</Text>;
}
function Line({ value }: { value: number }) {
  return <View style={s.lineTrack}><View style={[s.lineFill, { width: `${Math.min(100, Math.max(0, value * 100))}%` }]} /></View>;
}
function MainButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [s.mainBtn, pressed && { opacity: 0.85 }]}>
    <Text style={s.mainBtnText}>{label}</Text></Pressable>;
}
function DarkButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [s.darkBtn, pressed && { opacity: 0.7 }]}>
    <Text style={s.darkBtnText}>{label}</Text></Pressable>;
}
function Avatar({ name, done, size = 44 }: { name: string; done?: boolean; size?: number }) {
  return <View style={[s.avatar, { width: size, height: size, borderRadius: size / 2 }, done && s.avatarDone]}>
    <Text style={s.avatarText}>{initials(name)}</Text>
    {done ? <View style={s.doneDot} /> : null}
  </View>;
}

export default function App() {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 560;
  const [stage, setStage] = useState<'landing' | 'onboarding' | 'app'>('landing');
  const [tab, setTab] = useState<'home' | 'friends' | 'chat' | 'meals' | 'playbook'>('home');
  const [onboarded, setOnboarded] = useState(false);
  const [name, setName] = useState(''); const [goal, setGoal] = useState(GOALS[0]);
  const [xp, setXp] = useState(0); const [streak, setStreak] = useState(0);
  const [checkins, setCheckins] = useState(0); const [cheers, setCheers] = useState(0);
  const [friends] = useState(SEED_FRIENDS);
  const [cheered, setCheered] = useState<string[]>([]); const [nudged, setNudged] = useState<string[]>([]);
  const [meals, setMeals] = useState<{ name: string; kcal: number }[]>([]);
  const [customMeal, setCustomMeal] = useState(''); const [customKcal, setCustomKcal] = useState('');
  const [workoutStep, setWorkoutStep] = useState<number | null>(null);
  const [doneToday, setDoneToday] = useState(false); const [toast, setToast] = useState('');
  const [detailIdx, setDetailIdx] = useState<number | null>(null);
  const [restLeft, setRestLeft] = useState(0);
  const [chat, setChat] = useState<ChatMsg[]>(SEED_CHAT);
  const [chatInput, setChatInput] = useState('');
  const [photoUri, setPhotoUri] = useState(''); const [scanning, setScanning] = useState(false);
  const [suggested, setSuggested] = useState<FoodItem[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [portion, setPortion] = useState<typeof PORTIONS[number]>(PORTIONS[1]);
  const [bodyPhotos, setBodyPhotos] = useState<{ uri: string; date: string }[]>([]);
  const [compare, setCompare] = useState(50);
  const [weights, setWeights] = useState<{ date: string; kg: number }[]>([
    { date: 'W1', kg: 68 }, { date: 'W2', kg: 67.4 }, { date: 'W3', kg: 66.8 }, { date: 'W4', kg: 66.1 }]);
  const [weightInput, setWeightInput] = useState('');
  const [waist, setWaist] = useState(''); const [chest, setChest] = useState(''); const [arm, setArm] = useState('');
  const [bigText, setBigText] = useState(false);
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'create' | 'login'>('create');
  const [authError, setAuthError] = useState('');
  const [coachOpen, setCoachOpen] = useState(false);
  const [coachMsgs, setCoachMsgs] = useState<{ from: 'you' | 'coach'; text: string }[]>([
    { from: 'coach', text: 'I am your GymForge coach. Ask me about form, food, or comeback days.' }]);
  const [coachInput, setCoachInput] = useState(''); const [coachTyping, setCoachTyping] = useState(false);
  const pop = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const l = document.createElement('link'); l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Manrope:wght@500;600;700;800&display=swap';
      document.head.appendChild(l); document.body.style.background = '#000000';
    }
    const saved = loadState();
    if (saved) { setName(saved.name); setGoal(saved.goal); setXp(saved.xp); setStreak(saved.streak);
      setCheckins(saved.checkins); setCheers(saved.cheers); setCheered(saved.cheered);
      setNudged(saved.nudged); setDoneToday(saved.doneToday); setMeals(saved.meals); setOnboarded(true); }
  }, []);

  useEffect(() => { if (!onboarded) return;
    saveState({ name, goal, xp, streak, checkins, cheers, cheered, nudged, doneToday, meals });
    try { const em = localStorage.getItem('gymforge-session');
      if (em) { const all = accounts(); if (all[em]) {
        all[em].state = { name, goal, xp, streak, checkins, cheers, cheered, nudged, doneToday, meals };
        localStorage.setItem('gymforge-accounts', JSON.stringify(all)); } } } catch {}
  }, [onboarded, name, goal, xp, streak, checkins, cheers, cheered, nudged, doneToday, meals]);

  const showToast = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); };
  const gainXp = (n: number) => { setXp((x) => x + n);
    Animated.sequence([Animated.timing(pop, { toValue: 1.18, duration: 150, useNativeDriver: true }),
      Animated.timing(pop, { toValue: 1, duration: 220, useNativeDriver: true })]).start(); };
  const hashPw = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return String(h); };
  const accounts = (): Record<string, any> => { try { return JSON.parse(localStorage.getItem('gymforge-accounts') || '{}'); } catch { return {}; } };
  const submitAuth = () => {
    const em = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { setAuthError('Enter a valid email address.'); return; }
    if (password.length < 6) { setAuthError('Password needs at least 6 characters.'); return; }
    if (authMode === 'create' && !name.trim()) { setAuthError('Tell us your name first.'); return; }
    const all = accounts();
    if (authMode === 'create') {
      if (all[em]) { setAuthError('Account already exists. Switch to Log in.'); return; }
      all[em] = { name: name.trim(), goal, pw: hashPw(password),
        state: { name: name.trim(), goal, xp: 0, streak: 0, checkins: 0, cheers: 0, cheered: [], nudged: [], doneToday: false, meals: [] } };
      localStorage.setItem('gymforge-accounts', JSON.stringify(all));
      localStorage.setItem('gymforge-session', em);
      setXp(0); setStreak(0); setCheckins(0); setCheers(0); setCheered([]); setNudged([]);
      setDoneToday(false); setMeals([]); setOnboarded(true); setStage('app');
      showToast('ACCOUNT CREATED · DAY 01 STARTS NOW');
    } else {
      const acc = all[em];
      if (!acc || acc.pw !== hashPw(password)) { setAuthError('Email or password does not match.'); return; }
      localStorage.setItem('gymforge-session', em);
      const st = acc.state;
      setName(st.name); setGoal(st.goal); setXp(st.xp); setStreak(st.streak); setCheckins(st.checkins);
      setCheers(st.cheers); setCheered(st.cheered); setNudged(st.nudged); setDoneToday(st.doneToday); setMeals(st.meals);
      setOnboarded(true); setStage('app'); showToast(`WELCOME BACK, ${st.name.toUpperCase()}`);
    }
    setAuthError('');
  };
  const logout = () => { try { localStorage.removeItem('gymforge-session'); } catch {}
    setOnboarded(false); setStage('landing'); setTab('home'); setPassword(''); };
  const finishOnboarding = (skip: boolean) => {
    setName(skip || !name.trim() ? 'Friend' : name.trim());
    setOnboarded(true); setStage('app'); gainXp(XP_ONBOARDING); showToast('WELCOME TO THE CIRCLE · +20 XP'); };
  const completeExercise = () => {
    if (workoutStep === null) return; gainXp(EXERCISES[workoutStep].xp);
    if (workoutStep < EXERCISES.length - 1) setWorkoutStep(workoutStep + 1);
    else { setWorkoutStep(null); setDoneToday(true); setCheckins((c) => c + 1); setStreak((v) => v + 1);
      showToast('WORKOUT COMPLETE · YOUR CIRCLE CAN SEE IT'); } };
  const cheer = (f: Friend) => { if (cheered.includes(f.id)) return;
    setCheered([...cheered, f.id]); setCheers((c) => c + 1); gainXp(XP_CHEER); showToast(`YOU CHEERED ${f.name.toUpperCase()} · +5 XP`); };
  const nudge = (f: Friend) => { if (nudged.includes(f.id)) return;
    setNudged([...nudged, f.id]); showToast(`GENTLE NUDGE SENT TO ${f.name.toUpperCase()}`); };
  const addMeal = (n: string, k: number) => { if (!n || !k || k <= 0) return;
    setMeals([{ name: n, kcal: k }, ...meals]); gainXp(XP_MEAL); showToast('MEAL LOGGED · +10 XP'); };

  useEffect(() => { if (restLeft <= 0) return; const id = setTimeout(() => setRestLeft(restLeft - 1), 1000); return () => clearTimeout(id); }, [restLeft]);
  const sendChat = (text: string, kind?: ChatMsg['kind']) => { if (!text.trim()) return;
    setChat((c) => [...c, { id: Date.now(), from: name || 'You', text: text.trim(), kind }]); setChatInput('');
    if (kind) gainXp(XP_CHEER);
    setTimeout(() => setChat((c) => [...c, { id: Date.now() + 1, from: 'Meera',
      text: kind === 'invite' ? 'Count me in. See you there.' : 'Nice. Small steps, every day.' }]), 1200); };
  const pickPhoto = () => { if (Platform.OS !== 'web' || typeof document === 'undefined') { showToast('PHOTO UPLOAD WORKS IN THE BROWSER LINK'); return; }
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*';
    input.onchange = async () => { const file = input.files?.[0]; if (!file) return;
      const uri = URL.createObjectURL(file); setPhotoUri(uri); setScanning(true); setSuggested([]); setPicked([]);
      const est = await estimateMealFromPhoto(uri);
      setSuggested(est.items); setPicked(est.items.slice(0, 3).map((f) => f.id)); setScanning(false); };
    input.click(); };
  useEffect(() => { try { const raw = localStorage.getItem('gymforge-body-photos');
    if (raw) setBodyPhotos(JSON.parse(raw)); } catch {} }, []);
  const addBodyPhoto = () => { if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*';
    input.onchange = () => { const file = input.files?.[0]; if (!file) return;
      if (file.size > 2_500_000) { showToast('PHOTO TOO LARGE — PICK UNDER 2.5 MB'); return; }
      const reader = new FileReader();
      reader.onload = () => { const uri = String(reader.result);
        const next = [...bodyPhotos, { uri, date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) }];
        setBodyPhotos(next);
        try { localStorage.setItem('gymforge-body-photos', JSON.stringify(next.slice(-6))); }
        catch { showToast('STORAGE FULL — PHOTO KEPT FOR THIS SESSION'); }
        showToast('PROGRESS PHOTO SAVED ON THIS DEVICE'); };
      reader.readAsDataURL(file); };
    input.click(); };
  const ask = async (q: string) => { if (!q.trim() || coachTyping) return;
    setCoachMsgs((m) => [...m, { from: 'you', text: q.trim() }]); setCoachInput(''); setCoachTyping(true);
    const answer = await askCoach(q, { name: name || 'Friend', streak, doneToday,
      kcalLeft: Math.max(0, DAILY_KCAL_GOAL - totalKcal), goal });
    setCoachMsgs((m) => [...m, { from: 'coach', text: answer }]); setCoachTyping(false); };
  const pickedFoods = suggested.filter((f) => picked.includes(f.id));
  const estimate = mealTotals(pickedFoods, portion.mult);
  const totalKcal = useMemo(() => totalCalories(meals), [meals]);
  const { done: teamDone, total: teamTotal, ratio: teamRatio } = teamProgress(friends, doneToday);
  const leaderboard = buildLeaderboard(friends, { id: 'you', name: name || 'You', emoji: '', streak, xp, done: doneToday, note: '' });
  const muscle = estimateMuscleChange({ weeks: Math.max(1, weights.length), workoutsPerWeek: 3,
    weightChangeKg: +(weights[weights.length - 1].kg - weights[0].kg).toFixed(1),
    armChangeCm: parseFloat(arm) ? 0.4 : 0, chestChangeCm: parseFloat(chest) ? 0.6 : 0,
    volumeReps: checkins * 420, proteinOk: totalKcal > 1200 });

  // Phone frame on desktop, full screen on a real phone.
  const frame = (children: React.ReactNode) => (
    <View style={s.page}>
      <View style={[s.phone, isDesktop && { height: Math.min(880, height - 36), borderRadius: 48,
        borderWidth: 10, borderColor: '#1A1D1B', shadowColor: '#000', shadowOpacity: 0.9,
        shadowRadius: 40, shadowOffset: { width: 0, height: 18 } }]}>
        {isDesktop ? <>
          <View style={s.notch} />
          <View style={s.statusBar}>
            <Text style={s.statusTime}>9:41</Text>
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
    <View key={f.id} style={s.row}>
      <Avatar name={f.name} done={f.done} />
      <View style={{ flex: 1 }}>
        <Text style={s.rowName}>{f.name}{f.done ? <Text style={{ color: C.lime }}>  DONE</Text> : null}</Text>
        <Text style={s.rowSub}>{f.note}</Text>
        <Text style={s.rowFine}>{pad(f.streak)} DAY STREAK · {f.xp} XP</Text>
      </View>
      <Pressable onPress={() => (f.done ? cheer(f) : nudge(f))}
        style={[s.pill, (f.done ? cheered.includes(f.id) : nudged.includes(f.id)) && s.pillOn]}>
        <Text style={[s.pillText, (f.done ? cheered.includes(f.id) : nudged.includes(f.id)) && { color: C.lime }]}>
          {f.done ? (cheered.includes(f.id) ? 'CHEERED' : 'CHEER') : (nudged.includes(f.id) ? 'NUDGED' : 'NUDGE')}
        </Text>
      </Pressable>
    </View>
  );

  // ── Landing: Vipul's original screen, kept as the first screen ──
  if (stage === 'landing') return frame(
    <ScrollView contentContainerStyle={s.landingScroll} showsVerticalScrollIndicator={false}>
      <View style={s.topRow}>
        <View style={s.brandRow}>
          <Image source={require('../../assets/images/gym_app_logo.png')} style={s.logo} resizeMode="contain" />
          <Text style={s.brand}>GYMFORGE</Text>
        </View>
        <View style={s.gear}><Settings size={18} color={C.sub} /></View>
      </View>
      <View style={{ height: 64 }} />
      <Label>— EST. 2026</Label>
      <Text style={s.grind}>THE{'\n'}GRIND{'\n'}NEVER{'\n'}STOPS.</Text>
      <Text style={s.welcome}>Welcome to GymForge.</Text>
      <View style={s.tagPill}><View style={s.tagDot} /><Text style={s.tagText}>YOUR FITNESS COMPANION</Text></View>
      <Text style={s.landingSub}>Make your body <Text style={{ color: C.sub }}>healthier</Text>{'\n'}and stronger</Text>
      <Text style={s.landingBody}>Track workouts, log meals, build habits with your friends — and never train alone again.</Text>
      <View style={{ height: 44 }} />
      <DarkButton label="Get Started  →" onPress={() => setStage(onboarded ? 'app' : 'onboarding')} />
      <Pressable onPress={() => setStage(onboarded ? 'app' : 'onboarding')} style={{ alignItems: 'center', paddingVertical: 16 }}>
        <Text style={s.signIn}>Already have an account? <Text style={{ color: C.text, fontWeight: '800' }}>Sign In</Text></Text>
      </Pressable>
    </ScrollView>
  );

  // ── Onboarding: name + goal, no password ──
  if (stage === 'onboarding') return frame(
    <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
      <Label lime>{authMode === 'create' ? 'CREATE YOUR ACCOUNT' : 'WELCOME BACK'}</Label>
      <Text style={s.screenTitle}>{authMode === 'create' ? 'START\nDAY 01.' : 'LOG\nIN.'}</Text>
      <TextInput value={name} onChangeText={setName} placeholder="Your first name"
        placeholderTextColor={C.faint} style={s.input} />
      <TextInput value={email} onChangeText={setEmail} placeholder="Email address"
        placeholderTextColor={C.faint} keyboardType="email-address" autoCapitalize="none" style={s.input} />
      <TextInput value={password} onChangeText={setPassword} placeholder="Password (6+ characters)"
        placeholderTextColor={C.faint} secureTextEntry style={s.input} />
      {authError ? <Text style={s.authError}>{authError}</Text> : null}
      <View style={{ height: 28 }} />
      <Label lime>YOUR GOAL</Label>
      <View style={{ marginTop: 6 }}>
        {GOALS.map((g, i) => (
          <Pressable key={g} onPress={() => setGoal(g)} style={s.goalRow}>
            <Text style={s.goalNum}>{pad(i + 1)}</Text>
            <Text style={[s.goalText, goal === g && { color: C.text }]}>{g}</Text>
            {goal === g ? <View style={s.tagDot} /> : null}
          </Pressable>
        ))}
      </View>
      <View style={{ height: 32 }} />
      <MainButton label={authMode === 'create' ? 'CREATE ACCOUNT  →' : 'LOG IN  →'} onPress={submitAuth} />
      <Pressable onPress={() => { setAuthMode(authMode === 'create' ? 'login' : 'create'); setAuthError(''); }}
        style={{ alignItems: 'center', paddingVertical: 14 }}>
        <Text style={s.signIn}>{authMode === 'create' ? 'Already have an account? ' : 'New here? '}
          <Text style={{ color: C.text, fontWeight: '800' }}>{authMode === 'create' ? 'Log in' : 'Create account'}</Text></Text>
      </Pressable>
      <DarkButton label="DEMO ACCOUNT — INSTANT ENTRY" onPress={() => finishOnboarding(true)} />
      <Text style={s.fine}>Demo account needs no sign-up. Real accounts are stored only on this device for this demo build.</Text>
    </ScrollView>
  );


  // ── Exercise detail: 3D figure, animated form, steps, mistakes ──
  if (detailIdx !== null) { const ex = EXERCISE_DETAILS[detailIdx]; return frame(
    <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: 60 }]} showsVerticalScrollIndicator={false}>
      <View style={s.topRow}>
        <Pressable onPress={() => setDetailIdx(null)} style={s.backBtn}><ArrowLeft size={18} color={C.text} /></Pressable>
        <Label lime>EXERCISE {pad(detailIdx + 1)} / {pad(EXERCISE_DETAILS.length)}</Label>
        <Text style={s.stepNum}>{ex.sets}</Text>
      </View>
      <Text style={s.exerciseName}>{ex.name.toUpperCase()}</Text>
      <View style={s.chipRow2}>
        {ex.muscles.map((m) => <View key={m} style={s.muscleChip}><Text style={s.muscleText}>{m.toUpperCase()}</Text></View>)}
        <View style={s.muscleChip}><Text style={[s.muscleText, { color: C.lime }]}>+{ex.xp} XP</Text></View>
      </View>
      <Figure3D height={250} intensity={detailIdx === 3 ? 0.5 : 1} />
      <Label>3D FORM — DRAG-FREE ROTATION, WATCH THE DEPTH</Label>
      <View style={{ height: 18 }} />
      <AnimatedForm poses={ex.poses} />
      <View style={s.sectionHead}><Label lime>HOW TO DO IT</Label></View>
      {ex.form.map((step, i) => (
        <View key={i} style={s.exRow}><Text style={s.exNum}>{pad(i + 1)}</Text>
          <Text style={[s.exName, { fontWeight: '600' }]}>{step}</Text></View>
      ))}
      <View style={s.sectionHead}><Wind size={14} color={C.lime} /><Label lime>BREATHING</Label></View>
      <Text style={s.body}>{ex.breathing}</Text>
      <View style={s.sectionHead}><TriangleAlert size={14} color={C.lime} /><Label lime>COMMON MISTAKES</Label></View>
      {ex.mistakes.map((m) => (
        <View key={m} style={s.exRow}><Text style={[s.exNum, { color: C.lime }]}>×</Text>
          <Text style={[s.exName, { fontWeight: '600', color: C.sub }]}>{m}</Text></View>
      ))}
      <View style={s.sectionHead}><Timer size={14} color={C.lime} /><Label lime>REST BETWEEN SETS</Label>
        <Text style={s.questNum}>{restLeft > 0 ? `${restLeft}s` : `${ex.restSec}s`}</Text></View>
      <DarkButton label={restLeft > 0 ? `RESTING… ${restLeft}s` : `START ${ex.restSec}s REST TIMER`}
        onPress={() => setRestLeft(ex.restSec)} />
      <View style={{ height: 14 }} />
      <MainButton label={workoutStep === detailIdx ? 'BACK TO WORKOUT' : 'START THIS EXERCISE'}
        onPress={() => { setWorkoutStep(detailIdx); setDetailIdx(null); }} />
    </ScrollView>
  ); }

  // ── Workout player ──
  if (workoutStep !== null) { const ex = EXERCISES[workoutStep]; return frame(
    <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
      <View style={s.topRow}><Label lime>TODAY · BEGINNER FULL BODY</Label>
        <Text style={s.stepNum}>{pad(workoutStep + 1)} / {pad(EXERCISES.length)}</Text></View>
      <Line value={(workoutStep + 1) / EXERCISES.length} />
      <View style={{ height: 56 }} />
      <Label>EXERCISE {pad(workoutStep + 1)}</Label>
      <Text style={s.exerciseName}>{ex.name.toUpperCase()}</Text>
      <Text style={s.exerciseDetail}>{ex.detail}</Text>
      <View style={s.xpTag}><Text style={s.xpTagText}>+{ex.xp} XP</Text></View>
      <View style={{ height: 10 }} />
      <AnimatedForm poses={EXERCISE_DETAILS[workoutStep].poses} />
      <Pressable onPress={() => setDetailIdx(workoutStep)} style={s.formLink}>
        <Dumbbell size={15} color={C.lime} /><Text style={s.formLinkText}>SEE 3D FORM + STEPS</Text>
        <ChevronRight size={15} color={C.lime} /></Pressable>
      <View style={{ height: 48 }} />
      <Text style={s.body}>Go at your pace. Rest whenever you need — finishing small still counts.</Text>
      <View style={{ height: 24 }} />
      <MainButton label={workoutStep === EXERCISES.length - 1 ? 'FINISH WORKOUT' : 'DONE — NEXT'} onPress={completeExercise} />
      <Pressable onPress={() => setWorkoutStep(null)} style={{ alignItems: 'center', paddingVertical: 16 }}>
        <Text style={s.signIn}>Pause and come back later</Text>
      </Pressable>
    </ScrollView>
  ); }

  // ── App ──
  return frame(
    <>
      <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: 130 }]} showsVerticalScrollIndicator={false}>
        <View style={s.topRow}>
          <View style={s.brandRow}>
            <Image source={require('../../assets/images/gym_app_logo.png')} style={s.logoSmall} resizeMode="contain" />
            <Text style={s.brand}>GYMFORGE</Text>
          </View>
          <Animated.View style={{ transform: [{ scale: pop }] }}>
            <Text style={s.xpTop}>{xp} <Text style={{ color: C.lime }}>XP</Text></Text>
          </Animated.View>
        </View>

        {tab === 'home' && <>
          <View style={{ height: 30 }} />
          <Label lime>DAY {pad(streak)} — KEEP IT MOVING, {(name || 'FRIEND').toUpperCase()}</Label>
          <Text style={s.screenTitle}>EVERY REP{'\n'}MOVES YOU{'\n'}FORWARD.</Text>
          <Figure3D height={210} intensity={0.7} />
          <View style={s.statStrip}>
            <View style={s.statCell}><Text style={s.statNum}>{pad(streak)}</Text><Label>DAY STREAK</Label></View>
            <View style={s.statCell}><Text style={s.statNum}>{pad(levelOf(xp))}</Text><Label>LEVEL</Label></View>
            <View style={s.statCell}><Text style={s.statNum}>{pad(checkins)}</Text><Label>CHECK-INS</Label></View>
          </View>
          <Line value={levelProgress(xp)} />
          <Text style={s.fine}>{xpToNextLevel(xp)} XP to Level {levelOf(xp) + 1}. Missed a day? No guilt — a 5-minute comeback keeps it alive.</Text>

          <View style={s.sectionHead}><Label lime>DAILY QUEST</Label><Text style={s.questNum}>{teamDone}/{teamTotal}</Text></View>
          <Text style={s.sectionTitle}>Move together today</Text>
          <Text style={s.body}>{teamDone} of {teamTotal} in your circle checked in. One more makes it a team win.</Text>
          <Line value={teamRatio} />
          <View style={s.avatarRow}>
            {friends.map((f) => <Avatar key={f.id} name={f.name} done={f.done} size={40} />)}
            <Avatar name={name || 'You'} done={doneToday} size={40} />
          </View>

          <View style={s.sectionHead}><Label lime>TODAY · 15 MIN · NO EQUIPMENT</Label></View>
          <Text style={s.sectionTitle}>Beginner Full Body</Text>
          {EXERCISES.map((e, i) => (
            <Pressable key={e.name} onPress={() => setDetailIdx(i)} style={s.exRow}>
              <Text style={[s.exNum, doneToday && { color: C.lime }]}>{doneToday ? '✓' : pad(i + 1)}</Text>
              <Text style={s.exName}>{e.name}</Text>
              <Text style={s.rowSub}>{e.detail}</Text>
              <ChevronRight size={16} color={C.faint} />
            </Pressable>
          ))}
          <View style={{ height: 18 }} />
          {doneToday
            ? <Text style={s.doneText}>DONE FOR TODAY. SEE YOU TOMORROW, {(name || 'FRIEND').toUpperCase()}.</Text>
            : <MainButton label="START WORKOUT  →" onPress={() => setWorkoutStep(0)} />}

          <View style={s.sectionHead}><Label lime>FRIENDS TODAY</Label></View>
          {friends.slice(0, 3).map(friendRow)}
          <View style={s.sectionHead}><Label lime>RECOMMENDED FOR YOU</Label></View>
          {EXERCISE_DETAILS.map((e, i) => (
            <Pressable key={e.name} onPress={() => setDetailIdx(i)} style={s.recRow}>
              <View style={s.thumb}><PoseFigure pose={e.poses[1]} scale={0.34} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.rowName}>{e.name}</Text>
                <Text style={s.rowSub}>{e.muscles.join(' · ')}</Text>
                <Text style={s.rowFine}>{e.sets} · REST {e.restSec}S · +{e.xp} XP</Text>
              </View>
              <ChevronRight size={16} color={C.faint} />
            </Pressable>
          ))}
        </>}

        {tab === 'friends' && <>
          <View style={{ height: 30 }} />
          <Label lime>YOUR CIRCLE</Label>
          <Text style={s.screenTitle}>NOBODY{'\n'}TRAINS{'\n'}ALONE.</Text>
          <Text style={s.body}>Cheer wins, nudge gently, win together. That is what a circle is for.</Text>
          <View style={s.sectionHead}><Label lime>TEAM CHALLENGE</Label><Text style={s.questNum}>{TEAM_CHALLENGE.done}/{TEAM_CHALLENGE.total}</Text></View>
          <Text style={s.sectionTitle}>{TEAM_CHALLENGE.title}</Text>
          <Line value={TEAM_CHALLENGE.done / TEAM_CHALLENGE.total} />
          <Text style={s.fine}>Every friend's workout moves the whole team.</Text>
          <View style={{ height: 10 }} />
          {friends.map(friendRow)}
          <View style={s.sectionHead}><Label lime>LEADERBOARD</Label></View>
          {leaderboard.map((p, i) => (
            <View key={p.id} style={s.exRow}>
              <Text style={[s.exNum, p.id === 'you' && { color: C.lime }]}>{pad(i + 1)}</Text>
              <Text style={[s.exName, p.id === 'you' && { color: C.lime }]}>{p.name}{p.id === 'you' ? ' (you)' : ''}</Text>
              <Text style={s.rowSub}>{p.xp} XP</Text>
            </View>
          ))}
          <Text style={s.fine}>Friendly, not fierce — last place still earns team XP.</Text>
          <View style={{ height: 18 }} />
          <DarkButton label="Invite a friend to the circle" onPress={() => showToast('INVITE LINK COPIED — SHARE IT WITH A FRIEND')} />
        </>}


        {tab === 'chat' && <>
          <View style={{ height: 30 }} />
          <Label lime>CIRCLE CHAT</Label>
          <Text style={s.screenTitle}>TRAIN{'\n'}TOGETHER.</Text>
          <View style={s.avatarRow}>
            {friends.map((f) => <Avatar key={f.id} name={f.name} done={f.done} size={40} />)}
            <Avatar name={name || 'You'} done={doneToday} size={40} />
          </View>
          <Text style={s.fine}>{teamDone} of {teamTotal} checked in today · team challenge {TEAM_CHALLENGE.done}/{TEAM_CHALLENGE.total}</Text>
          <View style={{ height: 8 }} />
          {chat.map((m) => {
            const mine = m.from === (name || 'You');
            return (
              <View key={m.id} style={[s.msgRow, mine && { flexDirection: 'row-reverse' }]}>
                {!mine ? <Avatar name={m.from} size={34} /> : null}
                <View style={[s.bubble, mine && s.bubbleMine]}>
                  {!mine ? <Text style={s.msgFrom}>{m.from.toUpperCase()}{m.kind ? ` · ${m.kind.toUpperCase()}` : ''}</Text> : null}
                  <Text style={[s.msgText, mine && { color: C.limeText }]}>{m.text}</Text>
                </View>
              </View>
            );
          })}
          <View style={s.quickRow}>
            <Pressable style={s.pill} onPress={() => sendChat('Cheering for everyone who showed up today.', 'cheer')}>
              <Text style={s.pillText}>CHEER CIRCLE</Text></Pressable>
            <Pressable style={s.pill} onPress={() => sendChat('Gentle nudge — 5 minutes counts. Who is in?', 'nudge')}>
              <Text style={s.pillText}>NUDGE</Text></Pressable>
            <Pressable style={s.pill} onPress={() => sendChat('Together session tomorrow 7 AM — 15 min full body. Join?', 'invite')}>
              <Text style={s.pillText}>TOGETHER SESSION</Text></Pressable>
          </View>
          <View style={s.chatInputRow}>
            <TextInput value={chatInput} onChangeText={setChatInput} placeholder="Message your circle…"
              placeholderTextColor={C.faint} style={s.chatInput}
              onSubmitEditing={() => sendChat(chatInput)} />
            <Pressable onPress={() => sendChat(chatInput)} style={s.sendBtn}>
              <Send size={17} color={C.limeText} /></Pressable>
          </View>
        </>}

        {tab === 'meals' && <>
          <View style={{ height: 30 }} />
          <Label lime>MEALS & ENERGY</Label>
          <Text style={s.kcalNum}>{totalKcal}</Text>
          <Text style={s.kcalSub}>OF {DAILY_KCAL_GOAL} KCAL TODAY</Text>
          <Line value={totalKcal / DAILY_KCAL_GOAL} />
          <Text style={s.fine}>Home food counts. One tap to log — no weighing, no stress. A gentle guide, not a diet rule.</Text>
          <View style={s.sectionHead}><Label lime>PHOTO CALORIE SCAN</Label></View>
          {photoUri ? <Image source={{ uri: photoUri }} style={s.photoPreview} resizeMode="cover" /> : null}
          <DarkButton label={scanning ? 'SCANNING YOUR PLATE…' : photoUri ? 'SCAN ANOTHER PHOTO' : 'UPLOAD FOOD PHOTO'}
            onPress={pickPhoto} />
          {suggested.length > 0 && <>
            <Text style={s.fine}>Confirm what is actually on your plate — estimate, not medical advice.</Text>
            {suggested.map((f) => {
              const on = picked.includes(f.id);
              return (
                <Pressable key={f.id} onPress={() => setPicked(on ? picked.filter((x) => x !== f.id) : [...picked, f.id])}
                  style={s.exRow}>
                  <View style={[s.checkBox, on && s.checkBoxOn]}>{on ? <Check size={13} color={C.limeText} /> : null}</View>
                  <Text style={[s.exName, !on && { color: C.faint }]}>{f.name}</Text>
                  <Text style={s.rowSub}>{f.kcal} kcal</Text>
                </Pressable>
              );
            })}
            <View style={s.quickRow}>
              {PORTIONS.map((po) => (
                <Pressable key={po.id} onPress={() => setPortion(po)}
                  style={[s.pill, portion.id === po.id && s.pillOn]}>
                  <Text style={[s.pillText, portion.id === po.id && { color: C.lime }]}>{po.label}</Text></Pressable>
              ))}
            </View>
            <View style={s.statStrip}>
              <View style={s.statCell}><Text style={s.statNum}>{estimate.kcal}</Text><Label>KCAL EST.</Label></View>
              <View style={s.statCell}><Text style={s.statNum}>{estimate.protein}g</Text><Label>PROTEIN</Label></View>
              <View style={s.statCell}><Text style={s.statNum}>{estimate.carbs}g</Text><Label>CARBS</Label></View>
              <View style={s.statCell}><Text style={s.statNum}>{estimate.fat}g</Text><Label>FAT</Label></View>
            </View>
            <MainButton label="ADD TO TODAY  ·  +10 XP" onPress={() => {
              if (estimate.kcal > 0) { addMeal(`Photo meal (${pickedFoods.length} items)`, estimate.kcal);
                setPhotoUri(''); setSuggested([]); setPicked([]); } }} />
          </>}
          <View style={s.sectionHead}><Label lime>QUICK ADD · +10 XP EACH</Label></View>
          {QUICK_MEALS.map((m) => (
            <Pressable key={m.name} onPress={() => addMeal(m.name, m.kcal)} style={s.exRow}>
              <Text style={s.exName}>{m.name}</Text>
              <Text style={s.rowSub}>{m.kcal} kcal</Text>
              <Text style={s.plus}>+</Text>
            </Pressable>
          ))}
          <View style={s.sectionHead}><Label lime>ADD YOUR OWN</Label></View>
          <TextInput value={customMeal} onChangeText={setCustomMeal} placeholder="e.g. Mom's rajma chawal"
            placeholderTextColor={C.faint} style={s.input} />
          <TextInput value={customKcal} onChangeText={setCustomKcal} placeholder="Approx. calories"
            placeholderTextColor={C.faint} keyboardType="numeric" style={[s.input, { marginTop: 4 }]} />
          <View style={{ height: 16 }} />
          <MainButton label="LOG MEAL" onPress={() => { addMeal(customMeal.trim(), parseInt(customKcal, 10)); setCustomMeal(''); setCustomKcal(''); }} />
          <View style={s.sectionHead}><Label lime>TODAY'S MEALS</Label></View>
          {meals.map((m, i) => (
            <View key={`${m.name}-${i}`} style={s.exRow}>
              <Text style={s.exNum}>{pad(i + 1)}</Text>
              <Text style={s.exName}>{m.name}</Text>
              <Text style={s.rowSub}>{m.kcal} kcal</Text>
            </View>
          ))}
        </>}

        {tab === 'playbook' && <>
          <View style={{ height: 30 }} />
          <Label lime>THE PLAYBOOK</Label>
          <Text style={s.screenTitle}>HOW TO NEVER QUIT.</Text>
          <Text style={s.body}>Starting is easy. Staying is the game. This is the beginner playbook GymForge is built on.</Text>
          <View style={s.sectionHead}><Label lime>YOUR WEEK PLAN</Label></View>
          {WEEK_PLAN.map(([d, w, m]) => (
            <View key={d} style={s.exRow}><Text style={[s.exNum, { color: C.lime }]}>{d}</Text>
              <Text style={s.exName}>{w}</Text><Text style={s.rowSub}>{m}</Text></View>
          ))}
          <View style={s.sectionHead}><Label lime>CONSISTENCY RULES</Label></View>
          {['Never miss twice. One missed day is life, two is a new habit.',
            '5 minutes counts. A comeback session beats a perfect plan skipped.',
            'Same time, same place. Attach it to chai, class, or a friend message.',
            'Tell your circle. A nudge from a friend beats willpower alone.',
            'Track reps, not weight. Progress you can see keeps you coming back.'].map((r, i) => (
            <View key={r} style={s.exRow}><Text style={s.exNum}>{pad(i + 1)}</Text>
              <Text style={[s.exName, { fontWeight: '600' }]}>{r}</Text></View>
          ))}
          <View style={s.sectionHead}><Label lime>FORM BASICS</Label></View>
          {['Warm up 2 minutes — march, arm circles, easy squats.',
            'Slow beats fast. Control every rep, especially on the way down.',
            'Breathe out on effort, in on return. Never hold your breath.',
            'Pain is a stop sign. Muscle burn is fine, joint pain is not.',
            'Tap any exercise to see its 3D form before you start.'].map((r, i) => (
            <View key={r} style={s.exRow}><Text style={s.exNum}>{pad(i + 1)}</Text>
              <Text style={[s.exName, { fontWeight: '600' }]}>{r}</Text></View>
          ))}
          <View style={s.sectionHead}><Label lime>STREAK CALENDAR</Label></View>
          {['JAN', 'FEB', 'MAR'].map((mon, mi) => (
            <View key={mon} style={{ gap: 6 }}>
              <Text style={s.rowFine}>{mon}</Text>
              <View style={s.dotGrid}>
                {Array.from({ length: 28 }).map((_, d) => {
                  const done = mi === 2 && d === 18 && doneToday;
                  const today = mi === 2 && d === 18;
                  return <View key={d} style={[s.dot, done && s.dotDone, today && s.dotToday]} />;
                })}
              </View>
            </View>
          ))}
          <Text style={s.fine}>Your calendar starts empty. Finish today's workout and today's dot turns lime.</Text>
          <View style={s.bigCard}>
            <Label>VOLUME THIS WEEK</Label>
            <Text style={s.hugeNum}>{(checkins * 420).toLocaleString()} <Text style={s.hugeUnit}>reps</Text></Text>
            <Text style={s.fine}>Estimated from your check-ins. Every rep moves you forward.</Text>
          </View>
          <View style={s.sectionHead}><Label lime>YOUR PROGRESS</Label></View>
          <View style={s.statStrip}>
            <View style={s.statCell}><Text style={s.statNum}>{pad(streak)}</Text><Label>DAY STREAK</Label></View>
            <View style={s.statCell}><Text style={s.statNum}>{xp}</Text><Label>TOTAL XP</Label></View>
            <View style={s.statCell}><Text style={s.statNum}>{pad(checkins)}</Text><Label>CHECK-INS</Label></View>
          </View>
          <Label>LEVEL {pad(levelOf(xp))} — {xpToNextLevel(xp)} XP TO NEXT</Label>
          <Line value={levelProgress(xp)} />
          <View style={s.sectionHead}><Label lime>SOFT COMEBACK, ALWAYS</Label></View>
          <Text style={s.body}>Missed a few days? Your streak pauses, never shames. Come back with a 5-minute easy session and keep going.</Text>
          <View style={{ height: 16 }} />
          <MainButton label="5-MINUTE COMEBACK  →" onPress={() => setWorkoutStep(0)} />
          <View style={s.sectionHead}><Label lime>BODY PROGRESS PHOTOS</Label></View>
          <Text style={s.fine}>Private by design — photos stay on this device only. Nothing is uploaded to any server.</Text>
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
            <View style={s.photoEmpty}><Camera size={26} color={C.faint} />
              <Text style={s.fine}>Add your first photo today. In 4 weeks, compare and see the change.</Text></View>
          )}
          {bodyPhotos.length >= 2 ? (
            <View style={s.sliderRow}>
              {[0, 25, 50, 75, 100].map((v) => (
                <Pressable key={v} onPress={() => setCompare(v)} style={[s.pill, compare === v && s.pillOn]}>
                  <Text style={[s.pillText, compare === v && { color: C.lime }]}>{v}%</Text></Pressable>
              ))}
            </View>
          ) : null}
          {bodyPhotos.length > 0 ? (
            <View style={s.timelineRow}>
              {bodyPhotos.map((bp, i) => (
                <View key={i} style={{ alignItems: 'center', gap: 5 }}>
                  <Image source={{ uri: bp.uri }} style={s.timelineImg} resizeMode="cover" />
                  <Text style={s.rowFine}>{bp.date.toUpperCase()}</Text>
                </View>
              ))}
            </View>
          ) : null}
          <View style={{ height: 12 }} />
          <DarkButton label="ADD BODY PHOTO" onPress={addBodyPhoto} />
          <View style={s.sectionHead}><Label lime>WEIGHT LOG</Label>
            <Text style={s.questNum}>{weights[weights.length - 1].kg} kg</Text></View>
          <View style={s.chartRow}>
            {weights.map((w, i) => {
              const min = Math.min(...weights.map((x) => x.kg)) - 1;
              const max = Math.max(...weights.map((x) => x.kg)) + 1;
              const h = 24 + ((w.kg - min) / (max - min)) * 76;
              return (
                <View key={i} style={s.chartCol}>
                  <Text style={s.rowFine}>{w.kg}</Text>
                  <View style={[s.chartBar, { height: h }, i === weights.length - 1 && { backgroundColor: C.lime }]} />
                  <Text style={s.rowFine}>{w.date}</Text>
                </View>
              );
            })}
          </View>
          <View style={s.chatInputRow}>
            <TextInput value={weightInput} onChangeText={setWeightInput} placeholder="Today's weight (kg)"
              placeholderTextColor={C.faint} keyboardType="numeric" style={s.chatInput} />
            <Pressable style={s.sendBtn} onPress={() => { const kg = parseFloat(weightInput);
              if (kg > 20 && kg < 300) { setWeights([...weights, { date: `W${weights.length + 1}`, kg }]);
                setWeightInput(''); gainXp(10); showToast('WEIGHT LOGGED · +10 XP'); } }}>
              <Plus size={18} color={C.limeText} /></Pressable>
          </View>
          <View style={s.sectionHead}><Label lime>MEASUREMENTS (OPTIONAL, CM)</Label></View>
          <View style={s.measureRow}>
            {[['WAIST', waist, setWaist], ['CHEST', chest, setChest], ['ARM', arm, setArm]].map(([label, val, set]: any) => (
              <View key={label} style={{ flex: 1, gap: 6 }}>
                <Text style={s.rowFine}>{label}</Text>
                <TextInput value={val} onChangeText={set} placeholder="—" placeholderTextColor={C.faint}
                  keyboardType="numeric" style={s.measureInput} />
              </View>
            ))}
          </View>
          <View style={s.sectionHead}><Label lime>MUSCLE CHANGE ESTIMATE</Label></View>
          <Text style={s.fine}>Compared with last month, from your photos, weight, measurements and training volume. Estimate only — not a medical scan.</Text>
          {muscle.groups.map((g) => (
            <View key={g.group} style={{ gap: 5, marginTop: 8 }}>
              <View style={s.rowBetween}><Text style={s.exName}>{g.group}</Text>
                <Text style={[s.questNum, { color: C.lime }]}>+{g.changePct}%</Text></View>
              <Line value={Math.min(1, g.changePct / 10)} />
              <Text style={s.fine}>{g.note}</Text>
            </View>
          ))}
          <View style={s.bigCard}>
            <Label>STRENGTH GAIN ESTIMATE</Label>
            <Text style={s.hugeNum}>+{muscle.strengthGainPct}<Text style={s.hugeUnit}>%</Text></Text>
            <Text style={s.fine}>{muscle.retained}</Text>
            <Text style={s.fine}>{muscle.disclaimer}</Text>
          </View>
          <View style={s.sectionHead}><Label lime>EASY READ MODE</Label></View>
          <Text style={s.body}>Bigger text and buttons, simple words, high contrast — for anyone who finds small text hard.</Text>
          <View style={{ height: 12 }} />
          <DarkButton label={bigText ? 'BIG TEXT: ON' : 'TURN ON BIG TEXT'} onPress={() => setBigText(!bigText)} />
          <View style={s.sectionHead}><Label lime>ACCOUNT</Label></View>
          <Text style={s.body}>Signed in as {name || 'Friend'}{email ? ` · ${email}` : ' · demo account'}.</Text>
          <View style={{ height: 12 }} />
          <DarkButton label="LOG OUT / SWITCH ACCOUNT" onPress={logout} />
          <View style={s.sectionHead}><Label lime>BADGES</Label></View>
          {BADGES.map((b, i) => {
            const earned = badgeEarned(b, checkins, cheers);
            return (
              <View key={b.name} style={[s.exRow, !earned && { opacity: 0.45 }]}>
                <Text style={[s.exNum, earned && { color: C.lime }]}>{earned ? '✓' : pad(i + 1)}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.exName}>{b.name}</Text>
                  <Text style={s.rowSub}>{earned ? 'Earned' : b.why}</Text>
                </View>
              </View>
            );
          })}
          <Text style={s.fine}>Goal: {goal}. Demo data — friends shown are sample profiles.</Text>
        </>}
      </ScrollView>

      {toast ? <View style={s.toast}><Text style={s.toastText}>{toast}</Text></View> : null}
      {coachOpen ? (
        <View style={s.coachPanel}>
          <View style={s.topRow}>
            <View style={s.brandRow}><Sparkles size={18} color={C.lime} />
              <Text style={s.brand}>COACH</Text></View>
            <Pressable onPress={() => setCoachOpen(false)} style={s.backBtn}>
              <Text style={{ color: C.text, fontSize: 16 }}>×</Text></Pressable>
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingVertical: 16 }}
            showsVerticalScrollIndicator={false}>
            {coachMsgs.map((m, i) => (
              <View key={i} style={[s.bubble, m.from === 'you' && s.bubbleMine,
                m.from === 'you' ? { alignSelf: 'flex-end' } : { alignSelf: 'flex-start' }]}>
                <Text style={[s.msgText, m.from === 'you' && { color: C.limeText }]}>{m.text}</Text>
              </View>
            ))}
            {coachTyping ? <Text style={s.fine}>Coach is typing…</Text> : null}
          </ScrollView>
          <View style={s.quickRow}>
            {QUICK_PROMPTS.map((q) => (
              <Pressable key={q} style={s.pill} onPress={() => ask(q)}>
                <Text style={s.pillText}>{q.toUpperCase()}</Text></Pressable>
            ))}
          </View>
          <View style={s.chatInputRow}>
            <TextInput value={coachInput} onChangeText={setCoachInput} placeholder="Ask about form or food…"
              placeholderTextColor={C.faint} style={s.chatInput} onSubmitEditing={() => ask(coachInput)} />
            <Pressable onPress={() => ask(coachInput)} style={s.sendBtn}>
              <Send size={17} color={C.limeText} /></Pressable>
          </View>
          <Text style={[s.fine, { marginTop: 10 }]}>Demo coach — answers from GymForge form library and your day. General guidance, not medical advice.</Text>
        </View>
      ) : (
        <Pressable onPress={() => setCoachOpen(true)} style={s.coachFab}>
          <Sparkles size={22} color={C.limeText} />
        </Pressable>
      )}
      <View style={s.bottomBar}>
        {([['home', 'HOME', Home], ['friends', 'FRIENDS', Users], ['chat', 'CHAT', MessageCircle],
           ['meals', 'MEALS', Utensils], ['playbook', 'PLAYBOOK', BookOpen]] as const).map(([key, label, Icon]) => (
          <Pressable key={key} onPress={() => setTab(key)} style={s.tabBtn}>
            <Icon size={20} color={tab === key ? C.lime : C.faint} strokeWidth={tab === key ? 2.4 : 1.8} />
            <Text style={[s.tabLabel, tab === key && { color: C.text }]}>{label}</Text>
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
  batteryFill: { flex: 1, borderRadius: 2, backgroundColor: C.lime },
  scroll: { paddingHorizontal: 26, paddingTop: 54, paddingBottom: 40, gap: 12 },
  landingScroll: { paddingHorizontal: 26, paddingTop: 54, paddingBottom: 36 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 30, height: 30, borderRadius: 7 },
  logoSmall: { width: 24, height: 24, borderRadius: 6 },
  brand: { color: C.text, fontFamily: BODY, fontSize: 12, fontWeight: '800', letterSpacing: 2.5 },
  gear: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.07)', alignItems: 'center', justifyContent: 'center' },
  gearText: { color: C.sub, fontSize: 17 },
  label: { color: C.sub, fontFamily: BODY, fontSize: 10, fontWeight: '800', letterSpacing: 2.2 },
  grind: { color: C.text, fontFamily: DISPLAY, fontSize: 64, fontWeight: '600', lineHeight: 66, letterSpacing: 0.5, marginTop: 14 },
  welcome: { color: C.sub, fontFamily: BODY, fontSize: 14, marginTop: 18 },
  tagPill: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start',
    borderColor: C.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, marginTop: 22 },
  tagDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.lime },
  tagText: { color: C.text, fontFamily: BODY, fontSize: 10, fontWeight: '800', letterSpacing: 1.8 },
  landingSub: { color: C.text, fontFamily: BODY, fontSize: 27, fontWeight: '800', lineHeight: 34, marginTop: 26 },
  landingBody: { color: C.sub, fontFamily: BODY, fontSize: 14, lineHeight: 21, marginTop: 14, maxWidth: 300 },
  darkBtn: { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.14)', borderWidth: 1,
    borderRadius: 16, paddingVertical: 18, alignItems: 'center' },
  darkBtnText: { color: C.text, fontFamily: BODY, fontSize: 15, fontWeight: '700' },
  signIn: { color: C.sub, fontFamily: BODY, fontSize: 13 },
  screenTitle: { color: C.text, fontFamily: DISPLAY, fontSize: 52, fontWeight: '600', lineHeight: 54, letterSpacing: 0.5, marginTop: 12 },
  input: { borderBottomColor: 'rgba(255,255,255,0.25)', borderBottomWidth: 1, color: C.text,
    fontFamily: BODY, fontSize: 20, fontWeight: '700', paddingVertical: 14, marginTop: 18 },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16,
    borderBottomColor: C.border, borderBottomWidth: 1 },
  goalNum: { color: C.faint, fontFamily: DISPLAY, fontSize: 15 },
  goalText: { flex: 1, color: C.sub, fontFamily: BODY, fontSize: 16, fontWeight: '700' },
  mainBtn: { backgroundColor: C.lime, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  mainBtnText: { color: C.limeText, fontFamily: BODY, fontSize: 14, fontWeight: '800', letterSpacing: 1.6 },
  fine: { color: C.faint, fontFamily: BODY, fontSize: 12, lineHeight: 17 },
  body: { color: C.sub, fontFamily: BODY, fontSize: 14, lineHeight: 21 },
  xpTop: { color: C.text, fontFamily: DISPLAY, fontSize: 17, fontWeight: '600', letterSpacing: 1 },
  statStrip: { flexDirection: 'row', borderTopColor: C.border, borderTopWidth: 1,
    borderBottomColor: C.border, borderBottomWidth: 1, marginTop: 26, marginBottom: 18 },
  statCell: { flex: 1, paddingVertical: 18, gap: 4 },
  statNum: { color: C.text, fontFamily: DISPLAY, fontSize: 38, fontWeight: '600', lineHeight: 40 },
  lineTrack: { height: 2, backgroundColor: 'rgba(255,255,255,0.10)', marginVertical: 12 },
  lineFill: { height: '100%', backgroundColor: C.lime },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 34 },
  sectionTitle: { color: C.text, fontFamily: BODY, fontSize: 21, fontWeight: '800', marginTop: 8 },
  questNum: { color: C.text, fontFamily: DISPLAY, fontSize: 20, fontWeight: '600' },
  avatarRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  avatar: { borderColor: 'rgba(255,255,255,0.22)', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  avatarDone: { borderColor: C.lime },
  avatarText: { color: C.text, fontFamily: BODY, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  doneDot: { position: 'absolute', bottom: -1, right: -1, width: 9, height: 9, borderRadius: 5,
    backgroundColor: C.lime, borderColor: C.bg, borderWidth: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16,
    borderBottomColor: C.border, borderBottomWidth: 1 },
  rowName: { color: C.text, fontFamily: BODY, fontSize: 15, fontWeight: '800' },
  rowSub: { color: C.sub, fontFamily: BODY, fontSize: 12.5, lineHeight: 17 },
  rowFine: { color: C.faint, fontFamily: BODY, fontSize: 10, fontWeight: '700', letterSpacing: 1.4, marginTop: 3 },
  pill: { borderColor: 'rgba(255,255,255,0.25)', borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  pillOn: { borderColor: C.lime },
  pillText: { color: C.text, fontFamily: BODY, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15,
    borderBottomColor: C.border, borderBottomWidth: 1 },
  exNum: { color: C.faint, fontFamily: DISPLAY, fontSize: 15, width: 38 },
  exName: { flex: 1, color: C.text, fontFamily: BODY, fontSize: 15, fontWeight: '700' },
  plus: { color: C.lime, fontFamily: BODY, fontSize: 20, fontWeight: '700' },
  doneText: { color: C.lime, fontFamily: BODY, fontSize: 12, fontWeight: '800', letterSpacing: 1.6, textAlign: 'center', paddingVertical: 10 },
  kcalNum: { color: C.text, fontFamily: DISPLAY, fontSize: 92, fontWeight: '600', lineHeight: 96, marginTop: 16 },
  kcalSub: { color: C.sub, fontFamily: BODY, fontSize: 11, fontWeight: '800', letterSpacing: 2.2 },
  stepNum: { color: C.sub, fontFamily: DISPLAY, fontSize: 16 },
  exerciseName: { color: C.text, fontFamily: DISPLAY, fontSize: 48, fontWeight: '600', lineHeight: 52, marginTop: 14 },
  exerciseDetail: { color: C.sub, fontFamily: BODY, fontSize: 16, marginTop: 12 },
  xpTag: { alignSelf: 'flex-start', borderColor: C.lime, borderWidth: 1, borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 7, marginTop: 22 },
  xpTagText: { color: C.lime, fontFamily: BODY, fontSize: 11, fontWeight: '800', letterSpacing: 1.6 },
  toast: { position: 'absolute', bottom: 104, alignSelf: 'center', backgroundColor: C.text,
    borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, maxWidth: '92%', zIndex: 6 },
  toastText: { color: '#000000', fontFamily: BODY, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row',
    backgroundColor: 'rgba(5,7,6,0.96)', borderTopColor: C.border, borderTopWidth: 1,
    paddingTop: 12, paddingBottom: 26 },
  tabBtn: { flex: 1, alignItems: 'center', gap: 6 },
  tabDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.lime },
  tabLabel: { color: C.faint, fontFamily: BODY, fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  backBtn: { width: 40, height: 40, borderRadius: 20, borderColor: C.border, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chipRow2: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  muscleChip: { borderColor: C.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  muscleText: { color: C.sub, fontFamily: BODY, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  formLink: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'center', paddingVertical: 14 },
  formLinkText: { color: C.lime, fontFamily: BODY, fontSize: 11, fontWeight: '800', letterSpacing: 1.6 },
  recRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomColor: C.border, borderBottomWidth: 1 },
  thumb: { width: 72, height: 80, borderRadius: 14, backgroundColor: C.panel, borderColor: C.border, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  msgRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-end', marginVertical: 5 },
  bubble: { maxWidth: '78%', backgroundColor: C.panel, borderColor: C.border, borderWidth: 1, borderRadius: 18, borderBottomLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 11, gap: 3 },
  bubbleMine: { backgroundColor: C.lime, borderColor: C.lime, borderBottomLeftRadius: 18, borderBottomRightRadius: 4 },
  msgFrom: { color: C.lime, fontFamily: BODY, fontSize: 9, fontWeight: '800', letterSpacing: 1.6 },
  msgText: { color: C.text, fontFamily: BODY, fontSize: 14, lineHeight: 20 },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  chatInputRow: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 14 },
  chatInput: { flex: 1, borderColor: C.border, borderWidth: 1, borderRadius: 999, color: C.text, fontFamily: BODY, fontSize: 14, paddingHorizontal: 16, paddingVertical: 13 },
  sendBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  photoPreview: { width: '100%', height: 220, borderRadius: 18, borderColor: C.border, borderWidth: 1, marginTop: 12 },
  checkBox: { width: 22, height: 22, borderRadius: 6, borderColor: 'rgba(255,255,255,0.3)', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  checkBoxOn: { backgroundColor: C.lime, borderColor: C.lime },
  dotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  dot: { width: 13, height: 13, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.08)' },
  dotDone: { backgroundColor: C.lime },
  dotToday: { backgroundColor: '#FFFFFF', borderColor: C.lime, borderWidth: 2 },
  bigCard: { backgroundColor: C.panel, borderColor: C.border, borderWidth: 1, borderRadius: 22, padding: 22, gap: 8, marginTop: 22 },
  hugeNum: { color: C.text, fontFamily: DISPLAY, fontSize: 56, fontWeight: '600', lineHeight: 58 },
  hugeUnit: { color: C.lime, fontSize: 22 },
  compareWrap: { height: 340, borderRadius: 20, overflow: 'hidden', borderColor: C.border, borderWidth: 1, marginTop: 12, backgroundColor: C.panel },
  compareImg: { position: 'absolute', top: 0, left: 0, width: '100%', height: 340 },
  compareClip: { position: 'absolute', top: 0, left: 0, height: 340, overflow: 'hidden' },
  compareLine: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: C.lime },
  compareTag: { position: 'absolute', bottom: 12, color: '#FFFFFF', fontFamily: BODY, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  photoEmpty: { height: 180, borderRadius: 20, borderColor: C.border, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24, marginTop: 12 },
  sliderRow: { flexDirection: 'row', gap: 8, marginTop: 14, justifyContent: 'center' },
  timelineRow: { flexDirection: 'row', gap: 12, marginTop: 16, flexWrap: 'wrap' },
  timelineImg: { width: 64, height: 80, borderRadius: 12, borderColor: C.border, borderWidth: 1 },
  chartRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 14, height: 150, marginTop: 10, borderBottomColor: C.border, borderBottomWidth: 1, paddingBottom: 10 },
  chartCol: { flex: 1, alignItems: 'center', gap: 6, justifyContent: 'flex-end' },
  chartBar: { width: 26, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.28)' },
  measureRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  measureInput: { borderColor: C.border, borderWidth: 1, borderRadius: 12, color: C.text, fontFamily: BODY, fontSize: 16, fontWeight: '700', padding: 13, textAlign: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  authError: { color: '#FF6B5E', fontFamily: BODY, fontSize: 13, fontWeight: '700', marginTop: 12 },
  coachFab: { position: 'absolute', right: 18, bottom: 104, width: 56, height: 56, borderRadius: 28, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', zIndex: 7 },
  coachPanel: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.bg, zIndex: 8, paddingHorizontal: 24, paddingTop: 54, paddingBottom: 28 },
});
