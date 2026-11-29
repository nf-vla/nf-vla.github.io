/*
 * Re-encodes the clips listed in src/data/rollouts.ts for the web.
 *
 *   npm run rollouts -- /path/to/raw/evaluation/videos
 *
 * Each clip becomes a 640 px H.264 MP4 with no audio track, plus a JPEG poster of its
 * first frame, in public/static/videos. Needs ffmpeg on the PATH and Node 24 (which
 * reads the TypeScript data file directly).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as rollouts from '../src/data/rollouts.ts';

const SIZE = 640;
const root = fileURLToPath(new URL('..', import.meta.url));
const output = join(root, 'public/static/videos');
const source = process.argv[2] && resolve(process.argv[2]);

if (!source || !existsSync(source)) {
  console.error('Pass the folder of raw evaluation videos:\n  npm run rollouts -- /path/to/videos');
  process.exit(1);
}
mkdirSync(output, { recursive: true });

const ffmpeg = args => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: ['ignore', 'inherit', 'inherit'] });
const scale = `scale=${SIZE}:${SIZE}:flags=lanczos`;
let total = 0;

for (const clip of Object.values(rollouts).filter(Array.isArray).flat()) {
  const input = join(source, clip.source);
  if (!existsSync(input)) {
    console.error(`Missing: ${clip.source}`);
    process.exitCode = 1;
    continue;
  }
  const video = join(output, `${clip.id}.mp4`);
  const poster = join(output, `${clip.id}.jpg`);
  // faststart moves the index to the front so playback can begin before the file has loaded.
  ffmpeg(['-i', input, '-an', '-vf', scale, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '27',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', video]);
  ffmpeg(['-i', input, '-frames:v', '1', '-vf', scale, '-q:v', '5', '-update', '1', poster]);
  const kb = (statSync(video).size + statSync(poster).size) / 1024;
  total += kb;
  console.log(`${clip.id.padEnd(24)} ${kb.toFixed(0).padStart(5)} KB`);
}
console.log(`${'total'.padEnd(24)} ${total.toFixed(0).padStart(5)} KB`);
