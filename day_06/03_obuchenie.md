# Обучение: Микросервисы

## 🎯 Цель обучения

Научиться создавать масштабируемые микросервисные архитектуры для AI приложений, используя Docker, service discovery, API Gateway и современные паттерны распределенных систем.

## 📚 Основные концепции

### 1. Микросервисы

**Что это:** Архитектурный подход к разработке приложений как набора небольших, независимых сервисов.

**Принципы:**
- **Single Responsibility:** Каждый сервис отвечает за одну бизнес-функцию
- **Decentralized:** Нет централизованного управления
- **Fault Tolerance:** Отказ одного сервиса не влияет на другие
- **Scalability:** Каждый сервис масштабируется независимо

**Преимущества:**
- Независимая разработка и развертывание
- Технологическое разнообразие
- Лучшая отказоустойчивость
- Легкое масштабирование

**Недостатки:**
- Сложность управления
- Сетевые задержки
- Сложность тестирования
- Управление данными

### 2. Service Discovery

**Что это:** Механизм автоматического обнаружения сервисов в распределенной системе.

**Паттерны:**
- **Client-side discovery:** Клиент сам находит сервисы
- **Server-side discovery:** Посредник (load balancer) находит сервисы
- **Service registry:** Централизованный реестр сервисов

**Примеры:**
- Consul
- Eureka
- etcd
- ZooKeeper

### 3. API Gateway

**Что это:** Единая точка входа для всех клиентских запросов к микросервисам.

**Функции:**
- Маршрутизация запросов
- Аутентификация и авторизация
- Rate limiting
- Логирование и мониторинг
- Преобразование протоколов

## 🐳 Docker и контейнеризация

### 1. Основы Docker

**Что это:** Платформа для контейнеризации приложений.

**Основные концепции:**
- **Image:** Шаблон для создания контейнеров
- **Container:** Запущенный экземпляр образа
- **Dockerfile:** Инструкции для создания образа
- **Docker Compose:** Инструмент для управления многоконтейнерными приложениями

**Dockerfile пример:**
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

### 2. Docker Compose

**Что это:** Инструмент для определения и запуска многоконтейнерных приложений.

**Структура файла:**
```yaml
version: '3.8'
services:
  service-name:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    depends_on:
      - database
    networks:
      - app-network

networks:
  app-network:
    driver: bridge
```

### 3. Best Practices

**Безопасность:**
- Используйте non-root пользователей
- Минимизируйте количество слоев
- Используйте .dockerignore
- Регулярно обновляйте базовые образы

**Производительность:**
- Используйте multi-stage builds
- Кэшируйте зависимости
- Оптимизируйте размер образа
- Используйте health checks

## 🔄 Service Discovery

### 1. Паттерны Discovery

**Client-side Discovery:**
```typescript
class ClientSideDiscovery {
  private serviceRegistry: ServiceRegistry;
  
  async getServiceInstance(serviceName: string): Promise<ServiceInstance> {
    const instances = await this.serviceRegistry.getInstances(serviceName);
    return this.loadBalancer.select(instances);
  }
}
```

**Server-side Discovery:**
```typescript
class ServerSideDiscovery {
  private loadBalancer: LoadBalancer;
  
  async routeRequest(serviceName: string, request: Request): Promise<Response> {
    const instance = await this.loadBalancer.getInstance(serviceName);
    return this.proxy.request(instance, request);
  }
}
```

### 2. Service Registry

**Регистрация сервиса:**
```typescript
class ServiceRegistry {
  async register(service: ServiceConfig): Promise<void> {
    const serviceInfo = {
      id: service.id,
      name: service.name,
      address: service.address,
      port: service.port,
      healthCheck: service.healthCheck,
      tags: service.tags
    };
    
    await this.consul.agent.service.register(serviceInfo);
  }
  
  async deregister(serviceId: string): Promise<void> {
    await this.consul.agent.service.deregister(serviceId);
  }
}
```

### 3. Health Checks

**Проверка здоровья:**
```typescript
class HealthChecker {
  async checkService(service: ServiceInstance): Promise<boolean> {
    try {
      const response = await fetch(`http://${service.address}:${service.port}/health`);
      return response.ok;
    } catch (error) {
      return false;
    }
  }
  
  async checkAllServices(): Promise<Map<string, boolean>> {
    const results = new Map();
    const services = await this.serviceRegistry.getAllServices();
    
    for (const service of services) {
      const isHealthy = await this.checkService(service);
      results.set(service.id, isHealthy);
    }
    
    return results;
  }
}
```

## 🔗 API Gateway

### 1. Основные функции

**Маршрутизация:**
```typescript
class APIGateway {
  private routes: Map<string, Route> = new Map();
  
  addRoute(path: string, service: string, method: string = 'GET'): void {
    this.routes.set(`${method}:${path}`, {
      service,
      path,
      method
    });
  }
  
