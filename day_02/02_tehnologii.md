# Технологии для Day 2: Переключение AI провайдеров

## 🔄 Паттерн Strategy

### Концепция:
Strategy - поведенческий паттерн, который определяет семейство алгоритмов, инкапсулирует каждый из них и делает их взаимозаменяемыми.

### Реализация в TypeScript:
```typescript
// Базовый интерфейс
interface AIProvider {
  name: string;
  sendMessage(message: string): Promise<string>;
  isAvailable(): boolean;
}

// Конкретные реализации
class PerplexityProvider implements AIProvider {
  name = 'perplexity';
  
  async sendMessage(message: string): Promise<string> {
    // Реализация Perplexity API
  }
  
  isAvailable(): boolean {
    return !!process.env.PERPLEXITY_API_KEY;
  }
}

class OpenAIProvider implements AIProvider {
  name = 'openai';
  
  async sendMessage(message: string): Promise<string> {
    // Реализация OpenAI API
  }
  
  isAvailable(): boolean {
    return !!process.env.OPENAI_API_KEY;
  }
}
```

## 🏗️ Provider Manager

### Управление провайдерами:
```typescript
class ProviderManager {
  private providers: Map<string, AIProvider> = new Map();
  private currentProvider: string = 'perplexity';
  
  registerProvider(provider: AIProvider): void {
    this.providers.set(provider.name, provider);
  }
  
  switchProvider(name: string): boolean {
    if (this.providers.has(name)) {
      this.currentProvider = name;
      return true;
    }
    return false;
  }
  
  getCurrentProvider(): AIProvider {
    return this.providers.get(this.currentProvider)!;
  }
  
  getAvailableProviders(): string[] {
    return Array.from(this.providers.values())
      .filter(p => p.isAvailable())
      .map(p => p.name);
  }
}
```

## 🌐 HTTP клиенты

### Axios конфигурация:
```typescript
// Базовый HTTP клиент
abstract class BaseHTTPClient {
  protected axios: AxiosInstance;
  
  constructor(baseURL: string, apiKey: string) {
    this.axios = axios.create({
      baseURL,
      timeout: 30000,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });
  }
  
  protected async makeRequest<T>(config: AxiosRequestConfig): Promise<T> {
    try {
      const response = await this.axios.request<T>(config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }
  
  protected abstract handleError(error: any): Error;
}
```

### Perplexity клиент:
```typescript
class PerplexityClient extends BaseHTTPClient {
  constructor(apiKey: string) {
    super('https://api.perplexity.ai', apiKey);
  }
  
  async sendMessage(message: string): Promise<string> {
    const response = await this.makeRequest<PerplexityResponse>({
      method: 'POST',
      url: '/chat/completions',
      data: {
        model: 'sonar-pro',
        messages: [
          { role: 'system', content: 'Ты император Палпатин...' },
          { role: 'user', content: message }
        ],
        max_tokens: 150,
        temperature: 0.7
      }
    });
    
    return response.choices[0].message.content;
  }
  
  protected handleError(error: any): Error {
    if (axios.isAxiosError(error)) {
      return new Error(`Perplexity API Error: ${error.response?.data?.error || error.message}`);
    }
    return new Error('Unknown Perplexity error');
  }
}
```

### OpenAI клиент:
```typescript
class OpenAIClient extends BaseHTTPClient {
  constructor(apiKey: string) {
    super('https://api.openai.com/v1', apiKey);
  }
  
  async sendMessage(message: string): Promise<string> {
    const response = await this.makeRequest<OpenAIResponse>({
      method: 'POST',
      url: '/chat/completions',
      data: {
        model: 'gpt-4',
        messages: [
          { role: 'system', content: 'Ты император Палпатин...' },
          { role: 'user', content: message }
        ],
        max_tokens: 150,
        temperature: 0.7
      }
    });
    
    return response.choices[0].message.content;
  }
  
  protected handleError(error: any): Error {
    if (axios.isAxiosError(error)) {
      return new Error(`OpenAI API Error: ${error.response?.data?.error?.message || error.message}`);
    }
    return new Error('Unknown OpenAI error');
  }
}
```

## ⚙️ Конфигурация

