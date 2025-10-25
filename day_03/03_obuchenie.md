# Day 03: Обучение - Локальные LLM

## 🎯 Цель обучения

Научиться работать с локальными языковыми моделями, используя Docker, Ollama и WebSocket соединения для создания автономных AI приложений.

## 📚 Основные концепции

### 1. Локальные LLM

**Что это:** Языковые модели, работающие на вашем собственном оборудовании без подключения к интернету.

**Преимущества:**
- Полная приватность данных
- Нет ограничений по API
- Работа в офлайн режиме
- Контроль над производительностью

**Недостатки:**
- Требуют больше ресурсов
- Меньше возможностей по сравнению с облачными
- Необходимость управления моделями

### 2. Docker контейнеризация

**Что это:** Технология для упаковки приложений в легковесные, переносимые контейнеры.

**Зачем для LLM:**
- Изоляция зависимостей
- Легкое развертывание
- Консистентная среда
- Управление ресурсами

**Основные команды:**
```bash
# Сборка образа
docker build -t ollama-app .

# Запуск контейнера
docker run -p 11434:11434 ollama-app

# Просмотр логов
docker logs container_name

# Остановка контейнера
docker stop container_name
```

### 3. Docker Compose

**Что это:** Инструмент для определения и запуска многоконтейнерных приложений.

**Зачем:** Упрощает управление несколькими сервисами и их взаимодействием.

**Структура файла:**
```yaml
version: '3.8'
services:
  service_name:
    image: image_name
    ports:
      - "host_port:container_port"
    environment:
      - KEY=value
    volumes:
      - host_path:container_path
```

## 🌐 WebSocket соединения

### 1. WebSocket vs HTTP

**WebSocket:**
- Двунаправленная связь
- Низкая задержка
- Постоянное соединение
- Подходит для real-time приложений

**HTTP:**
- Однонаправленная связь
- Высокая задержка
- Stateless
- Подходит для REST API

### 2. WebSocket события

```typescript
// События WebSocket
ws.on('open', () => {
  console.log('Соединение установлено');
});

ws.on('message', (data) => {
  console.log('Получено сообщение:', data);
});

ws.on('error', (error) => {
  console.error('Ошибка:', error);
});

ws.on('close', () => {
  console.log('Соединение закрыто');
});
```

### 3. Обработка ошибок

```typescript
class WebSocketManager {
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  private handleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      setTimeout(() => {
        this.connect();
      }, this.reconnectDelay * this.reconnectAttempts);
    }
  }
}
```

## 🐳 Ollama

### 1. Что такое Ollama

**Ollama** - инструмент для запуска больших языковых моделей локально.

**Возможности:**
- Запуск различных моделей
- REST API и WebSocket
- Автоматическое управление памятью
- Поддержка GPU ускорения

### 2. Установка и настройка

```bash
# Установка Ollama
curl -fsSL https://ollama.ai/install.sh | sh

# Запуск сервера
ollama serve

# Скачивание модели
ollama pull qwen:4b

# Запуск модели
ollama run qwen:4b
```

### 3. API интерфейс

**REST API:**
```bash
# Генерация текста
curl http://localhost:11434/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "model": "qwen:4b",
    "prompt": "Привет, как дела?",
    "stream": false
  }'

# Список моделей
curl http://localhost:11434/api/tags

# Скачивание модели
curl http://localhost:11434/api/pull \
  -H "Content-Type: application/json" \
  -d '{"name": "qwen:4b"}'
```

**WebSocket API:**
```typescript
const ws = new WebSocket('ws://localhost:11434');
ws.send(JSON.stringify({
  model: 'qwen:4b',
  prompt: 'Привет, как дела?',
  stream: false
}));
```

## 🔧 Управление моделями

### 1. Типы моделей

**По размеру:**
- **Tiny (1-3B параметров):** Быстрые, но менее точные
- **Small (3-7B параметров):** Баланс скорости и качества
- **Medium (7-13B параметров):** Хорошее качество
- **Large (13B+ параметров):** Высокое качество, медленные

**По назначению:**
- **Chat модели:** Для диалогов
- **Code модели:** Для программирования
- **Instruction модели:** Для выполнения инструкций

### 2. Выбор модели

