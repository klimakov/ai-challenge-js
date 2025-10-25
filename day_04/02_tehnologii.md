# Технологии для Day 4: Плагинная архитектура

## 🔌 Плагинная система

### Базовый интерфейс плагина:
```typescript
interface Plugin {
  name: string;
  version: string;
  description: string;
  author: string;
  dependencies?: string[];
  
  initialize(context: PluginContext): Promise<void>;
  destroy(): Promise<void>;
  isEnabled(): boolean;
  enable(): void;
  disable(): void;
}

interface PluginContext {
  logger: Logger;
  config: ConfigManager;
  eventBus: EventBus;
  api: PluginAPI;
}

interface PluginAPI {
  registerCommand(command: string, handler: CommandHandler): void;
  unregisterCommand(command: string): void;
  registerMiddleware(middleware: Middleware): void;
  unregisterMiddleware(middleware: Middleware): void;
  emit(event: string, data: any): void;
  on(event: string, handler: EventHandler): void;
  off(event: string, handler: EventHandler): void;
}
```

### Менеджер плагинов:
```typescript
class PluginManager {
  private plugins: Map<string, Plugin> = new Map();
  private loadedPlugins: Set<string> = new Set();
  private pluginContext: PluginContext;
  private pluginAPI: PluginAPI;

  constructor(context: PluginContext) {
    this.pluginContext = context;
    this.pluginAPI = this.createPluginAPI();
  }

  async loadPlugin(pluginPath: string): Promise<void> {
    try {
      const pluginModule = await import(pluginPath);
      const plugin = pluginModule.default as Plugin;
      
      // Проверка зависимостей
      await this.checkDependencies(plugin);
      
      // Инициализация плагина
      await plugin.initialize(this.pluginContext);
      
      this.plugins.set(plugin.name, plugin);
      this.loadedPlugins.add(plugin.name);
      
      this.pluginContext.logger.info(`Plugin ${plugin.name} loaded successfully`);
    } catch (error) {
      this.pluginContext.logger.error(`Failed to load plugin from ${pluginPath}:`, error);
      throw error;
    }
  }

  async unloadPlugin(pluginName: string): Promise<void> {
    const plugin = this.plugins.get(pluginName);
    if (!plugin) {
      throw new Error(`Plugin ${pluginName} not found`);
    }

    try {
      await plugin.destroy();
      this.plugins.delete(pluginName);
      this.loadedPlugins.delete(pluginName);
      
      this.pluginContext.logger.info(`Plugin ${pluginName} unloaded successfully`);
    } catch (error) {
      this.pluginContext.logger.error(`Failed to unload plugin ${pluginName}:`, error);
      throw error;
    }
  }

  getPlugin(pluginName: string): Plugin | undefined {
    return this.plugins.get(pluginName);
  }

  getLoadedPlugins(): string[] {
    return Array.from(this.loadedPlugins);
  }

  private async checkDependencies(plugin: Plugin): Promise<void> {
    if (!plugin.dependencies) return;

    for (const dependency of plugin.dependencies) {
      if (!this.loadedPlugins.has(dependency)) {
        throw new Error(`Plugin ${plugin.name} requires ${dependency} to be loaded first`);
      }
    }
  }

  private createPluginAPI(): PluginAPI {
    return {
      registerCommand: this.registerCommand.bind(this),
      unregisterCommand: this.unregisterCommand.bind(this),
      registerMiddleware: this.registerMiddleware.bind(this),
      unregisterMiddleware: this.unregisterMiddleware.bind(this),
      emit: this.emit.bind(this),
      on: this.on.bind(this),
      off: this.off.bind(this)
    };
  }
}
```

## 🎯 Система команд