### Типизированная конфигурация:
```typescript
interface ProviderConfig {
  name: string;
  apiKey: string;
  model: string;
  baseUrl: string;
  timeout: number;
  enabled: boolean;
}

interface AppConfig {
  providers: ProviderConfig[];
  defaultProvider: string;
  fallbackProvider?: string;
}

class ConfigManager {
  private config: AppConfig;
  
  constructor() {
    this.config = this.loadConfig();
  }
  
  private loadConfig(): AppConfig {
    return {
      providers: [
        {
          name: 'perplexity',
          apiKey: process.env.PERPLEXITY_API_KEY || '',
          model: process.env.PERPLEXITY_MODEL || 'sonar-pro',
          baseUrl: process.env.PERPLEXITY_BASE_URL || 'https://api.perplexity.ai',
          timeout: parseInt(process.env.PERPLEXITY_TIMEOUT || '30000'),
          enabled: !!process.env.PERPLEXITY_API_KEY
        },
        {
          name: 'openai',
          apiKey: process.env.OPENAI_API_KEY || '',
          model: process.env.OPENAI_MODEL || 'gpt-4',
          baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
          timeout: parseInt(process.env.OPENAI_TIMEOUT || '30000'),
          enabled: !!process.env.OPENAI_API_KEY
        }
      ],
      defaultProvider: process.env.DEFAULT_PROVIDER || 'perplexity',
      fallbackProvider: process.env.FALLBACK_PROVIDER
    };
  }
  
  getProviderConfig(name: string): ProviderConfig | undefined {
    return this.config.providers.find(p => p.name === name);
  }
  
  getEnabledProviders(): ProviderConfig[] {
    return this.config.providers.filter(p => p.enabled);
  }
}
```

## 🔄 Fallback механизм

### Автоматическое переключение:
```typescript
class FallbackManager {
  private providerManager: ProviderManager;
  private config: AppConfig;
  private retryCount: Map<string, number> = new Map();
  
  constructor(providerManager: ProviderManager, config: AppConfig) {
    this.providerManager = providerManager;
    this.config = config;
  }
  
  async sendMessageWithFallback(message: string): Promise<string> {
    const currentProvider = this.providerManager.getCurrentProvider();
    
    try {
      return await currentProvider.sendMessage(message);
    } catch (error) {
      console.warn(`Provider ${currentProvider.name} failed:`, error.message);
      
      // Попробовать fallback провайдера
      if (this.config.fallbackProvider) {
        const fallbackProvider = this.providerManager.getProvider(this.config.fallbackProvider);
        if (fallbackProvider) {
          try {
            return await fallbackProvider.sendMessage(message);
          } catch (fallbackError) {
            console.error('Fallback provider also failed:', fallbackError.message);
          }
        }
      }
      
      // Попробовать любой доступный провайдер
      const availableProviders = this.providerManager.getAvailableProviders();
      for (const providerName of availableProviders) {
        if (providerName !== currentProvider.name) {
          try {
            const provider = this.providerManager.getProvider(providerName);
            if (provider) {
              return await provider.sendMessage(message);
            }
          } catch (providerError) {
            console.warn(`Provider ${providerName} also failed:`, providerError.message);
          }
        }
      }
      
      throw new Error('All providers are unavailable');
    }
  }
}
```

## 🧪 Тестирование

### Unit тесты:
```typescript
describe('ProviderManager', () => {
  let providerManager: ProviderManager;
  let mockPerplexityProvider: jest.Mocked<AIProvider>;
  let mockOpenAIProvider: jest.Mocked<AIProvider>;
  
  beforeEach(() => {
    providerManager = new ProviderManager();
    
    mockPerplexityProvider = {
      name: 'perplexity',
      sendMessage: jest.fn(),
      isAvailable: jest.fn().mockReturnValue(true)
    };
    
    mockOpenAIProvider = {
      name: 'openai',
      sendMessage: jest.fn(),
      isAvailable: jest.fn().mockReturnValue(true)
    };
    
    providerManager.registerProvider(mockPerplexityProvider);
    providerManager.registerProvider(mockOpenAIProvider);
  });
  
  test('should switch provider successfully', () => {
    const result = providerManager.switchProvider('openai');
    expect(result).toBe(true);
    expect(providerManager.getCurrentProvider()).toBe(mockOpenAIProvider);
  });
  
  test('should return false for non-existent provider', () => {
    const result = providerManager.switchProvider('non-existent');
    expect(result).toBe(false);
  });
  
  test('should return available providers only', () => {
    mockPerplexityProvider.isAvailable.mockReturnValue(false);
    
    const availableProviders = providerManager.getAvailableProviders();
    expect(availableProviders).toEqual(['openai']);
  });
});
```

