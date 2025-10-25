# Технологии для Day 3: Локальные LLM

## 🐳 Docker и Docker Compose

### Dockerfile для Ollama:
```dockerfile
FROM ollama/ollama:latest

# Установка дополнительных зависимостей
RUN apt-get update && apt-get install -y \
    curl \
    wget \
    && rm -rf /var/lib/apt/lists/*

# Копирование конфигурации
COPY ollama-config.json /etc/ollama/config.json

# Экспорт портов
EXPOSE 11434

# Запуск Ollama
CMD ["ollama", "serve"]
```

### Docker Compose конфигурация:
```yaml
version: '3.8'

services:
  ollama:
    build: .
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama
    environment:
      - OLLAMA_HOST=0.0.0.0
    restart: unless-stopped

  qwen:
    image: ollama/qwen:4b
    depends_on:
      - ollama
    ports:
      - "11435:11434"
    environment:
      - OLLAMA_HOST=ollama:11434

  mistral:
    image: ollama/mistral:7b
    depends_on:
      - ollama
    ports:
      - "11436:11434"
    environment:
      - OLLAMA_HOST=ollama:11434

volumes:
  ollama_data:
```

## 🌐 WebSocket клиент

### WebSocket соединение:
```typescript
import WebSocket from 'ws';

class OllamaWebSocketClient {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  constructor(
    private url: string,
    private onMessage: (data: any) => void,
    private onError: (error: Error) => void
  ) {}

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.url);
        
        this.ws.on('open', () => {
          console.log('WebSocket connected to Ollama');
          this.reconnectAttempts = 0;
          resolve();
        });

        this.ws.on('message', (data: Buffer) => {
          try {
            const parsed = JSON.parse(data.toString());
            this.onMessage(parsed);
          } catch (error) {
            this.onError(new Error('Failed to parse WebSocket message'));
          }
        });

        this.ws.on('error', (error) => {
          this.onError(error);
          reject(error);
        });

        this.ws.on('close', () => {
          console.log('WebSocket connection closed');
          this.handleReconnect();
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  private handleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.connect().catch(console.error);
      }, this.reconnectDelay * this.reconnectAttempts);
    }
  }

  send(data: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    } else {
      throw new Error('WebSocket is not connected');
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
```

### Ollama API клиент:
```typescript
interface OllamaRequest {
  model: string;
  prompt: string;
  stream?: boolean;
  options?: {
    temperature?: number;
    top_p?: number;
    max_tokens?: number;
  };
}

interface OllamaResponse {
  model: string;
  created_at: string;
  response: string;
  done: boolean;
  context?: number[];
  total_duration?: number;
  load_duration?: number;
  prompt_eval_count?: number;
  prompt_eval_duration?: number;
  eval_count?: number;
  eval_duration?: number;
}

class OllamaClient {
  private wsClient: OllamaWebSocketClient;
  private baseUrl: string;

  constructor(baseUrl: string = 'ws://localhost:11434') {
    this.baseUrl = baseUrl;
    this.wsClient = new OllamaWebSocketClient(
      baseUrl,
      this.handleMessage.bind(this),
      this.handleError.bind(this)
    );
  }

  async connect(): Promise<void> {
    await this.wsClient.connect();
  }

  async generate(prompt: string, model: string = 'qwen:4b'): Promise<string> {
    return new Promise((resolve, reject) => {
      const request: OllamaRequest = {
        model,
        prompt,
        stream: false,
        options: {
          temperature: 0.7,
          max_tokens: 150
        }
      };

      this.wsClient.send(request);
      
      // Обработка ответа
      this.pendingRequests.set(request.model, { resolve, reject });
    });
  }

  private pendingRequests = new Map<string, { resolve: (value: string) => void; reject: (error: Error) => void }>();

  private handleMessage(data: OllamaResponse): void {
    const pending = this.pendingRequests.get(data.model);
    if (pending) {
      if (data.done) {
        pending.resolve(data.response);
        this.pendingRequests.delete(data.model);
      }
    }
  }

  private handleError(error: Error): void {
    console.error('Ollama WebSocket error:', error);
    // Отклонить все ожидающие запросы
    this.pendingRequests.forEach(({ reject }) => reject(error));
    this.pendingRequests.clear();
  }

  disconnect(): void {
    this.wsClient.disconnect();
  }
}
```

## 🔧 HTTP клиент для Ollama

