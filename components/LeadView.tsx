
import React, { useState, useEffect } from 'react';
import { Search, Filter, MessageCircle, MoreVertical, CheckCircle, Trash2, Loader2, Target, ChevronLeft, ChevronRight } from 'lucide-react';
import { DataService } from '../services/supabase';
import { Lead } from '../types';

const LeadView: React.FC = () => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);

  const loadLeads = async () => {
    setIsLoading(true);
    const { data, count } = await DataService.getLeads({ 
      page, 
      search: search.length > 2 ? search : undefined 
    });
    if (data) setLeads(data);
    if (count) setTotalCount(count);
    setIsLoading(false);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadLeads();
    }, 400); // Debounce для поиска
    return () => clearTimeout(timer);
  }, [search, page]);

  const handleStatusChange = async (id: string, status: string) => {
    await DataService.updateLeadStatus(id, status);
    setLeads(prev => prev.map(l => l.id === id ? { ...l, status: status as any } : l));
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-zinc-900 border border-zinc-800 p-4 rounded-2xl">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
          <input 
            type="text" 
            placeholder="Серверный поиск по сообщениям..."
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-4">
           <div className="text-xs text-zinc-500 font-medium">
             Найдено: <span className="text-zinc-200">{totalCount}</span>
           </div>
           <div className="flex items-center gap-1">
              <button 
                disabled={page === 0}
                onClick={() => setPage(p => p - 1)}
                className="p-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 rounded-lg text-zinc-400"
              >
                <ChevronLeft size={16} />
              </button>
              <button 
                disabled={(page + 1) * 50 >= totalCount}
                onClick={() => setPage(p => p + 1)}
                className="p-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 rounded-lg text-zinc-400"
              >
                <ChevronRight size={16} />
              </button>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {isLoading ? (
          <div className="p-20 flex flex-col items-center justify-center gap-4 text-zinc-600">
            <Loader2 size={32} className="animate-spin text-indigo-500" />
            <p className="text-[10px] font-bold uppercase tracking-[0.2em]">Синхронизация с узлом базы...</p>
          </div>
        ) : leads.map((lead) => (
          <div key={lead.id} className={`group bg-zinc-900/50 border ${lead.status === 'junk' ? 'opacity-50 grayscale' : ''} border-zinc-800 hover:border-zinc-700 p-5 rounded-3xl transition-all hover:shadow-2xl hover:shadow-black/40`}>
            {/* Lead Content (same UI as before but with better data handling) */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                  {lead.full_name[0].toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-zinc-100">{lead.full_name}</h4>
                    {lead.username && <span className="text-xs text-zinc-500 font-mono">@{lead.username}</span>}
                    <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full border border-zinc-700 uppercase tracking-widest font-bold">
                      {lead.chat_name}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">{new Date(lead.created_at).toLocaleString()}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-xs font-medium text-zinc-500 mb-1 flex items-center gap-1 justify-end">
                    <Target size={12} /> AI Score
                  </div>
                  <div className={`text-lg font-black ${lead.relevance_score > 80 ? 'text-emerald-500' : lead.relevance_score > 50 ? 'text-amber-500' : 'text-zinc-500'}`}>
                    {Math.round(lead.relevance_score)}%
                  </div>
                </div>
              </div>
            </div>
            
            <div className="mt-4 bg-zinc-950/50 p-5 rounded-2xl border border-white/5">
              <p className="text-zinc-300 text-sm leading-relaxed">
                {lead.content}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <div className="flex gap-2">
                <button 
                  onClick={() => handleStatusChange(lead.id, 'converted')}
                  className={`flex items-center gap-2 px-4 py-2 ${lead.status === 'converted' ? 'bg-emerald-600 text-white' : 'bg-emerald-500/10 text-emerald-500'} text-xs font-bold rounded-xl border border-emerald-500/20 transition-all`}
                >
                  <CheckCircle size={14} /> Конвертирован
                </button>
                <button 
                  onClick={() => handleStatusChange(lead.id, 'junk')}
                  className={`flex items-center gap-2 px-4 py-2 ${lead.status === 'junk' ? 'bg-rose-600 text-white' : 'bg-rose-500/10 text-rose-500'} text-xs font-bold rounded-xl border border-rose-500/20 transition-all`}
                >
                  <Trash2 size={14} /> Мусор
                </button>
              </div>
              {lead.username && (
                <a 
                  href={`https://t.me/${lead.username}`} 
                  target="_blank" 
                  rel="noreferrer"
                  className="flex items-center gap-2 px-5 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-600/20"
                >
                  <MessageCircle size={14} /> Начать диалог
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LeadView;
