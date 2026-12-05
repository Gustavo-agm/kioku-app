import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Game } from '../useGame';
import { C, F, glow } from '../theme';
import { ACHIEVEMENTS, fmtMB, levelOf, levelProgress, rankOf, xpToNext } from '../game';
import { IconBack } from '../components/Icons';

type Props = { game: Game; onBack: () => void };

export default function ProfileScreen({ game, onBack }: Props) {
  const { profile } = game;
  const level = levelOf(profile.xp);

  const stats = [
    { v: `${profile.streak} ${profile.streak === 1 ? 'día' : 'días'}`, l: 'racha', c: C.amber },
    { v: profile.totalReviewed.toLocaleString('es-MX'), l: 'revisadas en total' },
    { v: fmtMB(profile.bytesFreed), l: 'liberado', c: C.magentaSoft },
    { v: game.keptCount.toLocaleString('es-MX'), l: 'guardadas', c: C.cyan },
  ];

  const askReset = () =>
    Alert.alert(
      'Volver a revisar lo guardado',
      `Las ${game.keptCount.toLocaleString('es-MX')} fotos y videos que guardaste volverán a salir al azar. No pierdes XP ni logros.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Sí, volver a revisar', onPress: game.resetKept },
      ],
    );

  return (
    <ScrollView contentContainerStyle={s.root}>
      <View style={s.header}>
        <Pressable onPress={onBack} accessibilityLabel="Volver a revisar" style={s.iconBtn}>
          <IconBack color={C.sub} size={20} />
        </Pressable>
        <Text style={s.title}>PERFIL</Text>
        <Text style={{ color: C.muted, fontSize: 13 }}>記録</Text>
      </View>

      <View style={s.xpBox}>
        <View style={s.between}>
          <Text style={s.levelText}>NIVEL {level}</Text>
          <Text style={[s.sub, { color: C.amber }]}>{rankOf(level)}</Text>
        </View>
        <View style={s.track}>
          <View style={[s.fill, { width: `${Math.round(levelProgress(profile.xp) * 100)}%` }]} />
        </View>
        <Text style={s.small}>
          {profile.xp.toLocaleString('es-MX')} XP · faltan {xpToNext(profile.xp)} para nivel {level + 1}
        </Text>
      </View>

      <View style={s.grid}>
        {stats.map((x) => (
          <View key={x.l} style={s.cell}>
            <Text style={[s.cellBig, x.c ? { color: x.c } : null]}>{x.v}</Text>
            <Text style={s.small}>{x.l}</Text>
          </View>
        ))}
      </View>

      <View style={{ gap: 8 }}>
        <Text style={[s.small, { letterSpacing: 2 }]}>
          LOGROS {profile.achievements.length}/{ACHIEVEMENTS.length}
        </Text>
        {ACHIEVEMENTS.map((a) => {
          const on = profile.achievements.includes(a.id);
          return (
            <View key={a.id} style={[s.ach, on && s.achOn]}>
              <Text style={[s.achText, on && { color: C.amber }]}>{on ? '★' : '☆'}  {a.label}</Text>
            </View>
          );
        })}
      </View>

      <Pressable
        onPress={askReset}
        disabled={!game.keptCount}
        style={[s.secondary, !game.keptCount && { opacity: 0.4 }]}
      >
        <Text style={s.secondaryText}>Volver a revisar lo guardado ({game.keptCount.toLocaleString('es-MX')})</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBtn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: F.display, fontSize: 24, letterSpacing: 3, color: C.cyan, textShadowColor: 'rgba(34,230,255,0.6)', textShadowRadius: 12 },
  xpBox: { borderWidth: 1, borderColor: C.cyan, borderRadius: 14, padding: 14, gap: 8 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  levelText: { fontFamily: F.display, fontSize: 22, color: C.cyan, letterSpacing: 2 },
  sub: { fontFamily: F.mono, fontSize: 12, color: C.sub },
  small: { fontFamily: F.mono, fontSize: 11, color: C.muted },
  track: { height: 6, backgroundColor: C.track, borderRadius: 3 },
  fill: { height: 6, backgroundColor: C.cyan, borderRadius: 3, ...glow(C.cyan, 8, 0.9) },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '48.5%', borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, backgroundColor: C.panel, gap: 2 },
  cellBig: { fontFamily: F.display, fontSize: 20, color: C.text },
  ach: { borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: C.panel },
  achOn: { borderColor: C.amber, backgroundColor: C.amberDark },
  achText: { fontFamily: F.mono, fontSize: 13, color: C.faint },
  secondary: { minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: C.cyan, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, marginTop: 'auto' },
  secondaryText: { fontFamily: F.mono, fontSize: 13, color: C.cyan, textAlign: 'center' },
});
