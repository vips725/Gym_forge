// GymForge — SKG Round 2. One idea: friends keep each other consistent,
// with game-like rewards. No backend, no password; name+goal saved on device.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

// Design tokens — exact colours from the SKG guide.
const C = { bg:'#050706', card:'#0E1410', card2:'#151F16', lime:'#B7FF00', limeText:'#101800',
  text:'#F4F7F2', sub:'#A4AEA5', border:'rgba(255,255,255,0.09)' };
const FONT = Platform.OS === 'web' ? 'Manrope, system-ui, sans-serif' : undefined;

import { BADGES, DAILY_KCAL_GOAL, GOALS, QUICK_MEALS, SEED_FRIENDS, SEED_MEALS, TEAM_CHALLENGE, WORKOUT as EXERCISES, type Friend } from '../data/seed';
import { XP_CHEER, XP_MEAL, XP_ONBOARDING, badgeEarned, leaderboard as buildLeaderboard, levelOf, levelProgress, teamProgress, totalCalories, xpToNextLevel } from '../services/game';
import { loadState, saveState } from '../services/storage';


function Card({children,style}:any){ return <View style={[s.card,style]}>{children}</View>; }
function LimeButton({label,onPress}:{label:string;onPress:()=>void}){
  return <Pressable onPress={onPress} style={({pressed})=>[s.limeBtn,pressed&&{opacity:0.85}]}>
    <Text style={s.limeBtnText}>{label}</Text></Pressable>;
}
function Bar({value}:{value:number}){
  return <View style={s.barTrack}><View style={[s.barFill,{width:`${Math.min(100,Math.max(0,value*100))}%`}]} /></View>;
}
function Ring({value,big,small}:{value:number;big:string;small:string}){
  const deg = Math.min(360, value*360);
  return <View style={s.ringWrap}><View style={s.ringBase} />
    <View style={[s.ringArc,{transform:[{rotate:`${deg-90}deg`}]}]} />
    <View style={s.ringCenter}><Text style={s.ringBig}>{big}</Text><Text style={s.ringSmall}>{small}</Text></View></View>;
}

