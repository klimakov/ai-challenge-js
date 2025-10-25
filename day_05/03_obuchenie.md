# Day 05: Обучение - Web интерфейс

## 🎯 Цель обучения

Научиться создавать современные web интерфейсы для AI приложений, используя Express.js, WebSocket и React для создания интерактивных пользовательских интерфейсов.

## 📚 Основные концепции

### 1. Web архитектура

**Что это:** Архитектура, основанная на HTTP/HTTPS протоколах для взаимодействия между клиентом и сервером.

**Компоненты:**
- **Frontend:** Пользовательский интерфейс (React, HTML, CSS, JavaScript)
- **Backend:** Серверная логика (Express.js, Node.js)
- **API:** Интерфейс для обмена данными (REST, WebSocket)
- **Database:** Хранение данных (опционально)

**Преимущества:**
- Кроссплатформенность
- Легкое развертывание
- Широкие возможности UI/UX
- Масштабируемость

### 2. REST API

**Что это:** Архитектурный стиль для создания веб-сервисов, основанный на HTTP протоколе.

**Принципы:**
- **Stateless:** Каждый запрос независим
- **Resource-based:** Работа с ресурсами через URL
- **HTTP methods:** GET, POST, PUT, DELETE
- **JSON format:** Стандартный формат данных

**Пример:**
```typescript
// GET /api/chat/history
// POST /api/chat/message
// PUT /api/models/load
// DELETE /api/chat/history
```

### 3. WebSocket

**Что это:** Протокол для двусторонней связи между клиентом и сервером.

**Отличия от HTTP:**
- **HTTP:** Однонаправленная связь, stateless
- **WebSocket:** Двунаправленная связь, persistent connection

**Применение:**
- Real-time чаты
- Live обновления
- Игровые приложения
- Мониторинг в реальном времени

## 🌐 Express.js

### 1. Основы Express

**Что это:** Минималистичный веб-фреймворк для Node.js.

**Основные концепции:**
- **Middleware:** Функции, выполняемые между запросом и ответом
- **Routing:** Определение маршрутов для различных URL
- **Request/Response:** Объекты для работы с HTTP

**Пример:**
```typescript
import express from 'express';

const app = express();

// Middleware
app.use(express.json());

// Route
app.get('/api/hello', (req, res) => {
  res.json({ message: 'Hello World' });
});

app.listen(3000);
```

### 2. Middleware

**Что это:** Функции, которые выполняются в определенном порядке между запросом и ответом.

**Типы middleware:**
- **Application-level:** Применяется ко всем маршрутам
- **Router-level:** Применяется к определенным маршрутам
- **Error-handling:** Обработка ошибок
- **Built-in:** Встроенные middleware (express.json, express.static)

**Пример:**
```typescript
// Application-level middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Error-handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});
```

### 3. Routing

**Структура маршрута:**
```typescript
app.METHOD(PATH, HANDLER)
```

**Примеры:**
```typescript
// GET запрос
app.get('/api/users', (req, res) => {
  res.json({ users: [] });
});

// POST запрос
app.post('/api/users', (req, res) => {
  const user = req.body;
  res.json({ user });
});

// Параметры маршрута
app.get('/api/users/:id', (req, res) => {
  const userId = req.params.id;
  res.json({ userId });
});

// Query параметры
app.get('/api/search', (req, res) => {
  const query = req.query.q;
  res.json({ query });
});
```

### 4. Обработка ошибок

**Стратегии:**
- **Try-catch:** Для синхронного кода
- **Promise.catch:** Для асинхронного кода
- **Error middleware:** Централизованная обработка

**Пример:**
```typescript
app.get('/api/data', async (req, res, next) => {
  try {
    const data = await fetchData();
    res.json(data);
  } catch (error) {
    next(error); // Передача ошибки в error middleware
  }
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ error: 'Internal Server Error' });
});
```

## 🔌 WebSocket

### 1. Основы WebSocket

**Установка соединения:**
```typescript
const ws = new WebSocket('ws://localhost:3000');

ws.onopen = () => {
  console.log('Connected');
};

ws.onmessage = (event) => {
  console.log('Message:', event.data);
};

ws.onclose = () => {
  console.log('Disconnected');
};

ws.onerror = (error) => {
  console.error('Error:', error);
};
```

**Отправка сообщений:**
```typescript
ws.send('Hello Server');
ws.send(JSON.stringify({ type: 'message', data: 'Hello' }));
```

### 2. Серверная часть

**Создание WebSocket сервера:**
```typescript
import WebSocket from 'ws';

const wss = new WebSocketServer({ port: 8080 });

wss.on('connection', (ws) => {
  console.log('Client connected');

  ws.on('message', (data) => {
    console.log('Received:', data);
    ws.send('Echo: ' + data);
  });

  ws.on('close', () => {
    console.log('Client disconnected');
  });
});
```

### 3. Обработка сообщений

