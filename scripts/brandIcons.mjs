// Alternate launcher artwork for the media kit. The installed icon stays Charcoal.
// The drawing area is 100 × 100. Each illustration also has a single-layer
// small version and a maskable export with all the ink inside a radius of 40.
const ink = '#222422', paper = '#e4e3dc';
const paint = (mark, colour) => mark.replaceAll('currentColor', colour);

function graphite() {
  // Nine cells each way. The stronger lines fall on the box boundaries.
  return Array.from({ length: 8 }, (_, i) => {
    const n = (i + 1) * 100 / 9;
    return `<path stroke="#576959" stroke-opacity="${i % 3 === 2 ? 0.44 : 0.26}" stroke-width="${i % 3 === 2 ? 0.64 : 0.32}" d="M0 ${n}H100M${n} 0V100"/>`;
  }).join('\n');
}

function terminal() {
  // A 16-pixel redraw. Keep the interlocking diagonal and separate corner keys.
  const path = 'M4 1H10V4H5V5H4V6H9V7H8V8H7V9H6V10H4V9H2V8H1V4H2V2H4Z';
  return `<g transform="scale(6.25)" shape-rendering="crispEdges" fill="#bad0a5">
  <path d="${path}"/><path transform="rotate(180 8 8)" d="${path}"/>
  <path fill="#f2c776" d="M12 1h3v3h-3ZM1 12h3v3H1Z"/>
</g>`;
}

export function iconStudies(mark) {
  const green = '#254638';
  const lead = '#343128';
  const clay = '#bb5836';
  const light = '#e8e4d9';
  const star = Array.from({ length: 8 }, (_, i) =>
    `<g transform="rotate(${45 * i})"><path fill="#ebca86" d="M0 0L-2.3 -5.55L0 -11Z"/><path fill="#b69558" d="M0 0L2.3 -5.55L0 -11Z"/></g>`
  ).join('');
  const winter = (drawing) => paint(mark, '#ece8d9').replace(/<rect x="68"[^>]*\/>/, drawing);
  const drafting = paint(mark, 'none').replace('fill="none"', 'fill="none" stroke="#e1e6dd" stroke-linejoin="round" stroke-width="2.5"')
    .replaceAll('<rect ', '<rect fill="#e6c382" stroke="none" ');
  return [
    { id: 'charcoal', bg: ink, ink: paint(mark, paper) },
    { id: 'ivory', bg: paper, ink: paint(mark, ink) },
    { id: 'graph', bg: '#d5decf', detail: graphite(), ink: paint(mark, green), scale: 0.72 },
    { id: 'terminal', bg: '#1b2723', ink: terminal(), scale: 0.75 },
    {
      id: 'press', bg: '#e9cdaa', scale: 0.71,
      ink: `<g transform="translate(2.4 2.4)">${paint(mark, clay)}</g>
<g transform="translate(-2.4 -2.4)">${paint(mark, lead)}</g>`,
      small: paint(mark, lead)
    },
    { id: 'draft', bg: '#36474d', ink: drafting, small: paint(mark, light), scale: 0.70 },
    { id: 'winter', bg: '#1c312b', scale: 0.68,
      ink: winter(`<g transform="translate(76 24)">${star}</g>`),
      small: winter('<path fill="#ebca86" d="M76 13L79 21L87 24L79 27L76 35L73 27L65 24L73 21Z"/>')
    }
  ];
}

export function iconSurface(entry, kind = 'app') {
  const tiny = kind === 'small';
  const k = kind === 'maskable' ? 0.55 : tiny ? (entry.id === 'terminal' ? 1 : 0.85) : (entry.scale ?? 0.755);
  const offset = 50 * (1 - k);
  return `<rect width="100" height="100" fill="${entry.bg}"/>
${tiny ? '' : entry.detail ?? ''}
<g transform="translate(${offset} ${offset}) scale(${k})">${tiny ? entry.small ?? entry.ink : entry.ink}</g>`;
}
