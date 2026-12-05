import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import type { Game } from '../useGame';
import { C, F, glow } from '../theme';
import { fmtDuration, fmtMB } from '../game';
import { IconBack, IconRestore } from '../components/Icons';

type Props = { game: Game; onBack: () => void };

export default function TrashScreen({ game, onBack }: Props) {
  const { width } = useWindowDimensions();
  const [busy, setBusy] = useState(false);
  const tile = (width - 32 - 16) / 3;
  const total = game.trash.reduce((a, t) => a + (t.size ?? 0), 0);

  const empty = async () => {
    setBusy(true);
    await game.emptyTrash();
    setBusy(false);
  };

  return (
    <View style={s.root}>
      <View style={s.header}>
        <Pressable onPress={onBack} accessibilityLabel="Volver a revisar" style={s.iconBtn}>
          <IconBack color={C.sub} size={20} />
        </Pressable>
        <Text style={s.title}>PAPELERA</Text>
        <Text style={{ color: C.muted, fontSize: 13 }}>ゴミ箱</Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={s.stat}>
          <Text style={s.statBig}>{game.trash.length}</Text>
          <Text style={s.statLabel}>elementos</Text>
        </View>
        <View style={s.stat}>
          <Text style={s.statBig}>{fmtMB(total)}</Text>
          <Text style={s.statLabel}>por liberar</Text>
        </View>
      </View>
      <Text style={s.note}>Nada se borra hasta que vacíes la papelera. Toca ↺ para devolver un elemento a la revisión.</Text>

      <FlatList
        data={game.trash}
        keyExtractor={(m) => m.id}
        numColumns={3}
        style={{ flex: 1 }}
        columnWrapperStyle={{ gap: 8 }}
        contentContainerStyle={{ gap: 8, paddingBottom: 8 }}
        ListEmptyComponent={<Text style={[s.note, { textAlign: 'center', marginTop: 40 }]}>La papelera está vacía.</Text>}
        renderItem={({ item }) => (
          <View style={[s.tile, { width: tile, height: tile }]}>
            <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} contentFit="cover" recyclingKey={item.id} />
            {item.type === 'video' && <Text style={s.vbadge}>{fmtDuration(item.duration)}</Text>}
            <Pressable
              onPress={() => game.restore(item.id)}
              accessibilityLabel={`Restaurar ${item.filename}`}
              style={s.restore}
            >
              <View style={s.restoreDot}>
                <IconRestore color={C.cyan} size={16} />
              </View>
            </Pressable>
          </View>
        )}
      />

      <View style={{ gap: 10 }}>
        <Pressable
          onPress={empty}
          disabled={busy || !game.trash.length}
          style={[s.primary, (busy || !game.trash.length) && { opacity: 0.4 }]}
        >
          <Text style={s.primaryText}>{busy ? 'BORRANDO…' : 'VACIAR PAPELERA'}</Text>
        </Pressable>
        <Pressable onPress={game.restoreAll} disabled={!game.trash.length} style={[s.secondary, !game.trash.length && { opacity: 0.4 }]}>
          <Text style={s.secondaryText}>Restaurar todo</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBtn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: F.display, fontSize: 24, letterSpacing: 3, color: C.magenta, textShadowColor: 'rgba(255,46,136,0.6)', textShadowRadius: 12 },
  stat: { flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  statBig: { fontFamily: F.display, fontSize: 20, color: C.text },
  statLabel: { fontFamily: F.mono, fontSize: 11, color: C.muted },
  note: { fontFamily: F.mono, fontSize: 12, lineHeight: 18, color: C.sub },
  tile: { borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: '#110F1A', overflow: 'hidden' },
  vbadge: { position: 'absolute', top: 6, left: 6, fontFamily: F.mono, fontSize: 9, color: C.magentaSoft, borderWidth: 1, borderColor: C.magenta, borderRadius: 4, paddingHorizontal: 5, backgroundColor: C.bg, overflow: 'hidden' },
  restore: { position: 'absolute', top: 0, right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  restoreDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(7,6,11,0.8)', alignItems: 'center', justifyContent: 'center' },
  primary: { height: 52, borderRadius: 14, backgroundColor: C.magenta, alignItems: 'center', justifyContent: 'center', ...glow(C.magenta, 18, 0.55) },
  primaryText: { fontFamily: F.display, fontSize: 16, letterSpacing: 2, color: C.bg },
  secondary: { height: 48, borderRadius: 14, borderWidth: 1, borderColor: C.cyan, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: F.mono, fontSize: 13, color: C.cyan },
});
