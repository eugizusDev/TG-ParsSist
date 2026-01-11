
const express = require('express');
const cors = require('cors');
const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');

const app = express();
const port = 8000;

// Расширенная настройка CORS для предотвращения "Failed to fetch"
app.use(cors({
  origin: '*', // В продакшене лучше указать конкретные домены
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Логирование всех запросов для отладки
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Хранилище активных клиентов
const activeClients = new Map();

/**
 * Эндпоинт для проверки связи с фронтендом
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'GramJS Bridge is online', timestamp: Date.now() });
});

/**
 * Шаг 1: Запрос кода
 */
app.post('/auth/request-code', async (req, res) => {
  const { phone, api_id, api_hash } = req.body;

  if (!phone || !api_id || !api_hash) {
    return res.status(400).json({ success: false, error: 'Не все параметры (Phone, API ID, API Hash) переданы' });
  }

  try {
    const apiId = parseInt(api_id);
    const apiHash = api_hash;
    const session = new StringSession("");
    
    const client = new TelegramClient(session, apiId, apiHash, {
      connectionRetries: 5,
    });

    await client.connect();
    
    const result = await client.sendCode(
      { apiId, apiHash },
      phone
    );

    activeClients.set(phone, client);
    res.json({ success: true, phone_code_hash: result.phoneCodeHash });

  } catch (error) {
    console.error(`[AUTH_ERROR] Request code failed:`, error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Шаг 2: Верификация
 */
app.post('/auth/verify-code', async (req, res) => {
  const { phone, code, phone_code_hash, api_id, api_hash, password } = req.body;
  const client = activeClients.get(phone);

  if (!client) {
    return res.status(400).json({ success: false, error: 'Сессия истекла. Запросите код заново.' });
  }

  try {
    await client.signIn({
      phoneNumber: phone,
      phoneCodeHash: phone_code_hash,
      phoneCode: code,
      onError: (err) => {
        if (err.message.includes("SESSION_PASSWORD_NEEDED")) throw new Error("2FA_REQUIRED");
        throw err;
      }
    });

    if (password) {
      try {
        await client.signIn({ password: async () => password });
      } catch (e) { console.log("2FA already processed or error"); }
    }

    const sessionString = client.session.save();
    activeClients.delete(phone);
    res.json({ success: true, session_string: sessionString });

  } catch (error) {
    console.error(`[AUTH_ERROR] Verification failed:`, error);
    res.status(200).json({ success: false, error: error.message });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`
  🌐 GramJS Backend Bridge
  -----------------------
  URL: http://localhost:${port}
  Status: Running
  
  Если вы используете фронтенд по HTTPS, а этот сервер по HTTP, 
  браузер может блокировать запросы (Mixed Content).
  `);
});
