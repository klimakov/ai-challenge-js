# День 6: Микросервисная архитектура

## 🎯 Цель
Разделить монолитное приложение на микросервисы для улучшения масштабируемости, надежности и независимого развертывания.

## 🏗️ Архитектура микросервисов

### Основные сервисы:
- **API Gateway** - точка входа для всех запросов
- **Chat Service** - обработка сообщений и чата
- **AI Service** - интеграция с AI провайдерами
- **User Service** - управление пользователями и сессиями
- **Notification Service** - уведомления и события
- **Analytics Service** - сбор метрик и аналитики

### Дополнительные сервисы:
- **Config Service** - централизованная конфигурация
- **Logging Service** - централизованное логирование
- **Monitoring Service** - мониторинг и алерты
- **Plugin Service** - управление плагинами

## 🔧 Технологический стек

### Основные технологии:
- **Node.js + TypeScript** - все сервисы
- **Express.js** - веб-фреймворк
- **Docker** - контейнеризация
- **Docker Compose** - оркестрация
- **Redis** - кэширование и очереди
- **PostgreSQL** - основная база данных
- **MongoDB** - документы и логи

### Инфраструктурные сервисы:
- **Nginx** - API Gateway и load balancer
- **Prometheus** - метрики
- **Grafana** - дашборды
- **ELK Stack** - логирование
- **Jaeger** - трейсинг

## 🌐 API Gateway

### Функциональность:
```typescript
// API Gateway
class APIGateway {
  private routes: Map<string, ServiceRoute>;
  private loadBalancer: LoadBalancer;
  private authMiddleware: AuthMiddleware;
  
  // Маршрутизация
  routeRequest(path: string, method: string): ServiceRoute;
  
  // Load balancing
  selectService(serviceName: string): ServiceInstance;
  
  // Аутентификация
  authenticateRequest(token: string): Promise<User>;
  
  // Rate limiting
  checkRateLimit(clientId: string): boolean;
}
```

### Маршруты:
```yaml
# nginx.conf
upstream chat_service {
  server chat-service-1:3000;
  server chat-service-2:3000;
}

upstream ai_service {
  server ai-service-1:3001;
  server ai-service-2:3001;
}

location /api/chat {
  proxy_pass http://chat_service;
}

location /api/ai {
  proxy_pass http://ai_service;
}
```

## 💬 Chat Service

### Функциональность:
```typescript
// Chat Service
class ChatService {
  private messageRepository: MessageRepository;
  private sessionManager: SessionManager;
  private eventBus: EventBus;
  
  // Управление чатами
  createChat(userId: string): Promise<Chat>;
  getChat(chatId: string): Promise<Chat>;
  sendMessage(chatId: string, message: Message): Promise<void>;
  
  // Сессии
  createSession(userId: string): Promise<Session>;
  validateSession(sessionId: string): Promise<boolean>;
  
  // События
  onMessageSent(callback: (message: Message) => void): void;
  onChatCreated(callback: (chat: Chat) => void): void;
}
```

### API эндпоинты:
```typescript
// Chat API
app.post('/api/chat', createChat);
app.get('/api/chat/:id', getChat);
app.post('/api/chat/:id/message', sendMessage);
app.get('/api/chat/:id/messages', getMessages);
app.delete('/api/chat/:id', deleteChat);
```

## 🤖 AI Service

### Функциональность:
```typescript
// AI Service
class AIService {
  private providerManager: ProviderManager;
  private modelManager: ModelManager;
  private cache: CacheService;
  
  // AI запросы
  processMessage(message: string, provider: string): Promise<string>;
  switchProvider(provider: string): Promise<void>;
  getAvailableProviders(): Promise<Provider[]>;
  
  // Модели
  loadModel(modelName: string): Promise<void>;
  getModelInfo(modelName: string): Promise<ModelInfo>;
  
  // Кэширование
  getCachedResponse(message: string): Promise<string | null>;
  cacheResponse(message: string, response: string): Promise<void>;
}
```

### Интеграция с провайдерами:
```typescript
// AI Provider Interface
interface AIProvider {
  name: string;
  processMessage(message: string): Promise<string>;
  isAvailable(): Promise<boolean>;
  getModelInfo(): Promise<ModelInfo>;
}

// Perplexity Provider
class PerplexityProvider implements AIProvider {
  async processMessage(message: string): Promise<string> {
    // Реализация Perplexity API
  }
}
```

## 👤 User Service

### Функциональность:
```typescript
// User Service
class UserService {
  private userRepository: UserRepository;
  private authService: AuthService;
  private sessionService: SessionService;
  
  // Управление пользователями
  createUser(userData: UserData): Promise<User>;
  getUser(userId: string): Promise<User>;
  updateUser(userId: string, updates: Partial<User>): Promise<User>;
  deleteUser(userId: string): Promise<void>;
  
  // Аутентификация
  authenticate(credentials: Credentials): Promise<AuthResult>;
  refreshToken(refreshToken: string): Promise<AuthResult>;
  logout(userId: string): Promise<void>;
  
  // Сессии
  createSession(userId: string): Promise<Session>;
  validateSession(sessionId: string): Promise<Session | null>;
}
```

