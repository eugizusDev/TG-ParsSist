
import { createClient } from '@supabase/supabase-js';
import { ParsingSession, ChatGroup, Lead } from '../types';

const SUPABASE_URL = 'https://osdokkfbdwopldzmckkw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9zZG9ra2ZiZHdvcGxkem1ja2t3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc4OTI5NDksImV4cCI6MjA4MzQ2ODk0OX0.37pByoAC9RudtSb3soCKQ627tbzASMFc-hJh4Gy1wr0';

const BRIDGE_URL = 'http://localhost:8000';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const DataService = {
  // --- BRIDGE STATUS ---
  
  async checkBridgeHealth(): Promise<boolean> {
    try {
      const res = await fetch(`${BRIDGE_URL}/health`, { method: 'GET', mode: 'cors' });
      return res.ok;
    } catch (e) {
      return false;
    }
  },

  // --- TELEGRAM AUTH ---
  
  async requestTgCode(payload: { phone: string, api_id: string, api_hash: string, name: string }) {
    try {
      const response = await fetch(`${BRIDGE_URL}/auth/request-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        mode: 'cors'
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Ошибка сервера моста');
      }
      return await response.json();
    } catch (e: any) {
      if (e.message === 'Failed to fetch') {
        throw new Error('BRIDGE_OFFLINE');
      }
      throw e;
    }
  },

  async verifyTgCode(payload: any) {
    try {
      const response = await fetch(`${BRIDGE_URL}/auth/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        mode: 'cors'
      });
      return await response.json();
    } catch (e: any) {
      throw new Error(e.message === 'Failed to fetch' ? 'BRIDGE_OFFLINE' : e.message);
    }
  },

  // --- ACCOUNTS ---
  
  async getAccounts() {
    return await supabase.from('parsing_sessions').select('*').order('created_at', { ascending: false });
  },

  async addAccount(acc: Partial<ParsingSession>) {
    return await supabase.from('parsing_sessions').upsert(acc, { onConflict: 'phone' }).select();
  },

  async deleteAccount(id: string) {
    return await supabase.from('parsing_sessions').delete().eq('id', id);
  },

  // --- CHATS ---
  
  async getAllChats() {
    return await supabase.from('chat_groups').select('*, parsing_sessions(name, phone)').order('created_at', { ascending: false });
  },

  async addChat(chat: Partial<ChatGroup>) {
    return await supabase.from('chat_groups').insert(chat).select();
  },

  async deleteChat(id: string) {
    return await supabase.from('chat_groups').delete().eq('id', id);
  },

  async updateChatStatus(id: string, status: string) {
    return await supabase.from('chat_groups').update({ status }).eq('id', id);
  },

  async updateChatConfig(id: string, config: any) {
    return await supabase.from('chat_groups').update({ config }).eq('id', id);
  },

  async updateAssignedAccount(id: string, assigned_account_id: string) {
    return await supabase.from('chat_groups').update({ assigned_account_id }).eq('id', id);
  },

  // --- LEADS ---
  
  async getLeads(options: any = {}) {
    const { page = 0, limit = 50, search } = options;
    let query = supabase.from('leads').select('*', { count: 'exact' });
    if (search) query = query.ilike('content', `%${search}%`);
    return await query.range(page * limit, (page + 1) * limit - 1).order('created_at', { ascending: false });
  },

  async updateLeadStatus(id: string, status: string) {
    return await supabase.from('leads').update({ status }).eq('id', id);
  },

  async logAction(message: string, level: string, chatId?: number, chatGroupId?: string) {
    return await supabase.from('parsing_logs').insert({ message, level, chat_id: chatId, chat_group_id: chatGroupId });
  }
};
