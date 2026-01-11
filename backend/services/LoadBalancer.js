/**
 * Load Balancer - Система балансировки нагрузки между Telegram аккаунтами
 *
 * Функции:
 * - Распределение задач парсинга по доступным воркерам
 * - Мониторинг нагрузки на каждый аккаунт
 * - Автоматическое переназначение при перегрузке/бане
 * - Ротация аккаунтов для равномерной нагрузки
 */

const { createClient } = require('@supabase/supabase-js');

class LoadBalancer {
  constructor(supabaseUrl, supabaseKey) {
    this.supabase = createClient(supabaseUrl, supabaseKey);

    // Конфигурация лимитов
    this.config = {
      maxChatsPerAccount: 10,        // Максимум чатов на аккаунт
      maxRequestsPerHour: 30,        // Максимум запросов в час
      cooldownMinutes: 15,           // Кулдаун после превышения лимита
      healthCheckInterval: 60000,    // Проверка здоровья каждую минуту
      rebalanceInterval: 300000,     // Ребалансировка каждые 5 минут
    };

    // Кэш статистики аккаунтов
    this.accountStats = new Map();

    // Запуск периодических задач
    this.startHealthCheck();
    this.startRebalancing();
  }

  /**
   * Получить лучший доступный аккаунт для парсинга чата
   */
  async getBestAvailableAccount(chatId = null) {
    try {
      // Получить все активные аккаунты
      const { data: accounts, error } = await this.supabase
        .from('parsing_sessions')
        .select('*')
        .in('status', ['active', 'idle'])
        .order('last_activity', { ascending: true });

      if (error) throw error;

      if (!accounts || accounts.length === 0) {
        throw new Error('No available accounts. Please add Telegram accounts first.');
      }

      // Фильтрация доступных аккаунтов
      const availableAccounts = [];

      for (const account of accounts) {
        const stats = await this.getAccountStats(account.id);

        // Проверка лимитов
        if (stats.assignedChatsCount >= this.config.maxChatsPerAccount) {
          console.log(`Account ${account.id} is at max capacity (${stats.assignedChatsCount} chats)`);
          continue;
        }

        if (stats.requestsInLastHour >= this.config.maxRequestsPerHour) {
          console.log(`Account ${account.id} exceeded hourly limit`);
          await this.setCooldown(account.id);
          continue;
        }

        if (account.status === 'banned' || account.status === 'error') {
          continue;
        }

        availableAccounts.push({
          ...account,
          stats
        });
      }

      if (availableAccounts.length === 0) {
        throw new Error('All accounts are at capacity or in cooldown. Please add more accounts or wait.');
      }

      // Выбор аккаунта по алгоритму балансировки
      const selectedAccount = this.selectAccountByStrategy(availableAccounts);

      console.log(`Selected account ${selectedAccount.id} (${selectedAccount.stats.assignedChatsCount} chats, ${selectedAccount.stats.requestsInLastHour} requests/hour)`);

      return selectedAccount;

    } catch (error) {
      console.error('Error getting best account:', error);
      throw error;
    }
  }

  /**
   * Выбор аккаунта по стратегии балансировки
   * Стратегии: least-loaded, round-robin, weighted
   */
  selectAccountByStrategy(accounts, strategy = 'least-loaded') {
    switch (strategy) {
      case 'least-loaded':
        // Аккаунт с наименьшей нагрузкой
        return accounts.reduce((best, current) => {
          const bestLoad = best.stats.assignedChatsCount + (best.stats.requestsInLastHour / 10);
          const currentLoad = current.stats.assignedChatsCount + (current.stats.requestsInLastHour / 10);
          return currentLoad < bestLoad ? current : best;
        });

      case 'round-robin':
        // Простая ротация по очереди
        if (!this.lastUsedAccountIndex) this.lastUsedAccountIndex = 0;
        const selected = accounts[this.lastUsedAccountIndex % accounts.length];
        this.lastUsedAccountIndex++;
        return selected;

      case 'weighted':
        // Учитывается приоритет и нагрузка
        return accounts.reduce((best, current) => {
          const bestScore = (best.priority || 1) / (best.stats.assignedChatsCount + 1);
          const currentScore = (current.priority || 1) / (current.stats.assignedChatsCount + 1);
          return currentScore > bestScore ? current : best;
        });

      default:
        return accounts[0];
    }
  }

