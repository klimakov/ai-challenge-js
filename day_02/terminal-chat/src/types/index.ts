// Конфигурация приложения
export interface AppConfig {
  perplexity: {
    apiKey: string;
    model: string;
    baseUrl: string;
    timeout: number;
  };
  logging: {
    level: LogLevel;
    format: LogFormat;
    file: string;
  };
}

// Уровни логирования
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

// Формат логирования
export type LogFormat = 'json' | 'text';

// Сообщение чата
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

// Ответ от Perplexity API
export interface PerplexityResponse {
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// Ошибка API
export interface APIError {
  message: string;
  code?: string;
  status?: number;
}

// Интерфейс для AI провайдера
export interface AIProvider {
  name: string;
  sendMessage(message: string): Promise<string>;
  isAvailable(): boolean;
  getModel(): string;
}

// Команда пользователя
export interface UserCommand {
  command: string;
  args: string[];
}

// Настройки CLI
export interface CLISettings {
  showTimestamp: boolean;
  maxMessageLength: number;
  autoScroll: boolean;
}
