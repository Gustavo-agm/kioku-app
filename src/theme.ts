export const C = {
  bg: '#07060B',
  panel: '#0F0D17',
  card: '#0B0A14',
  line: '#2A2738',
  track: '#1C1A27',
  text: '#EDEBF5',
  sub: '#B9B5CC',
  muted: '#9C98B3',
  faint: '#6F6B85',
  cyan: '#22E6FF',
  cyanDark: '#061216',
  magenta: '#FF2E88',
  magentaSoft: '#FF5C9F',
  magentaDark: '#12070E',
  amber: '#FFB547',
  amberDark: '#140F06',
};

export const F = {
  display: 'ChakraPetch_700Bold',
  mono: 'IBMPlexMono_400Regular',
  monoMed: 'IBMPlexMono_500Medium',
};

export const glow = (color: string, radius = 16, opacity = 0.6) => ({
  shadowColor: color,
  shadowOpacity: opacity,
  shadowRadius: radius,
  shadowOffset: { width: 0, height: 0 },
  elevation: 8,
});
