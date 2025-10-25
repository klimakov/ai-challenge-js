# Технологии для Day 6: Микросервисы

## 🐳 Docker контейнеризация

### Dockerfile для AI сервиса:
```dockerfile
FROM node:20-alpine

# Установка зависимостей
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# Копирование исходного кода
COPY . .

# Создание пользователя для безопасности
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001
USER nextjs

# Экспорт портов
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Запуск приложения
CMD ["npm", "start"]
```

### Docker Compose для микросервисов:
```yaml
version: '3.8'

services:
  # AI Chat Service
  ai-chat-service:
    build: ./ai-chat-service
    ports:
      - "3001:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - PERPLEXITY_API_KEY=${PERPLEXITY_API_KEY}
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    depends_on:
      - redis
      - postgres
    networks:
      - ai-network
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Model Management Service
  model-service:
    build: ./model-service
    ports:
      - "3002:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - OLLAMA_URL=http://ollama:11434
    depends_on:
      - ollama
      - redis
    networks:
      - ai-network
    restart: unless-stopped

  # Web Interface Service
  web-service:
    build: ./web-service
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - AI_CHAT_SERVICE_URL=http://ai-chat-service:3000
      - MODEL_SERVICE_URL=http://model-service:3000
    depends_on:
      - ai-chat-service
      - model-service
    networks:
      - ai-network
    restart: unless-stopped

  # Ollama Service
  ollama:
    image: ollama/ollama:latest
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama
    environment:
      - OLLAMA_HOST=0.0.0.0
    networks:
      - ai-network
    restart: unless-stopped

  # Redis Cache
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes
    networks:
      - ai-network
    restart: unless-stopped

  # PostgreSQL Database
  postgres:
    image: postgres:15-alpine
    ports:
      - "5432:5432"
    environment:
      - POSTGRES_DB=ai_chat
      - POSTGRES_USER=ai_user
      - POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - ai-network
    restart: unless-stopped

  # Nginx Load Balancer
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - web-service
      - ai-chat-service
      - model-service
    networks:
      - ai-network
    restart: unless-stopped

volumes:
  ollama_data:
  redis_data:
  postgres_data:

networks:
  ai-network:
    driver: bridge
```

## 🔄 Service Discovery

### Consul конфигурация:
```typescript
import Consul from 'consul';

class ServiceRegistry {
  private consul: Consul.Consul;
  private serviceId: string;

  constructor() {
    this.consul = new Consul({
      host: process.env.CONSUL_HOST || 'localhost',
      port: process.env.CONSUL_PORT || '8500'
    });
    this.serviceId = `${process.env.SERVICE_NAME}-${Date.now()}`;
  }

  async register(service: ServiceConfig): Promise<void> {
    const consulService: Consul.Agent.Service.RegisterOptions = {
      id: this.serviceId,
      name: service.name,
      address: service.address,
      port: service.port,
      check: {
        http: `http://${service.address}:${service.port}/health`,
        interval: '10s',
        timeout: '5s'
      },
      tags: service.tags || []
    };

    await this.consul.agent.service.register(consulService);
    console.log(`Service ${service.name} registered with ID ${this.serviceId}`);
  }

  async deregister(): Promise<void> {
    await this.consul.agent.service.deregister(this.serviceId);
    console.log(`Service ${this.serviceId} deregistered`);
  }

  async discover(serviceName: string): Promise<ServiceInstance[]> {
    const services = await this.consul.health.service({
      service: serviceName,
      passing: true
    });

    return services[0].map(service => ({
      id: service.Service.ID,
      name: service.Service.Service,
      address: service.Service.Address,
      port: service.Service.Port,
      tags: service.Service.Tags,
      health: service.Checks.every(check => check.Status === 'passing')
    }));
  }

  async watch(serviceName: string, callback: (instances: ServiceInstance[]) => void): Promise<void> {
    const watch = this.consul.watch({
      method: this.consul.health.service,
      options: {
        service: serviceName,
        passing: true
      }
    });

    watch.on('change', (data) => {
      const instances = data.map(service => ({
        id: service.Service.ID,
        name: service.Service.Service,
        address: service.Service.Address,
        port: service.Service.Port,
        tags: service.Service.Tags,
        health: service.Checks.every(check => check.Status === 'passing')
      }));
      callback(instances);
    });

    watch.on('error', (error) => {
      console.error('Service discovery watch error:', error);
    });
  }
}
```

### Load Balancer:
```typescript
class LoadBalancer {
  private instances: ServiceInstance[] = [];
  private currentIndex = 0;

