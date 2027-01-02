// Per-exercise animated scenes: anatomical figure ON the actual equipment,
// target muscle highlighted red/orange (reference: exercise-guide apps with
// anatomical cards). Every exercise has its own machine + movement — no
// generic stickman. Original SVG artwork, no copied assets.
import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

const SKIN = '#D9D2C8';       // anatomical figure
const SKIN_D = '#B9B0A4';
const MUSCLE = '#FF3B1F';     // target muscle highlight
const MUSCLE2 = '#FF7A00';
const FRAME = '#3A3A42';      // machine frame
const FRAME_L = '#5A5A64';
const PAD = '#232329';
const CABLE = '#9B9BA1';
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

const Limb = ({ a, b, w = 17, c = SKIN }: any) => (
  <Line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} strokeLinecap="round" />);
const Head = ({ x, y, r = 17 }: any) => <Circle cx={x} cy={y} r={r} fill={SKIN} />;
const Torso = ({ x, y, w = 62, h = 92, rot = 0 }: any) => (
  <G transform={`rotate(${rot} ${x} ${y})`}>
    <Path d={`M ${x - w / 2} ${y - h / 2 + 14} Q ${x} ${y - h / 2 - 8} ${x + w / 2} ${y - h / 2 + 14}
      L ${x + w / 3} ${y + h / 2} L ${x - w / 3} ${y + h / 2} Z`} fill={SKIN} />
  </G>);
const Glow = ({ cx, cy, rx, ry, p, rot = 0 }: any) => (
  <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={MUSCLE} opacity={0.45 + 0.5 * p}
    transform={`rotate(${rot} ${cx} ${cy})`} />);
const Floor = () => <Line x1={14} y1={282} x2={346} y2={282} stroke={FRAME} strokeWidth={3} strokeLinecap="round" />;
const Label = ({ x, y, t, anchor = 'middle' }: any) => (
  <SvgText x={x} y={y} fill="#9B9BA1" fontSize={10} fontWeight="700" letterSpacing={1.5} textAnchor={anchor}>{t}</SvgText>);
const Stack = ({ x, y = 120, h = 130 }: any) => (
  <G>{[0, 1, 2, 3, 4, 5].map((i) => (
    <Rect key={i} x={x} y={y + i * (h / 6)} width={34} height={h / 6 - 3} rx={3}
      fill={i === 0 ? FRAME_L : PAD} stroke={FRAME} strokeWidth={1} />))}</G>);

type SceneFn = (p: number) => React.ReactNode;
export type MuscleFocus = { label: string; pct: number };

