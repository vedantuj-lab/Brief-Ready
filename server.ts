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

function getVenvPythonPath(): string {
  return path.resolve(__dirname, '.venv/bin/python');
}

function resolvePythonExecutable(): string {
  const venvPython = getVenvPythonPath();
  if (fs.existsSync(venvPython)) {
    return venvPython;
  }
  return 'python3';
}

async function hasPythonDependencies(pythonExe: string): Promise<boolean> {
  try {
    await execFileAsync(
      pythonExe,
      ['-c', 'import fastapi, uvicorn, pydantic, google.genai, dotenv, httpx'],
      { cwd: __dirname, timeout: 5000 }
    );
    return true;
  } catch {
    return false;
  }
}

async function ensurePythonEnvironment(): Promise<string> {
  const currentExe = resolvePythonExecutable();
  if (await hasPythonDependencies(currentExe)) {
    return currentExe;
  }

  const venvDir = path.resolve(__dirname, '.venv');
  const venvPython = getVenvPythonPath();
  const venvPip = path.resolve(__dirname, '.venv/bin/pip');

  if (!fs.existsSync(venvPython)) {
    await execFileAsync('python3', ['-m', 'venv', venvDir, '--without-pip'], {
      cwd: __dirname,
      timeout: 30000,
    });
  }

  if (!fs.existsSync(venvPip)) {
    await execFileAsync(
      'curl',
      ['-sSf', 'https://bootstrap.pypa.io/get-pip.py', '-o', '/tmp/get-pip.py'],
      { cwd: __dirname, timeout: 30000 }
    );
    await execFileAsync(venvPython, ['/tmp/get-pip.py', '--quiet'], {
      cwd: __dirname,
      timeout: 60000,
    });
    fs.rmSync('/tmp/get-pip.py', { force: true });
  }

  await execFileAsync(
    venvPip,
    ['install', '--quiet', '-r', path.resolve(__dirname, 'backend/requirements.txt')],
    { cwd: __dirname, timeout: 120000 }
  );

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
    pythonProcess.kill('SIGTERM');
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
