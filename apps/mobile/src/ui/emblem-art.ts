import type { Art, Stroke } from './drawing';

// Los objetos del gym y de la app, con la misma mano que los alimentos (`food-art.ts`).
const steel = '#5B6270';
const darkSteel = '#363B47';
const lightSteel = '#A9B1BF';
const orange = '#FF6A2B';
const ember = '#D9480F';
const sun = '#FFB02E';
const gold = '#F7B53C';
const darkGold = '#D98A14';
const blue = '#3E8FC9';
const darkBlue = '#276C9F';
const green = '#3FA45B';
const darkGreen = '#26793E';
const red = '#E5484D';
const cream = '#FFF6E8';
const shine = '#FFFFFF8C';

const rect = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1-${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1-${r}-${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r}-${r}Z`;
const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0Z`;

/** Una barra cargada, acostada a la altura `y`. */
const barbell = (y: number, big = 8): Stroke[] => [
  [lightSteel, `M3 ${y}h42`, 2.6],
  [darkSteel, rect(5, y - big * 0.66, 4, big * 1.32, 1.6)],
  [darkSteel, rect(39, y - big * 0.66, 4, big * 1.32, 1.6)],
  [orange, rect(10, y - big, 4.6, big * 2, 1.9)],
  [orange, rect(33.4, y - big, 4.6, big * 2, 1.9)],
];

const flame: Stroke[] = [
  [
    orange,
    'M25 4c1 7 12 12 12 24 0 9-6 15-13 15S11 37 11 28c0-6 3-9 5-13 1 3 2 5 4 6 1-6 1-12 5-17Z',
  ],
  [
    sun,
    'M24.5 21c1 5 6 7 6 13 0 5-3 8-6.5 8s-6.5-3-6.5-7.500c0-3.5 2-5 3-7.5.8 1.5 1.5 2 2.5 2.5.5-3 .5-6 1.5-8.500Z',
  ],
  [shine, 'M15.5 25c-.8 2-.9 4-.4 6', 2.2],
];

export const emblems = {
  flame: { paper: 'paperRed', strokes: flame },
  shield: {
    paper: 'paperBlue',
    strokes: [
      [darkBlue, 'M24 4l16 5v13c0 11-7 18-16 22C15 40 8 33 8 22V9Z'],
      [blue, 'M24 8.500l12 3.700V22c0 8.5-5 14-12 17.500Z'],
      ['#6DB3E3', 'M24 8.500L12 12.200V22c0 8.5 5 14 12 17.500Z'],
      [cream, 'M17.5 23.500l5 5 8.5-9.5', 3.6],
    ],
  },
  medal: {
    paper: 'paperYellow',
    strokes: [
      [darkBlue, 'M12 4h9l6 15h-9Z'],
      [red, 'M36 4h-9l-6 15h9Z'],
      [darkGold, circle(24, 30, 13.5)],
      [gold, circle(24, 30, 10.8)],
      [cream, 'M24 22.500l2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.7Z'],
    ],
  },
  cup: {
    paper: 'paperYellow',
    strokes: [
      [darkGold, 'M13 11H7c0 8 3 12 9 13M35 11h6c0 8-3 12-9 13', 3],
      [gold, 'M12 6h24v12c0 8-5 13-12 13S12 26 12 18Z'],
      [darkGold, 'M22 30h4v6h-4Z'],
      [darkSteel, rect(14, 35.5, 20, 7, 2.2)],
      [shine, 'M17 11v8c0 2.5.7 4.5 2 6', 2.6],
    ],
  },
  pin: {
    paper: 'paperGreen',
    strokes: [
      ['#00000018', 'M14 41.500c0-4 20-4 20 0s-20 4-20 0Z'],
      [
        darkGreen,
        'M24 4c9 0 15 6.5 15 14.500C39 28 30 34 24 42 18 34 9 28 9 18.5 9 10.5 15 4 24 4Z',
      ],
      [green, 'M24 6.500c7.5 0 12.5 5.5 12.5 12 0 7.5-7 12.5-12.5 19.300Z'],
      [cream, circle(24, 18.5, 6)],
    ],
  },
  bell: {
    paper: 'paperRed',
    strokes: [
      [darkGold, circle(24, 39, 4.2)],
      [
        gold,
        'M24 6c8 0 12 6 12 13 0 8 2.5 10.5 4.5 13.5.8 1.3 0 2.5-1.5 2.500H9c-1.5 0-2.3-1.2-1.5-2.500C9.5 29.5 12 27 12 19 12 12 16 6 24 6Z',
      ],
      [darkGold, 'M24 3.500v3', 3.4],
      [shine, 'M17 14c-1 2-1.3 4-1.3 6.5', 2.6],
      [red, circle(36, 10.5, 5)],
    ],
  },
  plan: {
    paper: 'paperYellow',
    strokes: [
      [ember, rect(9, 7, 30, 36, 5)],
      [cream, rect(12.5, 12, 23, 27.5, 2.5)],
      [darkSteel, rect(17, 4, 14, 8.5, 3)],
      [green, 'M16 20l2 2 3.5-4M16 29l2 2 3.5-4', 2.4],
      [lightSteel, 'M25.5 20.500h6.500M25.5 29.500h6.5', 2.6],
    ],
  },
  dumbbell: {
    paper: 'paperRed',
    strokes: [
      [lightSteel, 'M15 33l18-18', 5],
      [darkSteel, 'M7.5 32.500l8 8', 6.5],
      [orange, 'M10.5 26.500l11 11', 6.5],
      [orange, 'M26.5 10.500l11 11', 6.5],
      [darkSteel, 'M32.5 7.500l8 8', 6.5],
      [shine, 'M28 10.500l3 3M12 26.500l3 3', 1.8],
    ],
  },
  shoe: {
    paper: 'paperGreen',
    strokes: [
      [
        green,
        'M5 15c3 2.5 7 2.5 10-1 1-1.2 2.5-1.2 3.5 0 5 6 9 9.5 16 11 6 1.3 9 3.5 9 8.500H7c-3 0-4-6-4-10 0-3.5.5-6.5 2-8.500Z',
      ],
      [cream, 'M4 32h39.500v3c0 2.8-1.7 4.5-4.5 4.500H9c-3 0-5-2.5-5-7.500Z'],
      [darkGreen, 'M5 35.500h38', 2],
      [cream, 'M20.5 20.500l3.5-3M24.5 24l3.5-3M29 26.500l3-3', 2.4],
      [darkGreen, 'M9 24.500c5 3.5 10 4.5 16 4.5', 2.2],
    ],
  },
  plate: {
    paper: 'paperYellow',
    strokes: [
      [lightSteel, 'M21 5h6v9h-6Z'],
      [ember, rect(12, 11, 24, 8.5, 3)],
      [sun, rect(9, 20.5, 30, 9, 3)],
      [blue, rect(5, 30.5, 38, 11, 3.5)],
      [shine, 'M16 14h6M13 24h7M10 34.500h9', 2],
    ],
  },
  calendar: {
    paper: 'paperBlue',
    strokes: [
      [cream, rect(6, 9, 36, 33, 6)],
      [blue, 'M6 19v-4a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v4Z'],
      [darkBlue, 'M15 5.500v7M33 5.500v7', 3.4],
      [
        orange,
        `${circle(14.5, 26, 3)}${circle(24, 26, 3)}${circle(33.5, 26, 3)}${circle(14.5, 35, 3)}`,
      ],
      ['#C9D3DE', `${circle(24, 35, 3)}${circle(33.5, 35, 3)}`],
    ],
  },
  bench: {
    paper: 'paperRed',
    strokes: [
      [steel, 'M14 34v8M34 34v8', 3.2],
      [darkSteel, rect(8, 28, 32, 7, 3.5)],
      [steel, 'M12 28V13M36 28V13', 3],
      ...barbell(13),
    ],
  },
  squat: {
    paper: 'paperBlue',
    strokes: [
      [steel, 'M17 6v35M31 6v35', 3.2],
      [darkSteel, 'M12 42h10M26 42h10', 3.6],
      [steel, 'M17 31h14', 2.6],
      ...barbell(17, 9),
    ],
  },
  deadlift: {
    paper: 'paperGreen',
    strokes: [
      [lightSteel, 'M3 27h42', 2.8],
      [darkSteel, rect(4, 19, 4, 16, 1.8)],
      [darkSteel, rect(40, 19, 4, 16, 1.8)],
      [orange, rect(9, 13, 6, 28, 2.6)],
      [orange, rect(33, 13, 6, 28, 2.6)],
      [shine, 'M12 18v7M36 18v7', 1.8],
      [steel, 'M5 42.500h38', 2.6],
    ],
  },
  phone: {
    paper: 'paperBlue',
    strokes: [
      [darkSteel, rect(12, 4, 24, 40, 5.5)],
      ['#8CC6EA', rect(15, 9, 18, 28, 2)],
      [cream, circle(24, 17.5, 3.6)],
      [cream, 'M18 33c0-7 2.5-10 6-10s6 3 6 10Z'],
      [lightSteel, 'M22 40.500h4', 2.2],
    ],
  },
  swords: {
    paper: 'paperYellow',
    strokes: [
      [lightSteel, 'M9 8l22 23M39 8L17 31', 5],
      [cream, 'M10 9l19 20M38 9L19 29', 1.5],
      [ember, 'M26.5 35.500l8.5-8.500M21.5 35.500L13 27', 4],
      [darkSteel, 'M32.5 33.500l6 6M15.5 33.500l-6 6', 4.6],
    ],
  },
  loop: {
    paper: 'paperGreen',
    strokes: [
      ['#8FD19E', 'M13 12c7-5 18-5 23 2 5 8 3 19-6 24-8 4-19 1-22-8-2-7-1-14 5-18Z'],
      [darkGreen, 'M13 12c7-5 18-5 23 2 5 8 3 19-6 24-8 4-19 1-22-8-2-7-1-14 5-18Z', 3.4],
      [cream, circle(13, 12, 5)],
      [orange, circle(13, 12, 3.2)],
    ],
  },
  lock: {
    paper: 'paperBlue',
    strokes: [
      [steel, 'M15 22v-6c0-12 18-12 18 0v6', 4.2],
      [darkBlue, rect(8, 20, 32, 23, 6)],
      [blue, rect(8, 20, 32, 19, 6)],
      [cream, 'M24 26.500a3.4 3.4 0 0 1 1.9 6.200V36h-3.800v-3.300A3.4 3.4 0 0 1 24 26.500Z'],
    ],
  },
  gym: {
    paper: 'paperYellow',
    strokes: [
      [ember, 'M5 17L24 6l19 11v4H5Z'],
      [cream, 'M8 21h32v21H8Z'],
      [darkSteel, rect(18.5, 30, 11, 12, 1.5)],
      [orange, 'M14 25.500h20', 2.4],
      [darkSteel, 'M15.5 23v5M32.5 23v5', 3],
      [steel, 'M5 42.500h38', 2.6],
    ],
  },
  friend: {
    paper: 'paperGreen',
    strokes: [
      ['#8FD19E', circle(33, 17, 6)],
      ['#8FD19E', 'M23 40c0-9 4-13.5 10-13.500S43 31 43 40Z'],
      [cream, circle(19, 15, 9)],
      [green, circle(19, 15, 7.5)],
      [cream, 'M3 42c0-12.5 6-17 16-17s16 4.5 16 17Z'],
      [green, 'M5 41c0-10.5 5.5-14.5 14-14.500S33 30.5 33 41Z'],
    ],
  },
  comment: {
    paper: 'paperBlue',
    strokes: [
      [
        blue,
        'M24 7c11 0 19 6.5 19 15.500S35 38 24 38c-2 0-4-.2-5.7-.7L10 42l1-8.200C7.5 31 5 27.2 5 22.5 5 13.5 13 7 24 7Z',
      ],
      [cream, 'M15 19.500h18M15 26.500h11', 3.2],
    ],
  },
  apple: {
    paper: 'paperRed',
    strokes: [
      [
        red,
        'M24 15c-3-2.5-7-3-10.5-.5C8 18 8 27 11.5 34c2.5 5 5 8 8 8 2 0 2.8-1 4.5-1s2.5 1 4.5 1c3 0 5.5-3 8-8C40 27 40 18 34.5 14.5 31 12 27 12.5 24 15Z',
      ],
      ['#8A5A35', 'M24 15c0-4 .5-7 3-9.5', 2.6],
      [green, 'M27 10.500c1-4 4.5-5.5 9-5.5-.5 4-4 6.5-9 5.500Z'],
      [shine, 'M13.5 24c-.2-3 .7-5 2.5-6', 2.6],
    ],
  },
  spark: {
    paper: 'paperYellow',
    strokes: [
      [
        orange,
        'M24 4l4.5 13 13-4.5-7.5 11.500L44 30.500l-13.5 1.200L31 45l-9-10-11 7.5 3.5-13L3 24.500l12.5-3.200L11 9l10.5 7Z',
      ],
      [
        sun,
        'M24.5 14l2.5 8 7-2-4 6 5.5 3.5-7 .5.5 7-5-5.5-6 4 2-7-6.5-2.5 6.8-1.700L18 18l5 3.500Z',
      ],
      [cream, circle(24, 26, 3)],
    ],
  },
  glass: {
    paper: 'paperBlue',
    strokes: [
      [cream, 'M11 6h26l-3 33c-.2 2.2-1.6 3.500-3.7 3.500H17.7c-2.1 0-3.5-1.300-3.7-3.500Z'],
      [
        blue,
        'M13.4 18c5-3 9 3 21.300 0L32.6 37.500c-.1 1.6-1.1 2.500-2.700 2.500H18.100c-1.600 0-2.600-.9-2.700-2.500Z',
      ],
      [steel, 'M11 6h26l-3 33c-.2 2.2-1.6 3.500-3.7 3.500H17.7c-2.1 0-3.5-1.300-3.7-3.500Z', 2],
      [shine, 'M18.5 23l.9 11', 2.6],
    ],
  },
  clock: {
    paper: 'paperYellow',
    strokes: [
      [darkSteel, 'M12 38l-3.500 4.500M36 38l3.500 4.500', 4],
      [orange, circle(24, 24, 18)],
      [cream, circle(24, 24, 13.5)],
      [darkSteel, 'M24 15.500V24l6 4', 3.2],
      [orange, circle(24, 24, 2)],
    ],
  },
} satisfies Record<string, Art>;

export type EmblemName = keyof typeof emblems;
