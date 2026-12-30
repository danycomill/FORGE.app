/**
 * Los dibujos de los alimentos, hechos para Forge sobre una grilla de 48. Cada trazo es un relleno
 * (`[color, camino]`) o una línea (`[color, camino, grosor]`), y se pintan en orden.
 */
export type Stroke = readonly [color: string, path: string, width?: number];
type Paper = 'paperRed' | 'paperGreen' | 'paperYellow' | 'paperBlue';
export type FoodArt = { paper: Paper; strokes: readonly Stroke[] };

/** Una elipse, girada `deg` grados. */
function oval(x: number, y: number, rx: number, ry = rx, deg = 0): string {
  const turn = (deg * Math.PI) / 180;
  const dx = +(rx * Math.cos(turn)).toFixed(2);
  const dy = +(rx * Math.sin(turn)).toFixed(2);
  const arc = `A${rx} ${ry} ${deg} 1 0`;
  return `M${x - dx} ${y - dy}${arc} ${x + dx} ${y + dy}${arc} ${x - dx} ${y - dy}Z`;
}
/** Un trazo por punto, todos con el mismo color. */
const dots = (color: string, r: number, ...at: readonly (readonly [number, number])[]): Stroke => [
  color,
  at.map(([x, y]) => oval(x, y, r)).join(''),
];

const leafGreen = '#4FA35A';
const darkGreen = '#2F7D43';
const wood = '#8A5A35';
const shine = '#FFFFFF99';
const bone = '#FFF4E3';
const leafAt = (x: number, y: number, deg = -28): Stroke => [leafGreen, oval(x, y, 5.5, 2.8, deg)];
const stem = (x: number, y: number): Stroke => [wood, `M${x} ${y}c0-4 .5-6 2.5-8`, 2.4];

const round = (color: string, paper: Paper, ...more: Stroke[]): FoodArt => ({
  paper,
  strokes: [
    [color, oval(24, 27, 15, 14)],
    stem(24, 15),
    leafAt(32, 10),
    [shine, 'M14 25c.4-3.6 2-6 4.6-7.4', 2.4],
    ...more,
  ],
});
const cluster = (color: string, dark: string): FoodArt => {
  const at = [
    [17, 19],
    [24, 17],
    [31, 19],
    [14.5, 25.5],
    [21, 25],
    [27.5, 25],
    [33.5, 25.5],
    [18, 32],
    [24, 32],
    [30, 32],
    [21.5, 38],
    [27, 38],
  ] as const;
  return {
    paper: 'paperRed',
    strokes: [
      [dark, 'M12 22c0-7 24-7 24 0 0 9-6 19-12 19s-12-10-12-19Z'],
      dots(color, 4, ...at),
      dots(shine, 1, ...at.map(([x, y]) => [x - 1.3, y - 1.3] as const)),
      [
        leafGreen,
        'M24 15c-3 1-7 0-9-3 3-1 6-.5 7.5.5L24 7l1.5 5.5c1.5-1 4.5-1.5 7.5-.5-2 3-6 4-9 3Z',
      ],
    ],
  };
};
const bowl = (fill: string, ...top: Stroke[]): FoodArt => ({
  paper: 'paperYellow',
  strokes: [
    [fill, 'M8 25c1-9 8-13 16-13s15 4 16 13Z'],
    ...top,
    ['#4C86B8', 'M6 24h36c0 9-6 16-12 17H18C12 40 6 33 6 24Z'],
    ['#FFFFFF66', 'M11 29c1 4 3 6.5 6 8', 2.4],
  ],
});
const fillet = (color: string, line: string, skin: string, paper: Paper): FoodArt => ({
  paper,
  strokes: [
    [skin, 'M6 31c5-13 18-20 33-18 3 .5 4 4 2 7C35 31 24 38 11 37c-4 0-6-3-5-6Z'],
    [color, 'M7 28c5-11 17-17 31-15.5 3 .3 3.5 3 2 5.5C34 27 23 33 11 32.5c-4 0-5-2-4-4.5Z'],
    [line, 'M15 21c3 2 4 6 3 10.5M22 16.5c4 2.5 5.5 7 4.5 12M30 13.5c3.5 2.5 5 5.5 4.5 9.5', 1.8],
  ],
});
const leaf = (color: string, vein: string, paper: Paper = 'paperGreen'): FoodArt => ({
  paper,
  strokes: [
    [color, 'M24 5c10 5 14 14 12 23-1.5 5-6 8-12 8s-10.5-3-12-8C10 19 14 10 24 5Z'],
    [vein, 'M24 12v31M24 20l6-4M24 20l-6-4M24 28l8-5M24 28l-8-5', 2],
  ],
});
const curly = (color: string, vein: string): FoodArt => ({
  paper: 'paperGreen',
  strokes: [
    [
      color,
      `${oval(24, 12, 7)}${oval(15, 17, 6.5)}${oval(33, 17, 6.5)}${oval(12, 26, 6)}${oval(36, 26, 6)}${oval(17, 32, 5.5)}${oval(31, 32, 5.5)}${oval(24, 23, 11)}`,
    ],
    [vein, 'M24 14v29M24 22l7-5M24 22l-7-5M24 30l9-5M24 30l-9-5', 2.2],
  ],
});
const head = (color: string, vein: string): FoodArt => ({
  paper: 'paperGreen',
  strokes: [
    [color, oval(24, 25, 17, 16)],
    [vein, 'M24 40c0-10-1-18-6-25M24 32c4-3 8-8 9-15M23 27c-4-1-9-1-14 1M25 36c5 0 10-3 14-8', 2],
  ],
});
const pod = (shell: string, pea: string): FoodArt => ({
  paper: 'paperGreen',
  strokes: [
    [shell, 'M6 14c2 16 16 26 34 23 3-.5 4-3 1-5C29 29 19 22 13 12c-2-3-7-2-7 2Z'],
    dots(pea, 4, [14, 21], [20.5, 27.5], [28.5, 32]),
    [darkGreen, 'M9 12c-2-1-3-3-3-5', 2.4],
  ],
});
const pile = (color: string, dark: string, paper: Paper): FoodArt => ({
  paper,
  strokes: [
    [color, `${oval(16, 18, 8, 5.5, -35)}${oval(31, 17, 8, 5.5, 30)}`],
    [dark, `${oval(13, 31, 8, 5.5, 25)}${oval(35, 30, 8, 5.5, -40)}`],
    [color, oval(24, 28, 8.5, 5.8, 8)],
    [
      shine,
      'M20 25.5c1.5-.8 3-1 4.5-.9M12.5 17.5c.8-1.5 2-2.5 3.5-3M30 13.8c1.5.2 3 .9 4 1.9',
      1.8,
    ],
  ],
});
const root = (color: string, mark: string, paper: Paper): FoodArt => ({
  paper,
  strokes: [
    [color, 'M8 30c-2-9 5-17 15-19 9-2 17 3 18 11 1 9-7 16-17 17-8 1-14-2-16-9Z'],
    [mark, 'M16 21l3-1M28 17l3 1M33 27l-3 1M20 32l3 .5M14 29l1.5 1', 2.2],
  ],
});
const slab = (color: string, fat: string, mark: string): FoodArt => ({
  paper: 'paperYellow',
  strokes: [
    [fat, 'M7 26C6 15 15 9 26 10c10 1 16 7 15 15-1 9-9 14-19 13C13 38 8 34 7 26Z'],
    [color, 'M11 26c-1-8 6-12 15-12 7 1 12 5 11 11-1 6-7 9-15 9-7 0-10.5-3-11-8Z'],
    [mark, 'M17 22l12-4M18 28l14-5M23 32l9-3.5', 2.2],
  ],
});
const drink = (liquid: string, paper: Paper, foam = liquid): FoodArt => ({
  paper,
  strokes: [
    ['#FFFFFF', 'M12 7h24l-3 32c-.2 2-1.5 3-3.5 3h-11c-2 0-3.3-1-3.5-3Z'],
    [liquid, 'M14 16h20l-2.2 21c-.1 1.5-1 2.3-2.5 2.3H18.7c-1.5 0-2.4-.8-2.5-2.3Z'],
    [foam, 'M14 14.5h20l-.6 6H14.6Z'],
    ['#8FA3B5', 'M12 7h24l-3 32c-.2 2-1.5 3-3.5 3h-11c-2 0-3.3-1-3.5-3Z', 1.8],
  ],
});

