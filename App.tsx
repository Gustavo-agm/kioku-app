import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { ChakraPetch_700Bold } from '@expo-google-fonts/chakra-petch/700Bold';
import { IBMPlexMono_400Regular } from '@expo-google-fonts/ibm-plex-mono/400Regular';
import { IBMPlexMono_500Medium } from '@expo-google-fonts/ibm-plex-mono/500Medium';
import { useGame } from './src/useGame';
import { C, F } from './src/theme';
import PlayScreen from './src/screens/PlayScreen';
import TrashScreen from './src/screens/TrashScreen';
import EndScreen from './src/screens/EndScreen';
import ProfileScreen from './src/screens/ProfileScreen';

type Screen = 'play' | 'trash' | 'end' | 'profile';

export default function App() {
  const [fontsLoaded] = useFonts({ ChakraPetch_700Bold, IBMPlexMono_400Regular, IBMPlexMono_500Medium });
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <StatusBar style="light" />
          {fontsLoaded ? <Main /> : null}
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Main() {
  const game = useGame();
  const [screen, setScreen] = useState<Screen>('play');

  if (game.phase === 'loading') {
    return (
      <View style={s.center}>
        <Text style={s.logo}>KIOKU</Text>
        <ActivityIndicator color={C.cyan} />
        <Text style={s.small}>Escaneando galería… {game.loaded.toLocaleString('es-MX')}</Text>
      </View>
    );
  }
  if (game.phase === 'denied') {
    return (
      <View style={s.center}>
        <Text style={s.logo}>KIOKU</Text>
        <Text style={[s.small, { textAlign: 'center', paddingHorizontal: 32 }]}>
          Necesito permiso para ver tus fotos y videos. Concédelo y vuelve a intentar.
        </Text>
        <Pressable onPress={game.init} style={s.btn}>
          <Text style={s.btnText}>DAR PERMISO</Text>
        </Pressable>
      </View>
    );
  }

  if (screen === 'profile') return <ProfileScreen game={game} onBack={() => setScreen('play')} />;
  if (screen === 'trash') return <TrashScreen game={game} onBack={() => setScreen('play')} />;
  if (screen === 'end')
    return (
      <EndScreen
        game={game}
        onContinue={() => {
          game.newSession();
          setScreen('play');
        }}
        onOpenTrash={() => {
          game.newSession();
          setScreen('trash');
        }}
      />
    );
  return (
    <PlayScreen
      game={game}
      onOpenTrash={() => setScreen('trash')}
      onOpenProfile={() => setScreen('profile')}
      onFinish={() => {
        game.finishSession();
        setScreen('end');
      }}
    />
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  logo: { fontFamily: F.display, fontSize: 40, letterSpacing: 8, color: C.cyan, textShadowColor: 'rgba(34,230,255,0.7)', textShadowRadius: 16 },
  small: { fontFamily: F.mono, fontSize: 12, color: C.muted },
  btn: { height: 48, paddingHorizontal: 24, borderRadius: 14, borderWidth: 1, borderColor: C.cyan, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: F.display, fontSize: 15, letterSpacing: 2, color: C.cyan },
});
