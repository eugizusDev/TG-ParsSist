# Исправленные проблемы Docker

## Что было исправлено:

### 1. Backend Dockerfile
**Проблема:** Не удавалось подключиться к репозиториям Alpine Linux

**Решение:**
- Добавлен fallback на альтернативные зеркала (Aliyun)
- Изменено `npm ci` на `npm install` для совместимости
- Добавлено `|| true` для игнорирования ошибок apk update

### 2. Frontend Dockerfile
**Проблема:** Отсутствует `package-lock.json`, требуемый для `npm ci`

**Решение:**
- Изменено `npm ci` на `npm install` (работает без lock файла)

### 3. docker-compose.yml
**Проблема:** Устаревшее предупреждение о `version: '3.8'`

**Решение:**
- Удалена строка `version` (не требуется в Docker Compose v2)

## Как запустить сейчас:

### Вариант 1: Через RUN.bat (Рекомендуется)

```bash
1. Двойной клик на RUN.bat
2. Выберите опцию 6 - "Clean Everything" (очистить предыдущие ошибки)
3. Подтвердите: yes
4. Вернитесь в меню
5. Выберите опцию 2 - "Start with Build"
6. Подождите 5-10 минут (первая сборка)
```

### Вариант 2: Через командную строку

```bash
# Очистка предыдущих попыток
docker-compose down -v
docker system prune -f

# Пересборка и запуск
docker-compose up -d --build

# Просмотр логов
docker-compose logs -f
```

## Проверка успешности:

После запуска проверьте:

```bash
# Статус контейнеров
docker-compose ps

# Должны быть запущены 3 контейнера:
# - tg-lead-hunter-redis    (healthy)
# - tg-lead-hunter-backend  (healthy)
# - tg-lead-hunter-frontend (running)
```

Откройте в браузере:
- Frontend: http://localhost:5173
- Backend Health: http://localhost:8000/health

## Troubleshooting:

### Если backend все еще не собирается:

**Попробуйте использовать другой base образ:**

Отредактируйте `backend/Dockerfile`, замените первую строку:
```dockerfile
FROM node:18-alpine
```

На:
```dockerfile
FROM node:18-slim
```

Затем пересоберите:
```bash
docker-compose up -d --build backend
```

### Если frontend не собирается:

**Проверьте package.json:**

Убедитесь что файл `package.json` существует в корне проекта.

Если нет, создайте минимальный:
```json
{
  "name": "tg-lead-hunter-frontend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.1",
    "vite": "^5.0.8"
  }
}
```

### Если проблемы с сетью:

**Настройте Docker для использования VPN/прокси:**

1. Docker Desktop → Settings → Resources → Proxies
2. Включите "Manual proxy configuration"
3. Или используйте VPN

**Альтернатива - используйте зеркала npm:**

Перед сборкой выполните:
```bash
npm config set registry https://registry.npmmirror.com
```

## Успешный запуск:

После успешной сборки вы увидите:

```
========================================
    Build Complete!
========================================

   Frontend: http://localhost:5173
   Backend:  http://localhost:8000
   Health:   http://localhost:8000/health
```

Затем можете:
1. Добавить Telegram аккаунты
2. Добавить чаты для парсинга
3. Запустить парсинг

---

**Если проблемы остаются:**
1. Сохраните логи: `docker-compose logs > logs.txt`
2. Проверьте файлы Dockerfile
3. Убедитесь что Docker Desktop запущен и обновлен