  async routeRequest(req: Request): Promise<Response> {
    const key = `${req.method}:${req.path}`;
    const route = this.routes.get(key);
    
    if (!route) {
      return new Response('Not Found', { status: 404 });
    }
    
    return await this.forwardRequest(route, req);
  }
}
```

**Аутентификация:**
```typescript
class AuthMiddleware {
  async authenticate(req: Request): Promise<boolean> {
    const token = req.headers.get('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return false;
    }
    
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      req.user = payload;
      return true;
    } catch (error) {
      return false;
    }
  }
}
```

### 2. Load Balancing

**Алгоритмы балансировки:**
```typescript
class LoadBalancer {
  // Round Robin
  roundRobin(instances: ServiceInstance[]): ServiceInstance {
    const index = this.currentIndex % instances.length;
    this.currentIndex++;
    return instances[index];
  }
  
  // Weighted Round Robin
  weightedRoundRobin(instances: ServiceInstance[]): ServiceInstance {
    const totalWeight = instances.reduce((sum, instance) => sum + instance.weight, 0);
    let random = Math.random() * totalWeight;
    
    for (const instance of instances) {
      random -= instance.weight;
      if (random <= 0) {
        return instance;
      }
    }
    
    return instances[0];
  }
  
  // Least Connections
  leastConnections(instances: ServiceInstance[]): ServiceInstance {
    return instances.reduce((min, instance) => 
      instance.connections < min.connections ? instance : min
    );
  }
}
```

### 3. Circuit Breaker

**Защита от каскадных сбоев:**
```typescript
class CircuitBreaker {
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  private failureCount = 0;
  private lastFailureTime = 0;
  private readonly threshold = 5;
  private readonly timeout = 60000;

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
    
    if (this.failureCount >= this.threshold) {
      this.state = 'OPEN';
    }
  }
}
```

## 📊 Мониторинг и логирование

### 1. Centralized Logging

**Структурированное логирование:**
```typescript
interface LogEntry {
  timestamp: string;
  level: string;
  message: string;
  service: string;
  traceId: string;
  spanId: string;
  metadata: Record<string, any>;
}

class Logger {
  private serviceName: string;
  private traceId: string;
  
  constructor(serviceName: string) {
    this.serviceName = serviceName;
    this.traceId = this.generateTraceId();
  }
  
  log(level: string, message: string, metadata: Record<string, any> = {}): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      service: this.serviceName,
      traceId: this.traceId,
      spanId: this.generateSpanId(),
      metadata
    };
    
    // Отправка в централизованную систему логирования
    this.sendToLogAggregator(entry);
  }
  
  private sendToLogAggregator(entry: LogEntry): void {
    // Отправка в Elasticsearch, Fluentd, или другую систему
    console.log(JSON.stringify(entry));
  }
}
```

### 2. Distributed Tracing

**Трассировка запросов:**
```typescript
class Tracer {
  private traceId: string;
  private spans: Map<string, Span> = new Map();
  
  startSpan(name: string, parentSpanId?: string): Span {
    const span: Span = {
      id: this.generateSpanId(),
      traceId: this.traceId,
      parentId: parentSpanId,
      name,
      startTime: Date.now(),
      tags: {},
      logs: []
    };
    
    this.spans.set(span.id, span);
    return span;
  }
  
  finishSpan(spanId: string): void {
    const span = this.spans.get(spanId);
    if (span) {
      span.endTime = Date.now();
      span.duration = span.endTime - span.startTime;
      this.sendSpan(span);
    }
  }
  
  addTag(spanId: string, key: string, value: any): void {
    const span = this.spans.get(spanId);
    if (span) {
      span.tags[key] = value;
    }
  }
}
```

### 3. Metrics Collection

**Сбор метрик:**
```typescript
class MetricsCollector {
  private metrics: Map<string, Metric> = new Map();
  
  recordCounter(name: string, value: number = 1, tags: Record<string, string> = {}): void {
    const key = this.getMetricKey(name, tags);
    const metric = this.metrics.get(key) || { name, type: 'counter', value: 0, tags };
    metric.value += value;
    this.metrics.set(key, metric);
  }
  
  recordHistogram(name: string, value: number, tags: Record<string, string> = {}): void {
    const key = this.getMetricKey(name, tags);
    const metric = this.metrics.get(key) || { 
      name, 
      type: 'histogram', 
      values: [], 
      tags 
    };
    metric.values.push(value);
    this.metrics.set(key, metric);
  }
  
  recordGauge(name: string, value: number, tags: Record<string, string> = {}): void {
    const key = this.getMetricKey(name, tags);
    const metric = this.metrics.get(key) || { name, type: 'gauge', value, tags };
    metric.value = value;
    this.metrics.set(key, metric);
  }
}
```

## 🔄 Message Queue

### 1. Event-driven Architecture

**Публикация событий:**
```typescript
class EventPublisher {
  private messageQueue: MessageQueue;
  