**Типизированные сообщения:**
```typescript
interface WebSocketMessage {
  type: string;
  data: any;
  timestamp: number;
}

const handleMessage = (ws: WebSocket, data: Buffer) => {
  try {
    const message: WebSocketMessage = JSON.parse(data.toString());
    
    switch (message.type) {
      case 'chat':
        handleChatMessage(ws, message.data);
        break;
      case 'ping':
        ws.send(JSON.stringify({ type: 'pong', data: {} }));
        break;
      default:
        ws.send(JSON.stringify({ type: 'error', data: 'Unknown message type' }));
    }
  } catch (error) {
    ws.send(JSON.stringify({ type: 'error', data: 'Invalid message format' }));
  }
};
```

## 🎨 React

### 1. Основы React

**Что это:** JavaScript библиотека для создания пользовательских интерфейсов.

**Основные концепции:**
- **Components:** Переиспользуемые части UI
- **Props:** Данные, передаваемые в компоненты
- **State:** Внутреннее состояние компонента
- **Hooks:** Функции для работы с состоянием

**Пример компонента:**
```typescript
import React, { useState } from 'react';

interface ButtonProps {
  onClick: () => void;
  children: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({ onClick, children }) => {
  return (
    <button onClick={onClick}>
      {children}
    </button>
  );
};
```

### 2. Hooks

**useState:**
```typescript
const [count, setCount] = useState(0);

const increment = () => {
  setCount(count + 1);
};
```

**useEffect:**
```typescript
useEffect(() => {
  // Выполняется после каждого рендера
  console.log('Component rendered');
}, []); // Пустой массив = только при монтировании

useEffect(() => {
  // Выполняется при изменении count
  console.log('Count changed:', count);
}, [count]);
```

**useRef:**
```typescript
const inputRef = useRef<HTMLInputElement>(null);

const focusInput = () => {
  inputRef.current?.focus();
};
```

### 3. Управление состоянием

**Локальное состояние:**
```typescript
const [messages, setMessages] = useState<Message[]>([]);

const addMessage = (message: Message) => {
  setMessages(prev => [...prev, message]);
};
```

**Глобальное состояние (Context):**
```typescript
const ChatContext = createContext<ChatContextType | undefined>(undefined);

const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  
  const value = {
    messages,
    addMessage: (message: Message) => setMessages(prev => [...prev, message])
  };
  
  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};
```

### 4. Обработка событий

**Синтаксис:**
```typescript
const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
  event.preventDefault();
  console.log('Button clicked');
};

const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
  setValue(event.target.value);
};

const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  // Обработка отправки формы
};
```

## 🎨 CSS и стилизация

### 1. CSS модули

**Структура:**
```css
/* Button.module.css */
.button {
  padding: 10px 20px;
  background: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.button:hover {
  background: #0056b3;
}

.button:disabled {
  background: #ccc;
  cursor: not-allowed;
}
```

**Использование:**
```typescript
import styles from './Button.module.css';

const Button: React.FC<ButtonProps> = ({ onClick, children, disabled }) => {
  return (
    <button 
      className={styles.button}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
};
```

### 2. Flexbox

**Основные свойства:**
```css
.container {
  display: flex;
  flex-direction: column; /* row, column, row-reverse, column-reverse */
  justify-content: center; /* flex-start, flex-end, center, space-between, space-around */
  align-items: center; /* flex-start, flex-end, center, stretch, baseline */
  gap: 1rem; /* Расстояние между элементами */
}

.item {
  flex: 1; /* flex-grow, flex-shrink, flex-basis */
  flex-basis: 200px; /* Базовый размер */
  flex-grow: 1; /* Может расти */
  flex-shrink: 0; /* Не может сжиматься */
}
```

### 3. Grid

**Основные свойства:**
```css
.grid {
  display: grid;
  grid-template-columns: 1fr 2fr 1fr; /* 3 колонки */
  grid-template-rows: auto 1fr auto; /* 3 строки */
  gap: 1rem;
  grid-template-areas:
    "header header header"
    "sidebar main aside"
    "footer footer footer";
}

.header { grid-area: header; }
.sidebar { grid-area: sidebar; }
.main { grid-area: main; }
.aside { grid-area: aside; }
.footer { grid-area: footer; }
```

### 4. Responsive design

**Media queries:**
```css
/* Mobile first */
.container {
  padding: 1rem;
}

/* Tablet */
@media (min-width: 768px) {
  .container {
    padding: 2rem;
  }
}

/* Desktop */
@media (min-width: 1024px) {
  .container {
    padding: 3rem;
  }
}
```

## 🧪 Тестирование

### 1. Unit тестирование

**Jest + React Testing Library:**
```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import Button from './Button';

describe('Button', () => {
  test('renders button with text', () => {
    render(<Button onClick={() => {}}>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  test('calls onClick when clicked', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click me</Button>);
    
    fireEvent.click(screen.getByText('Click me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

### 2. Integration тестирование

**API тестирование:**
```typescript
import request from 'supertest';
import app from './app';