### Базовый интерфейс команды:
```typescript
interface Command {
  name: string;
  description: string;
  usage: string;
  aliases?: string[];
  permissions?: string[];
  handler: CommandHandler;
}

type CommandHandler = (args: string[], context: CommandContext) => Promise<void>;

interface CommandContext {
  user: string;
  channel: string;
  logger: Logger;
  api: PluginAPI;
}

class CommandRegistry {
  private commands: Map<string, Command> = new Map();
  private aliases: Map<string, string> = new Map();

  registerCommand(command: Command): void {
    this.commands.set(command.name, command);
    
    if (command.aliases) {
      command.aliases.forEach(alias => {
        this.aliases.set(alias, command.name);
      });
    }
  }

  unregisterCommand(commandName: string): void {
    const command = this.commands.get(commandName);
    if (command) {
      this.commands.delete(commandName);
      
      if (command.aliases) {
        command.aliases.forEach(alias => {
          this.aliases.delete(alias);
        });
      }
    }
  }

  getCommand(commandName: string): Command | undefined {
    const actualName = this.aliases.get(commandName) || commandName;
    return this.commands.get(actualName);
  }

  getAllCommands(): Command[] {
    return Array.from(this.commands.values());
  }

  async executeCommand(commandName: string, args: string[], context: CommandContext): Promise<void> {
    const command = this.getCommand(commandName);
    if (!command) {
      throw new Error(`Command ${commandName} not found`);
    }

    // Проверка прав доступа
    if (command.permissions && !this.hasPermissions(context.user, command.permissions)) {
      throw new Error(`Insufficient permissions for command ${commandName}`);
    }

    await command.handler(args, context);
  }

  private hasPermissions(user: string, requiredPermissions: string[]): boolean {
    // Реализация проверки прав доступа
    return true; // Упрощенная реализация
  }
}
```

### Примеры команд:
```typescript
// Команда для переключения провайдера
class SwitchProviderCommand implements Command {
  name = 'switch-provider';
  description = 'Switch AI provider';
  usage = 'switch-provider <provider-name>';
  aliases = ['switch', 'sp'];

  constructor(private providerManager: ProviderManager) {}

  async handler(args: string[], context: CommandContext): Promise<void> {
    if (args.length === 0) {
      throw new Error('Provider name is required');
    }

    const providerName = args[0];
    const success = await this.providerManager.switchProvider(providerName);
    
    if (success) {
      context.logger.info(`Switched to provider: ${providerName}`);
    } else {
      throw new Error(`Failed to switch to provider: ${providerName}`);
    }
  }
}

// Команда для загрузки модели
class LoadModelCommand implements Command {
  name = 'load-model';
  description = 'Load a local model';
  usage = 'load-model <model-name>';
  aliases = ['load', 'lm'];

  constructor(private modelManager: ModelManager) {}

  async handler(args: string[], context: CommandContext): Promise<void> {
    if (args.length === 0) {
      throw new Error('Model name is required');
    }

    const modelName = args[0];
    await this.modelManager.loadModel(modelName);
    context.logger.info(`Model ${modelName} loaded successfully`);
  }
}
```

## 🔄 Middleware система

### Базовый интерфейс middleware:
```typescript
interface Middleware {
  name: string;
  priority: number;
  beforeRequest?(request: Request): Promise<Request>;
  afterRequest?(request: Request, response: Response): Promise<Response>;
  onError?(error: Error, request: Request): Promise<Response>;
}

interface Request {
  id: string;
  message: string;
  user: string;
  timestamp: Date;
  metadata: Record<string, any>;
}

interface Response {
  id: string;
  message: string;
  provider: string;
  timestamp: Date;
  metadata: Record<string, any>;
}

class MiddlewareManager {
  private middlewares: Middleware[] = [];

  registerMiddleware(middleware: Middleware): void {
    this.middlewares.push(middleware);
    this.middlewares.sort((a, b) => a.priority - b.priority);
  }

  unregisterMiddleware(middlewareName: string): void {
    this.middlewares = this.middlewares.filter(m => m.name !== middlewareName);
  }

  async processRequest(request: Request): Promise<Request> {
    let processedRequest = request;
    
    for (const middleware of this.middlewares) {
      if (middleware.beforeRequest) {
        processedRequest = await middleware.beforeRequest(processedRequest);
      }
    }
    
    return processedRequest;
  }

  async processResponse(request: Request, response: Response): Promise<Response> {
    let processedResponse = response;
    
    for (const middleware of this.middlewares) {
      if (middleware.afterRequest) {
        processedResponse = await middleware.afterRequest(request, processedResponse);
      }
    }
    
    return processedResponse;
  }

  async handleError(error: Error, request: Request): Promise<Response> {
    for (const middleware of this.middlewares) {
      if (middleware.onError) {
        try {
          return await middleware.onError(error, request);
        } catch (middlewareError) {
          console.error(`Middleware ${middleware.name} error:`, middlewareError);
        }
      }
    }
    
    throw error;
  }
}
```

