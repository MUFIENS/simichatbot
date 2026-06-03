import fs from 'fs/promises';
import { logger } from './logger';

/**
 * Safely removes a list of temporary files.
 * Does not throw if a file is already deleted or missing.
 * @param filePaths Array of absolute file paths to delete
 */
export async function cleanupTempFiles(filePaths: string[]): Promise<void> {
  await Promise.allSettled(
    filePaths.map(async (filePath) => {
      try {
        await fs.unlink(filePath);
        logger.debug(`Cleaned up temp file: ${filePath}`);
      } catch (error) {
        // Ignore ENOENT (File not found)
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          logger.warn(`Failed to clean up file ${filePath}: ${error}`);
        }
      }
    })
  );
}