  /**
   * Получить статистику аккаунта
   */
  async getAccountStats(accountId) {
    // Проверка кэша
    if (this.accountStats.has(accountId)) {
      const cached = this.accountStats.get(accountId);
      if (Date.now() - cached.timestamp < 30000) { // Кэш 30 секунд
        return cached.stats;
      }
    }

    try {
      // Количество назначенных чатов
      const { count: assignedChatsCount } = await this.supabase
        .from('chat_groups')
        .select('*', { count: 'exact', head: true })
        .eq('assigned_account_id', accountId)
        .neq('status', 'paused');

      // Количество запросов за последний час
      const oneHourAgo = new Date(Date.now() - 3600000).toISOString();
      const { count: requestsInLastHour } = await this.supabase
        .from('parsing_logs')
        .select('*', { count: 'exact', head: true })
        .eq('session_id', accountId)
        .gte('created_at', oneHourAgo);

      // Общее количество найденных лидов
      const { data: sessionData } = await this.supabase
        .from('parsing_sessions')
        .select('total_leads_found')
        .eq('id', accountId)
        .single();

      const stats = {
        assignedChatsCount: assignedChatsCount || 0,
        requestsInLastHour: requestsInLastHour || 0,
        totalLeadsFound: sessionData?.total_leads_found || 0,
        loadPercentage: ((assignedChatsCount || 0) / this.config.maxChatsPerAccount) * 100,
      };

      // Кэширование
      this.accountStats.set(accountId, {
        stats,
        timestamp: Date.now()
      });

      return stats;

    } catch (error) {
      console.error(`Error getting stats for account ${accountId}:`, error);
      return {
        assignedChatsCount: 0,
        requestsInLastHour: 0,
        totalLeadsFound: 0,
        loadPercentage: 0,
      };
    }
  }

  /**
   * Назначить чат на аккаунт
   */
  async assignChatToAccount(chatId, accountId = null) {
    try {
      // Если аккаунт не указан, выбрать лучший
      if (!accountId) {
        const account = await this.getBestAvailableAccount(chatId);
        accountId = account.id;
      }

      // Обновить назначение в БД
      const { error } = await this.supabase
        .from('chat_groups')
        .update({
          assigned_account_id: accountId,
          status: 'idle',
          updated_at: new Date().toISOString()
        })
        .eq('id', chatId);

      if (error) throw error;

      // Логирование
      await this.logEvent(accountId, 'chat_assigned', {
        chat_id: chatId,
        message: `Chat assigned to account ${accountId}`
      });

      // Инвалидация кэша
      this.accountStats.delete(accountId);

      console.log(`Chat ${chatId} assigned to account ${accountId}`);

      return accountId;

    } catch (error) {
      console.error('Error assigning chat:', error);
      throw error;
    }
  }

  /**
   * Переназначить чат на другой аккаунт
   */
  async reassignChat(chatId, reason = 'manual') {
    try {
      // Получить текущее назначение
      const { data: chat } = await this.supabase
        .from('chat_groups')
        .select('*')
        .eq('id', chatId)
        .single();

      if (!chat) {
        throw new Error(`Chat ${chatId} not found`);
      }

      const oldAccountId = chat.assigned_account_id;

      // Выбрать новый аккаунт
      const newAccount = await this.getBestAvailableAccount(chatId);

      // Переназначить
      await this.assignChatToAccount(chatId, newAccount.id);

      // Логирование
      await this.logEvent(newAccount.id, 'chat_reassigned', {
        chat_id: chatId,
        old_account_id: oldAccountId,
        new_account_id: newAccount.id,
        reason: reason
      });

      console.log(`Chat ${chatId} reassigned from ${oldAccountId} to ${newAccount.id} (reason: ${reason})`);

      return newAccount.id;

    } catch (error) {
      console.error('Error reassigning chat:', error);
      throw error;
    }
  }

  /**
   * Установить кулдаун для аккаунта
   */
  async setCooldown(accountId, minutes = null) {
    const cooldownMinutes = minutes || this.config.cooldownMinutes;
    const cooldownUntil = new Date(Date.now() + cooldownMinutes * 60000).toISOString();

    try {
      const { error } = await this.supabase
        .from('parsing_sessions')
        .update({
          status: 'idle',
          cooldown_until: cooldownUntil,
          updated_at: new Date().toISOString()
        })
        .eq('id', accountId);

      if (error) throw error;

      await this.logEvent(accountId, 'cooldown_set', {
        message: `Account in cooldown for ${cooldownMinutes} minutes`,
        cooldown_until: cooldownUntil
      });

      console.log(`Account ${accountId} in cooldown until ${cooldownUntil}`);

    } catch (error) {
      console.error('Error setting cooldown:', error);
    }
  }

  /**
   * Отметить аккаунт как забаненный
   */
  async markAsBanned(accountId, reason = null) {
    try {
      const { error } = await this.supabase
        .from('parsing_sessions')
        .update({
          status: 'banned',
          error_message: reason,
          updated_at: new Date().toISOString()
        })
        .eq('id', accountId);

      if (error) throw error;

      // Переназначить все чаты этого аккаунта
      const { data: chats } = await this.supabase
        .from('chat_groups')
        .select('id')
        .eq('assigned_account_id', accountId);

      if (chats && chats.length > 0) {
        console.log(`Reassigning ${chats.length} chats from banned account ${accountId}`);

        for (const chat of chats) {
          try {
            await this.reassignChat(chat.id, 'account_banned');
          } catch (err) {
            console.error(`Failed to reassign chat ${chat.id}:`, err);
          }
        }
      }

      await this.logEvent(accountId, 'account_banned', {
        message: `Account banned: ${reason}`,
        reassigned_chats: chats?.length || 0
      });

      console.log(`Account ${accountId} marked as banned. Reason: ${reason}`);

    } catch (error) {
      console.error('Error marking account as banned:', error);
    }
  }

