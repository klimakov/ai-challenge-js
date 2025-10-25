import * as readline from 'readline';
import { AIProvider, ChatMessage, UserCommand } from '../types';
import { Logger } from '../utils/logger';

/**
 * CLI интерфейс для чата с императором Палпатином
 */
export class CLI {
  private rl: readline.Interface;
  private aiProvider: AIProvider;
  private logger: Logger;
  private messages: ChatMessage[] = [];
  private isRunning: boolean = false;

  constructor(aiProvider: AIProvider, logger: Logger) {
    this.aiProvider = aiProvider;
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
    
    this.rl.prompt();

    this.logger.info('CLI started');
  }

  /**
   * Остановить CLI
   */
  public stop(): void {
    this.isRunning = false;
    this.rl.close();
    this.logger.info('CLI stopped');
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
      this.handleCommand(command);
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
  private handleCommand(command: UserCommand): void {
    switch (command.command.toLowerCase()) {
      case '/help':
        this.showHelp();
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
      
      const response = await this.aiProvider.sendMessage(message);
      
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
    console.log('\n📊 Статус приложения:');
    console.log(`  AI провайдер: ${this.aiProvider.name}`);
    console.log(`  Доступность: ${this.aiProvider.isAvailable() ? '✅' : '❌'}`);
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
    console.log(`\n👑 Император: ${response}\n`);
  }
}
