const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

type IconShape = {
  readonly tag: 'path' | 'rect' | 'circle';
  readonly attributes: Record<string, string>;
};

/** Stroke icons on a 24×24 grid. Static data only; rendered through the DOM, never as HTML strings. */
const ICONS = {
  copy: [
    { tag: 'rect', attributes: { x: '9', y: '9', width: '13', height: '13', rx: '2' } },
    { tag: 'path', attributes: { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' } },
  ],
  edit: [
    { tag: 'path', attributes: { d: 'M12 20h9' } },
    { tag: 'path', attributes: { d: 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z' } },
  ],
  trash: [
    { tag: 'path', attributes: { d: 'M3 6h18' } },
    { tag: 'path', attributes: { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' } },
    { tag: 'path', attributes: { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' } },
  ],
  snippet: [
    { tag: 'path', attributes: { d: 'M8 6h13M8 12h13M8 18h13' } },
    { tag: 'path', attributes: { d: 'M3 6h.01M3 12h.01M3 18h.01' } },
  ],
  image: [
    { tag: 'rect', attributes: { x: '3', y: '3', width: '18', height: '18', rx: '2' } },
    { tag: 'circle', attributes: { cx: '9', cy: '9', r: '2' } },
    { tag: 'path', attributes: { d: 'M21 15l-5-5L5 21' } },
  ],
  pin: [
    { tag: 'path', attributes: { d: 'M12 17v5' } },
    {
      tag: 'path',
      attributes: {
        d: 'M9 10.8a2 2 0 0 1-1.1 1.8l-1.8.9A2 2 0 0 0 5 15.2V17h14v-1.8a2 2 0 0 0-1.1-1.8l-1.8-.9A2 2 0 0 1 15 10.8V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z',
      },
    },
  ],
  undo: [
    { tag: 'path', attributes: { d: 'M3 7v6h6' } },
    { tag: 'path', attributes: { d: 'M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13' } },
  ],
  search: [
    { tag: 'circle', attributes: { cx: '11', cy: '11', r: '7' } },
    { tag: 'path', attributes: { d: 'M21 21l-4.3-4.3' } },
  ],
} satisfies Record<string, readonly IconShape[]>;

export type IconName = keyof typeof ICONS;

export function createIcon(name: IconName, size = 16, filled = false): SVGSVGElement {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  const attributes: Record<string, string> = {
    viewBox: '0 0 24 24',
    width: String(size),
    height: String(size),
    fill: filled ? 'currentColor' : 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    focusable: 'false',
    class: 'icon',
  };
  for (const [key, value] of Object.entries(attributes)) {
    svg.setAttribute(key, value);
  }
  for (const shape of ICONS[name]) {
    const element = document.createElementNS(SVG_NAMESPACE, shape.tag);
    for (const [key, value] of Object.entries(shape.attributes)) {
      element.setAttribute(key, value);
    }
    svg.append(element);
  }
  return svg;
}
