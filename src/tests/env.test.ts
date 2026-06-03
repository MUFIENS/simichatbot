import { validateEnv, env } from '../utils/env';

describe('Environment utility', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should validate and parse valid environment variables', () => {
    process.env.NODE_ENV = 'production';
    process.env.LOG_LEVEL = 'warn';
    process.env.GEMINI_API_KEY = 'test-key';

    const result = validateEnv();
    expect(result.NODE_ENV).toBe('production');
    expect(result.LOG_LEVEL).toBe('warn');
  });

  it('should set default values when variables are omitted', () => {
    delete process.env.NODE_ENV;
    delete process.env.LOG_LEVEL;
    process.env.GEMINI_API_KEY = 'test-key';

    const result = validateEnv();
    expect(result.NODE_ENV).toBe('development');
    expect(result.LOG_LEVEL).toBe('info');
  });

  it('should throw error if an explicitly required variable is missing/invalid', () => {
    process.env.LOG_LEVEL = 'invalid_level';
    expect(() => validateEnv()).toThrow();
  });

  it('should throw error if GEMINI_API_KEY is missing', () => {
    delete process.env.GEMINI_API_KEY;
    expect(() => validateEnv()).toThrow();
  });
});
