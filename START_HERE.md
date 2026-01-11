# TG Lead Hunter Pro - Quick Start

## Запуск за 3 минуты

### Шаг 1: Установите Docker Desktop
- Скачать: https://www.docker.com/products/docker-desktop
- Установить и запустить

### Шаг 2: Настройте Supabase
1. Создайте проект на https://supabase.com
2. SQL Editor → выполните `supabase_schema.sql`
3. Settings → API → скопируйте:
   - Project URL
   - anon public key
   - service_role key

### Шаг 3: Запустите проект
1. **Двойной клик на `RUN.bat`**
2. При первом запуске:
   - Автоматически создастся `.env` файл
   - Откроется Notepad - вставьте Supabase credentials
   - Сохраните и закройте Notepad
   - Запустите `RUN.bat` снова

3. В меню выберите:
   - **Опция 2** - "Start with Build" (первый раз)
   - Подождите 3-5 минут (сборка Docker образов)

### Готово!
- Frontend: http://localhost:5173
- Backend: http://localhost:8000
- Health: http://localhost:8000/health

## Меню RUN.bat

```
1. Start All Services          - Быстрый старт
2. Start with Build            - С пересборкой (первый раз или после изменений)
3. Stop All Services           - Остановить все
4. View Logs                   - Смотреть логи в реальном времени
5. View Status                 - Статус контейнеров
6. Clean Everything            - Удалить все (чистый старт)
7. Open Frontend               - Открыть в браузере
8. Open Backend Health Check   - Проверка здоровья backend
9. Shell into Backend          - Консоль backend контейнера
10. Shell into Redis           - Консоль Redis
0. Exit                        - Выход
```

## Добавление Telegram аккаунта

### Вариант 1: Через веб-интерфейс
1. Откройте http://localhost:5173
2. Settings → Add Account
3. Введите данные и session string

### Вариант 2: Получить session string
```bash
cd backend
npm install
node get-session.js
```

Следуйте инструкциям, скопируйте SESSION STRING.

## Troubleshooting

**Docker не запускается:**
- Убедитесь что Docker Desktop запущен (иконка в трее)

**Ошибка при сборке:**
- Выберите "Clean Everything" (опция 6)
- Затем "Start with Build" (опция 2)

**Порт занят:**
- Закройте программы на портах 5173, 8000, 6379
- Или измените порты в `docker-compose.yml`

**Supabase ошибка:**
- Проверьте `.env` файл
- Убедитесь что SQL схема выполнена
- Используйте `SUPABASE_SERVICE_KEY`, не `ANON_KEY`

## Полезные команды Docker

```bash
# Просмотр логов
docker compose logs -f

# Просмотр логов backend
docker compose logs -f backend

# Остановка
docker compose down

# Перезапуск
docker compose restart

# Статус
docker compose ps
```

## Следующие шаги

1. Добавьте 5-10 Telegram аккаунтов
2. Добавьте целевые чаты для парсинга
3. Настройте ключевые слова
4. Запустите парсинг
5. Проверьте результаты в Leads

---

**Подробная документация:** `README_ENHANCED.md`

**Проблемы?** Смотрите логи: `docker compose logs -f`