**Для разработки:**
- Qwen-4B: Быстрая, хорошая для тестов
- Mistral-7B: Балансированная
- CodeLlama-7B: Для программирования

**Для продакшена:**
- Llama2-13B: Хорошее качество
- Mistral-7B-Instruct: Инструкции
- Qwen-14B: Высокое качество

### 3. Управление памятью

```typescript
class ModelManager {
  private loadedModels: Map<string, ModelInfo> = new Map();
  private maxMemoryUsage: number = 8 * 1024 * 1024 * 1024; // 8GB

  async loadModel(modelName: string): Promise<void> {
    const currentUsage = this.getCurrentMemoryUsage();
    const modelSize = await this.getModelSize(modelName);
    
    if (currentUsage + modelSize > this.maxMemoryUsage) {
      await this.unloadLeastUsedModel();
    }
    
    await this.loadModelInternal(modelName);
  }

  private async unloadLeastUsedModel(): Promise<void> {
    const leastUsed = Array.from(this.loadedModels.values())
      .sort((a, b) => a.lastUsed.getTime() - b.lastUsed.getTime())[0];
    
    await this.unloadModel(leastUsed.name);
  }
}
```

## 🏗️ Архитектура приложения

### 1. Слои приложения

```
┌─────────────────┐
│   UI Layer      │ ← Пользовательский интерфейс
├─────────────────┤
│  Service Layer  │ ← Бизнес-логика
├─────────────────┤
│ Provider Layer  │ ← AI провайдеры
├─────────────────┤
│ Transport Layer │ ← HTTP/WebSocket
├─────────────────┤
│  Model Layer    │ ← Локальные модели
└─────────────────┘
```

### 2. Dependency Injection

```typescript
class Container {
  private services: Map<string, any> = new Map();

  register<T>(name: string, factory: () => T): void {
    this.services.set(name, factory);
  }

  get<T>(name: string): T {
    const factory = this.services.get(name);
    if (!factory) {
      throw new Error(`Service ${name} not found`);
    }
    return factory();
  }
}

// Регистрация сервисов
container.register('ollamaClient', () => new OllamaClient());
container.register('modelManager', () => new ModelManager());
```

### 3. Event-driven архитектура

```typescript
class EventEmitter {
  private listeners: Map<string, Function[]> = new Map();

  on(event: string, listener: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(listener);
  }

  emit(event: string, ...args: any[]): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      listeners.forEach(listener => listener(...args));
    }
  }
}

// Использование
eventEmitter.on('modelLoaded', (modelName: string) => {
  console.log(`Model ${modelName} loaded`);
});
```

## 🔄 Обработка ошибок

### 1. Типы ошибок

```typescript
class ModelError extends Error {
  constructor(
    message: string,
    public modelName: string,
    public errorCode: string
  ) {
    super(message);
    this.name = 'ModelError';
  }
}

class ConnectionError extends Error {
  constructor(message: string, public host: string) {
    super(message);
    this.name = 'ConnectionError';
  }
}

class ResourceError extends Error {
  constructor(message: string, public resource: string) {
    super(message);
    this.name = 'ResourceError';
  }
}
```

### 2. Retry логика

```typescript
class RetryManager {
  async executeWithRetry<T>(
    operation: () => Promise<T>,
    maxAttempts: number = 3,
    delay: number = 1000
  ): Promise<T> {
    let lastError: Error;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        
        if (attempt === maxAttempts) {
          throw lastError;
        }
        
        await this.delay(delay * attempt);
      }
    }
    
    throw lastError!;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

### 3. Circuit Breaker

```typescript
class CircuitBreaker {
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  private failureCount = 0;
  private lastFailureTime = 0;
  private readonly failureThreshold = 5;
  private readonly timeout = 60000; // 1 minute

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = 'HALF_OPEN';
      } else {
        throw new Error('Circuit breaker is OPEN');
      }
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess(): void {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }

  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    
    if (this.failureCount >= this.failureThreshold) {
      this.state = 'OPEN';
    }
  }
}
```

## 📊 Мониторинг и логирование

### 1. Структурированное логирование

```typescript
interface LogEntry {
  timestamp: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  context: {
    model?: string;
    provider?: string;
    duration?: number;
    error?: string;
  };
}

