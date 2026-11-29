/*
 * The NF-VLA architecture figure, drawn as one vector diagram.
 *
 * One function builds the SVG for two uses:
 *   - inline on the page, where the page's stylesheet colours it (light and dark);
 *   - as a standalone file (static/images/architecture.svg) with its own
 *     light-theme colours baked in, for the paper or a slide.
 *
 * Reading order: the top lane builds the context prefix; the band below holds
 * the six flow blocks once, with training running right to left through them
 * and sampling running left to right; the inset shows what every block does.
 */
import { trainingObjective, tweedieDenoising } from './method-equations';

export const FIGURE = { width: 1200, height: 862 };

/** Figure-only palette: midnight indigo structure, celadon context, berry actions. */
export const LIGHT = {
  ink: '#1d1d1f',
  secondary: '#65656b',
  line: '#c7c7cc',
  wash: '#f5f5f7',
  surface: '#ffffff',
  flow: '#505b8c',
  flowShallow: '#eceef7',
  flowDeep: '#d5daee',
  action: '#a63f61',
  actionSoft: '#f6e3eb',
  context: '#397c7a',
  contextSoft: '#deefeb',
  latent: '#8e8e93',
  latentSoft: '#e8e8ea',
};
export type Palette = typeof LIGHT;

/** Every rule the figure needs, written against a palette. */
export const figureCss = (c: Palette, scope = '') => `
${scope} text { font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, Arial, sans-serif; fill: ${c.secondary}; font-size: 14px; }
${scope} .a-th { fill: ${c.ink}; font-size: 15px; font-weight: 600; }
${scope} .a-lane { fill: ${c.ink}; font-size: 17px; font-weight: 650; letter-spacing: -0.01em; }
${scope} .a-m { font-family: 'STIX Two Text', 'Times New Roman', Times, serif; fill: ${c.ink}; font-size: 15.5px; }
${scope} .a-ms { font-family: 'STIX Two Text', 'Times New Roman', Times, serif; font-size: 14px; }
${scope} .a-action-label { font-size: 20px; }
${scope} .a-small { font-size: 14.5px; }
${scope} .a-direction-label { font-size: 12px; }
${scope} .a-i { font-style: italic; }
${scope} .a-script { font-size: 0.72em; }
${scope} .a-chip { fill: ${c.wash}; stroke: ${c.line}; stroke-width: 1; }
${scope} .a-op { fill: ${c.surface}; stroke: ${c.line}; stroke-width: 1; }
${scope} .a-key { fill: ${c.surface}; stroke: ${c.ink}; stroke-width: 1.5; }
${scope} .a-vlm { fill: ${c.contextSoft}; stroke: ${c.context}; stroke-width: 1.5; }
${scope} .a-tok-context { fill: ${c.contextSoft}; stroke: ${c.context}; stroke-width: 1.5; }
${scope} .a-tok-proprio { fill: ${c.context}; stroke: ${c.context}; stroke-width: 1.5; }
${scope} .a-tok-action { fill: ${c.actionSoft}; stroke: ${c.action}; stroke-width: 1.5; }
${scope} .a-tok-latent { fill: ${c.latentSoft}; stroke: ${c.latent}; stroke-width: 1.5; }
${scope} .a-dot-context { fill: ${c.context}; }
${scope} .a-dot-action { fill: ${c.action}; }
${scope} .a-dot-latent { fill: ${c.latent}; }
${scope} .a-deep { fill: ${c.flowDeep}; stroke: ${c.flow}; stroke-width: 1.5; }
${scope} .a-shallow { fill: ${c.flowShallow}; stroke: ${c.flow}; stroke-width: 1.5; }
${scope} .a-inset { fill: color-mix(in srgb, ${c.wash} 92%, ${c.ink}); }
${scope} .a-line, ${scope} .a-line-context, ${scope} .a-order, ${scope} .a-edge, ${scope} .a-edge-soft, ${scope} .a-leader { fill: none; stroke-linecap: round; stroke-linejoin: round; }
${scope} .a-line { stroke: ${c.ink}; stroke-width: 1.5; }
${scope} .a-line-context { stroke: ${c.context}; stroke-width: 1.75; }
${scope} .a-order { stroke: ${c.flow}; stroke-width: 1.75; }
${scope} .a-edge { stroke: ${c.ink}; stroke-width: 1.5; }
${scope} .a-edge-soft { stroke: ${c.flow}; stroke-width: 1.4; }
${scope} .a-leader { stroke: ${c.line}; stroke-width: 1.25; }
${scope} .a-inset-link { stroke: color-mix(in srgb, ${c.line} 65%, ${c.ink}); stroke-width: 1.5; }
${scope} .a-leader-dot { fill: color-mix(in srgb, ${c.line} 65%, ${c.ink}); }
${scope} .a-head-ink { fill: ${c.ink}; }
${scope} .a-head-context { fill: ${c.context}; }
${scope} .a-head-flow { fill: ${c.flow}; }
${scope} .a-mask-context { fill: ${c.context}; }
${scope} .a-mask-causal { fill: ${c.flow}; opacity: .7; }
${scope} .a-mask-hidden { fill: ${c.latentSoft}; }
${scope} .a-mask-ellipsis { fill: ${c.ink}; }
${scope} .a-equation { display: flex; align-items: flex-start; color: ${c.secondary}; }
${scope} .a-equation math { margin: 0; font-family: 'STIX Two Math', 'Cambria Math', 'Latin Modern Math', math; font-size: 28px; font-weight: 500; letter-spacing: 0; }
${scope} .a-equation .loss-symbol { font-size: 1.3em; }
`;