export default function App(){
  const [tab,setTab] = useState<'home'|'friends'|'meals'|'progress'>('home');
  const [onboarded,setOnboarded] = useState(false);
  const [name,setName] = useState(''); const [goal,setGoal] = useState(GOALS[0]);
  const [xp,setXp] = useState(340); const [streak,setStreak] = useState(3);
  const [checkins,setCheckins] = useState(3); const [cheers,setCheers] = useState(2);
  const [friends] = useState(SEED_FRIENDS);
  const [cheered,setCheered] = useState<string[]>([]); const [nudged,setNudged] = useState<string[]>([]);
  const [meals,setMeals] = useState(SEED_MEALS);
  const [customMeal,setCustomMeal] = useState(''); const [customKcal,setCustomKcal] = useState('');
  const [workoutStep,setWorkoutStep] = useState<number|null>(null);
  const [doneToday,setDoneToday] = useState(false); const [toast,setToast] = useState('');
  const pop = useRef(new Animated.Value(1)).current;

  useEffect(()=>{
    if (Platform.OS==='web' && typeof document!=='undefined'){
      const l=document.createElement('link'); l.rel='stylesheet';
      l.href='https://fonts.googleapis.com/css2?family=Manrope:wght@500;700;800&display=swap';
      document.head.appendChild(l); document.body.style.background='#050706';
    }
    const saved=loadState();
    if (saved){ setName(saved.name); setGoal(saved.goal); setXp(saved.xp); setStreak(saved.streak);
      setCheckins(saved.checkins); setCheers(saved.cheers); setCheered(saved.cheered);
      setNudged(saved.nudged); setDoneToday(saved.doneToday); setMeals(saved.meals); setOnboarded(true); }
  },[]);

  useEffect(()=>{ if(onboarded) saveState({name,goal,xp,streak,checkins,cheers,cheered,nudged,doneToday,meals}); },
    [onboarded,name,goal,xp,streak,checkins,cheers,cheered,nudged,doneToday,meals]);
  const showToast=(m:string)=>{ setToast(m); setTimeout(()=>setToast(''),2600); };
  const gainXp=(n:number)=>{ setXp(x=>x+n);
    Animated.sequence([Animated.timing(pop,{toValue:1.25,duration:160,useNativeDriver:true}),
      Animated.timing(pop,{toValue:1,duration:220,useNativeDriver:true})]).start(); };
  const finishOnboarding=(skip:boolean)=>{
    const finalName = skip||!name.trim() ? 'Friend' : name.trim();
    setName(finalName); 
    setOnboarded(true); gainXp(XP_ONBOARDING); showToast('Welcome to the circle · +20 XP'); };
  const completeExercise=()=>{
    if (workoutStep===null) return; gainXp(EXERCISES[workoutStep].xp);
    if (workoutStep<EXERCISES.length-1) setWorkoutStep(workoutStep+1);
    else { setWorkoutStep(null); setDoneToday(true); setCheckins(c=>c+1); setStreak(v=>v+1);
      showToast('Workout complete · your circle can see it 🎉'); } };
  const cheer=(f:Friend)=>{ if(cheered.includes(f.id))return;
    setCheered([...cheered,f.id]); setCheers(c=>c+1); gainXp(XP_CHEER); showToast(`You cheered ${f.name} · +5 XP`); };
  const nudge=(f:Friend)=>{ if(nudged.includes(f.id))return;
    setNudged([...nudged,f.id]); showToast(`Gentle nudge sent to ${f.name} 💬`); };
  const addMeal=(n:string,k:number)=>{ if(!n||!k||k<=0)return;
    setMeals([{name:n,kcal:k},...meals]); gainXp(XP_MEAL); showToast('Meal logged · +10 XP'); };

  const totalKcal=useMemo(()=>totalCalories(meals),[meals]);
  const {done:teamDone,total:teamTotal,ratio:teamRatio}=teamProgress(friends,doneToday);
  const leaderboard=buildLeaderboard(friends,{id:'you',name:name||'You',emoji:'⭐',streak,xp,done:doneToday,note:''});

  const friendRow=(f:Friend)=>(
    <Card key={f.id} style={s.friendCard}>
      <Text style={{fontSize:28}}>{f.emoji}</Text>
      <View style={{flex:1}}><Text style={s.bodyBold}>{f.name}{f.done?' · done ✓':''}</Text>
        <Text style={s.sub}>{f.note}</Text><Text style={s.fine}>🔥 {f.streak}-day streak · ⭐ {f.xp} XP</Text></View>
      <Pressable onPress={()=>f.done?cheer(f):nudge(f)} style={s.smallPill}>
        <Text style={s.smallPillText}>{f.done?(cheered.includes(f.id)?'Cheered ✓':'Cheer 👏'):(nudged.includes(f.id)?'Nudged ✓':'Nudge 💬')}</Text>
      </Pressable></Card>);

  if(!onboarded) return (
    <View style={s.page}><View style={s.phone}><ScrollView contentContainerStyle={s.scroll}>
      <Image source={require('../../assets/images/gym_app_logo.png')} style={s.logo} resizeMode="contain" />
      <Text style={s.h1}>Every rep moves{'\n'}you forward.</Text>
      <Text style={s.sub}>GymForge is a friendly circle for beginners. Small workouts, real friends, zero guilt.</Text>
      <Card><Text style={s.cardTitle}>What should we call you?</Text>
        <TextInput value={name} onChangeText={setName} placeholder="Your first name" placeholderTextColor={C.sub} style={s.input} />
        <Text style={[s.cardTitle,{marginTop:14}]}>Your goal</Text>
        <View style={s.chipRow}>{GOALS.map(g=>(
          <Pressable key={g} onPress={()=>setGoal(g)} style={[s.chip,goal===g&&s.chipOn]}>
            <Text style={[s.chipText,goal===g&&{color:C.limeText}]}>{g}</Text></Pressable>))}</View></Card>
      <LimeButton label="Join my circle →" onPress={()=>finishOnboarding(false)} />
      <Pressable onPress={()=>finishOnboarding(true)} style={s.ghostBtn}><Text style={s.ghostText}>Skip for now — just look around</Text></Pressable>
      <Text style={s.fine}>No password. No install. Your name stays on this device.</Text>
    </ScrollView></View></View>);

  if(workoutStep!==null){ const ex=EXERCISES[workoutStep]; return (
    <View style={s.page}><View style={s.phone}><ScrollView contentContainerStyle={s.scroll}>
      <Text style={s.eyebrow}>TODAY · BEGINNER FULL BODY</Text>
      <Text style={s.h1}>Step {workoutStep+1} of {EXERCISES.length}</Text>
      <Bar value={(workoutStep+1)/EXERCISES.length} />
      <Card style={{alignItems:'center',paddingVertical:34}}>
        <Text style={{fontSize:54}}>🏋️</Text>
        <Text style={[s.h2,{textAlign:'center',marginTop:10}]}>{ex.name}</Text>
        <Text style={s.sub}>{ex.detail}</Text>
        <View style={s.xpPill}><Text style={s.xpPillText}>+{ex.xp} XP</Text></View></Card>
      <Text style={s.sub}>Go at your pace. Rest whenever you need — finishing small still counts.</Text>
      <LimeButton label={workoutStep===EXERCISES.length-1?'Finish workout ✓':'Done — next exercise'} onPress={completeExercise} />
      <Pressable onPress={()=>setWorkoutStep(null)} style={s.ghostBtn}><Text style={s.ghostText}>Pause and come back later</Text></Pressable>
    </ScrollView></View></View>); }

  return (
    <View style={s.page}><View style={s.phone}>
      <ScrollView contentContainerStyle={[s.scroll,{paddingBottom:120}]} showsVerticalScrollIndicator={false}>
        <View style={s.headerRow}><View><Text style={s.eyebrow}>GYMFORGE CIRCLE</Text>
          <Text style={s.h2}>Hey, {name||'Friend'} 👋</Text></View>
          <Animated.View style={[s.xpBadge,{transform:[{scale:pop}]}]}><Text style={s.xpBadgeText}>⭐ {xp} XP</Text></Animated.View></View>

        {tab==='home' && <>
          <Card style={s.heroCard}><View style={s.rowBetween}><View>
            <Text style={s.cardTitle}>Level {levelOf(xp)} · Rising Star</Text>
            <Text style={s.sub}>{xpToNextLevel(xp)} XP to Level {levelOf(xp)+1}</Text></View>
            <Text style={s.bigNum}>🔥 {streak}</Text></View>
            <Bar value={levelProgress(xp)} />
            <Text style={s.fine}>Day streak — missed a day? No guilt. A 5-minute comeback keeps it alive.</Text></Card>
          <Card><Text style={s.eyebrow}>DAILY QUEST</Text><Text style={s.cardTitle}>Move together today</Text>
            <Text style={s.sub}>{teamDone} of {teamTotal} in your circle checked in. One more makes it a team win.</Text>
            <Bar value={teamRatio} />
            <View style={s.avatarRow}>{friends.map(f=>(
              <View key={f.id} style={[s.avatar,f.done&&s.avatarDone]}><Text style={{fontSize:18}}>{f.emoji}</Text></View>))}
              <View style={[s.avatar,doneToday&&s.avatarDone]}><Text style={{fontSize:18}}>⭐</Text></View></View></Card>
          <Card><Text style={s.eyebrow}>TODAY'S WORKOUT · 15 MIN · NO EQUIPMENT</Text>
            <Text style={s.cardTitle}>Beginner Full Body</Text>
            {EXERCISES.map(e=>(<View key={e.name} style={s.rowBetween}>
              <Text style={s.body}>{doneToday?'✓ ':'• '}{e.name}</Text><Text style={s.sub}>{e.detail}</Text></View>))}
            {doneToday
              ? <Text style={[s.body,{color:C.lime,marginTop:8}]}>Done for today. See you tomorrow, {name} 🎉</Text>
              : <View style={{marginTop:10}}><LimeButton label="Start workout →" onPress={()=>setWorkoutStep(0)} /></View>}</Card>
          <Text style={s.section}>Friends today</Text>{friends.slice(0,3).map(friendRow)}
        </>}

        {tab==='friends' && <>
          <Text style={s.h1}>Your circle</Text>
          <Text style={s.sub}>Nobody trains alone here. Cheer wins, nudge gently, win together.</Text>
          <Card style={s.heroCard}><Text style={s.cardTitle}>🏆 Team Challenge — {TEAM_CHALLENGE.title}</Text>
            <Bar value={TEAM_CHALLENGE.done/TEAM_CHALLENGE.total} /><Text style={s.sub}>{TEAM_CHALLENGE.done} of {TEAM_CHALLENGE.total} done. Every friend's workout moves the whole team.</Text></Card>
          {friends.map(friendRow)}
          <Text style={s.section}>Friendly leaderboard</Text>
          <Card>{leaderboard.map((p,i)=>(<View key={p.id} style={s.rowBetween}>
            <Text style={[s.body,p.id==='you'&&{color:C.lime,fontWeight:'800'}]}>{i+1}. {p.emoji} {p.name}{p.id==='you'?' (you)':''}</Text>
            <Text style={s.sub}>{p.xp} XP</Text></View>))}
            <Text style={s.fine}>Friendly, not fierce — last place still earns team XP.</Text></Card>
          <LimeButton label="Invite a friend to the circle" onPress={()=>showToast('Invite link copied — share it with a friend 🔗')} />
        </>}

        {tab==='meals' && <>
          <Text style={s.h1}>Meals & energy</Text>
          <Text style={s.sub}>Home food counts. Logging takes one tap — no weighing, no stress.</Text>
          <Card style={{alignItems:'center'}}><Ring value={totalKcal/DAILY_KCAL_GOAL} big={`${totalKcal}`} small={`of ${DAILY_KCAL_GOAL} kcal`} />
            <Text style={s.fine}>A gentle daily guide for energy, not a strict diet rule.</Text></Card>
          <Text style={s.section}>Quick add</Text>
          <View style={s.chipRow}>{QUICK_MEALS.map(m=>(
            <Pressable key={m.name} onPress={()=>addMeal(m.name,m.kcal)} style={s.mealChip}>
              <Text style={s.bodyBold}>{m.name}</Text><Text style={s.sub}>{m.kcal} kcal · +10 XP</Text></Pressable>))}</View>
          <Card><Text style={s.cardTitle}>Add your own meal</Text>
            <TextInput value={customMeal} onChangeText={setCustomMeal} placeholder="e.g. Mom's rajma chawal" placeholderTextColor={C.sub} style={s.input} />
            <TextInput value={customKcal} onChangeText={setCustomKcal} placeholder="Approx. calories" placeholderTextColor={C.sub} keyboardType="numeric" style={[s.input,{marginTop:10}]} />
            <View style={{marginTop:12}}><LimeButton label="Log meal" onPress={()=>{addMeal(customMeal.trim(),parseInt(customKcal,10));setCustomMeal('');setCustomKcal('');}} /></View></Card>
          <Text style={s.section}>Today's meals</Text>
          {meals.map((m,i)=>(<Card key={`${m.name}-${i}`} style={s.rowBetween}>
            <Text style={s.body}>🍽️ {m.name}</Text><Text style={s.sub}>{m.kcal} kcal</Text></Card>))}
        </>}

        {tab==='progress' && <>
          <Text style={s.h1}>Your progress</Text>
          <Text style={s.sub}>Small steps, seen clearly. That is how habits stick.</Text>
          <View style={s.statRow}>
            <Card style={s.statCard}><Text style={s.bigNum}>🔥 {streak}</Text><Text style={s.sub}>day streak</Text></Card>
            <Card style={s.statCard}><Text style={s.bigNum}>⭐ {xp}</Text><Text style={s.sub}>total XP</Text></Card>
            <Card style={s.statCard}><Text style={s.bigNum}>✅ {checkins}</Text><Text style={s.sub}>check-ins</Text></Card></View>
          <Card><Text style={s.cardTitle}>Level {levelOf(xp)} · Rising Star</Text><Bar value={levelProgress(xp)} />
            <Text style={s.sub}>{xpToNextLevel(xp)} XP to the next level. One workout ≈ 100 XP.</Text></Card>
          <Card style={s.heroCard}><Text style={s.cardTitle}>💚 Soft comeback, always</Text>
            <Text style={s.sub}>Missed a few days? Your streak pauses, never shames. Come back with a 5-minute easy session and keep going.</Text>
            <View style={{marginTop:10}}><LimeButton label="Do a 5-minute comeback" onPress={()=>setWorkoutStep(0)} /></View></Card>
          <Text style={s.section}>Badges</Text>
          <View style={s.badgeGrid}>{BADGES.map(b=>{
            const earned = badgeEarned(b,checkins,cheers);
            return <Card key={b.name} style={[s.badgeCard,!earned&&{opacity:0.55}]}>
              <Text style={{fontSize:30}}>{b.icon}</Text><Text style={s.bodyBold}>{b.name}</Text>
              <Text style={s.fine}>{earned?'Earned ✓':b.why}</Text></Card>; })}</View>
          <Text style={s.fine}>Goal: {goal}. Demo data — friends shown are sample profiles.</Text>
        </>}
      </ScrollView>

      {toast ? <View style={s.toast}><Text style={s.toastText}>{toast}</Text></View> : null}
      <View style={s.bottomBar}>
        {([['home','🏠','Home'],['friends','👥','Friends'],['meals','🍽️','Meals'],['progress','📈','Progress']] as const)
          .map(([key,icon,label])=>(
            <Pressable key={key} onPress={()=>setTab(key)} style={s.tabBtn}>
              <Text style={{fontSize:20,opacity:tab===key?1:0.55}}>{icon}</Text>
              <Text style={[s.tabLabel,tab===key&&{color:C.lime}]}>{label}</Text></Pressable>))}
      </View>
    </View></View>);
}

