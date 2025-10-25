# Технологии для Day 5: Web интерфейс

## 🌐 Express.js сервер

### Базовый сервер:
```typescript
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';

class WebServer {
  private app: express.Application;
  private server: http.Server | null = null;
  private port: number;

  constructor(port: number = 3000) {
    this.port = port;
    this.app = express();
    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware(): void {
    // Безопасность
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"],
        },
      },
    }));

    // CORS
    this.app.use(cors({
      origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
      credentials: true,
    }));

    // Сжатие
    this.app.use(compression());

    // Rate limiting
    const limiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // limit each IP to 100 requests per windowMs
      message: 'Too many requests from this IP, please try again later.',
    });
    this.app.use('/api/', limiter);

    // Парсинг JSON
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Логирование
    this.app.use(this.loggingMiddleware.bind(this));
  }

  private setupRoutes(): void {
    // API routes
    this.app.use('/api/chat', this.chatRoutes());
    this.app.use('/api/models', this.modelRoutes());
    this.app.use('/api/providers', this.providerRoutes());
    this.app.use('/api/health', this.healthRoutes());

    // Static files
    this.app.use(express.static('public'));

    // SPA fallback
    this.app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    });

    // Error handling
    this.app.use(this.errorHandler.bind(this));
  }

  private chatRoutes(): express.Router {
    const router = express.Router();
    
    router.post('/message', async (req, res) => {
      try {
        const { message, provider, model } = req.body;
        
        if (!message) {
          return res.status(400).json({ error: 'Message is required' });
        }

        const response = await this.chatService.sendMessage(message, provider, model);
        res.json({ response });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    router.get('/history', async (req, res) => {
      try {
        const history = await this.chatService.getHistory();
        res.json({ history });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    return router;
  }

  private modelRoutes(): express.Router {
    const router = express.Router();
    
    router.get('/', async (req, res) => {
      try {
        const models = await this.modelService.getAvailableModels();
        res.json({ models });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    router.post('/load', async (req, res) => {
      try {
        const { modelName } = req.body;
        await this.modelService.loadModel(modelName);
        res.json({ success: true });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    return router;
  }

  private providerRoutes(): express.Router {
    const router = express.Router();
    
    router.get('/', async (req, res) => {
      try {
        const providers = await this.providerService.getAvailableProviders();
        res.json({ providers });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    router.post('/switch', async (req, res) => {
      try {
        const { providerName } = req.body;
        const success = await this.providerService.switchProvider(providerName);
        res.json({ success });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    return router;
  }

  private healthRoutes(): express.Router {
    const router = express.Router();
    
    router.get('/', async (req, res) => {
      try {
        const health = await this.healthService.checkHealth();
        res.json(health);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    return router;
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
    console.error('Error:', error);
    
    if (res.headersSent) {
      return next(error);
    }
    
    res.status(500).json({
      error: 'Internal Server Error',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }

  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.server = this.app.listen(this.port, (error?: Error) => {
        if (error) {
          reject(error);
        } else {
          console.log(`Server running on port ${this.port}`);
          resolve();
        }
      });
    });
  }

  async stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          console.log('Server stopped');
          resolve();
        });
      } else {
        resolve();
      }
    });
  }
}
```

## 🔌 WebSocket сервер