### REST API клиент:
```typescript
class OllamaHTTPClient {
  private baseUrl: string;
  private httpClient: AxiosInstance;

  constructor(baseUrl: string = 'http://localhost:11434') {
    this.baseUrl = baseUrl;
    this.httpClient = axios.create({
      baseURL: baseUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  async generate(prompt: string, model: string = 'qwen:4b'): Promise<string> {
    try {
      const response = await this.httpClient.post('/api/generate', {
        model,
        prompt,
        stream: false,
        options: {
          temperature: 0.7,
          max_tokens: 150
        }
      });

      return response.data.response;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`Ollama API Error: ${error.response?.data?.error || error.message}`);
      }
      throw new Error('Unknown Ollama error');
    }
  }

  async listModels(): Promise<string[]> {
    try {
      const response = await this.httpClient.get('/api/tags');
      return response.data.models.map((model: any) => model.name);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`Failed to list models: ${error.response?.data?.error || error.message}`);
      }
      throw new Error('Failed to list models');
    }
  }

  async pullModel(modelName: string): Promise<void> {
    try {
      await this.httpClient.post('/api/pull', { name: modelName });
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`Failed to pull model: ${error.response?.data?.error || error.message}`);
      }
      throw new Error('Failed to pull model');
    }
  }
}
```

## 🏗️ Локальный провайдер

### Базовый интерфейс:
```typescript
interface LocalLLMProvider extends AIProvider {
  model: string;
  isModelLoaded(): Promise<boolean>;
  loadModel(): Promise<void>;
  unloadModel(): Promise<void>;
  getModelInfo(): Promise<ModelInfo>;
}

interface ModelInfo {
  name: string;
  size: number;
  quantization: string;
  family: string;
  format: string;
  parameters: string;
  size_gigabytes: number;
  digest: string;
  details: {
    parent_model: string;
    format: string;
    family: string;
    families: string[];
    parameter_size: string;
    quantization_level: string;
  };
}
```

### Ollama провайдер:
```typescript
class OllamaProvider implements LocalLLMProvider {
  name = 'ollama';
  model: string;
  private client: OllamaHTTPClient;
  private isConnected = false;

  constructor(model: string = 'qwen:4b', baseUrl: string = 'http://localhost:11434') {
    this.model = model;
    this.client = new OllamaHTTPClient(baseUrl);
  }

  async initialize(): Promise<void> {
    try {
      await this.client.listModels();
      this.isConnected = true;
    } catch (error) {
      throw new Error(`Failed to connect to Ollama: ${error.message}`);
    }
  }

  async sendMessage(message: string): Promise<string> {
    if (!this.isConnected) {
      throw new Error('Ollama provider not initialized');
    }

    try {
      return await this.client.generate(message, this.model);
    } catch (error) {
      throw new Error(`Ollama generation failed: ${error.message}`);
    }
  }

  isAvailable(): boolean {
    return this.isConnected;
  }

  async isModelLoaded(): Promise<boolean> {
    try {
      const models = await this.client.listModels();
      return models.includes(this.model);
    } catch (error) {
      return false;
    }
  }

  async loadModel(): Promise<void> {
    if (await this.isModelLoaded()) {
      return;
    }

    try {
      await this.client.pullModel(this.model);
    } catch (error) {
      throw new Error(`Failed to load model ${this.model}: ${error.message}`);
    }
  }

  async unloadModel(): Promise<void> {
    // Ollama не поддерживает явную выгрузку моделей
    // Модели выгружаются автоматически при неиспользовании
  }

  async getModelInfo(): Promise<ModelInfo> {
    try {
      const models = await this.client.listModels();
      const model = models.find(m => m.name === this.model);
      if (!model) {
        throw new Error(`Model ${this.model} not found`);
      }
      return model;
    } catch (error) {
      throw new Error(`Failed to get model info: ${error.message}`);
    }
  }
}
```

## 🔄 Менеджер локальных моделей

### Управление моделями:
```typescript
class LocalModelManager {
  private providers: Map<string, LocalLLMProvider> = new Map();
  private currentProvider: string | null = null;

  registerProvider(provider: LocalLLMProvider): void {
    this.providers.set(provider.name, provider);
  }

  async switchProvider(name: string): Promise<boolean> {
    const provider = this.providers.get(name);
    if (!provider) {
      return false;
    }

    try {
      await provider.initialize();
      this.currentProvider = name;
      return true;
    } catch (error) {
      console.error(`Failed to switch to provider ${name}:`, error);
      return false;
    }
  }

  getCurrentProvider(): LocalLLMProvider | null {
    if (!this.currentProvider) {
      return null;
    }
    return this.providers.get(this.currentProvider) || null;
  }

  async getAvailableProviders(): Promise<string[]> {
    const available: string[] = [];
    
    for (const [name, provider] of this.providers) {
      try {
        await provider.initialize();
        available.push(name);
      } catch (error) {
        console.warn(`Provider ${name} is not available:`, error.message);
      }
    }
    
    return available;
  }

  async loadModel(providerName: string, modelName: string): Promise<void> {
    const provider = this.providers.get(providerName);
    if (!provider) {
      throw new Error(`Provider ${providerName} not found`);
    }

    provider.model = modelName;
    await provider.loadModel();
  }

  async unloadModel(providerName: string): Promise<void> {
    const provider = this.providers.get(providerName);
    if (!provider) {
      throw new Error(`Provider ${providerName} not found`);
    }

    await provider.unloadModel();
  }
}
```