### Примеры middleware:
```typescript
// Middleware для логирования
class LoggingMiddleware implements Middleware {
  name = 'logging';
  priority = 100;

  constructor(private logger: Logger) {}

  async beforeRequest(request: Request): Promise<Request> {
    this.logger.info(`Request received: ${request.message}`, {
      requestId: request.id,
      user: request.user
    });
    return request;
  }

  async afterRequest(request: Request, response: Response): Promise<Response> {
    this.logger.info(`Response sent: ${response.message}`, {
      requestId: request.id,
      provider: response.provider,
      duration: response.timestamp.getTime() - request.timestamp.getTime()
    });
    return response;
  }
}

// Middleware для кэширования
class CachingMiddleware implements Middleware {
  name = 'caching';
  priority = 200;

  constructor(private cache: Cache) {}

  async beforeRequest(request: Request): Promise<Request> {
    const cached = this.cache.get(request.message);
    if (cached) {
      request.metadata.cached = true;
      request.metadata.cachedResponse = cached;
    }
    return request;
  }

  async afterRequest(request: Request, response: Response): Promise<Response> {
    if (!request.metadata.cached) {
      this.cache.set(request.message, response);
    }
    return response;
  }
}

// Middleware для валидации
class ValidationMiddleware implements Middleware {
  name = 'validation';
  priority = 50;

  async beforeRequest(request: Request): Promise<Request> {
    if (!request.message || request.message.trim().length === 0) {
      throw new Error('Message cannot be empty');
    }
    
    if (request.message.length > 1000) {
      throw new Error('Message too long');
    }
    
    return request;
  }
}
```

## 🎭 Event Bus

### Система событий:
```typescript
interface Event {
  name: string;
  data: any;
  timestamp: Date;
  source: string;
}

type EventHandler = (event: Event) => void | Promise<void>;

class EventBus {
  private handlers: Map<string, EventHandler[]> = new Map();
  private eventHistory: Event[] = [];
  private maxHistorySize = 1000;

  on(eventName: string, handler: EventHandler): void {
    if (!this.handlers.has(eventName)) {
      this.handlers.set(eventName, []);
    }
    this.handlers.get(eventName)!.push(handler);
  }

  off(eventName: string, handler: EventHandler): void {
    const handlers = this.handlers.get(eventName);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  async emit(eventName: string, data: any, source: string = 'system'): Promise<void> {
    const event: Event = {
      name: eventName,
      data,
      timestamp: new Date(),
      source
    };

    this.eventHistory.push(event);
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }

    const handlers = this.handlers.get(eventName);
    if (handlers) {
      await Promise.all(handlers.map(handler => {
        try {
          return handler(event);
        } catch (error) {
          console.error(`Error in event handler for ${eventName}:`, error);
        }
      }));
    }
  }

  getEventHistory(eventName?: string): Event[] {
    if (eventName) {
      return this.eventHistory.filter(event => event.name === eventName);
    }
    return [...this.eventHistory];
  }
}
```

## 🔧 Конфигурация плагинов