### WebSocket сервер:
```typescript
import WebSocket from 'ws';
import { WebSocketServer } from 'ws';

class WebSocketManager {
  private wss: WebSocketServer | null = null;
  private clients: Map<string, WebSocket> = new Map();
  private chatService: ChatService;

  constructor(chatService: ChatService) {
    this.chatService = chatService;
  }

  start(server: http.Server): void {
    this.wss = new WebSocketServer({ server });

    this.wss.on('connection', (ws: WebSocket, req) => {
      const clientId = this.generateClientId();
      this.clients.set(clientId, ws);

      console.log(`Client ${clientId} connected`);

      ws.on('message', async (data: Buffer) => {
        try {
          const message = JSON.parse(data.toString());
          await this.handleMessage(clientId, message);
        } catch (error) {
          this.sendError(ws, 'Invalid message format');
        }
      });

      ws.on('close', () => {
        console.log(`Client ${clientId} disconnected`);
        this.clients.delete(clientId);
      });

      ws.on('error', (error) => {
        console.error(`Client ${clientId} error:`, error);
        this.clients.delete(clientId);
      });

      // Отправка приветственного сообщения
      this.sendMessage(ws, {
        type: 'welcome',
        data: { message: 'Connected to AI Chat Server' }
      });
    });
  }

  private async handleMessage(clientId: string, message: any): Promise<void> {
    const ws = this.clients.get(clientId);
    if (!ws) return;

    try {
      switch (message.type) {
        case 'chat':
          await this.handleChatMessage(clientId, message.data);
          break;
        case 'ping':
          this.sendMessage(ws, { type: 'pong', data: {} });
          break;
        default:
          this.sendError(ws, `Unknown message type: ${message.type}`);
      }
    } catch (error) {
      this.sendError(ws, error.message);
    }
  }

  private async handleChatMessage(clientId: string, data: any): Promise<void> {
    const ws = this.clients.get(clientId);
    if (!ws) return;

    const { message, provider, model } = data;

    if (!message) {
      this.sendError(ws, 'Message is required');
      return;
    }

    try {
      // Отправка статуса "typing"
      this.sendMessage(ws, {
        type: 'typing',
        data: { isTyping: true }
      });

      // Получение ответа от AI
      const response = await this.chatService.sendMessage(message, provider, model);

      // Отправка ответа
      this.sendMessage(ws, {
        type: 'response',
        data: { response }
      });

      // Отправка статуса "typing" завершен
      this.sendMessage(ws, {
        type: 'typing',
        data: { isTyping: false }
      });

    } catch (error) {
      this.sendError(ws, error.message);
    }
  }

  private sendMessage(ws: WebSocket, message: any): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  private sendError(ws: WebSocket, error: string): void {
    this.sendMessage(ws, {
      type: 'error',
      data: { error }
    });
  }

  private generateClientId(): string {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  broadcast(message: any): void {
    this.clients.forEach((ws) => {
      this.sendMessage(ws, message);
    });
  }

  stop(): void {
    if (this.wss) {
      this.wss.close();
      this.clients.clear();
    }
  }
}
```

## 🎨 Frontend (React)

### Основной компонент:
```typescript
import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage, ChatInput, ModelSelector, ProviderSelector } from './components';

interface ChatState {
  messages: ChatMessage[];
  isTyping: boolean;
  currentProvider: string;
  currentModel: string;
  availableProviders: string[];
  availableModels: string[];
}

const ChatApp: React.FC = () => {
  const [state, setState] = useState<ChatState>({
    messages: [],
    isTyping: false,
    currentProvider: 'perplexity',
    currentModel: 'sonar-pro',
    availableProviders: [],
    availableModels: []
  });

  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Инициализация WebSocket соединения
    const ws = new WebSocket('ws://localhost:3000');
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('WebSocket connected');
    };

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      handleWebSocketMessage(message);
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    // Загрузка доступных провайдеров и моделей
    loadProviders();
    loadModels();

    return () => {
      ws.close();
    };
  }, []);

  const handleWebSocketMessage = (message: any) => {
    switch (message.type) {
      case 'response':
        setState(prev => ({
          ...prev,
          messages: [...prev.messages, {
            id: Date.now().toString(),
            text: message.data.response,
            sender: 'ai',
            timestamp: new Date()
          }],
          isTyping: false
        }));
        break;
      case 'typing':
        setState(prev => ({
          ...prev,
          isTyping: message.data.isTyping
        }));
        break;
      case 'error':
        console.error('Server error:', message.data.error);
        setState(prev => ({
          ...prev,
          isTyping: false
        }));
        break;
    }
  };

  const handleSendMessage = (text: string) => {
    if (!text.trim() || !wsRef.current) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      text,
      sender: 'user',
      timestamp: new Date()
    };

    setState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage]
    }));

    // Отправка сообщения через WebSocket
    wsRef.current.send(JSON.stringify({
      type: 'chat',
      data: {
        message: text,
        provider: state.currentProvider,
        model: state.currentModel
      }
    }));
  };

  const handleProviderChange = (provider: string) => {
    setState(prev => ({
      ...prev,
      currentProvider: provider
    }));
  };

  const handleModelChange = (model: string) => {
    setState(prev => ({
      ...prev,
      currentModel: model
    }));
  };

  const loadProviders = async () => {
    try {
      const response = await fetch('/api/providers');
      const data = await response.json();
      setState(prev => ({
        ...prev,
        availableProviders: data.providers
      }));
    } catch (error) {
      console.error('Failed to load providers:', error);
    }
  };

  const loadModels = async () => {
    try {
      const response = await fetch('/api/models');
      const data = await response.json();
      setState(prev => ({
        ...prev,
        availableModels: data.models
      }));
    } catch (error) {
      console.error('Failed to load models:', error);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.messages]);

  return (
    <div className="chat-app">
      <div className="chat-header">
        <h1>AI Chat</h1>
        <div className="controls">
          <ProviderSelector
            providers={state.availableProviders}
            currentProvider={state.currentProvider}
            onProviderChange={handleProviderChange}
          />
          <ModelSelector
            models={state.availableModels}
            currentModel={state.currentModel}
            onModelChange={handleModelChange}
          />
        </div>
      </div>
      
      <div className="chat-messages">
        {state.messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
          />
        ))}
        {state.isTyping && (
          <div className="typing-indicator">
            <span>AI is typing...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      
      <ChatInput
        onSendMessage={handleSendMessage}
        disabled={state.isTyping}
      />
    </div>
  );
};

export default ChatApp;
```

