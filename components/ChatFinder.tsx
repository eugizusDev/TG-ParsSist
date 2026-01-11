import React, { useState, useEffect } from 'react';
import { 
  Search, MessageSquare, Trash2, Loader2, 
  Hash, Layers, Play, Square, Sliders, X, Save, Activity, Shield, Filter
} from 'lucide-react';
import { DataService } from '../services/supabase';
import { ChatGroup, ParsingSession } from '../types';

const ChatFinder: React.FC = () => {
  const [input, setInput] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [validatedChat, setValidatedChat] = useState<any | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingChat, setEditingChat] = useState<ChatGroup | null>(null);
  
  const [chats, setChats] = useState<ChatGroup[]>([]);
  const [availableAccounts, setAvailableAccounts] = useState<ParsingSession[]>([]);

  const loadData = async () => {
    setIsLoading(true);
    const { data: chatData } = await DataService.getAllChats();
    const { data: accData } = await DataService.getAccounts();
    
    if (chatData) setChats(chatData);
    if (accData) setAvailableAccounts(accData);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleValidate = () => {
    if (!input) return;
    setIsValidating(true);
    // Имитация валидации через API
    setTimeout(() => {
      setIsValidating(false);
      setValidatedChat({
        chat_id: Math.floor(Math.random() * 1000000000),
        title: input.includes('job') ? 'Tech Career Stream' : 'Networking Group',
        username: input.startsWith('@') ? input.slice(1) : input.split('/').pop(),
        members_count: (Math.floor(Math.random() * 20) + 1) + 'k',
        type: Math.random() > 0.5 ? 'Group' : 'Channel'
      });
    }, 800);
  };

  const handleAddChat = async () => {
    if (!validatedChat) return;
    setIsSaving(true);
    
    const accountSelect = document.getElementById('acc-select') as HTMLSelectElement;
    const assignedAccountId = accountSelect?.value;

    const newChat: Partial<ChatGroup> = {
      ...validatedChat,
      assigned_account_id: assignedAccountId || undefined,
      config: { 
        keywords: ['нужен', 'ищу', 'помогите'], 
        strategy: 'live_stream', 
        ai_depth: 'high' 
      }
    };

    const { error } = await DataService.addChat(newChat);
    if (!error) {
      await loadData();
      setIsAddModalOpen(false);
      setValidatedChat(null);
      setInput('');
      await DataService.logAction(`Источник "${newChat.title}" добавлен в БД`, 'success', newChat.chat_id);
    }
    setIsSaving(false);
  };

  const toggleStatus = async (id: string, currentStatus: string, chatId: number) => {
    const newStatus = currentStatus === 'parsing' ? 'idle' : 'parsing';
    await DataService.updateChatStatus(id, newStatus);
    setChats(prev => prev.map(c => c.id === id ? { ...c, status: newStatus as any } : c));
    await DataService.logAction(`Мониторинг ${newStatus === 'parsing' ? 'запущен' : 'остановлен'}`, 'info', chatId, id);
  };

  const saveConfigChanges = async () => {
    if (editingChat) {
      setIsSaving(true);
      await DataService.updateChatConfig(editingChat.id, editingChat.config);
      if (editingChat.assigned_account_id) {
        await DataService.updateAssignedAccount(editingChat.id, editingChat.assigned_account_id);
      }
      
      setChats(prev => prev.map(c => c.id === editingChat.id ? editingChat : c));
      setEditingChat(null);
      setIsSaving(false);
      await DataService.logAction('Конфигурация источника обновлена', 'success', editingChat.chat_id, editingChat.id);
    }
  };

  return (
    <div className="space-y-10 pb-32 animate-in fade-in duration-500">
      <section className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl shadow-sm relative overflow-hidden group">
        <h2 className="text-xl font-bold text-white mb-2 tracking-tight">Подключение ресурсов</h2>
        <p className="text-zinc-500 text-sm mb-6">Добавьте целевой чат и настройте его параметры для автоматического сбора лидов.</p>
        
        <div className="flex flex-col sm:flex-row items-stretch gap-3 max-w-2xl">
          <div className="relative flex-1">
            <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={18} />
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleValidate()}
              placeholder="@username_чата или ссылка"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all text-white"
            />
          </div>
          <button onClick={handleValidate} disabled={isValidating || !input} className="px-8 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl transition-all min-w-[120px]">
            {isValidating ? <Loader2 size={18} className="animate-spin" /> : 'Найти'}
          </button>
        </div>

        {validatedChat && (
          <div className="mt-8 p-5 bg-zinc-950 border border-white/5 rounded-2xl flex items-center justify-between animate-in slide-in-from-top-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-zinc-900 rounded-xl flex items-center justify-center text-indigo-400 border border-zinc-800">
                <MessageSquare size={24} />
              </div>
              <div>
                <h4 className="font-bold text-white text-sm">{validatedChat.title}</h4>
                <p className="text-[10px] text-zinc-600 font-mono mt-0.5">@{validatedChat.username} • {validatedChat.members_count} участников</p>
              </div>
            </div>
            <button onClick={() => setIsAddModalOpen(true)} className="px-5 py-2.5 bg-white text-zinc-950 font-bold rounded-xl text-[10px] uppercase tracking-widest active:scale-95">Подключить к БД</button>
          </div>
        )}
      </section>

      <div className="flex items-center justify-between px-2">
         <h3 className="font-bold text-zinc-500 text-[10px] uppercase tracking-[0.3em] flex items-center gap-2">
           <Layers size={14} /> Активные источники ({chats.length})
         </h3>
         {isLoading && <Loader2 size={14} className="animate-spin text-zinc-600" />}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {chats.map((chat) => (
          <div key={chat.id} className="group bg-zinc-900/40 border border-zinc-800/60 rounded-3xl p-6 hover:border-zinc-700 transition-all relative overflow-hidden">
            <div className={`absolute top-0 left-0 w-full h-1 transition-all ${chat.status === 'parsing' ? 'bg-indigo-500' : 'bg-transparent'}`} />
            
            <div className="flex justify-between items-start mb-6">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${chat.status === 'parsing' ? 'bg-indigo-600 shadow-lg shadow-indigo-600/20' : 'bg-zinc-800 opacity-40'}`}>
                <MessageSquare size={20} className="text-white" />
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => toggleStatus(chat.id, chat.status, chat.chat_id)} className={`w-9 h-9 rounded-lg flex items-center justify-center border ${chat.status === 'parsing' ? 'text-rose-500 border-rose-500/20' : 'text-emerald-500 border-emerald-500/20'}`}>
                  {chat.status === 'parsing' ? <Square size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
                </button>
                <button onClick={() => setEditingChat(chat)} className="w-9 h-9 bg-zinc-800/50 text-zinc-500 rounded-lg border border-zinc-700/50 flex items-center justify-center transition-all"><Sliders size={14} /></button>
              </div>
            </div>

            <h4 className="font-bold text-white mb-0.5 truncate tracking-tight">{chat.title}</h4>
            <div className="flex items-center gap-2 mb-6">
              <p className="text-[10px] text-zinc-600 font-mono">@{chat.username || 'no_username'}</p>
              <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${chat.config?.strategy === 'live_stream' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-amber-500/10 text-amber-500'}`}>
                {chat.config?.strategy?.replace('_', ' ') || 'NONE'}
              </span>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-zinc-950/40 rounded-xl border border-white/[0.03]">
               <div className="flex items-center gap-2 overflow-hidden">
                 <Shield size={10} className="text-zinc-600 shrink-0" />
                 <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-tight truncate">
                   {availableAccounts.find(a => a.id === chat.assigned_account_id)?.name || 'Не назначен'}
                 </span>
               </div>
               <button onClick={async () => { if(confirm('Удалить источник?')) { await DataService.deleteChat(chat.id); await loadData(); } }} className="p-1 text-zinc-800 hover:text-rose-500 transition-colors">
                 <Trash2 size={12} />
               </button>
            </div>
          </div>
        ))}
      </div>

      {editingChat && (
        <div className="fixed inset-0 z-[200] flex justify-end bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md h-full bg-zinc-900 border-l border-zinc-800 p-10 flex flex-col animate-in slide-in-from-right shadow-[-20px_0_50px_rgba(0,0,0,0.5)]">
             <div className="flex items-center justify-between mb-12">
               <div>
                 <h3 className="text-xl font-bold text-white tracking-tight">Конфигурация</h3>
                 <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1.5">{editingChat.title}</p>
               </div>
               <button onClick={() => setEditingChat(null)} className="p-2 text-zinc-600 hover:text-white"><X size={24} /></button>
             </div>

             <div className="flex-1 space-y-10 overflow-y-auto pr-2 custom-scrollbar">
                <div className="space-y-4">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2"><Shield size={14} className="text-emerald-500" /> Аккаунт воркер</label>
                  <div className="grid grid-cols-1 gap-2">
                    {availableAccounts.map((acc) => (
                      <button key={acc.id} onClick={() => setEditingChat({...editingChat, assigned_account_id: acc.id})} className={`w-full flex items-center justify-between px-5 py-3.5 rounded-2xl border transition-all ${editingChat.assigned_account_id === acc.id ? 'bg-indigo-600/5 border-indigo-500 text-white' : 'bg-zinc-950/40 border-zinc-800 text-zinc-600'}`}>
                        <div className="flex flex-col items-start">
                          <span className="text-xs font-bold">{acc.name}</span>
                          <span className="text-[9px] opacity-50 font-mono">{acc.phone}</span>
                        </div>
                        {editingChat.assigned_account_id === acc.id && <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2"><Activity size={14} className="text-amber-500" /> Стратегия</label>
                  <div className="flex p-1 bg-zinc-950 border border-zinc-800 rounded-2xl">
                    {['live_stream', 'deep_pulse'].map(s => (
                      <button key={s} onClick={() => setEditingChat({...editingChat, config: {...editingChat.config, strategy: s as any}})} className={`flex-1 py-3 text-[9px] font-bold uppercase rounded-xl transition-all ${editingChat.config.strategy === s ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-600 hover:text-zinc-400'}`}>
                        {s.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2"><Filter size={14} className="text-indigo-400" /> Ключевые слова</label>
                  <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-2xl flex flex-wrap gap-2 min-h-[100px] content-start">
                    {editingChat.config.keywords.map((kw, idx) => (
                      <div key={idx} className="px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-lg text-[10px] font-bold flex items-center gap-2">
                        {kw}
                        <button onClick={() => {
                          const newKws = editingChat.config.keywords.filter((_, i) => i !== idx);
                          setEditingChat({...editingChat, config: {...editingChat.config, keywords: newKws}});
                        }}><X size={12} /></button>
                      </div>
                    ))}
                    <input type="text" placeholder="+ Добавить" className="bg-transparent border-none outline-none text-[10px] text-white font-bold w-24 px-2" onKeyDown={(e: any) => {
                      if (e.key === 'Enter' && e.target.value) {
                        const newKws = [...editingChat.config.keywords, e.target.value];
                        setEditingChat({...editingChat, config: {...editingChat.config, keywords: newKws}});
                        e.target.value = '';
                      }
                    }} />
                  </div>
                </div>
             </div>

             <div className="pt-8 border-t border-zinc-800 mt-auto">
                <button onClick={saveConfigChanges} disabled={isSaving} className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl shadow-xl flex items-center justify-center gap-3 transition-all active:scale-95 text-xs uppercase tracking-widest">
                  {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Сохранить
                </button>
             </div>
          </div>
        </div>
      )}

      {isAddModalOpen && validatedChat && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/95 backdrop-blur-xl p-6">
          <div className="bg-zinc-900 border border-zinc-800 w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="p-8 bg-zinc-950/50 border-b border-zinc-800 text-center">
              <h3 className="font-bold text-lg text-white">Новый ресурс</h3>
              <p className="text-zinc-500 text-[10px] mt-1 font-bold uppercase tracking-widest">{validatedChat.title}</p>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest ml-1">Воркер аккаунт</label>
                <select id="acc-select" className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-xs font-bold text-zinc-400 outline-none">
                  <option value="">Не назначать</option>
                  {availableAccounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name} ({acc.phone})</option>)}
                </select>
              </div>
            </div>
            <div className="p-6 bg-zinc-950/80 flex gap-3 border-t border-zinc-800">
              <button onClick={() => setIsAddModalOpen(false)} className="flex-1 py-3 text-xs font-bold text-zinc-600 uppercase">Отмена</button>
              <button onClick={handleAddChat} disabled={isSaving} className="flex-[1.5] py-3 bg-indigo-600 text-white font-bold rounded-xl text-xs uppercase active:scale-95">
                {isSaving ? 'Сохранение...' : 'Добавить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatFinder;