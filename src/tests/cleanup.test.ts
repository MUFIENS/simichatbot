import { cleanupTempFiles } from '../utils/cleanup';
import fs from 'fs';
import path from 'path';
import os from 'os';

describe('Cleanup utility', () => {
  const tempDir = os.tmpdir();
  
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should delete existing files', async () => {
    const testFile = path.join(tempDir, `test-cleanup-${Date.now()}.tmp`);
    fs.writeFileSync(testFile, 'dummy data');
    expect(fs.existsSync(testFile)).toBe(true);

    await cleanupTempFiles([testFile]);
    expect(fs.existsSync(testFile)).toBe(false);
  });

  it('should not throw if file does not exist', async () => {
    const fakeFile = path.join(tempDir, 'does-not-exist.tmp');
    await expect(cleanupTempFiles([fakeFile])).resolves.not.toThrow();
  });
});
