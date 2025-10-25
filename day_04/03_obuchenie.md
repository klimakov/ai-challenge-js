# Day 04: Обучение - Плагинная архитектура

## 🎯 Цель обучения

Научиться создавать расширяемую архитектуру приложений с помощью плагинной системы, используя современные паттерны проектирования и TypeScript.

## 📚 Основные концепции

### 1. Плагинная архитектура

**Что это:** Архитектурный паттерн, который позволяет расширять функциональность приложения без изменения основного кода.

**Преимущества:**
- Модульность и расширяемость
- Независимая разработка компонентов
- Легкое добавление новых функций
- Изоляция функциональности

**Недостатки:**
- Сложность управления зависимостями
- Потенциальные проблемы с безопасностью
- Сложность отладки
- Управление версиями

### 2. Dependency Injection

**Что это:** Паттерн, при котором объекты получают свои зависимости извне, а не создают их самостоятельно.

**Зачем:** Делает код более тестируемым, гибким и модульным.

**Пример:**
```typescript
// Плохо - жесткая зависимость
class Plugin {
  private logger = new ConsoleLogger();
}

// Хорошо - инжекция зависимости
class Plugin {
  constructor(private logger: Logger) {}
}
```

### 3. Event-driven архитектура

**Что это:** Архитектурный паттерн, основанный на обмене событиями между компонентами.

**Зачем:** Обеспечивает слабую связанность между компонентами.

**Пример:**
```typescript
// Компонент A генерирует событие
eventBus.emit('user-login', { userId: 123 });

// Компонент B реагирует на событие
eventBus.on('user-login', (data) => {
  console.log(`User ${data.userId} logged in`);
});
```

## 🔌 Плагинная система

### 1. Базовый интерфейс плагина

**Обязательные методы:**
- `initialize()` - инициализация плагина
- `destroy()` - очистка ресурсов
- `isEnabled()` - проверка состояния

**Опциональные методы:**
- `test()` - тестирование функциональности
- `configure()` - настройка плагина
- `getInfo()` - получение информации

### 2. Жизненный цикл плагина

```
1. Загрузка → 2. Инициализация → 3. Активация → 4. Работа → 5. Деактивация → 6. Выгрузка
```

**Этапы:**
1. **Загрузка:** Чтение файла плагина
2. **Инициализация:** Вызов `initialize()`
3. **Активация:** Включение функциональности
4. **Работа:** Выполнение задач
5. **Деактивация:** Отключение функциональности
6. **Выгрузка:** Очистка ресурсов

### 3. Управление зависимостями

```typescript
interface PluginDependency {
  name: string;
  version: string;
  required: boolean;
}

class DependencyResolver {
  resolveDependencies(plugin: Plugin): Plugin[] {
    const resolved: Plugin[] = [];
    const visited = new Set<string>();
    
    this.resolveDependency(plugin, resolved, visited);
    return resolved;
  }
  
  private resolveDependency(plugin: Plugin, resolved: Plugin[], visited: Set<string>): void {
    if (visited.has(plugin.name)) {
      return;
    }
    
    visited.add(plugin.name);
    
    if (plugin.dependencies) {
      for (const dep of plugin.dependencies) {
        const dependencyPlugin = this.findPlugin(dep);
        if (dependencyPlugin) {
          this.resolveDependency(dependencyPlugin, resolved, visited);
        }
      }
    }
    
    resolved.push(plugin);
  }
}
```

## 🎯 Система команд

### 1. Паттерн Command

**Что это:** Поведенческий паттерн, который инкапсулирует запрос как объект.

**Зачем:** Позволяет параметризовать объекты запросами и поддерживать отмену операций.

**Структура:**
```typescript
interface Command {
  execute(): void;
  undo?(): void;
  canExecute?(): boolean;
}
```

### 2. Регистр команд

**Функции:**
- Регистрация команд
- Поиск команд по имени
- Выполнение команд
- Управление алиасами

