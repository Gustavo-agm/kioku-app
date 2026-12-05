import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { ensurePermission, loadAll, shuffle, sizeOf, deleteForever, isScreenshot } from './media';
import { load, save, touchStreak, defaultProfile, type Media, type Profile } from './store';
import { COMBO_WINDOW_MS, checkAchievements, emptySession, levelOf, xpGain, type Achievement, type SessionStats } from './game';

type Phase = 'loading' | 'denied' | 'ready';
type HistoryItem = { media: Media; decision: 'keep' | 'trash'; gained: number; prevCombo: number };

// Cuántos elementos de la cola se miden por adelantado
const PREFETCH = 4;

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
  // tamaños en bytes por id; se llenan en segundo plano, aunque ya se haya decidido
  const [sizes, setSizes] = useState<Map<string, number>>(new Map());
  const lastAt = useRef(0);
  const history = useRef<HistoryItem[]>([]);
  const ready = useRef(false);
  const allMedia = useRef<Map<string, Media>>(new Map());
  const measuring = useRef<Set<string>>(new Set());

  // carga inicial
  const init = useCallback(async () => {
    setPhase('loading');
    const ok = await ensurePermission();
    if (!ok) return setPhase('denied');
    const saved = await load();
    const p = touchStreak(saved.profile);
    const all = await loadAll(setLoaded);
    allMedia.current = new Map(all.map((m) => [m.id, m]));
    // lo que se borró fuera de KIOKU ya no existe: se quita de la papelera y de lo guardado
    const trashNow = saved.trash.filter((t) => allMedia.current.has(t.id));
    const keptNow = saved.kept.filter((id) => allMedia.current.has(id));
    const decided = new Set([...keptNow, ...trashNow.map((t) => t.id)]);
    const known = new Map<string, number>();
    for (const t of trashNow) if (t.size !== undefined) known.set(t.id, t.size);
    setSizes(known);
    setKept(keptNow);
    setTrash(trashNow);
    setProfile(p);
    setSession(emptySession(p.xp));
    setQueue(shuffle(all.filter((m) => !decided.has(m.id))));
    ready.current = true;
    setPhase('ready');
  }, []);

  useEffect(() => {
    init();
  }, [init]);

  // persistir (la papelera se guarda con su tamaño para no volver a medirla)
  useEffect(() => {
    if (!ready.current) return;
    save({ kept, trash: trash.map((t) => ({ ...t, size: sizes.get(t.id) ?? t.size })), profile });
  }, [kept, trash, profile, sizes]);

  // medir lo que viene en la cola y todo lo que esté en la papelera sin tamaño
  const measure = useCallback((items: Media[]) => {
    const todo = items.filter((m) => !measuring.current.has(m.id));
    if (!todo.length) return;
    todo.forEach((m) => measuring.current.add(m.id));
    Promise.all(todo.map(async (m) => [m.id, await sizeOf(m)] as const)).then((pairs) => {
      setSizes((prev) => {
        const next = new Map(prev);
        for (const [id, sz] of pairs) next.set(id, sz);
        return next;
      });
    });
  }, []);

  useEffect(() => {
    measure([...queue.slice(0, PREFETCH), ...trash].filter((m) => !sizes.has(m.id)));
  }, [queue, trash, sizes, measure]);

  const withSize = useCallback((m: Media | undefined) => (m ? { ...m, size: sizes.get(m.id) ?? m.size } : m), [sizes]);
  const sizeOfId = useCallback((m: Media) => sizes.get(m.id) ?? m.size ?? 0, [sizes]);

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
        trashedIds: decision === 'trash' ? [...s.trashedIds, m.id] : s.trashedIds,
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
      trashedIds: s.trashedIds.filter((id) => id !== m.id),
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
    // medir lo que falte antes de borrar: después el archivo ya no existe
    const missing = trash.filter((t) => !sizes.has(t.id) && t.size === undefined);
    const extra = new Map(await Promise.all(missing.map(async (m) => [m.id, await sizeOf(m)] as const)));
    const ok = await deleteForever(trash.map((t) => t.id));
    if (ok) {
      const freed = trash.reduce((a, t) => a + (extra.get(t.id) ?? sizes.get(t.id) ?? t.size ?? 0), 0);
      const ids = new Set(trash.map((t) => t.id));
      history.current = history.current.filter((h) => !ids.has(h.media.id));
      ids.forEach((id) => allMedia.current.delete(id));
      setTrash([]);
      setProfile((p) => ({ ...p, bytesFreed: p.bytesFreed + freed }));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    return ok;
  }, [trash, sizes]);

  /** Lo guardado vuelve a la revisión (no se pierde XP ni logros). */
  const resetKept = useCallback(() => {
    const back = kept.map((id) => allMedia.current.get(id)).filter((m): m is Media => !!m);
    setKept([]);
    history.current = history.current.filter((h) => h.decision !== 'keep');
    setQueue((q) => [...(q.length ? [q[0]] : []), ...shuffle([...q.slice(1), ...back])]);
  }, [kept]);

  // la sesión que ven las pantallas, con los MB calculados con los tamaños ya conocidos
  const sessionView = useMemo(() => {
    const byId = new Map(trash.map((t) => [t.id, t]));
    const bytesTrashed = session.trashedIds.reduce((a, id) => a + (sizes.get(id) ?? byId.get(id)?.size ?? 0), 0);
    return { ...session, bytesTrashed };
  }, [session, sizes, trash]);

  const finishSession = useCallback(() => {
    const got = checkAchievements(sessionView, { reviewed: profile.totalReviewed, bytesFreed: profile.bytesFreed }, profile.achievements);
    setNewAchievements(got);
    if (got.length) setProfile((p) => ({ ...p, achievements: [...p.achievements, ...got.map((a) => a.id)] }));
    setCombo(0);
  }, [sessionView, profile]);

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
    current: withSize(queue[0]), next: queue[1], remaining: queue.length, keptCount: kept.length,
    trash, trashBytes: trash.reduce((a, t) => a + sizeOfId(t), 0), trashMeasuring: trash.some((t) => !sizes.has(t.id) && t.size === undefined),
    profile, session: sessionView, combo, levelUp, newAchievements,
    decide, undo, canUndo: history.current.length > 0,
    restore, restoreAll, emptyTrash, resetKept, finishSession, newSession, setSpeed, toggleSound,
  };
}

export type Game = ReturnType<typeof useGame>;