const art = {
  apple: {
    paper: 'paperRed',
    strokes: [
      [
        '#E5483B',
        'M24 15c-3-3-15-4-15 9 0 10 6 18 11 18 2 0 3-1 4-1s2 1 4 1c5 0 11-8 11-18 0-13-12-12-15-9Z',
      ],
      stem(24, 16),
      leafAt(32, 9),
      [shine, 'M14 25c0-3.5 1-5.5 3.5-6.5', 2.6],
    ],
  },
  banana: {
    paper: 'paperYellow',
    strokes: [
      ['#F6C330', 'M11 9c-2 17 8 31 27 31 4 0 5-5 1-6C27 31 20 22 19 9c0-3-7.5-3-8 0Z'],
      ['#D99A16', 'M14.5 12c1 13 8 22 21 25', 1.8],
      [wood, 'M11 9c0-2 1-4 2-5h4c1 1 2 3 2 5Z'],
      [wood, oval(40.5, 37.2, 2, 2.8)],
    ],
  },
  orange: {
    paper: 'paperYellow',
    strokes: [
      ['#F58A1F', oval(24, 24, 18)],
      ['#FFE3B5', oval(24, 24, 15)],
      ['#FFA63D', oval(24, 24, 13)],
      ['#FFE3B5', 'M24 11v26M11 24h26M14.8 14.8l18.4 18.4M33.2 14.8 14.8 33.2', 2],
    ],
  },
  mandarin: round('#F7942B', 'paperYellow', ['#D9741A', oval(24, 15.5, 3, 1.2)]),
  lemon: {
    paper: 'paperYellow',
    strokes: [
      [
        '#F7D038',
        'M8 38c-2-3-1-5 0-7C9 19 18 10 30 9c2-1 5-2 8 1s2 6 1 8c-1 12-10 20-22 21-2 1-6 2-9-1Z',
      ],
      [shine, 'M15 27c1.5-5 5-9 10-11', 2.6],
    ],
  },
  strawberry: {
    paper: 'paperRed',
    strokes: [
      ['#E8404A', 'M24 43C16 40 8 28 9 19c1-6 8-7 15-4 7-3 14-2 15 4 1 9-7 21-15 24Z'],
      dots('#FFD98A', 1.2, [16, 22], [24, 21], [32, 22], [19.5, 28], [28.5, 28], [24, 34]),
      [
        leafGreen,
        'M24 17c-4 2-10 1-13-3 4-2 8-1.5 10.5 0L24 7l2.5 7c2.5-1.5 6.5-2 10.5 0-3 4-9 5-13 3Z',
      ],
    ],
  },
  mango: {
    paper: 'paperYellow',
    strokes: [
      ['#F7A72E', 'M10 32C7 22 17 9 30 10c9 1 12 11 8 20-4 8-12 12-19 11-4-1-8-4-9-9Z'],
      ['#EC6A3C', 'M28 10c10-1 14 10 10 20-2 4-5 7-9 9 5-9 6-19-1-29Z'],
      stem(30, 11),
      [shine, 'M15 29c0-4 2-8 5-11', 2.6],
    ],
  },
  blueberry: {
    paper: 'paperBlue',
    strokes: [
      ['#3F5FA8', oval(16, 29, 10)],
      ['#5577C2', oval(32, 30, 10)],
      ['#4A6BB5', oval(24, 16, 10)],
      [
        '#23396F',
        `${oval(24, 13, 3.5, 2.5)}${oval(14.5, 27, 3.5, 2.5, -20)}${oval(33.5, 28, 3.5, 2.5, 20)}`,
      ],
      [shine, 'M17 18c.3 1.5 1 2.6 2 3.5M9 31c.3 1.5 1 2.6 2 3.5M25.5 33c.4 1.3 1 2.2 2 3', 2],
    ],
  },
  kiwi: {
    paper: 'paperGreen',
    strokes: [
      ['#8B6B3D', oval(24, 24, 18, 17)],
      ['#8CC63F', oval(24, 24, 15.5, 14.5)],
      ['#F1F6CF', oval(24, 24, 5.5, 4.8)],
      dots(
        '#2E3320',
        1.2,
        [24, 15.5],
        [30, 17.8],
        [33, 23.5],
        [30.5, 29.8],
        [24, 32.5],
        [17.5, 29.8],
        [15, 23.5],
        [18, 17.8],
      ),
    ],
  },
  pear: {
    paper: 'paperGreen',
    strokes: [
      [
        '#B9CF47',
        'M24 11c-5 0-6 5-7 10-1 4-7 6-7 12.5C10 40 16 43 24 43s14-3 14-9.5C38 27 32 25 31 21c-1-5-2-10-7-10Z',
      ],
      stem(24, 12),
      leafAt(32, 7),
      [shine, 'M15 33c.4-3 2-4.6 4-6', 2.6],
    ],
  },
  peach: round('#FBA26B', 'paperRed', ['#E9744C', 'M25 14c5 6 6 16 1 26', 2.2]),
  plum: round('#7A3F86', 'paperRed', ['#5A2A66', 'M25 14c5 6 6 16 1 26', 2.2]),
  watermelon: {
    paper: 'paperGreen',
    strokes: [
      ['#2F8F4A', 'M4 18h40c0 13-9 22-20 22S4 31 4 18Z'],
      ['#EAF7D5', 'M7.5 18h33c0 11-7.5 18.5-16.5 18.5S7.5 29 7.5 18Z'],
      ['#EF4F55', 'M10 18h28c0 9.5-6.3 16-14 16s-14-6.5-14-16Z'],
      dots('#2B2B2B', 1.3, [17, 22], [24, 22], [31, 22], [20.5, 27.5], [27.5, 27.5]),
    ],
  },
  melon: {
    paper: 'paperGreen',
    strokes: [
      ['#9DBB5A', 'M5 14c3 16 14 26 32 25 5-.3 6-3 5-5C28 34 16 26 12 12c-2-3-8-2-7 2Z'],
      ['#FFB765', 'M11 11c5 14 16 23 31 23 2-1 2-3 1-5C32 27 21 20 18 9c-2-3-8-2-7 2Z'],
      ['#FFE0B0', 'M18 9c3 11 14 18 25 20', 2],
    ],
  },
  papaya: {
    paper: 'paperYellow',
    strokes: [
      ['#E3A02B', 'M24 4c6 0 7 6 10 13 4 9 1 27-10 27S10 26 14 17c3-7 4-13 10-13Z'],
      ['#FF8A4C', 'M24 8c4 0 5 5 7.5 11 3 8 1 21-7.5 21s-10.5-13-7.5-21C19 13 20 8 24 8Z'],
      ['#FFD0A0', oval(24, 28, 4.5, 8)],
      dots('#33302C', 1.5, [24, 22.5], [22.5, 26.5], [25.5, 27.5], [22.7, 31], [25.2, 33]),
    ],
  },
  avocado: {
    paper: 'paperGreen',
    strokes: [
      [
        '#3E6B34',
        'M24 4c6 0 8 6 10 12 1.5 4 4 7 4 13 0 9-6 15-14 15s-14-6-14-15c0-6 2.5-9 4-13C16 10 18 4 24 4Z',
      ],
      [
        '#D6E68A',
        'M24 8c4 0 5.5 5 7 10s3.5 7 3.5 11.5C34.5 36 30 40.5 24 40.5S13.5 36 13.5 29.5C13.5 25 15.5 23 17 18s3-10 7-10Z',
      ],
      ['#8A5A35', oval(24, 30, 6.5)],
      [shine, 'M20.5 29c.3-1.5 1.2-2.5 2.5-3', 1.8],
    ],
  },
  raspberry: cluster('#E4577A', '#B7345A'),
  blackberry: cluster('#5B4378', '#33254A'),
  cherry: {
    paper: 'paperRed',
    strokes: [
      ['#6B8E3D', 'M15 30C17 19 23 11 34 7M34 31c-1-10-1-17 0-24', 2.4],
      leafAt(27, 8, 12),
      ['#C9263B', `${oval(15, 34, 8.5)}${oval(34, 34, 8.5)}`],
      [shine, 'M10.5 33c.4-1.8 1.3-2.8 2.8-3.4M29.5 33c.4-1.8 1.3-2.8 2.8-3.4', 2.2],
    ],
  },
  fig: {
    paper: 'paperRed',
    strokes: [
      [
        '#5E3A6E',
        'M24 5c3 0 3 5 5 9 2 5 10 8 10 17 0 8-6 13-15 13S9 39 9 31c0-9 8-12 10-17 2-4 2-9 5-9Z',
      ],
      ['#F4DDC8', 'M24 15c2 5 10 8 10 16 0 6-4 9-10 9s-10-3-10-9c0-8 8-11 10-16Z'],
      ['#D2566B', oval(24, 31, 6.5, 6)],
      dots('#FBE3B0', 1, [22, 29], [26, 29], [24, 32], [21.5, 33.5], [26.5, 33.5]),
    ],
  },
  pomegranate: {
    paper: 'paperRed',
    strokes: [
      ['#C93240', oval(24, 28, 16, 15)],
      ['#C93240', 'M18 15l-1-9 4 3 3-4 3 4 4-3-1 9Z'],
      ['#FCE3C6', oval(24, 28, 10.5, 9.5)],
      dots(
        '#D8283E',
        2.2,
        [20, 24],
        [25, 23],
        [29.5, 26],
        [18.5, 29],
        [23.5, 28.5],
        [28, 31],
        [22, 33.5],
      ),
    ],
  },
  guava: {
    paper: 'paperGreen',
    strokes: [
      ['#9CBF4B', oval(24, 24, 18, 17)],
      ['#F7B2A8', oval(24, 24, 14.5, 13.5)],
      ['#EE7F80', oval(24, 24, 9, 8)],
      dots('#FFF0D2', 1.2, [24, 19.5], [28.5, 22], [28, 27], [24, 29], [19.5, 27], [19.5, 21.5]),
    ],
  },
  grapes: {
    paper: 'paperRed',
    strokes: [
      stem(24, 13),
      leafAt(33, 10),
      dots('#7B4FA0', 5, [14, 19], [24, 18], [34, 19], [19, 26.5], [29, 26.5], [24, 34], [24, 41]),
      dots(
        shine,
        1.2,
        [12.5, 17.5],
        [22.5, 16.5],
        [32.5, 17.5],
        [17.5, 25],
        [27.5, 25],
        [22.5, 32.5],
      ),
    ],
  },
  pineapple: {
    paper: 'paperYellow',
    strokes: [
      [
        darkGreen,
        'M24 18c-6-2-9-6-9-11 4 1 6 3 7 5 0-4 1-7 2-9 1 2 2 5 2 9 1-2 3-4 7-5 0 5-3 9-9 11Z',
      ],
      ['#F2B632', oval(24, 30, 12, 14)],
      [
        '#C98A1B',
        'M14 24l18 16M13 31l12 12M20 17.5l15 14M34 24 16 40M35 31 23 43M28 17.5l-15 14',
        1.5,
      ],
    ],
  },
  potato: root('#D9AE6E', '#B08445', 'paperYellow'),
  sweetPotato: {
    paper: 'paperRed',
    strokes: [
      ['#B4573A', 'M4 35c4-3 5-9 10-15 6-7 16-11 23-9 5 1 7 5 5 10-3 8-12 15-22 17-6 1-10 0-16 1Z'],
      ['#8E3F28', 'M17 24l3-1.5M28 18l3-.5M31 26l-3 1.5M20 32l3-.5', 2.2],
    ],
  },
  yuca: {
    paper: 'paperYellow',
    strokes: [
      [
        '#7A5236',
        'M5 38c-1-3 3-7 8-12C20 18 28 10 36 7c4-1 8 3 7 7-3 9-11 17-20 23-7 4-15 6-18 1Z',
      ],
      ['#FFF6E4', oval(37.5, 12.5, 5, 7, 45)],
      ['#5B3A24', 'M14 31l3 2M20 24l3 2M27 18l3 2', 2],
    ],
  },
  broccoli: {
    paper: 'paperGreen',
    strokes: [
      ['#A9CF6B', 'M19 24h10l2 14c.5 3-1.5 5-4 5h-6c-2.5 0-4.5-2-4-5Z'],
      ['#A9CF6B', 'M21 31l-8-7M27 31l8-7', 5],
      [
        '#3C8F4A',
        `${oval(12, 19, 7.5)}${oval(36, 19, 7.5)}${oval(19, 13, 7.5)}${oval(29, 13, 7.5)}${oval(24, 20, 9)}`,
      ],
      dots(
        '#67B568',
        1.5,
        [11, 16],
        [18, 10],
        [28.5, 10],
        [36.5, 16],
        [24, 17],
        [19.5, 21],
        [29, 21],
      ),
    ],
  },
  cauliflower: {
    paper: 'paperGreen',
    strokes: [
      ['#7DB85A', 'M6 24c0 11 8 19 18 19s18-8 18-19c-5 0-8 3-10 7H16c-2-4-5-7-10-7Z'],
      [
        '#FBF3DF',
        `${oval(14, 21, 7.5)}${oval(34, 21, 7.5)}${oval(20, 14, 7.5)}${oval(29, 14, 7.5)}${oval(24, 24, 10)}`,
      ],
      dots(
        '#E3D5B2',
        1.5,
        [13, 19],
        [20, 12],
        [29, 12],
        [35, 19],
        [24, 20],
        [19.5, 25],
        [28.5, 25],
      ),
    ],
  },
  carrot: {
    paper: 'paperYellow',
    strokes: [
      [leafGreen, 'M34 15c-1-5 0-9 2-12M35 14c2-4 6-6 9-6M34 14c-4-3-6-6-6-9', 3.2],
      ['#F5822B', 'M7 42C5 41 9 27 21 15c5-5 11-5 14-2s3 9-2 14C21 39 9 44 7 42Z'],
      ['#CC5F14', 'M18 21l4 4M26 24l-4-4M14 31l3 3M29 16l3 3', 2],
    ],
  },
  spinach: leaf('#3F9850', '#BFE3B4'),
  chard: leaf('#3F9850', '#E0506A'),
  arugula: {
    paper: 'paperGreen',
    strokes: [
      [
        '#58A84F',
        'M24 4c5 2 7 6 6 10 5-1 8 1 9 4-2 4-6 5-9 4 3 1 6 4 6 7-3 3-7 2-9 0l-1 6h-4l-1-6c-2 2-6 3-9 0 0-3 3-6 6-7-3 1-7 0-9-4 1-3 4-5 9-4-1-4 1-8 6-10Z',
      ],
      ['#CDE8B8', 'M24 10v33', 2],
    ],
  },
  kale: curly('#2F7D55', '#B9DEB2'),
  lettuce: curly('#7CC05A', '#E2F3C6'),
  cabbage: head('#A5CF74', '#6FA048'),
  brussels: head('#7DB65A', '#4B8638'),
  corn: {
    paper: 'paperYellow',
    strokes: [
      ['#F7C934', 'M24 4c6 3 9 11 8 22-.5 8-4 14-8 14s-7.5-6-8-14c-1-11 2-19 8-22Z'],
      ['#D9A21B', 'M20 10v26M24 6v32M28 10v26M17 15h14M16 21h16M16 27h16', 1.4],
      ['#5DA84E', 'M24 44C13 43 8 34 10 21c5 3 9 9 14 23ZM24 44c11-1 16-10 14-23-5 3-9 9-14 23Z'],
    ],
  },
  peas: pod('#5FAE4B', '#A5DB74'),
  edamame: pod('#7FAE4A', '#CBE58B'),
  greenBeans: {
    paper: 'paperGreen',
    strokes: [
      ['#3E8E46', 'M8 12c4 14 14 24 30 28', 6],
      ['#68B355', 'M16 7c2 14 10 24 25 28', 6],
      ['#8FCB73', 'M6 24c4 9 11 16 21 19', 6],
    ],
  },
  onion: {
    paper: 'paperRed',
    strokes: [
      [
        '#B65C8E',
        'M24 5c0 7 4 9 9 12 5 3 8 7 8 12 0 7-8 12-17 12S7 36 7 29c0-5 3-9 8-12 5-3 9-5 9-12Z',
      ],
      [
        '#E9B9D2',
        'M24 14c-6 8-8 17-3 26M24 14c6 8 8 17 3 26M17 20c-5 5-6 11-3 17M31 20c5 5 6 11 3 17',
        1.8,
      ],
      [wood, 'M20 42l1 3M24 42v3M28 42l-1 3', 1.8],
    ],
  },
  garlic: {
    paper: 'paperYellow',
    strokes: [
      [
        '#FFFDF6',
        'M23 4h3c0 6 2 9 7 13 5 3 8 7 8 12 0 7-7 12-17 12S7 36 7 29c0-5 3-9 8-12 5-4 8-7 8-13Z',
      ],
      [
        '#C9B79A',
        'M23 4h3c0 6 2 9 7 13 5 3 8 7 8 12 0 7-7 12-17 12S7 36 7 29c0-5 3-9 8-12 5-4 8-7 8-13Z',
        1.8,
      ],
      ['#C9B79A', 'M23 15c-5 8-6 17-2 25M26 15c5 8 6 17 2 25', 1.8],
    ],
  },
  cucumber: {
    paper: 'paperGreen',
    strokes: [
      ['#3F8E4A', 'M6 17c-1-5 3-9 8-8l24 12c5 3 6 9 3 14s-9 6-14 3L9 26c-2-2-3-5-3-9Z'],
      ['#3F8E4A', oval(33, 29, 10.5)],
      ['#DDF0B4', oval(33, 29, 8.2)],
      dots('#8DBB5C', 1.3, [33, 24.5], [37, 27.5], [35.5, 32.5], [30.5, 32.5], [29, 27.5]),
    ],
  },
  zucchini: {
    paper: 'paperGreen',
    strokes: [
      ['#3C7D3E', 'M6 34c-1-5 2-8 7-11L33 10c4-2 8 0 9 3 1 4-1 7-4 9L19 38c-5 4-12 2-13-4Z'],
      ['#7FB45E', 'M12 32l24-17M16 36l22-17', 1.8],
      ['#A9C56A', 'M36 11l3-5 5 4-3 5Z'],
    ],
  },
  mushroom: {
    paper: 'paperYellow',
    strokes: [
      ['#FFF6E8', 'M18 24h12l1.5 13c.3 3-1.5 5-4 5h-7c-2.5 0-4.3-2-4-5Z'],
      ['#B98A62', 'M5 25C5 13 13 6 24 6s19 7 19 19c0 3-2 4-4 4H9c-2 0-4-1-4-4Z'],
      [
        '#E6CBAA',
        `${oval(17, 15, 3.5, 2.5, -25)}${oval(29, 13, 3, 2.2, 15)}${oval(34, 21, 2.5, 2)}`,
      ],
    ],
  },
  pepper: {
    paper: 'paperRed',
    strokes: [
      [
        '#E03E36',
        'M24 14c-4-4-15-3-15 8 0 9 4 20 10 20 2 0 3-1.5 5-1.5S27 42 29 42c6 0 10-11 10-20 0-11-11-12-15-8Z',
      ],
      ['#B32A26', 'M19 17c-2 7-1 15 1 22M29 17c2 7 1 15-1 22', 1.8],
      [leafGreen, 'M22 5h4l1 8c-2 2-4 2-6 0Z'],
      [shine, 'M13.5 23c0-2.5 1-4 2.5-4.5', 2.4],
    ],
  },
  tomato: {
    paper: 'paperRed',
    strokes: [
      ['#E4473A', oval(24, 28, 17, 14.5)],
      [darkGreen, 'M24 17c-4 3-9 3-12 0 4-2 7-3 10-2l1-8h3l0 8c3-1 6 0 10 2-3 3-8 3-12 0Z'],
      [shine, 'M12 28c.3-3 1.3-4.6 3-5.8', 2.4],
    ],
  },
  asparagus: {
    paper: 'paperGreen',
    strokes: [
      ['#6BAE52', 'M14 44V18M24 44V12M34 44V18', 6],
      [
        '#3E7F46',
        'M14 5c4 5 5 9 3 15h-6c-2-6-1-10 3-15ZM24 2c4 5 5 9 3 15h-6c-2-6-1-10 3-15ZM34 5c4 5 5 9 3 15h-6c-2-6-1-10 3-15Z',
      ],
      ['#3E7F46', 'M12 28l4-3M22 26l4-3M32 28l4-3M12 36l4-3M22 34l4-3M32 36l4-3', 1.8],
      ['#E0683A', 'M9 38h30', 3],
    ],
  },
  eggplant: {
    paper: 'paperRed',
    strokes: [
      [
        '#5B3478',
        'M33 12c5 3 5 9 1 15-3 5-5 6-8 10-5 6-14 7-18 2s-2-13 4-17c5-3 6-4 9-7 4-4 8-6 12-3Z',
      ],
      [leafGreen, 'M38 5l4 3-4 5c2 2 1 6-1 8-1-3-3-4-5-4s-4-2-5-5c3-1 6-2 8-1Z'],
      [shine, 'M11 33c.5-3 2-5 4.5-6.5', 2.6],
    ],
  },
  celery: {
    paper: 'paperGreen',
    strokes: [
      [darkGreen, `${oval(14, 10, 6, 5)}${oval(24, 7, 6, 5)}${oval(34, 10, 6, 5)}`],
      ['#9CCB62', 'M17 43c-2-9-3-19-3-30M24 43V10M31 43c2-9 3-19 3-30', 6.5],
      ['#D8EDB0', 'M17 40c-1.5-8-2.5-17-2.5-26M24 40V12M31 40c1.5-8 2.5-17 2.5-26', 1.6],
    ],
  },
  beet: {
    paper: 'paperRed',
    strokes: [
      ['#4F9A4B', 'M24 18C20 12 17 9 13 6M24 18V4M24 18c4-6 7-9 11-12', 4.2],
      ['#C23A6B', 'M24 19V9', 2.2],
      [
        '#9A2352',
        'M24 45c-1-3-2-4-5-5-6-2-10-6-10-12 0-7 6-11 15-11s15 4 15 11c0 6-4 10-10 12-3 1-4 2-5 5Z',
      ],
      [shine, 'M14 28c.2-2.5 1.2-4 3-5', 2.4],
    ],
  },
  pumpkin: {
    paper: 'paperYellow',
    strokes: [
      ['#E9801E', `${oval(13, 28, 9, 12.5)}${oval(35, 28, 9, 12.5)}`],
      ['#F79A3A', oval(24, 28, 10, 14)],
      ['#C9640F', 'M18 17c-3 7-3 15 0 22M30 17c3 7 3 15 0 22', 1.8],
      ['#5B8A3C', 'M22 15c0-4-1-6-3-8l4-2c2 2 3 5 3 10Z'],
    ],
  },
  breast: {
    paper: 'paperGreen',
    strokes: [
      [
        '#C98743',
        'M7 21C5 11 14 5 24 8c5 1 9 4 13 9 4 6 7 14 6 21-.3 3-3 4-5 2-4-3-8-4-14-4C14 36 9 30 7 21Z',
      ],
      [
        '#F0C48A',
        'M10 21c-1-7 5-12 13-9.5 5 1.5 8 4 11 8.5 3 5 5 10 5.5 15-4-3-9-4-15-4-8 0-13-4-14.5-10Z',
      ],
      ['#A9662B', 'M16 19l9-5M19 25l12-7M26 29l9-5.5', 2.4],
    ],
  },
  drumstick: {
    paper: 'paperRed',
    strokes: [
      [bone, 'M30 30l8 8', 6],
      [bone, `${oval(41, 37, 3.6)}${oval(37, 41, 3.6)}`],
      ['#C9782F', 'M8 22C6 12 15 4 25 7c9 3 13 12 9 20-2 5-6 7-11 7-8 0-14-5-15-12Z'],
      ['#EBAA62', 'M13 20c0-5 4-9 9-9', 3],
    ],
  },
  wings: {
    paper: 'paperRed',
    strokes: [
      [
        '#C9782F',
        'M6 16c0-6 6-9 11-6 4 2 6 6 7 11 4-5 9-7 14-5 6 2 6 9 1 12-5 4-10 9-16 9-7 0-9-6-11-11-1-3-6-5-6-10Z',
      ],
      ['#EBAA62', 'M12 14c3 1 5 3 6 7M29 23c3-2 5-3 8-3', 2.8],
      ['#9A551B', 'M21 30c1.5-2 2.5-5 3-9', 2],
    ],
  },
  roast: {
    paper: 'paperYellow',
    strokes: [
      ['#E8EDF2', oval(24, 37, 20, 5.5)],
      ['#C9782F', 'M8 31c0-11 7-19 17-19 9 0 16 7 16 16 0 5-4 8-9 8H15c-4 0-7-1-7-5Z'],
      ['#A95F21', 'M28 34c-3-5 0-11 6-11 5 0 8 4 7 8-1 3-4 5-7 5Z'],
      [bone, 'M40 26l4-5', 4],
      ['#EBAA62', 'M13 27c1-5 4-8 9-9', 3],
    ],
  },
  mince: {
    paper: 'paperRed',
    strokes: [
      [
        '#A9443B',
        'M5 34c0-6 4-9 7-11 1-7 6-12 13-11 6 0 10 5 11 10 4 2 7 6 7 12 0 4-3 6-7 6H12c-4 0-7-2-7-6Z',
      ],
      [
        '#D97565',
        'M13 27c2-3 5-3 7 0M22 20c2-3 5-3 7 0M27 29c2-3 5-3 7 0M17 35c2-3 5-3 7 0M30 36c2-2 4-2 6 0',
        2.8,
      ],
    ],
  },
  steak: slab('#C24A43', '#FBE3D2', '#9B312D'),
  chop: {
    paper: 'paperRed',
    strokes: [
      ['#FBE0D0', 'M6 24C6 13 15 6 26 8c10 2 17 9 16 18-1 10-11 15-21 14C12 39 6 33 6 24Z'],
      ['#E59382', 'M11 24c0-8 7-12 15-11 7 1 12 6 11 13-1 6-8 10-16 9-6-1-10-5-10-11Z'],
      ['#FBE0D0', 'M17 28c4-4 10-5 15-3', 2.4],
      [bone, oval(20, 20, 3.2)],
    ],
  },
  ribs: {
    paper: 'paperRed',
    strokes: [
      [bone, 'M12 6v36M20 6v36M28 6v36M36 6v36', 4.5],
      ['#A34A2C', 'M6 15c0-3 2-4 4-4h28c2 0 4 1 4 4v18c0 3-2 4-4 4H10c-2 0-4-1-4-4Z'],
      ['#7E3119', 'M16 13v22M24 13v22M32 13v22', 2.2],
      ['#D27C4E', 'M10 16v9M20 16v9M28 16v9M36 16v9', 2],
    ],
  },
  bacon: {
    paper: 'paperRed',
    strokes: [
      [
        '#B8433B',
        'M12 5c-5 7 5 12 0 19s5 12 0 19M26 5c-5 7 5 12 0 19s5 12 0 19M39 5c-5 7 5 12 0 19s5 12 0 19',
        9,
      ],
      [
        '#FBD9C4',
        'M12 5c-5 7 5 12 0 19s5 12 0 19M26 5c-5 7 5 12 0 19s5 12 0 19M39 5c-5 7 5 12 0 19s5 12 0 19',
        2.6,
      ],
    ],
  },
  ham: {
    paper: 'paperRed',
    strokes: [
      ['#C9685C', 'M7 22C7 12 15 6 25 7s17 9 16 19-10 15-19 14S7 32 7 22Z'],
      ['#F5AFA5', 'M11 22c0-7 6-12 14-11s13 7 12 14-8 11-15 10-11-6-11-13Z'],
      ['#FFF1E4', oval(25, 22, 4.5, 4)],
      ['#C9685C', oval(25, 22, 1.8, 1.6)],
    ],
  },
  salami: {
    paper: 'paperRed',
    strokes: [
      ['#7E2A2B', oval(29, 20, 15)],
      ['#B23A3C', oval(29, 20, 12.5)],
      ['#7E2A2B', oval(18, 29, 14)],
      ['#C94A49', oval(18, 29, 11.7)],
      dots(
        '#FBE0D2',
        1.7,
        [14, 25],
        [21, 23.5],
        [23, 30],
        [17, 31],
        [12, 32],
        [19, 37],
        [33, 14],
        [37, 21],
        [28, 12],
      ),
    ],
  },
  sausage: {
    paper: 'paperRed',
    strokes: [
      ['#A9482F', 'M10 15c2 13 11 21 26 22', 12],
      ['#D98058', 'M10.5 15c2 10 9 17 20 19', 2.6],
      ['#7E3119', 'M7 8l3 4M41 35l3 4', 2.6],
    ],
  },
  salmon: fillet('#FF9468', '#FFD9C4', '#8E9AA6', 'paperBlue'),
  whiteFish: fillet('#F7EBDD', '#D9C3AB', '#9FB1BF', 'paperBlue'),
  tuna: fillet('#B73F4B', '#E08E92', '#4B5866', 'paperBlue'),
  fish: {
    paper: 'paperBlue',
    strokes: [
      ['#4F86AE', 'M32 24l11-9c1 6 1 12 0 18Z'],
      ['#6FA9D0', 'M4 25c5-9 12-13 20-13 7 0 11 5 14 12-3 8-8 13-15 13-8 0-15-4-19-12Z'],
      ['#CFE6F4', 'M7 28c5 6 10 9 16 9 6 0 11-4 14-10-10 5-20 6-30 1Z'],
      ['#4F86AE', 'M17 15c3 6 3 13 0 20M24 20c2 0 3 1 4 3M24 27c2 0 3 1 4 3', 1.9],
      dots('#1F2F3D', 1.7, [11.5, 23]),
    ],
  },
  shrimp: {
    paper: 'paperBlue',
    strokes: [
      ['#F58A6B', 'M36 12c-10-4-24 0-26 12-2 10 8 16 17 14', 10],
      ['#FFD0BE', 'M22 8l2 8M12 14l6 6M7 25l9 0M12 36l6-6', 1.9],
      ['#E0603F', 'M27 33l9-1-3 6 4 5-10-1Z'],
      dots('#33302C', 1.6, [35, 11]),
      ['#E0603F', 'M39 12c3 2 5 5 5 9M39 10c3 0 5 1 6 3', 1.7],
    ],
  },
  mussel: {
    paper: 'paperBlue',
    strokes: [
      ['#27364A', 'M6 34C6 18 20 5 38 7c4 .5 5 4 3 7-8 14-18 24-29 25-4 0-6-2-6-5Z'],
      ['#7F93B0', 'M10 34c1-13 13-23 27-23-7 12-16 22-25 24-1 .2-2 0-2-1Z'],
      ['#F59B4C', oval(21, 26, 7, 4.5, -45)],
    ],
  },
  octopus: {
    paper: 'paperBlue',
    strokes: [
      [
        '#C65A78',
        'M14 26c-1 7-3 11-8 12M19 28c0 7-1 11-4 15M29 28c0 7 1 11 4 15M34 26c1 7 3 11 8 12',
        5,
      ],
      ['#DB7391', 'M24 4c9 0 14 7 13 15-.5 6-2 12-13 12S11.5 25 11 19C10 11 15 4 24 4Z'],
      dots('#FFFFFF', 2.8, [19, 19], [29, 19]),
      dots('#33202A', 1.5, [19.5, 19.5], [28.5, 19.5]),
    ],
  },
  egg: {
    paper: 'paperYellow',
    strokes: [
      ['#E9B98C', 'M24 5c8 0 14 13 14 22 0 9-6 15-14 15S10 36 10 27C10 18 16 5 24 5Z'],
      [shine, 'M16 25c.5-5 2-9 5-12', 2.8],
    ],
  },
  eggWhite: {
    paper: 'paperYellow',
    strokes: [
      [
        '#FFFFFF',
        'M8 25c-3-8 4-15 12-14 5-5 14-4 17 2 6 3 7 11 2 15 0 8-9 13-16 9-8 2-14-4-15-12Z',
      ],
      [
        '#D6DCE4',
        'M8 25c-3-8 4-15 12-14 5-5 14-4 17 2 6 3 7 11 2 15 0 8-9 13-16 9-8 2-14-4-15-12Z',
        1.8,
      ],
      ['#E8ECF1', 'M16 24c1-4 4-6 8-6M22 31c4 0 7-1 9-4', 2.2],
    ],
  },
  yolk: {
    paper: 'paperYellow',
    strokes: [
      ['#F29A1F', oval(24, 25, 15)],
      ['#FFB93B', oval(23, 23.5, 12)],
      [shine, 'M15 23c.5-3.5 2.5-6 5.5-7', 2.8],
    ],
  },
  friedEgg: {
    paper: 'paperYellow',
    strokes: [
      [
        '#FFFFFF',
        'M7 25c-3-8 4-15 12-14 5-6 15-5 18 2 6 3 7 11 2 15 0 9-10 14-17 9-8 2-14-4-15-12Z',
      ],
      [
        '#D6DCE4',
        'M7 25c-3-8 4-15 12-14 5-6 15-5 18 2 6 3 7 11 2 15 0 9-10 14-17 9-8 2-14-4-15-12Z',
        1.8,
      ],
      ['#FFB22E', oval(24, 24, 8.5)],
      [shine, 'M18.8 23c.4-2 1.6-3.3 3.4-4', 2],
    ],
  },
  scrambled: {
    paper: 'paperYellow',
    strokes: [
      ['#E8EDF2', oval(24, 34, 20, 7.5)],
      [
        '#F7C63C',
        `${oval(15, 28, 7.5, 6)}${oval(33, 28, 7.5, 6)}${oval(20, 20, 7.5, 6)}${oval(29, 20, 7, 6)}${oval(24, 29, 9, 6)}`,
      ],
      [
        '#FFE28A',
        'M12 26c1-2 3-3 5-2M18 18c1-2 3-2 5-1M28 19c2-1 4 0 4 2M22 28c1-2 4-2 5 0M32 27c1-1 3-1 4 1',
        2.4,
      ],
    ],
  },
  poached: {
    paper: 'paperYellow',
    strokes: [
      ['#C98E4B', 'M7 28h34c1 7-3 12-8 12H15c-5 0-9-5-8-12Z'],
      [
        '#FFFFFF',
        'M8 27C7 17 14 10 24 10s17 7 16 17c-1 5-5 3-8 5-3 1-5-1-8 1-3-2-5 0-8-1-3-2-7 0-8-5Z',
      ],
      ['#FFB22E', 'M19 18c3-4 10-3 11 2 1 4-2 6-2 12h-5c0-5-7-9-4-14Z'],
    ],
  },
  boiledEgg: {
    paper: 'paperYellow',
    strokes: [
      ['#FFFFFF', 'M24 5c8 0 14 12 14 21 0 10-6 16-14 16S10 36 10 26C10 17 16 5 24 5Z'],
      ['#D6DCE4', 'M24 5c8 0 14 12 14 21 0 10-6 16-14 16S10 36 10 26C10 17 16 5 24 5Z', 1.8],
      ['#FFB22E', oval(24, 28, 8.5)],
      [shine, 'M19 27c.4-2 1.5-3.2 3.3-3.9', 2],
    ],
  },
  noodles: bowl('#F7E4AE', [
    '#D9B45E',
    'M11 24c0-7 4-9 7-9M17 24c0-6 3-9 6-9M23 24c0-6 3-9 6-9M29 24c0-5 2-7 5-7M34 4 25 17M40 6 29 18',
    2,
  ]),
  pasta: bowl('#F2C763', [
    '#C98F2B',
    'M12 23c3-7 9-9 13-4M20 23c3-6 10-7 14-1M17 16c4-3 9-3 13 0',
    2.2,
  ]),
  rice: bowl('#FFFFFF', ['#C9CFD8', 'M14 20l3-1M20 16l3 1M27 15l3 1M33 20l-3-1M22 21l3 0', 2]),
  quinoa: bowl(
    '#E9CE94',
    dots(
      '#B98B45',
      1.2,
      [14, 21],
      [18, 17.5],
      [22, 20.5],
      [25, 15.5],
      [29, 19.5],
      [33, 21.5],
      [21, 14.8],
      [31, 16],
    ),
  ),
  oats: bowl('#EBD9B4', ['#B9955A', 'M14 21l3-2M20 16l3 1M26 20l3-1M31 17l2 2M21 21l2 0', 2.6]),
  soup: bowl('#EE8A3C', ['#FFD9A8', 'M16 21c5-3 11-3 16 0', 2.2]),
  salad: bowl(
    '#5FAE4B',
    ['#A5DB74', 'M12 23c2-6 6-8 9-7M22 23c1-5 5-8 9-7', 2.6],
    dots('#E4473A', 3, [20, 17], [32, 20]),
  ),
  soybeans: pile('#E8CF92', '#D1B06A', 'paperYellow'),
  limaBeans: pile('#C6DB9A', '#9DBB6A', 'paperGreen'),
  beans: pile('#8E4A3A', '#6B3328', 'paperRed'),
  lentils: bowl(
    '#B98549',
    dots(
      '#8E5E2A',
      2,
      [14, 21],
      [20, 21],
      [26, 21],
      [32, 21],
      [17, 17],
      [23, 17],
      [29, 17],
      [25, 14],
    ),
  ),
  almonds: {
    paper: 'paperGreen',
    strokes: [
      ['#B9743A', 'M17 6c9 5 13 13 10 21-2 5-8 7-13 4-7-4-7-15 3-25Z'],
      ['#D29A5E', 'M33 16c8 6 11 15 7 22-3 5-10 6-14 2-6-6-3-17 7-24Z'],
      [
        '#8A5226',
        'M17 12c-3 5-4 10-3 15M20 14c1 5 1 9-1 13M33 22c-3 5-4 9-3 14M36 24c1 4 1 8-1 12',
        1.6,
      ],
    ],
  },
  peanut: {
    paper: 'paperYellow',
    strokes: [
      [
        '#D9A860',
        'M9 38c-5-5-3-12 3-15 4-2 5-4 7-8 3-8 11-11 17-6 6 6 3 14-5 17-4 2-5 4-7 7-3 8-10 10-15 5Z',
      ],
      ['#A97733', 'M13 30l5 5M17 26l5 5M24 17l6 5M29 12l6 5M14 36l8-10M24 23l10-11', 1.7],
    ],
  },
  oil: {
    paper: 'paperYellow',
    strokes: [
      ['#4B5A34', 'M20 4h8v7h-8Z'],
      ['#C9B838', 'M20 11h8c0 5 6 6 6 13v16c0 2-1 4-4 4H18c-3 0-4-2-4-4V24c0-7 6-8 6-13Z'],
      ['#FFFBE6', 'M14 26h20v11H14Z'],
      ['#6B8E3D', oval(24, 31.5, 5, 3.3, -25)],
    ],
  },
  milk: drink('#F3F7FB', 'paperBlue'),
  juice: drink('#FFA63D', 'paperYellow'),
  soda: drink('#6B3A2A', 'paperRed', '#8E5540'),
  water: drink('#9CD0F2', 'paperBlue'),
  beer: {
    paper: 'paperYellow',
    strokes: [
      ['#C9A45A', 'M33 20c9-1 9 15 0 14', 3.2],
      ['#F2B02B', 'M11 15h23v24c0 2-1 4-4 4H15c-3 0-4-2-4-4Z'],
      ['#D98F14', 'M17 23v14M22.5 23v14M28 23v14', 2],
      [
        '#FFFFFF',
        `${oval(13, 13, 5)}${oval(21, 10, 6)}${oval(30, 12, 5.5)}M9 13h27v5c-2 3-5 2-6 0-1 5-6 5-7 0-2 3-6 3-7 0-3 2-6 1-7-2Z`,
      ],
    ],
  },
  coffee: {
    paper: 'paperYellow',
    strokes: [
      ['#B9C3CE', 'M35 20c8-2 9 11-1 11', 3],
      ['#FFFFFF', 'M8 16h28v13c0 7-5 11-11 11h-6C13 40 8 36 8 29Z'],
      ['#6B4128', oval(22, 16.5, 14, 4)],
      ['#B9C3CE', 'M17 9c-2-2 2-3 0-6M26 9c-2-2 2-3 0-6', 2],
    ],
  },
  wine: {
    paper: 'paperRed',
    strokes: [
      ['#FFFFFF', 'M14 5h20c2 12-1 21-10 21S12 17 14 5Z'],
      ['#8E2240', 'M13.5 13h21c0 8-3 13-10.5 13S13.5 21 13.5 13Z'],
      ['#B7A3AC', 'M24 26v15M16 42h16', 2.6],
    ],
  },
  yogurt: {
    paper: 'paperBlue',
    strokes: [
      ['#FFFFFF', 'M10 17h28l-3 22c-.3 2-2 4-4 4H17c-2 0-3.7-2-4-4Z'],
      ['#7FB6DE', 'M11.2 25h25.6l-1.4 10H12.6Z'],
      ['#FFF8EC', 'M9 17c0-6 6-6 9-9 3-3 7-3 9 1 2 3 12 2 12 8Z'],
      ['#B9C8D6', 'M8 17h32', 3],
    ],
  },
  cheese: {
    paper: 'paperYellow',
    strokes: [
      ['#F7C53A', 'M5 24 34 8c6 1 9 7 9 14v2Z'],
      ['#FFD95E', 'M5 24h38v14c0 1-1 2-2 2H7c-1 0-2-1-2-2Z'],
      ['#DDA21D', `${oval(15, 32, 3.5)}${oval(28, 30, 2.5)}${oval(35, 35, 3)}`],
    ],
  },
  butter: {
    paper: 'paperYellow',
    strokes: [
      ['#DDE4EB', 'M4 34h40l-3 6H7Z'],
      ['#FFE07A', 'M9 21h30v13H9Z'],
      ['#FFF0B0', 'M9 21l5-6h29l-4 6Z'],
      ['#EBC24D', 'M39 21l4-6v12l-4 7ZM18 21v13', 1.5],
    ],
  },
  bread: {
    paper: 'paperYellow',
    strokes: [
      [
        '#B9743A',
        'M6 17C6 9 14 7 24 7s18 2 18 10c0 4-2 6-4 7v14c0 2-1 3-3 3H13c-2 0-3-1-3-3V24c-2-1-4-3-4-7Z',
      ],
      [
        '#F6D7A4',
        'M10 17c0-5 6-6.5 14-6.5S38 12 38 17c0 3-2 4-3.5 5v14c0 1-.5 1.5-1.5 1.5H15c-1 0-1.5-.5-1.5-1.5V22C12 21 10 20 10 17Z',
      ],
      ['#D9AE6E', 'M19 18l2 1M28 17l2 1M23 25l2 1M19 31l2 0M29 30l1 1', 2],
    ],
  },
  honey: {
    paper: 'paperYellow',
    strokes: [
      ['#F2A71E', 'M11 15h26c3 4 4 8 4 13 0 7-3 11-6 14H13c-3-3-6-7-6-14 0-5 1-9 4-13Z'],
      ['#FFF6DD', oval(24, 28, 9, 6.5)],
      ['#B9743A', 'M11 8h26v7H11Z'],
      ['#F2A71E', oval(24, 28, 4, 3)],
    ],
  },
  sugar: {
    paper: 'paperBlue',
    strokes: [
      ['#FFFFFF', 'M6 24h16v16H6ZM26 24h16v16H26ZM16 7h16v14H16Z'],
      ['#A9BACB', 'M6 24h16v16H6ZM26 24h16v16H26ZM16 7h16v14H16Z', 1.8],
    ],
  },
  chocolate: {
    paper: 'paperRed',
    strokes: [
      ['#6B3A24', 'M10 5h28v38H10Z'],
      ['#8E5334', 'M13 8h9v9h-9ZM26 8h9v9h-9ZM13 20h9v9h-9ZM26 20h9v9h-9Z'],
      ['#E0683A', 'M8 31h32v13H8Z'],
    ],
  },
  cookie: {
    paper: 'paperYellow',
    strokes: [
      ['#D79A55', oval(24, 24, 18)],
      ['#F0BE7C', oval(23, 23, 14)],
      dots('#6B3A24', 2.4, [18, 17], [28, 16], [31, 25], [22, 26], [15, 28], [27, 33]),
    ],
  },
  fries: {
    paper: 'paperRed',
    strokes: [
      ['#F7C63C', 'M13 24V8M19 24V5M25 24V9M31 24V5M36 24l1-14', 4.6],
      ['#D93B30', 'M8 19c9 5 23 5 32 0l-4 23c-.2 1-1 2-2 2H14c-1 0-1.8-1-2-2Z'],
    ],
  },
  pizza: {
    paper: 'paperRed',
    strokes: [
      ['#C98540', 'M5 13C15 3 33 3 43 13l-3 5C31 10 17 10 8 18Z'],
      ['#FFD166', 'M8 18c9-8 23-8 32 0L24 45Z'],
      dots('#D9443A', 3.2, [18, 19], [29, 20], [23.5, 30]),
    ],
  },
  burger: {
    paper: 'paperYellow',
    strokes: [
      ['#D98C3F', 'M6 21C6 11 14 6 24 6s18 5 18 15Z'],
      ['#6FB54F', 'M4 22h40l-4 5-5-2-5 3-6-3-6 3-5-3-5 2Z'],
      ['#7E3E26', 'M7 28h34v6H7Z'],
      ['#D98C3F', 'M6 35h36c0 5-3 8-7 8H13c-4 0-7-3-7-8Z'],
      ['#FFE7BE', 'M16 13l2-1M24 11l2 1M31 14l2 1', 2],
    ],
  },
  can: {
    paper: 'paperBlue',
    strokes: [
      ['#A9B6C3', 'M6 17v15c0 5 8 9 18 9s18-4 18-9V17Z'],
      ['#4C86B8', 'M6 22v8c0 5 8 9 18 9s18-4 18-9v-8c0 5-8 9-18 9S6 27 6 22Z'],
      ['#DDE5EC', oval(24, 16, 18, 8)],
      ['#8E9CAA', oval(24, 16, 13, 5), 1.8],
    ],
  },
} satisfies Record<string, FoodArt>;

