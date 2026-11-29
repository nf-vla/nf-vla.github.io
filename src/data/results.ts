/*
 * Every number on the page, transcribed from the paper.
 * Table 1 -> libero, Table 2 -> liberoPlus, Figure 2 -> ablations, Table 3 -> latency.
 */
export interface Row {
  name: string;
  /** Rendered as a subscript after the name, e.g. the 0.5 in π0.5. */
  sub?: string;
  note?: string;
  ours?: boolean;
  values: number[];
}

export const libero = {
  dims: ['Spatial', 'Object', 'Goal', 'Long', 'Average'],
  rows: [
    { name: 'UniVLA', values: [96.5, 96.8, 95.6, 92.0, 95.2] },
    { name: 'OpenVLA', values: [84.7, 88.4, 79.2, 53.7, 76.5] },
    { name: 'OpenVLA-OFT', values: [97.6, 98.4, 97.9, 94.5, 97.1] },
    { name: 'π', sub: '0.5', values: [98.8, 98.2, 98.0, 92.4, 96.9] },
    { name: 'MolmoAct', values: [87.0, 95.4, 87.6, 77.2, 86.6] },
    { name: 'CoT-VLA', values: [87.5, 91.6, 87.6, 69.0, 81.1] },
    { name: 'π', sub: '0', values: [96.8, 98.8, 95.8, 85.2, 94.2] },
    { name: 'WorldVLA', values: [87.6, 96.2, 83.4, 60.0, 81.8] },
    { name: 'UnifiedVLA', values: [95.4, 98.8, 93.6, 94.0, 95.5] },
    { name: 'SmolVLA', values: [93.0, 94.0, 91.0, 77.0, 88.8] },
    { name: 'UniAct', values: [77.0, 87.0, 77.0, 70.0, 77.8] },
    { name: 'NinA', note: 'Transformer', values: [97.0, 97.8, 93.8, 92.0, 95.2] },
    { name: 'RoMAN-Flow', note: 'NF-IQL', values: [95.0, 99.4, 94.6, 92.2, 95.3] },
    { name: 'NF-VLA', ours: true, values: [97.4, 99.8, 98.4, 97.8, 98.4] },
  ] satisfies Row[],
};

export const liberoPlus = {
  dims: ['Camera', 'Robot', 'Language', 'Light', 'Background', 'Noise', 'Layout', 'Overall'],
  rows: [
    { name: 'OpenVLA', values: [0.8, 3.5, 23.0, 8.1, 34.8, 15.2, 28.5, 15.6] },
    { name: 'OpenVLA-OFT', values: [56.4, 31.9, 79.5, 88.7, 93.3, 75.8, 74.2, 69.6] },
    { name: 'OpenVLA-OFT', sub: 'w', values: [10.4, 38.7, 70.5, 76.8, 93.6, 49.9, 69.9, 55.8] },
    { name: 'NORA', values: [2.2, 37.0, 65.1, 45.7, 58.6, 12.8, 62.1, 39.0] },
    { name: 'WorldVLA', values: [0.1, 27.9, 41.6, 43.7, 17.1, 10.9, 38.0, 25.0] },
    { name: 'UniVLA', values: [1.8, 46.2, 69.6, 69.0, 81.0, 21.2, 31.9, 43.9] },
    { name: 'π', sub: '0', values: [13.8, 6.0, 58.8, 85.0, 81.4, 79.0, 68.9, 53.6] },
    { name: 'π', sub: '0', note: 'Fast', values: [65.1, 21.6, 61.0, 73.2, 73.2, 74.4, 68.8, 61.6] },
    { name: 'RIPT-VLA', values: [55.2, 31.2, 77.6, 88.4, 91.6, 73.5, 74.2, 68.4] },
    { name: 'OpenVLA-OFT', sub: 'm', values: [55.6, 21.7, 81.0, 92.7, 91.0, 78.6, 68.7, 67.9] },
    { name: 'NF-VLA', ours: true, values: [57.0, 53.8, 64.8, 96.9, 87.4, 75.8, 83.7, 72.6] },
  ] satisfies Row[],
};

export const suites = ['Spatial', 'Object', 'Goal', 'Long', 'Average'];

/** Figure 2. Averages are the unrounded means of the four suites. */
export const ablations = {
  full: [97.4, 99.8, 98.4, 97.8, 98.35],
  variants: [
    {
      key: 'no-denoising',
      title: 'w/o denoising',
      short: 'w/o denoising',
      values: [97.2, 98.8, 94.4, 95.4, 96.45],
    },
    {
      key: 'prefix-all',
      title: 'Prefix in every block',
      short: 'Prefix, all blocks',
      values: [97.8, 99.2, 97.6, 94.0, 97.15],
    },
    {
      key: 'adaln-all',
      title: 'AdaLN in every block',
      short: 'AdaLN, all blocks',
      values: [92.6, 97.8, 93.0, 88.0, 92.85],
    },
  ],
};

/** Table 3: latency, memory and parameter counts for each configuration. */
export const latency = {
  table: [
    { name: 'Prefix, all blocks', sampling: '53.29 ± 0.07', tweedie: '13.16 ± 0.01', memory: '2.79', params: '303' },
    { name: 'AdaLN, all blocks', sampling: '71.90 ± 0.24', tweedie: '12.95 ± 0.01', memory: '3.36', params: '483' },
    { name: 'NF-VLA', ours: true, sampling: '50.10 ± 0.03', tweedie: '11.89 ± 0.02', memory: '2.75', params: '303' },
  ],
};
