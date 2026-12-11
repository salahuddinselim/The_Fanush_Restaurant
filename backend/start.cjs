const { spawn } = require('child_process');
const { existsSync } = require('fs');
const { join } = require('path');

// Prefer the project's own environment so requirements.txt is what actually runs.
const venv = join(__dirname, '.venv', 'Scripts', 'python.exe');
const proc = spawn(existsSync(venv) ? venv : 'python', ['-m', 'uvicorn', 'app.main:app', '--host', '0.0.0.0', '--port', '8001', '--reload'], {
  cwd: __dirname, stdio: 'inherit', windowsHide: true
});
proc.on('close', (code) => process.exit(code));
