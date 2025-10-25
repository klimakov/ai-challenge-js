# Day 02: Переключение между AI провайдерами

## 🎯 Цель
Расширить приложение возможностью переключения между разными AI провайдерами (Perplexity, OpenAI, Anthropic) с единым интерфейсом.

## 🔄 Функциональность переключения

### Поддерживаемые провайдеры:
- **Perplexity AI** - основной провайдер
- **OpenAI GPT** - альтернативный провайдер
- **Anthropic Claude** - дополнительный провайдер

### Команды переключения:
- `/provider perplexity` - переключиться на Perplexity
- `/provider openai` - переключиться на OpenAI
- `/provider claude` - переключиться на Anthropic
- `/provider list` - показать доступные провайдеры
- `/provider current` - показать текущий провайдер

## 🏗️ Архитектура

### Паттерн Strategy:
```typescript
interface AIProvider {
  name: string;
  sendMessage(message: string): Promise<string>;
  isAvailable(): boolean;
}

class PerplexityProvider implements AIProvider { ... }
class OpenAIProvider implements AIProvider { ... }
class ClaudeProvider implements AIProvider { ... }
```

### Provider Manager:
```typescript
class ProviderManager {
  private providers: Map<string, AIProvider>;
  private currentProvider: string;
  
  switchProvider(name: string): boolean;
  getCurrentProvider(): AIProvider;
  getAvailableProviders(): string[];
}
```

## ⚙️ Конфигурация

### Переменные окружения:
```bash
# Perplexity
PERPLEXITY_API_KEY=your_key_here
PERPLEXITY_MODEL=sonar-pro

# OpenAI
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-4

# Anthropic
ANTHROPIC_API_KEY=your_key_here
ANTHROPIC_MODEL=claude-3-sonnet
```

### Конфигурационный файл:
```typescript
interface ProviderConfig {
  name: string;
  apiKey: string;
  model: string;
  baseUrl: string;
  timeout: number;
  enabled: boolean;
}
```

## 🎮 Пользовательский интерфейс

### Новые команды:
- **Переключение провайдеров** - `/provider <name>`
- **Список провайдеров** - `/provider list`
- **Текущий провайдер** - `/provider current`
- **Статус провайдеров** - `/provider status`

### Примеры использования:
```
👑 Император: Добро пожаловать, ученик. Выберите источник мудрости.

> /provider list
Доступные провайдеры:
  - perplexity (текущий) ✅
  - openai ✅
  - claude ❌ (не настроен)

> /provider openai
Переключено на OpenAI GPT-4

> Что такое сила?
👑 Император: Сила - это путь к могуществу, молодой ученик...
```

## 🔧 Технические требования

### Новые зависимости:
- **axios** - HTTP клиент (уже есть)
- **dotenv** - переменные окружения (уже есть)
- **uuid** - генерация уникальных ID

### Структура проекта:
```
src/
├── providers/
│   ├── base/
│   │   └── ai-provider.ts      # Базовый интерфейс
│   ├── perplexity/
│   │   └── perplexity-provider.ts
│   ├── openai/
│   │   └── openai-provider.ts
│   ├── claude/
│   │   └── claude-provider.ts
│   └── provider-manager.ts     # Менеджер провайдеров
├── config/
│   └── providers.ts            # Конфигурация провайдеров
└── ui/
    └── provider-commands.ts    # Обработка команд
```

## 📋 Критерии успеха

1. ✅ Переключение между провайдерами работает
2. ✅ Каждый провайдер имеет единый интерфейс
3. ✅ Обработка ошибок для каждого провайдера
4. ✅ Валидация API ключей
5. ✅ Сохранение выбранного провайдера в сессии
6. ✅ Информативные сообщения о статусе провайдеров
7. ✅ Graceful fallback при недоступности провайдера

## 🧪 Тестирование

### Unit тесты:
- Тестирование каждого провайдера отдельно
- Тестирование ProviderManager
- Мокирование HTTP запросов
- Тестирование переключения провайдеров

### Интеграционные тесты:
- Тестирование с реальными API (с тестовыми ключами)
- Тестирование обработки ошибок
- Тестирование fallback механизмов

## 🔒 Безопасность

### Управление API ключами:
- Валидация наличия ключей при инициализации
- Шифрование ключей в конфигурации (опционально)
- Ротация ключей без перезапуска приложения
- Логирование использования ключей

### Обработка ошибок:
- Таймауты для каждого провайдера
- Retry логика с экспоненциальным backoff
- Circuit breaker для недоступных провайдеров
- Детальное логирование ошибок

## 📊 Мониторинг

### Метрики:
- Время ответа каждого провайдера
- Количество успешных/неудачных запросов
- Использование каждого провайдера
- Ошибки по типам

### Логирование:
- Переключения провайдеров
- Ошибки API запросов
- Производительность запросов
- Использование API ключей

## 🎯 Дополнительные возможности

### Автоматическое переключение:
- При недоступности текущего провайдера
- При превышении лимитов API
- При ошибках аутентификации

### Кэширование:
- Кэширование ответов провайдеров
- Инвалидация кэша при переключении
- Настройка TTL для кэша

### Аналитика:
- Статистика использования провайдеров
- Сравнение качества ответов
- Рекомендации по выбору провайдера