const SCENES: Record<string, { caption: string; target: string; focus: MuscleFocus[]; draw: SceneFn }> = {
  'peck-deck': {
    caption: 'Sit tall, forearms on the pads — bring the pads together like a hug, squeeze chest, open slow.',
    target: 'Chest',
    focus: [{ label: 'Mid / inner chest', pct: 60 }, { label: 'Upper chest', pct: 15 }, { label: 'Front shoulders', pct: 15 }, { label: 'Biceps (helper)', pct: 10 }],
    draw: (p) => { const padX = lerp(98, 30, p), handY = 138;
      return (<G>
        <Path d="M52 282 L52 66 Q52 34 92 30 L268 30 Q308 34 308 66 L308 282" fill="none" stroke={FRAME} strokeWidth={13} />
        <Stack x={18} y={150} h={110} /><Stack x={308} y={150} h={110} />
        <Rect x={140} y={66} width={80} height={118} rx={16} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Rect x={128} y={196} width={104} height={18} rx={8} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Line x1={180} y1={214} x2={180} y2={272} stroke={FRAME} strokeWidth={12} />
        <Limb a={[158, 208]} b={[128, 238]} w={19} /><Limb a={[128, 238]} b={[126, 276]} w={15} c={SKIN_D} />
        <Limb a={[202, 208]} b={[232, 238]} w={19} /><Limb a={[232, 238]} b={[234, 276]} w={15} c={SKIN_D} />
        <Torso x={180} y={140} w={70} h={104} /><Head x={180} y={72} />
        <Glow cx={162} cy={122} rx={19} ry={15} p={p} rot={-18} /><Glow cx={198} cy={122} rx={19} ry={15} p={p} rot={18} />
        <Limb a={[150, 108]} b={[180 - padX - 6, 122]} w={16} /><Limb a={[210, 108]} b={[180 + padX + 6, 122]} w={16} />
        <Limb a={[180 - padX - 6, 122]} b={[180 - padX + 4, handY + 34]} w={14} c={SKIN_D} />
        <Limb a={[180 + padX + 6, 122]} b={[180 + padX - 4, handY + 34]} w={14} c={SKIN_D} />
        <Rect x={180 - padX - 17} y={104} width={24} height={86} rx={11} fill={PAD} stroke={FRAME_L} strokeWidth={2.5}
          transform={`rotate(${lerp(-14, 4, p)} ${180 - padX} 147)`} />
        <Rect x={180 + padX - 7} y={104} width={24} height={86} rx={11} fill={PAD} stroke={FRAME_L} strokeWidth={2.5}
          transform={`rotate(${lerp(14, -4, p)} ${180 + padX} 147)`} />
        <Label x={180} y={22} t="PECK DECK MACHINE" /><Label x={35} y={276} t="STACK" /><Label x={325} y={276} t="STACK" />
      </G>); },
  },
  'cable-fly': {
    caption: 'Pulleys at shoulder height, step forward — hug the cables together in front of your chest.',
    target: 'Chest',
    focus: [{ label: 'Mid / lower chest', pct: 55 }, { label: 'Upper chest', pct: 20 }, { label: 'Front shoulders', pct: 15 }, { label: 'Core', pct: 10 }],
    draw: (p) => { const hx = lerp(114, 20, p), hy = lerp(104, 142, p);
      return (<G>
        <Rect x={16} y={36} width={30} height={246} rx={8} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Rect x={314} y={36} width={30} height={246} rx={8} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Circle cx={46} cy={66} r={11} fill="none" stroke={FRAME_L} strokeWidth={5} />
        <Circle cx={314} cy={66} r={11} fill="none" stroke={FRAME_L} strokeWidth={5} />
        <Line x1={46} y1={66} x2={180 - hx} y2={hy} stroke={CABLE} strokeWidth={3} />
        <Line x1={314} y1={66} x2={180 + hx} y2={hy} stroke={CABLE} strokeWidth={3} />
        <Limb a={[168, 196]} b={[146, 238]} w={18} /><Limb a={[146, 238]} b={[140, 278]} w={14} c={SKIN_D} />
        <Limb a={[192, 196]} b={[216, 232]} w={18} /><Limb a={[216, 232]} b={[238, 272]} w={14} c={SKIN_D} />
        <Torso x={180} y={140} w={66} h={108} /><Head x={180} y={68} />
        <Glow cx={163} cy={120} rx={18} ry={14} p={p} rot={-18} /><Glow cx={197} cy={120} rx={18} ry={14} p={p} rot={18} />
        <Limb a={[152, 106]} b={[180 - hx, hy]} w={16} /><Limb a={[208, 106]} b={[180 + hx, hy]} w={16} />
        <Circle cx={180 - hx} cy={hy} r={8} fill={FRAME_L} /><Circle cx={180 + hx} cy={hy} r={8} fill={FRAME_L} />
        <Label x={31} y={26} t="PULLEY" /><Label x={329} y={26} t="PULLEY" />
      </G>); },
  },
  bench: {
    caption: 'Lower the bar to mid-chest, press up. Feet planted, shoulder blades pinched into the bench.',
    target: 'Chest',
    focus: [{ label: 'Mid chest', pct: 45 }, { label: 'Lower chest', pct: 20 }, { label: 'Upper chest', pct: 15 }, { label: 'Triceps + shoulders', pct: 20 }],
    draw: (p) => { const barY = lerp(128, 66, p);
      return (<G>
        <Rect x={52} y={196} width={236} height={17} rx={8} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Line x1={86} y1={213} x2={86} y2={278} stroke={FRAME} strokeWidth={11} />
        <Line x1={256} y1={213} x2={256} y2={278} stroke={FRAME} strokeWidth={11} />
        <Line x1={74} y1={196} x2={74} y2={92} stroke={FRAME} strokeWidth={10} />
        <Limb a={[226, 188]} b={[272, 224]} w={19} /><Limb a={[272, 224]} b={[274, 276]} w={15} c={SKIN_D} />
        <Limb a={[214, 196]} b={[254, 236]} w={17} c={SKIN_D} /><Limb a={[254, 236]} b={[252, 276]} w={14} c={SKIN_D} />
        <Path d="M96 196 L238 196 L238 172 Q170 158 104 172 Z" fill={SKIN} />
        <Head x={88} y={182} r={16} />
        <Glow cx={140} cy={176} rx={26} ry={12} p={1 - p} />
        <Limb a={[138, 178]} b={[128, (178 + barY) / 2 + 16]} w={16} />
        <Limb a={[128, (178 + barY) / 2 + 16]} b={[136, barY + 4]} w={14} c={SKIN_D} />
        <Line x1={44} y1={barY} x2={232} y2={barY} stroke={FRAME_L} strokeWidth={7} strokeLinecap="round" />
        <Circle cx={58} cy={barY} r={30} fill={PAD} stroke={FRAME_L} strokeWidth={3} />
        <Circle cx={58} cy={barY} r={19} fill="none" stroke={FRAME} strokeWidth={3} />
        <Circle cx={218} cy={barY} r={30} fill={PAD} stroke={FRAME_L} strokeWidth={3} opacity={0.55} />
        <Label x={180} y={34} t="BARBELL · BENCH" />
      </G>); },
  },
  'incline-db': {
    caption: 'Bench at 30 degrees — press dumbbells up over your upper chest, lower slow to ear level.',
    target: 'Upper chest',
    focus: [{ label: 'Upper chest', pct: 55 }, { label: 'Mid chest', pct: 15 }, { label: 'Front shoulders', pct: 18 }, { label: 'Triceps', pct: 12 }],
    draw: (p) => { const dy = lerp(112, 52, p), dx = lerp(96, 128, p);
      return (<G>
        <Path d="M70 262 L196 140" stroke={PAD} strokeWidth={22} strokeLinecap="round" />
        <Path d="M70 262 L196 140" stroke={FRAME} strokeWidth={22} strokeLinecap="round" opacity={0.35} />
        <Rect x={52} y={254} width={86} height={16} rx={8} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Line x1={214} y1={196} x2={214} y2={278} stroke={FRAME} strokeWidth={11} />
        <Limb a={[118, 228]} b={[168, 250]} w={19} /><Limb a={[168, 250]} b={[172, 280]} w={15} c={SKIN_D} />
        <Path d="M96 238 L206 132 L228 154 L124 256 Z" fill={SKIN} />
        <Head x={222} y={128} r={16} />
        <Glow cx={182} cy={158} rx={24} ry={12} p={1 - p} rot={-42} />
        <Limb a={[188, 152]} b={[dx + 34, dy + 44]} w={16} />
        <Limb a={[dx + 34, dy + 44]} b={[dx + 22, dy + 12]} w={14} c={SKIN_D} />
        <G><Rect x={dx - 4} y={dy - 16} width={17} height={38} rx={5} fill={PAD} stroke={FRAME_L} strokeWidth={2.5} />
          <Rect x={dx + 30} y={dy - 16} width={17} height={38} rx={5} fill={PAD} stroke={FRAME_L} strokeWidth={2.5} />
          <Line x1={dx + 10} y1={dy + 3} x2={dx + 34} y2={dy + 3} stroke={FRAME_L} strokeWidth={7} /></G>
        <Label x={180} y={26} t="INCLINE BENCH · DUMBBELLS" />
      </G>); },
  },
  'chest-press': {
    caption: 'Seat so handles sit at chest height — press forward, squeeze, return slow.',
    target: 'Chest',
    focus: [{ label: 'Mid chest', pct: 45 }, { label: 'Lower chest', pct: 20 }, { label: 'Upper chest', pct: 15 }, { label: 'Triceps + shoulders', pct: 20 }],
    draw: (p) => { const hx = lerp(196, 272, p);
      return (<G>
        <Stack x={300} y={110} h={150} />
        <Rect x={96} y={70} width={34} height={140} rx={14} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Rect x={92} y={206} width={96} height={17} rx={8} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Line x1={140} y1={223} x2={140} y2={276} stroke={FRAME} strokeWidth={12} />
        <Path d={`M300 92 Q ${hx + 26} 84 ${hx} 128`} fill="none" stroke={FRAME} strokeWidth={11} />
        <Limb a={[158, 210]} b={[206, 238]} w={19} /><Limb a={[206, 238]} b={[208, 278]} w={15} c={SKIN_D} />
        <Torso x={150} y={138} w={58} h={106} /><Head x={150} y={66} />
        <Glow cx={166} cy={118} rx={17} ry={19} p={p} />
        <Limb a={[166, 110]} b={[hx - 26, 128]} w={16} /><Limb a={[hx - 26, 128]} b={[hx, 128]} w={14} c={SKIN_D} />
        <Line x1={hx} y1={104} x2={hx} y2={152} stroke={FRAME_L} strokeWidth={9} strokeLinecap="round" />
        <Label x={180} y={30} t="CHEST PRESS MACHINE" />
      </G>); },
  },
  dips: {
    caption: 'Grip the parallel bars, lean chest forward, lower slow, press up through palms.',
    target: 'Chest + triceps',
    focus: [{ label: 'Lower chest', pct: 45 }, { label: 'Triceps', pct: 35 }, { label: 'Front shoulders', pct: 20 }],
    draw: (p) => { const by = lerp(0, 44, p);
      return (<G>
        <Line x1={104} y1={150} x2={104} y2={280} stroke={FRAME} strokeWidth={12} />
        <Line x1={256} y1={150} x2={256} y2={280} stroke={FRAME} strokeWidth={12} />
        <Line x1={88} y1={150} x2={150} y2={150} stroke={FRAME_L} strokeWidth={10} strokeLinecap="round" />
        <Line x1={210} y1={150} x2={272} y2={150} stroke={FRAME_L} strokeWidth={10} strokeLinecap="round" />
        <G transform={`translate(0 ${by})`}>
          <Limb a={[168, 196]} b={[158, 246]} w={18} /><Limb a={[158, 246]} b={[184, 268]} w={14} c={SKIN_D} />
          <Limb a={[194, 196]} b={[202, 246]} w={18} /><Limb a={[202, 246]} b={[228, 264]} w={14} c={SKIN_D} />
          <Torso x={180} y={146} w={64} h={100} rot={8} /><Head x={188} y={76} />
          <Glow cx={168} cy={126} rx={17} ry={13} p={p} rot={-16} /><Glow cx={198} cy={126} rx={17} ry={13} p={p} rot={16} />
          <Glow cx={140} cy={140} rx={10} ry={20} p={p} rot={24} /><Glow cx={224} cy={140} rx={10} ry={20} p={p} rot={-24} />
        </G>
        <Limb a={[152, 112 + by]} b={[128, 132 + by * 0.4]} w={16} /><Limb a={[128, 132 + by * 0.4]} b={[122, 150]} w={14} c={SKIN_D} />
        <Limb a={[212, 112 + by]} b={[234, 132 + by * 0.4]} w={16} /><Limb a={[234, 132 + by * 0.4]} b={[240, 150]} w={14} c={SKIN_D} />
        <Label x={180} y={30} t="PARALLEL BARS" />
      </G>); },
  },
  'lat-pull': {
    caption: 'Wide grip on the bar — pull it down to your upper chest, elbows down, squeeze your back.',
    target: 'Back (lats)',
    focus: [{ label: 'Upper lats', pct: 40 }, { label: 'Lower lats', pct: 25 }, { label: 'Mid-back', pct: 20 }, { label: 'Biceps', pct: 15 }],
    draw: (p) => { const barY = lerp(58, 122, p);
      return (<G>
        <Rect x={158} y={18} width={44} height={26} rx={8} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Line x1={180} y1={44} x2={180} y2={barY} stroke={CABLE} strokeWidth={3} />
        <Stack x={306} y={120} h={140} />
        <Rect x={124} y={216} width={112} height={17} rx={8} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Line x1={180} y1={233} x2={180} y2={276} stroke={FRAME} strokeWidth={12} />
        <Rect x={132} y={196} width={96} height={15} rx={7} fill={PAD} stroke={FRAME_L} strokeWidth={2} />
        <Limb a={[156, 218]} b={[128, 244]} w={18} /><Limb a={[128, 244]} b={[126, 278]} w={14} c={SKIN_D} />
        <Limb a={[204, 218]} b={[232, 244]} w={18} /><Limb a={[232, 244]} b={[234, 278]} w={14} c={SKIN_D} />
        <Torso x={180} y={162} w={66} h={96} /><Head x={180} y={100} />
        <Path d="M150 126 Q132 168 152 202 L168 202 Q158 162 164 130 Z" fill={MUSCLE} opacity={0.45 + 0.5 * p} />
        <Path d="M210 126 Q228 168 208 202 L192 202 Q202 162 196 130 Z" fill={MUSCLE} opacity={0.45 + 0.5 * p} />
        <Limb a={[152, 128]} b={[112, barY + 6]} w={16} /><Limb a={[208, 128]} b={[248, barY + 6]} w={16} />
        <Path d={`M84 ${barY + 14} Q180 ${barY - 12} 276 ${barY + 14}`} fill="none" stroke={FRAME_L} strokeWidth={8} strokeLinecap="round" />
        <Label x={180} y={14} t="LAT PULLDOWN" /><Label x={180} y={192} t="" />
      </G>); },
  },
  row: {
    caption: 'Chest tall on the seat — pull the handle to your stomach, squeeze shoulder blades.',
    target: 'Back',
    focus: [{ label: 'Mid-back', pct: 35 }, { label: 'Upper lats', pct: 25 }, { label: 'Lower lats', pct: 20 }, { label: 'Rear shoulders + biceps', pct: 20 }],
    draw: (p) => { const hx = lerp(268, 196, p), lean = lerp(10, -4, p);
      return (<G>
        <Stack x={306} y={130} h={130} />
        <Rect x={70} y={222} width={170} height={16} rx={8} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Line x1={110} y1={238} x2={110} y2={278} stroke={FRAME} strokeWidth={11} />
        <Rect x={238} y={196} width={16} height={66} rx={7} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Line x1={314} y1={176} x2={hx} y2={168} stroke={CABLE} strokeWidth={3} />
        <Limb a={[146, 222]} b={[216, 226]} w={19} /><Limb a={[216, 226]} b={[240, 262]} w={15} c={SKIN_D} />
        <G transform={`rotate(${lean} 146 214)`}>
          <Torso x={140} y={158} w={58} h={104} /><Head x={140} y={88} />
          <Glow cx={124} cy={140} rx={14} ry={26} p={p} />
        </G>
        <Limb a={[158, 126]} b={[hx - 24, 156]} w={16} /><Limb a={[hx - 24, 156]} b={[hx, 168]} w={14} c={SKIN_D} />
        <Line x1={hx} y1={148} x2={hx} y2={188} stroke={FRAME_L} strokeWidth={9} strokeLinecap="round" />
        <Label x={180} y={34} t="SEATED CABLE ROW" />
      </G>); },
  },
  pushdown: {
    caption: 'Elbows pinned to your sides — push the rope down until arms are straight, squeeze triceps.',
    target: 'Triceps',
    focus: [{ label: 'Triceps (outer head)', pct: 45 }, { label: 'Triceps (inner head)', pct: 35 }, { label: 'Triceps (long head)', pct: 20 }],
    draw: (p) => { const hy = lerp(128, 196, p), hx = lerp(216, 228, p);
      return (<G>
        <Rect x={262} y={30} width={34} height={252} rx={9} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Circle cx={262} cy={62} r={12} fill="none" stroke={FRAME_L} strokeWidth={5} />
        <Stack x={308} y={140} h={120} />
        <Line x1={262} y1={62} x2={hx} y2={hy} stroke={CABLE} strokeWidth={3} />
        <Limb a={[168, 198]} b={[150, 240]} w={18} /><Limb a={[150, 240]} b={[146, 280]} w={14} c={SKIN_D} />
        <Limb a={[194, 198]} b={[210, 238]} w={18} /><Limb a={[210, 238]} b={[222, 276]} w={14} c={SKIN_D} />
        <Torso x={180} y={140} w={64} h={108} /><Head x={180} y={68} />
        <Glow cx={146} cy={128} rx={11} ry={24} p={p} rot={14} /><Glow cx={214} cy={128} rx={11} ry={24} p={p} rot={-14} />
        <Limb a={[152, 108]} b={[146, 152]} w={16} /><Limb a={[146, 152]} b={[hx - 12, hy]} w={14} c={SKIN_D} />
        <Limb a={[208, 108]} b={[214, 152]} w={16} /><Limb a={[214, 152]} b={[hx + 10, hy]} w={14} c={SKIN_D} />
        <Path d={`M${hx - 16} ${hy} Q${hx} ${hy + 22} ${hx + 16} ${hy}`} fill="none" stroke={FRAME_L} strokeWidth={8} strokeLinecap="round" />
        <Label x={180} y={26} t="CABLE TOWER · ROPE" />
      </G>); },
  },
  'leg-press': {
    caption: 'Feet high on the plate — push the sled away, knees soft at the top, never lock out hard.',
    target: 'Legs',
    focus: [{ label: 'Quads (front thigh)', pct: 55 }, { label: 'Glutes', pct: 25 }, { label: 'Hamstrings', pct: 12 }, { label: 'Calves', pct: 8 }],
    draw: (p) => { const sx = lerp(238, 292, p), sy = lerp(128, 92, p);
      return (<G>
        <Path d="M84 268 L318 84" stroke={FRAME} strokeWidth={10} strokeLinecap="round" opacity={0.7} />
        <Rect x={52} y={196} width={96} height={20} rx={9} fill={PAD} stroke={FRAME} strokeWidth={2} transform="rotate(-24 100 206)" />
        <Rect x={40} y={120} width={26} height={96} rx={12} fill={PAD} stroke={FRAME} strokeWidth={2} transform="rotate(18 53 168)" />
        <G transform={`translate(${sx} ${sy}) rotate(-38)`}>
          <Rect x={-14} y={-72} width={28} height={144} rx={10} fill={PAD} stroke={FRAME_L} strokeWidth={3} />
          <Circle cx={0} cy={-88} r={24} fill={PAD} stroke={FRAME_L} strokeWidth={3} />
        </G>
        <Torso x={104} y={168} w={56} h={92} rot={24} /><Head x={76} y={104} />
        <Limb a={[126, 204]} b={[lerp(176, 208, p), lerp(186, 158, p)]} w={21} />
        <Limb a={[lerp(176, 208, p), lerp(186, 158, p)]} b={[sx - 22, sy + 26]} w={16} c={SKIN_D} />
        <Limb a={[116, 216]} b={[lerp(160, 192, p), lerp(210, 186, p)]} w={19} c={SKIN_D} />
        <Limb a={[lerp(160, 192, p), lerp(210, 186, p)]} b={[sx - 34, sy + 52]} w={15} c={SKIN_D} />
        <Glow cx={lerp(152, 176, p)} cy={lerp(196, 180, p)} rx={26} ry={13} p={p} rot={-24} />
        <Label x={180} y={30} t="LEG PRESS SLED" />
      </G>); },
  },
  curl: {
    caption: 'Elbows at your sides — curl dumbbells up, squeeze biceps, lower slow.',
    target: 'Biceps',
    focus: [{ label: 'Biceps', pct: 70 }, { label: 'Forearms', pct: 20 }, { label: 'Front shoulders', pct: 10 }],
    draw: (p) => { const hy = lerp(196, 118, p), hx = lerp(128, 142, p);
      return (<G>
        <Limb a={[168, 198]} b={[158, 240]} w={18} /><Limb a={[158, 240]} b={[156, 280]} w={14} c={SKIN_D} />
        <Limb a={[194, 198]} b={[204, 240]} w={18} /><Limb a={[204, 240]} b={[206, 280]} w={14} c={SKIN_D} />
        <Torso x={180} y={140} w={64} h={108} /><Head x={180} y={68} />
        <Glow cx={144} cy={128} rx={12} ry={22} p={p} rot={10} /><Glow cx={216} cy={128} rx={12} ry={22} p={p} rot={-10} />
        <Limb a={[152, 108]} b={[142, 154]} w={16} /><Limb a={[142, 154]} b={[hx, hy]} w={14} c={SKIN_D} />
        <Limb a={[208, 108]} b={[218, 154]} w={16} /><Limb a={[218, 154]} b={[360 - hx, hy]} w={14} c={SKIN_D} />
        {[hx, 360 - hx].map((x, i) => (<G key={i}>
          <Rect x={x - 24} y={hy - 13} width={15} height={30} rx={5} fill={PAD} stroke={FRAME_L} strokeWidth={2.5} />
          <Rect x={x + 9} y={hy - 13} width={15} height={30} rx={5} fill={PAD} stroke={FRAME_L} strokeWidth={2.5} />
          <Line x1={x - 10} y1={hy + 2} x2={x + 10} y2={hy + 2} stroke={FRAME_L} strokeWidth={7} /></G>))}
        <Label x={180} y={28} t="DUMBBELL CURL" />
      </G>); },
  },
  ohp: {
    caption: 'Bar at chin height — press straight overhead, ribs down, glutes tight.',
    target: 'Shoulders',
    focus: [{ label: 'Front shoulders', pct: 45 }, { label: 'Side shoulders', pct: 25 }, { label: 'Triceps', pct: 20 }, { label: 'Upper chest', pct: 10 }],
    draw: (p) => { const barY = lerp(104, 38, p);
      return (<G>
        <Limb a={[168, 200]} b={[160, 242]} w={18} /><Limb a={[160, 242]} b={[158, 280]} w={14} c={SKIN_D} />
        <Limb a={[194, 200]} b={[202, 242]} w={18} /><Limb a={[202, 242]} b={[204, 280]} w={14} c={SKIN_D} />
        <Torso x={180} y={144} w={64} h={106} /><Head x={180} y={74} />
        <Glow cx={146} cy={110} rx={15} ry={15} p={p} /><Glow cx={214} cy={110} rx={15} ry={15} p={p} />
        <Limb a={[152, 112]} b={[lerp(126, 138, p), lerp(140, 84, p)]} w={16} />
        <Limb a={[lerp(126, 138, p), lerp(140, 84, p)]} b={[132, barY + 4]} w={14} c={SKIN_D} />
        <Limb a={[208, 112]} b={[lerp(234, 222, p), lerp(140, 84, p)]} w={16} />
        <Limb a={[lerp(234, 222, p), lerp(140, 84, p)]} b={[228, barY + 4]} w={14} c={SKIN_D} />
        <Line x1={62} y1={barY} x2={298} y2={barY} stroke={FRAME_L} strokeWidth={7} strokeLinecap="round" />
        <Circle cx={76} cy={barY} r={24} fill={PAD} stroke={FRAME_L} strokeWidth={3} />
        <Circle cx={284} cy={barY} r={24} fill={PAD} stroke={FRAME_L} strokeWidth={3} />
        <Label x={180} y={16} t="OVERHEAD PRESS" />
      </G>); },
  },
  lateral: {
    caption: 'Slight elbow bend — raise dumbbells out to shoulder height like wings, lower slow.',
    target: 'Side shoulders',
    focus: [{ label: 'Side shoulders', pct: 70 }, { label: 'Front shoulders', pct: 15 }, { label: 'Upper traps', pct: 15 }],
    draw: (p) => { const hx = lerp(124, 66, p), hy = lerp(200, 112, p);
      return (<G>
        <Limb a={[168, 198]} b={[160, 240]} w={18} /><Limb a={[160, 240]} b={[158, 280]} w={14} c={SKIN_D} />
        <Limb a={[194, 198]} b={[202, 240]} w={18} /><Limb a={[202, 240]} b={[204, 280]} w={14} c={SKIN_D} />
        <Torso x={180} y={140} w={64} h={108} /><Head x={180} y={68} />
        <Glow cx={144} cy={108} rx={16} ry={16} p={p} /><Glow cx={216} cy={108} rx={16} ry={16} p={p} />
        <Limb a={[152, 108]} b={[hx, hy]} w={16} /><Limb a={[208, 108]} b={[360 - hx, hy]} w={16} />
        {[hx, 360 - hx].map((x, i) => (<G key={i}>
          <Rect x={x - 22} y={hy - 12} width={14} height={28} rx={5} fill={PAD} stroke={FRAME_L} strokeWidth={2.5} />
          <Rect x={x + 8} y={hy - 12} width={14} height={28} rx={5} fill={PAD} stroke={FRAME_L} strokeWidth={2.5} /></G>))}
        <Label x={180} y={28} t="LATERAL RAISE" />
      </G>); },
  },
  deadlift: {
    caption: 'Hips back, flat back — push the floor away and stand tall with the bar close to your legs.',
    target: 'Glutes + back',
    focus: [{ label: 'Glutes', pct: 35 }, { label: 'Hamstrings', pct: 30 }, { label: 'Lower back', pct: 20 }, { label: 'Upper back + grip', pct: 15 }],
    draw: (p) => { const hipY = lerp(168, 138, p), barY = lerp(258, 196, p), lean = lerp(52, 6, p);
      return (<G>
        <Limb a={[150, hipY + 30]} b={[140, 232]} w={20} /><Limb a={[140, 232]} b={[142, 280]} w={15} c={SKIN_D} />
        <Limb a={[172, hipY + 32]} b={[168, 234]} w={18} c={SKIN_D} /><Limb a={[168, 234]} b={[170, 280]} w={14} c={SKIN_D} />
        <G transform={`rotate(${lean} 158 ${hipY + 26})`}>
          <Torso x={158} y={hipY - 22} w={58} h={100} /><Head x={158} y={hipY - 92} />
          <Glow cx={146} cy={hipY - 34} rx={13} ry={26} p={p} />
        </G>
        <Glow cx={142} cy={hipY + 34} rx={20} ry={15} p={p} />
        <Limb a={[lerp(196, 166, p), lerp(128, 104, p)]} b={[206, barY - 6]} w={15} />
        <Line x1={104} y1={barY} x2={308} y2={barY} stroke={FRAME_L} strokeWidth={7} strokeLinecap="round" />
        <Circle cx={122} cy={barY} r={27} fill={PAD} stroke={FRAME_L} strokeWidth={3} />
        <Circle cx={290} cy={barY} r={27} fill={PAD} stroke={FRAME_L} strokeWidth={3} opacity={0.6} />
        <Label x={180} y={28} t="ROMANIAN DEADLIFT" />
      </G>); },
  },
  squat: {
    caption: 'Sit hips back like a chair, knees over toes, drive through heels to stand.',
    target: 'Legs + glutes',
    focus: [{ label: 'Quads (front thigh)', pct: 50 }, { label: 'Glutes', pct: 30 }, { label: 'Hamstrings', pct: 10 }, { label: 'Core', pct: 10 }],
    draw: (p) => { const hipY = lerp(150, 196, p), hipX = lerp(180, 150, p);
      return (<G>
        <Limb a={[hipX, hipY]} b={[206, lerp(214, 222, p)]} w={21} />
        <Limb a={[206, lerp(214, 222, p)]} b={[202, 280]} w={16} c={SKIN_D} />
        <Limb a={[hipX - 16, hipY + 4]} b={[178, lerp(218, 228, p)]} w={19} c={SKIN_D} />
        <Limb a={[178, lerp(218, 228, p)]} b={[172, 280]} w={15} c={SKIN_D} />
        <G transform={`rotate(${lerp(4, 26, p)} ${hipX} ${hipY})`}>
          <Torso x={hipX} y={hipY - 52} w={62} h={102} /><Head x={hipX} y={hipY - 122} />
        </G>
        <Glow cx={lerp(192, 184, p)} cy={lerp(184, 210, p)} rx={24} ry={13} p={p} rot={-30} />
        <Glow cx={hipX - 16} cy={hipY + 8} rx={19} ry={15} p={p} />
        <Limb a={[hipX + 22, hipY - 78]} b={[lerp(216, 252, p), lerp(150, 168, p)]} w={15} />
        <Label x={180} y={26} t="BODYWEIGHT SQUAT" />
      </G>); },
  },
  lunge: {
    caption: 'Long step forward, drop straight down, front knee over toes, push back up.',
    target: 'Legs + glutes',
    focus: [{ label: 'Quads (front thigh)', pct: 45 }, { label: 'Glutes', pct: 35 }, { label: 'Hamstrings', pct: 10 }, { label: 'Calves + core', pct: 10 }],
    draw: (p) => { const hipY = lerp(150, 186, p);
      return (<G>
        <Limb a={[176, hipY]} b={[232, lerp(208, 224, p)]} w={21} />
        <Limb a={[232, lerp(208, 224, p)]} b={[234, 280]} w={16} c={SKIN_D} />
        <Limb a={[164, hipY]} b={[116, lerp(212, 240, p)]} w={19} c={SKIN_D} />
        <Limb a={[116, lerp(212, 240, p)]} b={[92, 278]} w={15} c={SKIN_D} />
        <Torso x={172} y={hipY - 52} w={60} h={102} /><Head x={172} y={hipY - 122} />
        <Glow cx={206} cy={lerp(182, 206, p)} rx={23} ry={13} p={p} rot={-32} />
        <Limb a={[148, hipY - 78]} b={[132, hipY - 18]} w={15} />
        <Limb a={[196, hipY - 78]} b={[214, hipY - 18]} w={15} />
        {[132, 214].map((x, i) => (<G key={i}>
          <Rect x={x - 20} y={hipY - 30} width={13} height={26} rx={5} fill={PAD} stroke={FRAME_L} strokeWidth={2.5} />
          <Rect x={x + 7} y={hipY - 30} width={13} height={26} rx={5} fill={PAD} stroke={FRAME_L} strokeWidth={2.5} /></G>))}
        <Label x={180} y={24} t="WALKING LUNGE" />
      </G>); },
  },
  bridge: {
    caption: 'Lie on your back, push through heels, lift hips and squeeze glutes at the top.',
    target: 'Glutes',
    focus: [{ label: 'Glutes', pct: 65 }, { label: 'Hamstrings', pct: 20 }, { label: 'Core', pct: 15 }],
    draw: (p) => { const hipY = lerp(246, 196, p);
      return (<G>
        <Rect x={30} y={262} width={300} height={14} rx={7} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Path d={`M58 252 L150 ${hipY + 6} L238 252 L238 236 L156 ${hipY - 16} L70 238 Z`} fill={SKIN} />
        <Head x={52} y={240} r={16} />
        <Limb a={[238, 246]} b={[262, 198]} w={20} /><Limb a={[262, 198]} b={[268, 258]} w={16} c={SKIN_D} />
        <Glow cx={152} cy={hipY} rx={27} ry={16} p={p} />
        <Limb a={[84, 244]} b={[118, 258]} w={14} c={SKIN_D} />
        <Label x={180} y={120} t="GLUTE BRIDGE" />
      </G>); },
  },
  'hip-thrust': {
    caption: 'Upper back on the bench, bar on hips — drive hips up, chin tucked, squeeze glutes.',
    target: 'Glutes',
    focus: [{ label: 'Glutes', pct: 70 }, { label: 'Hamstrings', pct: 15 }, { label: 'Quads', pct: 15 }],
    draw: (p) => { const hipY = lerp(222, 176, p);
      return (<G>
        <Rect x={36} y={168} width={104} height={18} rx={8} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Line x1={60} y1={186} x2={60} y2={278} stroke={FRAME} strokeWidth={11} />
        <Line x1={118} y1={186} x2={118} y2={278} stroke={FRAME} strokeWidth={11} />
        <Path d={`M104 176 L196 ${hipY} L196 ${hipY + 24} L116 196 Z`} fill={SKIN} />
        <Head x={92} y={150} r={16} />
        <Limb a={[196, hipY + 10]} b={[252, lerp(226, 212, p)]} w={21} />
        <Limb a={[252, lerp(226, 212, p)]} b={[256, 278]} w={16} c={SKIN_D} />
        <Glow cx={188} cy={hipY + 8} rx={26} ry={16} p={p} />
        <Line x1={140} y1={hipY - 8} x2={262} y2={hipY - 8} stroke={FRAME_L} strokeWidth={7} strokeLinecap="round" />
        <Circle cx={156} cy={hipY - 8} r={25} fill={PAD} stroke={FRAME_L} strokeWidth={3} />
        <Circle cx={248} cy={hipY - 8} r={25} fill={PAD} stroke={FRAME_L} strokeWidth={3} opacity={0.6} />
        <Label x={180} y={80} t="HIP THRUST · BENCH + BAR" />
      </G>); },
  },
  'wall-push': {
    caption: 'Hands on the wall at shoulder height — lean in slow, push away strong.',
    target: 'Chest',
    focus: [{ label: 'Mid chest', pct: 45 }, { label: 'Lower chest', pct: 15 }, { label: 'Triceps', pct: 25 }, { label: 'Front shoulders', pct: 15 }],
    draw: (p) => { const lean = lerp(14, 30, p);
      return (<G>
        <Rect x={292} y={30} width={30} height={252} rx={8} fill={PAD} stroke={FRAME} strokeWidth={2} />
        {[70, 120, 170, 220].map((y) => <Line key={y} x1={292} y1={y} x2={322} y2={y} stroke={FRAME} strokeWidth={3} />)}
        <G transform={`rotate(${lean} 150 280)`}>
          <Limb a={[150, 196]} b={[146, 240]} w={18} /><Limb a={[146, 240]} b={[146, 280]} w={14} c={SKIN_D} />
          <Limb a={[172, 196]} b={[172, 240]} w={18} /><Limb a={[172, 240]} b={[172, 280]} w={14} c={SKIN_D} />
          <Torso x={160} y={140} w={62} h={108} /><Head x={160} y={68} />
          <Glow cx={176} cy={120} rx={16} ry={18} p={p} />
        </G>
        <Limb a={[lerp(196, 216, p), lerp(108, 118, p)]} b={[292, 118]} w={16} />
        <Limb a={[lerp(190, 208, p), lerp(132, 140, p)]} b={[292, 152]} w={14} c={SKIN_D} />
        <Label x={160} y={28} t="WALL PUSH-UPS" /><Label x={307} y={20} t="WALL" />
      </G>); },
  },
  march: {
    caption: 'Stand tall, lift knees to hip height, swing opposite arm — steady easy pace.',
    target: 'Legs + heart',
    focus: [{ label: 'Hip flexors', pct: 35 }, { label: 'Quads', pct: 25 }, { label: 'Calves', pct: 20 }, { label: 'Core', pct: 20 }],
    draw: (p) => { const k = Math.sin(p * Math.PI);
      return (<G>
        <Limb a={[168, 196]} b={[196, 196 - 52 * k]} w={20} />
        <Limb a={[196, 196 - 52 * k]} b={[206, 196 - 52 * k + 44]} w={15} c={SKIN_D} />
        <Limb a={[192, 196]} b={[198, 240]} w={18} c={SKIN_D} /><Limb a={[198, 240]} b={[198, 280]} w={14} c={SKIN_D} />
        <Torso x={180} y={140} w={64} h={108} /><Head x={180} y={68} />
        <Glow cx={188} cy={178} rx={17} ry={13} p={k} />
        <Limb a={[152, 108]} b={[124, 140 - 26 * k]} w={15} />
        <Limb a={[208, 108]} b={[232, 146]} w={15} />
        <Label x={180} y={28} t="MARCH IN PLACE" />
      </G>); },
  },
  plank: {
    caption: 'Forearms down, body one straight line, glutes tight — breathe steady.',
    target: 'Core',
    focus: [{ label: 'Core (abs)', pct: 55 }, { label: 'Obliques (side core)', pct: 20 }, { label: 'Shoulders', pct: 15 }, { label: 'Glutes', pct: 10 }],
    draw: (p) => { const sag = Math.sin(p * Math.PI) * 4;
      return (<G>
        <Rect x={24} y={258} width={312} height={14} rx={7} fill={PAD} stroke={FRAME} strokeWidth={2} />
        <Path d={`M86 ${196 + sag} L268 ${222 + sag} L268 ${242 + sag} L96 222 Z`} fill={SKIN} />
        <Head x={76} y={188 + sag} r={16} />
        <Limb a={[96, 210 + sag]} b={[92, 254]} w={16} /><Limb a={[92, 254]} b={[132, 254]} w={13} c={SKIN_D} />
        <Limb a={[262, 232 + sag]} b={[304, 256]} w={17} c={SKIN_D} />
        <Glow cx={168} cy={222 + sag} rx={34} ry={13} p={0.7} rot={6} />
        <Label x={180} y={130} t="PLANK" />
      </G>); },
  },
};


