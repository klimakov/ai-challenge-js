#!/usr/bin/env node

import { ConfigManager } from './config/config';
import { PerplexityService } from './service/perplexity';
import { CLI } from './ui/cli';
import { Logger } from './utils/logger';

/**
 * Главная функция приложения
 */
async function main(): Promise<void> {
  try {
    // Инициализация конфигурации
    const configManager = ConfigManager.getInstance();
    const config = configManager.getConfig();

    // Валидация API ключа
    if (!configManager.validatePerplexityApiKey()) {
      console.error('❌ Неверный формат API ключа Perplexity');
      console.error('   Ключ должен начинаться с "pplx-" и быть длиной не менее 32 символов');
      process.exit(1);
    }

    // Инициализация логгера
    const logger = new Logger(
      config.logging.file,
      config.logging.level,
      config.logging.format
    );

    logger.info('Starting Palpatin Chat application');

    // Инициализация AI сервиса
    const perplexityConfig = configManager.getPerplexityConfig();
    const aiService = new PerplexityService(
      perplexityConfig.apiKey,
      perplexityConfig.model,
      perplexityConfig.baseUrl,
      perplexityConfig.timeout,
      logger
    );

    // Проверка доступности AI сервиса
    if (!aiService.isAvailable()) {
      logger.error('AI service is not available');
      console.error('❌ AI сервис недоступен');
      process.exit(1);
    }

    // Инициализация CLI
    const cli = new CLI(aiService, logger);

    // Обработка сигналов завершения
    process.on('SIGINT', () => {
      logger.info('Received SIGINT, shutting down gracefully');
      cli.stop();
    });

    process.on('SIGTERM', () => {
      logger.info('Received SIGTERM, shutting down gracefully');
      cli.stop();
    });

    // Обработка необработанных исключений
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught exception', error);
      console.error('❌ Критическая ошибка:', error.message);
      process.exit(1);
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled rejection', { reason, promise });
      console.error('❌ Необработанное отклонение промиса:', reason);
      process.exit(1);
    });

    // Запуск CLI
    await cli.start();

  } catch (error) {
    console.error('❌ Ошибка запуска приложения:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

// Запуск приложения только если файл выполняется напрямую
if (require.main === module) {
  main().catch((error) => {
    console.error('❌ Критическая ошибка:', error);
    process.exit(1);
  });
}

export { main };
