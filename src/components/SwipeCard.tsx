import { forwardRef, useImperativeHandle } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import type { Media } from '../store';
import { C, F } from '../theme';
import { fmtDuration, fmtMB } from '../game';
import VideoPlayer from './VideoPlayer';

export type Decision = 'keep' | 'trash';
export type SwipeCardHandle = { fling: (d: Decision) => void };

type Props = {
  media: Media;
  speed: number;
  sound: boolean;
  onDecide: (d: Decision) => void;
};

const tick = () => Haptics.selectionAsync().catch(() => {});

const SwipeCard = forwardRef<SwipeCardHandle, Props>(function SwipeCard({ media, speed, sound, onDecide }, ref) {
  const { width } = useWindowDimensions();
  const threshold = width * 0.28;
  const x = useSharedValue(0);
  const armed = useSharedValue(0); // -1 borrar, 1 guardar, 0 nada

  const flyOut = (d: Decision) => {
    'worklet';
    const to = d === 'keep' ? width * 1.5 : -width * 1.5;
    x.value = withTiming(to, { duration: 220 }, (done) => {
      if (done) scheduleOnRN(onDecide, d);
    });
  };

  useImperativeHandle(ref, () => ({ fling: (d) => flyOut(d) }));

  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-40, 40],
    onUpdate: (e) => {
      'worklet';
      x.value = e.translationX;
      const a = e.translationX > threshold ? 1 : e.translationX < -threshold ? -1 : 0;
      if (a !== armed.value) {
        armed.value = a;
        if (a !== 0) scheduleOnRN(tick);
      }
    },
    onDeactivate: (e) => {
      'worklet';
      armed.value = 0;
      if (e.translationX > threshold || e.velocityX > 900) flyOut('keep');
      else if (e.translationX < -threshold || e.velocityX < -900) flyOut('trash');
      else x.value = withSpring(0, { damping: 16, stiffness: 180 });
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { rotate: `${interpolate(x.value, [-width, 0, width], [-14, 0, 14])}deg` },
    ],
    borderColor:
      x.value < -10 ? C.magenta : x.value > 10 ? C.cyan : 'rgba(34,230,255,0.55)',
    shadowColor: x.value < -10 ? C.magenta : C.cyan,
  }));
  const trashStamp = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [-threshold, -20], [1, 0], Extrapolation.CLAMP),
  }));
  const keepStamp = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [20, threshold], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[s.card, cardStyle]}>
        {media.type === 'video' ? (
          <VideoPlayer uri={media.uri} speed={speed} sound={sound} active />
        ) : (
          <Image source={{ uri: media.uri }} style={StyleSheet.absoluteFill} contentFit="contain" transition={120} />
        )}

        {media.type === 'video' && (
          <View style={s.badges}>
            <Text style={[s.badge, { borderColor: C.magenta, color: C.magentaSoft }]}>VIDEO {fmtDuration(media.duration)}</Text>
            <Text style={s.badge}>↻ EN BUCLE</Text>
          </View>
        )}

        <Animated.View style={[s.stamp, s.stampTrash, trashStamp]}>
          <Text style={[s.stampText, { color: C.magenta }]}>BORRAR</Text>
        </Animated.View>
        <Animated.View style={[s.stamp, s.stampKeep, keepStamp]}>
          <Text style={[s.stampText, { color: C.cyan }]}>GUARDAR</Text>
        </Animated.View>

        <View style={s.meta}>
          <View style={{ flex: 1 }}>
            <Text style={s.metaName} numberOfLines={1}>{media.filename}</Text>
            <Text style={s.metaSub}>
              {new Date(media.creationTime).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
              {media.size ? ` · ${fmtMB(media.size)}` : ''}
            </Text>
          </View>
          <Text style={s.badge}>{media.type === 'video' ? 'VIDEO' : 'FOTO'}</Text>
        </View>
      </Animated.View>
    </GestureDetector>
  );
});

export default SwipeCard;

const s = StyleSheet.create({
  card: {
    ...StyleSheet.absoluteFill,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: C.card,
    overflow: 'hidden',
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  badges: { position: 'absolute', top: 14, left: 14, flexDirection: 'row', gap: 8 },
  badge: {
    fontFamily: F.mono,
    fontSize: 11,
    color: C.sub,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: 'rgba(7,6,11,0.8)',
    overflow: 'hidden',
  },
  stamp: {
    position: 'absolute',
    top: 40,
    borderWidth: 3,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 4,
    backgroundColor: 'rgba(7,6,11,0.6)',
  },
  stampTrash: { right: 22, borderColor: C.magenta, transform: [{ rotate: '14deg' }] },
  stampKeep: { left: 22, borderColor: C.cyan, transform: [{ rotate: '-14deg' }] },
  stampText: { fontFamily: F.display, fontSize: 30, letterSpacing: 4 },
  meta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    backgroundColor: 'rgba(7,6,11,0.72)',
  },
  metaName: { fontFamily: F.mono, fontSize: 13, color: C.text },
  metaSub: { fontFamily: F.mono, fontSize: 11, color: C.muted, marginTop: 3 },
});
