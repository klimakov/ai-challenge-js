# Day 02: Обучение - JSON-ответы и переключение API

## 🎯 Цель обучения

Научиться создавать гибкую архитектуру для работы с различными AI провайдерами, используя паттерн Strategy и современные TypeScript практики.

## 📚 Основные концепции

### 1. Паттерн Strategy

**Что это:** Поведенческий паттерн проектирования, который определяет семейство алгоритмов, инкапсулирует каждый из них и делает их взаимозаменяемыми.

**Преимущества:**
- Легкое добавление новых алгоритмов
- Избежание условных операторов
- Соблюдение принципа открытости/закрытости
- Упрощение тестирования

**Пример использования:**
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
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.PERPLEXITY_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'sonar-pro',
        messages: [{ role: 'user', content: message }]
      })
    });
    
    const data = await response.json();
    return data.choices[0].message.content;
  }
  
  isAvailable(): boolean {
    return !!process.env.PERPLEXITY_API_KEY;
  }
}
```

### 2. JSON Processing

**Что это:** Обработка данных в формате JSON для структурированного обмена информацией.

**Основные операции:**
- Сериализация (объект → JSON строка)
- Десериализация (JSON строка → объект)
- Валидация структуры
- Форматирование для читаемости

**Примеры:**
```typescript
interface ChatResponse {
  response: string;
  api: string;
  timestamp: string;
  model: string;
}

// Сериализация
const response: ChatResponse = {
  response: "Привет, ученик!",
  api: "perplexity",
  timestamp: new Date().toISOString(),
  model: "sonar-pro"
};

const jsonString = JSON.stringify(response, null, 2);
console.log(jsonString);

// Десериализация
const parsedResponse = JSON.parse(jsonString) as ChatResponse;
console.log(parsedResponse.response);
```

### 3. Configuration Management

**Что это:** Управление конфигурацией приложения через переменные окружения и конфигурационные файлы.

**Основные принципы:**
- Разделение конфигурации и кода
- Безопасное хранение секретов
- Разные конфигурации для разных сред
- Валидация конфигурации

**Пример с dotenv:**
```typescript
import dotenv from 'dotenv';

// Загрузка переменных окружения
dotenv.config();

class ConfigurationManager {
  private config: Record<string, string> = {};
  
  constructor() {
    this.loadEnvironmentVariables();
  }
  
  private loadEnvironmentVariables(): void {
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
}
```

## 🔧 Практические примеры

### 1. Создание Provider Factory

**Цель:** Создать фабрику для управления различными AI провайдерами.

```typescript
class ApiProviderFactory {
  private providers: Map<string, AIProvider> = new Map();
  
  constructor() {
    this.initializeProviders();
  }
  
  private initializeProviders(): void {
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
  
  getAllProviders(): AIProvider[] {
    return Array.from(this.providers.values());
  }
}
```

### 2. Реализация Provider Manager

**Цель:** Создать менеджер для переключения между провайдерами.

```typescript
class ProviderManager {
  private currentProvider: AIProvider | null = null;
  private factory: ApiProviderFactory;
  
  constructor() {
    this.factory = new ApiProviderFactory();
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

### 3. JSON Configuration

**Цель:** Создать систему управления JSON режимом.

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
  
  formatResponse(response: string, api: string, model: string): string {
    if (!this.config.enabled) {
      return response;
    }
    
    const chatResponse: ChatResponse = {
      response,
      api,
      timestamp: new Date().toISOString(),
      model
    };
    
    return this.config.prettyPrint 
      ? JSON.stringify(chatResponse, null, 2)
      : JSON.stringify(chatResponse);
  }
}
```

## 🎨 Terminal UI

### 1. Command Handler

**Цель:** Создать обработчик команд для терминального интерфейса.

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

### 2. Main Application

**Цель:** Создать основное приложение, объединяющее все компоненты.

```typescript
class TerminalChatApp {
  private commandHandler: CommandHandler;
  private providerManager: ProviderManager;
  private jsonConfig: JsonConfiguration;
  
  constructor() {
    this.commandHandler = new CommandHandler();
    this.providerManager = new ProviderManager();
    this.jsonConfig = new JsonConfiguration();
  }
  
  async start(): Promise<void> {
    console.log('👑 Император: Добро пожаловать, ученик. Выберите источник мудрости.');
    
    // Инициализация по умолчанию
    await this.providerManager.switchProvider('perplexity');
    
    // Основной цикл приложения
    this.startMainLoop();
  }
  
  private startMainLoop(): void {
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    rl.on('line', async (input: string) => {
      if (input.startsWith('/')) {
        const response = await this.commandHandler.handleCommand(input);
        console.log(`👑 Император: ${response}`);
      } else {
        await this.handleUserMessage(input);
      }
    });
  }
  
  private async handleUserMessage(message: string): Promise<void> {
    try {
      const response = await this.providerManager.sendMessage(message);
      const formattedResponse = this.jsonConfig.formatResponse(
        response,
        this.providerManager.getCurrentProvider()?.name || 'unknown',
        'sonar-pro'
      );
      
      console.log(`👑 Император: ${formattedResponse}`);
    } catch (error) {
      console.error('Ошибка при отправке сообщения:', error);
    }
  }
}
```

## 🧪 Тестирование

### 1. Unit Tests

**Цель:** Создать unit тесты для всех компонентов.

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
  
  test('should get current provider', async () => {
    await providerManager.switchProvider('perplexity');
    const current = providerManager.getCurrentProvider();
    expect(current?.name).toBe('perplexity');
  });
});
```

### 2. Integration Tests

**Цель:** Создать интеграционные тесты для проверки взаимодействия компонентов.

```typescript
describe('API Integration', () => {
  test('should send message through provider', async () => {
    const providerManager = new ProviderManager();
    await providerManager.switchProvider('perplexity');
    
    const response = await providerManager.sendMessage('Hello');
    expect(response).toBeDefined();
    expect(typeof response).toBe('string');
  });
  
  test('should handle provider errors gracefully', async () => {
    const providerManager = new ProviderManager();
    await providerManager.switchProvider('invalid');
    
    await expect(providerManager.sendMessage('Hello'))
      .rejects.toThrow('No provider selected');
  });
});
```

## 🎯 Лучшие практики

### 1. Архитектура
- Используйте интерфейсы для определения контрактов
- Применяйте паттерн Strategy для переключения алгоритмов
- Разделяйте ответственность между компонентами
- Используйте dependency injection

### 2. Обработка ошибок
- Всегда обрабатывайте ошибки асинхронных операций
- Предоставляйте понятные сообщения об ошибках
- Реализуйте fallback механизмы
- Логируйте ошибки для отладки

### 3. Конфигурация
- Используйте переменные окружения для секретов
- Валидируйте конфигурацию при запуске
- Предоставляйте значения по умолчанию
- Документируйте все конфигурационные параметры

### 4. Тестирование
- Покрывайте тестами все публичные методы
- Используйте моки для внешних зависимостей
- Тестируйте как успешные, так и ошибочные сценарии
- Поддерживайте тесты в актуальном состоянии

## 🔄 Следующие шаги

1. **Реализуйте базовую структуру** с интерфейсами и классами
2. **Добавьте конфигурацию** через переменные окружения
3. **Создайте провайдеров** для разных AI API
4. **Реализуйте переключение** между провайдерами
5. **Добавьте JSON режим** для структурированных ответов
6. **Создайте тесты** для всех компонентов
7. **Оптимизируйте производительность** и обработку ошибок

Помните: хорошая архитектура - это основа для масштабируемого и поддерживаемого кода. Инвестируйте время в правильное проектирование, и это окупится в будущем.