/* ---- Small drawing vocabulary ------------------------------------------ */
type Part = string | { v: string } | { sub: string } | { sup: string };
const esc = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Inline math: variables italic, scripts raised or lowered with dy (works in every browser). */
function math(parts: Part[]): string {
  let shift = 0;
  return parts.map(part => {
    const target = typeof part === 'string' || 'v' in part ? 0 : 'sub' in part ? 3.5 : -5;
    const content = typeof part === 'string' ? part : 'v' in part ? part.v : 'sub' in part ? part.sub : part.sup;
    const italic = typeof part !== 'string' && !('sup' in part);
    const classes = [italic ? 'a-i' : '', target ? 'a-script' : ''].filter(Boolean).join(' ');
    const dy = target - shift;
    shift = target;
    return `<tspan${dy ? ` dy="${dy}"` : ''}${classes ? ` class="${classes}"` : ''}>${esc(content)}</tspan>`;
  }).join('');
}

const rect = (x: number, y: number, w: number, h: number, r: number, cls: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${cls}"/>`;
const label = (x: number, y: number, content: string, cls = '', anchor = 'start') =>
  `<text x="${x}" y="${y}"${cls ? ` class="${cls}"` : ''}${anchor === 'start' ? '' : ` text-anchor="${anchor}"`}>${content}</text>`;
const path = (points: [number, number][], cls: string, head?: string) =>
  `<polyline points="${points.map(point => point.join(',')).join(' ')}" class="${cls}"${head ? ` marker-end="url(#a-head-${head})"` : ''}/>`;

/** A box with a bold first line and an optional second line. */
function box(x: number, y: number, w: number, h: number, cls: string, first: string, second?: string, secondCls = '') {
  const cx = x + w / 2;
  const lines = second
    ? label(cx, y + h / 2 - 4, first, 'a-th', 'middle') + label(cx, y + h / 2 + 15, second, secondCls, 'middle')
    : label(cx, y + h / 2 + 5, first, 'a-th', 'middle');
  return rect(x, y, w, h, Math.min(12, h / 2), cls) + lines;
}

/** A chunk of tokens: three squares, an ellipsis, one more. Returns its markup and width. */
function tokens(x: number, cy: number, kind: 'action' | 'latent' | 'context', size = 12, count = 3) {
  const gap = 3;
  let cursor = x;
  let out = '';
  for (let i = 0; i < count; i++) {
    out += rect(cursor, cy - size / 2, size, size, 3, `a-tok-${kind}`);
    cursor += size + gap;
  }
  for (let i = 0; i < 3; i++) out += `<circle cx="${cursor + 2 + i * 5}" cy="${cy}" r="1.3" class="a-dot-${kind}"/>`;
  cursor += 14 + gap;
  out += rect(cursor, cy - size / 2, size, size, 3, `a-tok-${kind}`);
  return { markup: out, right: cursor + size };
}

export function architectureSvg({ standalone = false }: { standalone?: boolean } = {}): string {
  const { width, height } = FIGURE;
  const out: string[] = [];

  /* ---- Geometry: the flow band ---------------------------------------- */
  const blockTop = 270;
  const blockBottom = 490;
  const trainY = 330;
  const sampleY = 430;
  const deep = { x: 352, w: 220 };
  const shallowX = [616, 664, 712, 760, 808];
  const shallowW = 36;
  const shallowRight = shallowX[4] + shallowW;
  const deepCx = deep.x + deep.w / 2;
  const leftPill = { x: 28, w: 170 };
  const rightPill = { x: 882, w: 186 };
  const pillH = 50;
  const zX = 226;
  const actionX = 1096;

  /* ---- Top lane: observation -> context prefix ------------------------ */
  out.push(box(28, 39, 104, 30, 'a-chip', 'Images'));
  out.push(box(28, 75, 104, 30, 'a-chip', 'Instruction'));
  const proprioY = 136;
  out.push(box(28, proprioY - 15, 132, 30, 'a-chip', 'Proprioception'));
  out.push(box(162, 43, 118, 58, 'a-vlm', 'VLM', 'SmolVLM-500M'));
  out.push(box(302, 56, 50, 32, 'a-chip', 'Proj.'));
  out.push(box(302, proprioY - 16, 50, 32, 'a-chip', 'Proj.'));
  out.push(path([[132, 54], [156, 54]], 'a-line', 'ink'));
  out.push(path([[132, 90], [156, 90]], 'a-line', 'ink'));
  out.push(path([[280, 72], [296, 72]], 'a-line', 'ink'));
  out.push(path([[160, proprioY], [296, proprioY]], 'a-line', 'ink'));

  // The prefix itself: one proprioception token, then the vision-language tokens.
  const stripY = proprioY;
  const token = 16;
  const prefixArrowX = 450 + token / 2;
  out.push(rect(384, stripY - token / 2, token, token, 4, 'a-tok-proprio'));
  [410, 430, 450, 470].forEach(x => out.push(rect(x, stripY - token / 2, token, token, 4, 'a-tok-context')));
  [0, 1, 2].forEach(i => out.push(`<circle cx="${494 + i * 5}" cy="${stripY}" r="1.4" class="a-dot-context"/>`));
  out.push(rect(512, stripY - token / 2, token, token, 4, 'a-tok-context'));
  // Proprioception joins horizontally; vision-language tokens enter from above.
  out.push(path([[352, 72], [prefixArrowX, 72], [prefixArrowX, stripY - 14]], 'a-line', 'ink'));
  out.push(path([[352, proprioY], [378, proprioY]], 'a-line', 'ink'));
  out.push(label(544, stripY + 5, `Context prefix <tspan class="a-m">${math([{ v: 'C' }, { sub: 't' }])}</tspan>`, 'a-th'));

  // Context reaches the deep block, and only the deep block.
  out.push(path([[prefixArrowX, stripY + 14], [prefixArrowX, blockTop - 8]], 'a-line-context', 'context'));

  /* ---- Inset: what every block does ----------------------------------- */
  const inset = { x: 700, y: 28, w: 428, h: 194 };
  out.push(`<g transform="translate(${1180 - inset.x - inset.w} 0)">`);
  out.push(rect(inset.x, inset.y, inset.w, inset.h, 14, 'a-inset'));
  out.push(label(inset.x + 18, inset.y + 28, 'Inside each block', 'a-th'));
  const cols = [742, 790, 838, 886];
  const rowX = 92;
  const rowZ = 184;
  const cell = 26;
  // Lighter edges first: the coefficients for token i come from the tokens before it.
  cols.forEach((from, j) => cols.slice(j + 1).forEach(to =>
    out.push(path([[from, rowX + cell / 2], [to, rowZ - cell / 2 - 7]], 'a-edge-soft'))));
  cols.forEach((x, i) => {
    out.push(path([[x, rowX + cell / 2], [x, rowZ - cell / 2 - 7]], 'a-edge', 'ink'));
    out.push(rect(x - cell / 2, rowX - cell / 2, cell, cell, 5, 'a-tok-action'));
    out.push(rect(x - cell / 2, rowZ - cell / 2, cell, cell, 5, 'a-tok-latent'));
    out.push(label(x, rowX + 4, math([{ v: 'x' }, { sub: String(i + 1) }]), 'a-ms', 'middle'));
    out.push(label(x, rowZ + 4, math([{ v: 'z' }, { sub: String(i + 1) }]), 'a-ms', 'middle'));
  });
  const tx = 930;
  out.push(label(tx, 84, 'Training', 'a-th') + label(tx + 70, 84, 'in parallel'));
  out.push(label(tx, 108, math([{ v: 'z' }, { sub: 'i' }, ' = (', { v: 'x' }, { sub: 'i' }, ' − ', { v: 'b' }, { sub: 'i' }, ') / ', { v: 's' }, { sub: 'i' }]), 'a-m'));
  out.push(label(tx, 141, 'Sampling', 'a-th') + label(tx + 74, 141, 'token by token'));
  out.push(label(tx, 165, math([{ v: 'x' }, { sub: 'i' }, ' = ', { v: 'b' }, { sub: 'i' }, ' + ', { v: 's' }, { sub: 'i' }, ' ', { v: 'z' }, { sub: 'i' }]), 'a-m'));
  out.push(path([[tx, 197], [tx + 18, 197]], 'a-edge-soft'));
  out.push(label(tx + 26, 202, `<tspan class="a-ms">${math([{ v: 'b' }, { sub: 'i' }, ', ', { v: 's' }, { sub: 'i' }])}</tspan> from earlier tokens`));
  // A short leader ties the inset to the blocks it describes.
  out.push('</g>');
  const leaderX = shallowX[4] + shallowW / 2;
  out.push(path([[leaderX, inset.y + inset.h], [leaderX, blockTop - 6]], 'a-leader a-inset-link'));
  out.push(`<circle cx="${leaderX}" cy="${blockTop - 6}" r="2.5" class="a-leader-dot"/>`);

  /* ---- Flow band: lanes first, then the blocks on top of them ---------- */
  const zTop = tokens(zX, trainY, 'latent');
  const zBottom = tokens(zX, sampleY, 'latent');
  const aTop = tokens(actionX, trainY, 'action');
  const aBottom = tokens(actionX, sampleY, 'action');
  const edge = 5; // breathing room between an arrow and what it touches

  // Training: right to left.
  out.push(path([[actionX - edge, trainY], [rightPill.x + rightPill.w + edge, trainY]], 'a-line', 'ink'));
  out.push(path([[rightPill.x - edge, trainY], [shallowRight + edge, trainY]], 'a-line', 'ink'));
  out.push(path([[shallowRight, trainY], [shallowX[0], trainY]], 'a-line'));
  out.push(path([[shallowX[0] - edge, trainY], [deep.x + deep.w + edge, trainY]], 'a-line', 'ink'));
  out.push(path([[deep.x - edge, trainY], [zTop.right + edge, trainY]], 'a-line', 'ink'));
  out.push(path([[zX - edge, trainY], [leftPill.x + leftPill.w + edge, trainY]], 'a-line', 'ink'));
  // Sampling: left to right.
  out.push(path([[leftPill.x + leftPill.w + edge, sampleY], [zX - edge, sampleY]], 'a-line', 'ink'));
  out.push(path([[zBottom.right + edge, sampleY], [deep.x - edge, sampleY]], 'a-line', 'ink'));
  out.push(path([[deep.x + deep.w + edge, sampleY], [shallowX[0] - edge, sampleY]], 'a-line', 'ink'));
  out.push(path([[shallowX[0], sampleY], [shallowRight, sampleY]], 'a-line'));
  out.push(path([[shallowRight + edge, sampleY], [rightPill.x - edge, sampleY]], 'a-line', 'ink'));
  out.push(path([[rightPill.x + rightPill.w + edge, sampleY], [actionX - edge, sampleY]], 'a-line', 'ink'));

  // Blocks. The arrow in each one is its token order, which alternates.
  const orderArrow = (cx: number, up: boolean) => {
    const cy = (trainY + sampleY) / 2;
    return path(up ? [[cx, cy + 15], [cx, cy - 11]] : [[cx, cy - 15], [cx, cy + 11]], 'a-order', 'flow');
  };
  out.push(rect(deep.x, blockTop, deep.w, blockBottom - blockTop, 16, 'a-deep'));
  out.push(orderArrow(deepCx - 54, false));
  out.push(label(deepCx - 32, (blockTop + blockBottom) / 2 + 5, 'Deep block', 'a-th'));
  shallowX.forEach((x, index) => {
    out.push(rect(x, blockTop, shallowW, blockBottom - blockTop, 10, 'a-shallow'));
    out.push(orderArrow(x + shallowW / 2, index % 2 === 0));
  });
  out.push(label(shallowX[0], blockTop - 24, 'Shallow blocks', 'a-th'));
  // Keep the direction key directly beneath the shallow-block heading.
  out.push(path([[shallowX[0], blockTop - 12], [shallowX[0] + 26, blockTop - 12]], 'a-order', 'flow'));
  out.push(label(shallowX[0] + 42, blockTop - 8, 'Causal direction', 'a-direction-label'));

  // Lane names.
  out.push(label(leftPill.x + leftPill.w / 2, trainY - pillH / 2 - 10, 'Training', 'a-lane', 'middle'));
  out.push(label(leftPill.x + leftPill.w / 2, sampleY + pillH / 2 + 22, 'Sampling', 'a-lane', 'middle'));

  // Left ends: the objective, and the noise sampling starts from.
  const pillY = (cy: number) => cy - pillH / 2;
  out.push(box(leftPill.x, pillY(trainY), leftPill.w, pillH, 'a-key', 'Training loss',
    math(['−log ', { v: 'q' }, { sub: 'θ' }, '(', { v: 'X̃' }, { sub: 't' }, ' | ', { v: 'C' }, { sub: 't' }, ')']), 'a-m'));
  out.push(box(leftPill.x, pillY(sampleY), leftPill.w, pillH, 'a-op', 'Gaussian noise',
    math([{ v: 'Z' }, ' ∼ ', { v: 'N' }, '(0, ', { v: 'I' }, ')']), 'a-m'));
  out.push(zTop.markup + zBottom.markup);
  out.push(label((zX + zTop.right) / 2, trainY - 15, math([{ v: 'Z' }]), 'a-m', 'middle'));
  out.push(label((zX + zBottom.right) / 2, sampleY + 27, math([{ v: 'Z' }]), 'a-m', 'middle'));

  // Right ends: demonstrations in, refined actions out.
  out.push(box(rightPill.x, pillY(trainY), rightPill.w, pillH, 'a-op', 'Add noise',
    math([{ v: 'X̃' }, { sub: 't' }, ' = ', { v: 'X' }, { sub: 't' }, ' + ', { v: 'σε' }]), 'a-m'));
  out.push(box(rightPill.x, pillY(sampleY), rightPill.w, pillH, 'a-key', 'Tweedie step',
    math([{ v: 'X̂' }, { sub: 't' }, ' = ', { v: 'X̃' }, { sub: 't' }, ' + ', { v: 'σ' }, { sup: '2' }, '∇ log ', { v: 'q' }, { sub: 'θ' }]), 'a-m a-small'));
  // Normalization brackets both ends, outside the pills so the pills stay short.
  out.push(label(rightPill.x + rightPill.w / 2, pillY(trainY) - 10, 'after normalizing', '', 'middle'));
  out.push(label(rightPill.x + rightPill.w / 2, pillY(sampleY) + pillH + 20, 'then unnormalize', '', 'middle'));
  out.push(aTop.markup + aBottom.markup);
  const actionCx = (actionX + aTop.right) / 2;
  out.push(label(actionCx, trainY - 36, math([{ v: 'A' }, { sub: 't' }]), 'a-m a-action-label', 'middle'));
  out.push(label(actionCx, trainY - 15, 'demonstration', '', 'middle'));
  out.push(label(actionCx, sampleY + 27, 'to the robot', '', 'middle'));
  out.push(label(actionCx, sampleY + 52, math([{ v: 'Â' }, { sub: 't' }]), 'a-m a-action-label', 'middle'));

  /* ---- Attention mask: a grouped prefix and causal action inputs ------ */
  out.push(path([[28, 546], [1172, 546]], 'a-leader'));
  out.push('<g class="a-method-details" transform="translate(64 0)"><g class="a-attention-matrix">');
  const maskX = 148;
  const maskY = 634;
  const prefixSize = 60;
  const step = 28;
  const gap = 4;
  const actionLabels = [math([{ v: 'u' }, { sub: '2' }]), math([{ v: 'u' }, { sub: '3' }]), '⋯', math([{ v: 'u' }, { sub: 'H−1' }]), math([{ v: 'u' }, { sub: 'H' }])];
  const maskSize = prefixSize + step * actionLabels.length;
  const contextLabel = math([{ v: 'C' }, { sub: 't' }]);
  out.push(label(maskX + prefixSize / 2, 623, contextLabel, 'a-m', 'middle'));
  out.push(label(maskX - 18, maskY + prefixSize / 2 + 5, contextLabel, 'a-m', 'end'));
  out.push(label(maskX + prefixSize + (maskSize - prefixSize) / 2, 602, 'Actions', 'a-th', 'middle'));
  out.push(`<text x="77" y="${maskY + prefixSize + (maskSize - prefixSize) / 2}" transform="rotate(-90 77 ${maskY + prefixSize + (maskSize - prefixSize) / 2})" text-anchor="middle" class="a-th">Actions</text>`);
  out.push(rect(maskX, maskY, prefixSize - gap, prefixSize - gap, 3, 'a-mask-context'));
  out.push(rect(maskX + prefixSize, maskY, maskSize - prefixSize - gap, prefixSize - gap, 3, 'a-mask-hidden'));
  actionLabels.forEach((text, row) => {
    const cy = maskY + prefixSize + row * step;
    const cx = maskX + prefixSize + row * step;
    if (text === '⋯') {
      // Draw dots around exact cell centers instead of relying on font bearings.
      [-5, 0, 5].forEach(offset => {
        out.push(`<circle cx="${cx + (step - gap) / 2 + offset}" cy="618" r="1" class="a-mask-ellipsis"/>`);
        out.push(`<circle cx="${maskX - 25 + offset}" cy="${cy + (step - gap) / 2}" r="1" class="a-mask-ellipsis"/>`);
      });
    } else {
      out.push(label(cx + (step - gap) / 2, 623, text, 'a-m', 'middle'));
      out.push(label(maskX - 18, cy + (step - gap) / 2 + 5, text, 'a-m', 'end'));
    }
    out.push(rect(maskX, cy, prefixSize - gap, step - gap, 3, 'a-mask-context'));
    actionLabels.forEach((_, col) => out.push(rect(maskX + prefixSize + col * step, cy, step - gap, step - gap, 3, col <= row ? 'a-mask-causal' : 'a-mask-hidden')));
  });
  // Keep both equations beside the mask, in the same order as the flow lanes.
  out.push('</g><g class="a-equation-group" transform="translate(0 30)">');
  out.push(label(470, 580, 'Training objective', 'a-lane'));
  out.push(`<foreignObject x="470" y="596" width="620" height="110"><div xmlns="http://www.w3.org/1999/xhtml" class="a-equation">${trainingObjective}</div></foreignObject>`);
  out.push(label(470, 730, 'Tweedie denoising', 'a-lane'));
  out.push(`<foreignObject x="470" y="746" width="620" height="88"><div xmlns="http://www.w3.org/1999/xhtml" class="a-equation">${tweedieDenoising}</div></foreignObject>`);
  out.push('</g></g>');

  // Anchor inside the triangle so it fully covers the shaft's rounded cap.
  const marker = (id: string) =>
    `<marker id="a-head-${id}" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0.6,0.8 L7.4,4 L0.6,7.2 z" class="a-head-${id}"/></marker>`;
  const title = 'NF-VLA architecture';
  const description = 'A vision-language model and a proprioception projection build a context prefix of 123 tokens that conditions only the deep flow block. Training sends a noised demonstration chunk right to left through five unconditioned shallow blocks and then the deep block, to a latent scored by negative log-likelihood, with every token transformed in parallel. Sampling runs the same blocks left to right from Gaussian noise, one token at a time, followed by a Tweedie step. Each block is an affine autoregressive transform whose shift and scale for a token come from the tokens before it. The deep-block attention mask shows a fully visible context prefix, causal attention over action inputs including the diagonal, and masked future inputs. Context never attends to actions.';

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"${standalone ? ` width="${width}" height="${height}"` : ''} role="img" aria-labelledby="a-title a-desc">`,
    `<title id="a-title">${title}</title><desc id="a-desc">${description}</desc>`,
    standalone ? `<style>${figureCss(LIGHT)}</style>` : '',
    `<defs>${['ink', 'context', 'flow'].map(marker).join('')}</defs>`,
    ...out,
    '</svg>',
  ].join('\n');
}