**Пример:**
```typescript
class CommandRegistry {
  private commands: Map<string, Command> = new Map();
  
  register(name: string, command: Command): void {
    this.commands.set(name, command);
  }
  
  execute(name: string, args: any[]): void {
    const command = this.commands.get(name);
    if (command && command.canExecute?.()) {
      command.execute();
    }
  }
}
```

### 3. Обработка аргументов

```typescript
class ArgumentParser {
  parse(input: string): ParsedCommand {
    const parts = input.trim().split(/\s+/);
    const command = parts[0];
    const args = parts.slice(1);
    
    return {
      command,
      args,
      raw: input
    };
  }
}

interface ParsedCommand {
  command: string;
  args: string[];
  raw: string;
}
```

## 🔄 Middleware система

### 1. Паттерн Chain of Responsibility

**Что это:** Поведенческий паттерн, который позволяет передавать запросы по цепочке обработчиков.

**Зачем:** Позволяет избежать жесткой привязки отправителя запроса к получателю.

**Структура:**
```typescript
interface Handler {
  setNext(handler: Handler): Handler;
  handle(request: Request): Response;
}
```

### 2. Middleware pipeline

**Этапы обработки:**
1. **Pre-processing:** Обработка до основного запроса
2. **Main processing:** Основная обработка
3. **Post-processing:** Обработка после основного запроса
4. **Error handling:** Обработка ошибок

**Пример:**
```typescript
class MiddlewarePipeline {
  private middlewares: Middleware[] = [];
  
  use(middleware: Middleware): void {
    this.middlewares.push(middleware);
  }
  
  async process(request: Request): Promise<Response> {
    let currentRequest = request;
    
    for (const middleware of this.middlewares) {
      currentRequest = await middleware.beforeRequest(currentRequest);
    }
    
    const response = await this.mainHandler(currentRequest);
    
    let currentResponse = response;
    for (const middleware of this.middlewares.reverse()) {
      currentResponse = await middleware.afterRequest(currentRequest, currentResponse);
    }
    
    return currentResponse;
  }
}
```

### 3. Приоритеты middleware

```typescript
interface Middleware {
  priority: number;
  name: string;
}

class MiddlewareManager {
  private middlewares: Middleware[] = [];
  
  add(middleware: Middleware): void {
    this.middlewares.push(middleware);
    this.middlewares.sort((a, b) => a.priority - b.priority);
  }
  
  remove(name: string): void {
    this.middlewares = this.middlewares.filter(m => m.name !== name);
  }
}
```

## 🎭 Event Bus

### 1. Паттерн Observer

**Что это:** Поведенческий паттерн, который определяет зависимость "один ко многим" между объектами.

**Зачем:** Позволяет объектам уведомлять друг друга об изменениях.

**Структура:**
```typescript
interface Observer {
  update(event: Event): void;
}

interface Subject {
  attach(observer: Observer): void;
  detach(observer: Observer): void;
  notify(event: Event): void;
}
```

### 2. Типы событий

**По источнику:**
- **System events:** События системы
- **User events:** События пользователя
- **Plugin events:** События плагинов

**По типу:**
- **Lifecycle events:** События жизненного цикла
- **Data events:** События данных
- **Error events:** События ошибок

### 3. Обработка событий

```typescript
class EventHandler {
  private handlers: Map<string, Function[]> = new Map();
  
  on(event: string, handler: Function): void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event)!.push(handler);
  }
  
  off(event: string, handler: Function): void {
    const handlers = this.handlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }
  
  emit(event: string, data: any): void {
    const handlers = this.handlers.get(event);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error(`Error in event handler for ${event}:`, error);
        }
      });
    }
  }
}
```

## 🔧 Конфигурация

### 1. Управление конфигурацией

**Принципы:**
- Централизованное хранение
- Валидация конфигурации
- Версионирование конфигурации
- Hot reload конфигурации