// Muscle-focus breakdown drawn INSIDE the scene card: which part of the
// muscle does most work (upper vs lower chest, upper vs lower lats...).
// Percentages are estimated share of effort for a beginner, not a lab
// measurement — they always add up to 100.
function FocusPanel({ focus }: { focus: MuscleFocus[] }) {
  const top = 292, rowH = 17;
  return (
    <G>
      <Rect x={10} y={top} width={340} height={26 + focus.length * rowH} rx={12}
        fill="#17171B" stroke="#2C2C33" strokeWidth={1.5} />
      <SvgText x={22} y={top + 18} fill="#FFFFFF" fontSize={10.5} fontWeight="800" letterSpacing={1.6}>
        MUSCLE FOCUS %</SvgText>
      <SvgText x={338} y={top + 18} fill="#8E8E96" fontSize={9} fontWeight="700" textAnchor="end">
        est. share of effort</SvgText>
      {focus.map((f, i) => {
        const y = top + 30 + i * rowH;
        const main = i === 0;
        return (
          <G key={f.label}>
            <SvgText x={22} y={y + 9} fill={main ? '#FF7A00' : '#C9C9CF'} fontSize={10.5}
              fontWeight={main ? '800' : '600'}>{f.label}</SvgText>
            <Rect x={196} y={y} width={104} height={9} rx={4.5} fill="#2C2C33" />
            <Rect x={196} y={y} width={Math.max(9, (104 * f.pct) / 100)} height={9} rx={4.5}
              fill={main ? MUSCLE : MUSCLE2} opacity={main ? 1 : 0.55} />
            <SvgText x={338} y={y + 9} fill="#FFFFFF" fontSize={11} fontWeight="800"
              textAnchor="end">{f.pct}%</SvgText>
          </G>);
      })}
    </G>);
}

