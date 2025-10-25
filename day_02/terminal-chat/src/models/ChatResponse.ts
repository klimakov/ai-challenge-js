/**
 * Модель ответа чата в JSON формате
 */
export interface ChatResponse {
  response: string;
  api: string;
  timestamp: string;
  model: string;
}

/**
 * Статистика использования API
 */
export interface ApiStats {
  [apiName: string]: {
    requests: number;
    errors: number;
    lastUsed: Date | null;
  };
}

/**
 * Конфигурация JSON режима
 */
export interface JsonConfig {
  enabled: boolean;
  prettyPrint: boolean;
  includeMetadata: boolean;
}

/**
 * Конфигурация API
 */
export interface ApiConfig {
  name: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  timeout: number;
  enabled: boolean;
}