## 🐳 Docker управление

### Docker Compose менеджер:
```typescript
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

class DockerManager {
  private composeFile: string;

  constructor(composeFile: string = 'docker-compose.yml') {
    this.composeFile = composeFile;
  }

  async startServices(): Promise<void> {
    try {
      await execAsync(`docker-compose -f ${this.composeFile} up -d`);
      console.log('Docker services started');
    } catch (error) {
      throw new Error(`Failed to start Docker services: ${error.message}`);
    }
  }

  async stopServices(): Promise<void> {
    try {
      await execAsync(`docker-compose -f ${this.composeFile} down`);
      console.log('Docker services stopped');
    } catch (error) {
      throw new Error(`Failed to stop Docker services: ${error.message}`);
    }
  }

  async restartServices(): Promise<void> {
    await this.stopServices();
    await this.startServices();
  }

  async getServiceStatus(): Promise<Record<string, string>> {
    try {
      const { stdout } = await execAsync(`docker-compose -f ${this.composeFile} ps --format json`);
      const services = JSON.parse(stdout);
      
      const status: Record<string, string> = {};
      services.forEach((service: any) => {
        status[service.Name] = service.State;
      });
      
      return status;
    } catch (error) {
      throw new Error(`Failed to get service status: ${error.message}`);
    }
  }

  async pullImages(): Promise<void> {
    try {
      await execAsync(`docker-compose -f ${this.composeFile} pull`);
      console.log('Docker images pulled');
    } catch (error) {
      throw new Error(`Failed to pull Docker images: ${error.message}`);
    }
  }
}
```

## 🔧 Конфигурация

### Конфигурация моделей:
```typescript
interface ModelConfig {
  name: string;
  displayName: string;
  description: string;
  size: string;
  requirements: {
    minMemory: number; // GB
    minCpu: number; // cores
  };
  parameters: {
    temperature: number;
    maxTokens: number;
    topP: number;
  };
}

interface LocalLLMConfig {
  ollama: {
    baseUrl: string;
    models: ModelConfig[];
  };
  docker: {
    composeFile: string;
    autoStart: boolean;
  };
  fallback: {
    enabled: boolean;
    provider: string;
  };
}

const defaultConfig: LocalLLMConfig = {
  ollama: {
    baseUrl: 'http://localhost:11434',
    models: [
      {
        name: 'qwen:4b',
        displayName: 'Qwen 4B',
        description: 'Легкая модель для быстрых ответов',
        size: '2.3GB',
        requirements: { minMemory: 4, minCpu: 2 },
        parameters: { temperature: 0.7, maxTokens: 150, topP: 0.9 }
      },
      {
        name: 'mistral:7b',
        displayName: 'Mistral 7B',
        description: 'Балансированная модель',
        size: '4.1GB',
        requirements: { minMemory: 8, minCpu: 4 },
        parameters: { temperature: 0.7, maxTokens: 150, topP: 0.9 }
      }
    ]
  },
  docker: {
    composeFile: 'docker-compose.yml',
    autoStart: true
  },
  fallback: {
    enabled: true,
    provider: 'perplexity'
  }
};
```

## 🧪 Тестирование

### Unit тесты:
```typescript
describe('OllamaProvider', () => {
  let provider: OllamaProvider;
  let mockClient: jest.Mocked<OllamaHTTPClient>;

  beforeEach(() => {
    mockClient = {
      generate: jest.fn(),
      listModels: jest.fn(),
      pullModel: jest.fn()
    } as any;

    provider = new OllamaProvider('qwen:4b');
    // Inject mock client
    (provider as any).client = mockClient;
  });

  test('should generate response successfully', async () => {
    mockClient.generate.mockResolvedValue('Test response');
    
    const result = await provider.sendMessage('Test message');
    
    expect(result).toBe('Test response');
    expect(mockClient.generate).toHaveBeenCalledWith('Test message', 'qwen:4b');
  });

  test('should handle generation errors', async () => {
    mockClient.generate.mockRejectedValue(new Error('Generation failed'));
    
    await expect(provider.sendMessage('Test message')).rejects.toThrow('Ollama generation failed');
  });

  test('should check if model is loaded', async () => {
    mockClient.listModels.mockResolvedValue(['qwen:4b', 'mistral:7b']);
    
    const isLoaded = await provider.isModelLoaded();
    
    expect(isLoaded).toBe(true);
  });
});
```

