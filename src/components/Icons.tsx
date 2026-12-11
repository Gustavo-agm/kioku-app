import Svg, { Path } from 'react-native-svg';

type P = { size?: number; color: string; stroke?: number };

const make = (d: string[]) =>
  function Icon({ size = 24, color, stroke = 2 }: P) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
        {d.map((p, i) => (
          <Path key={i} d={p} />
        ))}
      </Svg>
    );
  };

export const IconX = make(['M6 6l12 12', 'M18 6 6 18']);
export const IconCheck = make(['M5 12.5 10 17l9-10']);
export const IconTrash = make(['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13']);
export const IconUndo = make(['M9 14 4 9l5-5', 'M4 9h11a5 5 0 0 1 0 10h-3']);
export const IconBack = make(['M15 5l-7 7 7 7']);
export const IconRestore = make(['M4 12a8 8 0 1 0 2.5-5.8', 'M4 4v4h4']);
export const IconUser = make(['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 20a8 8 0 0 1 16 0']);
export const IconSound = make(['M4 9v6h4l5 4V5L8 9H4z', 'M16.5 8.5a5 5 0 0 1 0 7', 'M19 6a8.5 8.5 0 0 1 0 12']);
export const IconShare = make(['M12 15V4', 'M8 8l4-4 4 4', 'M5 13v6h14v-6']);
export const IconMute = make(['M4 9v6h4l5 4V5L8 9H4z', 'M17 9l5 6', 'M22 9l-5 6']);
