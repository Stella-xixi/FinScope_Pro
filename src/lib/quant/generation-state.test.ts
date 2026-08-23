import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  cancelQuantGenerationRun,
  readQuantGenerationState,
  startQuantGenerationRun,
  updateQuantGenerationStep,
} from './generation-state';

const temporaryProjects: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryProjects.splice(0).map((projectPath) =>
      fs.rm(projectPath, { recursive: true, force: true })
    )
  );
});

describe('generation state terminal transitions', () => {
  it('retries transient Windows rename contention and removes the temporary file', async () => {
    const projectPath = await fs.mkdtemp(path.join(os.tmpdir(), 'quantpilot-generation-state-'));
    temporaryProjects.push(projectPath);
    const rename = fs.rename.bind(fs);
    let attempts = 0;
    const renameSpy = vi.spyOn(fs, 'rename').mockImplementation(async (source, destination) => {
      attempts += 1;
      if (attempts < 3) {
        const error = new Error('operation not permitted') as NodeJS.ErrnoException;
        error.code = 'EPERM';
        throw error;
      }
      return rename(source, destination);
    });

    try {
      await startQuantGenerationRun({
        projectPath,
        projectId: 'project-retry',
        requestId: 'request-retry',
        instruction: 'generate a dashboard',
      });
    } finally {
      renameSpy.mockRestore();
    }

    expect(attempts).toBe(3);
    expect(await readQuantGenerationState(projectPath)).toMatchObject({
      projectId: 'project-retry',
      requestId: 'request-retry',
      status: 'running',
    });
    const stateDirectory = path.join(projectPath, '.data-agent');
    expect((await fs.readdir(stateDirectory)).filter((name) => name.endsWith('.tmp'))).toEqual([]);
  });

  it('does not turn a cancelled request back into completed', async () => {
    const projectPath = await fs.mkdtemp(path.join(os.tmpdir(), 'quantpilot-generation-state-'));
    temporaryProjects.push(projectPath);
    const identifiers = {
      projectPath,
      projectId: 'project-state',
      requestId: 'request-state',
    };

    await startQuantGenerationRun({
      ...identifiers,
      instruction: 'generate a dashboard',
    });
    await cancelQuantGenerationRun({ ...identifiers, reason: 'user paused' });
    await updateQuantGenerationStep({
      ...identifiers,
      stepId: 'completed',
      status: 'success',
      summary: 'late completion',
      runStatus: 'completed',
    });

    expect(await readQuantGenerationState(projectPath)).toMatchObject({
      status: 'cancelled',
      requestId: 'request-state',
    });
  });
});
