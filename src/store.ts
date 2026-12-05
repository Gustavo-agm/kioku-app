// Estado persistente: lo que ya se guardó (no vuelve a salir), la papelera y el progreso del jugador.
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Media = {
  id: string;
  uri: string;
  type: 'photo' | 'video';
  filename: string;
  duration: number;
  creationTime: number;
  size?: number; // bytes, se calcula al mostrarse
};

export type Profile = {
  xp: number;
  streak: number;
  lastPlayDay: string | null; // YYYY-MM-DD
  totalReviewed: number;
  bytesFreed: number;
  achievements: string[];
  speed: number;
  sound: boolean;
};

export type Saved = {
  kept: string[];
  trash: Media[];
  profile: Profile;
};

const KEY = 'kioku:v1';

export const defaultProfile: Profile = {
  xp: 0,
  streak: 0,
  lastPlayDay: null,
  totalReviewed: 0,
  bytesFreed: 0,
  achievements: [],
  speed: 1,
  sound: false,
};

export async function load(): Promise<Saved> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<Saved>;
      return {
        kept: s.kept ?? [],
        trash: s.trash ?? [],
        profile: { ...defaultProfile, ...(s.profile ?? {}) },
      };
    }
  } catch {}
  return { kept: [], trash: [], profile: { ...defaultProfile } };
}

let pending: ReturnType<typeof setTimeout> | null = null;
export function save(s: Saved) {
  // agrupa escrituras para no guardar en cada deslizamiento
  if (pending) clearTimeout(pending);
  pending = setTimeout(() => {
    AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
  }, 400);
}

const dayStr = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function touchStreak(p: Profile): Profile {
  const today = dayStr(new Date());
  if (p.lastPlayDay === today) return p;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const streak = p.lastPlayDay === dayStr(y) ? p.streak + 1 : 1;
  return { ...p, streak, lastPlayDay: today };
}
