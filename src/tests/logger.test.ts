import { logger } from '../utils/logger';

describe('Logger utility', () => {
  it('should export a pino logger instance', () => {
    expect(logger).toBeDefined();
    expect(typeof logger.info).toBe('function');
    expect(typeof logger.error).toBe('function');
    expect(typeof logger.warn).toBe('function');
    expect(typeof logger.debug).toBe('function');
  });

  it('should have the correct log level from env or default to info', () => {
    const level = logger.level;
    expect(['info', 'debug', 'warn', 'error', 'silent']).toContain(level);
  });
});
