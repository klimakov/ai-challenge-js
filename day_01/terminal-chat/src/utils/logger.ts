import * as fs from 'fs';
import * as path from 'path';
import { LogLevel, LogFormat } from '../types';

/**
 * Простой логгер для записи в файл
 */
export class Logger {
  private logFile: string;
  private level: LogLevel;
  private format: LogFormat;

  constructor(logFile: string, level: LogLevel = 'info', format: LogFormat = 'text') {
    this.logFile = logFile;
    this.level = level;
    this.format = format;

    // Создаем директорию для логов если не существует
    const logDir = path.dirname(this.logFile);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
  }

  /**
   * Записать лог в файл
   */
  private writeLog(level: LogLevel, message: string, data?: any): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const timestamp = new Date().toISOString();
    const logEntry = this.formatLogEntry(level, message, timestamp, data);

    try {
      fs.appendFileSync(this.logFile, logEntry + '\n');
    } catch (error) {
      // Fallback на консоль если не можем записать в файл
      console.error('Failed to write to log file:', error);
    }
  }

  /**
   * Проверить нужно ли логировать на данном уровне
   */
  private shouldLog(level: LogLevel): boolean {
    const levels: Record<LogLevel, number> = {
      debug: 0,
      info: 1,
      warn: 2,
      error: 3
    };

    return levels[level] >= levels[this.level];
  }

  /**
   * Форматировать запись лога
   */
  private formatLogEntry(level: LogLevel, message: string, timestamp: string, data?: any): string {
    if (this.format === 'json') {
      return JSON.stringify({
        timestamp,
        level,
        message,
        data
      });
    } else {
      const dataStr = data ? ` ${JSON.stringify(data)}` : '';
      return `[${timestamp}] ${level.toUpperCase()}: ${message}${dataStr}`;
    }
  }

  /**
   * Debug лог
   */
  public debug(message: string, data?: any): void {
    this.writeLog('debug', message, data);
  }

  /**
   * Info лог
   */
  public info(message: string, data?: any): void {
    this.writeLog('info', message, data);
  }

  /**
   * Warning лог
   */
  public warn(message: string, data?: any): void {
    this.writeLog('warn', message, data);
  }

  /**
   * Error лог
   */
  public error(message: string, data?: any): void {
    this.writeLog('error', message, data);
  }
}
