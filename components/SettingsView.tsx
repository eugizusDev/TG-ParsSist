
import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, Trash2, Smartphone, Shield, X, ArrowRight, ChevronLeft, 
  Loader2, AlertTriangle, Info, Lock, Key, Terminal, Database, Globe
} from 'lucide-react';
import { ParsingSession } from '../types';
import { DataService } from '../services/supabase';

const SettingsView: React.FC = () => {
  const [accounts, setAccounts] = useState<ParsingSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [bridgeOnline, setBridgeOnline] = useState<boolean | null>(null);
  
  // Wizard State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<{msg: string, type: 'info' | 'error' | 'success'}[]>([]);
  const logEndRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    api_id: '25233211',
    api_hash: '',
    code: '',
    password: '',
    phone_code_hash: '',
    manual_session: ''
  });

  useEffect(() => { 
    loadAccounts(); 
    checkBridge();
    const interval = setInterval(checkBridge, 5000);
    return () => clearInterval(interval);
  }, []);

  const checkBridge = async () => {
    const online = await DataService.checkBridgeHealth();
    setBridgeOnline(online);
  };

  const loadAccounts = async () => {
    setIsLoading(true);
    const { data } = await DataService.getAccounts();
    if (data) setAccounts(data);
    setIsLoading(false);
  };

  const handleRequestCode = async () => {
    if (!formData.phone || !formData.api_id || !formData.api_hash) {
      setError('Заполните все поля конфигурации');
      return;
    }
    
    setError(null);
    setIsPending(true);
    setWizardStep(2);
    setLogs([{ msg: 'Проверка связи с мостом...', type: 'info' }]);

    try {
      const res = await DataService.requestTgCode({
        phone: formData.phone,
        api_id: formData.api_id,
        api_hash: formData.api_hash,
        name: formData.name || 'Worker'
      });

      if (res.success) {
        setLogs(prev => [...prev, { msg: 'Связь с Telegram установлена. Код отправлен.', type: 'success' }]);
        setFormData(prev => ({ ...prev, phone_code_hash: res.phone_code_hash }));
      } else {
        throw new Error(res.error);
      }
    } catch (e: any) {
      const isOffline = e.message === 'BRIDGE_OFFLINE';
      const msg = isOffline 
        ? 'Ошибка: Мост (server.js) не запущен на порту 8000 или блокируется браузером.' 
        : `Ошибка: ${e.message}`;
      
      setLogs(prev => [...prev, { msg, type: 'error' }]);
      setError(msg);
      if (isOffline) setWizardStep(1);
    } finally {
      setIsPending(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!formData.code) return;
    setIsPending(true);
    setError(null);
    setLogs(prev => [...prev, { msg: 'Верификация кода...', type: 'info' }]);

    try {
      const res = await DataService.verifyTgCode({
        phone: formData.phone,
        code: formData.code,
        phone_code_hash: formData.phone_code_hash,
        api_id: formData.api_id,
        api_hash: formData.api_hash,
        password: formData.password || undefined,
        name: formData.name
      });

      if (res.success && res.session_string) {
        setLogs(prev => [...prev, { msg: 'Авторизация успешна!', type: 'success' }]);
        
        await DataService.addAccount({
          name: formData.name || `Session ${formData.phone.slice(-4)}`,
          phone: formData.phone,
          api_id: formData.api_id,
          api_hash: formData.api_hash,
          session_string: res.session_string,
          status: 'active'
        });
        
        setTimeout(() => {
          loadAccounts();
          closeModal();
        }, 1500);
      } else {
        setError(res.error || 'Ошибка кода');
        setLogs(prev => [...prev, { msg: `Ошибка: ${res.error}`, type: 'error' }]);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsPending(false);
    }
  };

  const handleManualImport = async () => {
    if (!formData.manual_session || !formData.phone) {
      setError('Укажите номер и строку сессии');
      return;
    }
    setIsPending(true);
    try {
      await DataService.addAccount({
        name: formData.name || 'Manual Worker',
        phone: formData.phone,
        api_id: formData.api_id,
        api_hash: formData.api_hash,
        session_string: formData.manual_session,
        status: 'active'
      });
      loadAccounts();
      closeModal();
    } catch (e) {
      setError('Ошибка сохранения');
    } finally {
      setIsPending(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setWizardStep(1);
    setLogs([]);
    setError(null);
    setFormData({ 
      name: '', phone: '', api_id: '25233211', api_hash: '', 
      code: '', password: '', phone_code_hash: '', manual_session: '' 
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Status Bar */}
      <div className="flex items-center justify-between bg-zinc-900/50 border border-zinc-800 p-8 rounded-[2.5rem] shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-indigo-500/10 rounded-3xl flex items-center justify-center text-indigo-500 border border-indigo-500/20 shadow-inner">
            <Smartphone size={32} />
          </div>
          <div>
            <h2 className="text-3xl font-black text-white tracking-tight">Рабочие сессии</h2>
            <div className="flex items-center gap-4 mt-1">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${bridgeOnline ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]'}`} />
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                  Bridge: {bridgeOnline === null ? 'Проверка...' : bridgeOnline ? 'Online' : 'Offline'}
                </span>
              </div>
              <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">
                Аккаунтов: {accounts.length}
              </div>
            </div>
          </div>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl transition-all shadow-xl shadow-indigo-600/20 active:scale-95 flex items-center gap-3 border border-indigo-400/20"
        >
          <Plus size={20} /> Добавить аккаунт
        </button>
      </div>

      {!bridgeOnline && bridgeOnline !== null && (
        <div className="bg-rose-500/10 border border-rose-500/20 p-6 rounded-[2rem] flex gap-4 items-start animate-in slide-in-from-top-4">
          <AlertTriangle className="text-rose-500 shrink-0" size={24} />
          <div>
            <h4 className="text-rose-500 font-bold text-sm">Backend Bridge не обнаружен</h4>
            <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
              Убедитесь, что вы запустили файл <code className="bg-zinc-800 px-1 rounded text-zinc-300">server.js</code> командой <code className="bg-zinc-800 px-1 rounded text-zinc-300">node server.js</code>. 
              Если вы используете HTTPS-версию сайта, браузер может блокировать запросы к <code className="bg-zinc-800 px-1 rounded text-zinc-300">http://localhost:8000</code> из соображений безопасности (Mixed Content).
            </p>
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
           [...Array(3)].map((_, i) => (
             <div key={i} className="h-64 bg-zinc-900/20 border border-zinc-800 rounded-[2rem] animate-pulse" />
           ))
        ) : accounts.map(acc => (
          <div key={acc.id} className="bg-zinc-900/40 border border-zinc-800 p-6 rounded-[2rem] hover:border-zinc-700 transition-all group relative overflow-hidden backdrop-blur-sm">
            <div className="flex justify-between items-start mb-6">
              <div className="w-12 h-12 bg-zinc-800 rounded-2xl flex items-center justify-center text-zinc-400 font-black text-xl border border-zinc-700 uppercase">
                {acc.name[0]}
              </div>
              <button 
                onClick={() => DataService.deleteAccount(acc.id).then(loadAccounts)}
                className="p-2 text-zinc-700 hover:text-rose-500 transition-colors"
              >
                <Trash2 size={18} />
              </button>
            </div>
            <h4 className="text-lg font-bold text-white mb-1 truncate">{acc.name}</h4>
            <p className="text-sm text-zinc-500 font-mono mb-6">{acc.phone}</p>
            <div className="flex items-center justify-between pt-4 border-t border-zinc-800/50">
               <div className="flex items-center gap-2 text-[10px] text-emerald-500 font-bold uppercase tracking-widest">
                 <Shield size={12} /> Сессия активна
               </div>
               <div className="text-[10px] text-zinc-500 font-mono">API: {acc.api_id}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-lg p-4 animate-in fade-in">
          <div className="bg-zinc-900 border border-zinc-800 w-full max-w-2xl rounded-[3rem] overflow-hidden shadow-2xl ring-1 ring-white/10 flex flex-col max-h-[90vh]">
            <div className="p-8 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg">
                  <Key size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white">Авторизация</h3>
                  <div className="flex gap-4 mt-1">
                    <button onClick={() => setWizardStep(1)} className={`text-[10px] uppercase font-bold tracking-widest ${wizardStep <= 2 ? 'text-indigo-400' : 'text-zinc-600'}`}>Автоматически</button>
                    <button onClick={() => setWizardStep(4)} className={`text-[10px] uppercase font-bold tracking-widest ${wizardStep === 4 ? 'text-indigo-400' : 'text-zinc-600'}`}>Ручной импорт</button>
                  </div>
                </div>
              </div>
              <button onClick={closeModal} className="p-3 hover:bg-zinc-800 rounded-full text-zinc-500"><X size={24} /></button>
            </div>

            <div className="p-10 overflow-y-auto space-y-8 flex-1 custom-scrollbar">
              {wizardStep === 1 ? (
                <div className="space-y-6 animate-in slide-in-from-bottom-4">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Имя</label>
                      <input type="text" placeholder="Worker Alpha" className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-6 py-4 text-sm focus:ring-2 focus:ring-indigo-500/20 outline-none text-white" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Телефон</label>
                      <input type="text" placeholder="+7..." className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-6 py-4 text-sm font-mono focus:ring-2 focus:ring-indigo-500/20 outline-none text-white" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">API ID</label>
                      <input type="text" className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-6 py-4 text-sm font-mono text-white" value={formData.api_id} onChange={e => setFormData({...formData, api_id: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">API Hash</label>
                      <input type="password" placeholder="••••" className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-6 py-4 text-sm font-mono text-white" value={formData.api_hash} onChange={e => setFormData({...formData, api_hash: e.target.value})} />
                    </div>
                  </div>
                  {!bridgeOnline && (
                    <div className="p-4 bg-rose-500/5 border border-rose-500/10 rounded-2xl flex gap-3 text-rose-500 text-[10px] font-bold">
                       <AlertTriangle size={14} className="shrink-0" />
                       Мост Offline. Автоматическая авторизация невозможна.
                    </div>
                  )}
                </div>
              ) : wizardStep === 2 ? (
                <div className="space-y-6 animate-in fade-in">
                  <div className="bg-black rounded-2xl border border-zinc-800 p-6 h-48 overflow-y-auto font-mono text-[11px] space-y-2">
                    {logs.map((l, i) => (
                      <div key={i} className={l.type === 'error' ? 'text-rose-400' : l.type === 'success' ? 'text-emerald-400' : 'text-zinc-500'}>
                        {l.msg}
                      </div>
                    ))}
                    <div ref={logEndRef} />
                  </div>
                  {formData.phone_code_hash && (
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Код из Telegram</label>
                        <input type="text" placeholder="12345" className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-6 py-4 text-2xl font-black text-center text-indigo-500 outline-none" value={formData.code} onChange={e => setFormData({...formData, code: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">2FA Пароль</label>
                        <input type="password" placeholder="Если есть" className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-6 py-4 text-sm text-white outline-none" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
                      </div>
                    </div>
                  )}
                  {error && <div className="text-rose-500 text-[10px] font-bold text-center uppercase tracking-widest">{error}</div>}
                </div>
              ) : (
                <div className="space-y-6 animate-in slide-in-from-bottom-4">
                   <div className="p-5 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl flex gap-4 items-center mb-4">
                    <Database size={20} className="text-indigo-400 shrink-0" />
                    <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Прямой импорт сессии (GramJS/Telethon)</p>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <input type="text" placeholder="Телефон" className="bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-xs text-white" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                      <input type="text" placeholder="Имя" className="bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-xs text-white" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                    </div>
                    <textarea 
                      placeholder="Вставьте SESSION_STRING здесь..." 
                      className="w-full h-32 bg-zinc-950 border border-zinc-800 rounded-2xl p-6 text-xs font-mono text-zinc-400 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                      value={formData.manual_session}
                      onChange={e => setFormData({...formData, manual_session: e.target.value})}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="p-8 bg-zinc-950/50 border-t border-zinc-800 flex items-center justify-between">
              {wizardStep === 2 && (
                <button onClick={() => setWizardStep(1)} className="text-zinc-500 font-bold hover:text-white transition-colors text-[10px] uppercase tracking-widest flex items-center gap-2">
                  <ChevronLeft size={16} /> Назад
                </button>
              )}
              <div className="flex-1" />
              <button 
                onClick={wizardStep === 4 ? handleManualImport : wizardStep === 1 ? handleRequestCode : handleVerifyCode}
                disabled={isPending || (wizardStep === 1 && !bridgeOnline)}
                className="px-12 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl shadow-xl shadow-indigo-600/20 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-3 text-[10px] uppercase tracking-widest"
              >
                {isPending ? <Loader2 size={16} className="animate-spin" /> : 'Продолжить'}
                {!isPending && <ArrowRight size={16} />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsView;
