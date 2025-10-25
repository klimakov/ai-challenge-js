// Настройка тестового окружения
import dotenv from 'dotenv';

// Загружаем тестовые переменные окружения
dotenv.config({ path: '.env.test' });

// Устанавливаем тестовые переменные по умолчанию
process.env['PERPLEXITY_API_KEY'] = process.env['PERPLEXITY_API_KEY'] || 'pplx-test-key-123456789012345678901234567890';
process.env['PERPLEXITY_MODEL'] = process.env['PERPLEXITY_MODEL'] || 'sonar-pro';
process.env['PERPLEXITY_BASE_URL'] = process.env['PERPLEXITY_BASE_URL'] || 'https://api.perplexity.ai';
process.env['LOGGING_LEVEL'] = process.env['LOGGING_LEVEL'] || 'error';
process.env['LOGGING_FORMAT'] = process.env['LOGGING_FORMAT'] || 'text';
process.env['LOGGING_FILE'] = process.env['LOGGING_FILE'] || 'test.log';

// Отключаем логирование в тестах
console.log = jest.fn();
console.error = jest.fn();
console.warn = jest.fn();

// Тест для setup файла
describe('Setup', () => {
  test('should configure test environment', () => {
    expect(process.env['PERPLEXITY_API_KEY']).toBeDefined();
    expect(process.env['PERPLEXITY_MODEL']).toBeDefined();
    expect(process.env['LOGGING_LEVEL']).toBeDefined();
  });
});
