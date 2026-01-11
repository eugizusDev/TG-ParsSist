
export interface ParsingSession {
  id: string; // UUID
  name: string;
  phone: string;
  api_id: string;
  api_hash: string;
  session_string?: string;
  proxy?: string;
  status: 'active' | 'idle' | 'expired' | 'connecting' | 'error' | 'banned';
  total_leads_found: number;
  last_used_at?: string;
  created_at: string;
}

export interface ChatGroup {
  id: string; // UUID
  chat_id: number; // BIGINT Telegram ID
  title: string;
  username?: string;
  members_count?: string;
  type: 'Group' | 'Channel';
  status: 'parsing' | 'idle' | 'error' | 'paused';
  assigned_account_id?: string; // UUID
  leads_found: number;
  message_count: number;
  last_parsed_at?: string;
  config: {
    keywords: string[];
    strategy: 'live_stream' | 'deep_pulse';
    ai_depth: 'low' | 'medium' | 'high';
  };
  created_at: string;
}

export interface Lead {
  id: string; // UUID
  message_id: string; // UUID references messages.id
  chat_id: number;
  chat_name: string;
  user_id: number;
  username?: string;
  full_name: string;
  content: string;
  status: 'new' | 'contacted' | 'converted' | 'junk' | 'archived';
  relevance_score: number;
  ai_analysis?: any;
  tags?: string[];
  notes?: string;
  contacted_at?: string;
  created_at: string;
}

export interface ParsingLog {
  id: string;
  chat_id?: number;
  chat_group_id?: string;
  parsing_session_id?: string;
  message: string;
  level: 'debug' | 'info' | 'warning' | 'error' | 'success';
  metadata?: any;
  created_at: string;
}
