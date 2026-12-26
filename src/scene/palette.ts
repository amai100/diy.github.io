/**
 * Shared palette for the 3D workshop. Mirrors the CSS tokens in DESIGN.md.
 * Warm tungsten + walnut + brass + paper, with cool night light from the window.
 */
export const PALETTE = {
  ink: 0x17130f,
  ink2: 0x241c15,
  ink3: 0x33281f,
  paper: 0xf1e7d5,
  paper2: 0xe5d6bd,
  paperInk: 0x271f17,
  amber: 0xf2b15f,
  amberHot: 0xffcf8a,
  orange: 0xd8612a,
  orangeDark: 0xa8461d,
  red: 0xb33a2a,
  sealRed: 0xa93224,
  teal: 0x3f8b82,
  tealDeep: 0x224d49,
  brass: 0xb68a4e,
  brassDark: 0x7c5c30,
  night: 0x0d1820,
  night2: 0x132733,
  steel: 0x30353a,
  steelLight: 0x7d848a,
  rubber: 0x1b1a19,
  walnut: 0x5c3b26,
  walnutDark: 0x3a2618,
  oak: 0xb9854f,
  oakLight: 0xd2a06a,
  cream: 0xf3ead9,
  creamDim: 0xd9cbb4,
  leaf: 0x4f6b3a,
  leafDark: 0x33492a,
  pcb: 0x1f5d4a,
  solder: 0xc8c4bb,
} as const;

export type PaletteKey = keyof typeof PALETTE;
