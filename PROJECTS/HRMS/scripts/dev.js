const { spawn } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const processes = [];

function start(name, color, cwd, args) {
  const child = spawn(npmCmd, args, {
    cwd,
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: isWin,
  });

  const prefix = `\x1b[${color}m[${name}]\x1b[0m `;
  const pipe = (stream, target) => {
    let buffer = '';
    stream.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop();
      for (const line of lines) {
        if (line.length) target.write(`${prefix}${line}\n`);
      }
    });
    stream.on('end', () => {
      if (buffer.length) target.write(`${prefix}${buffer}\n`);
    });
  };

  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);

  child.on('exit', (code) => {
    console.log(`${prefix}exited with code ${code ?? 0}`);
  });

  processes.push(child);
}

console.log('Starting PulseHR Backend (http://localhost:5000) & Frontend (http://localhost:5173)...');
start('server', '36', path.join(root, 'server'), ['run', 'dev']);
start('client', '35', path.join(root, 'client'), ['run', 'dev']);

const shutdown = () => {
  for (const p of processes) {
    if (!p.killed) p.kill();
  }
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
