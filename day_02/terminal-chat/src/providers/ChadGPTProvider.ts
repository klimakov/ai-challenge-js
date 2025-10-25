import { AIProvider } from '../types';
import { Logger } from '../utils/logger';
import { ApiConfig } from '../models/ChatResponse';

/**
 * Провайдер для работы с ChadGPT API (симуляция)
 */
export class ChadGPTProvider implements AIProvider {
  public readonly name = 'chadgpt';
  private logger: Logger;
  private config: ApiConfig;

  constructor(config: ApiConfig, logger: Logger) {
    this.config = config;
    this.logger = logger;

    this.logger.info('ChadGPTProvider initialized', { 
      model: config.model, 
      baseUrl: config.baseUrl 
    });
  }

  /**
   * Отправить сообщение
   */
  public async sendMessage(message: string): Promise<string> {
    try {
      this.logger.debug('Sending message to ChadGPT', { 
        message: message.substring(0, 50) 
      });

      // Симуляция задержки API
      await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

      const response = this.generateResponse(message);

      this.logger.info('Received response from ChadGPT', { 
        length: response.length
      });

      return response;

    } catch (error) {
      this.logger.error('ChadGPT API error', error);
      throw new Error('Ошибка при обращении к ChadGPT API');
    }
  }

  /**
   * Проверить доступность провайдера
   */
  public isAvailable(): boolean {
    return this.config.enabled;
  }

  /**
   * Получить модель
   */
  public getModel(): string {
    return this.config.model;
  }


  /**
   * Генерировать ответ (симуляция)
   */
  private generateResponse(message: string): string {
    const responses: string[] = [
      "Ситх спросил: 'Что такое сила?' Ученик ответил: 'Способность влиять на мир.' Ситх улыбнулся: 'А что если мир влияет на тебя?'",
      "Темная сторона силы - это путь ко многим способностям, которые некоторые считают... неестественными.",
      "Ситх спросил: 'Что такое темная сторона?' Ученик ответил: 'Зло и разрушение.' Ситх покачал головой: 'А что если это просто другая сторона той же монеты?'",
      "Сила - это путь к могуществу, молодой ученик. Но что такое могущество без мудрости?",
      "Ситх спросил: 'Какое пиво достойно ситха?' Ученик ответил: 'Светлое!' Ситх рассердился: 'Светлое пиво - для слабаков! Только темное пиво достойно темной стороны!'",
      "Темная сторона силы - это путь к истинному вкусу, молодой ученик.",
      "Ситх спросил: 'Что важнее - знание или сила?' Ученик ответил: 'Знание.' Ситх улыбнулся: 'А что если сила - это знание?'",
      "Темная сторона силы - это путь к пониманию, которое некоторые считают... неестественным.",
      "Ситх спросил: 'Что такое мудрость?' Ученик ответил: 'Понимание мира.' Ситх покачал головой: 'А что если мир - это иллюзия?'",
      "Темная сторона силы - это путь к истине, которая скрыта от слабых."
    ];

    // Выбираем ответ на основе ключевых слов в сообщении
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('сила') || lowerMessage.includes('power')) {
      return responses[0]!;
    } else if (lowerMessage.includes('темная') || lowerMessage.includes('dark')) {
      return responses[1]!;
    } else if (lowerMessage.includes('зло') || lowerMessage.includes('evil')) {
      return responses[2]!;
    } else if (lowerMessage.includes('могущество') || lowerMessage.includes('might')) {
      return responses[3]!;
    } else if (lowerMessage.includes('пиво') || lowerMessage.includes('beer')) {
      return responses[4]!;
    } else if (lowerMessage.includes('вкус') || lowerMessage.includes('taste')) {
      return responses[5]!;
    } else if (lowerMessage.includes('знание') || lowerMessage.includes('knowledge')) {
      return responses[6]!;
    } else if (lowerMessage.includes('понимание') || lowerMessage.includes('understanding')) {
      return responses[7]!;
    } else if (lowerMessage.includes('мудрость') || lowerMessage.includes('wisdom')) {
      return responses[8]!;
    } else if (lowerMessage.includes('истина') || lowerMessage.includes('truth')) {
      return responses[9]!;
    }

    // Случайный ответ по умолчанию
    return responses[Math.floor(Math.random() * responses.length)]!;
  }
}
