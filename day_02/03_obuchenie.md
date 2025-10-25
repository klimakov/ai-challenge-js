# Day 02: Обучение - Переключение AI провайдеров

## 🎯 Цель обучения

Научиться создавать гибкую архитектуру для работы с различными AI провайдерами, используя паттерн Strategy и современные TypeScript практики.

## 📚 Основные концепции

### 1. Паттерн Strategy

**Что это:** Поведенческий паттерн, который позволяет выбирать алгоритм во время выполнения программы.

**Зачем:** Вместо жестко закодированных алгоритмов, мы можем динамически переключаться между различными реализациями.

**Пример из жизни:** Платежные системы - можно платить картой, PayPal, криптовалютой, но процесс оплаты остается тем же.

### 2. Dependency Injection

**Что это:** Принцип инверсии зависимостей, когда объекты получают свои зависимости извне.

**Зачем:** Делает код более тестируемым, гибким и модульным.

**В нашем случае:** AI провайдеры инжектятся в основной сервис, а не создаются внутри него.

### 3. Factory Pattern

**Что это:** Паттерн создания объектов без указания их конкретных классов.

**Зачем:** Централизованное создание провайдеров на основе конфигурации.

**Пример:** `ProviderFactory.create('perplexity')` создает нужный провайдер.

## 🔧 TypeScript особенности

### 1. Интерфейсы vs Абстрактные классы

**Интерфейсы:**
- Только контракт, без реализации
- Можно наследовать несколько интерфейсов
- Легче тестировать

**Абстрактные классы:**
- Могут содержать реализацию
- Одно наследование
- Подходят для общей логики

### 2. Generic типы

```typescript
interface APIResponse<T> {
  data: T;
  status: number;
  message: string;
}

// Использование
const response: APIResponse<PerplexityResponse> = await api.call();
```

### 3. Union типы

```typescript
type ProviderName = 'perplexity' | 'openai' | 'anthropic';
type APIKey = string | undefined;
```

### 4. Type Guards

```typescript
function isPerplexityProvider(provider: AIProvider): provider is PerplexityProvider {
  return provider.name === 'perplexity';
}
```

## 🌐 HTTP клиенты

### 1. Axios vs Fetch

**Axios:**
- Более богатый API
- Автоматическая сериализация JSON
- Interceptors для запросов/ответов
- Лучшая обработка ошибок

**Fetch:**
- Нативный браузерный API
- Promise-based
- Более низкоуровневый
- Меньше зависимостей

### 2. Interceptors

```typescript
// Request interceptor
axios.interceptors.request.use(
  (config) => {
    config.headers['X-Request-Time'] = Date.now();
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Обработка неавторизованного доступа
    }
    return Promise.reject(error);
  }
);
```

### 3. Timeout и Retry

```typescript
const retryConfig = {
  retries: 3,
  retryDelay: (retryCount: number) => retryCount * 1000,
  retryCondition: (error: any) => {
    return error.code === 'ECONNABORTED' || error.response?.status >= 500;
  }
};
```

## ⚙️ Конфигурация

### 1. Environment Variables

**Лучшие практики:**
- Всегда валидируйте переменные окружения
- Используйте значения по умолчанию
- Документируйте обязательные переменные
- Группируйте связанные переменные

### 2. Configuration Objects

```typescript
interface Config {
  providers: {
    [key: string]: ProviderConfig;
  };
  defaultProvider: string;
  fallbackProvider?: string;
  retry: {
    maxAttempts: number;
    delay: number;
  };
}
```

### 3. Validation

```typescript
import Joi from 'joi';

const configSchema = Joi.object({
  providers: Joi.object().pattern(
    Joi.string(),
    Joi.object({
      apiKey: Joi.string().required(),
      baseUrl: Joi.string().uri().required(),
      timeout: Joi.number().positive().default(30000)
    })
  ).required(),
  defaultProvider: Joi.string().required()
});
```

## 🔄 Error Handling

### 1. Типы ошибок

```typescript
class APIError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public provider: string
  ) {
    super(message);
    this.name = 'APIError';
  }
}

class NetworkError extends Error {
  constructor(message: string, public originalError: Error) {
    super(message);
    this.name = 'NetworkError';
  }
}
```

### 2. Error Boundaries

```typescript
class ProviderErrorBoundary {
  private errorCount: Map<string, number> = new Map();
  private maxErrors = 5;
  
  handleError(providerName: string, error: Error): boolean {
    const count = this.errorCount.get(providerName) || 0;
    this.errorCount.set(providerName, count + 1);
    
    return count < this.maxErrors;
  }
  
  resetErrorCount(providerName: string): void {
    this.errorCount.delete(providerName);
  }
}
```

### 3. Fallback Strategy

```typescript
class FallbackStrategy {
  async execute<T>(
    primary: () => Promise<T>,
    fallback: () => Promise<T>
  ): Promise<T> {
    try {
      return await primary();
    } catch (error) {
      console.warn('Primary operation failed, trying fallback:', error);
      return await fallback();
    }
  }
}
```

## 🧪 Тестирование

### 1. Mocking

```typescript
// Mock провайдера
const mockProvider: jest.Mocked<AIProvider> = {
  name: 'test-provider',
  sendMessage: jest.fn(),
  isAvailable: jest.fn()
};

// Mock HTTP клиента
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;
```

