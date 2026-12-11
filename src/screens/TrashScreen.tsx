import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import type { Game } from '../useGame';
import { C, F, glow } from '../theme';
import { fmtDuration, fmtMB } from '../game';
import { IconBack, IconRestore, IconShare, IconX } from '../components/Icons';
import VideoPlayer from '../components/VideoPlayer';
import { shareMedia } from '../media';
import type { Media } from '../store';

type Props = { game: Game; onBack: () => void };

export default function TrashScreen({ game, onBack }: Props) {
  const { width } = useWindowDimensions();
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<Media | null>(null);
  const tile = (width - 32 - 16) / 3;
  const total = game.trashBytes;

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
          <Text style={s.statBig}>{fmtMB(total)}{game.trashMeasuring ? '…' : ''}</Text>
          <Text style={s.statLabel}>por liberar</Text>
        </View>
      </View>
      <Text style={s.note}>Nada se borra hasta que vacíes la papelera. Toca un elemento para verlo y decidir si lo devuelves a la revisión.</Text>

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
              onPress={() => setPreview(item)}
              accessibilityLabel={`Ver ${item.filename}`}
              style={StyleSheet.absoluteFill}
            />
          </View>
        )}
      />

      <Modal visible={!!preview} animationType="fade" transparent onRequestClose={() => setPreview(null)}>
        {preview && (
          <View style={s.pvRoot}>
            <View style={s.pvHeader}>
              <Text style={s.pvName} numberOfLines={1}>{preview.filename}</Text>
              <Pressable onPress={() => setPreview(null)} accessibilityLabel="Cerrar vista previa" style={s.iconBtn}>
                <IconX color={C.sub} size={20} />
              </Pressable>
            </View>
            <View style={s.pvStage}>
              {preview.type === 'video' ? (
                <VideoPlayer uri={preview.uri} speed={1} sound={game.profile.sound} active />
              ) : (
                <Image source={{ uri: preview.uri }} style={StyleSheet.absoluteFill} contentFit="contain" />
              )}
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => shareMedia(preview)} accessibilityLabel="Compartir" style={s.pvShare}>
                <IconShare color={C.sub} size={20} />
              </Pressable>
              <Pressable
                onPress={() => {
                  game.restore(preview.id);
                  setPreview(null);
                }}
                style={[s.secondary, { flex: 1, flexDirection: 'row', gap: 8 }]}
              >
                <IconRestore color={C.cyan} size={18} />
                <Text style={s.secondaryText}>Devolver a la revisión</Text>
              </Pressable>
            </View>
          </View>
        )}
      </Modal>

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
  pvRoot: { flex: 1, backgroundColor: 'rgba(7,6,11,0.97)', paddingHorizontal: 16, paddingTop: 40, paddingBottom: 24, gap: 14 },
  pvHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pvName: { flex: 1, fontFamily: F.mono, fontSize: 12, color: C.sub },
  pvStage: { flex: 1, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden', backgroundColor: '#110F1A' },
  pvShare: { width: 52, height: 48, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center' },
  primary: { height: 52, borderRadius: 14, backgroundColor: C.magenta, alignItems: 'center', justifyContent: 'center', ...glow(C.magenta, 18, 0.55) },
  primaryText: { fontFamily: F.display, fontSize: 16, letterSpacing: 2, color: C.bg },
  secondary: { height: 48, borderRadius: 14, borderWidth: 1, borderColor: C.cyan, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: F.mono, fontSize: 13, color: C.cyan },
});