### Интеграционные тесты:
```typescript
describe('Provider Integration', () => {
  test('should handle provider switching', async () => {
    const providerManager = new ProviderManager();
    const perplexityProvider = new PerplexityProvider('test-key');
    const openAIProvider = new OpenAIProvider('test-key');
    
    providerManager.registerProvider(perplexityProvider);
    providerManager.registerProvider(openAIProvider);
    
    // Переключиться на OpenAI
    providerManager.switchProvider('openai');
    const currentProvider = providerManager.getCurrentProvider();
    expect(currentProvider.name).toBe('openai');
  });
});
```

## 📊 Мониторинг

### Метрики провайдеров:
```typescript
class ProviderMetrics {
  private metrics: Map<string, ProviderMetric> = new Map();
  
  recordRequest(providerName: string, success: boolean, duration: number): void {
    const metric = this.metrics.get(providerName) || {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
      lastRequestTime: null
    };
    
    metric.totalRequests++;
    if (success) {
      metric.successfulRequests++;
    } else {
      metric.failedRequests++;
    }
    
    metric.averageResponseTime = 
      (metric.averageResponseTime * (metric.totalRequests - 1) + duration) / metric.totalRequests;
    
    metric.lastRequestTime = new Date();
    this.metrics.set(providerName, metric);
  }
  
  getMetrics(providerName: string): ProviderMetric | undefined {
    return this.metrics.get(providerName);
  }
  
  getAllMetrics(): Map<string, ProviderMetric> {
    return new Map(this.metrics);
  }
}
```

### Логирование:
```typescript
class ProviderLogger {
  private logger: Logger;
  
  constructor() {
    this.logger = new Logger('ProviderLogger');
  }
  
  logProviderSwitch(from: string, to: string): void {
    this.logger.info(`Provider switched from ${from} to ${to}`);
  }
  
  logProviderError(providerName: string, error: Error): void {
    this.logger.error(`Provider ${providerName} error:`, error);
  }
  
  logProviderRequest(providerName: string, message: string, duration: number): void {
    this.logger.debug(`Provider ${providerName} request completed in ${duration}ms`);
  }
}
```

## 🔒 Безопасность

### Валидация API ключей:
```typescript
class APIKeyValidator {
  validateAPIKey(providerName: string, apiKey: string): boolean {
    switch (providerName) {
      case 'perplexity':
        return this.validatePerplexityKey(apiKey);
      case 'openai':
        return this.validateOpenAIKey(apiKey);
      default:
        return false;
    }
  }
  
  private validatePerplexityKey(apiKey: string): boolean {
    return apiKey.startsWith('pplx-') && apiKey.length === 32;
  }
  
  private validateOpenAIKey(apiKey: string): boolean {
    return apiKey.startsWith('sk-') && apiKey.length > 20;
  }
}
```

### Rate limiting:
```typescript
class RateLimiter {
  private limits: Map<string, RateLimit> = new Map();
  
  constructor() {
    // Настройка лимитов для каждого провайдера
    this.limits.set('perplexity', { requests: 100, window: 60000 }); // 100 req/min
    this.limits.set('openai', { requests: 60, window: 60000 }); // 60 req/min
  }
  
  isAllowed(providerName: string): boolean {
    const limit = this.limits.get(providerName);
    if (!limit) return true;
    
    const now = Date.now();
    const windowStart = now - limit.window;
    
    // Проверка лимитов (упрощенная реализация)
    return true; // Реальная реализация с Redis или in-memory store
  }
}
```

## 🎯 Лучшие практики

### Обработка ошибок:
- Всегда обрабатывайте ошибки API
- Реализуйте retry логику с экспоненциальным backoff
- Логируйте ошибки для мониторинга
- Предоставляйте понятные сообщения пользователю

### Производительность:
- Кэшируйте ответы провайдеров
- Используйте connection pooling
- Мониторьте время ответа
- Реализуйте circuit breaker

### Масштабируемость:
- Используйте dependency injection
- Реализуйте lazy loading провайдеров
- Поддерживайте hot reload конфигурации
- Мониторьте использование ресурсов