  /**
   * Периодическая проверка здоровья аккаунтов
   */
  startHealthCheck() {
    setInterval(async () => {
      try {
        const { data: accounts } = await this.supabase
          .from('parsing_sessions')
          .select('*')
          .in('status', ['active', 'idle']);

        if (!accounts) return;

        for (const account of accounts) {
          const stats = await this.getAccountStats(account.id);

          // Проверка превышения лимитов
          if (stats.requestsInLastHour >= this.config.maxRequestsPerHour) {
            console.log(`Account ${account.id} exceeded hourly limit`);
            await this.setCooldown(account.id);
          }

          // Проверка истечения кулдауна
          if (account.cooldown_until) {
            const cooldownEnd = new Date(account.cooldown_until);
            if (Date.now() > cooldownEnd.getTime()) {
              console.log(`Account ${account.id} cooldown expired, setting to idle`);
              await this.supabase
                .from('parsing_sessions')
                .update({
                  status: 'idle',
                  cooldown_until: null
                })
                .eq('id', account.id);
            }
          }
        }

      } catch (error) {
        console.error('Health check error:', error);
      }
    }, this.config.healthCheckInterval);

    console.log('✅ Health check started (interval: 1 minute)');
  }

  /**
   * Периодическая ребалансировка нагрузки
   */
  startRebalancing() {
    setInterval(async () => {
      try {
        console.log('🔄 Starting rebalancing...');

        const { data: accounts } = await this.supabase
          .from('parsing_sessions')
          .select('*')
          .in('status', ['active', 'idle']);

        if (!accounts || accounts.length < 2) return;

        // Получить статистику всех аккаунтов
        const accountsWithStats = await Promise.all(
          accounts.map(async (account) => ({
            ...account,
            stats: await this.getAccountStats(account.id)
          }))
        );

        // Найти перегруженные и недогруженные аккаунты
        const overloaded = accountsWithStats.filter(
          a => a.stats.assignedChatsCount > this.config.maxChatsPerAccount * 0.8
        );

        const underloaded = accountsWithStats.filter(
          a => a.stats.assignedChatsCount < this.config.maxChatsPerAccount * 0.3
        );

        if (overloaded.length > 0 && underloaded.length > 0) {
          console.log(`Found ${overloaded.length} overloaded and ${underloaded.length} underloaded accounts`);

          // Переназначить часть чатов с перегруженных на недогруженные
          for (const account of overloaded) {
            const { data: chats } = await this.supabase
              .from('chat_groups')
              .select('id')
              .eq('assigned_account_id', account.id)
              .eq('status', 'idle')
              .limit(2);

            if (chats && chats.length > 0) {
              for (const chat of chats) {
                await this.reassignChat(chat.id, 'rebalancing');
                await new Promise(resolve => setTimeout(resolve, 1000)); // Задержка между переназначениями
              }
            }
          }
        }

        console.log('✅ Rebalancing completed');

      } catch (error) {
        console.error('Rebalancing error:', error);
      }
    }, this.config.rebalanceInterval);

    console.log('✅ Rebalancing started (interval: 5 minutes)');
  }

  /**
   * Получить обзор распределения нагрузки
   */
  async getLoadDistribution() {
    try {
      const { data: accounts } = await this.supabase
        .from('parsing_sessions')
        .select('*');

      if (!accounts) return [];

      const distribution = await Promise.all(
        accounts.map(async (account) => {
          const stats = await this.getAccountStats(account.id);
          return {
            account_id: account.id,
            phone_number: account.phone_number,
            status: account.status,
            assigned_chats: stats.assignedChatsCount,
            requests_per_hour: stats.requestsInLastHour,
            total_leads: stats.totalLeadsFound,
            load_percentage: stats.loadPercentage,
            cooldown_until: account.cooldown_until,
          };
        })
      );

      return distribution.sort((a, b) => b.load_percentage - a.load_percentage);

    } catch (error) {
      console.error('Error getting load distribution:', error);
      return [];
    }
  }

  /**
   * Логирование событий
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
   * Остановка всех периодических задач
   */
  stop() {
    clearInterval(this.healthCheckInterval);
    clearInterval(this.rebalanceInterval);
    console.log('LoadBalancer stopped');
  }
}

module.exports = LoadBalancer;