  constructor(private serviceRegistry: ServiceRegistry) {}

  async initialize(serviceName: string): Promise<void> {
    // Получение начального списка сервисов
    this.instances = await this.serviceRegistry.discover(serviceName);
    
    // Подписка на изменения
    this.serviceRegistry.watch(serviceName, (instances) => {
      this.instances = instances;
      console.log(`Updated instances for ${serviceName}:`, instances.length);
    });
  }

  getNextInstance(): ServiceInstance | null {
    if (this.instances.length === 0) {
      return null;
    }

    // Round-robin алгоритм
    const instance = this.instances[this.currentIndex];
    this.currentIndex = (this.currentIndex + 1) % this.instances.length;
    
    return instance;
  }

  getHealthyInstances(): ServiceInstance[] {
    return this.instances.filter(instance => instance.health);
  }

  // Weighted round-robin
  getWeightedInstance(): ServiceInstance | null {
    const healthyInstances = this.getHealthyInstances();
    if (healthyInstances.length === 0) {
      return null;
    }

    const totalWeight = healthyInstances.reduce((sum, instance) => 
      sum + (instance.weight || 1), 0
    );

    let random = Math.random() * totalWeight;
    
    for (const instance of healthyInstances) {
      random -= (instance.weight || 1);
      if (random <= 0) {
        return instance;
      }
    }

    return healthyInstances[0];
  }
}
```

## 🔗 API Gateway

### Express Gateway:
```typescript
import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';

class APIGateway {
  private app: express.Application;
  private loadBalancer: LoadBalancer;
  private serviceRegistry: ServiceRegistry;

  constructor() {
    this.app = express();
    this.serviceRegistry = new ServiceRegistry();
    this.loadBalancer = new LoadBalancer(this.serviceRegistry);
    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware(): void {
    // CORS
    this.app.use(cors({
      origin: process.env.ALLOWED_ORIGINS?.split(',') || ['*'],
      credentials: true
    }));

    // Rate limiting
    this.app.use(rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 1000,
      message: 'Too many requests'
    }));

    // Authentication
    this.app.use(this.authMiddleware.bind(this));

