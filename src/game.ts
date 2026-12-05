// Reglas del juego: XP, niveles, combo, rangos y logros.

export const XP_PER_LEVEL = 300;
export const COMBO_WINDOW_MS = 3500; // si tardas más que esto entre decisiones, el combo se reinicia

export const levelOf = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1;
export const levelProgress = (xp: number) => (xp % XP_PER_LEVEL) / XP_PER_LEVEL;
export const xpToNext = (xp: number) => XP_PER_LEVEL - (xp % XP_PER_LEVEL);
export const xpGain = (combo: number) => 10 + Math.min(combo, 20);

const RANKS = [
  'Novato del Distrito',
  'Rastreador de Bytes',
  'Cazador de Píxeles',
  'Purgador de Neón',
  'Replicante del Orden',
  'Samurái de la Memoria',
  'Leyenda de Neo-Tokio',
];
export const rankOf = (level: number) => RANKS[Math.min(RANKS.length - 1, Math.floor((level - 1) / 2))];

export type SessionStats = {
  reviewed: number;
  kept: number;
  trashed: number;
  bytesTrashed: number;
  screenshotsTrashed: number;
  bestCombo: number;
  xpGained: number;
  startLevel: number;
};

export const emptySession = (xp: number): SessionStats => ({
  reviewed: 0,
  kept: 0,
  trashed: 0,
  bytesTrashed: 0,
  screenshotsTrashed: 0,
  bestCombo: 0,
  xpGained: 0,
  startLevel: levelOf(xp),
});

export type Achievement = { id: string; label: string };

export type Totals = { reviewed: number; bytesFreed: number };

export function checkAchievements(s: SessionStats, totals: Totals, unlocked: string[]): Achievement[] {
  const all: (Achievement & { ok: boolean })[] = [
    { id: 'first50', label: 'Primeras 50 decisiones', ok: totals.reviewed >= 50 },
    { id: 'rev1000', label: '1,000 revisadas', ok: totals.reviewed >= 1000 },
    { id: 'combo20', label: 'Combo ×20', ok: s.bestCombo >= 20 },
    { id: 'combo50', label: 'Combo ×50', ok: s.bestCombo >= 50 },
    { id: 'shots10', label: 'Cazador de capturas', ok: s.screenshotsTrashed >= 10 },
    { id: 'mb400', label: '400 MB en una partida', ok: s.bytesTrashed >= 400 * 1024 * 1024 },
    { id: 'gb1', label: '1 GB liberado', ok: totals.bytesFreed >= 1024 * 1024 * 1024 },
  ];
  return all.filter((a) => a.ok && !unlocked.includes(a.id)).map(({ id, label }) => ({ id, label }));
}

export const fmtMB = (bytes: number) => {
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
};

export const fmtDuration = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
