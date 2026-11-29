/*
 * Where things sit along the lead illustration, as fractions of the rail.
 * Shared by the server-rendered markup and the browser script so the frames
 * the reader sees and the positions the chunk snaps to can never disagree.
 *
 * Left to right is the training direction: action chunk -> noise gate ->
 * five shallow blocks -> the deep block -> Gaussian latent.
 */
export const BLOCKS = [
  { id: 'gate', kind: 'gate', from: 0.07, to: 0.13 },
  { id: 'shallow-1', kind: 'shallow', from: 0.2, to: 0.25 },
  { id: 'shallow-2', kind: 'shallow', from: 0.27, to: 0.32 },
  { id: 'shallow-3', kind: 'shallow', from: 0.34, to: 0.39 },
  { id: 'shallow-4', kind: 'shallow', from: 0.41, to: 0.46 },
  { id: 'shallow-5', kind: 'shallow', from: 0.48, to: 0.53 },
  { id: 'deep', kind: 'deep', from: 0.63, to: 0.9 },
];

/* Resting points: one before the first block, one after each block. */
export const RESTS = [0, 0.165, 0.26, 0.33, 0.4, 0.47, 0.58, 1];

export const STAGE_NAMES = [
  'Action chunk',
  'Smoothed action chunk',
  'After shallow block 1',
  'After shallow block 2',
  'After shallow block 3',
  'After shallow block 4',
  'After shallow block 5',
  'Gaussian latent',
];

/* Plot box inside the chunk card (SVG user units). */
export const PLOT = { width: 180, height: 120, inset: 18, unit: 18 };
export const plotX = index => PLOT.inset + index * ((PLOT.width - 2 * PLOT.inset) / 9);
export const plotY = value => Math.min(PLOT.height - 8, Math.max(8, PLOT.height / 2 - value * PLOT.unit));
