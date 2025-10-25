# Day 02: Технологии - JSON-ответы и переключение API

## 🔄 Паттерн Strategy

### Концепция:
Strategy - поведенческий паттерн, который определяет семейство алгоритмов, инкапсулирует каждый из них и делает их взаимозаменяемыми.

### Реализация в TypeScript:
```typescript
interface AIProvider {
  name: string;
  sendMessage(message: string): Promise<string>;
  isAvailable(): boolean;
}

class PerplexityProvider implements AIProvider {
  name = 'perplexity';
  
  async sendMessage(message: string): Promise<string> {
    // Реализация Perplexity API
  }
  
  isAvailable(): boolean {
    return !!process.env.PERPLEXITY_API_KEY;
  }
}

class ChadGPTProvider implements AIProvider {
  name = 'chadgpt';
  
  async sendMessage(message: string): Promise<string> {
    // Реализация ChadGPT API
  }
  
  isAvailable(): boolean {
    return !!process.env.CHADGPT_API_KEY;
  }
}
```

### Provider Factory:
```typescript
class ApiProviderFactory {
  private providers: Map<string, AIProvider> = new Map();
  
  constructor() {
    this.providers.set('perplexity', new PerplexityProvider());
    this.providers.set('chadgpt', new ChadGPTProvider());
  }
  
  getProvider(name: string): AIProvider | null {
    return this.providers.get(name) || null;
  }
  
  getAvailableProviders(): AIProvider[] {
    return Array.from(this.providers.values())
      .filter(provider => provider.isAvailable());
  }
}
```

## 📦 JSON Processing

### Стандартная библиотека JSON:
```typescript
interface ChatResponse {
  response: string;
  api: string;
  timestamp: string;
  model: string;
}

class JsonProcessor {
  static formatResponse(
    response: string, 
    api: string, 
    model: string
  ): string {
    const chatResponse: ChatResponse = {
      response,
      api,
      timestamp: new Date().toISOString(),
      model
    };
    
    return JSON.stringify(chatResponse, null, 2);
  }
  
  static parseResponse(jsonString: string): ChatResponse {
    return JSON.parse(jsonString);
  }
}
```

### JSON Configuration:
```typescript
interface JsonConfig {
  enabled: boolean;
  prettyPrint: boolean;
  includeMetadata: boolean;
}

class JsonConfiguration {
  private config: JsonConfig;
  
  constructor() {
    this.config = {
      enabled: false,
      prettyPrint: true,
      includeMetadata: true
    };
  }
  
  enable(): void {
    this.config.enabled = true;
  }
  
  disable(): void {
    this.config.enabled = false;
  }
  
  isEnabled(): boolean {
    return this.config.enabled;
  }
  
  getConfig(): JsonConfig {
    return { ...this.config };
  }
}
```

## ⚙️ Configuration Management

### Dotenv Configuration:
```typescript
import dotenv from 'dotenv';

class ConfigurationManager {
  private config: Record<string, string> = {};
  
  constructor() {
    this.loadEnvironmentVariables();
  }
  
  private loadEnvironmentVariables(): void {
    dotenv.config();
    this.config = process.env as Record<string, string>;
  }
  
  get(key: string): string | undefined {
    return this.config[key];
  }
  
  getRequired(key: string): string {
    const value = this.config[key];
    if (!value) {
      throw new Error(`Required environment variable ${key} is not set`);
    }
    return value;
  }
  
  has(key: string): boolean {
    return key in this.config;
  }
}
```

### API Configuration:
```typescript
interface ApiConfig {
  name: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  timeout: number;
  enabled: boolean;
}

class ApiConfiguration {
  private configs: Map<string, ApiConfig> = new Map();
  
  constructor() {
    this.loadConfigurations();
  }
  
  private loadConfigurations(): void {
    // Perplexity configuration
    this.configs.set('perplexity', {
      name: 'perplexity',
      apiKey: process.env.PERPLEXITY_API_KEY || '',
      baseUrl: 'https://api.perplexity.ai',
      model: 'sonar-pro',
      timeout: 30000,
      enabled: !!process.env.PERPLEXITY_API_KEY
    });
    
    // ChadGPT configuration
    this.configs.set('chadgpt', {
      name: 'chadgpt',
      apiKey: process.env.CHADGPT_API_KEY || '',
      baseUrl: 'https://api.chadgpt.ai',
      model: 'gpt-4',
      timeout: 30000,
      enabled: !!process.env.CHADGPT_API_KEY
    });
  }
  
  getConfig(name: string): ApiConfig | null {
    return this.configs.get(name) || null;
  }
  
  getEnabledConfigs(): ApiConfig[] {
    return Array.from(this.configs.values())
      .filter(config => config.enabled);
  }
}
```

