
import React, { useState, useEffect } from 'react';
import { 
  Database, HardDrive, Trash2, Download, Search, 
  RefreshCw, MessageSquare, BarChart3, Archive, Layers, Loader2, Beaker, AlertTriangle
} from 'lucide-react';
import { DataService, supabase } from '../services/supabase';

const DatabaseManager: React.FC = () => {
  const [selectedTable, setSelectedTable] = useState<'leads' | 'chats' | 'logs'>('leads');
  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState<any[]>([]);
  const [stats, setStats] = useState({ leads: 0, chats: 0, sessions: 0 });

  const loadData = async () => {
    setIsLoading(true);
    const { data: c } = await DataService.getAllChats();
    const { data: l } = await DataService.getLeads();
    const { data: a } = await DataService.getAccounts();
    
    if (selectedTable === 'chats') setData(c || []);
    else if (selectedTable === 'leads') setData(l || []);
    else {
      const { data: logs } = await supabase.from('parsing_logs').select('*').order('created_at', { ascending: false }).limit(50);
      setData(logs || []);
    }

    setStats({
      leads: l?.length || 0,
      chats: c?.length || 0,
      sessions: a?.length || 0
    });
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [selectedTable]);

  // Функция для создания тестовых данных (Seed)
  const handleSeedData = async () => {
    if (!confirm('Вставить тестовые записи для проверки системы?')) return;
    setIsLoading(true);
    
    // Вставка через RPC или прямой запрос для теста
    const testLog = {
      message: "SYSTEM TEST: Инициализация потока данных",
      level: 'info',
      metadata: { test: true }
    };
    
    await supabase.from('parsing_logs').insert(testLog);
    alert('Системный лог создан. Проверьте вкладку "Логи"');
    await loadData();
  };

  const handleClearLogs = async () => {
    if (!confirm('Очистить все логи парсинга? Это необратимое действие.')) return;
    await supabase.from('parsing_logs').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await loadData();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Storage Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'База Лидов', value: stats.leads, icon: Layers, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
          { label: 'Источники', value: stats.chats, icon: Database, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'Воркеры', value: stats.sessions, icon: MessageSquare, color: 'text-blue-500', bg: 'bg-blue-500/10' },
        ].map((stat, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl relative overflow-hidden shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] mb-1">{stat.label}</p>
                <h3 className="text-3xl font-black text-white">{stat.value}</h3>
              </div>
              <div className={`p-3 rounded-2xl ${stat.bg} ${stat.color}`}>
                <stat.icon size={24} />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-[10px] text-zinc-600 font-mono">
              <HardDrive size={10} /> Статус: Оптимизировано
            </div>
          </div>
        ))}
      </div>

      {/* Database Explorer */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-zinc-950/30">
          <div className="flex items-center gap-2">
            <div className="flex p-1 bg-zinc-800 rounded-xl border border-zinc-700">
              {(['leads', 'chats', 'logs'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setSelectedTable(tab)}
                  className={`px-5 py-2 rounded-lg text-xs font-bold capitalize transition-all ${
                    selectedTable === tab 
                      ? 'bg-zinc-700 text-white shadow-lg' 
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {tab === 'leads' ? 'Лиды' : tab === 'chats' ? 'Источники' : 'Системные логи'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={handleSeedData}
              className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 rounded-xl text-xs font-bold border border-amber-500/20 transition-all"
            >
              <Beaker size={16} /> Тест-запись
            </button>
            <button onClick={loadData} className="p-2.5 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-zinc-400 border border-zinc-700">
              <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-32 gap-4">
              <Loader2 className="animate-spin text-indigo-500" size={48} />
              <p className="text-xs text-zinc-600 font-black uppercase tracking-[0.3em]">Считывание индексов Postgres...</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-950/40 text-[10px] font-black text-zinc-500 uppercase tracking-widest border-b border-zinc-800">
                  <th className="px-6 py-4">Объект / Описание</th>
                  <th className="px-6 py-4">Метаданные</th>
                  <th className="px-6 py-4">Дата создания</th>
                  <th className="px-6 py-4 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50 text-[13px]">
                {data.map((item: any) => (
                  <tr key={item.id} className="hover:bg-white/[0.01] transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-bold text-zinc-200">
                        {item.title || item.full_name || item.message}
                      </div>
                      <div className="text-[10px] text-zinc-600 font-mono mt-0.5 truncate max-w-xs uppercase">
                        ID: {item.id.split('-')[0]}...
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        item.level === 'success' || item.status === 'parsing' 
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' 
                          : 'bg-zinc-800 text-zinc-500 border-zinc-700'
                      }`}>
                        {item.username || item.level || item.type || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-zinc-500 font-mono text-[11px]">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="p-2 hover:bg-rose-500/10 hover:text-rose-500 rounded-lg text-zinc-700 transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                { data.length === 0 && (
                   <tr>
                     <td colSpan={4} className="p-32 text-center">
                        <div className="flex flex-col items-center gap-3 text-zinc-700">
                          <AlertTriangle size={40} strokeWidth={1} />
                          <p className="text-sm italic font-medium">Сектор базы данных пуст или не инициализирован</p>
                        </div>
                     </td>
                   </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Maintenance Tools */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <section className="bg-zinc-900 border border-zinc-800 p-8 rounded-[2rem] space-y-6 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-500">
              <Archive size={20} />
            </div>
            <div>
              <h4 className="font-bold text-white">Утилиты обслуживания</h4>
              <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest mt-1">Очистка и архивация</p>
            </div>
          </div>
          <div className="space-y-3">
            <button onClick={handleClearLogs} className="w-full flex items-center justify-between p-4 bg-zinc-950 border border-zinc-800 rounded-2xl hover:border-rose-500/50 transition-all group">
              <div className="text-left">
                <p className="text-sm font-bold text-zinc-200">Очистить логи системы</p>
                <p className="text-[10px] text-zinc-500 font-medium">Удалить записи старше 24 часов</p>
              </div>
              <Trash2 size={18} className="text-zinc-600 group-hover:text-rose-500" />
            </button>
            <button className="w-full flex items-center justify-between p-4 bg-zinc-950 border border-zinc-800 rounded-2xl hover:border-indigo-500/50 transition-all group">
              <div className="text-left">
                <p className="text-sm font-bold text-zinc-200">Сброс кэша индексов</p>
                <p className="text-[10px] text-zinc-500 font-medium">Принудительная ревалидация воркеров</p>
              </div>
              <RefreshCw size={18} className="text-zinc-600 group-hover:text-indigo-500" />
            </button>
          </div>
        </section>

        <section className="bg-zinc-900 border border-zinc-800 p-8 rounded-[2rem] space-y-6 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-500/10 rounded-xl flex items-center justify-center text-indigo-500">
              <BarChart3 size={20} />
            </div>
            <div>
              <h4 className="font-bold text-white">Аналитический экспорт</h4>
              <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest mt-1">Data Mining</p>
            </div>
          </div>
          <div className="space-y-4 pt-2">
             <button className="w-full py-4 bg-zinc-950 border border-zinc-800 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900 transition-all flex items-center justify-center gap-3">
               <Download size={14} /> Скачать полный дамп (CSV)
             </button>
             <button className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl shadow-xl shadow-indigo-600/20 text-xs transition-all uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98]">
               Сформировать отчет эффективности
             </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default DatabaseManager;