**Пример:**
```typescript
class ConfigManager {
  private config: Map<string, any> = new Map();
  private validators: Map<string, Validator> = new Map();
  
  set(key: string, value: any, validator?: Validator): void {
    if (validator && !validator.validate(value)) {
      throw new Error(`Invalid value for ${key}`);
    }
    
    this.config.set(key, value);
    this.emit('config-changed', { key, value });
  }
  
  get(key: string): any {
    return this.config.get(key);
  }
}
```

### 2. Валидация конфигурации

```typescript
interface Validator {
  validate(value: any): boolean;
  getErrorMessage(): string;
}

class StringValidator implements Validator {
  constructor(private minLength: number = 0, private maxLength: number = Infinity) {}
  
  validate(value: any): boolean {
    return typeof value === 'string' && 
           value.length >= this.minLength && 
           value.length <= this.maxLength;
  }
  
  getErrorMessage(): string {
    return `String must be between ${this.minLength} and ${this.maxLength} characters`;
  }
}
```

### 3. Hot reload

```typescript
class HotReloadManager {
  private watchers: Map<string, fs.FSWatcher> = new Map();
  
  watchConfigFile(filePath: string): void {
    const watcher = fs.watch(filePath, (eventType) => {
      if (eventType === 'change') {
        this.reloadConfig(filePath);
      }
    });
    
    this.watchers.set(filePath, watcher);
  }
  
  private async reloadConfig(filePath: string): Promise<void> {
    try {
      const newConfig = await this.loadConfig(filePath);
      this.applyConfig(newConfig);
      this.emit('config-reloaded', { filePath, config: newConfig });
    } catch (error) {
      this.emit('config-reload-error', { filePath, error });
    }
  }
}
```

## 🧪 Тестирование

### 1. Unit тестирование

**Тестируемые компоненты:**
- Плагины
- Команды
- Middleware
- Event handlers

**Пример:**
```typescript
describe('Plugin', () => {
  let plugin: TestPlugin;
  let mockContext: PluginContext;
  
  beforeEach(() => {
    mockContext = {
      logger: new MockLogger(),
      config: new MockConfigManager(),
      eventBus: new MockEventBus(),
      api: new MockPluginAPI()
    };
    
    plugin = new TestPlugin();
  });
  
  test('should initialize successfully', async () => {
    await plugin.initialize(mockContext);
    expect(plugin.isInitialized()).toBe(true);
  });
  
  test('should handle initialization errors', async () => {
    mockContext.config.get = jest.fn().mockImplementation(() => {
      throw new Error('Config error');
    });
    
    await expect(plugin.initialize(mockContext)).rejects.toThrow('Config error');
  });
});
```

### 2. Интеграционное тестирование

**Тестируемые сценарии:**
- Загрузка плагинов
- Выполнение команд
- Обработка событий
- Middleware pipeline

**Пример:**
```typescript
describe('Plugin Integration', () => {
  test('should execute command from plugin', async () => {
    const pluginManager = new PluginManager();
    const commandRegistry = new CommandRegistry();
    
    await pluginManager.loadPlugin('./test-plugin.js');
    const plugin = pluginManager.getPlugin('test-plugin');
    
    plugin.registerCommands(commandRegistry);
    
    await commandRegistry.execute('test-command', ['arg1', 'arg2']);
    
    expect(plugin.getLastCommand()).toBe('test-command');
  });
});
```

### 3. Моки и стабы

```typescript
class MockPluginContext implements PluginContext {
  logger = new MockLogger();
  config = new MockConfigManager();
  eventBus = new MockEventBus();
  api = new MockPluginAPI();
}

class MockLogger implements Logger {
  private logs: LogEntry[] = [];
  
  info(message: string, meta?: any): void {
    this.logs.push({ level: 'info', message, meta, timestamp: new Date() });
  }
  
  getLogs(): LogEntry[] {
    return [...this.logs];
  }
}
```

## 📊 Мониторинг

### 1. Метрики плагинов

**Типы метрик:**
- **Performance metrics:** Время выполнения, использование памяти
- **Usage metrics:** Количество вызовов, популярные команды
- **Error metrics:** Количество ошибок, типы ошибок
- **Health metrics:** Состояние плагинов

