import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import type { Game } from '../useGame';
import { C, F, glow } from '../theme';
import { fmtMB, levelOf, levelProgress } from '../game';
import SwipeCard, { type SwipeCardHandle } from '../components/SwipeCard';
import { IconCheck, IconMute, IconShare, IconSound, IconTrash, IconUndo, IconUser, IconX } from '../components/Icons';
import { shareMedia } from '../media';

const SPEEDS = [1, 1.5, 2, 3, 4];

type Props = { game: Game; onOpenTrash: () => void; onOpenProfile: () => void; onFinish: () => void };

export default function PlayScreen({ game, onOpenTrash, onOpenProfile, onFinish }: Props) {
  const card = useRef<SwipeCardHandle>(null);
  const { current, profile, session, combo } = game;
  const level = levelOf(profile.xp);
  const isVideo = current?.type === 'video';

  return (
    <View style={s.root}>
      {/* encabezado */}
      <View style={s.header}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text style={s.logo}>KIOKU</Text>
          <Text style={{ color: C.magenta, fontSize: 13 }}>記憶</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={game.undo}
            disabled={!game.canUndo}
            accessibilityLabel="Deshacer última decisión"
            style={[s.iconBtn, !game.canUndo && { opacity: 0.35 }]}
          >
            <IconUndo color={C.sub} size={20} />
          </Pressable>
          <Pressable
            onPress={() => current && shareMedia(current)}
            disabled={!current}
            accessibilityLabel="Compartir esta foto o video"
            style={[s.iconBtn, !current && { opacity: 0.35 }]}
          >
            <IconShare color={C.sub} size={20} />
          </Pressable>
          <Pressable onPress={onOpenProfile} accessibilityLabel="Abrir perfil y logros" style={s.iconBtn}>
            <IconUser color={C.sub} size={20} />
          </Pressable>
        </View>
      </View>

      {/* HUD */}
      <View style={s.hud}>
        <View style={s.hudBox}>
          <Text style={s.hudLabel}>NIVEL {level}</Text>
          <View style={s.track}>
            <View style={[s.fill, { width: `${Math.round(levelProgress(profile.xp) * 100)}%` }]} />
          </View>
          <Text style={s.hudSmall}>{profile.xp} XP</Text>
        </View>
        <View style={[s.hudBox, { borderColor: C.amber, backgroundColor: C.amberDark }]}>
          <Text style={[s.hudLabel, { color: '#E0A347' }]}>COMBO</Text>
          <Animated.Text key={combo} entering={ZoomIn.duration(160)} style={[s.hudBig, { color: C.amber }]}>
            ×{combo}
          </Animated.Text>
        </View>
        <View style={s.hudBox}>
          <Text style={s.hudLabel}>A PAPELERA</Text>
          <Text style={[s.hudBig, { color: C.magentaSoft, fontSize: 18 }]}>{fmtMB(session.bytesTrashed)}</Text>
        </View>
      </View>
      <View style={s.row}>
        <Text style={s.small}>QUEDAN {game.remaining.toLocaleString('es-MX')} · AL AZAR</Text>
        <Pressable onPress={onFinish} hitSlop={12}>
          <Text style={[s.small, { color: C.cyan }]}>TERMINAR PARTIDA →</Text>
        </Pressable>
      </View>

      {/* tarjeta */}
      <View style={s.stage}>
        {game.next && (
          <View style={s.nextHint}>
            <Text style={s.small}>SIGUIENTE AL AZAR</Text>
          </View>
        )}
        {current ? (
          <SwipeCard
            key={current.id}
            ref={card}
            media={current}
            speed={profile.speed}
            sound={profile.sound}
            onDecide={game.decide}
          />
        ) : (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>GALERÍA DESPEJADA</Text>
            <Text style={s.small}>No quedan fotos ni videos por revisar.</Text>
          </View>
        )}
        {game.levelUp && (
          <Animated.View entering={ZoomIn} exiting={FadeOut} style={s.levelUp} pointerEvents="none">
            <Text style={s.levelUpText}>¡NIVEL {game.levelUp}!</Text>
          </Animated.View>
        )}
      </View>

      {/* controles de video */}
      {isVideo && (
        <Animated.View entering={FadeIn} style={s.videoRow}>
          {SPEEDS.map((v) => {
            const on = profile.speed === v;
            return (
              <Pressable
                key={v}
                onPress={() => game.setSpeed(v)}
                accessibilityState={{ selected: on }}
                style={[s.speed, on && s.speedOn]}
              >
                <Text style={[s.speedText, on && { color: C.cyan }]}>×{v}</Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={game.toggleSound}
            accessibilityLabel={profile.sound ? 'Silenciar' : 'Activar sonido'}
            style={[s.soundBtn, profile.sound && s.soundOn]}
          >
            {profile.sound ? <IconSound color={C.magenta} size={20} /> : <IconMute color={C.muted} size={20} />}
          </Pressable>
        </Animated.View>
      )}

      {!isVideo && (
        <View style={s.row}>
          <Text style={[s.small, { color: C.magentaSoft }]}>← BORRAR 削除</Text>
          <Text style={[s.small, { color: C.cyan }]}>保存 GUARDAR →</Text>
        </View>
      )}

      {/* botones */}
      <View style={s.actions}>
        <Pressable
          onPress={() => card.current?.fling('trash')}
          disabled={!current}
          accessibilityLabel="Borrar (enviar a la papelera)"
          style={[s.bigBtn, { borderColor: C.magenta, backgroundColor: C.magentaDark }, glow(C.magenta)]}
        >
          <IconX color={C.magenta} size={30} stroke={2.2} />
        </Pressable>
        <Pressable onPress={onOpenTrash} accessibilityLabel={`Abrir papelera, ${game.trash.length} elementos`} style={s.trashBtn}>
          <IconTrash color={C.sub} size={24} />
          <Text style={s.trashLabel}>PAPELERA</Text>
          {game.trash.length > 0 && (
            <View style={s.count}>
              <Text style={s.countText}>{game.trash.length}</Text>
            </View>
          )}
        </Pressable>
        <Pressable
          onPress={() => card.current?.fling('keep')}
          disabled={!current}
          accessibilityLabel="Guardar (conservar)"
          style={[s.bigBtn, { borderColor: C.cyan, backgroundColor: C.cyanDark }, glow(C.cyan)]}
        >
          <IconCheck color={C.cyan} size={30} stroke={2.2} />
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { fontFamily: F.display, fontSize: 26, letterSpacing: 4, color: C.cyan, textShadowColor: 'rgba(34,230,255,0.7)', textShadowRadius: 12 },
  iconBtn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center' },
  hud: { flexDirection: 'row', gap: 8 },
  hudBox: { flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 7, backgroundColor: C.panel, gap: 3 },
  hudLabel: { fontFamily: F.mono, fontSize: 10, letterSpacing: 1, color: C.muted },
  hudSmall: { fontFamily: F.mono, fontSize: 10, color: C.sub },
  hudBig: { fontFamily: F.display, fontSize: 22 },
  track: { height: 4, backgroundColor: C.track, borderRadius: 2, marginVertical: 2 },
  fill: { height: 4, backgroundColor: C.cyan, borderRadius: 2, ...glow(C.cyan, 6, 0.9) },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  small: { fontFamily: F.mono, fontSize: 11, letterSpacing: 1, color: C.muted },
  stage: { flex: 1 },
  nextHint: { ...StyleSheet.absoluteFill, margin: 20, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 20, borderWidth: 1, borderColor: C.line },
  emptyTitle: { fontFamily: F.display, fontSize: 22, color: C.cyan, letterSpacing: 3 },
  levelUp: { position: 'absolute', alignSelf: 'center', top: '40%', paddingHorizontal: 22, paddingVertical: 10, borderRadius: 14, borderWidth: 2, borderColor: C.amber, backgroundColor: 'rgba(7,6,11,0.85)', ...glow(C.amber, 20, 0.8) },
  levelUpText: { fontFamily: F.display, fontSize: 30, color: C.amber, letterSpacing: 3 },
  videoRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  speed: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center' },
  speedOn: { borderColor: C.cyan, backgroundColor: '#061A20', ...glow(C.cyan, 10, 0.5) },
  speedText: { fontFamily: F.mono, fontSize: 12, color: C.sub },
  soundBtn: { width: 48, height: 44, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center' },
  soundOn: { borderColor: C.magenta, backgroundColor: C.magentaDark, ...glow(C.magenta, 10, 0.5) },
  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12 },
  bigBtn: { width: 72, height: 72, borderRadius: 36, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  trashBtn: { alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: C.line, borderRadius: 14, backgroundColor: C.panel },
  trashLabel: { fontFamily: F.mono, fontSize: 10, letterSpacing: 1, color: C.sub },
  count: { position: 'absolute', top: -8, right: -8, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5, backgroundColor: C.magenta, alignItems: 'center', justifyContent: 'center' },
  countText: { fontFamily: F.monoMed, fontSize: 11, color: C.bg },
});