### Компоненты:
```typescript
// ChatMessage.tsx
interface ChatMessageProps {
  message: ChatMessage;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  return (
    <div className={`message ${message.sender}`}>
      <div className="message-content">
        <div className="message-text">{message.text}</div>
        <div className="message-time">
          {message.timestamp.toLocaleTimeString()}
        </div>
      </div>
    </div>
  );
};

// ChatInput.tsx
interface ChatInputProps {
  onSendMessage: (message: string) => void;
  disabled?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, disabled }) => {
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !disabled) {
      onSendMessage(message);
      setMessage('');
    }
  };

  return (
    <form className="chat-input" onSubmit={handleSubmit}>
      <input
        type="text"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Type your message..."
        disabled={disabled}
      />
      <button type="submit" disabled={disabled || !message.trim()}>
        Send
      </button>
    </form>
  );
};

// ProviderSelector.tsx
interface ProviderSelectorProps {
  providers: string[];
  currentProvider: string;
  onProviderChange: (provider: string) => void;
}

export const ProviderSelector: React.FC<ProviderSelectorProps> = ({
  providers,
  currentProvider,
  onProviderChange
}) => {
  return (
    <select
      value={currentProvider}
      onChange={(e) => onProviderChange(e.target.value)}
      className="provider-selector"
    >
      {providers.map((provider) => (
        <option key={provider} value={provider}>
          {provider}
        </option>
      ))}
    </select>
  );
};
```

## 🎨 CSS стили

### Основные стили:
```css
/* styles.css */
.chat-app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  max-width: 800px;
  margin: 0 auto;
  border: 1px solid #ddd;
  border-radius: 8px;
  overflow: hidden;
}

.chat-header {
  background: #f5f5f5;
  padding: 1rem;
  border-bottom: 1px solid #ddd;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chat-header h1 {
  margin: 0;
  color: #333;
}

.controls {
  display: flex;
  gap: 1rem;
}

.provider-selector,
.model-selector {
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: white;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.message {
  display: flex;
  margin-bottom: 1rem;
}

.message.user {
  justify-content: flex-end;
}

.message.ai {
  justify-content: flex-start;
}

.message-content {
  max-width: 70%;
  padding: 0.75rem 1rem;
  border-radius: 18px;
  word-wrap: break-word;
}

.message.user .message-content {
  background: #007bff;
  color: white;
}

.message.ai .message-content {
  background: #f1f3f4;
  color: #333;
}

.message-time {
  font-size: 0.75rem;
  opacity: 0.7;
  margin-top: 0.25rem;
}

.typing-indicator {
  display: flex;
  justify-content: flex-start;
  margin-bottom: 1rem;
}

.typing-indicator span {
  background: #f1f3f4;
  padding: 0.75rem 1rem;
  border-radius: 18px;
  color: #666;
  font-style: italic;
}

.chat-input {
  display: flex;
  padding: 1rem;
  border-top: 1px solid #ddd;
  background: white;
}

.chat-input input {
  flex: 1;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 20px;
  outline: none;
  margin-right: 0.5rem;
}

.chat-input input:focus {
  border-color: #007bff;
}

.chat-input button {
  padding: 0.75rem 1.5rem;
  background: #007bff;
  color: white;
  border: none;
  border-radius: 20px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.chat-input button:hover:not(:disabled) {
  background: #0056b3;
}

.chat-input button:disabled {
  background: #ccc;
  cursor: not-allowed;
}

/* Responsive design */
@media (max-width: 768px) {
  .chat-app {
    height: 100vh;
    border-radius: 0;
    border: none;
  }
  
  .chat-header {
    flex-direction: column;
    gap: 1rem;
  }
  
  .controls {
    width: 100%;
    justify-content: center;
  }
  
  .message-content {
    max-width: 85%;
  }
}
```

