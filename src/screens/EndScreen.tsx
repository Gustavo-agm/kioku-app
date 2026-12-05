import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Game } from '../useGame';
import { C, F, glow } from '../theme';
import { fmtMB, levelOf, levelProgress, rankOf, xpToNext } from '../game';

type Props = { game: Game; onContinue: () => void; onOpenTrash: () => void };

export default function EndScreen({ game, onContinue, onOpenTrash }: Props) {
  const { session, profile, newAchievements } = game;
  const level = levelOf(profile.xp);
  const up = level > session.startLevel;

  const stats = [
    { v: String(session.reviewed), l: 'revisadas' },
    { v: fmtMB(session.bytesTrashed), l: 'a la papelera', c: C.magentaSoft },
    { v: String(session.trashed), l: 'borradas', c: C.magentaSoft },
    { v: String(session.kept), l: 'guardadas', c: C.cyan },
    { v: `×${session.bestCombo}`, l: 'combo máximo', c: C.amber, amber: true },
    { v: `${profile.streak} ${profile.streak === 1 ? 'día' : 'días'}`, l: 'racha' },
  ];

  return (
    <ScrollView contentContainerStyle={s.root}>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Text style={s.kicker}>PARTIDA TERMINADA · 終了</Text>
        <Text style={s.level}>{up ? '¡SUBISTE A ' : ''}NIVEL {level}{up ? '!' : ''}</Text>
        <Text style={{ fontFamily: F.mono, fontSize: 13, color: C.amber }}>Rango: {rankOf(level)}</Text>
      </View>

      <View style={s.xpBox}>
        <View style={s.between}>
          <Text style={s.sub}>XP ganada</Text>
          <Text style={[s.sub, { color: C.cyan }]}>+{session.xpGained} XP</Text>
        </View>
        <View style={s.track}>
          <View style={[s.fill, { width: `${Math.round(levelProgress(profile.xp) * 100)}%` }]} />
        </View>
        <Text style={s.small}>{xpToNext(profile.xp)} XP para nivel {level + 1}</Text>
      </View>

      <View style={s.grid}>
        {stats.map((x) => (
          <View key={x.l} style={[s.cell, x.amber && { borderColor: C.amber, backgroundColor: C.amberDark }]}>
            <Text style={[s.cellBig, x.c ? { color: x.c } : null]}>{x.v}</Text>
            <Text style={s.small}>{x.l}</Text>
          </View>
        ))}
      </View>

      {newAchievements.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={[s.small, { letterSpacing: 2 }]}>LOGROS NUEVOS</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {newAchievements.map((a) => (
              <Text key={a.id} style={s.chip}>{a.label}</Text>
            ))}
          </View>
        </View>
      )}

      <View style={{ gap: 10, marginTop: 'auto' }}>
        <Pressable onPress={onContinue} style={s.primary}>
          <Text style={s.primaryText}>SEGUIR JUGANDO</Text>
        </Pressable>
        <Pressable onPress={onOpenTrash} style={s.secondary}>
          <Text style={s.secondaryText}>Revisar papelera ({game.trash.length})</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 16, gap: 18 },
  kicker: { fontFamily: F.mono, fontSize: 11, letterSpacing: 3, color: C.muted },
  level: { fontFamily: F.display, fontSize: 32, letterSpacing: 2, color: C.cyan, textAlign: 'center', textShadowColor: 'rgba(34,230,255,0.75)', textShadowRadius: 16 },
  xpBox: { borderWidth: 1, borderColor: C.cyan, borderRadius: 14, padding: 14, gap: 8 },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  sub: { fontFamily: F.mono, fontSize: 12, color: C.sub },
  small: { fontFamily: F.mono, fontSize: 11, color: C.muted },
  track: { height: 6, backgroundColor: C.track, borderRadius: 3 },
  fill: { height: 6, backgroundColor: C.cyan, borderRadius: 3, ...glow(C.cyan, 8, 0.9) },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '48.5%', borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, backgroundColor: C.panel, gap: 2 },
  cellBig: { fontFamily: F.display, fontSize: 22, color: C.text },
  chip: { fontFamily: F.mono, fontSize: 11, color: C.amber, borderWidth: 1, borderColor: C.amber, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, overflow: 'hidden' },
  primary: { height: 52, borderRadius: 14, backgroundColor: C.cyan, alignItems: 'center', justifyContent: 'center', ...glow(C.cyan, 18, 0.55) },
  primaryText: { fontFamily: F.display, fontSize: 16, letterSpacing: 2, color: C.bg },
  secondary: { height: 48, borderRadius: 14, borderWidth: 1, borderColor: C.magenta, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: F.mono, fontSize: 13, color: C.magentaSoft },
});