class Logger {
  private logLevel: string = process.env.LOG_LEVEL || 'info';
  
  log(level: string, message: string, context: any = {}): void {
    if (this.shouldLog(level)) {
      const entry: LogEntry = {
        timestamp: new Date().toISOString(),
        level: level as any,
        message,
        context
      };
      
      console.log(JSON.stringify(entry));
    }
  }

  private shouldLog(level: string): boolean {
    const levels = ['debug', 'info', 'warn', 'error'];
    return levels.indexOf(level) >= levels.indexOf(this.logLevel);
  }
}
```

### 2. Метрики производительности

```typescript
class PerformanceMonitor {
  private metrics: Map<string, PerformanceMetric> = new Map();

  startTimer(operation: string): string {
    const id = `${operation}_${Date.now()}_${Math.random()}`;
    this.metrics.set(id, {
      operation,
      startTime: Date.now(),
      endTime: null,
      duration: null
    });
    return id;
  }

  endTimer(id: string): number {
    const metric = this.metrics.get(id);
    if (!metric) {
      throw new Error(`Timer ${id} not found`);
    }

    metric.endTime = Date.now();
    metric.duration = metric.endTime - metric.startTime;
    
    return metric.duration;
  }

  getAverageDuration(operation: string): number {
    const operationMetrics = Array.from(this.metrics.values())
      .filter(m => m.operation === operation && m.duration !== null);
    
    if (operationMetrics.length === 0) {
      return 0;
    }

    const totalDuration = operationMetrics.reduce((sum, m) => sum + m.duration!, 0);
    return totalDuration / operationMetrics.length;
  }
}
```

### 3. Health checks

```typescript
class HealthChecker {
  async checkModelHealth(modelName: string): Promise<HealthStatus> {
    try {
      // Проверка доступности модели
      const isAvailable = await this.isModelAvailable(modelName);
      if (!isAvailable) {
        return { status: 'unhealthy', message: 'Model not available' };
      }

      // Проверка производительности
      const startTime = Date.now();
      await this.testModel(modelName);
      const duration = Date.now() - startTime;

      if (duration > 10000) { // 10 seconds
        return { status: 'degraded', message: 'Model response too slow' };
      }

      return { status: 'healthy', message: 'Model is working correctly' };
    } catch (error) {
      return { status: 'unhealthy', message: error.message };
    }
  }

  private async testModel(modelName: string): Promise<void> {
    // Отправка тестового запроса
    const testPrompt = 'Test prompt for health check';
    await this.sendTestRequest(modelName, testPrompt);
  }
}
```

## 🚀 Оптимизация производительности

### 1. Кэширование

```typescript
class ModelCache {
  private cache: Map<string, CachedResponse> = new Map();
  private maxSize: number = 1000;
  private ttl: number = 300000; // 5 minutes

  get(key: string): string | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.ttl) {
      return cached.response;
    }
    
    if (cached) {
      this.cache.delete(key);
    }
    
    return null;
  }

  set(key: string, response: string): void {
    if (this.cache.size >= this.maxSize) {
      this.evictOldest();
    }

    this.cache.set(key, {
      response,
      timestamp: Date.now()
    });
  }

  private evictOldest(): void {
    const oldest = Array.from(this.cache.entries())
      .sort((a, b) => a[1].timestamp - b[1].timestamp)[0];
    
    this.cache.delete(oldest[0]);
  }
}
```

### 2. Batch processing

```typescript
class BatchProcessor {
  private batch: BatchItem[] = [];
  private batchSize: number;
  private batchTimeout: number;
  private timeoutId: NodeJS.Timeout | null = null;

  constructor(batchSize: number = 5, batchTimeout: number = 1000) {
    this.batchSize = batchSize;
    this.batchTimeout = batchTimeout;
  }

