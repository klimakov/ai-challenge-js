# Day 01: Обучение - Node.js и TypeScript для терминальных приложений

## 🚀 Node.js основы

### Что такое Node.js?
Node.js - это среда выполнения JavaScript на сервере, основанная на движке V8 от Google. Позволяет использовать JavaScript для создания серверных приложений.

### Ключевые особенности:
- **Асинхронность**: неблокирующий ввод/вывод
- **Событийная модель**: EventEmitter для обработки событий
- **NPM**: огромная экосистема пакетов
- **Кроссплатформенность**: работает везде

### Встроенные модули:
```javascript
const fs = require('fs');           // Файловая система
const path = require('path');       // Работа с путями
const readline = require('readline'); // Терминальный интерфейс
const process = require('process');  // Процесс и переменные окружения
```

## 📝 TypeScript основы

### Зачем TypeScript?
TypeScript добавляет статическую типизацию к JavaScript, что помогает:
- Находить ошибки на этапе компиляции
- Улучшать автодополнение в IDE
- Делать код более читаемым и поддерживаемым

### Базовые типы:
```typescript
// Примитивные типы
let name: string = "Палпатин";
let age: number = 1000;
let isEvil: boolean = true;

// Массивы
let powers: string[] = ["Молния", "Телепатия"];
let numbers: Array<number> = [1, 2, 3];

// Объекты
interface Emperor {
  name: string;
  powers: string[];
  isEvil: boolean;
}

// Функции
function greet(name: string): string {
  return `Привет, ${name}!`;
}
```

### Интерфейсы и типы:
```typescript
// Интерфейс для API ответа
interface ChatResponse {
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
  }>;
}

// Тип для конфигурации
type Config = {
  apiKey: string;
  model: string;
  timeout: number;
};
```

## 🌐 HTTP запросы с axios

### Установка и импорт:
```bash
npm install axios
npm install @types/axios  # для TypeScript
```

```typescript
import axios, { AxiosResponse } from 'axios';

// Базовый запрос
const response = await axios.get('https://api.example.com/data');

// POST запрос с данными
const response = await axios.post('https://api.example.com/chat', {
  messages: [
    { role: 'user', content: 'Привет!' }
  ]
});
```

### Обработка ошибок:
```typescript
try {
  const response = await axios.post(url, data);
  return response.data;
} catch (error) {
  if (axios.isAxiosError(error)) {
    console.error('API Error:', error.response?.data);
  } else {
    console.error('Unknown Error:', error);
  }
  throw error;
}
```

## 🖥️ Терминальный интерфейс с readline

### Создание CLI:
```typescript
import * as readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Обработка ввода
rl.question('Введите сообщение: ', (answer) => {
  console.log(`Вы ввели: ${answer}`);
  rl.close();
});
```

### События readline:
```typescript
rl.on('line', (input) => {
  if (input === 'exit') {
    rl.close();
  } else {
    processInput(input);
  }
});

rl.on('close', () => {
  console.log('До свидания!');
  process.exit(0);
});
```

### Обработка Ctrl+C:
```typescript
rl.on('SIGINT', () => {
  console.log('\nЗавершение программы...');
  rl.close();
});
```

## ⚙️ Управление конфигурацией

### dotenv для переменных окружения:
```bash
npm install dotenv
```

```typescript
import dotenv from 'dotenv';
dotenv.config();

// Использование
const apiKey = process.env.PERPLEXITY_API_KEY;
if (!apiKey) {
  throw new Error('PERPLEXITY_API_KEY не найден');
}
```

### Типизированная конфигурация:
```typescript
interface Config {
  apiKey: string;
  model: string;
  timeout: number;
  baseUrl: string;
}

function loadConfig(): Config {
  return {
    apiKey: process.env.PERPLEXITY_API_KEY!,
    model: process.env.PERPLEXITY_MODEL || 'sonar-pro',
    timeout: parseInt(process.env.PERPLEXITY_TIMEOUT || '30000'),
    baseUrl: process.env.PERPLEXITY_BASE_URL || 'https://api.perplexity.ai'
  };
}
```

## 🧪 Тестирование с Jest

### Установка:
```bash
npm install --save-dev jest @types/jest ts-jest
```

### Настройка jest.config.js:
```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts']
};
```

### Пример теста:
```typescript
import { PerplexityService } from '../service/perplexity';

describe('PerplexityService', () => {
  let service: PerplexityService;

  beforeEach(() => {
    service = new PerplexityService('test-key', 'test-model');
  });

  test('should return emperor response', async () => {
    const response = await service.getEmperorResponse('Что такое сила?');
    expect(response).toContain('ситх');
    expect(response.length).toBeLessThanOrEqual(150); // 30 слов * 5 символов
  });
});
```

## 📝 Логирование

### Простое логирование в файл:
```typescript
import * as fs from 'fs';

class Logger {
  private logFile: string;

  constructor(logFile: string = 'chat.log') {
    this.logFile = logFile;
  }

  log(level: string, message: string) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${level}: ${message}\n`;
    fs.appendFileSync(this.logFile, logEntry);
  }

  info(message: string) {
    this.log('INFO', message);
  }

  error(message: string) {
    this.log('ERROR', message);
  }
}
```

## 🚀 Сборка и запуск

### package.json скрипты:
```json
{
  "scripts": {
    "build": "tsc",
    "start": "node dist/main.js",
    "dev": "ts-node src/main.ts",
    "test": "jest",
    "test:watch": "jest --watch",
    "lint": "eslint src/**/*.ts",
    "format": "prettier --write src/**/*.ts"
  }
}
```

### tsconfig.json:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

## 🔒 Обработка ошибок

### Try-catch блоки:
```typescript
async function safeApiCall() {
  try {
    const response = await apiCall();
    return response;
  } catch (error) {
    logger.error(`API call failed: ${error.message}`);
    return 'Император недоступен. Попробуйте позже.';
  }
}
```

### Валидация входных данных:
```typescript
function validateInput(input: string): boolean {
  if (!input || input.trim().length === 0) {
    return false;
  }
  if (input.length > 1000) {
    return false;
  }
  return true;
}
```

## 📊 Асинхронное программирование

### Promises и async/await:
```typescript
// Промис
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// async/await
async function processMessage(message: string) {
  try {
    const response = await apiService.sendMessage(message);
    return response;
  } catch (error) {
    logger.error('Failed to process message:', error);
    throw error;
  }
}
```

### Параллельные запросы:
```typescript
async function processMultipleMessages(messages: string[]) {
  const promises = messages.map(msg => processMessage(msg));
  const results = await Promise.allSettled(promises);
  
  return results.map(result => 
    result.status === 'fulfilled' ? result.value : 'Ошибка'
  );
}
```

## 🎯 Лучшие практики

### Структура проекта:
- Разделяйте код на модули по функциональности
- Используйте интерфейсы для API контрактов
- Выносите конфигурацию в отдельные файлы
- Создавайте типы для всех данных

### Обработка ошибок:
- Всегда обрабатывайте ошибки
- Логируйте важные события
- Предоставляйте понятные сообщения пользователю
- Используйте graceful degradation

### Производительность:
- Кэшируйте результаты API запросов
- Используйте пулы соединений
- Ограничивайте размер входных данных
- Мониторьте использование памяти
