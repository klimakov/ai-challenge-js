#!/usr/bin/env node

import { ConfigManager } from './config/config';
import { Logger } from './utils/logger';
import { ProviderManager } from './providers/ProviderManager';
import { JsonConfiguration } from './config/JsonConfiguration';
import { TerminalUI } from './ui/TerminalUI';

/**
 * Главная функция приложения
 */
async function main(): Promise<void> {
  try {
    // Инициализация конфигурации
    const configManager = ConfigManager.getInstance();
    const config = configManager.getConfig();

    // Инициализация логгера
    const logger = new Logger(
      config.logging.file,
      config.logging.level,
      config.logging.format
    );

    logger.info('Starting Palpatin Chat application v2.0');

    // Инициализация менеджера провайдеров
    const providerManager = new ProviderManager(logger);

    // Проверка доступности провайдеров
    const availableProviders = providerManager.getAvailableProviders();
    if (availableProviders.length === 0) {
      logger.error('No AI providers available');
      console.error('❌ Нет доступных AI провайдеров');
      console.error('   Проверьте настройки API ключей в .env файле');
      process.exit(1);
    }

    // Инициализация конфигурации JSON
    const jsonConfig = new JsonConfiguration();

    // Инициализация CLI
    const cli = new TerminalUI(providerManager, jsonConfig, logger);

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