## 📊 Analytics Service

### Функциональность:
```typescript
// Analytics Service
class AnalyticsService {
  private metricsCollector: MetricsCollector;
  private eventStore: EventStore;
  private reportGenerator: ReportGenerator;
  
  // Сбор метрик
  trackEvent(event: Event): Promise<void>;
  trackMetric(metric: Metric): Promise<void>;
  trackUserAction(userId: string, action: string): Promise<void>;
  
  // Отчеты
  generateReport(type: ReportType, period: TimePeriod): Promise<Report>;
  getDashboardData(): Promise<DashboardData>;
  
  // Аналитика
  analyzeUserBehavior(userId: string): Promise<BehaviorAnalysis>;
  analyzeServicePerformance(serviceName: string): Promise<PerformanceAnalysis>;
}
```

## 🔧 Конфигурация

### Docker Compose:
```yaml
# docker-compose.yml
version: '3.8'
services:
  # API Gateway
  api-gateway:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
    depends_on:
      - chat-service
      - ai-service

  # Chat Service
  chat-service:
    build: ./services/chat-service
    environment:
      - DATABASE_URL=postgresql://user:pass@postgres:5432/chat
      - REDIS_URL=redis://redis:6379
    depends_on:
      - postgres
      - redis

  # AI Service
  ai-service:
    build: ./services/ai-service
    environment:
      - PERPLEXITY_API_KEY=${PERPLEXITY_API_KEY}
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    depends_on:
      - redis

  # User Service
  user-service:
    build: ./services/user-service
    environment:
      - DATABASE_URL=postgresql://user:pass@postgres:5432/users
      - JWT_SECRET=${JWT_SECRET}
    depends_on:
      - postgres

  # Analytics Service
  analytics-service:
    build: ./services/analytics-service
    environment:
      - MONGODB_URL=mongodb://mongo:27017/analytics
    depends_on:
      - mongo

  # Databases
  postgres:
    image: postgres:15
    environment:
      - POSTGRES_DB=chat_app
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=pass
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:alpine
    volumes:
      - redis_data:/data

  mongo:
    image: mongo:6
    volumes:
      - mongo_data:/data/db

volumes:
  postgres_data:
  redis_data:
  mongo_data:
```

## 📋 Критерии успеха

1. ✅ Независимое развертывание сервисов
2. ✅ Горизонтальное масштабирование
3. ✅ Отказоустойчивость (fault tolerance)
4. ✅ Централизованное логирование
5. ✅ Мониторинг и метрики
6. ✅ Безопасная коммуникация между сервисами
7. ✅ Консистентность данных

## 🧪 Тестирование

### Unit тесты:
- Тестирование каждого сервиса отдельно
- Тестирование API эндпоинтов
- Тестирование бизнес-логики
- Мокирование зависимостей

### Интеграционные тесты:
- Тестирование взаимодействия сервисов
- Тестирование API Gateway
- Тестирование баз данных
- Тестирование очередей

### E2E тесты:
- Полный пользовательский сценарий
- Тестирование производительности
- Тестирование отказоустойчивости
- Нагрузочное тестирование

## 🔒 Безопасность

### Межсервисная безопасность:
- JWT токены для аутентификации
- mTLS для внутренней коммуникации
- Rate limiting на уровне API Gateway
- Валидация всех входящих данных

### Безопасность данных:
- Шифрование данных в покое
- Шифрование данных в транзите
- Ротация ключей
- Аудит доступа к данным

## 📊 Мониторинг

### Метрики:
- Время ответа каждого сервиса
- Количество запросов
- Использование ресурсов
- Ошибки и исключения

### Логирование:
- Структурированные логи
- Централизованный сбор логов
- Корреляция логов между сервисами
- Алерты при критических ошибках

### Трейсинг:
- Отслеживание запросов через сервисы
- Время выполнения операций
- Зависимости между сервисами
- Узкие места производительности

## 🎯 Дополнительные возможности

### Автоматическое масштабирование:
- Kubernetes HPA
- Мониторинг метрик
- Автоматическое добавление/удаление инстансов
- Балансировка нагрузки

### CI/CD:
- Автоматическое тестирование
- Автоматическое развертывание
- Blue-green deployment
- Rollback при ошибках

### Управление конфигурацией:
- Централизованная конфигурация
- Hot reload конфигурации
- Версионирование конфигурации
- Валидация конфигурации

## 🚀 Развертывание

### Kubernetes манифесты:
```yaml
# chat-service-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: chat-service
spec:
  replicas: 3
  selector:
    matchLabels:
      app: chat-service
  template:
    metadata:
      labels:
        app: chat-service
    spec:
      containers:
      - name: chat-service
        image: chat-service:latest
        ports:
        - containerPort: 3000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: url
```

### Helm чарты:
```yaml
# values.yaml
replicaCount: 3
image:
  repository: chat-service
  tag: latest
service:
  type: ClusterIP
  port: 3000
ingress:
  enabled: true
  hosts:
    - chat.example.com
```