  async process(
    message: string,
    processor: (messages: string[]) => Promise<string[]>
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const item: BatchItem = {
        message,
        resolve,
        reject
      };

      this.batch.push(item);

      if (this.batch.length >= this.batchSize) {
        this.processBatch(processor);
      } else {
        this.scheduleBatch(processor);
      }
    });
  }

  private scheduleBatch(processor: (messages: string[]) => Promise<string[]>): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }

    this.timeoutId = setTimeout(() => {
      this.processBatch(processor);
    }, this.batchTimeout);
  }

  private async processBatch(processor: (messages: string[]) => Promise<string[]>): Promise<void> {
    const items = [...this.batch];
    this.batch = [];

    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }

    try {
      const messages = items.map(item => item.message);
      const responses = await processor(messages);

      items.forEach((item, index) => {
        item.resolve(responses[index]);
      });
    } catch (error) {
      items.forEach(item => {
        item.reject(error);
      });
    }
  }
}
```

### 3. Connection pooling

```typescript
class ConnectionPool {
  private connections: Map<string, WebSocket[]> = new Map();
  private maxConnections: number = 5;

  getConnection(provider: string): WebSocket {
    const connections = this.connections.get(provider) || [];
    
    if (connections.length === 0) {
      return this.createConnection(provider);
    }

    return connections.pop()!;
  }

  returnConnection(provider: string, connection: WebSocket): void {
    const connections = this.connections.get(provider) || [];
    
    if (connections.length < this.maxConnections) {
      connections.push(connection);
      this.connections.set(provider, connections);
    } else {
      connection.close();
    }
  }

  private createConnection(provider: string): WebSocket {
    const url = this.getProviderUrl(provider);
    return new WebSocket(url);
  }
}
```

## 🔒 Безопасность

### 1. Изоляция контейнеров

```yaml
# docker-compose.yml
version: '3.8'
services:
  ollama:
    image: ollama/ollama
    security_opt:
      - no-new-privileges:true
    read_only: true
    tmpfs:
      - /tmp
    networks:
      - ollama-network
    cap_drop:
      - ALL
    cap_add:
      - NET_BIND_SERVICE

networks:
  ollama-network:
    driver: bridge
    internal: true
```

### 2. Ограничение ресурсов

```yaml
services:
  ollama:
    image: ollama/ollama
    deploy:
      resources:
        limits:
          memory: 8G
          cpus: '4.0'
        reservations:
          memory: 4G
          cpus: '2.0'
```

### 3. Мониторинг безопасности

```typescript
class SecurityMonitor {
  private suspiciousActivities: Map<string, number> = new Map();
  private maxAttempts = 10;
  private timeWindow = 300000; // 5 minutes

  checkSuspiciousActivity(ip: string): boolean {
    const now = Date.now();
    const activities = this.suspiciousActivities.get(ip) || 0;
    
    if (activities > this.maxAttempts) {
      return true;
    }

    this.suspiciousActivities.set(ip, activities + 1);
    
    // Очистка старых записей
    setTimeout(() => {
      this.suspiciousActivities.delete(ip);
    }, this.timeWindow);

    return false;
  }
}
```

## 🎯 Лучшие практики

### 1. Управление ресурсами
- Мониторьте использование памяти и CPU
- Реализуйте автоматическую выгрузку неиспользуемых моделей
- Используйте connection pooling для WebSocket соединений
- Настройте правильные лимиты ресурсов в Docker

### 2. Обработка ошибок
- Реализуйте retry логику с экспоненциальным backoff
- Используйте circuit breaker для защиты от каскадных сбоев
- Логируйте все ошибки с контекстом
- Предоставляйте fallback на облачные провайдеры

### 3. Производительность
- Кэшируйте ответы моделей
- Используйте batch processing для множественных запросов
- Оптимизируйте размеры моделей
- Мониторьте время ответа и пропускную способность

### 4. Безопасность
- Изолируйте Docker контейнеры
- Используйте read-only файловые системы
- Ограничьте сетевой доступ
- Регулярно обновляйте базовые образы

## 🔄 Следующие шаги

1. **Настройте Docker окружение** с Ollama
2. **Реализуйте WebSocket клиент** для работы с Ollama
3. **Создайте менеджер моделей** для управления локальными LLM
4. **Добавьте мониторинг** и логирование
5. **Реализуйте fallback механизм** на облачные провайдеры
6. **Оптимизируйте производительность** с кэшированием
7. **Настройте безопасность** и изоляцию

Помните: локальные LLM дают вам полный контроль, но требуют больше внимания к управлению ресурсами и производительностью.
