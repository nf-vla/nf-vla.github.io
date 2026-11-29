/*
 * A real, tiny normalizing flow for the lead illustration.
 *
 * It is NOT the trained NF-VLA model. It is the exact flow for a toy problem
 * that has the same shape: a ten-step, one-dimensional "action chunk" drawn
 * from a smooth Gaussian process, observed through Gaussian smoothing noise.
 *
 * For Gaussian data an affine autoregressive block with linear conditioners is
 * a triangular matrix, so everything here is exact linear algebra:
 *   - six blocks with alternating autoregressive order (lower, upper, ...),
 *   - five "shallow" blocks that carry no context (no mean shift),
 *   - one "deep" block that does most of the work and removes the
 *     context-dependent mean,
 *   - a Tweedie step that uses the model's own score to remove the smoothing.
 */
export const H = 10;

const zeros = () => Array.from({ length: H }, () => new Array(H).fill(0));
const matmul = (A, B) => A.map(row => B[0].map((_, j) => row.reduce((sum, a, k) => sum + a * B[k][j], 0)));
const matvec = (A, v) => A.map(row => row.reduce((sum, a, k) => sum + a * v[k], 0));
const flip = A => A.map(row => [...row].reverse()).reverse();

/* A = L Lᵀ with L lower triangular: an autoregressive map in natural token order. */
function cholesky(A) {
  const L = zeros();
  for (let i = 0; i < H; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = A[i][j];
      for (let k = 0; k < j; k++) sum -= L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(sum) : sum / L[j][j];
    }
  }
  return L;
}

/* A = U Uᵀ with U upper triangular: the same thing in reversed token order. */
const reverseCholesky = A => flip(cholesky(flip(A)));

function inverse(A) {
  const M = A.map((row, i) => [...row, ...zeros()[0].map((_, j) => (i === j ? 1 : 0))]);
  for (let col = 0; col < H; col++) {
    let pivot = col;
    for (let row = col + 1; row < H; row++) if (Math.abs(M[row][col]) > Math.abs(M[pivot][col])) pivot = row;
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const scale = M[col][col];
    for (let j = 0; j < 2 * H; j++) M[col][j] /= scale;
    for (let row = 0; row < H; row++) {
      if (row === col) continue;
      const factor = M[row][col];
      if (factor) for (let j = 0; j < 2 * H; j++) M[row][j] -= factor * M[col][j];
    }
  }
  return M.map(row => row.slice(H));
}

export function createFlow({ lengthScale = 2.4, amplitude = 0.6, sigma = 0.12 } = {}) {
  const clean = zeros().map((row, i) => row.map((_, j) => amplitude ** 2 * Math.exp(-((i - j) ** 2) / (2 * lengthScale ** 2))));
  const smoothed = clean.map((row, i) => row.map((k, j) => k + (i === j ? sigma ** 2 : 0)));
  /* Covariance after each block: the smoothed data at 0, white noise at 1. */
  const blend = tau => smoothed.map((row, i) => row.map((s, j) => (1 - tau) * s + (i === j ? tau : 0)));
  // The shallow blocks each do a little; the deep block does most of the work.
  const schedule = [0, 0.03, 0.07, 0.12, 0.18, 0.25, 1];

  const forward = [];
  const backward = [];
  for (let k = 1; k <= 6; k++) {
    const factor = k % 2 ? cholesky : reverseCholesky;
    const before = factor(blend(schedule[k - 1]));
    const after = factor(blend(schedule[k]));
    forward.push(matmul(after, inverse(before)));
    backward.push(matmul(before, inverse(after)));
  }

  /* The context-dependent part: a gentle reach from low to high. */
  const mean = Array.from({ length: H }, (_, i) => {
    const t = i / (H - 1);
    return 0.85 * (2 * t * t * (3 - 2 * t) - 1);
  });
  const deepMean = forward.slice(0, 5).reduce((v, T) => matvec(T, v), mean);
  const tweedieGain = matmul(clean, inverse(smoothed));

  return {
    /* Latent -> every intermediate state, indexed like STAGE_NAMES. */
    sample(z) {
      const stages = new Array(8);
      stages[7] = [...z];
      stages[6] = matvec(backward[5], z).map((v, i) => v + deepMean[i]);
      for (let k = 5; k >= 1; k--) stages[k] = matvec(backward[k - 1], stages[k + 1]);
      stages[0] = matvec(tweedieGain, stages[1].map((v, i) => v - mean[i])).map((v, i) => v + mean[i]);
      return stages;
    },
    /* Smoothed chunk -> latent, for checking that the map really inverts. */
    encode(x) {
      const shallow = forward.slice(0, 5).reduce((v, T) => matvec(T, v), x);
      return matvec(forward[5], shallow.map((v, i) => v - deepMean[i]));
    },
  };
}

/* Deterministic standard-normal draws, so the first paint is the same everywhere. */
export function noise(seed) {
  let state = seed >>> 0;
  const uniform = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: H }, () => Math.sqrt(-2 * Math.log(1 - uniform())) * Math.cos(2 * Math.PI * uniform()));
}

export const FIRST_SEED = 19;