## 🧪 Тестирование

### Unit тесты:
```typescript
// WebServer.test.ts
describe('WebServer', () => {
  let server: WebServer;
  let mockChatService: jest.Mocked<ChatService>;

  beforeEach(() => {
    mockChatService = {
      sendMessage: jest.fn(),
      getHistory: jest.fn()
    } as any;

    server = new WebServer(3000);
    (server as any).chatService = mockChatService;
  });

  test('should start server successfully', async () => {
    await expect(server.start()).resolves.not.toThrow();
    await server.stop();
  });

  test('should handle chat message request', async () => {
    const mockResponse = 'Test response';
    mockChatService.sendMessage.mockResolvedValue(mockResponse);

    const response = await request(server.app)
      .post('/api/chat/message')
      .send({ message: 'Test message' })
      .expect(200);

    expect(response.body.response).toBe(mockResponse);
    expect(mockChatService.sendMessage).toHaveBeenCalledWith('Test message', undefined, undefined);
  });
});

// WebSocketManager.test.ts
describe('WebSocketManager', () => {
  let wsManager: WebSocketManager;
  let mockChatService: jest.Mocked<ChatService>;
  let mockServer: http.Server;

  beforeEach(() => {
    mockChatService = {
      sendMessage: jest.fn()
    } as any;

    wsManager = new WebSocketManager(mockChatService);
    mockServer = http.createServer();
  });

  test('should handle WebSocket connection', (done) => {
    wsManager.start(mockServer);
    
    const ws = new WebSocket('ws://localhost:3000');
    
    ws.on('open', () => {
      ws.send(JSON.stringify({
        type: 'chat',
        data: { message: 'Test message' }
      }));
    });

    ws.on('message', (data) => {
      const message = JSON.parse(data.toString());
      expect(message.type).toBe('response');
      ws.close();
      done();
    });
  });
});
```

### E2E тесты:
```typescript
// e2e.test.ts
describe('Chat App E2E', () => {
  let server: WebServer;
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    server = new WebServer(3000);
    await server.start();

    browser = await puppeteer.launch();
    page = await browser.newPage();
  });

  afterAll(async () => {
    await browser.close();
    await server.stop();
  });

  test('should send and receive messages', async () => {
    await page.goto('http://localhost:3000');
    
    // Ввод сообщения
    await page.type('input[type="text"]', 'Hello, AI!');
    await page.click('button[type="submit"]');
    
    // Ожидание ответа
    await page.waitForSelector('.message.ai', { timeout: 10000 });
    
    const messages = await page.$$eval('.message', (elements) => 
      elements.map(el => el.textContent)
    );
    
    expect(messages).toContain('Hello, AI!');
    expect(messages.some(msg => msg.includes('AI')));
  });
});
```

## 📊 Мониторинг

### Метрики сервера:
```typescript
class ServerMetrics {
  private metrics: Map<string, number> = new Map();
  private startTime: Date = new Date();

  recordRequest(method: string, path: string, statusCode: number, duration: number): void {
    const key = `${method}:${path}:${statusCode}`;
    const count = this.metrics.get(key) || 0;
    this.metrics.set(key, count + 1);

    // Запись времени ответа
    const durationKey = `${method}:${path}:duration`;
    const totalDuration = this.metrics.get(durationKey) || 0;
    this.metrics.set(durationKey, totalDuration + duration);
  }

  recordWebSocketConnection(): void {
    const count = this.metrics.get('websocket:connections') || 0;
    this.metrics.set('websocket:connections', count + 1);
  }

  recordWebSocketDisconnection(): void {
    const count = this.metrics.get('websocket:disconnections') || 0;
    this.metrics.set('websocket:disconnections', count + 1);
  }

  getMetrics(): Record<string, any> {
    const uptime = Date.now() - this.startTime.getTime();
    
    return {
      uptime: uptime,
      requests: Object.fromEntries(this.metrics),
      timestamp: new Date().toISOString()
    };
  }
}
```

