import { AIProvider } from '../types';
import { Logger } from '../utils/logger';
import { ApiConfiguration } from '../config/ApiConfiguration';
import { PerplexityProvider } from './PerplexityProvider';
import { ChadGPTProvider } from './ChadGPTProvider';

/**
 * Фабрика для создания провайдеров API
 */
export class ApiProviderFactory {
  private providers: Map<string, AIProvider> = new Map();
  private apiConfig: ApiConfiguration;
  private logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
    this.apiConfig = new ApiConfiguration();
    this.initializeProviders();
  }

  /**
   * Инициализировать провайдеры
   */
  private initializeProviders(): void {
    const perplexityConfig = this.apiConfig.getConfig('perplexity');
    const chadgptConfig = this.apiConfig.getConfig('chadgpt');

    if (perplexityConfig) {
      this.providers.set('perplexity', new PerplexityProvider(perplexityConfig, this.logger));
    }

    if (chadgptConfig) {
      this.providers.set('chadgpt', new ChadGPTProvider(chadgptConfig, this.logger));
    }

    this.logger.info('ApiProviderFactory initialized', {
      availableProviders: Array.from(this.providers.keys())
    });
  }

  /**
   * Получить провайдера по имени
   */
  getProvider(name: string): AIProvider | null {
    return this.providers.get(name) || null;
  }

  /**
   * Получить все доступные провайдеры
   */
  getAvailableProviders(): AIProvider[] {
    return Array.from(this.providers.values())
      .filter(provider => provider.isAvailable());
  }

  /**
   * Получить список имен доступных провайдеров
   */
  getAvailableProviderNames(): string[] {
    return this.getAvailableProviders().map(provider => provider.name);
  }

  /**
   * Проверить, доступен ли провайдер
   */
  isProviderAvailable(name: string): boolean {
    const provider = this.getProvider(name);
    return provider ? provider.isAvailable() : false;
  }
}