### Конфигурация плагина:
```typescript
interface PluginConfig {
  name: string;
  enabled: boolean;
  settings: Record<string, any>;
  dependencies: string[];
  version: string;
}

class PluginConfigManager {
  private configs: Map<string, PluginConfig> = new Map();
  private configFile: string;

  constructor(configFile: string = 'plugins.json') {
    this.configFile = configFile;
    this.loadConfigs();
  }

  private loadConfigs(): void {
    try {
      const data = fs.readFileSync(this.configFile, 'utf8');
      const configs = JSON.parse(data);
      
      Object.entries(configs).forEach(([name, config]) => {
        this.configs.set(name, config as PluginConfig);
      });
    } catch (error) {
      console.warn('Failed to load plugin configs:', error);
    }
  }

  saveConfigs(): void {
    const configs: Record<string, PluginConfig> = {};
    this.configs.forEach((config, name) => {
      configs[name] = config;
    });

    fs.writeFileSync(this.configFile, JSON.stringify(configs, null, 2));
  }

  getConfig(pluginName: string): PluginConfig | undefined {
    return this.configs.get(pluginName);
  }

  setConfig(pluginName: string, config: PluginConfig): void {
    this.configs.set(pluginName, config);
    this.saveConfigs();
  }

  isEnabled(pluginName: string): boolean {
    const config = this.configs.get(pluginName);
    return config ? config.enabled : false;
  }

  enablePlugin(pluginName: string): void {
    const config = this.configs.get(pluginName);
    if (config) {
      config.enabled = true;
      this.saveConfigs();
    }
  }

  disablePlugin(pluginName: string): void {
    const config = this.configs.get(pluginName);
    if (config) {
      config.enabled = false;
      this.saveConfigs();
    }
  }
}
```

## 🧪 Тестирование плагинов

### Unit тесты:
```typescript
describe('PluginManager', () => {
  let pluginManager: PluginManager;
  let mockContext: PluginContext;

  beforeEach(() => {
    mockContext = {
      logger: new MockLogger(),
      config: new MockConfigManager(),
      eventBus: new EventBus(),
      api: new MockPluginAPI()
    };
    
    pluginManager = new PluginManager(mockContext);
  });

  test('should load plugin successfully', async () => {
    const pluginPath = './test-plugin.js';
    const mockPlugin = {
      name: 'test-plugin',
      version: '1.0.0',
      description: 'Test plugin',
      author: 'Test Author',
      initialize: jest.fn().mockResolvedValue(undefined),
      destroy: jest.fn().mockResolvedValue(undefined),
      isEnabled: () => true,
      enable: jest.fn(),
      disable: jest.fn()
    };

    // Mock import
    jest.doMock(pluginPath, () => ({ default: mockPlugin }));

    await pluginManager.loadPlugin(pluginPath);
    
    expect(pluginManager.getPlugin('test-plugin')).toBe(mockPlugin);
    expect(mockPlugin.initialize).toHaveBeenCalledWith(mockContext);
  });

  test('should handle plugin loading errors', async () => {
    const pluginPath = './invalid-plugin.js';
    
    await expect(pluginManager.loadPlugin(pluginPath)).rejects.toThrow();
  });
});
```

### Интеграционные тесты:
```typescript
describe('Plugin Integration', () => {
  test('should execute command from plugin', async () => {
    const commandRegistry = new CommandRegistry();
    const switchProviderCommand = new SwitchProviderCommand(mockProviderManager);
    
    commandRegistry.registerCommand(switchProviderCommand);
    
    const context: CommandContext = {
      user: 'test-user',
      channel: 'test-channel',
      logger: new MockLogger(),
      api: new MockPluginAPI()
    };
    
    await commandRegistry.executeCommand('switch-provider', ['perplexity'], context);
    
    expect(mockProviderManager.switchProvider).toHaveBeenCalledWith('perplexity');
  });
});
```

## 📊 Мониторинг плагинов

