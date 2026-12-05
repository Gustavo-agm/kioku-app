import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';

type Props = { uri: string; speed: number; sound: boolean; active: boolean };

/** Video que se reproduce solo, en bucle, con velocidad y sonido controlados desde fuera. */
export default function VideoPlayer({ uri, speed, sound, active }: Props) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = !sound;
    p.playbackRate = speed;
    if (active) p.play();
  });

  useEffect(() => {
    player.playbackRate = speed;
  }, [player, speed]);

  useEffect(() => {
    player.muted = !sound;
  }, [player, sound]);

  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [player, active]);

  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls={false} />;
}
