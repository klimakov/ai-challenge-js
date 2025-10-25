import * as readline from 'readline';
import { ChatMessage, UserCommand } from '../types';
import { Logger } from '../utils/logger';
import { ProviderManager } from '../providers/ProviderManager';
import { JsonConfiguration } from '../config/JsonConfiguration';
import { JsonProcessor } from '../utils/JsonProcessor';

/**
 * Расширенный CLI интерфейс для чата с императором Палпатином
 */
export class TerminalUI {
  private rl: readline.Interface;
  private providerManager: ProviderManager;
  private jsonConfig: JsonConfiguration;
  private logger: Logger;
  private messages: ChatMessage[] = [];
  private isRunning: boolean = false;

  constructor(providerManager: ProviderManager, jsonConfig: JsonConfiguration, logger: Logger) {
    this.providerManager = providerManager;
    this.jsonConfig = jsonConfig;
    this.logger = logger;
    
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: '> '
    });

    this.setupEventHandlers();
  }

  /**
   * Запустить CLI
   */
  public async start(): Promise<void> {
    this.isRunning = true;
    this.showWelcomeMessage();
    this.showHelp();
    
    // Автоматически переключаемся на первый доступный провайдер
    const availableProviders = this.providerManager.getAvailableProviderNames();
    if (availableProviders.length > 0) {
      const firstProvider = availableProviders[0];
      if (firstProvider) {
        await this.providerManager.switchProvider(firstProvider);
        console.log(`🤖 Автоматически выбран провайдер: ${firstProvider}`);
      }
    }
    
    this.rl.prompt();
    this.logger.info('TerminalUI started');
  }

  /**
   * Остановить CLI
   */
  public stop(): void {
    this.isRunning = false;
    this.rl.close();
    this.logger.info('TerminalUI stopped');
  }

  /**
   * Настроить обработчики событий
   */
  private setupEventHandlers(): void {
    this.rl.on('line', async (input: string) => {
      if (!this.isRunning) return;

      const trimmedInput = input.trim();
      
      if (trimmedInput === '') {
        this.rl.prompt();
        return;
      }

      try {
        await this.handleInput(trimmedInput);
      } catch (error) {
        this.logger.error('Error handling input', error);
        console.log('❌ Произошла ошибка. Попробуйте еще раз.');
      }

      if (this.isRunning) {
        this.rl.prompt();
      }
    });

    this.rl.on('close', () => {
      this.showFarewellMessage();
      process.exit(0);
    });

    this.rl.on('SIGINT', () => {
      console.log('\n\n👑 Император: Уходи, но помни - темная сторона силы всегда с тобой...');
      this.stop();
    });
  }

  /**
   * Обработать ввод пользователя
   */
  private async handleInput(input: string): Promise<void> {
    const command = this.parseCommand(input);
    
    if (command.command.startsWith('/')) {
      await this.handleCommand(command);
    } else {
      await this.handleMessage(input);
    }
  }

  /**
   * Разобрать команду пользователя
   */
  private parseCommand(input: string): UserCommand {
    const parts = input.split(' ');
    return {
      command: parts[0] || '',
      args: parts.slice(1)
    };
  }

  /**
   * Обработать команду
   */
  private async handleCommand(command: UserCommand): Promise<void> {
    switch (command.command.toLowerCase()) {
      case '/help':
        this.showHelp();
        break;
      case '/api':
        await this.handleApiCommand(command.args[0]);
        break;
      case '/json':
        this.handleJsonCommand(command.args[0]);
        break;
      case '/stats':
        this.showStats();
        break;
      case '/clear':
        this.clearScreen();
        break;
      case '/history':
        this.showHistory();
        break;
      case '/status':
        this.showStatus();
        break;
      case '/exit':
      case '/quit':
        this.stop();
        break;
      default:
        console.log(`❓ Неизвестная команда: ${command.command}. Введите /help для справки.`);
    }
  }

  /**
   * Обработать команду переключения API
   */
  private async handleApiCommand(providerName: string | undefined): Promise<void> {
    if (!providerName) {
      console.log('❓ Укажите провайдера: /api <perplexity|chadgpt>');
      return;
    }

    const success = await this.providerManager.switchProvider(providerName);
    if (success) {
      const providerInfo = this.providerManager.getCurrentProviderInfo();
      console.log(`🤖 Переключился на ${providerName}. Темная сторона силы готова к обучению.`);
      console.log(`   Модель: ${providerInfo?.model}`);
    } else {
      console.log(`❌ Не удалось переключиться на ${providerName}. Проверьте конфигурацию.`);
    }
  }

  /**
   * Обработать команду JSON режима
   */
  private handleJsonCommand(mode: string | undefined): void {
    if (mode === 'on') {
      this.jsonConfig.enable();
      console.log('📄 JSON режим включен. Ответы будут структурированными.');
    } else if (mode === 'off') {
      this.jsonConfig.disable();
      console.log('📄 JSON режим отключен. Возвращаемся к обычному формату.');
    } else {
      console.log('❓ Используйте: /json <on|off>');
    }
  }

  /**
   * Показать статистику
   */
  private showStats(): void {
    const stats = this.providerManager.getStats();
    const currentProvider = this.providerManager.getCurrentProviderInfo();
    
    console.log('\n📊 Статистика использования API:');
    console.log('================================');
    
    Object.entries(stats).forEach(([apiName, stat]) => {
      const isCurrent = currentProvider?.name === apiName;
      const marker = isCurrent ? '👑' : '  ';
      console.log(`${marker} ${apiName}:`);
      console.log(`   Запросов: ${stat.requests}`);
      console.log(`   Ошибок: ${stat.errors}`);
      console.log(`   Последнее использование: ${stat.lastUsed ? stat.lastUsed.toLocaleString() : 'Никогда'}`);
      console.log('');
    });
  }

  /**
   * Обработать сообщение пользователя
   */
  private async handleMessage(message: string): Promise<void> {
    // Добавляем сообщение пользователя в историю
    this.messages.push({
      role: 'user',
      content: message,
      timestamp: new Date()
    });

    // Проверяем команду выхода
    if (message.toLowerCase() === 'благодарю учитель') {
      this.showFarewellMessage();
      this.stop();
      return;
    }

    try {
      console.log('🤔 Император размышляет...');
      
      const response = await this.providerManager.sendMessage(message);
      
      // Добавляем ответ императора в историю
      this.messages.push({
        role: 'assistant',
        content: response,
        timestamp: new Date()
      });

      this.printFormattedResponse(response);
      
    } catch (error) {
      this.logger.error('Error getting AI response', error);
      console.log('❌ Император недоступен. Попробуйте позже.');
    }
  }

  /**
   * Показать приветственное сообщение
   */
  private showWelcomeMessage(): void {
    console.log('\n👑 ===========================================');
    console.log('   ДОБРО ПОЖАЛОВАТЬ К ИМПЕРАТОРУ ПАЛПАТИНУ');
    console.log('👑 ===========================================\n');
    console.log('Император: Молодой ученик... Ты пришел искать знания?');
    console.log('           Но что такое знание без понимания?');
    console.log('           Расскажи мне, что привело тебя ко мне.\n');
  }

  /**
   * Показать прощальное сообщение
   */
  private showFarewellMessage(): void {
    console.log('\n👑 Император: Уходи, но помни - темная сторона');
    console.log('             силы - это путь ко многим способностям,');
    console.log('             которые некоторые считают... неестественными.\n');
  }

  /**
   * Показать справку
   */
  private showHelp(): void {
    console.log('\n📖 Доступные команды:');
    console.log('  /help     - Показать эту справку');
    console.log('  /api <perplexity|chadgpt> - Переключить API');
    console.log('  /json <on|off> - Включить/отключить JSON режим');
    console.log('  /stats    - Показать статистику использования API');
    console.log('  /clear    - Очистить экран');
    console.log('  /history  - Показать историю сообщений');
    console.log('  /status   - Показать статус приложения');
    console.log('  /exit     - Выйти из приложения');
    console.log('  "благодарю учитель" - Завершить диалог\n');
  }

  /**
   * Очистить экран
   */
  private clearScreen(): void {
    console.clear();
    this.showWelcomeMessage();
  }

  /**
   * Показать историю сообщений
   */
  private showHistory(): void {
    if (this.messages.length === 0) {
      console.log('📜 История пуста\n');
      return;
    }

    console.log('\n📜 История диалога:');
    console.log('==================');
    
    this.messages.forEach((msg) => {
      const time = msg.timestamp.toLocaleTimeString();
      const role = msg.role === 'user' ? '👤 Вы' : '👑 Император';
      console.log(`[${time}] ${role}: ${msg.content}`);
    });
    
    console.log('==================\n');
  }

  /**
   * Показать статус приложения
   */
  private showStatus(): void {
    const currentProvider = this.providerManager.getCurrentProviderInfo();
    const availableProviders = this.providerManager.getAvailableProviderNames();
    
    console.log('\n📊 Статус приложения:');
    console.log(`  Текущий API: ${currentProvider ? `${currentProvider.name} (${currentProvider.model})` : 'Не выбран'}`);
    console.log(`  Доступность: ${currentProvider?.available ? '✅' : '❌'}`);
    console.log(`  JSON режим: ${this.jsonConfig.isEnabled() ? '✅' : '❌'}`);
    console.log(`  Доступные API: ${availableProviders.join(', ')}`);
    console.log(`  Сообщений в истории: ${this.messages.length}`);
    console.log(`  Время работы: ${this.getUptime()}\n`);
  }

  /**
   * Получить время работы
   */
  private getUptime(): string {
    const uptime = process.uptime();
    const minutes = Math.floor(uptime / 60);
    const seconds = Math.floor(uptime % 60);
    return `${minutes}м ${seconds}с`;
  }

  /**
   * Вывести форматированный ответ императора
   */
  private printFormattedResponse(response: string): void {
    if (this.jsonConfig.isEnabled()) {
      const currentProvider = this.providerManager.getCurrentProviderInfo();
      if (currentProvider) {
        const jsonResponse = JsonProcessor.formatResponse(
          response,
          currentProvider.name,
          currentProvider.model
        );
        console.log(`\n👑 Император:\n${jsonResponse}\n`);
      } else {
        console.log(`\n👑 Император: ${response}\n`);
      }
    } else {
      console.log(`\n👑 Император: ${response}\n`);
    }
  }
}
