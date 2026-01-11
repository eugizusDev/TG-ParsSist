
import React from 'react';
import { LayoutDashboard, Users, Search, Settings, ShieldCheck, Database } from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Статистика', icon: LayoutDashboard },
    { id: 'leads', label: 'Лиды', icon: Users },
    { id: 'database', label: 'База данных', icon: Database },
    { id: 'finder', label: 'Поиск чатов', icon: Search },
    { id: 'settings', label: 'Настройки', icon: Settings },
  ];

  return (
    <aside className="w-64 border-r border-zinc-800 flex flex-col bg-[#09090b]">
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-600/30">
          <ShieldCheck className="text-white" size={20} />
        </div>
        <span className="font-bold text-lg tracking-tight">Hunter<span className="text-indigo-500">Pro</span></span>
      </div>

      <nav className="flex-1 px-4 space-y-2 mt-4">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === item.id 
                ? 'bg-zinc-800 text-white shadow-sm ring-1 ring-zinc-700' 
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900'
            }`}
          >
            <item.icon size={18} />
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-4 mt-auto">
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500 mb-1 font-medium">Система мониторинга</p>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 rounded-full bg-green-500 shadow-lg shadow-green-500/50" />
            <span className="text-xs font-semibold text-zinc-200 uppercase tracking-tighter">2/10 Аккаунтов online</span>
          </div>
          <div className="w-full bg-zinc-800 h-1 rounded-full overflow-hidden">
             <div className="bg-green-500 h-full w-[20%]" />
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