### Health checks:
```typescript
class HealthChecker {
  async checkServerHealth(): Promise<HealthStatus> {
    try {
      // Проверка доступности сервера
      const response = await fetch('http://localhost:3000/api/health');
      if (!response.ok) {
        return { status: 'unhealthy', message: 'Server not responding' };
      }

      // Проверка WebSocket соединения
      const ws = new WebSocket('ws://localhost:3000');
      const wsHealthy = await new Promise<boolean>((resolve) => {
        ws.on('open', () => {
          ws.close();
          resolve(true);
        });
        ws.on('error', () => resolve(false));
        setTimeout(() => resolve(false), 5000);
      });

      if (!wsHealthy) {
        return { status: 'unhealthy', message: 'WebSocket not responding' };
      }

      return { status: 'healthy', message: 'All systems operational' };
    } catch (error) {
      return { status: 'unhealthy', message: error.message };
    }
  }
}
```

## 🔒 Безопасность

### Аутентификация:
```typescript
class AuthMiddleware {
  private apiKeys: Map<string, string> = new Map();

  constructor() {
    // Загрузка API ключей из конфигурации
    this.loadAPIKeys();
  }

  authenticate(req: express.Request, res: express.Response, next: express.NextFunction): void {
    const apiKey = req.headers['x-api-key'] as string;
    
    if (!apiKey) {
      return res.status(401).json({ error: 'API key required' });
    }

    if (!this.apiKeys.has(apiKey)) {
      return res.status(401).json({ error: 'Invalid API key' });
    }

    req.user = { apiKey };
    next();
  }

  private loadAPIKeys(): void {
    const keys = process.env.API_KEYS?.split(',') || [];
    keys.forEach(key => {
      this.apiKeys.set(key, 'active');
    });
  }
}
```

### Валидация входных данных:
```typescript
class ValidationMiddleware {
  validateChatMessage(req: express.Request, res: express.Response, next: express.NextFunction): void {
    const { message, provider, model } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required and must be a string' });
    }

    if (message.length > 1000) {
      return res.status(400).json({ error: 'Message too long' });
    }

    if (provider && typeof provider !== 'string') {
      return res.status(400).json({ error: 'Provider must be a string' });
    }

    if (model && typeof model !== 'string') {
      return res.status(400).json({ error: 'Model must be a string' });
    }

    next();
  }
}
```

## 🚀 Производительность

### Кэширование:
```typescript
class ResponseCache {
  private cache: Map<string, CachedResponse> = new Map();
  private ttl: number = 300000; // 5 minutes

  get(key: string): any | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.ttl) {
      return cached.data;
    }
    
    if (cached) {
      this.cache.delete(key);
    }
    
    return null;
  }

  set(key: string, data: any): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  generateKey(req: express.Request): string {
    const { message, provider, model } = req.body;
    return `chat:${provider}:${model}:${Buffer.from(message).toString('base64')}`;
  }
}
```

### Connection pooling:
```typescript
class ConnectionPool {
  private pools: Map<string, any> = new Map();

  getPool(provider: string): any {
    if (!this.pools.has(provider)) {
      this.pools.set(provider, this.createPool(provider));
    }
    return this.pools.get(provider);
  }

  private createPool(provider: string): any {
    // Создание пула соединений для провайдера
    return {
      max: 10,
      min: 2,
      acquireTimeoutMillis: 30000,
      createTimeoutMillis: 30000,
      destroyTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
      reapIntervalMillis: 1000,
      createRetryIntervalMillis: 200
    };
  }
}
```

## 🎯 Лучшие практики

### 1. Архитектура
- Разделяйте логику на слои (API, Service, Data)
- Используйте middleware для общей функциональности
- Реализуйте proper error handling
- Создавайте переиспользуемые компоненты

### 2. Безопасность
- Валидируйте все входные данные
- Используйте HTTPS в продакшене
- Реализуйте rate limiting
- Логируйте все подозрительные действия

### 3. Производительность
- Используйте кэширование для статических данных
- Оптимизируйте WebSocket соединения
- Реализуйте connection pooling
- Мониторьте использование ресурсов

### 4. Тестирование
- Покрывайте тестами все API endpoints
- Тестируйте WebSocket соединения
- Используйте E2E тесты для критических сценариев
- Автоматизируйте тестирование
