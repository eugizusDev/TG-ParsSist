
import React from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from 'recharts';
// Added Terminal to the imports
import { TrendingUp, Users, MessageSquare, Target, Activity, Terminal } from 'lucide-react';

const data = [
  { name: '08:00', leads: 4, messages: 120 },
  { name: '10:00', leads: 7, messages: 250 },
  { name: '12:00', leads: 15, messages: 450 },
  { name: '14:00', leads: 12, messages: 380 },
  { name: '16:00', leads: 25, messages: 600 },
  { name: '18:00', leads: 18, messages: 480 },
  { name: '20:00', leads: 30, messages: 720 },
];

const stats = [
  { label: 'Всего лидов', value: '1,284', icon: Target, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
  { label: 'Активных чатов', value: '42', icon: Users, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  { label: 'Сообщений за 24ч', value: '18.5k', icon: MessageSquare, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  { label: 'Конверсия %', value: '12.4%', icon: TrendingUp, color: 'text-rose-500', bg: 'bg-rose-500/10' },
];

const Dashboard: React.FC<{ isParsing: boolean }> = ({ isParsing }) => {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl relative overflow-hidden group">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-zinc-500 uppercase tracking-tight">{stat.label}</p>
                <h3 className="text-3xl font-bold mt-1 tracking-tight text-white">{stat.value}</h3>
              </div>
              <div className={`${stat.bg} ${stat.color} p-3 rounded-xl ring-1 ring-inset ring-current/20`}>
                <stat.icon size={24} />
              </div>
            </div>
            <div className="flex items-center text-xs text-emerald-500 font-medium">
              <TrendingUp size={14} className="mr-1" /> +14.2% за неделю
            </div>
          </div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-6 rounded-2xl h-[400px] flex flex-col shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Activity size={20} className="text-indigo-500" /> Активность поиска
            </h3>
            <select className="bg-zinc-800 text-xs border border-zinc-700 rounded-md px-2 py-1 outline-none">
              <option>За 24 часа</option>
              <option>За неделю</option>
            </select>
          </div>
          <div className="flex-1 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="name" stroke="#52525b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#52525b" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', color: '#fff' }}
                />
                <Area type="monotone" dataKey="leads" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorLeads)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex flex-col shadow-sm">
           <h3 className="font-semibold text-lg mb-6 flex items-center gap-2">
              <Terminal size={20} className="text-zinc-400" /> Лог событий
           </h3>
           <div className="flex-1 overflow-y-auto space-y-3 font-mono text-[11px]">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="flex gap-3 text-zinc-400">
                  <span className="text-zinc-600">[{new Date().toLocaleTimeString()}]</span>
                  <span>{i % 2 === 0 ? 'INFO: Анализ чата @javascript_jobs' : 'SUCCESS: Найден потенциальный лид (Score: 88)'}</span>
                </div>
              ))}
              {isParsing && (
                <div className="flex gap-3 text-indigo-400 animate-pulse">
                   <span className="text-indigo-600">[{new Date().toLocaleTimeString()}]</span>
                   <span>PROCESS: Сканирование новых сообщений...</span>
                </div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
