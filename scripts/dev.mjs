import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const isWin = process.platform === 'win32';
const rootDir = process.cwd();

const workspacePackages = [
  'packages/contracts',
  'packages/content',
  'packages/domain',
  'packages/providers',
];

function runNpmSync(args) {
  if (isWin) {
    return spawnSync('cmd.exe', ['/d', '/s', '/c', `npm ${args.join(' ')}`], {
      stdio: 'inherit',
      cwd: rootDir,
    });
  }
  return spawnSync('npm', args, { stdio: 'inherit', cwd: rootDir });
}

function spawnNpm(args) {
  if (isWin) {
    return spawn('cmd.exe', ['/d', '/s', '/c', `npm ${args.join(' ')}`], {
      stdio: 'inherit',
      cwd: rootDir,
    });
  }
  return spawn('npm', args, { stdio: 'inherit', cwd: rootDir });
}

// Ensure workspace dependencies are built before starting API + Web dev servers
for (const pkg of workspacePackages) {
  const distEntry = path.join(rootDir, pkg, 'dist', 'index.js');
  if (!fs.existsSync(distEntry)) {
    console.log(`[dev] Building workspace package ${pkg}...`);
    const res = runNpmSync([`--workspace=${pkg}`, 'run', 'build']);
    if (res.status !== 0) {
      console.error(`[dev] Failed to build ${pkg}. Try running "npm install && npm run build" first.`);
      process.exit(res.status ?? 1);
    }
  }
}

const api = spawnNpm(['--workspace=apps/api', 'run', 'dev']);
const web = spawnNpm(['--workspace=apps/web', 'run', 'dev']);

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (!api.killed) api.kill('SIGINT');
  if (!web.killed) web.kill('SIGINT');
  process.exit(code);
}

api.on('exit', (code) => {
  if (!shuttingDown && code && code !== 0) {
    console.error(`[dev] API server exited with code ${code}`);
  }
});

web.on('exit', (code) => {
  if (!shuttingDown && code && code !== 0) {
    console.error(`[dev] Web server exited with code ${code}`);
  }
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
