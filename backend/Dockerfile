FROM node:18-alpine

# Обновление и установка зависимостей с fallback на альтернативные зеркала
RUN apk update || true && \
    apk add --no-cache python3 make g++ curl ca-certificates || \
    (sed -i 's/dl-cdn.alpinelinux.org/mirrors.aliyun.com/g' /etc/apk/repositories && \
     apk update && \
     apk add --no-cache python3 make g++ curl ca-certificates)

# Создание рабочей директории
WORKDIR /app

# Копирование package files
COPY package*.json ./

# Установка зависимостей
RUN npm install --production && \
    npm cache clean --force

# Копирование исходного кода
COPY . .

# Создание директории для session файлов Telegram
RUN mkdir -p /app/sessions && \
    chmod 755 /app/sessions

# Открыть порт
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:8000/health || exit 1

# Запуск сервера
CMD ["node", "server.enhanced.js"]