**Пример:**
```typescript
class PluginMetrics {
  private metrics: Map<string, PluginMetric> = new Map();
  
  recordCommandExecution(pluginName: string, commandName: string, duration: number): void {
    const key = `${pluginName}:${commandName}`;
    const metric = this.metrics.get(key) || {
      totalExecutions: 0,
      totalDuration: 0,
      averageDuration: 0,
      lastExecution: null
    };
    
    metric.totalExecutions++;
    metric.totalDuration += duration;
    metric.averageDuration = metric.totalDuration / metric.totalExecutions;
    metric.lastExecution = new Date();
    
    this.metrics.set(key, metric);
  }
}
```

### 2. Health checks

```typescript
class PluginHealthChecker {
  async checkPluginHealth(plugin: Plugin): Promise<HealthStatus> {
    try {
      // Проверка базовой функциональности
      if (!plugin.isEnabled()) {
        return { status: 'disabled', message: 'Plugin is disabled' };
      }
      
      // Проверка инициализации
      if (!plugin.isInitialized()) {
        return { status: 'unhealthy', message: 'Plugin not initialized' };
      }
      
      // Тестовая команда
      if (plugin.test) {
        await plugin.test();
      }
      
      return { status: 'healthy', message: 'Plugin is working correctly' };
    } catch (error) {
      return { status: 'unhealthy', message: error.message };
    }
  }
}
```

### 3. Логирование

```typescript
class PluginLogger {
  private logger: Logger;
  
  constructor(logger: Logger) {
    this.logger = logger;
  }
  
  logPluginEvent(pluginName: string, event: string, data: any): void {
    this.logger.info(`Plugin ${pluginName} ${event}`, {
      plugin: pluginName,
      event,
      data,
      timestamp: new Date()
    });
  }
  
  logPluginError(pluginName: string, error: Error): void {
    this.logger.error(`Plugin ${pluginName} error`, {
      plugin: pluginName,
      error: error.message,
      stack: error.stack,
      timestamp: new Date()
    });
  }
}
```

## 🔒 Безопасность

### 1. Sandboxing

**Принципы:**
- Изоляция выполнения кода
- Ограничение доступа к системным ресурсам
- Валидация входных данных
- Мониторинг подозрительной активности

**Пример:**
```typescript
class PluginSandbox {
  private sandbox: vm.Context;
  private allowedModules: Set<string>;
  
  constructor() {
    this.allowedModules = new Set(['fs', 'path', 'crypto']);
    this.sandbox = vm.createContext({
      console: console,
      Buffer: Buffer,
      setTimeout: setTimeout
    });
  }
  
  executePlugin(code: string): any {
    try {
      return vm.runInContext(code, this.sandbox, {
        timeout: 5000,
        breakOnSigint: true
      });
    } catch (error) {
      throw new Error(`Plugin execution failed: ${error.message}`);
    }
  }
}
```

### 2. Права доступа

```typescript
class PermissionManager {
  private permissions: Map<string, Set<string>> = new Map();
  
  grantPermission(pluginName: string, permission: string): void {
    if (!this.permissions.has(pluginName)) {
      this.permissions.set(pluginName, new Set());
    }
    this.permissions.get(pluginName)!.add(permission);
  }
  
  hasPermission(pluginName: string, permission: string): boolean {
    const pluginPermissions = this.permissions.get(pluginName);
    return pluginPermissions ? pluginPermissions.has(permission) : false;
  }
  
  checkPermission(pluginName: string, permission: string): void {
    if (!this.hasPermission(pluginName, permission)) {
      throw new Error(`Plugin ${pluginName} does not have permission: ${permission}`);
    }
  }
}
```

### 3. Валидация плагинов

