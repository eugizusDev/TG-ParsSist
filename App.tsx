
import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Settings, 
  Search, 
  Terminal, 
  Users, 
  Download, 
  Play, 
  Square,
  AlertCircle,
  Hash,
  MessageSquare,
  Database
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import SettingsView from './components/SettingsView';
import ChatFinder from './components/ChatFinder';
import LeadView from './components/LeadView';
import Sidebar from './components/Sidebar';
import DatabaseManager from './components/DatabaseManager';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'leads' | 'finder' | 'settings' | 'database'>('dashboard');
  const [isParsing, setIsParsing] = useState(false);

  return (
    <div className="flex h-screen bg-[#09090b] text-zinc-100 overflow-hidden">
      {/* Sidebar Navigation */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header / StatusBar */}
        <header className="h-16 border-b border-zinc-800 bg-[#09090b]/50 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold capitalize tracking-tight">
              {activeTab === 'dashboard' ? 'Рабочий стол' : 
               activeTab === 'leads' ? 'Горячие лиды' : 
               activeTab === 'finder' ? 'Поиск чатов' : 
               activeTab === 'database' ? 'Управление БД' : 'Настройки системы'}
            </h1>
            <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${isParsing ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-zinc-800 text-zinc-400 border border-zinc-700'}`}>
              {isParsing ? 'Live' : 'Offline'}
            </div>
          </div>

          <div className="flex items-center gap-4">
             <button 
              onClick={() => setIsParsing(!isParsing)}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                isParsing 
                ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/30' 
                : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-500/20'
              }`}
            >
              {isParsing ? <Square size={16} /> : <Play size={16} />}
              {isParsing ? 'Остановить' : 'Запустить парсер'}
            </button>
          </div>
        </header>

        {/* Dynamic Content */}
        <div className="flex-1 overflow-y-auto p-6 scroll-smooth">
          {activeTab === 'dashboard' && <Dashboard isParsing={isParsing} />}
          {activeTab === 'leads' && <LeadView />}
          {activeTab === 'finder' && <ChatFinder />}
          {activeTab === 'settings' && <SettingsView />}
          {activeTab === 'database' && <DatabaseManager />}
        </div>
      </main>
    </div>
  );
};

export default App;
