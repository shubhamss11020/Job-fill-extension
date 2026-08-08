import React, { useState, useEffect } from 'react';
import { Key, Server, Save, CheckCircle2 } from 'lucide-react';
import { ExtensionStorage, AppSettings } from '../storage/storage';

export const Settings: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>({
    geminiApiKey: '',
    backendUrl: 'http://localhost:3001',
    enableAiFallback: true,
  });
  const [savedMsg, setSavedMsg] = useState<boolean>(false);

  useEffect(() => {
    ExtensionStorage.getSettings().then(setSettings);
  }, []);

  const handleSave = async () => {
    await ExtensionStorage.saveSettings(settings);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  return (
    <div className="p-4 space-y-4 text-xs">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <h3 className="font-semibold text-slate-200 text-xs uppercase tracking-wider">AI Configuration</h3>

        <div className="space-y-1">
          <label className="text-slate-400 font-medium flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5 text-indigo-400" /> Gemini API Key
          </label>
          <input
            type="password"
            placeholder="AIzaSy..."
            value={settings.geminiApiKey || ''}
            onChange={(e) => setSettings({ ...settings, geminiApiKey: e.target.value })}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-indigo-500"
          />
          <p className="text-[10px] text-slate-500">Optional if running local Express Backend</p>
        </div>

        <div className="space-y-1">
          <label className="text-slate-400 font-medium flex items-center gap-1.5">
            <Server className="w-3.5 h-3.5 text-indigo-400" /> Express Backend URL
          </label>
          <input
            type="text"
            placeholder="http://localhost:3001"
            value={settings.backendUrl || ''}
            onChange={(e) => setSettings({ ...settings, backendUrl: e.target.value })}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="pt-2 flex items-center justify-between">
          <span className="text-slate-300 font-medium">Enable Gemini AI Fallback</span>
          <input
            type="checkbox"
            checked={settings.enableAiFallback}
            onChange={(e) => setSettings({ ...settings, enableAiFallback: e.target.checked })}
            className="w-4 h-4 accent-indigo-600 rounded"
          />
        </div>
      </div>

      <button
        onClick={handleSave}
        className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30"
      >
        <Save className="w-4 h-4" /> Save Settings
      </button>

      {savedMsg && (
        <div className="flex items-center gap-2 text-xs bg-emerald-950 text-emerald-300 p-2.5 rounded-lg border border-emerald-800">
          <CheckCircle2 className="w-4 h-4" /> Settings updated successfully!
        </div>
      )}
    </div>
  );
};
