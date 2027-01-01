// Flex/share card — Strava-style progress card for Instagram Stories.
// Draws a 1080x1920 story image on canvas (web) so the user can flex
// today's workout: day split, volume, streak and Forge Points earned.
// Sharing progress publicly is the anti-lonely loop: friends see it,
// reply, and the user sticks with the routine.
export type FlexData = {
  name: string; title: string; mins: number; sets: number;
  volume: number; pts: number; streak: number; dateLabel: string;
};

const LIME = '#B7FF00';

function draw(d: FlexData): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1920;
  const x = c.getContext('2d')!;
  x.fillStyle = '#050706'; x.fillRect(0, 0, 1080, 1920);
  // soft lime glow top (subtle, guide accent)
  const g = x.createRadialGradient(540, 120, 40, 540, 120, 720);
  g.addColorStop(0, 'rgba(183,255,0,0.16)'); g.addColorStop(1, 'rgba(183,255,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 1080, 900);
  const F = (w: number, s: number) => `${w} ${s}px Manrope, Arial, sans-serif`;
  x.textAlign = 'left';
  x.fillStyle = LIME; x.font = F(800, 44);
  x.fillText('GYMFORGE', 90, 170);
  x.fillStyle = '#9B9BA1'; x.font = F(600, 36);
  x.fillText(d.dateLabel.toUpperCase(), 90, 228);
  x.fillStyle = '#FFFFFF'; x.font = F(800, 118);
  const words = d.title.toUpperCase().split(' ');
  let line = '', ly = 430;
  for (const w of words) {
    if ((line + ' ' + w).trim().length > 12 && line) { x.fillText(line.trim(), 90, ly); ly += 128; line = w; }
    else line += ' ' + w;
  }
  if (line.trim()) { x.fillText(line.trim(), 90, ly); ly += 128; }
  x.fillStyle = LIME; x.fillRect(90, ly - 70, 180, 10);
  const stat = (label: string, value: string, yy: number, lime = false) => {
    x.fillStyle = '#9B9BA1'; x.font = F(700, 38); x.fillText(label, 90, yy);
    x.fillStyle = lime ? LIME : '#FFFFFF'; x.font = F(800, 104); x.fillText(value, 90, yy + 112);
  };
  let sy = ly + 90;
  stat('VOLUME LIFTED', `${d.volume.toLocaleString()} kg`, sy); sy += 250;
  stat('TIME · SETS', `${d.mins} min · ${d.sets}`, sy); sy += 250;
  stat('DAY STREAK', `${d.streak} day${d.streak === 1 ? '' : 's'}`, sy); sy += 250;
  stat('FORGE POINTS', `+${d.pts} pts`, sy, true);
  x.fillStyle = '#FFFFFF'; x.font = F(800, 52);
  x.fillText('Every rep moves you forward.', 90, 1760);
  x.fillStyle = '#9B9BA1'; x.font = F(600, 38);
  x.fillText(`${d.name} · trained with my circle on GymForge`, 90, 1824);
  return c;
}

async function toBlob(d: FlexData): Promise<Blob> {
  const canvas = draw(d);
  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('card failed'))), 'image/png'));
}

/** Download the story card as a PNG (post it to Instagram Stories). */
export async function downloadFlexCard(d: FlexData): Promise<void> {
  const blob = await toBlob(d);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'gymforge-flex.png'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Share via the device share sheet (Instagram etc.) when supported,
 *  otherwise fall back to downloading the card. Returns what happened. */
export async function shareFlexCard(d: FlexData): Promise<'shared' | 'downloaded'> {
  const blob = await toBlob(d);
  const file = new File([blob], 'gymforge-flex.png', { type: 'image/png' });
  const nav = navigator as any;
  if (nav.canShare && nav.canShare({ files: [file] })) {
    await nav.share({
      files: [file], title: 'GymForge',
      text: `${d.title} done — ${d.volume.toLocaleString()} kg volume, ${d.streak}-day streak. Every rep moves you forward.`,
    });
    return 'shared';
  }
  await downloadFlexCard(d);
  return 'downloaded';
}
