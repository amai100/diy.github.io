/**
 * Hand-drawn-ish line icons. No icon library, no emoji — just a few strokes
 * that match the pencil/blueprint feel of the workshop.
 */

const svg = (body: string, extra = ""): string =>
  `<svg class="icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${extra}>${body}</svg>`;

export const icons = {
  arrowRight: svg('<path d="M3 10h13"/><path d="M11 5l5 5-5 5"/>'),
  arrowLeft: svg('<path d="M17 10H4"/><path d="M9 5l-5 5 5 5"/>'),
  arrowUpRight: svg('<path d="M5 15L15 5"/><path d="M7 5h8v8"/>'),
  close: svg('<path d="M4.5 4.5l11 11"/><path d="M15.5 4.5l-11 11"/>'),
  menu: svg('<path d="M3 6.5h14"/><path d="M3 13h9"/>'),
  overview: svg('<circle cx="10" cy="10" r="5.4"/><path d="M10 1.8v3.2M10 15v3.2M1.8 10H5M15 10h3.2"/><circle cx="10" cy="10" r="1.2" fill="currentColor" stroke="none"/>'),
  home: svg('<path d="M2.6 9.3L10 3.1l7.4 6.2"/><path d="M4.6 8.3v8.2h10.8V8.3"/><path d="M8.2 16.5v-4.6h3.6v4.6"/>'),
  soundOff: svg('<path d="M3.5 7.8h2.8L10 4.6v10.8L6.3 12.2H3.5z"/><path d="M13.2 7.6l4 4.8"/><path d="M17.2 7.6l-4 4.8"/>'),
  soundOn: svg('<path d="M3.5 7.8h2.8L10 4.6v10.8L6.3 12.2H3.5z"/><path d="M12.8 7.2a4 4 0 010 5.6"/><path d="M15 5.1a7.2 7.2 0 010 9.8"/>'),
  copy: svg('<rect x="7" y="7" width="9.5" height="9.5" rx="1"/><path d="M12.8 7V4.6a1.1 1.1 0 00-1.1-1.1H4.6a1.1 1.1 0 00-1.1 1.1v7.1a1.1 1.1 0 001.1 1.1H7"/>'),
  check: svg('<path d="M3.8 10.6l4 4 8.4-9"/>'),
  expand: svg('<path d="M11.5 3.5h5v5"/><path d="M16.5 3.5l-6 6"/><path d="M8.5 16.5h-5v-5"/><path d="M3.5 16.5l6-6"/>'),
  pin: svg('<path d="M10 17.4s5.6-4.9 5.6-9.3a5.6 5.6 0 10-11.2 0c0 4.4 5.6 9.3 5.6 9.3z"/><circle cx="10" cy="8" r="2.1"/>'),
  ball: svg('<circle cx="11.6" cy="10" r="4.2"/><path d="M2 7.2l3.4 1.1M1.6 10.8l4 .3M2.4 14.4l3.3-1"/>'),
  mouse: svg('<rect x="6" y="2.4" width="8" height="15.2" rx="4"/><path d="M10 5.4v3.2"/>'),
  noteArrow: svg('<path d="M2.6 11.6C6.6 15.8 13 9.6 16.5 5.8"/><path d="M12.3 7.1L16.5 5.8L15.5 10.1"/>'),
  external: svg('<path d="M7 4.5H4.2a1 1 0 00-1 1v10.3a1 1 0 001 1h10.3a1 1 0 001-1V13"/><path d="M11.2 3.4h5.4v5.4"/><path d="M9.4 10.6l7.2-7.2"/>'),
  refresh: svg('<path d="M16.4 8.2A6.6 6.6 0 104 13.4"/><path d="M16.6 3.6v4.8h-4.8"/>'),
  mail: svg('<rect x="2.5" y="4.5" width="15" height="11" rx="1"/><path d="M3 5.5l7 5.5 7-5.5"/>'),
} as const;

export type IconName = keyof typeof icons;

export function icon(name: IconName, className?: string): string {
  const markup = icons[name];
  if (!className) return markup;
  return markup.replace('class="icon"', `class="icon ${className}"`);
}