    // Logging
    this.app.use(this.loggingMiddleware.bind(this));
  }

  private setupRoutes(): void {
    // Health check
    this.app.get('/health', (req, res) => {
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    // AI Chat Service
    this.app.use('/api/chat', this.createServiceProxy('ai-chat-service', '/api/chat'));

    // Model Service
    this.app.use('/api/models', this.createServiceProxy('model-service', '/api/models'));

    // Web Service
    this.app.use('/', this.createServiceProxy('web-service', '/'));

    // Error handling
    this.app.use(this.errorHandler.bind(this));
  }

  private createServiceProxy(serviceName: string, path: string) {
    return async (req: express.Request, res: express.Response, next: express.NextFunction) => {
      try {
        const instance = this.loadBalancer.getNextInstance();
        if (!instance) {
          return res.status(503).json({ error: 'Service unavailable' });
        }

        const target = `http://${instance.address}:${instance.port}${path}`;
        
        const proxy = createProxyMiddleware({
          target,
          changeOrigin: true,
          timeout: 30000,
          onError: (err, req, res) => {
            console.error(`Proxy error for ${serviceName}:`, err);
            res.status(503).json({ error: 'Service temporarily unavailable' });
          }
        });

        proxy(req, res, next);
      } catch (error) {
        console.error(`Error creating proxy for ${serviceName}:`, error);
        res.status(500).json({ error: 'Internal server error' });
      }
    };
  }

  private async authMiddleware(req: express.Request, res: express.Response, next: express.NextFunction): Promise<void> {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    try {
      // Валидация токена
      const user = await this.validateToken(token);
      req.user = user;
      next();
    } catch (error) {
      res.status(401).json({ error: 'Invalid token' });
    }
  }

  private loggingMiddleware(req: express.Request, res: express.Response, next: express.NextFunction): void {
    const start = Date.now();
    
    res.on('finish', () => {
      const duration = Date.now() - start;
      console.log(`${req.method} ${req.path} ${res.statusCode} - ${duration}ms`);
    });
    
    next();
  }

  private errorHandler(error: Error, req: express.Request, res: express.Response, next: express.NextFunction): void {
    console.error('API Gateway error:', error);
    
    if (res.headersSent) {
      return next(error);
    }
    
    res.status(500).json({
      error: 'Internal Server Error',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }

  async start(): Promise<void> {
    // Инициализация load balancer
    await this.loadBalancer.initialize('ai-chat-service');
    
    const port = process.env.PORT || 3000;
    this.app.listen(port, () => {
      console.log(`API Gateway running on port ${port}`);
    });
  }
}
```

## 📊 Мониторинг и логирование

### Centralized Logging:
```typescript
import winston from 'winston';
import { ElasticsearchTransport } from 'winston-elasticsearch';

class Logger {
  private logger: winston.Logger;

  constructor(serviceName: string) {
    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
      defaultMeta: { service: serviceName },
      transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
        new winston.transports.File({ filename: 'logs/combined.log' }),
        new ElasticsearchTransport({
          level: 'info',
          clientOpts: { node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200' },
          index: `logs-${serviceName}-${new Date().toISOString().split('T')[0]}`
        })
      ]
    });
  }

  info(message: string, meta?: any): void {
    this.logger.info(message, meta);
  }

  error(message: string, error?: Error, meta?: any): void {
    this.logger.error(message, { error: error?.stack, ...meta });
  }

  warn(message: string, meta?: any): void {
    this.logger.warn(message, meta);
  }

  debug(message: string, meta?: any): void {
    this.logger.debug(message, meta);
  }
}
```

### Metrics Collection:
```typescript
import { Counter, Histogram, Gauge, register } from 'prom-client';

class MetricsCollector {
  private requestCounter: Counter;
  private requestDuration: Histogram;
  private activeConnections: Gauge;
  private memoryUsage: Gauge;

  constructor(serviceName: string) {
    this.requestCounter = new Counter({
      name: `${serviceName}_requests_total`,
      help: 'Total number of requests',
      labelNames: ['method', 'endpoint', 'status_code']
    });

    this.requestDuration = new Histogram({
      name: `${serviceName}_request_duration_seconds`,
      help: 'Request duration in seconds',
      labelNames: ['method', 'endpoint'],
      buckets: [0.1, 0.5, 1, 2, 5, 10]
    });

    this.activeConnections = new Gauge({
      name: `${serviceName}_active_connections`,
      help: 'Number of active connections'
    });

    this.memoryUsage = new Gauge({
      name: `${serviceName}_memory_usage_bytes`,
      help: 'Memory usage in bytes'
    });

    // Регистрация метрик
    register.registerMetric(this.requestCounter);
    register.registerMetric(this.requestDuration);
    register.registerMetric(this.activeConnections);
    register.registerMetric(this.memoryUsage);
  }

  recordRequest(method: string, endpoint: string, statusCode: number, duration: number): void {
    this.requestCounter.inc({ method, endpoint, status_code: statusCode.toString() });
    this.requestDuration.observe({ method, endpoint }, duration / 1000);
  }

  setActiveConnections(count: number): void {
    this.activeConnections.set(count);
  }

  updateMemoryUsage(): void {
    const usage = process.memoryUsage();
    this.memoryUsage.set(usage.heapUsed);
  }

  getMetrics(): string {
    return register.metrics();
  }
}
```

### Health Checks:
```typescript
class HealthChecker {
  private checks: Map<string, HealthCheck> = new Map();
  private logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
  }

  addCheck(name: string, check: HealthCheck): void {
    this.checks.set(name, check);
  }

  async checkHealth(): Promise<HealthStatus> {
    const results: Record<string, boolean> = {};
    let overallHealthy = true;

    for (const [name, check] of this.checks) {
      try {
        const result = await check();
        results[name] = result;
        if (!result) {
          overallHealthy = false;
        }
      } catch (error) {
        this.logger.error(`Health check ${name} failed:`, error);
        results[name] = false;
        overallHealthy = false;
      }
    }

    return {
      status: overallHealthy ? 'healthy' : 'unhealthy',
      checks: results,
      timestamp: new Date().toISOString()
    };
  }
}

