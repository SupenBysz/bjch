import { execFileSync } from 'node:child_process';
import * as nodeNet from 'node:net';
import os from 'node:os';

export const INSTALLER_SHUTDOWN_PIPE_PREFIX = 'BJCH_INSTALLER_SHUTDOWN';

export interface InstallerShutdownRequest {
  pipeName: string;
  receivedAt: string;
}

export interface InstallerShutdownListener {
  pipeName: string | null;
  close(): Promise<void>;
}

export interface InstallerShutdownLogger {
  info?(message: string, details?: unknown): void;
  warn?(message: string, details?: unknown): void;
}

export interface InstallerShutdownRuntimeOptions {
  platform?: NodeJS.Platform;
  env?: NodeJS.ProcessEnv;
  logger?: InstallerShutdownLogger;
  pipeName?: string;
  userToken?: string;
  execFileSync?: (file: string, args?: readonly string[], options?: Record<string, unknown>) => string | Buffer;
  userInfo?: () => Pick<ReturnType<typeof os.userInfo>, 'username'>;
  onShutdown(request: InstallerShutdownRequest): void | Promise<void>;
}

export function normalizeInstallerShutdownPipeToken(value: string): string {
  const normalized = value.trim().replace(/[^A-Za-z0-9_.-]+/g, '_').replace(/^_+|_+$/g, '');
  return normalized || 'unknown';
}

export function buildInstallerShutdownPipeName(userToken: string): string {
  return `\\\\.\\pipe\\${INSTALLER_SHUTDOWN_PIPE_PREFIX}_${normalizeInstallerShutdownPipeToken(userToken)}`;
}

export function resolveInstallerShutdownUserToken(options: Pick<InstallerShutdownRuntimeOptions, 'platform' | 'env' | 'execFileSync' | 'userInfo'> = {}): string {
  const platform = options.platform ?? process.platform;
  const env = options.env ?? process.env;
  if (platform === 'win32') {
    try {
      const output = (options.execFileSync ?? execFileSync)('powershell.exe', [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-Command',
        '[System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value'
      ], {
        encoding: 'utf8',
        timeout: 2000,
        windowsHide: true
      });
      const sid = String(output).trim();
      if (sid) {
        return normalizeInstallerShutdownPipeToken(sid);
      }
    } catch {
      // Fall back to the current user name below. The installer uses the same fallback only if SID resolution fails.
    }
  }

  const userName = env.USERNAME ?? env.USER ?? options.userInfo?.().username ?? os.userInfo().username;
  const domain = env.USERDOMAIN ?? env.USERDNSDOMAIN ?? '';
  return normalizeInstallerShutdownPipeToken(`${domain}_${userName}`);
}

export function startInstallerShutdownListener(options: InstallerShutdownRuntimeOptions): InstallerShutdownListener {
  const platform = options.platform ?? process.platform;
  if (platform !== 'win32') {
    return {
      pipeName: null,
      async close() {
        // no-op on non-Windows platforms
      }
    };
  }

  const logger = options.logger ?? console;
  const userToken = options.userToken ?? resolveInstallerShutdownUserToken(options);
  const pipeName = options.pipeName ?? buildInstallerShutdownPipeName(userToken);
  let shutdownRequested = false;
  let closeStarted = false;
  let serverListening = false;

  const server = nodeNet.createServer((socket) => {
    socket.setEncoding('utf8');
    socket.setTimeout(1500);

    const acceptShutdown = () => {
      socket.write('accepted\n');
      socket.end();
      if (shutdownRequested) {
        return;
      }
      shutdownRequested = true;
      setImmediate(() => {
        void Promise.resolve(options.onShutdown({
          pipeName,
          receivedAt: new Date().toISOString()
        })).catch((error) => {
          logger.warn?.('[installer-shutdown] shutdown handler failed', {
            error: error instanceof Error ? error.message : String(error)
          });
        });
      });
    };

    socket.once('data', (chunk) => {
      const command = String(chunk).trim().toLowerCase();
      if (command === 'shutdown' || command === 'shutdown\\n') {
        acceptShutdown();
        return;
      }
      socket.write('ignored\n');
      socket.end();
    });
    socket.once('timeout', () => {
      socket.end();
    });
    socket.on('error', () => {
      // Best effort local IPC channel for installer shutdown only.
    });
  });

  server.on('listening', () => {
    serverListening = true;
    logger.info?.('[installer-shutdown] listener started', { pipeName });
  });
  server.on('error', (error) => {
    logger.warn?.('[installer-shutdown] listener failed', {
      pipeName,
      error: error instanceof Error ? error.message : String(error)
    });
  });
  server.listen(pipeName);

  return {
    pipeName,
    async close() {
      if (closeStarted || !serverListening) {
        closeStarted = true;
        return;
      }
      closeStarted = true;
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });
    }
  };
}