```typescript
class PluginValidator {
  validatePlugin(plugin: Plugin): ValidationResult {
    const errors: string[] = [];
    
    // Проверка обязательных полей
    if (!plugin.name) {
      errors.push('Plugin name is required');
    }
    
    if (!plugin.version) {
      errors.push('Plugin version is required');
    }
    
    if (!plugin.initialize) {
      errors.push('Plugin must implement initialize method');
    }
    
    // Проверка версии
    if (plugin.version && !this.isValidVersion(plugin.version)) {
      errors.push('Invalid version format');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
  
  private isValidVersion(version: string): boolean {
    return /^\d+\.\d+\.\d+$/.test(version);
  }
}
```

## 🚀 Производительность

### 1. Lazy loading

```typescript
class LazyPluginLoader {
  private pluginCache: Map<string, Plugin> = new Map();
  private loadingPromises: Map<string, Promise<Plugin>> = new Map();
  
  async loadPlugin(pluginName: string): Promise<Plugin> {
    if (this.pluginCache.has(pluginName)) {
      return this.pluginCache.get(pluginName)!;
    }
    
    if (this.loadingPromises.has(pluginName)) {
      return this.loadingPromises.get(pluginName)!;
    }
    
    const loadingPromise = this.loadPluginInternal(pluginName);
    this.loadingPromises.set(pluginName, loadingPromise);
    
    try {
      const plugin = await loadingPromise;
      this.pluginCache.set(pluginName, plugin);
      this.loadingPromises.delete(pluginName);
      return plugin;
    } catch (error) {
      this.loadingPromises.delete(pluginName);
      throw error;
    }
  }
}
```

### 2. Кэширование

```typescript
class PluginCache {
  private cache: Map<string, CachedPlugin> = new Map();
  private ttl: number = 300000; // 5 minutes
  
  get(pluginName: string): Plugin | null {
    const cached = this.cache.get(pluginName);
    if (cached && Date.now() - cached.timestamp < this.ttl) {
      return cached.plugin;
    }
    
    if (cached) {
      this.cache.delete(pluginName);
    }
    
    return null;
  }
  
  set(pluginName: string, plugin: Plugin): void {
    this.cache.set(pluginName, {
      plugin,
      timestamp: Date.now()
    });
  }
}
```

### 3. Оптимизация загрузки

```typescript
class PluginOptimizer {
  async optimizePlugin(plugin: Plugin): Promise<Plugin> {
    // Минификация кода
    const minifiedCode = await this.minifyCode(plugin.code);
    
    // Удаление неиспользуемых зависимостей
    const optimizedDependencies = await this.optimizeDependencies(plugin.dependencies);
    
    // Сжатие ресурсов
    const compressedResources = await this.compressResources(plugin.resources);
    
    return {
      ...plugin,
      code: minifiedCode,
      dependencies: optimizedDependencies,
      resources: compressedResources
    };
  }
}
```

## 🎯 Лучшие практики

### 1. Архитектура
- Используйте четкие интерфейсы
- Реализуйте dependency injection
- Создавайте фабрики для сложных объектов
- Группируйте связанную функциональность

### 2. Безопасность
- Валидируйте все входные данные
- Используйте sandboxing
- Реализуйте систему прав доступа
- Логируйте все действия

### 3. Производительность
- Используйте lazy loading
- Реализуйте кэширование
- Мониторьте использование ресурсов
- Оптимизируйте загрузку

### 4. Тестирование
- Покрывайте тестами все сценарии
- Используйте моки для внешних зависимостей
- Тестируйте как успешные, так и ошибочные случаи
- Автоматизируйте тестирование

## 🔄 Следующие шаги

1. **Создайте базовую архитектуру** с интерфейсами и базовыми классами
2. **Реализуйте систему команд** с регистром и обработчиками
3. **Добавьте middleware систему** для обработки запросов
4. **Создайте event bus** для обмена событиями
5. **Реализуйте систему конфигурации** с валидацией
6. **Добавьте мониторинг** и логирование
7. **Настройте безопасность** с sandboxing и правами доступа

Помните: хорошая плагинная архитектура - это баланс между гибкостью и безопасностью, производительностью и функциональностью.
