import { ConfigManager } from '../config/config';

// Мокаем dotenv
jest.mock('dotenv', () => ({
  config: jest.fn()
}));

describe('ConfigManager', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    // Сохраняем оригинальные переменные окружения
    originalEnv = { ...process.env };
    
    // Очищаем переменные окружения
    delete process.env['PERPLEXITY_API_KEY'];
    delete process.env['PERPLEXITY_MODEL'];
    delete process.env['PERPLEXITY_BASE_URL'];
    delete process.env['PERPLEXITY_TIMEOUT'];
    delete process.env['LOGGING_LEVEL'];
    delete process.env['LOGGING_FORMAT'];
    delete process.env['LOGGING_FILE'];
    
    // Сбрасываем singleton
    (ConfigManager as any).instance = undefined;
  });

  afterEach(() => {
    // Восстанавливаем оригинальные переменные окружения
    process.env = originalEnv;
    // Сбрасываем singleton
    (ConfigManager as any).instance = undefined;
  });

  describe('getInstance', () => {
    test('should return singleton instance', () => {
      // Устанавливаем API ключ для теста
      process.env['PERPLEXITY_API_KEY'] = 'pplx-test-key-123456789012345678901234567890';
      
      const instance1 = ConfigManager.getInstance();
      const instance2 = ConfigManager.getInstance();
      
      expect(instance1).toBe(instance2);
    });
  });

  describe('validation', () => {
    test('should throw error when PERPLEXITY_API_KEY is missing', () => {
      // Убеждаемся, что API ключ удален
      delete process.env['PERPLEXITY_API_KEY'];
      
      expect(() => {
        ConfigManager.getInstance();
      }).toThrow('Отсутствуют обязательные переменные окружения: PERPLEXITY_API_KEY');
    });

    test('should not throw error when PERPLEXITY_API_KEY is provided', () => {
      process.env['PERPLEXITY_API_KEY'] = 'pplx-test-key-123456789012345678901234567890';
      
      expect(() => {
        ConfigManager.getInstance();
      }).not.toThrow();
    });
  });

  describe('getConfig', () => {
    beforeEach(() => {
      process.env['PERPLEXITY_API_KEY'] = 'pplx-test-key-123456789012345678901234567890';
    });

    test('should return default configuration', () => {
      const configManager = ConfigManager.getInstance();
      const config = configManager.getConfig();

      expect(config.perplexity.apiKey).toBe('pplx-test-key-123456789012345678901234567890');
      expect(config.perplexity.model).toBe('sonar-pro');
      expect(config.perplexity.baseUrl).toBe('https://api.perplexity.ai');
      expect(config.perplexity.timeout).toBe(30000);
      expect(config.logging.level).toBe('info');
      expect(config.logging.format).toBe('text');
      expect(config.logging.file).toBe('chat.log');
    });

    test('should use custom environment variables', () => {
      process.env['PERPLEXITY_MODEL'] = 'custom-model';
      process.env['PERPLEXITY_BASE_URL'] = 'https://custom.api.com';
      process.env['PERPLEXITY_TIMEOUT'] = '60000';
      process.env['LOGGING_LEVEL'] = 'debug';
      process.env['LOGGING_FORMAT'] = 'json';
      process.env['LOGGING_FILE'] = 'custom.log';

      const configManager = ConfigManager.getInstance();
      const config = configManager.getConfig();

      expect(config.perplexity.model).toBe('custom-model');
      expect(config.perplexity.baseUrl).toBe('https://custom.api.com');
      expect(config.perplexity.timeout).toBe(60000);
      expect(config.logging.level).toBe('debug');
      expect(config.logging.format).toBe('json');
      expect(config.logging.file).toBe('custom.log');
    });
  });

  describe('validatePerplexityApiKey', () => {
    beforeEach(() => {
      process.env['PERPLEXITY_API_KEY'] = 'pplx-test-key-123456789012345678901234567890';
    });

    test('should return true for valid API key', () => {
      const configManager = ConfigManager.getInstance();
      expect(configManager.validatePerplexityApiKey()).toBe(true);
    });

    test('should return false for invalid API key format', () => {
      process.env['PERPLEXITY_API_KEY'] = 'invalid-key';
      
      const configManager = ConfigManager.getInstance();
      expect(configManager.validatePerplexityApiKey()).toBe(false);
    });

    test('should return false for short API key', () => {
      process.env['PERPLEXITY_API_KEY'] = 'pplx-short';
      
      const configManager = ConfigManager.getInstance();
      expect(configManager.validatePerplexityApiKey()).toBe(false);
    });
  });

  describe('getPerplexityConfig', () => {
    beforeEach(() => {
      process.env['PERPLEXITY_API_KEY'] = 'pplx-test-key-123456789012345678901234567890';
    });

    test('should return perplexity configuration', () => {
      const configManager = ConfigManager.getInstance();
      const perplexityConfig = configManager.getPerplexityConfig();

      expect(perplexityConfig).toEqual({
        apiKey: 'pplx-test-key-123456789012345678901234567890',
        model: 'sonar-pro',
        baseUrl: 'https://api.perplexity.ai',
        timeout: 30000
      });
    });
  });

  describe('getLoggingConfig', () => {
    beforeEach(() => {
      process.env['PERPLEXITY_API_KEY'] = 'pplx-test-key-123456789012345678901234567890';
    });

    test('should return logging configuration', () => {
      const configManager = ConfigManager.getInstance();
      const loggingConfig = configManager.getLoggingConfig();

      expect(loggingConfig).toEqual({
        level: 'info',
        format: 'text',
        file: 'chat.log'
      });
    });
  });
});
