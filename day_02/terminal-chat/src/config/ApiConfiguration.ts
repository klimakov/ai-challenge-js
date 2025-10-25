import { ApiConfig } from '../models/ChatResponse';

/**
 * Менеджер конфигурации API
 */
export class ApiConfiguration {
  private configs: Map<string, ApiConfig> = new Map();

  constructor() {
    this.loadConfigurations();
  }

  /**
   * Загрузить конфигурации API
   */
  private loadConfigurations(): void {
    // Perplexity configuration
    this.configs.set('perplexity', {
      name: 'perplexity',
      apiKey: process.env['PERPLEXITY_API_KEY'] || '',
      baseUrl: 'https://api.perplexity.ai',
      model: 'sonar-pro',
      timeout: 30000,
      enabled: !!process.env['PERPLEXITY_API_KEY']
    });

    // ChadGPT configuration (симуляция)
    this.configs.set('chadgpt', {
      name: 'chadgpt',
      apiKey: process.env['CHADGPT_API_KEY'] || 'mock-key',
      baseUrl: 'https://api.chadgpt.ai',
      model: 'gpt-4',
      timeout: 30000,
      enabled: !!process.env['CHADGPT_API_KEY'] || true // Для демонстрации всегда включен
    });
  }

  /**
   * Получить конфигурацию API по имени
   */
  getConfig(name: string): ApiConfig | null {
    return this.configs.get(name) || null;
  }

  /**
   * Получить все включенные конфигурации
   */
  getEnabledConfigs(): ApiConfig[] {
    return Array.from(this.configs.values())
      .filter(config => config.enabled);
  }

  /**
   * Проверить доступность API
   */
  isApiAvailable(name: string): boolean {
    const config = this.getConfig(name);
    return config ? config.enabled : false;
  }
}