export const SCENE_CAPTION = (id: string) => SCENES[id]?.caption || '';
export const SCENE_TARGET = (id: string) => SCENES[id]?.target || '';
export const SCENE_FOCUS = (id: string): MuscleFocus[] => SCENES[id]?.focus || [];

export function ExerciseScene({ id, name, height = 372 }: { id: string; name: string; height?: number }) {
  const [t, setT] = useState(0);
  useEffect(() => { const iv = setInterval(() => setT((v) => (v + 0.016) % 2), 40); return () => clearInterval(iv); }, []);
  const raw = t < 1 ? t : 2 - t;
  const p = raw * raw * (3 - 2 * raw);
  const scene = SCENES[id] || SCENES.squat;
  return (
    <View>
      <Svg width="100%" height={height} viewBox={`0 0 360 ${318 + scene.focus.length * 17}`}>
        <Rect x={0} y={0} width={360} height={318 + scene.focus.length * 17} rx={18} fill="#101013" />
        <Floor />
        {scene.draw(p)}
        <FocusPanel focus={scene.focus} />
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, paddingHorizontal: 4 }}>
        {['START', 'MID', 'END'].map((l, i) => (
          <Text key={l} style={{ color: Math.round(raw * 2) === i ? '#FFFFFF' : '#6E6E76',
            fontSize: 10, fontWeight: '800', letterSpacing: 2.4 }}>{l}</Text>))}
        <Text style={{ color: MUSCLE2, fontSize: 10, fontWeight: '800', letterSpacing: 1.6 }}>
          {scene.target.toUpperCase()} · HIGHLIGHTED</Text>
      </View>
      <Text style={{ color: '#C9C9CF', fontSize: 13.5, lineHeight: 19, marginTop: 6, paddingHorizontal: 4 }}>
        {name}: {scene.caption}</Text>
    </View>
  );
}

