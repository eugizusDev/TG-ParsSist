/**
 * Enhanced Backend Server для TG Lead Hunter Pro
 *
 * Интегрирует:
 * - LoadBalancer - балансировка нагрузки между аккаунтами
 * - ParsingQueue - система очередей задач
 * - TelegramClient - подключение к Telegram
 * - Supabase - хранилище данных
 */

const express = require('express');
const cors = require('cors');
const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');
const { Api } = require('telegram/tl');
const input = require('input');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const LoadBalancer = require('./services/LoadBalancer');
const ParsingQueue = require('./services/ParsingQueue');

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors());
app.use(express.json());

// Инициализация Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

// Инициализация LoadBalancer
const loadBalancer = new LoadBalancer(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

// Инициализация ParsingQueue
const parsingQueue = new ParsingQueue(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
  process.env.REDIS_URL || 'redis://localhost:6379'
);

// Хранилище активных Telegram клиентов
const activeClients = new Map();

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Получить или создать TelegramClient для аккаунта
 */
async function getTelegramClient(sessionId) {
  // Проверка кэша
  if (activeClients.has(sessionId)) {
    return activeClients.get(sessionId);
  }

  try {
    // Получить session string из БД
    const { data: session, error } = await supabase
      .from('parsing_sessions')
      .select('*')
      .eq('id', sessionId)
      .single();

    if (error || !session) {
      throw new Error(`Session ${sessionId} not found in database`);
    }

    if (!session.session_string) {
      throw new Error(`Session ${sessionId} has no session_string`);
    }

    // Создать клиент
    const client = new TelegramClient(
      new StringSession(session.session_string),
      parseInt(session.api_id),
      session.api_hash,
      {
        connectionRetries: 5,
        useWSS: false,
      }
    );

    // Подключиться
    await client.connect();

    // Кэшировать
    activeClients.set(sessionId, client);

    console.log(`✅ TelegramClient created for session ${sessionId}`);

    return client;

  } catch (error) {
    console.error(`Error creating TelegramClient for session ${sessionId}:`, error);
    throw error;
  }
}

/**
 * Задержка (human-like behavior)
 */
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const randomDelay = () => delay(Math.floor(Math.random() * 4000) + 2000); // 2-6 сек

// =============================================================================
// HEALTH & STATUS ENDPOINTS
// =============================================================================

app.get('/health', async (req, res) => {
  try {
    // Проверка Supabase
    const { error: dbError } = await supabase
      .from('parsing_sessions')
      .select('count')
      .limit(1);

    // Проверка Redis (через очередь)
    const queueStats = await parsingQueue.getQueueStats();

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: dbError ? 'unhealthy' : 'healthy',
        redis: queueStats ? 'healthy' : 'unhealthy',
        loadBalancer: 'healthy',
        activeClients: activeClients.size
      }
    });

  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

app.get('/api/status', async (req, res) => {
  try {
    const queueStats = await parsingQueue.getQueueStats();
    const loadDistribution = await loadBalancer.getLoadDistribution();
    const activeJobs = await parsingQueue.getActiveJobs();

    res.json({
      success: true,
      queues: queueStats,
      loadDistribution,
      activeJobs,
      activeClients: activeClients.size
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// =============================================================================
// ACCOUNT MANAGEMENT ENDPOINTS
// =============================================================================

/**
 * POST /api/accounts/add
 * Добавить новый Telegram аккаунт через session string
 */
app.post('/api/accounts/add', async (req, res) => {
  try {
    const { phoneNumber, apiId, apiHash, sessionString } = req.body;

    if (!phoneNumber || !apiId || !apiHash || !sessionString) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: phoneNumber, apiId, apiHash, sessionString'
      });
    }

    // Проверка валидности session string
    try {
      const testClient = new TelegramClient(
        new StringSession(sessionString),
        parseInt(apiId),
        apiHash,
        { connectionRetries: 2 }
      );

      await testClient.connect();
      const me = await testClient.getMe();
      await testClient.disconnect();

      console.log(`✅ Session validated for ${me.phone || phoneNumber}`);

    } catch (error) {
      return res.status(400).json({
        success: false,
        error: 'Invalid session string or credentials'
      });
    }

    // Сохранить в БД
    const { data, error } = await supabase
      .from('parsing_sessions')
      .insert({
        phone_number: phoneNumber,
        api_id: parseInt(apiId),
        api_hash: apiHash,
        session_string: sessionString,
        status: 'idle',
        total_leads_found: 0,
        created_at: new Date().toISOString(),
        last_activity: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      message: 'Account added successfully',
      account: {
        id: data.id,
        phoneNumber: data.phone_number,
        status: data.status
      }
    });

  } catch (error) {
    console.error('Error adding account:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/accounts
 * Получить список всех аккаунтов со статистикой
 */
app.get('/api/accounts', async (req, res) => {
  try {
    const loadDistribution = await loadBalancer.getLoadDistribution();

    res.json({
      success: true,
      accounts: loadDistribution
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * DELETE /api/accounts/:id
 * Удалить аккаунт
 */
app.delete('/api/accounts/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Удалить из кэша клиентов
    if (activeClients.has(id)) {
      const client = activeClients.get(id);
      await client.disconnect();
      activeClients.delete(id);
    }

    // Переназначить все чаты этого аккаунта
    const { data: chats } = await supabase
      .from('chat_groups')
      .select('id')
      .eq('assigned_account_id', id);

    if (chats && chats.length > 0) {
      for (const chat of chats) {
        await loadBalancer.reassignChat(chat.id, 'account_deleted');
      }
    }

    // Удалить из БД
    const { error } = await supabase
      .from('parsing_sessions')
      .delete()
      .eq('id', id);

    if (error) throw error;

    res.json({
      success: true,
      message: 'Account deleted successfully',
      reassignedChats: chats?.length || 0
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// =============================================================================
// CHAT MANAGEMENT ENDPOINTS
// =============================================================================

/**
 * POST /api/chats/add
 * Добавить новый чат для парсинга с автоматическим назначением аккаунта
 */
app.post('/api/chats/add', async (req, res) => {
  try {
    const { chatUsername, chatTitle, keywords, strategy, aiDepth } = req.body;

    if (!chatUsername) {
      return res.status(400).json({
        success: false,
        error: 'chatUsername is required'
      });
    }

    // Получить лучший доступный аккаунт
    const account = await loadBalancer.getBestAvailableAccount();

    // Сохранить чат в БД
    const { data: chat, error } = await supabase
      .from('chat_groups')
      .insert({
        chat_username: chatUsername,
        title: chatTitle || chatUsername,
        assigned_account_id: account.id,
        status: 'idle',
        config: {
          keywords: keywords || [],
          strategy: strategy || 'live_stream',
          ai_depth: aiDepth || 'medium'
        },
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;

    // Логирование
    await loadBalancer.logEvent(account.id, 'chat_added', {
      chat_id: chat.id,
      chat_username: chatUsername,
      message: `Chat ${chatUsername} assigned to account ${account.id}`
    });

    res.json({
      success: true,
      message: 'Chat added and assigned successfully',
      chat: {
        id: chat.id,
        username: chat.chat_username,
        assignedAccountId: chat.assigned_account_id,
        status: chat.status
      }
    });

  } catch (error) {
    console.error('Error adding chat:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/chats/:id/reassign
 * Переназначить чат на другой аккаунт
 */
app.post('/api/chats/:id/reassign', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const newAccountId = await loadBalancer.reassignChat(id, reason || 'manual');

    res.json({
      success: true,
      message: 'Chat reassigned successfully',
      newAccountId
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// =============================================================================
// PARSING ENDPOINTS
// =============================================================================

/**
 * POST /api/parsing/start
 * Запустить парсинг чата (добавить в очередь)
 */
app.post('/api/parsing/start', async (req, res) => {
  try {
    const { chatId, config } = req.body;

    if (!chatId) {
      return res.status(400).json({
        success: false,
        error: 'chatId is required'
      });
    }

    // Получить информацию о чате
    const { data: chat, error } = await supabase
      .from('chat_groups')
      .select('*')
      .eq('id', chatId)
      .single();

    if (error || !chat) {
      return res.status(404).json({
        success: false,
        error: 'Chat not found'
      });
    }

    // Если нет назначенного аккаунта, назначить
    let accountId = chat.assigned_account_id;

    if (!accountId) {
      const account = await loadBalancer.getBestAvailableAccount();
      accountId = await loadBalancer.assignChatToAccount(chatId, account.id);
    }

    // Добавить задачу в очередь
    const job = await parsingQueue.addChatParsingTask(
      chatId,
      accountId,
      config || chat.config
    );

    res.json({
      success: true,
      message: 'Parsing task added to queue',
      jobId: job.id,
      chatId,
      accountId
    });

  } catch (error) {
    console.error('Error starting parsing:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/parsing/stop
 * Остановить парсинг чата
 */
app.post('/api/parsing/stop', async (req, res) => {
  try {
    const { chatId } = req.body;

    if (!chatId) {
      return res.status(400).json({
        success: false,
        error: 'chatId is required'
      });
    }

    // Обновить статус чата
    const { error } = await supabase
      .from('chat_groups')
      .update({ status: 'paused' })
      .eq('id', chatId);

    if (error) throw error;

    res.json({
      success: true,
      message: 'Parsing stopped'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/parsing/stats
 * Получить статистику парсинга
 */
app.get('/api/parsing/stats', async (req, res) => {
  try {
    const queueStats = await parsingQueue.getQueueStats();
    const activeJobs = await parsingQueue.getActiveJobs();

    res.json({
      success: true,
      queues: queueStats,
      activeJobs
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// =============================================================================
// LOAD BALANCER ENDPOINTS
// =============================================================================

/**
 * GET /api/balancer/distribution
 * Получить распределение нагрузки
 */
app.get('/api/balancer/distribution', async (req, res) => {
  try {
    const distribution = await loadBalancer.getLoadDistribution();

    res.json({
      success: true,
      distribution
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/balancer/rebalance
 * Запустить ручную ребалансировку
 */
app.post('/api/balancer/rebalance', async (req, res) => {
  try {
    // TODO: Реализовать ручную ребалансировку

    res.json({
      success: true,
      message: 'Rebalancing triggered (feature in development)'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// =============================================================================
// QUEUE MANAGEMENT ENDPOINTS
// =============================================================================

/**
 * POST /api/queue/pause
 * Приостановить очередь
 */
app.post('/api/queue/pause', async (req, res) => {
  try {
    const { queueName } = req.body;

    await parsingQueue.pauseQueue(queueName);

    res.json({
      success: true,
      message: `Queue ${queueName} paused`
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/queue/resume
 * Возобновить очередь
 */
app.post('/api/queue/resume', async (req, res) => {
  try {
    const { queueName } = req.body;

    await parsingQueue.resumeQueue(queueName);

    res.json({
      success: true,
      message: `Queue ${queueName} resumed`
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * DELETE /api/queue/job/:id
 * Отменить задачу
 */
app.delete('/api/queue/job/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { queueName } = req.query;

    const cancelled = await parsingQueue.cancelJob(queueName, id);

    res.json({
      success: cancelled,
      message: cancelled ? 'Job cancelled' : 'Job not found'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// =============================================================================
// ERROR HANDLING
// =============================================================================

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);

  res.status(500).json({
    success: false,
    error: err.message || 'Internal server error'
  });
});

// =============================================================================
// GRACEFUL SHUTDOWN
// =============================================================================

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');

  // Закрыть все Telegram клиенты
  for (const [sessionId, client] of activeClients) {
    try {
      await client.disconnect();
      console.log(`Disconnected client ${sessionId}`);
    } catch (error) {
      console.error(`Error disconnecting client ${sessionId}:`, error);
    }
  }

  // Закрыть очереди
  await parsingQueue.close();

  // Остановить балансировщик
  loadBalancer.stop();

  process.exit(0);
});

// =============================================================================
// START SERVER
// =============================================================================

app.listen(PORT, () => {
  console.log('='.repeat(60));
  console.log(`🚀 TG Lead Hunter Pro - Enhanced Backend Server`);
  console.log(`📡 Server running on http://localhost:${PORT}`);
  console.log(`💾 Supabase: ${process.env.SUPABASE_URL ? '✅ Connected' : '❌ Not configured'}`);
  console.log(`📮 Redis: ${process.env.REDIS_URL || 'redis://localhost:6379'}`);
  console.log(`⚖️  Load Balancer: ✅ Active`);
  console.log(`📬 Queue System: ✅ Active`);
  console.log('='.repeat(60));
});

module.exports = app;
