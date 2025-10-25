import { ChatResponse } from '../models/ChatResponse';

/**
 * Утилиты для работы с JSON
 */
export class JsonProcessor {
  /**
   * Форматировать ответ в JSON
   */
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

  /**
   * Парсить JSON ответ
   */
  static parseResponse(jsonString: string): ChatResponse {
    try {
      return JSON.parse(jsonString);
    } catch (error) {
      throw new Error('Неверный формат JSON');
    }
  }

  /**
   * Проверить, является ли строка валидным JSON
   */
  static isValidJson(str: string): boolean {
    try {
      JSON.parse(str);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Красиво отформатировать JSON
   */
  static prettyPrint(obj: any): string {
    return JSON.stringify(obj, null, 2);
  }

  /**
   * Создать JSON ответ с дополнительными метаданными
   */
  static createRichResponse(
    response: string,
    api: string,
    model: string,
    metadata?: Record<string, any>
  ): string {
    const chatResponse: ChatResponse & { metadata?: Record<string, any> } = {
      response,
      api,
      timestamp: new Date().toISOString(),
      model,
      ...(metadata && { metadata })
    };
    
    return JSON.stringify(chatResponse, null, 2);
  }
}