  async publishEvent(event: Event): Promise<void> {
    const message = {
      id: this.generateId(),
      type: event.type,
      data: event.data,
      timestamp: new Date(),
      version: event.version
    };
    
    await this.messageQueue.publish(event.type, message);
  }
  
  async publishDomainEvent(aggregateId: string, event: DomainEvent): Promise<void> {
    const eventMessage = {
      aggregateId,
      eventType: event.constructor.name,
      eventData: event,
      timestamp: new Date()
    };
    
    await this.messageQueue.publish(`domain.${event.constructor.name}`, eventMessage);
  }
}
```

**Подписка на события:**
```typescript
class EventSubscriber {
  private messageQueue: MessageQueue;
  private handlers: Map<string, EventHandler[]> = new Map();
  
  subscribe(eventType: string, handler: EventHandler): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    this.handlers.get(eventType)!.push(handler);
  }
  
  async handleMessage(eventType: string, message: any): Promise<void> {
    const handlers = this.handlers.get(eventType) || [];
    
    for (const handler of handlers) {
      try {
        await handler(message);
      } catch (error) {
        console.error(`Error handling event ${eventType}:`, error);
      }
    }
  }
}
```

### 2. Event Sourcing

**Хранение событий:**
```typescript
class EventStore {
  private eventRepository: EventRepository;
  
  async appendEvents(streamId: string, events: Event[]): Promise<void> {
    const expectedVersion = await this.getStreamVersion(streamId);
    
    for (const event of events) {
      event.version = expectedVersion + 1;
      await this.eventRepository.save(streamId, event);
      expectedVersion++;
    }
  }
  
  async getEvents(streamId: string, fromVersion: number = 0): Promise<Event[]> {
    return await this.eventRepository.getEvents(streamId, fromVersion);
  }
  
  async getStreamVersion(streamId: string): Promise<number> {
    const events = await this.eventRepository.getEvents(streamId);
    return events.length > 0 ? events[events.length - 1].version : 0;
  }
}
```

### 3. CQRS (Command Query Responsibility Segregation)

**Разделение команд и запросов:**
```typescript
// Command side
class CommandHandler {
  async handle(command: Command): Promise<void> {
    const aggregate = await this.repository.getById(command.aggregateId);
    aggregate.executeCommand(command);
    await this.repository.save(aggregate);
  }
}

// Query side
class QueryHandler {
  async handle(query: Query): Promise<any> {
    return await this.readModel.get(query.criteria);
  }
}

// Event handler for read model updates
class ReadModelEventHandler {
  async handle(event: Event): Promise<void> {
    switch (event.type) {
      case 'UserCreated':
        await this.readModel.createUser(event.data);
        break;
      case 'UserUpdated':
        await this.readModel.updateUser(event.data);
        break;
    }
  }
}
```

## 🔒 Безопасность

### 1. Authentication & Authorization

**JWT токены:**
```typescript
class AuthService {
  generateToken(payload: any): string {
    return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });
  }
  
  verifyToken(token: string): any {
    return jwt.verify(token, process.env.JWT_SECRET);
  }
  
  refreshToken(token: string): string {
    const payload = this.verifyToken(token);
    return this.generateToken({ userId: payload.userId });
  }
}
```

**RBAC (Role-Based Access Control):**
```typescript
class AuthorizationService {
  async checkPermission(userId: string, resource: string, action: string): Promise<boolean> {
    const user = await this.userRepository.getById(userId);
    const role = await this.roleRepository.getById(user.roleId);
    
    return role.permissions.some(permission => 
      permission.resource === resource && permission.actions.includes(action)
    );
  }
}
```

### 2. Network Security

**TLS/SSL:**
```typescript
const httpsOptions = {
  key: fs.readFileSync('private-key.pem'),
  cert: fs.readFileSync('certificate.pem'),
  ca: fs.readFileSync('ca.pem')
};

const server = https.createServer(httpsOptions, app);
```

**Firewall rules:**
```yaml
# docker-compose.yml
services:
  api-gateway:
    ports:
      - "443:443"
    networks:
      - external
      - internal

  internal-service:
    networks:
      - internal  # Только внутренняя сеть
```

### 3. Data Encryption

**Шифрование данных:**
```typescript
class EncryptionService {
  private algorithm = 'aes-256-gcm';
  private key: Buffer;
  
  constructor() {
    this.key = crypto.scryptSync(process.env.ENCRYPTION_KEY, 'salt', 32);
  }
  
  encrypt(text: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipher(this.algorithm, this.key);
    cipher.setAAD(Buffer.from('additional data'));
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
  }
  
