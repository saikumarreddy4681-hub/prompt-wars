const { spawn } = require('child_process');
const path = require('path');

const run = (name, cwd, command, args) => {
  const proc = spawn(command, args, {
    cwd,
    shell: true,
    stdio: 'inherit',
  });
  proc.on('exit', (code) => {
    console.log(`[${name}] exited with code ${code}`);
  });
  return proc;
};

const backendDir = path.join(__dirname, 'backend');
const frontendDir = path.join(__dirname, 'frontend');

console.log('Starting The Lost & Found Detective (Backend :5000 + Frontend :5173)...');
const b = run('backend', backendDir, 'npm', ['run', 'dev']);
const f = run('frontend', frontendDir, 'npm', ['run', 'dev']);

process.on('SIGINT', () => {
  b.kill();
  f.kill();
  process.exit(0);
});
