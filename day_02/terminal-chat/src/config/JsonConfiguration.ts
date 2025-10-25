import { JsonConfig } from '../models/ChatResponse';

/**
 * Менеджер конфигурации JSON режима
 */
export class JsonConfiguration {
  private config: JsonConfig;

  constructor() {
    this.config = {
      enabled: false,
      prettyPrint: true,
      includeMetadata: true
    };
  }

  /**
   * Включить JSON режим
   */
  enable(): void {
    this.config.enabled = true;
  }

  /**
   * Отключить JSON режим
   */
  disable(): void {
    this.config.enabled = false;
  }

  /**
   * Проверить, включен ли JSON режим
   */
  isEnabled(): boolean {
    return this.config.enabled;
  }

  /**
   * Получить конфигурацию
   */
  getConfig(): JsonConfig {
    return { ...this.config };
  }

  /**
   * Установить настройки
   */
  setConfig(config: Partial<JsonConfig>): void {
    this.config = { ...this.config, ...config };
  }
}
