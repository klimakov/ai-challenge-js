# День 5: Web интерфейс

## 🎯 Цель
Создать веб-интерфейс для чата с императором Палпатином с использованием современных веб-технологий.

## 🌐 Веб-технологии

### Frontend стек:
- **React 18+** - UI библиотека
- **TypeScript** - типизация
- **Vite** - сборщик и dev сервер
- **Tailwind CSS** - стилизация
- **WebSocket** - real-time коммуникация

### Backend стек:
- **Express.js** - веб-сервер
- **Socket.io** - WebSocket библиотека
- **CORS** - кросс-доменные запросы
- **Helmet** - безопасность

## 🏗️ Архитектура

### Frontend (React):
```typescript
// Компоненты
interface ChatInterface {
  messages: Message[];
  currentProvider: string;
  isConnected: boolean;
  
  sendMessage(message: string): void;
  switchProvider(provider: string): void;
  clearChat(): void;
}

// WebSocket клиент
class WebSocketClient {
  connect(): void;
  disconnect(): void;
  sendMessage(message: string): void;
  onMessage(callback: (message: Message) => void): void;
}
```

### Backend (Express + Socket.io):
```typescript
// WebSocket сервер
class WebSocketServer {
  private io: Server;
  private chatService: ChatService;
  
  handleConnection(socket: Socket): void;
  handleMessage(socket: Socket, message: string): void;
  handleProviderSwitch(socket: Socket, provider: string): void;
}
```

## 🎨 Пользовательский интерфейс

### Основные компоненты:
- **ChatWindow** - окно чата с сообщениями
- **MessageInput** - поле ввода сообщений
- **ProviderSelector** - выбор AI провайдера
- **SettingsPanel** - настройки приложения
- **StatusBar** - статус подключения

### Дизайн:
- **Темная тема** - в стиле темной стороны силы
- **Адаптивный дизайн** - для мобильных устройств
- **Анимации** - плавные переходы и эффекты
- **Иконки** - Star Wars тематика

### Пример интерфейса:
```jsx
function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentProvider, setCurrentProvider] = useState('perplexity');
  const [isConnected, setIsConnected] = useState(false);

  return (
    <div className="chat-container">
      <Header 
        provider={currentProvider}
        onProviderChange={setCurrentProvider}
        isConnected={isConnected}
      />
      <ChatWindow messages={messages} />
      <MessageInput onSend={handleSendMessage} />
      <SettingsPanel />
    </div>
  );
}
```

## 🔌 WebSocket интеграция

### События WebSocket:
```typescript
// Клиент -> Сервер
interface ClientEvents {
  'message': (message: string) => void;
  'provider:switch': (provider: string) => void;
  'settings:update': (settings: Settings) => void;
  'typing:start': () => void;
  'typing:stop': () => void;
}

// Сервер -> Клиент
interface ServerEvents {
  'message:response': (message: Message) => void;
  'message:error': (error: Error) => void;
  'provider:changed': (provider: string) => void;
  'connection:status': (status: ConnectionStatus) => void;
  'typing:indicator': (isTyping: boolean) => void;
}
```

### Real-time функции:
- **Мгновенные сообщения** - без перезагрузки страницы
- **Индикатор печати** - когда император "думает"
- **Статус подключения** - онлайн/оффлайн
- **Синхронизация настроек** - между вкладками

## ⚙️ Конфигурация

### Frontend конфигурация:
```typescript
// vite.config.ts
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
      '/socket.io': 'http://localhost:3001'
    }
  }
});

// tailwind.config.js
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'sith-red': '#8B0000',
        'sith-gold': '#FFD700',
        'dark-side': '#1a1a1a'
      }
    }
  }
};
```

### Backend конфигурация:
```typescript
// server.ts
const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(helmet());
app.use(express.json());
```

## 📋 Критерии успеха

1. ✅ Веб-интерфейс работает в браузере
2. ✅ Real-time коммуникация через WebSocket
3. ✅ Адаптивный дизайн для мобильных устройств
4. ✅ Переключение AI провайдеров в веб-интерфейсе
5. ✅ Сохранение истории чата
6. ✅ Настройки пользователя
7. ✅ Обработка ошибок и переподключение

## 🧪 Тестирование

### Frontend тесты:
- Unit тесты React компонентов
- Интеграционные тесты с WebSocket
- E2E тесты с Playwright
- Тесты адаптивности

### Backend тесты:
- Unit тесты WebSocket обработчиков
- Интеграционные тесты с Express
- Тесты производительности
- Тесты безопасности

## 🔒 Безопасность

### Frontend безопасность:
- Валидация входных данных
- Санитизация HTML
- Защита от XSS атак
- HTTPS в продакшне

### Backend безопасность:
- CORS настройки
- Rate limiting
- Валидация WebSocket сообщений
- Аутентификация (опционально)

## 📊 Мониторинг

### Frontend метрики:
- Время загрузки страницы
- Время ответа WebSocket
- Количество ошибок
- Использование памяти

### Backend метрики:
- Количество подключений
- Время обработки сообщений
- Использование CPU/памяти
- Ошибки WebSocket

## 🎯 Дополнительные возможности

### PWA функциональность:
- Установка как приложение
- Офлайн режим
- Push уведомления
- Кэширование данных

### Расширенные функции:
- Голосовой ввод/вывод
- Файловые вложения
- Экспорт истории чата
- Темы оформления

### Мобильная оптимизация:
- Touch жесты
- Вибрация при уведомлениях
- Оптимизация для маленьких экранов
- Быстрый доступ к функциям

## 🚀 Развертывание

### Docker контейнеры:
```yaml
# docker-compose.yml
version: '3.8'
services:
  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - VITE_API_URL=http://localhost:3001
    depends_on:
      - backend

  backend:
    build: ./backend
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
    depends_on:
      - redis

  redis:
    image: redis:alpine
    ports:
      - "6379:6379"
```

### Структура проекта:
```
web-chat/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   ├── public/
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   ├── websocket/
│   │   └── services/
│   └── package.json
└── docker-compose.yml
```
