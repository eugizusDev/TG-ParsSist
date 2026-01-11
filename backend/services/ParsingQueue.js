/**
 * Parsing Queue - Система очередей для управления задачами парсинга
 *
 * Использует Bull.js + Redis для:
 * - Распределения задач парсинга между воркерами
 * - Повторных попыток при ошибках
 * - Приоритезации задач
 * - Мониторинга прогресса
 */

const Queue = require('bull');
const { createClient } = require('@supabase/supabase-js');

class ParsingQueue {
  constructor(supabaseUrl, supabaseKey, redisUrl = 'redis://localhost:6379') {
    this.supabase = createClient(supabaseUrl, supabaseKey);

    // Создание очередей
    this.chatParsingQueue = new Queue('chat-parsing', redisUrl, {
      defaultJobOptions: {
        attempts: 3,              // 3 попытки при ошибке
        backoff: {
          type: 'exponential',    // Экспоненциальная задержка
          delay: 5000             // Начальная задержка 5 сек
        },
        removeOnComplete: 100,    // Хранить 100 последних завершенных
        removeOnFail: 500,        // Хранить 500 последних ошибок
      }
    });

    this.messageProcessingQueue = new Queue('message-processing', redisUrl, {
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: 'fixed', delay: 3000 },
      }
    });

    this.leadAnalysisQueue = new Queue('lead-analysis', redisUrl, {
      defaultJobOptions: {
        attempts: 1,
        priority: 1,
      }
    });

    // Обработчики задач
    this.setupProcessors();

    // Обработчики событий
    this.setupEventHandlers();

    console.log('✅ Parsing queues initialized');
  }

  /**
   * Добавить задачу парсинга чата в очередь
   */
  async addChatParsingTask(chatId, accountId, config = {}) {
    try {
      const job = await this.chatParsingQueue.add('parse-chat', {
        chatId,
        accountId,
        config: {
          limit: config.limit || 100,
          keywords: config.keywords || [],
          strategy: config.strategy || 'live_stream',
          offsetId: config.offsetId || 0,
        },
        createdAt: new Date().toISOString()
      }, {
        priority: config.priority || 5,
        jobId: `chat-${chatId}-${Date.now()}`,
      });

      console.log(`📥 Added parsing task for chat ${chatId} (Job ID: ${job.id})`);

      // Обновить статус чата в БД
      await this.supabase
        .from('chat_groups')
        .update({
          status: 'parsing',
          last_parsed_at: new Date().toISOString()
        })
        .eq('id', chatId);

      return job;

    } catch (error) {
      console.error('Error adding chat parsing task:', error);
      throw error;
    }
  }

  /**
   * Добавить задачу обработки сообщения
   */
  async addMessageProcessingTask(message, chatId, accountId) {
    try {
      const job = await this.messageProcessingQueue.add('process-message', {
        message,
        chatId,
        accountId,
        createdAt: new Date().toISOString()
      });

      return job;

    } catch (error) {
      console.error('Error adding message processing task:', error);
      throw error;
    }
  }

  /**
   * Добавить задачу AI анализа лида
   */
  async addLeadAnalysisTask(leadId, messageText, userId) {
    try {
      const job = await this.leadAnalysisQueue.add('analyze-lead', {
        leadId,
        messageText,
        userId,
        createdAt: new Date().toISOString()
      }, {
        priority: 1,
      });

      return job;

    } catch (error) {
      console.error('Error adding lead analysis task:', error);
      throw error;
    }
  }

  /**
   * Настройка обработчиков задач
   */
  setupProcessors() {
    // Обработчик парсинга чатов
    this.chatParsingQueue.process('parse-chat', async (job) => {
      const { chatId, accountId, config } = job.data;

      console.log(`🔄 Processing chat parsing task for chat ${chatId} with account ${accountId}`);

      try {
        // Обновить прогресс
        await job.progress(10);

        // Логирование начала
        await this.logEvent(accountId, 'parsing_started', {
          chat_id: chatId,
          message: `Started parsing chat ${chatId}`
        });

        // TODO: Реализовать фактический парсинг через TelegramClient
        // Здесь будет вызов парсера сообщений
        // const messages = await telegramParser.getMessages(chatId, accountId, config);

        // Симуляция парсинга (заменить на реальный)
        await job.progress(50);
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Обработка сообщений (добавление в очередь)
        // for (const message of messages) {
        //   await this.addMessageProcessingTask(message, chatId, accountId);
        // }

        await job.progress(90);

        // Обновить статус чата
        await this.supabase
          .from('chat_groups')
          .update({
            status: 'idle',
            last_parsed_at: new Date().toISOString()
          })
          .eq('id', chatId);

        await this.logEvent(accountId, 'parsing_completed', {
          chat_id: chatId,
          message: `Completed parsing chat ${chatId}`,
          messages_found: 0 // TODO: заменить на реальное количество
        });

        await job.progress(100);

        return { success: true, chatId, messagesFound: 0 };

      } catch (error) {
        console.error(`Error parsing chat ${chatId}:`, error);

        await this.supabase
          .from('chat_groups')
          .update({ status: 'error' })
          .eq('id', chatId);

        await this.logEvent(accountId, 'parsing_error', {
          chat_id: chatId,
          error: error.message
        });

        throw error;
      }
    });

    // Обработчик обработки сообщений
    this.messageProcessingQueue.process('process-message', async (job) => {
      const { message, chatId, accountId } = job.data;

      try {
        // TODO: Фильтрация по ключевым словам
        // TODO: Извлечение контактных данных
        // TODO: Сохранение в БД как лид

        // Если сообщение релевантно, создать лид
        // const leadId = await this.createLead(message, chatId, accountId);

        // Если создан лид, добавить на AI анализ
        // if (leadId) {
        //   await this.addLeadAnalysisTask(leadId, message.text, message.userId);
        // }

        return { success: true };

      } catch (error) {
        console.error('Error processing message:', error);
        throw error;
      }
    });

    // Обработчик AI анализа лидов
    this.leadAnalysisQueue.process('analyze-lead', async (job) => {
      const { leadId, messageText, userId } = job.data;

      try {
        // TODO: Вызов AI API (OpenAI/Gemini) для анализа
        // const analysis = await aiService.analyze(messageText);

        // Обновить лид с результатами анализа
        // await this.supabase
        //   .from('leads')
        //   .update({
        //     ai_score: analysis.score,
        //     intent_category: analysis.intent,
        //     buying_stage: analysis.stage
        //   })
        //   .eq('id', leadId);

        return { success: true, leadId };

      } catch (error) {
        console.error('Error analyzing lead:', error);
        throw error;
      }
    });

    console.log('✅ Queue processors configured');
  }

  /**
   * Настройка обработчиков событий очередей
   */
  setupEventHandlers() {
    // События парсинга чатов
    this.chatParsingQueue.on('completed', (job, result) => {
      console.log(`✅ Chat parsing job ${job.id} completed:`, result);
    });

    this.chatParsingQueue.on('failed', (job, error) => {
      console.error(`❌ Chat parsing job ${job.id} failed:`, error.message);
    });

    this.chatParsingQueue.on('progress', (job, progress) => {
      console.log(`📊 Job ${job.id} progress: ${progress}%`);
    });

    // События обработки сообщений
    this.messageProcessingQueue.on('completed', (job) => {
      console.log(`✅ Message processing job ${job.id} completed`);
    });

    this.messageProcessingQueue.on('failed', (job, error) => {
      console.error(`❌ Message processing job ${job.id} failed:`, error.message);
    });

    // События AI анализа
    this.leadAnalysisQueue.on('completed', (job) => {
      console.log(`✅ Lead analysis job ${job.id} completed`);
    });

    console.log('✅ Queue event handlers configured');
  }

  /**
   * Получить статистику очередей
   */
  async getQueueStats() {
    try {
      const [
        chatParsingCounts,
        messageProcessingCounts,
        leadAnalysisCounts
      ] = await Promise.all([
        this.chatParsingQueue.getJobCounts(),
        this.messageProcessingQueue.getJobCounts(),
        this.leadAnalysisQueue.getJobCounts()
      ]);

      return {
        chatParsing: chatParsingCounts,
        messageProcessing: messageProcessingCounts,
        leadAnalysis: leadAnalysisCounts,
        total: {
          waiting: chatParsingCounts.waiting + messageProcessingCounts.waiting + leadAnalysisCounts.waiting,
          active: chatParsingCounts.active + messageProcessingCounts.active + leadAnalysisCounts.active,
          completed: chatParsingCounts.completed + messageProcessingCounts.completed + leadAnalysisCounts.completed,
          failed: chatParsingCounts.failed + messageProcessingCounts.failed + leadAnalysisCounts.failed,
        }
      };

    } catch (error) {
      console.error('Error getting queue stats:', error);
      return null;
    }
  }

  /**
   * Получить активные задачи
   */
  async getActiveJobs() {
    try {
      const [chatJobs, messageJobs, analysisJobs] = await Promise.all([
        this.chatParsingQueue.getActive(),
        this.messageProcessingQueue.getActive(),
        this.leadAnalysisQueue.getActive()
      ]);

      return {
        chatParsing: chatJobs.map(j => ({ id: j.id, data: j.data, progress: j.progress() })),
        messageProcessing: messageJobs.map(j => ({ id: j.id, data: j.data })),
        leadAnalysis: analysisJobs.map(j => ({ id: j.id, data: j.data })),
      };

    } catch (error) {
      console.error('Error getting active jobs:', error);
      return null;
    }
  }

  /**
   * Очистить завершенные задачи
   */
  async cleanCompletedJobs(olderThan = 86400000) { // 24 часа по умолчанию
    try {
      await Promise.all([
        this.chatParsingQueue.clean(olderThan, 'completed'),
        this.messageProcessingQueue.clean(olderThan, 'completed'),
        this.leadAnalysisQueue.clean(olderThan, 'completed')
      ]);

      console.log('✅ Cleaned completed jobs older than 24 hours');

    } catch (error) {
      console.error('Error cleaning jobs:', error);
    }
  }

  /**
   * Остановить задачу
   */
  async cancelJob(queueName, jobId) {
    try {
      let queue;

      switch (queueName) {
        case 'chat-parsing':
          queue = this.chatParsingQueue;
          break;
        case 'message-processing':
          queue = this.messageProcessingQueue;
          break;
        case 'lead-analysis':
          queue = this.leadAnalysisQueue;
          break;
        default:
          throw new Error(`Unknown queue: ${queueName}`);
      }

      const job = await queue.getJob(jobId);

      if (job) {
        await job.remove();
        console.log(`✅ Cancelled job ${jobId} from ${queueName}`);
        return true;
      }

      return false;

    } catch (error) {
      console.error('Error cancelling job:', error);
      throw error;
    }
  }

  /**
   * Приостановить очередь
   */
  async pauseQueue(queueName) {
    try {
      let queue;

      switch (queueName) {
        case 'chat-parsing':
          queue = this.chatParsingQueue;
          break;
        case 'message-processing':
          queue = this.messageProcessingQueue;
          break;
        case 'lead-analysis':
          queue = this.leadAnalysisQueue;
          break;
        default:
          throw new Error(`Unknown queue: ${queueName}`);
      }

      await queue.pause();
      console.log(`⏸️  Paused queue: ${queueName}`);

    } catch (error) {
      console.error('Error pausing queue:', error);
      throw error;
    }
  }

  /**
   * Возобновить очередь
   */
  async resumeQueue(queueName) {
    try {
      let queue;

      switch (queueName) {
        case 'chat-parsing':
          queue = this.chatParsingQueue;
          break;
        case 'message-processing':
          queue = this.messageProcessingQueue;
          break;
        case 'lead-analysis':
          queue = this.leadAnalysisQueue;
          break;
        default:
          throw new Error(`Unknown queue: ${queueName}`);
      }

      await queue.resume();
      console.log(`▶️  Resumed queue: ${queueName}`);

    } catch (error) {
      console.error('Error resuming queue:', error);
      throw error;
    }
  }

  /**
   * Логирование событий в Supabase
   */
  async logEvent(sessionId, eventType, data = {}) {
    try {
      await this.supabase
        .from('parsing_logs')
        .insert({
          session_id: sessionId,
          event_type: eventType,
          message: data.message || eventType,
          metadata: data,
          created_at: new Date().toISOString()
        });
    } catch (error) {
      console.error('Logging error:', error);
    }
  }

  /**
   * Закрыть все очереди
   */
  async close() {
    await Promise.all([
      this.chatParsingQueue.close(),
      this.messageProcessingQueue.close(),
      this.leadAnalysisQueue.close()
    ]);

    console.log('✅ All queues closed');
  }
}

module.exports = ParsingQueue;