describe('API', () => {
  test('GET /api/health returns 200', async () => {
    const response = await request(app)
      .get('/api/health')
      .expect(200);
    
    expect(response.body.status).toBe('ok');
  });

  test('POST /api/chat/message returns response', async () => {
    const response = await request(app)
      .post('/api/chat/message')
      .send({ message: 'Hello' })
      .expect(200);
    
    expect(response.body.response).toBeDefined();
  });
});
```

### 3. E2E тестирование

**Puppeteer:**
```typescript
import puppeteer from 'puppeteer';

describe('Chat App E2E', () => {
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    browser = await puppeteer.launch();
    page = await browser.newPage();
  });

  afterAll(async () => {
    await browser.close();
  });

  test('should send and receive messages', async () => {
    await page.goto('http://localhost:3000');
    
    await page.type('input[type="text"]', 'Hello, AI!');
    await page.click('button[type="submit"]');
    
    await page.waitForSelector('.message.ai');
    
    const messages = await page.$$eval('.message', (elements) => 
      elements.map(el => el.textContent)
    );
    
    expect(messages).toContain('Hello, AI!');
  });
});
```

## 📊 Мониторинг

### 1. Логирование

**Structured logging:**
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

### 2. Метрики

**Сбор метрик:**
```typescript
class MetricsCollector {
  private metrics: Map<string, number> = new Map();

  increment(key: string, value: number = 1): void {
    const current = this.metrics.get(key) || 0;
    this.metrics.set(key, current + value);
  }

  recordDuration(key: string, duration: number): void {
    this.metrics.set(`${key}_duration`, duration);
  }

  getMetrics(): Record<string, number> {
    return Object.fromEntries(this.metrics);
  }
}
```

### 3. Health checks

**Проверка здоровья:**
```typescript
class HealthChecker {
  async checkHealth(): Promise<HealthStatus> {
    try {
      // Проверка базы данных
      const dbHealthy = await this.checkDatabase();
      
      // Проверка внешних сервисов
      const servicesHealthy = await this.checkExternalServices();
      
      if (dbHealthy && servicesHealthy) {
        return { status: 'healthy', message: 'All systems operational' };
      } else {
        return { status: 'unhealthy', message: 'Some systems are down' };
      }
    } catch (error) {
      return { status: 'unhealthy', message: error.message };
    }
  }
}
```

## 🔒 Безопасность

### 1. CORS

**Настройка CORS:**
```typescript
import cors from 'cors';

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

### 2. Rate limiting

**Ограничение запросов:**
```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);
```

### 3. Валидация входных данных

**Joi валидация:**
```typescript
import Joi from 'joi';

const messageSchema = Joi.object({
  message: Joi.string().min(1).max(1000).required(),
  provider: Joi.string().optional(),
  model: Joi.string().optional()
});

const validateMessage = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const { error } = messageSchema.validate(req.body);
  
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  
  next();
};
```

## 🚀 Производительность

### 1. Кэширование

**Redis кэширование:**
```typescript
import Redis from 'ioredis';

class Cache {
  private redis: Redis;

  constructor() {
    this.redis = new Redis(process.env.REDIS_URL);
  }

  async get(key: string): Promise<string | null> {
    return await this.redis.get(key);
  }

  async set(key: string, value: string, ttl: number = 3600): Promise<void> {
    await this.redis.setex(key, ttl, value);
  }
}
```

### 2. Compression

**Сжатие ответов:**
```typescript
import compression from 'compression';

app.use(compression({
  level: 6,
  threshold: 1024,
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  }
}));
```

### 3. Connection pooling

**Пул соединений:**
```typescript
import { Pool } from 'pg';

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: parseInt(process.env.DB_PORT || '5432'),
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

## 🎯 Лучшие практики

### 1. Архитектура
- Разделяйте логику на слои
- Используйте middleware для общей функциональности
- Реализуйте proper error handling
- Создавайте переиспользуемые компоненты

### 2. Безопасность
- Валидируйте все входные данные
- Используйте HTTPS в продакшене
- Реализуйте rate limiting
- Логируйте все подозрительные действия

### 3. Производительность
- Используйте кэширование
- Оптимизируйте WebSocket соединения
- Реализуйте connection pooling
- Мониторьте использование ресурсов

### 4. Тестирование
- Покрывайте тестами все компоненты
- Используйте E2E тесты для критических сценариев
- Автоматизируйте тестирование
- Мониторьте качество кода

## 🔄 Следующие шаги

1. **Создайте Express сервер** с базовыми маршрутами
2. **Добавьте WebSocket поддержку** для real-time коммуникации
3. **Создайте React компоненты** для пользовательского интерфейса
4. **Реализуйте стилизацию** с CSS модулями
5. **Добавьте тестирование** на всех уровнях
6. **Настройте мониторинг** и логирование
7. **Оптимизируйте производительность** с кэшированием

Помните: хороший web интерфейс - это баланс между функциональностью, производительностью и пользовательским опытом.
