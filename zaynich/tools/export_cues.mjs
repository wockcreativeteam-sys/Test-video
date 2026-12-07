// Exports the film's cue sheet (beat times, footfalls, debris breaks and floor strikes) to
// zaynich/audio/cues.json via the page itself, so picture and sound share one source of truth.
import { spawnSync } from 'node:child_process';
const r = spawnSync('xvfb-run', ['-a', '-s', '-screen 0 2208x720x24', 'node', 'zaynich/tools/render.mjs', 'cues', '--out', 'zaynich/audio/cues.json'], { stdio: 'inherit', env: { ...process.env, GL: 'llvm' } });
process.exit(r.status ?? 1);