### Метрики плагинов:
```typescript
class PluginMetrics {
  private metrics: Map<string, PluginMetric> = new Map();

  recordCommandExecution(pluginName: string, commandName: string, duration: number, success: boolean): void {
    const key = `${pluginName}:${commandName}`;
    const metric = this.metrics.get(key) || {
      totalExecutions: 0,
      successfulExecutions: 0,
      failedExecutions: 0,
      averageDuration: 0,
      lastExecution: null
    };

    metric.totalExecutions++;
    if (success) {
      metric.successfulExecutions++;
    } else {
      metric.failedExecutions++;
    }

    metric.averageDuration = 
      (metric.averageDuration * (metric.totalExecutions - 1) + duration) / metric.totalExecutions;

    metric.lastExecution = new Date();
    this.metrics.set(key, metric);
  }

  getMetrics(pluginName: string): PluginMetric[] {
    return Array.from(this.metrics.entries())
      .filter(([key]) => key.startsWith(pluginName))
      .map(([key, metric]) => ({ ...metric, key }));
  }
}
```

### Health checks:
```typescript
class PluginHealthChecker {
  async checkPluginHealth(plugin: Plugin): Promise<HealthStatus> {
    try {
      // Проверка базовой функциональности
      if (!plugin.isEnabled()) {
        return { status: 'disabled', message: 'Plugin is disabled' };
      }

      // Проверка инициализации
      if (!plugin.initialize) {
        return { status: 'unhealthy', message: 'Plugin not properly initialized' };
      }

      // Тестовая команда (если есть)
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

## 🔒 Безопасность плагинов

### Sandboxing:
```typescript
class PluginSandbox {
  private sandbox: vm.Context;
  private allowedModules: Set<string>;

  constructor() {
    this.allowedModules = new Set([
      'fs', 'path', 'crypto', 'util', 'events'
    ]);
    
    this.sandbox = vm.createContext({
      console: console,
      Buffer: Buffer,
      setTimeout: setTimeout,
      setInterval: setInterval,
      clearTimeout: clearTimeout,
      clearInterval: clearInterval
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

  validatePlugin(pluginPath: string): boolean {
    try {
      const code = fs.readFileSync(pluginPath, 'utf8');
      
      // Проверка на опасные операции
      const dangerousPatterns = [
        /require\s*\(\s*['"](?!fs|path|crypto|util|events)['"]/,
        /import\s+.*\s+from\s+['"](?!fs|path|crypto|util|events)['"]/,
        /eval\s*\(/,
        /Function\s*\(/,
        /process\.exit/,
        /process\.kill/
      ];

      for (const pattern of dangerousPatterns) {
        if (pattern.test(code)) {
          return false;
        }
      }

      return true;
    } catch (error) {
      return false;
    }
  }
}
```

### Права доступа:
```typescript
class PermissionManager {
  private permissions: Map<string, Set<string>> = new Map();

  grantPermission(pluginName: string, permission: string): void {
    if (!this.permissions.has(pluginName)) {
      this.permissions.set(pluginName, new Set());
    }
    this.permissions.get(pluginName)!.add(permission);
  }

  revokePermission(pluginName: string, permission: string): void {
    const pluginPermissions = this.permissions.get(pluginName);
    if (pluginPermissions) {
      pluginPermissions.delete(permission);
    }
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

## 🚀 Производительность

### Lazy loading:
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

  private async loadPluginInternal(pluginName: string): Promise<Plugin> {
    // Реальная загрузка плагина
    const pluginPath = `./plugins/${pluginName}/index.js`;
    const pluginModule = await import(pluginPath);
    return pluginModule.default;
  }
}
```

### Кэширование:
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

  clear(): void {
    this.cache.clear();
  }
}
```

## 🎯 Лучшие практики

### 1. Архитектура плагинов
- Используйте четкие интерфейсы для плагинов
- Реализуйте dependency injection
- Создавайте фабрики для сложных объектов
- Группируйте связанную функциональность

### 2. Безопасность
- Валидируйте все входные данные
- Используйте sandboxing для выполнения плагинов
- Реализуйте систему прав доступа
- Логируйте все действия плагинов

### 3. Производительность
- Используйте lazy loading для плагинов
- Реализуйте кэширование
- Мониторьте использование ресурсов
- Оптимизируйте загрузку зависимостей

### 4. Тестирование
- Покрывайте тестами все сценарии
- Используйте моки для внешних зависимостей
- Тестируйте как успешные, так и ошибочные случаи
- Автоматизируйте тестирование плагинов