/**
 * Qué dibujo le toca a cada nombre. En castellano lo principal va primero ("aceite de oliva",
 * "pechuga de pollo"): gana la palabra que aparece antes, y a igual lugar, la que está más arriba.
 */
const rules: readonly (readonly [words: string, art: keyof typeof art])[] = [
  ['clara', 'eggWhite'],
  ['yema', 'yolk'],
  ['huevos? fritos?', 'friedEgg'],
  ['huevos? revueltos?|omelette?s?|tortilla de huevos?', 'scrambled'],
  ['huevos? poche', 'poached'],
  ['huevos? duros?', 'boiledEgg'],
  ['huevos?', 'egg'],
  ['pan molido', 'bread'],
  ['pechugas?|supremas?', 'breast'],
  ['alitas?|alas', 'wings'],
  ['pavo molido|carne molida|carne picada', 'mince'],
  ['muslos?|pata muslo|pollo', 'drumstick'],
  ['pavo', 'roast'],
  ['costillas?|ribs', 'ribs'],
  ['tocino|panceta|bacon', 'bacon'],
  ['jamon', 'ham'],
  ['salame|salami|chorizo|pepperoni', 'salami'],
  ['salchichas?|longaniza', 'sausage'],
  ['lomo de cerdo|chuletas?|cerdo', 'chop'],
  ['carne|bife|res|ternera|asado|lomo|churrasco|bistec|filete', 'steak'],
  ['salmon', 'salmon'],
  ['atun en lata|atun enlatado|sardinas?', 'can'],
  ['atun', 'tuna'],
  ['bacalao|tilapia|merluza', 'whiteFish'],
  ['caballa|trucha|pescado|pez', 'fish'],
  ['camaron(?:es)?|gambas?|langostinos?', 'shrimp'],
  ['mejillon(?:es)?|almejas?|ostras?', 'mussel'],
  ['pulpo|calamar(?:es)?', 'octopus'],
  ['aceite', 'oil'],
  ['fideos|ramen|tallarines', 'noodles'],
  ['pasta|espaguetis?|macarrones|ravioles|noquis', 'pasta'],
  ['arroz', 'rice'],
  ['quinoa|cuscus', 'quinoa'],
  ['avena|granola|cereal(?:es)?|muesli', 'oats'],
  ['sopa|caldo|guiso|pure', 'soup'],
  ['ensalada', 'salad'],
  ['galletas?|galletitas?', 'cookie'],
  ['papas? fritas?|patatas? fritas?', 'fries'],
  ['pizza|empanadas?', 'pizza'],
  ['hamburguesas?', 'burger'],
  ['pan|tostadas?|arepas?|bagel', 'bread'],
  ['leche|kefir', 'milk'],
  ['yogur(?:es|t)?', 'yogurt'],
  ['quesos?|mozzarella|ricota|requeson', 'cheese'],
  ['mantequilla|manteca|margarina|mayonesa', 'butter'],
  ['miel|mermelada|dulce de leche', 'honey'],
  ['azucar', 'sugar'],
  ['chocolates?|cacao', 'chocolate'],
  ['cafe|te|mate', 'coffee'],
  ['cerveza', 'beer'],
  ['vino', 'wine'],
  ['jugo|zumo', 'juice'],
  ['gaseosa|refresco|cola', 'soda'],
  ['agua', 'water'],
  ['mani|cacahuates?|cacahuetes?', 'peanut'],
  ['almendras?|nuez|nueces|avellanas?|pistachos?|castanas?|semillas', 'almonds'],
  ['edamame', 'edamame'],
  ['soja|soya|garbanzos?|tofu', 'soybeans'],
  ['habas?', 'limaBeans'],
  ['lentejas?', 'lentils'],
  ['frijol(?:es)?|porotos?|alubias?', 'beans'],
  ['manzanas?', 'apple'],
  ['bananas?|platanos?|guineo', 'banana'],
  ['naranjas?|pomelos?|toronjas?', 'orange'],
  ['mandarinas?', 'mandarin'],
  ['limon(?:es)?|limas?', 'lemon'],
  ['frutillas?|fresas?', 'strawberry'],
  ['mangos?', 'mango'],
  ['arandanos?', 'blueberry'],
  ['kiwis?', 'kiwi'],
  ['peras?', 'pear'],
  ['duraznos?|melocoton(?:es)?|damascos?|albaricoques?|nectarinas?', 'peach'],
  ['ciruelas?', 'plum'],
  ['sandia', 'watermelon'],
  ['melon', 'melon'],
  ['papaya', 'papaya'],
  ['aguacates?|paltas?|guacamole', 'avocado'],
  ['frambuesas?', 'raspberry'],
  ['moras?|zarzamoras?', 'blackberry'],
  ['cerezas?', 'cherry'],
  ['higos?', 'fig'],
  ['granada', 'pomegranate'],
  ['guayabas?', 'guava'],
  ['uvas?|pasas', 'grapes'],
  ['pina|anana', 'pineapple'],
  ['batatas?|camotes?|boniatos?', 'sweetPotato'],
  ['papas?|patatas?', 'potato'],
  ['yuca|mandioca', 'yuca'],
  ['brocoli', 'broccoli'],
  ['coliflor', 'cauliflower'],
  ['zanahorias?', 'carrot'],
  ['espinacas?', 'spinach'],
  ['acelgas?', 'chard'],
  ['rucula', 'arugula'],
  ['kale', 'kale'],
  ['lechuga', 'lettuce'],
  ['repollo', 'cabbage'],
  ['coles de bruselas', 'brussels'],
  ['maiz|choclos?|elotes?', 'corn'],
  ['arvejas?|guisantes?', 'peas'],
  ['judias verdes|chauchas?|ejotes?', 'greenBeans'],
  ['cebollas?', 'onion'],
  ['ajos?', 'garlic'],
  ['pepinos?', 'cucumber'],
  ['calabacin(?:es)?|zucchini', 'zucchini'],
  ['champinon(?:es)?|hongos?|setas?', 'mushroom'],
  ['pimientos?|morron(?:es)?|ajies?', 'pepper'],
  ['tomates?', 'tomato'],
  ['esparragos?', 'asparagus'],
  ['berenjenas?', 'eggplant'],
  ['apio', 'celery'],
  ['remolachas?', 'beet'],
  ['calabazas?|zapallos?', 'pumpkin'],
];
const matchers = rules.map(([words, key]) => ({
  words: new RegExp(`(?<![a-z])(?:${words})(?![a-z])`),
  key,
}));

const known = new Map<string, FoodArt | null>();
/** El dibujo de un alimento por su nombre, o `null` si no hay uno que sea ese. */
export function foodArt(name: string): FoodArt | null {
  const before = known.get(name);
  if (before !== undefined) return before;
  const text = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  let first = Infinity;
  let found: FoodArt | null = null;
  for (const { words, key } of matchers) {
    const at = text.search(words);
    if (at >= 0 && at < first) {
      first = at;
      found = art[key];
    }
  }
  known.set(name, found);
  return found;
}
