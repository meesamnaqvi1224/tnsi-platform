import type { ColorValue } from 'react-native';
import Svg, { Path, type SvgProps } from 'react-native-svg';

/**
 * TNSI's own icon set: one fine line on a 24-unit grid with rounded ends, so every icon in the app
 * reads as one family. Home is the logo's lotus, Theory is expansion as growing circles, My Progress
 * a growing plant, PowerDrops a drop. Add a new icon here rather than bringing in another set.
 * `line` is stroked; `fill` is solid.
 */
const ICONS = {
  // Tabs
  home: {
    line: 'M12 5c2.4 2.4 3.4 5 3.4 7.4S14.2 17 12 18.5C9.8 17 8.6 14.8 8.6 12.400S9.6 7.4 12 5ZM8.7 10.200C6.9 9.3 5.4 9 4 9c.1 4.6 3 8.3 8 9.500M15.3 10.200c1.8-.9 3.3-1.2 4.7-1.2-.1 4.6-3 8.3-8 9.5',
  },
  theory: {
    line: 'M9 17.300a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M6.1 14.400a5.9 5.9 0 1 0 11.8 0a5.9 5.9 0 1 0 -11.8 0M3.2 11.500a8.8 8.8 0 1 0 17.6 0a8.8 8.8 0 1 0 -17.6 0',
  },
  progress: {
    line: 'M12 20.500V9.200M12 14c0-3.1 2.1-5 5.8-5 0 3.3-2.1 5-5.8 5ZM12 17.800c0-2.7-1.9-4.4-5.3-4.4 0 2.9 1.9 4.4 5.3 4.400ZM12 9.200c-1.7-1.6-1.7-3.9 0-5.6 1.7 1.7 1.7 4 0 5.600Z',
  },
  person: {
    line: 'M8.4 8.300a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0M5 19.800c.6-3.9 3.4-6 7-6s6.4 2.1 7 6',
  },
  // Check-in answers
  rain: {
    line: 'M7.2 14a3.6 3.6 0 0 1-.3-7.2 5.1 5.1 0 0 1 9.8-1A4.1 4.1 0 0 1 17 14ZM8.5 17l-.8 2.200M12.4 17l-.8 2.200M16.3 17l-.8 2.2',
  },
  cloud: { line: 'M7.2 17a3.7 3.7 0 0 1-.3-7.4 5.2 5.2 0 0 1 10-1A4.2 4.2 0 0 1 17.2 17Z' },
  cloudSun: {
    line: 'M8.8 18a3 3 0 0 1-.2-6 4.3 4.3 0 0 1 8.2-.8A3.5 3.5 0 0 1 17 18ZM6.3 9.700a3.7 3.7 0 0 1 6-2.700M9.2 2.800v1.400M3.3 5.200l1 1M2 10.300h1.4',
  },
  sun: {
    line: 'M8.3 12a3.7 3.7 0 1 0 7.4 0a3.7 3.7 0 1 0 -7.4 0M12 3.800v1.700M12 18.500v1.700M3.8 12h1.700M18.5 12h1.700M6.2 6.200l1.2 1.200M16.6 16.600l1.2 1.200M17.8 6.200l-1.2 1.200M7.4 16.600l-1.2 1.2',
  },
  sunBright: {
    fill: 'M8.1 12a3.9 3.9 0 1 0 7.8 0a3.9 3.9 0 1 0 -7.8 0Z',
    line: 'M12 2.800v2.900M12 18.300v2.900M2.8 12h2.900M18.3 12h2.900M5.5 5.500l2 2M16.5 16.500l2 2M18.5 5.500l-2 2M7.5 16.500l-2 2',
  },
  // Kinds of practice
  drop: {
    line: 'M12 3.500c3.5 4 5.6 7.1 5.6 10.200a5.6 5.6 0 0 1-11.2 0C6.4 10.6 8.5 7.5 12 3.500ZM9.3 14a2.8 2.8 0 0 0 2.3 2.7',
  },
  body: {
    line: 'M10 5.200a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M12 9.500v5M12 9.500c-2 0-3.3 1.3-4 4.300M12 9.500c2 0 3.3 1.3 4 4.300M12 14.500c-3.2.3-5.8 1.7-7 4.5 2.7 1.2 5 .9 7-.6 2 1.5 4.3 1.8 7 .6-1.2-2.8-3.8-4.2-7-4.500Z',
  },
  journal: {
    line: 'M12 7c-2-1.5-4.7-2-8-1.700V18c3.3-.3 6 .2 8 1.7 2-1.5 4.7-2 8-1.700V5.300C16.7 5 14 5.5 12 7ZM12 7v12.7',
  },
  speech: {
    line: 'M12 4.500c4.7 0 8.3 3 8.3 7s-3.6 7-8.3 7c-.9 0-1.8-.1-2.6-.3L5.2 20l.8-3.500c-1.5-1.3-2.3-3-2.3-5 0-4 3.6-7 8.3-7ZM8.7 10.300h6.600M8.7 13.200h4.2',
  },
  headphones: {
    line: 'M4.5 15.500V12a7.5 7.5 0 0 1 15 0v3.500M4.5 14h1.700c.7 0 1.3.6 1.3 1.300v3c0 .7-.6 1.2-1.3 1.2-1 0-1.7-.8-1.7-1.700ZM19.5 14h-1.700c-.7 0-1.3.6-1.3 1.300v3c0 .7.6 1.2 1.3 1.2 1 0 1.7-.8 1.7-1.700Z',
  },
  candle: {
    line: 'M8.5 11.500h7V20h-7ZM6 20h12M12 11.500V9.500M12 9.300c-1.7-1.3-1.8-3 0-5.3 1.8 2.3 1.7 4 0 5.300ZM15.5 14.500c-1.2.9-2 .8-2.7-.2',
  },
  cards: {
    line: 'M8 4.500h9.500a1.5 1.5 0 0 1 1.5 1.500v11M5 8.500A1.5 1.5 0 0 1 6.5 7H14a1.5 1.5 0 0 1 1.5 1.500v10A1.5 1.5 0 0 1 14 20H6.500A1.5 1.5 0 0 1 5 18.500Z',
  },
  // Controls
  play: {
    fill: 'M8 5.600c0-.8.9-1.3 1.6-.9l9.4 6.400c.6.4.6 1.3 0 1.700l-9.4 6.500c-.7.4-1.6-.1-1.6-.9Z',
  },
  pause: { line: 'M9 6v12M15 6v12' },
  stop: {
    fill: 'M7.5 6h9A1.5 1.5 0 0 1 18 7.500v9a1.5 1.5 0 0 1-1.5 1.500h-9A1.5 1.5 0 0 1 6 16.500v-9A1.5 1.5 0 0 1 7.5 6Z',
  },
  lock: {
    line: 'M7 11h10a1.5 1.5 0 0 1 1.5 1.500v6A1.5 1.5 0 0 1 17 20H7a1.5 1.5 0 0 1-1.5-1.500v-6A1.5 1.5 0 0 1 7 11ZM8.3 11V8a3.7 3.7 0 0 1 7.4 0v3',
  },
  calendar: {
    line: 'M6.500 5.500h11a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-11a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2zM4.500 10h15M8.500 3.500v3.500M15.500 3.500v3.500',
  },
  clock: { line: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M12 7.500V12l3 1.8' },
  close: { line: 'M6 6l12 12M18 6L6 18' },
  check: { line: 'M5 12.500l4.7 4.700L19 7.5' },
  checkCircle: { line: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0M8 12.300l2.9 2.9 5.2-5.7' },
  circle: { line: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0' },
  radioOn: {
    line: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0',
    fill: 'M7.8 12a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0Z',
  },
  box: {
    line: 'M6.5 4h11A2.5 2.5 0 0 1 20 6.500v11a2.5 2.5 0 0 1-2.5 2.500h-11A2.5 2.5 0 0 1 4 17.500v-11A2.5 2.5 0 0 1 6.5 4Z',
  },
  boxChecked: {
    line: 'M6.5 4h11A2.5 2.5 0 0 1 20 6.500v11a2.5 2.5 0 0 1-2.5 2.500h-11A2.5 2.5 0 0 1 4 17.500v-11A2.5 2.5 0 0 1 6.5 4ZM8 12.300l2.9 2.9 5.2-5.7',
  },
  chevronLeft: { line: 'M14.5 5.500L8 12l6.5 6.5' },
  chevronRight: { line: 'M9.5 5.500L16 12l-6.5 6.5' },
  chevronUp: { line: 'M5.5 14.500L12 8l6.5 6.5' },
  chevronDown: { line: 'M5.5 9.500L12 16l6.5-6.5' },
  share: { line: 'M12 14.500V4M8 7.500L12 3.700l4 3.800M7 11H5.500v9h13v-9H17' },
  move: {
    line: 'M10 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M12 8.500v6M12 9.500L7.5 13M12 9.500l4.5 3.500M12 14.500L9.3 20.500M12 14.500l2.7 6',
  },
  press: {
    line: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0',
    fill: 'M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z',
  },
} as const satisfies Record<string, { line?: string; fill?: string }>;

export type IconName = keyof typeof ICONS;

interface IconProps {
  name: IconName;
  size: number;
  color: ColorValue;
  /** Line thickness in screen points. Kept the same at every size, so small and large icons match. */
  weight?: number;
  /** A faint wash inside the outline, for the selected tab. */
  tinted?: boolean;
  style?: SvgProps['style'];
}

/** Decorative: the control or text around it carries the accessible name. */
export function Icon({ name, size, color, weight = 1.4, tinted = false, style }: IconProps) {
  const { line, fill }: { line?: string; fill?: string } = ICONS[name];
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      style={style}
      accessible={false}
      importantForAccessibility="no"
    >
      {fill ? <Path d={fill} fill={color} /> : null}
      {line ? (
        <Path
          d={line}
          stroke={color}
          strokeWidth={(weight * 24) / size}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={tinted ? color : 'none'}
          fillOpacity={tinted ? 0.14 : undefined}
        />
      ) : null}
    </Svg>
  );
}
