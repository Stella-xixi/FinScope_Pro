import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

type ChildProcessHandle = {
  pid?: number;
  kill(signal?: NodeJS.Signals | number): boolean;
};

type TerminateOptions = {
  platform?: NodeJS.Platform;
  killGroup?: typeof process.kill;
  taskkill?: (pid: number) => Promise<void>;
};

type ProjectProcessOptions = {
  platform?: NodeJS.Platform;
  findPids?: (projectPath: string) => Promise<number[]>;
  taskkill?: (pid: number) => Promise<void>;
};

async function defaultTaskkill(pid: number): Promise<void> {
  await execFileAsync('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true });
}

async function defaultFindWindowsProjectPids(projectPath: string): Promise<number[]> {
  const command = [
    '$needle = $env:QUANTPILOT_PREVIEW_PROJECT_PATH;',
    'Get-CimInstance Win32_Process',
    "| Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -and $_.CommandLine.IndexOf($needle, [System.StringComparison]::OrdinalIgnoreCase) -ge 0 }",
    '| ForEach-Object { $_.ProcessId }',
  ].join(' ');
  const { stdout } = await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', command],
    {
      windowsHide: true,
      env: { ...process.env, QUANTPILOT_PREVIEW_PROJECT_PATH: projectPath },
    },
  );
  return Array.from(new Set(
    stdout
      .split(/\r?\n/u)
      .map((value) => Number.parseInt(value.trim(), 10))
      .filter((pid) => Number.isInteger(pid) && pid > 0),
  ));
}

export async function terminateProjectProcessTrees(
  projectPath: string,
  options: ProjectProcessOptions = {},
): Promise<void> {
  if ((options.platform ?? process.platform) !== 'win32') return;
  const findPids = options.findPids ?? defaultFindWindowsProjectPids;
  const taskkill = options.taskkill ?? defaultTaskkill;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const pids = await findPids(projectPath);
    if (pids.length === 0) return;
    await Promise.all(pids.map((pid) => taskkill(pid).catch(() => undefined)));
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}

export async function terminatePreviewProcessTree(
  child: ChildProcessHandle | null,
  options: TerminateOptions = {},
): Promise<void> {
  if (!child?.pid) return;

  const platform = options.platform ?? process.platform;
  if (platform === 'win32') {
    try {
      await (options.taskkill ?? defaultTaskkill)(child.pid);
    } catch {
      try { child.kill('SIGTERM'); } catch { /* Process already exited. */ }
    }
    return;
  }

  const killGroup = options.killGroup ?? process.kill;
  try {
    killGroup(-child.pid, 'SIGTERM');
    const forceKill = setTimeout(() => {
      try { killGroup(-child.pid!, 'SIGKILL'); } catch { /* Process group already exited. */ }
    }, 5_000);
    forceKill.unref?.();
  } catch {
    try { child.kill('SIGTERM'); } catch { /* Process already exited. */ }
  }
}
