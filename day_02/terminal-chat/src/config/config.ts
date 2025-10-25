import dotenv from 'dotenv';
import { AppConfig, LogLevel, LogFormat } from '../types';

// Загружаем переменные окружения
dotenv.config();

/**
 * Менеджер конфигурации приложения
 */
export class ConfigManager {
  private static instance: ConfigManager;
  private config: AppConfig;

  private constructor() {
    this.config = this.loadConfig();
  }

  /**
   * Получить экземпляр конфигурации (Singleton)
   */
  public static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  /**
   * Получить конфигурацию приложения
   */
  public getConfig(): AppConfig {
    return this.config;
  }

  /**
   * Загрузить конфигурацию из переменных окружения
   */
  private loadConfig(): AppConfig {
    // Валидация обязательных переменных
    this.validateRequiredEnvVars();

    return {
      perplexity: {
        apiKey: process.env['PERPLEXITY_API_KEY']!,
        model: process.env['PERPLEXITY_MODEL'] || 'sonar-pro',
        baseUrl: process.env['PERPLEXITY_BASE_URL'] || 'https://api.perplexity.ai',
        timeout: parseInt(process.env['PERPLEXITY_TIMEOUT'] || '30000', 10)
      },
      logging: {
        level: (process.env['LOGGING_LEVEL'] as LogLevel) || 'info',
        format: (process.env['LOGGING_FORMAT'] as LogFormat) || 'text',
        file: process.env['LOGGING_FILE'] || 'chat.log'
      }
    };
  }

  /**
   * Валидация обязательных переменных окружения
   */
  private validateRequiredEnvVars(): void {
    const requiredVars = ['PERPLEXITY_API_KEY'];
    const missingVars = requiredVars.filter(varName => !process.env[varName]);

    if (missingVars.length > 0) {
      throw new Error(
        `Отсутствуют обязательные переменные окружения: ${missingVars.join(', ')}\n` +
        'Создайте файл .env с необходимыми переменными. См. env.example'
      );
    }
  }

  /**
   * Валидация API ключа Perplexity
   */
  public validatePerplexityApiKey(): boolean {
    const apiKey = this.config.perplexity.apiKey;
    return apiKey.startsWith('pplx-') && apiKey.length >= 32;
  }

  /**
   * Получить настройки Perplexity
   */
  public getPerplexityConfig() {
    return this.config.perplexity;
  }

  /**
   * Получить настройки логирования
   */
  public getLoggingConfig() {
    return this.config.logging;
  }
}