### Интеграционные тесты:
```typescript
describe('LocalModelManager Integration', () => {
  let manager: LocalModelManager;
  let ollamaProvider: OllamaProvider;

  beforeEach(() => {
    manager = new LocalModelManager();
    ollamaProvider = new OllamaProvider('qwen:4b');
    manager.registerProvider(ollamaProvider);
  });

  test('should switch providers successfully', async () => {
    const result = await manager.switchProvider('ollama');
    expect(result).toBe(true);
    expect(manager.getCurrentProvider()).toBe(ollamaProvider);
  });

  test('should return available providers', async () => {
    const available = await manager.getAvailableProviders();
    expect(available).toContain('ollama');
  });
});
```

## 📊 Мониторинг

### Мониторинг моделей:
```typescript
class ModelMonitor {
  private metrics: Map<string, ModelMetrics> = new Map();

  recordRequest(providerName: string, modelName: string, duration: number, success: boolean): void {
    const key = `${providerName}:${modelName}`;
    const metric = this.metrics.get(key) || {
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
    this.metrics.set(key, metric);
  }

  getMetrics(providerName: string, modelName: string): ModelMetrics | undefined {
    return this.metrics.get(`${providerName}:${modelName}`);
  }

  getAllMetrics(): Map<string, ModelMetrics> {
    return new Map(this.metrics);
  }
}
```

### Health checks:
```typescript
class LocalLLMHealthChecker {
  async checkProvider(provider: LocalLLMProvider): Promise<HealthStatus> {
    try {
      const isAvailable = provider.isAvailable();
      if (!isAvailable) {
        return { status: 'unhealthy', message: 'Provider not available' };
      }

      const isModelLoaded = await provider.isModelLoaded();
      if (!isModelLoaded) {
        return { status: 'unhealthy', message: 'Model not loaded' };
      }

      // Тестовый запрос
      const response = await provider.sendMessage('health check');
      if (!response || response.length === 0) {
        return { status: 'unhealthy', message: 'Empty response' };
      }

      return { status: 'healthy', message: 'All checks passed' };
    } catch (error) {
      return { status: 'unhealthy', message: error.message };
    }
  }
}
```

## 🚀 Производительность

### Кэширование ответов:
```typescript
class LocalLLMCache {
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

  clear(): void {
    this.cache.clear();
  }
}
```

### Batch processing:
```typescript
class BatchProcessor {
  private batch: string[] = [];
  private batchSize: number;
  private batchTimeout: number;
  private timeoutId: NodeJS.Timeout | null = null;

  constructor(batchSize: number = 5, batchTimeout: number = 1000) {
    this.batchSize = batchSize;
    this.batchTimeout = batchTimeout;
  }

  async process(message: string, processor: (messages: string[]) => Promise<string[]>): Promise<string> {
    return new Promise((resolve, reject) => {
      this.batch.push(message);
      
      if (this.batch.length >= this.batchSize) {
        this.processBatch(processor).then(resolve).catch(reject);
      } else {
        this.scheduleBatch(processor, resolve, reject);
      }
    });
  }

  private scheduleBatch(processor: (messages: string[]) => Promise<string[]>, resolve: (value: string) => void, reject: (error: Error) => void): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }
    
    this.timeoutId = setTimeout(() => {
      this.processBatch(processor).then(resolve).catch(reject);
    }, this.batchTimeout);
  }

  private async processBatch(processor: (messages: string[]) => Promise<string[]>): Promise<string> {
    const messages = [...this.batch];
    this.batch = [];
    
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    
    const responses = await processor(messages);
    return responses[0]; // Возвращаем первый ответ
  }
}
```

## 🎯 Лучшие практики

### 1. Управление ресурсами
- Всегда проверяйте доступность моделей перед использованием
- Реализуйте graceful shutdown для WebSocket соединений
- Мониторьте использование памяти и CPU
- Реализуйте автоматическую выгрузку неиспользуемых моделей

### 2. Обработка ошибок
- Обрабатывайте сетевые ошибки и таймауты
- Реализуйте retry логику для временных сбоев
- Логируйте ошибки с контекстом
- Предоставляйте fallback на облачные провайдеры

### 3. Производительность
- Используйте кэширование для повторяющихся запросов
- Реализуйте batch processing для множественных запросов
- Мониторьте время ответа и пропускную способность
- Оптимизируйте размеры моделей для ваших нужд

### 4. Безопасность
- Изолируйте Docker контейнеры
- Используйте read-only файловые системы
- Ограничьте сетевой доступ
- Регулярно обновляйте базовые образы
