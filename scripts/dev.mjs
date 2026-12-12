import net from 'node:net';
import { spawn, execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function canConnect(port, host) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    const done = (connected) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(connected);
    };
    socket.setTimeout(250);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

function canListen(port, host, ipv6Only = false) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.once('error', (err) => {
      if (err && (err.code === 'EADDRINUSE' || err.code === 'EACCES')) {
        resolve(false);
        return;
      }
      // Address family unsupported / unavailable does not mean the port is occupied.
      resolve(true);
    });
    server.listen({ port, host, exclusive: true, ...(ipv6Only ? { ipv6Only: true } : {}) }, () => {
      server.close(() => resolve(true));
    });
  });
}

async function isPortAvailable(port) {
  if (await canConnect(port, '127.0.0.1')) return false;
  if (await canConnect(port, '::1')) return false;
  if (!(await canListen(port, '0.0.0.0'))) return false;
  if (!(await canListen(port, '::', true))) return false;
  return true;
}

async function findFreePort(startPort, reserved = new Set()) {
  for (let port = startPort; port < startPort + 50; port++) {
    if (reserved.has(port)) continue;
    if (await isPortAvailable(port)) return port;
  }
  throw new Error(`No free port found starting from ${startPort}`);
}

function killProcessTree(child) {
  if (!child || child.killed || !child.pid) return;
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /PID ${child.pid} /T /F`, { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  } catch {
    // Process may already have exited.
  }
}

async function main() {
  const preferredBackendPort = Number(process.env.PORT || 3001);
  const preferredFrontendPort = Number(process.env.FRONTEND_PORT || 5173);

  const backendPort = await findFreePort(preferredBackendPort);
  const frontendPort = await findFreePort(preferredFrontendPort, new Set([backendPort]));

  const backendUrl = `http://localhost:${backendPort}`;
  const frontendUrl = `http://localhost:${frontendPort}`;

  console.log(`[SchoolMart Dev] Backend:  ${backendUrl}`);
  console.log(`[SchoolMart Dev] Frontend: ${frontendUrl} (proxying /api & /uploads -> ${backendUrl})`);

  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

  const backend = spawn(npmCmd, ['run', 'dev', '--prefix', 'backend'], {
    cwd: rootDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      PORT: String(backendPort),
      FRONTEND_URL: frontendUrl,
      SITE_URL: frontendUrl,
    },
  });

  const frontend = spawn(
    npmCmd,
    ['run', 'dev', '--prefix', 'frontend', '--', '--port', String(frontendPort), '--strictPort'],
    {
      cwd: rootDir,
      stdio: 'inherit',
      shell: process.platform === 'win32',
      env: {
        ...process.env,
        BACKEND_URL: backendUrl,
      },
    }
  );

  let shuttingDown = false;
  const shutdown = (exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    killProcessTree(frontend);
    killProcessTree(backend);
    process.exit(exitCode);
  };

  process.once('SIGINT', () => shutdown(0));
  process.once('SIGTERM', () => shutdown(0));

  backend.once('exit', (code) => {
    if (!shuttingDown) {
      console.error(`[SchoolMart Dev] Backend exited with code ${code ?? 1}. Stopping frontend...`);
      shutdown(code ?? 1);
    }
  });

  frontend.once('exit', (code) => {
    if (!shuttingDown) {
      console.error(`[SchoolMart Dev] Frontend exited with code ${code ?? 1}. Stopping backend...`);
      shutdown(code ?? 1);
    }
  });
}

main().catch((err) => {
  console.error('[SchoolMart Dev] Failed to start:', err);
  process.exit(1);
});