// Примеры health checks
const databaseCheck = async (): Promise<boolean> => {
  try {
    await db.query('SELECT 1');
    return true;
  } catch (error) {
    return false;
  }
};

const redisCheck = async (): Promise<boolean> => {
  try {
    await redis.ping();
    return true;
  } catch (error) {
    return false;
  }
};

const externalServiceCheck = async (): Promise<boolean> => {
  try {
    const response = await fetch('http://external-service/health');
    return response.ok;
  } catch (error) {
    return false;
  }
};
```

## 🔄 Message Queue

### Redis Pub/Sub:
```typescript
import Redis from 'ioredis';

class MessageQueue {
  private publisher: Redis;
  private subscriber: Redis;
  private logger: Logger;

  constructor(logger: Logger) {
    this.publisher = new Redis(process.env.REDIS_URL);
    this.subscriber = new Redis(process.env.REDIS_URL);
    this.logger = logger;
  }

  async publish(channel: string, message: any): Promise<void> {
    try {
      await this.publisher.publish(channel, JSON.stringify(message));
      this.logger.debug(`Published message to channel ${channel}`, { message });
    } catch (error) {
      this.logger.error(`Failed to publish message to channel ${channel}:`, error);
      throw error;
    }
  }

  async subscribe(channel: string, handler: (message: any) => void): Promise<void> {
    try {
      await this.subscriber.subscribe(channel);
      
      this.subscriber.on('message', (receivedChannel, message) => {
        if (receivedChannel === channel) {
          try {
            const parsedMessage = JSON.parse(message);
            handler(parsedMessage);
          } catch (error) {
            this.logger.error(`Failed to parse message from channel ${channel}:`, error);
          }
        }
      });

      this.logger.info(`Subscribed to channel ${channel}`);
    } catch (error) {
      this.logger.error(`Failed to subscribe to channel ${channel}:`, error);
      throw error;
    }
  }

  async unsubscribe(channel: string): Promise<void> {
    try {
      await this.subscriber.unsubscribe(channel);
      this.logger.info(`Unsubscribed from channel ${channel}`);
    } catch (error) {
      this.logger.error(`Failed to unsubscribe from channel ${channel}:`, error);
      throw error;
    }
  }
}
```

### Event Sourcing:
```typescript
interface Event {
  id: string;
  type: string;
  aggregateId: string;
  data: any;
  timestamp: Date;
  version: number;
}

class EventStore {
  private redis: Redis;
  private logger: Logger;

  constructor(logger: Logger) {
    this.redis = new Redis(process.env.REDIS_URL);
    this.logger = logger;
  }

  async appendEvent(streamId: string, event: Event): Promise<void> {
    try {
      const key = `events:${streamId}`;
      await this.redis.lpush(key, JSON.stringify(event));
      this.logger.debug(`Appended event to stream ${streamId}`, { eventId: event.id });
    } catch (error) {
      this.logger.error(`Failed to append event to stream ${streamId}:`, error);
      throw error;
    }
  }

  async getEvents(streamId: string, fromVersion: number = 0): Promise<Event[]> {
    try {
      const key = `events:${streamId}`;
      const events = await this.redis.lrange(key, 0, -1);
      
      return events
        .map(event => JSON.parse(event))
        .filter(event => event.version >= fromVersion)
        .sort((a, b) => a.version - b.version);
    } catch (error) {
      this.logger.error(`Failed to get events from stream ${streamId}:`, error);
      throw error;
    }
  }