## 🔄 API Switching

### Provider Manager:
```typescript
class ProviderManager {
  private currentProvider: AIProvider | null = null;
  private factory: ApiProviderFactory;
  private config: ApiConfiguration;
  
  constructor() {
    this.factory = new ApiProviderFactory();
    this.config = new ApiConfiguration();
  }
  
  async switchProvider(name: string): Promise<boolean> {
    const provider = this.factory.getProvider(name);
    if (!provider) {
      return false;
    }
    
    if (!provider.isAvailable()) {
      return false;
    }
    
    this.currentProvider = provider;
    return true;
  }
  
  getCurrentProvider(): AIProvider | null {
    return this.currentProvider;
  }
  
  async sendMessage(message: string): Promise<string> {
    if (!this.currentProvider) {
      throw new Error('No provider selected');
    }
    
    return await this.currentProvider.sendMessage(message);
  }
}
```

### Fallback Mechanism:
```typescript
class FallbackManager {
  private providers: AIProvider[];
  private currentIndex: number = 0;
  
  constructor(providers: AIProvider[]) {
    this.providers = providers;
  }
  
  async sendMessageWithFallback(message: string): Promise<string> {
    for (let i = 0; i < this.providers.length; i++) {
      try {
        const provider = this.providers[this.currentIndex];
        if (provider.isAvailable()) {
          const response = await provider.sendMessage(message);
          return response;
        }
      } catch (error) {
        console.error(`Provider ${this.providers[this.currentIndex].name} failed:`, error);
        this.currentIndex = (this.currentIndex + 1) % this.providers.length;
      }
    }
    
    throw new Error('All providers failed');
  }
}
```

## 🎨 Terminal UI

### Command Handler:
```typescript
class CommandHandler {
  private providerManager: ProviderManager;
  private jsonConfig: JsonConfiguration;
  
  constructor() {
    this.providerManager = new ProviderManager();
    this.jsonConfig = new JsonConfiguration();
  }
  
  async handleCommand(command: string): Promise<string> {
    const [cmd, ...args] = command.split(' ');
    
    switch (cmd) {
      case '/api':
        return await this.handleApiCommand(args[0]);
      case '/json':
        return this.handleJsonCommand(args[0]);
      case '/stats':
        return this.handleStatsCommand();
      case '/help':
        return this.handleHelpCommand();
      default:
        return 'Неизвестная команда. Используйте /help для списка команд.';
    }
  }
  
  private async handleApiCommand(providerName: string): Promise<string> {
    if (!providerName) {
      return 'Укажите провайдера: /api <perplexity|chadgpt>';
    }
    
    const success = await this.providerManager.switchProvider(providerName);
    if (success) {
      return `Переключился на ${providerName}. Темная сторона силы готова к обучению.`;
    } else {
      return `Не удалось переключиться на ${providerName}. Проверьте конфигурацию.`;
    }
  }
  
  private handleJsonCommand(mode: string): string {
    if (mode === 'on') {
      this.jsonConfig.enable();
      return 'JSON режим включен. Ответы будут структурированными.';
    } else if (mode === 'off') {
      this.jsonConfig.disable();
      return 'JSON режим отключен. Возвращаемся к обычному формату.';
    } else {
      return 'Используйте: /json <on|off>';
    }
  }
}
```

## 🧪 Testing

### Unit Tests:
```typescript
describe('ProviderManager', () => {
  let providerManager: ProviderManager;
  
  beforeEach(() => {
    providerManager = new ProviderManager();
  });
  
  test('should switch to valid provider', async () => {
    const result = await providerManager.switchProvider('perplexity');
    expect(result).toBe(true);
  });
  
  test('should not switch to invalid provider', async () => {
    const result = await providerManager.switchProvider('invalid');
    expect(result).toBe(false);
  });
});
```

### Integration Tests:
```typescript
describe('API Integration', () => {
  test('should send message through provider', async () => {
    const providerManager = new ProviderManager();
    await providerManager.switchProvider('perplexity');
    
    const response = await providerManager.sendMessage('Hello');
    expect(response).toBeDefined();
  });
});
```

## 📚 Полезные ресурсы

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Strategy Pattern](https://refactoring.guru/design-patterns/strategy)
- [Dotenv Documentation](https://github.com/motdotla/dotenv)
- [Node.js JSON](https://nodejs.org/api/json.html)
- [TypeScript Interfaces](https://www.typescriptlang.org/docs/handbook/2/objects.html)