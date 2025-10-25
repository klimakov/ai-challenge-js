# AI Challenge - JavaScript/TypeScript

## 🎯 Обзор проекта

Этот проект содержит материалы для изучения современных JavaScript/TypeScript технологий через создание терминального чата с императором Палпатином.

## 📚 Структура обучения

### День 1: Терминальный чат
- **Технологии**: Node.js, TypeScript, readline, axios
- **Цель**: Создать базовое терминальное приложение
- **Функции**: CLI интерфейс, API интеграция, логирование

### День 2: Переключение AI провайдеров
- **Технологии**: Strategy Pattern, HTTP клиенты, конфигурация
- **Цель**: Реализовать переключение между AI сервисами
- **Функции**: Perplexity, OpenAI, Anthropic, fallback механизм

### День 3: Локальные LLM модели
- **Технологии**: Ollama, Docker, WebSocket
- **Цель**: Интегрировать локальные AI модели
- **Функции**: Ollama API, управление моделями, offline режим

### День 4: Плагинная архитектура
- **Технологии**: Plugin System, Dynamic Loading, Sandbox
- **Цель**: Создать расширяемую архитектуру
- **Функции**: Динамические плагины, изоляция, hot reload

### День 5: Web интерфейс
- **Технологии**: React, WebSocket, Express, Docker
- **Цель**: Создать веб-версию приложения
- **Функции**: Real-time чат, адаптивный дизайн, PWA

### День 6: Микросервисная архитектура
- **Технологии**: Microservices, Docker Compose, API Gateway
- **Цель**: Разделить монолит на микросервисы
- **Функции**: Независимые сервисы, мониторинг, масштабирование

## 🚀 Быстрый старт

### Предварительные требования:
- Node.js 20+
- npm или yarn
- Docker (для Day 3+)
- Git

### Установка:
```bash
# Клонирование репозитория
git clone <repository-url>
cd ai-challenge-js

# Установка зависимостей для конкретного дня
cd day_01
npm install

# Запуск приложения
npm run dev
```

## 📁 Структура проекта

```
ai-challenge-js/
├── day_01/                    # Терминальный чат
│   ├── 01_zadanie.md         # Задание
│   ├── 02_tehnologii.md      # Технологии
│   └── 03_obuchenie.md       # Обучение
├── day_02/                    # AI провайдеры
│   ├── 01_zadanie.md
│   ├── 02_tehnologii.md
│   └── 03_obuchenie.md
├── day_03/                    # Локальные LLM
│   ├── 01_zadanie.md
│   ├── 02_tehnologii.md
│   └── 03_obuchenie.md
├── day_04/                    # Плагинная архитектура
│   ├── 01_zadanie.md
│   ├── 02_tehnologii.md
│   └── 03_obuchenie.md
├── day_05/                    # Web интерфейс
│   ├── 01_zadanie.md
│   ├── 02_tehnologii.md
│   └── 03_obuchenie.md
├── day_06/                    # Микросервисы
│   ├── 01_zadanie.md
│   ├── 02_tehnologii.md
│   └── 03_obuchenie.md
└── README.md                  # Этот файл
```

## 🛠️ Технологический стек

### Основные технологии:
- **Node.js 20+** - среда выполнения
- **TypeScript 5+** - типизация
- **Express.js** - веб-фреймворк
- **React 18+** - UI библиотека
- **Docker** - контейнеризация

### Дополнительные технологии:
- **Ollama** - локальные LLM
- **Redis** - кэширование
- **PostgreSQL** - база данных
- **MongoDB** - документы
- **Nginx** - API Gateway

## 📋 Требования к системе

### Минимальные требования:
- **RAM**: 8GB (рекомендуется 16GB+)
- **CPU**: 4 ядра (рекомендуется 8+)
- **Диск**: 20GB свободного места
- **OS**: Windows 10+, macOS 10.15+, Ubuntu 20.04+

### Для локальных LLM (Day 3+):
- **RAM**: 16GB+ (рекомендуется 32GB+)
- **GPU**: опционально, для ускорения
- **Docker**: для контейнеризации

## 🔧 Настройка окружения

### 1. Установка Node.js:
```bash
# Через nvm (рекомендуется)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20
nvm use 20

# Или через официальный сайт
# https://nodejs.org/
```

### 2. Установка Docker:
```bash
# Ubuntu/Debian
sudo apt-get update
sudo apt-get install docker.io docker-compose

# macOS
brew install docker docker-compose

# Windows
# Скачать Docker Desktop с официального сайта
```

### 3. Настройка API ключей:
```bash
# Создание .env файла
cp .env.example .env

# Редактирование .env файла
nano .env
```

## 📚 Материалы для изучения

### День 1 - Основы:
- [Node.js документация](https://nodejs.org/docs/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Axios документация](https://axios-http.com/docs/intro)

### День 2 - Паттерны:
- [Strategy Pattern](https://refactoring.guru/design-patterns/strategy)
- [Dependency Injection](https://angular.io/guide/dependency-injection)

### День 3 - Локальные модели:
- [Ollama документация](https://ollama.ai/docs)
- [Docker документация](https://docs.docker.com/)

### День 4 - Плагины:
- [Plugin Architecture](https://martinfowler.com/articles/plugins.html)
- [Dynamic Loading](https://nodejs.org/api/modules.html#modules-dynamic-import)

### День 5 - Веб-разработка:
- [React документация](https://react.dev/)
- [WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)

### День 6 - Микросервисы:
- [Microservices Patterns](https://microservices.io/)
- [Docker Compose](https://docs.docker.com/compose/)

## 🧪 Тестирование

### Запуск тестов:
```bash
# Unit тесты
npm test

# Интеграционные тесты
npm run test:integration

# E2E тесты
npm run test:e2e

# Покрытие кода
npm run test:coverage
```

### Настройка тестов:
- **Jest** - тестовый фреймворк
- **Supertest** - HTTP тестирование
- **Playwright** - E2E тестирование
- **MSW** - мокирование API

## 📊 Мониторинг

### Метрики:
- Время ответа API
- Использование памяти
- Количество ошибок
- Производительность

### Логирование:
- Структурированные логи
- Централизованный сбор
- Корреляция событий
- Алерты

## 🔒 Безопасность

### Рекомендации:
- Используйте переменные окружения для API ключей
- Валидируйте все входные данные
- Реализуйте rate limiting
- Используйте HTTPS в продакшне
- Регулярно обновляйте зависимости

## 🤝 Участие в разработке

### Как внести вклад:
1. Форкните репозиторий
2. Создайте ветку для новой функции
3. Внесите изменения
4. Добавьте тесты
5. Создайте Pull Request

### Стандарты кода:
- Используйте TypeScript
- Следуйте ESLint правилам
- Покрывайте код тестами
- Документируйте функции

## 📄 Лицензия

MIT License - см. файл [LICENSE](LICENSE) для деталей.

## 🆘 Поддержка

### Получение помощи:
- Создайте Issue в GitHub
- Обратитесь к документации
- Проверьте FAQ
- Присоединитесь к обсуждениям

### Полезные ссылки:
- [GitHub Issues](https://github.com/your-repo/issues)
- [Discussions](https://github.com/your-repo/discussions)
- [Wiki](https://github.com/your-repo/wiki)

---

**Удачи в изучении современных JavaScript/TypeScript технологий! 🚀**