  async getLatestVersion(streamId: string): Promise<number> {
    try {
      const key = `events:${streamId}`;
      const events = await this.redis.lrange(key, 0, 0);
      
      if (events.length === 0) {
        return 0;
      }
      
      const latestEvent = JSON.parse(events[0]);
      return latestEvent.version;
    } catch (error) {
      this.logger.error(`Failed to get latest version for stream ${streamId}:`, error);
      throw error;
    }
  }
}
```

## 🔒 Безопасность

### JWT Authentication:
```typescript
import jwt from 'jsonwebtoken';

class AuthService {
  private secret: string;
  private logger: Logger;

  constructor(logger: Logger) {
    this.secret = process.env.JWT_SECRET || 'default-secret';
    this.logger = logger;
  }

  generateToken(payload: any): string {
    return jwt.sign(payload, this.secret, { expiresIn: '1h' });
  }

  verifyToken(token: string): any {
    try {
      return jwt.verify(token, this.secret);
    } catch (error) {
      this.logger.error('Token verification failed:', error);
      throw new Error('Invalid token');
    }
  }

  refreshToken(token: string): string {
    const payload = this.verifyToken(token);
    return this.generateToken({ userId: payload.userId });
  }
}
```

### Rate Limiting:
```typescript
import { RateLimiterRedis } from 'rate-limiter-flexible';

class RateLimiter {
  private limiter: RateLimiterRedis;
  private logger: Logger;

  constructor(logger: Logger) {
    this.limiter = new RateLimiterRedis({
      storeClient: new Redis(process.env.REDIS_URL),
      keyPrefix: 'rate_limit',
      points: 100, // Number of requests
      duration: 60, // Per 60 seconds
    });
    this.logger = logger;
  }

  async checkLimit(key: string): Promise<boolean> {
    try {
      await this.limiter.consume(key);
      return true;
    } catch (rejRes) {
      this.logger.warn(`Rate limit exceeded for key ${key}`, { rejRes });
      return false;
    }
  }

  async resetLimit(key: string): Promise<void> {
    await this.limiter.delete(key);
  }
}
```

## 🧪 Тестирование

### Integration Tests:
```typescript
import { spawn } from 'child_process';
import { waitForPort } from 'wait-for-port';

describe('Microservices Integration', () => {
  let dockerCompose: any;

  beforeAll(async () => {
    // Запуск Docker Compose
    dockerCompose = spawn('docker-compose', ['up', '-d'], {
      cwd: './docker',
      stdio: 'pipe'
    });

    // Ожидание запуска сервисов
    await waitForPort(3000, 'localhost'); // API Gateway
    await waitForPort(3001, 'localhost'); // AI Chat Service
    await waitForPort(3002, 'localhost'); // Model Service
  });

  afterAll(async () => {
    // Остановка Docker Compose
    spawn('docker-compose', ['down'], {
      cwd: './docker',
      stdio: 'pipe'
    });
  });

  test('should handle chat request through API Gateway', async () => {
    const response = await request('http://localhost:3000')
      .post('/api/chat/message')
      .send({ message: 'Hello, AI!' })
      .expect(200);

    expect(response.body.response).toBeDefined();
  });

  test('should load model through API Gateway', async () => {
    const response = await request('http://localhost:3000')
      .post('/api/models/load')
      .send({ modelName: 'qwen:4b' })
      .expect(200);

    expect(response.body.success).toBe(true);
  });
});
```

### Load Testing:
```typescript
import { check, sleep } from 'k6';
import http from 'k6/http';

export let options = {
  stages: [
    { duration: '2m', target: 100 }, // Ramp up
    { duration: '5m', target: 100 }, // Stay at 100 users
    { duration: '2m', target: 200 }, // Ramp up to 200 users
    { duration: '5m', target: 200 }, // Stay at 200 users
    { duration: '2m', target: 0 },   // Ramp down
  ],
};

export default function() {
  // Chat request
  let response = http.post('http://localhost:3000/api/chat/message', JSON.stringify({
    message: 'Hello, AI!'
  }), {
    headers: { 'Content-Type': 'application/json' },
  });

  check(response, {
    'status is 200': (r) => r.status === 200,
    'response time < 5000ms': (r) => r.timings.duration < 5000,
  });

  sleep(1);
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
