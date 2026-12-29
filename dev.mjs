import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const shell = true;

const frontend = spawn(isWin ? 'npm.cmd' : 'npm', ['--prefix', 'frontend', 'run', 'dev'], {
  stdio: 'inherit',
  shell
});

const backend = spawn('mvn', ['spring-boot:run'], {
  cwd: 'backend',
  stdio: 'inherit',
  shell
});

const shutdown = () => {
  frontend.kill();
  backend.kill();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
