import { useCallback, useEffect, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { ensurePermission, loadAll, shuffle, sizeOf, deleteForever, isScreenshot } from './media';
import { load, save, touchStreak, defaultProfile, type Media, type Profile } from './store';
import { COMBO_WINDOW_MS, checkAchievements, emptySession, levelOf, xpGain, type Achievement, type SessionStats } from './game';

type Phase = 'loading' | 'denied' | 'ready';
type HistoryItem = { media: Media; decision: 'keep' | 'trash'; gained: number; prevCombo: number };

export function useGame() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [loaded, setLoaded] = useState(0);
  const [queue, setQueue] = useState<Media[]>([]);
  const [kept, setKept] = useState<string[]>([]);
  const [trash, setTrash] = useState<Media[]>([]);
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [session, setSession] = useState<SessionStats>(emptySession(0));
  const [combo, setCombo] = useState(0);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [newAchievements, setNewAchievements] = useState<Achievement[]>([]);
  const lastAt = useRef(0);
  const history = useRef<HistoryItem[]>([]);
  const ready = useRef(false);

  // carga inicial
  const init = useCallback(async () => {
    setPhase('loading');
    const ok = await ensurePermission();
    if (!ok) return setPhase('denied');
    const saved = await load();
    const p = touchStreak(saved.profile);
    const all = await loadAll(setLoaded);
    const decided = new Set([...saved.kept, ...saved.trash.map((t) => t.id)]);
    setKept(saved.kept);
    setTrash(saved.trash);
    setProfile(p);
    setSession(emptySession(p.xp));
    setQueue(shuffle(all.filter((m) => !decided.has(m.id))));
    ready.current = true;
    setPhase('ready');
  }, []);

  useEffect(() => {
    init();
  }, [init]);

  // persistir
  useEffect(() => {
    if (ready.current) save({ kept, trash, profile });
  }, [kept, trash, profile]);

  // tamaño del elemento actual y del siguiente
  useEffect(() => {
    const targets = queue.slice(0, 2).filter((m) => m.size === undefined);
    if (!targets.length) return;
    let alive = true;
    Promise.all(targets.map(async (m) => [m.id, await sizeOf(m)] as const)).then((pairs) => {
      if (!alive) return;
      const map = new Map(pairs);
      setQueue((q) => q.map((m) => (map.has(m.id) ? { ...m, size: map.get(m.id)! } : m)));
    });
    return () => {
      alive = false;
    };
  }, [queue]);

  const current = queue[0];

  const decide = useCallback(
    (decision: 'keep' | 'trash') => {
      const m = queue[0];
      if (!m) return;
      const now = Date.now();
      const nextCombo = now - lastAt.current <= COMBO_WINDOW_MS ? combo + 1 : 1;
      lastAt.current = now;
      const gained = xpGain(nextCombo);
      history.current.push({ media: m, decision, gained, prevCombo: combo });
      if (history.current.length > 30) history.current.shift();

      const before = levelOf(profile.xp);
      const after = levelOf(profile.xp + gained);
      if (after > before) {
        setLevelUp(after);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setTimeout(() => setLevelUp(null), 1800);
      } else {
        Haptics.impactAsync(decision === 'trash' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }

      setCombo(nextCombo);
      setQueue((q) => q.slice(1));
      if (decision === 'keep') setKept((k) => [...k, m.id]);
      else setTrash((t) => [m, ...t]);
      setProfile((p) => ({ ...p, xp: p.xp + gained, totalReviewed: p.totalReviewed + 1 }));
      setSession((s) => ({
        ...s,
        reviewed: s.reviewed + 1,
        kept: s.kept + (decision === 'keep' ? 1 : 0),
        trashed: s.trashed + (decision === 'trash' ? 1 : 0),
        bytesTrashed: s.bytesTrashed + (decision === 'trash' ? m.size ?? 0 : 0),
        screenshotsTrashed: s.screenshotsTrashed + (decision === 'trash' && isScreenshot(m) ? 1 : 0),
        bestCombo: Math.max(s.bestCombo, nextCombo),
        xpGained: s.xpGained + gained,
      }));
    },
    [queue, combo, profile.xp],
  );

  const undo = useCallback(() => {
    const h = history.current.pop();
    if (!h) return;
    const { media: m, decision, gained, prevCombo } = h;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
    setQueue((q) => [m, ...q]);
    if (decision === 'keep') setKept((k) => k.filter((id) => id !== m.id));
    else setTrash((t) => t.filter((x) => x.id !== m.id));
    setCombo(prevCombo);
    lastAt.current = 0;
    setProfile((p) => ({ ...p, xp: Math.max(0, p.xp - gained), totalReviewed: Math.max(0, p.totalReviewed - 1) }));
    setSession((s) => ({
      ...s,
      reviewed: Math.max(0, s.reviewed - 1),
      kept: s.kept - (decision === 'keep' ? 1 : 0),
      trashed: s.trashed - (decision === 'trash' ? 1 : 0),
      bytesTrashed: Math.max(0, s.bytesTrashed - (decision === 'trash' ? m.size ?? 0 : 0)),
      screenshotsTrashed: Math.max(0, s.screenshotsTrashed - (decision === 'trash' && isScreenshot(m) ? 1 : 0)),
      xpGained: Math.max(0, s.xpGained - gained),
    }));
  }, []);

  // devolver a la revisión en una posición al azar
  const reinsert = (items: Media[]) =>
    setQueue((q) => {
      const out = q.slice();
      for (const m of items) out.splice(1 + Math.floor(Math.random() * Math.max(1, out.length)), 0, m);
      return out;
    });

  const restore = useCallback(
    (id: string) => {
      const m = trash.find((x) => x.id === id);
      if (!m) return;
      reinsert([m]);
      setTrash((t) => t.filter((x) => x.id !== id));
      history.current = history.current.filter((h) => h.media.id !== id);
    },
    [trash],
  );

  const restoreAll = useCallback(() => {
    reinsert(trash);
    setTrash([]);
    history.current = history.current.filter((h) => h.decision !== 'trash');
  }, [trash]);

  /** Borra de verdad. Android muestra su diálogo; si el usuario cancela, no pasa nada. */
  const emptyTrash = useCallback(async () => {
    if (!trash.length) return false;
    const ok = await deleteForever(trash.map((t) => t.id));
    if (ok) {
      const freed = trash.reduce((a, t) => a + (t.size ?? 0), 0);
      const ids = new Set(trash.map((t) => t.id));
      history.current = history.current.filter((h) => !ids.has(h.media.id));
      setTrash([]);
      setProfile((p) => ({ ...p, bytesFreed: p.bytesFreed + freed }));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    return ok;
  }, [trash]);

  const finishSession = useCallback(() => {
    const got = checkAchievements(session, { reviewed: profile.totalReviewed, bytesFreed: profile.bytesFreed }, profile.achievements);
    setNewAchievements(got);
    if (got.length) setProfile((p) => ({ ...p, achievements: [...p.achievements, ...got.map((a) => a.id)] }));
    setCombo(0);
  }, [session, profile]);

  const newSession = useCallback(() => {
    setSession(emptySession(profile.xp));
    setNewAchievements([]);
    setCombo(0);
    lastAt.current = 0;
  }, [profile.xp]);

  const setSpeed = (speed: number) => setProfile((p) => ({ ...p, speed }));
  const toggleSound = () => setProfile((p) => ({ ...p, sound: !p.sound }));

  return {
    phase, loaded, init,
    current, next: queue[1], remaining: queue.length, keptCount: kept.length,
    trash, profile, session, combo, levelUp, newAchievements,
    decide, undo, canUndo: history.current.length > 0,
    restore, restoreAll, emptyTrash, finishSession, newSession, setSpeed, toggleSound,
  };
}

export type Game = ReturnType<typeof useGame>;
