# Быстрый старт TG Lead Hunter Pro

## За 10 минут до первого запуска

### Шаг 1: Установка Docker (2 минуты)

1. Скачать Docker Desktop: https://www.docker.com/products/docker-desktop
2. Установить и запустить Docker Desktop
3. Дождаться запуска (иконка Docker в трее)

### Шаг 2: Настройка Supabase (3 минуты)

1. Создать аккаунт на https://supabase.com
2. Создать новый проект
3. SQL Editor → New Query → вставить содержимое `supabase_schema.sql`
4. Run
5. Settings → API:
   - Скопировать Project URL
   - Скопировать anon public key
   - Скопировать service_role key (Show secret checkbox)

### Шаг 3: Конфигурация проекта (2 минуты)

1. Открыть папку проекта `tg-lead-hunter-pro`
2. Скопировать `.env.example` → `.env`
3. Открыть `.env` в блокноте
4. Вставить credentials из Supabase:
   ```env
   SUPABASE_URL=https://xxx.supabase.co
   SUPABASE_ANON_KEY=eyJhbG...
   SUPABASE_SERVICE_KEY=eyJhbG...
   ```
5. Сохранить файл

### Шаг 4: Запуск (2 минуты)

1. Двойной клик на `RUN.bat`
2. Подождать сборку (первый раз ~3-5 минут)
3. Готово!

Откроется браузер на http://localhost:5173

### Шаг 5: Добавление первого аккаунта (1 минута)

1. В интерфейсе: Settings → "Add Account"
2. Получить session string:
   - Способ 1: Импортировать готовый session string
   - Способ 2: Авторизоваться через код Telegram

**Получение session string:**

Запустить в отдельной командной строке:
```bash
cd backend
npm install
node get-session.js
```

Ввести:
- Phone number: +79991234567
- API ID: 12345678
- API Hash: abcdef123...
- Telegram code: 12345

Скопировать полученный SESSION STRING.

3. Вставить в форму "Add Account"
4. Click "Add Account"

## Готово к работе!

### Добавление чата для парсинга:

1. Chat Finder → "Add Chat"
2. Ввести username чата (без @)
3. Настроить ключевые слова
4. Click "Add Chat"

Чат автоматически назначится на свободный аккаунт!

### Запуск парсинга:

1. Chat Finder → найти добавленный чат
2. Click "Start Parsing"

Задача добавится в очередь и начнется парсинг.

### Просмотр результатов:

1. Leads → посмотреть найденные лиды
2. Dashboard → статистика
3. Database Manager → логи парсинга

## Полезные ссылки:

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- Health Check: http://localhost:8000/health
- Status: http://localhost:8000/api/status

## Команды Docker:

**Просмотр логов:**
```bash
docker-compose logs -f
```

**Перезапуск:**
```bash
docker-compose restart
```

**Остановка:**
```bash
docker-compose down
```

## Troubleshooting:

**Docker не запускается:**
- Убедиться что Docker Desktop запущен (иконка в трее)
- Перезапустить Docker Desktop

**Ошибка портов:**
- Закрыть программы использующие порты 5173, 8000, 6379
- Или изменить порты в `docker-compose.yml`

**Ошибка Supabase:**
- Проверить credentials в `.env`
- Убедиться что SQL схема выполнена

**Аккаунт не добавляется:**
- Проверить session string (должен начинаться с `1AgAO...`)
- Проверить api_id и api_hash

## Следующие шаги:

1. Добавить 5-10 аккаунтов Telegram
2. Добавить несколько целевых чатов
3. Настроить ключевые слова под вашу нишу
4. Запустить парсинг
5. Проверить результаты в Leads

Подробная документация: `README_ENHANCED.md`