// Static anatomical card thumbnail (exercise list / library cards).
export function ExerciseThumb({ id, size = 76 }: { id: string; size?: number }) {
  const scene = SCENES[id] || SCENES.squat;
  return (
    <View style={{ width: size, height: size, borderRadius: 16, overflow: 'hidden', backgroundColor: '#101013' }}>
      <Svg width={size} height={size} viewBox="30 10 300 285">
        <Rect x={0} y={0} width={360} height={300} fill="#101013" />
        {scene.draw(0.72)}
      </Svg>
    </View>
  );
}

// Muscle filter body icon: front body, target muscle lit red/orange.
export function MuscleIcon({ muscle, active }: { muscle: string; active: boolean }) {
  const on = (m: string) => muscle === m || muscle === 'All';
  const col = (m: string) => (on(m) ? MUSCLE : '#3A3A42');
  return (
    <Svg width={30} height={44} viewBox="0 0 60 88">
      <Circle cx={30} cy={9} r={7} fill={active ? '#FFFFFF' : '#8E8E96'} />
      <Path d="M17 20 Q30 14 43 20 L40 46 L20 46 Z" fill="#2A2A30" />
      <Ellipse cx={24} cy={27} rx={7} ry={5.5} fill={col('Chest')} />
      <Ellipse cx={36} cy={27} rx={7} ry={5.5} fill={col('Chest')} />
      <Path d="M20 30 Q13 44 19 50 L24 46 Q21 38 23 31 Z" fill={col('Back')} opacity={0.9} />
      <Path d="M40 30 Q47 44 41 50 L36 46 Q39 38 37 31 Z" fill={col('Back')} opacity={0.9} />
      <Circle cx={14} cy={23} r={5.5} fill={col('Shoulders')} /><Circle cx={46} cy={23} r={5.5} fill={col('Shoulders')} />
      <Line x1={14} y1={27} x2={11} y2={46} stroke={col('Arms')} strokeWidth={6} strokeLinecap="round" />
      <Line x1={46} y1={27} x2={49} y2={46} stroke={col('Arms')} strokeWidth={6} strokeLinecap="round" />
      <Rect x={24} y={36} width={12} height={13} rx={3} fill={col('Core')} />
      <Line x1={24} y1={50} x2={22} y2={72} stroke={col('Legs')} strokeWidth={8} strokeLinecap="round" />
      <Line x1={36} y1={50} x2={38} y2={72} stroke={col('Legs')} strokeWidth={8} strokeLinecap="round" />
      <Ellipse cx={30} cy={50} rx={10} ry={5} fill={col('Glutes')} opacity={0.85} />
      <Line x1={22} y1={72} x2={21} y2={84} stroke="#3A3A42" strokeWidth={6} strokeLinecap="round" />
      <Line x1={38} y1={72} x2={39} y2={84} stroke="#3A3A42" strokeWidth={6} strokeLinecap="round" />
    </Svg>
  );
}