const s = StyleSheet.create({
  page:{flex:1,backgroundColor:C.bg,alignItems:'center'},
  phone:{flex:1,width:'100%',maxWidth:430,backgroundColor:C.bg},
  scroll:{padding:20,paddingTop:34,gap:14},
  logo:{width:72,height:72,borderRadius:18},
  h1:{color:C.text,fontFamily:FONT,fontSize:34,fontWeight:'800',lineHeight:40},
  h2:{color:C.text,fontFamily:FONT,fontSize:24,fontWeight:'800'},
  eyebrow:{color:C.lime,fontFamily:FONT,fontSize:11,fontWeight:'800',letterSpacing:1.4},
  sub:{color:C.sub,fontFamily:FONT,fontSize:14,lineHeight:20},
  body:{color:C.text,fontFamily:FONT,fontSize:15,lineHeight:22},
  bodyBold:{color:C.text,fontFamily:FONT,fontSize:15,fontWeight:'800'},
  fine:{color:C.sub,fontFamily:FONT,fontSize:12,lineHeight:17},
  section:{color:C.text,fontFamily:FONT,fontSize:18,fontWeight:'800',marginTop:8},
  card:{backgroundColor:C.card,borderColor:C.border,borderWidth:1,borderRadius:18,padding:18,gap:8},
  heroCard:{backgroundColor:C.card2},
  cardTitle:{color:C.text,fontFamily:FONT,fontSize:17,fontWeight:'800'},
  input:{backgroundColor:C.bg,borderColor:C.border,borderWidth:1,borderRadius:14,color:C.text,fontFamily:FONT,fontSize:16,padding:14},
  limeBtn:{backgroundColor:C.lime,borderRadius:14,paddingVertical:16,alignItems:'center'},
  limeBtnText:{color:C.limeText,fontFamily:FONT,fontSize:16,fontWeight:'800'},
  ghostBtn:{borderColor:C.border,borderWidth:1,borderRadius:14,paddingVertical:14,alignItems:'center',backgroundColor:'rgba(255,255,255,0.03)'},
  ghostText:{color:C.text,fontFamily:FONT,fontSize:15,fontWeight:'700'},
  chipRow:{flexDirection:'row',flexWrap:'wrap',gap:8},
  chip:{borderColor:C.border,borderWidth:1,borderRadius:999,paddingHorizontal:14,paddingVertical:9,backgroundColor:C.card2},
  chipOn:{backgroundColor:C.lime,borderColor:C.lime},
  chipText:{color:C.text,fontFamily:FONT,fontSize:14,fontWeight:'700'},
  mealChip:{width:'48%',backgroundColor:C.card,borderColor:C.border,borderWidth:1,borderRadius:16,padding:14,gap:2},
  barTrack:{height:10,borderRadius:999,backgroundColor:'rgba(255,255,255,0.08)',overflow:'hidden'},
  barFill:{height:'100%',borderRadius:999,backgroundColor:C.lime},
  headerRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  rowBetween:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:10},
  xpBadge:{backgroundColor:C.card2,borderColor:C.border,borderWidth:1,borderRadius:999,paddingHorizontal:14,paddingVertical:8},
  xpBadgeText:{color:C.lime,fontFamily:FONT,fontSize:14,fontWeight:'800'},
  xpPill:{backgroundColor:C.lime,borderRadius:999,paddingHorizontal:14,paddingVertical:6,marginTop:8},
  xpPillText:{color:C.limeText,fontFamily:FONT,fontWeight:'800'},
  bigNum:{color:C.text,fontFamily:FONT,fontSize:24,fontWeight:'800'},
  avatarRow:{flexDirection:'row',gap:8,marginTop:4},
  avatar:{width:42,height:42,borderRadius:21,backgroundColor:C.card2,borderColor:C.border,borderWidth:1,alignItems:'center',justifyContent:'center'},
  avatarDone:{borderColor:C.lime,borderWidth:2},
  friendCard:{flexDirection:'row',alignItems:'center',gap:12},
  smallPill:{backgroundColor:C.lime,borderRadius:999,paddingHorizontal:12,paddingVertical:8},
  smallPillText:{color:C.limeText,fontFamily:FONT,fontSize:13,fontWeight:'800'},
  statRow:{flexDirection:'row',gap:10}, statCard:{flex:1,alignItems:'center'},
  badgeGrid:{flexDirection:'row',flexWrap:'wrap',gap:10}, badgeCard:{width:'48%'},
  ringWrap:{width:170,height:170,alignItems:'center',justifyContent:'center'},
  ringBase:{position:'absolute',width:170,height:170,borderRadius:85,borderWidth:14,borderColor:'rgba(255,255,255,0.08)'},
  ringArc:{position:'absolute',width:170,height:170,borderRadius:85,borderWidth:14,borderColor:'transparent',borderTopColor:C.lime,borderRightColor:C.lime},
  ringCenter:{alignItems:'center'},
  ringBig:{color:C.text,fontFamily:FONT,fontSize:34,fontWeight:'800'},
  ringSmall:{color:C.sub,fontFamily:FONT,fontSize:13},
  toast:{position:'absolute',bottom:104,alignSelf:'center',backgroundColor:C.lime,borderRadius:999,paddingHorizontal:16,paddingVertical:10,maxWidth:'92%'},
  toastText:{color:C.limeText,fontFamily:FONT,fontSize:13,fontWeight:'800'},
  bottomBar:{position:'absolute',bottom:16,left:16,right:16,flexDirection:'row',
    backgroundColor:'rgba(21,31,22,0.92)',borderColor:C.border,borderWidth:1,borderRadius:26,paddingVertical:10},
  tabBtn:{flex:1,alignItems:'center',gap:2},
  tabLabel:{color:C.sub,fontFamily:FONT,fontSize:11,fontWeight:'800'},
});
