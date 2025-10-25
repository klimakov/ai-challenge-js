# День 3: Локальные LLM модели

## 🎯 Цель
Интегрировать локальные LLM модели (Ollama) для работы без интернета и с полным контролем над данными.

## 🏠 Локальные модели

### Поддерживаемые модели через Ollama:
- **Qwen-4B** - компактная модель для быстрых ответов
- **Mistral-7B** - сбалансированная модель
- **TinyLlama-1.1B** - минимальная модель для тестирования
- **Llama-3.1-8B** - мощная модель (требует больше ресурсов)

### Требования к системе:
- **RAM**: минимум 8GB (рекомендуется 16GB+)
- **CPU**: современный процессор с поддержкой AVX
- **GPU**: опционально, для ускорения (CUDA/OpenCL)
- **Диск**: 10-50GB свободного места

## 🐳 Docker интеграция

### Ollama в Docker:
```yaml
# docker-compose.yml
version: '3.8'
services:
  ollama:
    image: ollama/ollama:latest
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama
    environment:
      - OLLAMA_HOST=0.0.0.0
    restart: unless-stopped

volumes:
  ollama_data:
```

### Управление моделями:
```bash
# Скачать модель
docker exec ollama ollama pull qwen2.5:4b

# Список моделей
docker exec ollama ollama list

# Удалить модель
docker exec ollama ollama rm qwen2.5:4b
```

## 🔧 Техническая реализация

### Ollama API клиент:
```typescript
interface OllamaConfig {
  baseUrl: string;
  model: string;
  timeout: number;
}

class OllamaProvider implements AIProvider {
  private config: OllamaConfig;
  
  async sendMessage(message: string): Promise<string>;
  async pullModel(model: string): Promise<void>;
  async listModels(): Promise<string[]>;
  async isModelAvailable(model: string): Promise<boolean>;
}
```

### Автоматическое управление моделями:
```typescript
class ModelManager {
  async ensureModelAvailable(model: string): Promise<boolean>;
  async downloadModel(model: string): Promise<void>;
  async getModelInfo(model: string): Promise<ModelInfo>;
  async optimizeModel(model: string): Promise<void>;
}
```

## 🎮 Пользовательский интерфейс

### Новые команды:
- **Модели** - `/model list` - список доступных моделей
- **Скачать** - `/model pull <name>` - скачать модель
- **Переключить** - `/model switch <name>` - переключить модель
- **Информация** - `/model info <name>` - информация о модели
- **Статус** - `/model status` - статус Ollama сервера

### Примеры использования:
```
> /model list
Доступные модели:
  - qwen2.5:4b ✅ (загружена)
  - mistral:7b ❌ (не загружена)
  - tinyllama:1.1b ✅ (загружена)

> /model switch qwen2.5:4b
Переключено на Qwen2.5 4B

> Что такое сила?
👑 Император: Сила - это путь к могуществу, молодой ученик...
```

## ⚙️ Конфигурация

### Переменные окружения:
```bash
# Ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_DEFAULT_MODEL=qwen2.5:4b
OLLAMA_TIMEOUT=60000

# Docker
DOCKER_COMPOSE_FILE=./docker-compose.yml
OLLAMA_CONTAINER_NAME=ollama
```

### Конфигурация моделей:
```typescript
interface ModelConfig {
  name: string;
  displayName: string;
  size: string;
  memory: number;
  recommended: boolean;
  tags: string[];
}

const MODELS: ModelConfig[] = [
  {
    name: 'qwen2.5:4b',
    displayName: 'Qwen2.5 4B',
    size: '2.4GB',
    memory: 4096,
    recommended: true,
    tags: ['fast', 'efficient']
  },
  // ... другие модели
];
```

## 📋 Критерии успеха

1. ✅ Подключение к Ollama серверу
2. ✅ Скачивание и управление моделями
3. ✅ Переключение между локальными моделями
4. ✅ Обработка ошибок подключения
5. ✅ Автоматическое скачивание моделей
6. ✅ Мониторинг использования ресурсов
7. ✅ Graceful fallback на облачные API

## 🧪 Тестирование

### Unit тесты:
- Тестирование OllamaProvider
- Тестирование ModelManager
- Мокирование Ollama API
- Тестирование обработки ошибок

### Интеграционные тесты:
- Тестирование с реальным Ollama сервером
- Тестирование скачивания моделей
- Тестирование переключения моделей
- Тестирование производительности

### Docker тесты:
- Тестирование Docker Compose
- Тестирование автоматического запуска
- Тестирование изоляции данных

## 🔒 Безопасность

### Изоляция данных:
- Все данные остаются локально
- Нет передачи данных в облако
- Полный контроль над моделями
- Возможность работы в offline режиме

### Управление ресурсами:
- Ограничение использования памяти
- Мониторинг CPU нагрузки
- Автоматическое освобождение ресурсов
- Graceful shutdown при нехватке ресурсов

## 📊 Мониторинг

### Метрики производительности:
- Время ответа локальных моделей
- Использование памяти и CPU
- Размер загруженных моделей
- Количество активных соединений

### Логирование:
- Загрузка и выгрузка моделей
- Ошибки подключения к Ollama
- Производительность запросов
- Использование ресурсов

## 🎯 Дополнительные возможности

### Оптимизация производительности:
- Кэширование загруженных моделей
- Предзагрузка популярных моделей
- Оптимизация параметров моделей
- Использование GPU ускорения

### Управление моделями:
- Автоматическое обновление моделей
- Версионирование моделей
- Резервное копирование конфигурации
- Восстановление после сбоев

### Интеграция с облачными API:
- Fallback на облачные API при недоступности локальных
- Синхронизация настроек между локальными и облачными
- Гибридный режим работы
- Сравнение качества ответов

## 🚀 Развертывание

### Docker Compose:
```yaml
version: '3.8'
services:
  ollama:
    image: ollama/ollama:latest
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama
    environment:
      - OLLAMA_HOST=0.0.0.0
    restart: unless-stopped

  terminal-chat:
    build: .
    ports:
      - "3000:3000"
    depends_on:
      - ollama
    environment:
      - OLLAMA_BASE_URL=http://ollama:11434
    restart: unless-stopped

volumes:
  ollama_data:
```

### Скрипты управления:
```bash
# Запуск всех сервисов
./scripts/start.sh

# Остановка всех сервисов
./scripts/stop.sh

# Обновление моделей
./scripts/update-models.sh

# Очистка данных
./scripts/cleanup.sh
```
