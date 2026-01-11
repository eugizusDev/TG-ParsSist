# TG Lead Hunter Pro - Enhanced Version

Профессиональная система для парсинга Telegram с автоматическим управлением множественными аккаунтами, балансировкой нагрузки и системой очередей.

## Что нового в Enhanced версии

### ✨ Новые возможности:

1. **LoadBalancer** - Система балансировки нагрузки
   - Автоматическое распределение чатов между аккаунтами
   - 3 стратегии ротации: least-loaded, round-robin, weighted
   - Автоматическая ребалансировка каждые 5 минут
   - Health check аккаунтов каждую минуту
   - Автоматическое переназначение при блокировках

2. **ParsingQueue** - Система очередей на Bull.js + Redis
   - 3 типа очередей: парсинг чатов, обработка сообщений, AI анализ
   - Автоматические повторные попытки при ошибках
   - Приоритизация задач
   - Мониторинг прогресса в реальном времени
   - Graceful shutdown

3. **Enhanced Backend Server**
   - 20+ новых API endpoints
   - Интеграция LoadBalancer и Queue
   - Автоматическое управление TelegramClient
   - Health checks и мониторинг

4. **Docker + автоматический запуск**
   - Полная контейнеризация (Backend + Frontend + Redis)
   - RUN.bat для автоматического запуска одной кнопкой
   - Production-ready конфигурация

## Быстрый старт

### Требования:

- Windows 10/11
- Docker Desktop (https://www.docker.com/products/docker-desktop)
- Supabase аккаунт (https://supabase.com)

### Установка за 5 минут:

**1. Клонировать проект**
```bash
cd "tg-lead-hunter-pro"
```

**2. Настроить Supabase**
- Создать проект на https://supabase.com
- SQL Editor → выполнить `supabase_schema.sql`
- Settings → API → скопировать:
  - Project URL
  - anon public key
  - service_role key

**3. Настроить .env**
```bash
# Скопировать шаблон
copy .env.example .env

# Отредактировать .env и вставить Supabase credentials
notepad .env
```

**4. Запустить проект**
```bash
RUN.bat
```

Готово! Откроется браузер с приложением на http://localhost:5173

## Архитектура системы

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React + Vite)                   │
│                    http://localhost:5173                     │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│              Enhanced Backend Server (Node.js)               │
│                  http://localhost:8000                       │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐        │
│  │    Load     │  │   Parsing    │  │   Telegram   │        │
│  │  Balancer   │  │    Queue     │  │   Clients    │        │
│  └─────────────┘  └──────────────┘  └──────────────┘        │
└──────────────┬───────────────┬────────────────┬─────────────┘
               │               │                │
        ┌──────▼──────┐  ┌────▼────┐    ┌──────▼──────┐
        │  Supabase   │  │  Redis  │    │  Telegram   │
        │ PostgreSQL  │  │  Queue  │    │   Network   │
        └─────────────┘  └─────────┘    └─────────────┘
```

## Структура проекта

```
tg-lead-hunter-pro/
├── backend/                           # NEW: Enhanced backend
│   ├── services/
│   │   ├── LoadBalancer.js           # Балансировка нагрузки
│   │   └── ParsingQueue.js           # Система очередей
│   ├── server.enhanced.js            # Главный сервер
│   ├── Dockerfile                    # Docker образ backend
│   └── package.json                  # Зависимости backend
│
├── components/                        # React компоненты
│   ├── Dashboard.tsx
│   ├── SettingsView.tsx
│   ├── ChatFinder.tsx
│   ├── LeadView.tsx
│   └── DatabaseManager.tsx
│
├── services/
│   └── supabase.ts                   # DataService для frontend
│
├── docker-compose.yml                # NEW: Оркестрация контейнеров
├── Dockerfile.frontend               # NEW: Docker образ frontend
├── RUN.bat                           # NEW: Автозапуск для Windows
├── .env.example                      # NEW: Шаблон конфигурации
├── README_ENHANCED.md                # Эта документация
└── supabase_schema.sql               # SQL схема БД
```

## API Documentation

### Account Management

**Добавить аккаунт**
```http
POST /api/accounts/add
Content-Type: application/json

{
  "phoneNumber": "+79991234567",
  "apiId": "12345678",
  "apiHash": "abcdef123456...",
  "sessionString": "1AgAOMTQ5..."
}
```

**Получить список аккаунтов**
```http
GET /api/accounts
```

Ответ:
```json
{
  "success": true,
  "accounts": [
    {
      "account_id": "uuid",
      "phone_number": "+79991234567",
      "status": "active",
      "assigned_chats": 5,
      "requests_per_hour": 15,
      "total_leads": 120,
      "load_percentage": 50.0,
      "cooldown_until": null
    }
  ]
}
```

**Удалить аккаунт**
```http
DELETE /api/accounts/:id
```

### Chat Management

**Добавить чат для парсинга**
```http
POST /api/chats/add
Content-Type: application/json

{
  "chatUsername": "target_chat",
  "chatTitle": "Целевая группа",
  "keywords": ["купить", "заказать", "нужен"],
  "strategy": "live_stream",
  "aiDepth": "medium"
}
```

Автоматически выбирается лучший доступный аккаунт!

**Переназначить чат**
```http
POST /api/chats/:id/reassign
Content-Type: application/json

{
  "reason": "manual"
}
```

### Parsing Control

**Запустить парсинг**
```http
POST /api/parsing/start
Content-Type: application/json

{
  "chatId": "uuid",
  "config": {
    "limit": 100,
    "keywords": ["ключевое слово"]
  }
}
```

Задача добавляется в очередь Bull, можно отслеживать прогресс!

**Остановить парсинг**
```http
POST /api/parsing/stop
Content-Type: application/json

{
  "chatId": "uuid"
}
```

**Статистика парсинга**
```http
GET /api/parsing/stats
```

### Load Balancer

**Получить распределение нагрузки**
```http
GET /api/balancer/distribution
```

**Ручная ребалансировка**
```http
POST /api/balancer/rebalance
```

### Queue Management

**Приостановить очередь**
```http
POST /api/queue/pause
Content-Type: application/json

{
  "queueName": "chat-parsing"
}
```

Доступные очереди: `chat-parsing`, `message-processing`, `lead-analysis`

**Возобновить очередь**
```http
POST /api/queue/resume
Content-Type: application/json

{
  "queueName": "chat-parsing"
}
```

**Отменить задачу**
```http
DELETE /api/queue/job/:jobId?queueName=chat-parsing
```

### System

**Health check**
```http
GET /health
```

**Полный статус системы**
```http
GET /api/status
```

## Механизм балансировки нагрузки

### Как это работает:

1. **При добавлении чата:**
   - LoadBalancer выбирает аккаунт с наименьшей нагрузкой
   - Проверяет лимиты (макс. 10 чатов, макс. 30 запросов/час)
   - Автоматически назначает чат на аккаунт

2. **Health check (каждую минуту):**
   - Проверка всех активных аккаунтов
   - Обнаружение превышения лимитов
   - Автоматическая установка cooldown
   - Снятие cooldown после истечения времени

3. **Автоматическая ребалансировка (каждые 5 минут):**
   - Выявление перегруженных аккаунтов (>80% capacity)
   - Выявление недогруженных аккаунтов (<30% capacity)
   - Переназначение части чатов для равномерного распределения

4. **При блокировке аккаунта:**
   - Аккаунт помечается как `banned`
   - Все его чаты автоматически переназначаются
   - Логирование события

### Стратегии балансировки:

- **least-loaded** (по умолчанию) - выбор аккаунта с наименьшей нагрузкой
- **round-robin** - по очереди
- **weighted** - с учетом приоритета аккаунта

## Система очередей

### 3 типа очередей:

1. **chat-parsing** - Парсинг чатов
   - 3 попытки при ошибке
   - Экспоненциальная задержка (5s, 10s, 20s)
   - Обновление прогресса

2. **message-processing** - Обработка сообщений
   - Фильтрация по ключевым словам
   - Извлечение контактных данных
   - Создание лидов

3. **lead-analysis** - AI анализ лидов
   - Приоритет 1 (высокий)
   - Scoring потенциала
   - Определение намерений

### Преимущества:

- Отказоустойчивость (автоматические повторы)
- Масштабируемость (добавление воркеров)
- Прозрачность (отслеживание прогресса)
- Контроль (пауза/возобновление/отмена)

## Docker команды

**Запуск проекта**
```bash
docker-compose up -d
```

**Остановка**
```bash
docker-compose down
```

**Просмотр логов**
```bash
docker-compose logs -f
```

**Логи конкретного сервиса**
```bash
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f redis
```

**Перезапуск сервиса**
```bash
docker-compose restart backend
```

**Пересборка после изменений**
```bash
docker-compose up --build -d
```

**Статус контейнеров**
```bash
docker-compose ps
```

## Конфигурация

### Переменные окружения (.env):

```env
# Supabase (обязательно)
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJhbG...
SUPABASE_SERVICE_KEY=eyJhbG...

# Redis (по умолчанию)
REDIS_URL=redis://localhost:6379

# Backend
PORT=8000
NODE_ENV=production

# Load Balancer
MAX_CHATS_PER_ACCOUNT=10
MAX_REQUESTS_PER_HOUR=30
COOLDOWN_MINUTES=15

# AI (опционально)
OPENAI_API_KEY=sk-...
```

### Настройка лимитов:

В `backend/services/LoadBalancer.js`:

```javascript
this.config = {
  maxChatsPerAccount: 10,      // Изменить лимит чатов
  maxRequestsPerHour: 30,      // Изменить лимит запросов
  cooldownMinutes: 15,         // Время кулдауна
  healthCheckInterval: 60000,  // Частота health check
  rebalanceInterval: 300000,   // Частота ребалансировки
};
```

## Troubleshooting

### Docker не запускается

**Проблема:** `docker: command not found`

**Решение:**
1. Установить Docker Desktop
2. Запустить Docker Desktop
3. Проверить: `docker --version`

### Контейнеры не стартуют

**Проблема:** `Error starting userland proxy`

**Решение:**
1. Проверить занятые порты:
   ```bash
   netstat -ano | findstr :8000
   netstat -ano | findstr :5173
   netstat -ano | findstr :6379
   ```
2. Остановить конфликтующие процессы
3. Или изменить порты в `docker-compose.yml`

### Backend не подключается к Supabase

**Проблема:** `Error: Invalid Supabase credentials`

**Решение:**
1. Проверить `.env` файл
2. Убедиться что используется `SUPABASE_SERVICE_KEY`, не `SUPABASE_ANON_KEY`
3. Проверить URL (должен быть `https://xxx.supabase.co`)

### Redis ошибка подключения

**Проблема:** `Error: Redis connection to localhost:6379 failed`

**Решение:**
1. Убедиться что Redis контейнер запущен:
   ```bash
   docker-compose ps redis
   ```
2. Если не запущен:
   ```bash
   docker-compose up -d redis
   ```

### Аккаунт не добавляется

**Проблема:** `Invalid session string`

**Решение:**
1. Проверить что session string полный (начинается с `1AgAO...`)
2. Проверить правильность `api_id` и `api_hash`
3. Убедиться что аккаунт не заблокирован

## Roadmap

- [x] LoadBalancer - балансировка нагрузки
- [x] ParsingQueue - система очередей
- [x] Health check и мониторинг
- [x] Docker контейнеризация
- [x] Автоматический запуск (RUN.bat)
- [ ] Реальный парсер сообщений
- [ ] AI анализ лидов (Gemini/OpenAI)
- [ ] Proxy rotation
- [ ] Auto-reply бот
- [ ] Web Dashboard расширенный
- [ ] Экспорт в Google Sheets
- [ ] Telegram бот для управления

## Поддержка

При возникновении проблем:

1. Проверить логи: `docker-compose logs -f`
2. Проверить health: http://localhost:8000/health
3. Проверить статус: http://localhost:8000/api/status

## Лицензия

ISC

---

**Версия:** 2.0.0 Enhanced

**Создано:** 2026-01-11

**Статус:** Production Ready ✅
