import axios, { AxiosInstance } from 'axios';
import { PerplexityResponse, AIProvider } from '../types';
import { Logger } from '../utils/logger';
import { ApiConfig } from '../models/ChatResponse';

/**
 * Провайдер для работы с Perplexity AI API
 */
export class PerplexityProvider implements AIProvider {
  public readonly name = 'perplexity';
  private client: AxiosInstance;
  private logger: Logger;
  private config: ApiConfig;
  private systemPrompt: string;

  constructor(config: ApiConfig, logger: Logger) {
    this.config = config;
    this.logger = logger;
    this.systemPrompt = this.createSystemPrompt();

    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout,
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json'
      }
    });

    this.logger.info('PerplexityProvider initialized', { 
      model: config.model, 
      baseUrl: config.baseUrl 
    });
  }

  /**
   * Отправить сообщение
   */
  public async sendMessage(message: string): Promise<string> {
    try {
      this.logger.debug('Sending message to Perplexity', { 
        message: message.substring(0, 50) 
      });

      const response = await this.client.post<PerplexityResponse>('/chat/completions', {
        model: this.config.model,
        messages: [
          { role: 'system', content: this.systemPrompt },
          { role: 'user', content: message }
        ],
        max_tokens: 150,
        temperature: 0.7,
        stream: false
      });

      const content = this.extractContent(response.data);
      const cleanedContent = this.cleanResponse(content);

      this.logger.info('Received response from Perplexity', { 
        length: cleanedContent.length,
        tokens: response.data.usage?.total_tokens 
      });

      return cleanedContent;

    } catch (error) {
      this.logger.error('Perplexity API error', error);
      throw this.handleError(error);
    }
  }

  /**
   * Проверить доступность провайдера
   */
  public isAvailable(): boolean {
    return this.config.enabled && !!this.config.apiKey;
  }

  /**
   * Получить модель
   */
  public getModel(): string {
    return this.config.model;
  }

  /**
   * Создать системный промпт для императора Палпатина
   */
  private createSystemPrompt(): string {
    return `Ты император Палпатин. ОТВЕЧАЙ ТОЛЬКО ОДНИМ КОРОТКИМ ПРЕДЛОЖЕНИЕМ. МАКСИМУМ 30 СЛОВ. Старайся излагать идеи в виде коанов или вопросов на размышление. Не упоминай само слово коан. Если в коане хочешь использовать слово монах или мастер, используй вместо этого слово ситх. Подталкивай к темной стороне.`;
  }

  /**
   * Извлечь содержимое ответа
   */
  private extractContent(response: PerplexityResponse): string {
    if (!response.choices || response.choices.length === 0) {
      throw new Error('Пустой ответ от Perplexity API');
    }

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Отсутствует содержимое в ответе');
    }

    return content;
  }

  /**
   * Очистить ответ от лишних символов и ссылок
   */
  private cleanResponse(response: string): string {
    // Удаляем ссылки вида [1], [2] и т.д.
    let cleaned = response.replace(/\[\d+\]/g, '');
    
    // Удаляем множественные пробелы и переносы строк
    cleaned = cleaned.replace(/\s+/g, ' ');
    
    // Удаляем лишние пробелы в начале и конце
    cleaned = cleaned.trim();
    
    return cleaned;
  }

  /**
   * Обработать ошибки API
   */
  private handleError(error: any): Error {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const data = error.response?.data;
      
      let message = 'Ошибка Perplexity API';
      
      if (status === 401) {
        message = 'Неверный API ключ Perplexity';
      } else if (status === 429) {
        message = 'Превышен лимит запросов к Perplexity API';
      } else if (status === 500) {
        message = 'Внутренняя ошибка Perplexity API';
      } else if (data?.error?.message) {
        message = `Perplexity API: ${data.error.message}`;
      } else if (error.message) {
        message = `Perplexity API: ${error.message}`;
      }
      
      return new Error(message);
    }
    
    return new Error('Неизвестная ошибка при обращении к Perplexity API');
  }
}