  decrypt(encryptedText: string): string {
    const [ivHex, authTagHex, encrypted] = encryptedText.split(':');
    
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    
    const decipher = crypto.createDecipher(this.algorithm, this.key);
    decipher.setAAD(Buffer.from('additional data'));
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}
```

## 🧪 Тестирование

### 1. Unit Testing

**Тестирование сервисов:**
```typescript
describe('ChatService', () => {
  let chatService: ChatService;
  let mockProvider: jest.Mocked<AIProvider>;
  
  beforeEach(() => {
    mockProvider = {
      sendMessage: jest.fn(),
      isAvailable: jest.fn().mockReturnValue(true)
    };
    
    chatService = new ChatService(mockProvider);
  });
  
  test('should send message successfully', async () => {
    mockProvider.sendMessage.mockResolvedValue('Test response');
    
    const result = await chatService.sendMessage('Hello');
    
    expect(result).toBe('Test response');
    expect(mockProvider.sendMessage).toHaveBeenCalledWith('Hello');
  });
});
```

### 2. Integration Testing

**Тестирование взаимодействия сервисов:**
```typescript
describe('Service Integration', () => {
  let apiGateway: APIGateway;
  let chatService: ChatService;
  
  beforeEach(async () => {
    apiGateway = new APIGateway();
    chatService = new ChatService();
    
    await apiGateway.start();
    await chatService.start();
  });
  
  test('should route request to chat service', async () => {
    const response = await request(apiGateway.app)
      .post('/api/chat/message')
      .send({ message: 'Hello' })
      .expect(200);
    
    expect(response.body.response).toBeDefined();
  });
});
```

### 3. Contract Testing

**Тестирование контрактов API:**
```typescript
describe('API Contract', () => {
  test('chat service should respond to message request', async () => {
    const response = await request(chatService.app)
      .post('/api/chat/message')
      .send({ message: 'Hello' })
      .expect(200);
    
    expect(response.body).toMatchSchema({
      type: 'object',
      properties: {
        response: { type: 'string' },
        timestamp: { type: 'string' }
      },
      required: ['response', 'timestamp']
    });
  });
});
```

## 🚀 Производительность

### 1. Caching

**Redis кэширование:**
```typescript
class CacheService {
  private redis: Redis;
  
  async get(key: string): Promise<any> {
    const value = await this.redis.get(key);
    return value ? JSON.parse(value) : null;
  }
  
  async set(key: string, value: any, ttl: number = 3600): Promise<void> {
    await this.redis.setex(key, ttl, JSON.stringify(value));
  }
  
  async invalidate(pattern: string): Promise<void> {
    const keys = await this.redis.keys(pattern);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}
```

### 2. Connection Pooling

**Пул соединений:**
```typescript
class ConnectionPool {
  private pool: Pool;
  
  constructor() {
    this.pool = new Pool({
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
  }
  
  async query(text: string, params?: any[]): Promise<any> {
    const client = await this.pool.connect();
    try {
      return await client.query(text, params);
    } finally {
      client.release();
    }
  }
}
```

### 3. Async Processing

**Асинхронная обработка:**
```typescript
class AsyncProcessor {
  private queue: Queue;
  
  async processMessage(message: any): Promise<void> {
    await this.queue.add('process-message', message, {
      delay: 1000,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
    });
  }
  
  async processJob(job: Job): Promise<void> {
    try {
      // Обработка задачи
      await this.handleJob(job.data);
    } catch (error) {
      console.error('Job processing failed:', error);
      throw error;
    }
  }
}
```

## 🎯 Лучшие практики

### 1. Архитектура
- Разделяйте сервисы по бизнес-функциям
- Используйте API Gateway для маршрутизации
- Реализуйте service discovery
- Создавайте stateless сервисы

### 2. Безопасность
- Используйте JWT для аутентификации
- Реализуйте rate limiting
- Шифруйте данные в транзите и покое
- Логируйте все подозрительные действия

### 3. Мониторинг
- Централизуйте логирование
- Собирайте метрики производительности
- Настройте алерты
- Используйте distributed tracing

### 4. Тестирование
- Тестируйте каждый сервис отдельно
- Используйте integration тесты
- Проводите load testing
- Автоматизируйте развертывание

## 🔄 Следующие шаги

1. **Создайте базовую архитектуру** с API Gateway и service discovery
2. **Реализуйте микросервисы** для различных функций
3. **Добавьте мониторинг** и логирование
4. **Настройте безопасность** с аутентификацией и авторизацией
5. **Реализуйте event-driven архитектуру** с message queue
6. **Добавьте тестирование** на всех уровнях
7. **Оптимизируйте производительность** с кэшированием и пулингом

Помните: микросервисы - это не только технологическое решение, но и организационное. Убедитесь, что ваша команда готова к сложностям распределенных систем.
