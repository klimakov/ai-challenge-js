import { AIProvider } from '../types';
import { Logger } from '../utils/logger';
import { ApiProviderFactory } from './ApiProviderFactory';
import { ApiStats } from '../models/ChatResponse';

/**
 * Менеджер провайдеров API
 */
export class ProviderManager {
  private currentProvider: AIProvider | null = null;
  private factory: ApiProviderFactory;
  private logger: Logger;
  private stats: ApiStats = {};

  constructor(logger: Logger) {
    this.logger = logger;
    this.factory = new ApiProviderFactory(logger);
    this.initializeStats();
  }

  /**
   * Инициализировать статистику
   */
  private initializeStats(): void {
    const availableProviders = this.factory.getAvailableProviderNames();
    availableProviders.forEach(name => {
      this.stats[name] = {
        requests: 0,
        errors: 0,
        lastUsed: null
      };
    });
  }

  /**
   * Переключиться на провайдера
   */
  async switchProvider(name: string): Promise<boolean> {
    const provider = this.factory.getProvider(name);
    if (!provider) {
      this.logger.warn('Provider not found', { providerName: name });
      return false;
    }

    if (!provider.isAvailable()) {
      this.logger.warn('Provider not available', { providerName: name });
      return false;
    }

    this.currentProvider = provider;
    this.logger.info('Switched to provider', { providerName: name });
    return true;
  }

  /**
   * Получить текущего провайдера
   */
  getCurrentProvider(): AIProvider | null {
    return this.currentProvider;
  }

  /**
   * Отправить сообщение через текущего провайдера
   */
  async sendMessage(message: string): Promise<string> {
    if (!this.currentProvider) {
      throw new Error('No provider selected');
    }

    const providerName = this.currentProvider.name;
    
    try {
      if (this.stats[providerName]) {
        this.stats[providerName].requests++;
        this.stats[providerName].lastUsed = new Date();
      }

      const response = await this.currentProvider.sendMessage(message);
      
      this.logger.info('Message sent successfully', { 
        provider: providerName,
        messageLength: message.length 
      });

      return response;

    } catch (error) {
      if (this.stats[providerName]) {
        this.stats[providerName].errors++;
      }
      this.logger.error('Failed to send message', { 
        provider: providerName, 
        error: error instanceof Error ? error.message : error 
      });
      throw error;
    }
  }

  /**
   * Получить статистику использования API
   */
  getStats(): ApiStats {
    return { ...this.stats };
  }

  /**
   * Получить доступных провайдеров
   */
  getAvailableProviders(): AIProvider[] {
    return this.factory.getAvailableProviders();
  }

  /**
   * Получить имена доступных провайдеров
   */
  getAvailableProviderNames(): string[] {
    return this.factory.getAvailableProviderNames();
  }

  /**
   * Проверить, доступен ли провайдер
   */
  isProviderAvailable(name: string): boolean {
    return this.factory.isProviderAvailable(name);
  }

  /**
   * Получить информацию о текущем провайдере
   */
  getCurrentProviderInfo(): { name: string; model: string; available: boolean } | null {
    if (!this.currentProvider) {
      return null;
    }

    return {
      name: this.currentProvider.name,
      model: this.currentProvider.getModel(),
      available: this.currentProvider.isAvailable()
    };
  }
}