### 2. Test Doubles

```typescript
class TestProvider implements AIProvider {
  name = 'test';
  private responses: string[] = [];
  
  setResponses(responses: string[]): void {
    this.responses = responses;
  }
  
  async sendMessage(message: string): Promise<string> {
    return this.responses.shift() || 'default response';
  }
  
  isAvailable(): boolean {
    return true;
  }
}
```

### 3. Integration Tests

```typescript
describe('Provider Integration', () => {
  test('should switch providers correctly', async () => {
    const manager = new ProviderManager();
    const provider1 = new TestProvider();
    const provider2 = new TestProvider();
    
    manager.registerProvider(provider1);
    manager.registerProvider(provider2);
    
    manager.switchProvider('provider2');
    expect(manager.getCurrentProvider()).toBe(provider2);
  });
});
```

## 📊 Мониторинг и логирование

### 1. Structured Logging

```typescript
interface LogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  metadata: Record<string, any>;
}

class Logger {
  log(level: string, message: string, metadata: Record<string, any> = {}): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: level as any,
      message,
      metadata
    };
    
    console.log(JSON.stringify(entry));
  }
}
```

### 2. Metrics Collection

```typescript
class MetricsCollector {
  private metrics: Map<string, number> = new Map();
  
  increment(key: string, value: number = 1): void {
    const current = this.metrics.get(key) || 0;
    this.metrics.set(key, current + value);
  }
  
  getMetrics(): Record<string, number> {
    return Object.fromEntries(this.metrics);
  }
}
```

### 3. Health Checks

```typescript
class HealthChecker {
  async checkProvider(provider: AIProvider): Promise<boolean> {
    try {
      await provider.sendMessage('health check');
      return true;
    } catch (error) {
      return false;
    }
  }
  
  async checkAllProviders(providers: AIProvider[]): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {};
    
    await Promise.all(
      providers.map(async (provider) => {
        results[provider.name] = await this.checkProvider(provider);
      })
    );
    
    return results;
  }
}
```

## 🔒 Безопасность

### 1. API Key Management

```typescript
class APIKeyManager {
  private keys: Map<string, string> = new Map();
  
  setKey(provider: string, key: string): void {
    if (this.validateKey(provider, key)) {
      this.keys.set(provider, key);
    } else {
      throw new Error(`Invalid API key for ${provider}`);
    }
  }
  
  getKey(provider: string): string | undefined {
    return this.keys.get(provider);
  }
  
  private validateKey(provider: string, key: string): boolean {
    // Валидация ключа в зависимости от провайдера
    return key.length > 10;
  }
}
```

### 2. Rate Limiting

```typescript
class RateLimiter {
  private limits: Map<string, RateLimit> = new Map();
  
  isAllowed(provider: string): boolean {
    const limit = this.limits.get(provider);
    if (!limit) return true;
    
    const now = Date.now();
    const windowStart = now - limit.window;
    
    // Проверка лимитов
    return limit.requests < limit.maxRequests;
  }
}
```

## 🚀 Производительность

### 1. Connection Pooling

```typescript
class ConnectionPool {
  private connections: Map<string, AxiosInstance> = new Map();
  
  getConnection(provider: string): AxiosInstance {
    if (!this.connections.has(provider)) {
      this.connections.set(provider, this.createConnection(provider));
    }
    return this.connections.get(provider)!;
  }
  
  private createConnection(provider: string): AxiosInstance {
    const config = this.getProviderConfig(provider);
    return axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout,
      headers: { 'Authorization': `Bearer ${config.apiKey}` }
    });
  }
}
```

### 2. Caching

```typescript
class ResponseCache {
  private cache: Map<string, CachedResponse> = new Map();
  private ttl: number = 300000; // 5 minutes
  
  get(key: string): string | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.ttl) {
      return cached.response;
    }
    return null;
  }
  
  set(key: string, response: string): void {
    this.cache.set(key, {
      response,
      timestamp: Date.now()
    });
  }
}
```

## 🎯 Лучшие практики

### 1. Код организация

- Разделяйте интерфейсы и реализации
- Используйте dependency injection
- Создавайте фабрики для сложных объектов
- Группируйте связанную функциональность

### 2. Обработка ошибок

- Создавайте специфичные типы ошибок
- Логируйте ошибки с контекстом
- Реализуйте graceful degradation
- Предоставляйте понятные сообщения пользователю

### 3. Тестирование

- Покрывайте тестами все сценарии
- Используйте моки для внешних зависимостей
- Тестируйте как успешные, так и ошибочные случаи
- Автоматизируйте тестирование

### 4. Мониторинг

- Логируйте важные события
- Собирайте метрики производительности
- Мониторьте использование ресурсов
- Настройте алерты для критических ошибок

## 🔄 Следующие шаги

1. **Реализуйте базовую архитектуру** с интерфейсами и базовыми классами
2. **Создайте конкретные провайдеры** для Perplexity и OpenAI
3. **Добавьте конфигурацию** с валидацией
4. **Реализуйте fallback механизм** для надежности
5. **Напишите тесты** для всех компонентов
6. **Добавьте мониторинг** и логирование
7. **Оптимизируйте производительность** с кэшированием и пулингом

Помните: хорошая архитектура - это не только работающий код, но и код, который легко понимать, тестировать и расширять.
