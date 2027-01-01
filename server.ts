import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import { execFile, spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
// Dedicated internal port for FastAPI (8000 is reserved by the container control-plane).
const FASTAPI_PORT = Number(process.env.FASTAPI_PORT) || 8001;
const FASTAPI_BASE_URL = `http://127.0.0.1:${FASTAPI_PORT}`;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

let pythonProcess: ChildProcess | null = null;
let backendReadyPromise: Promise<boolean> | null = null;

const IS_WINDOWS = process.platform === 'win32';

function getVenvPythonPath(): string {
  // Windows venvs place executables under Scripts/, POSIX under bin/.
  return path.resolve(
    __dirname,
    IS_WINDOWS ? '.venv/Scripts/python.exe' : '.venv/bin/python'
  );
}

function getVenvPipPath(): string {
  return path.resolve(
    __dirname,
    IS_WINDOWS ? '.venv/Scripts/pip.exe' : '.venv/bin/pip'
  );
}

/**
 * Ordered candidate interpreters for this platform. `python3` does not exist
 * on stock Windows installs, which previously left the backend permanently
 * unavailable; `python` and the `py` launcher cover Windows, `python3`/`python`
 * cover POSIX.
 */
function pythonCandidates(): string[] {
  const candidates: string[] = [];
  const venvPython = getVenvPythonPath();
  if (fs.existsSync(venvPython)) {
    candidates.push(venvPython);
  }
  if (IS_WINDOWS) {
    candidates.push('python', 'py', 'python3');
  } else {
    candidates.push('python3', 'python');
  }
  return candidates;
}

async function hasPythonDependencies(pythonExe: string): Promise<boolean> {
  try {
    await execFileAsync(
      pythonExe,
      IS_WINDOWS && pythonExe === 'py'
        ? ['-3', '-c', 'import fastapi, uvicorn, pydantic, google.genai, dotenv, httpx']
        : ['-c', 'import fastapi, uvicorn, pydantic, google.genai, dotenv, httpx'],
      { cwd: __dirname, timeout: 8000 }
    );
    return true;
  } catch {
    return false;
  }
}

async function ensurePythonEnvironment(): Promise<string> {
  // Prefer an interpreter that already has the backend dependencies.
  for (const candidate of pythonCandidates()) {
    if (await hasPythonDependencies(candidate)) {
      return candidate;
    }
  }

  // No ready interpreter — try to provision a project venv from the best
  // available base interpreter.
  const baseExe = IS_WINDOWS ? 'python' : 'python3';
  const venvDir = path.resolve(__dirname, '.venv');
  const venvPython = getVenvPythonPath();
  const venvPip = getVenvPipPath();

  if (!fs.existsSync(venvPython)) {
    await execFileAsync(baseExe, ['-m', 'venv', venvDir], {
      cwd: __dirname,
      timeout: 60000,
    });
  }

  // Prefer the venv's own pip; fall back to `python -m pip` inside the venv.
  const installPip = async (args: string[]) => {
    try {
      await execFileAsync(venvPip, args, { cwd: __dirname, timeout: 120000 });
    } catch {
      await execFileAsync(venvPython, ['-m', 'pip', ...args], {
        cwd: __dirname,
        timeout: 120000,
      });
    }
  };

  await installPip([
    'install',
    '--quiet',
    '-r',
    path.resolve(__dirname, 'backend/requirements.txt'),
  ]);

  if (!(await hasPythonDependencies(venvPython))) {
    throw new Error(
      'Provisioned Python environment is missing backend dependencies.'
    );
  }
  return venvPython;
}

async function isFastApiHealthy(): Promise<boolean> {
  try {
    const res = await fetch(`${FASTAPI_BASE_URL}/api/health`, {
      signal: AbortSignal.timeout(1000),
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => null)) as { status?: string } | null;
    return data?.status === 'ok';
  } catch {
    return false;
  }
}

async function ensureFastApiRunning(): Promise<boolean> {
  if (await isFastApiHealthy()) {
    return true;
  }

  let pythonExe: string;
  try {
    pythonExe = await ensurePythonEnvironment();
  } catch (err) {
    console.error('[fastapi] Python environment setup failed:', err);
    return false;
  }

  if (!pythonProcess) {
    pythonProcess = spawn(
      pythonExe,
      [
        '-m',
        'uvicorn',
        'backend.main:app',
        '--host',
        '127.0.0.1',
        '--port',
        String(FASTAPI_PORT),
        '--no-access-log',
      ],
      {
        cwd: __dirname,
        env: process.env,
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );

    pythonProcess.stdout?.on('data', (chunk: Buffer) => {
      const msg = chunk.toString().trim();
      if (msg) console.info(`[fastapi] ${msg}`);
    });

    pythonProcess.stderr?.on('data', (chunk: Buffer) => {
      const msg = chunk.toString().trim();
      if (msg) console.info(`[fastapi] ${msg}`);
    });

    pythonProcess.on('exit', () => {
      pythonProcess = null;
      backendReadyPromise = null;
    });
  }

  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (await isFastApiHealthy()) {
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}

function getBackendReady(): Promise<boolean> {
  if (!backendReadyPromise) {
    backendReadyPromise = ensureFastApiRunning();
  }
  return backendReadyPromise;
}

function stopFastApi(): void {
  if (pythonProcess && !pythonProcess.killed) {
    if (IS_WINDOWS && pythonProcess.pid) {
      // SIGTERM is not delivered on Windows; terminate the process tree instead.
      execFile('taskkill', ['/pid', String(pythonProcess.pid), '/T', '/F'], () => {
        /* best effort */
      });
    } else {
      pythonProcess.kill('SIGTERM');
    }
    pythonProcess = null;
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');

  // Parse raw body for /api/* forwarding so malformed JSON is validated cleanly by FastAPI.
  app.use(
    '/api',
    express.raw({ type: '*/*', limit: '2mb' }),
    async (req: Request, res: Response) => {
      const ready = await getBackendReady();
      if (!ready) {
        res.status(503).json({
          error: 'The Python FastAPI analysis service is starting or unavailable.',
          code: 'BACKEND_UNAVAILABLE',
        });
        return;
      }

      const parsedTarget = new URL(req.originalUrl, FASTAPI_BASE_URL);
      if (
        parsedTarget.origin !== FASTAPI_BASE_URL ||
        !parsedTarget.pathname.startsWith('/api')
      ) {
        res.status(400).json({
          error: 'Invalid API request path.',
          code: 'INVALID_REQUEST_PATH',
        });
        return;
      }
      const targetUrl = parsedTarget.toString();
      const headers: Record<string, string> = {
        accept: req.get('accept') || 'application/json',
      };
      const authorization = req.get('authorization');
      if (authorization) {
        headers['authorization'] = authorization;
      }
      const contentType = req.get('content-type');
      if (contentType) {
        headers['content-type'] = contentType;
      }

      const hasBody =
        req.method !== 'GET' &&
        req.method !== 'HEAD' &&
        Buffer.isBuffer(req.body) &&
        req.body.length > 0;

      try {
        const upstream = await fetch(targetUrl, {
          method: req.method,
          headers,
          body: hasBody ? new Uint8Array(req.body) : undefined,
          signal: AbortSignal.timeout(80000),
        });

        const responseType =
          upstream.headers.get('content-type') || 'application/json';
        const responseBuffer = Buffer.from(await upstream.arrayBuffer());

        res.status(upstream.status);
        res.setHeader('Content-Type', responseType);
        res.send(responseBuffer);
      } catch (err) {
        // The cached readiness promise may be stale if the backend died after
        // booting — clear it so the next request re-provisions FastAPI.
        backendReadyPromise = null;
        if (pythonProcess && pythonProcess.exitCode !== null) {
          pythonProcess = null;
        }
        const isTimeout =
          err instanceof Error &&
          (err.name === 'TimeoutError' || err.name === 'AbortError');
        res.status(isTimeout ? 504 : 502).json({
          error: isTimeout
            ? 'The requirement analysis request timed out.'
            : 'Unable to reach the FastAPI analysis backend.',
          code: isTimeout ? 'AI_TIMEOUT' : 'BAD_GATEWAY',
        });
      }
    }
  );

  if (IS_PRODUCTION) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Eagerly boot Python FastAPI backend alongside port 3000 server
  void getBackendReady();

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.info(`BriefReady server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    stopFastApi();
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  process.on('exit', stopFastApi);
}

startServer().catch((err) => {
  console.error('Failed to start BriefReady server:', err);
  stopFastApi();
  process.exit(1);
});
