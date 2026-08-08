import React, { useState } from 'react';
import { FileText, Play, Sliders, Briefcase, Settings as SettingsIcon, Bot } from 'lucide-react';
import { UploadResume } from './UploadResume';
import { ReviewScreen } from './ReviewScreen';
import { PreferencesScreen } from './PreferencesScreen';
import { TrackerScreen } from './TrackerScreen';
import { Settings } from './Settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<'resume' | 'review' | 'preferences' | 'tracker' | 'settings'>('resume');

  return (
    <div className="w-[440px] min-h-[560px] bg-slate-950 text-slate-100 flex flex-col font-sans">
      <header className="p-4 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-lg shadow-indigo-600/30">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-sm text-slate-100 tracking-tight">Workday AI Job Fill</h1>
            <p className="text-[10px] text-slate-400 font-medium">Manifest V3 • Phase 2 Autonomous Engine</p>
          </div>
        </div>

        <nav className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 gap-0.5">
          <button
            onClick={() => setActiveTab('resume')}
            className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'resume' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Resume Upload"
          >
            <FileText className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveTab('review')}
            className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'review' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Autofill & Review"
          >
            <Play className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveTab('preferences')}
            className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'preferences' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="User Preferences Memory"
          >
            <Sliders className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveTab('tracker')}
            className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'tracker' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Application Tracker"
          >
            <Briefcase className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'settings' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Settings"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
        </nav>
      </header>

      <main className="flex-1 overflow-y-auto">
        {activeTab === 'resume' && <UploadResume onResumeLoaded={() => setActiveTab('review')} />}
        {activeTab === 'review' && <ReviewScreen />}
        {activeTab === 'preferences' && <PreferencesScreen />}
        {activeTab === 'tracker' && <TrackerScreen />}
        {activeTab === 'settings' && <Settings />}
      </main>

      <footer className="p-3 bg-slate-900/50 border-t border-slate-800/80 text-[10px] text-center text-slate-500">
        Workday AI Automation Engine • Multi-Profile & Application Tracker Active
      </footer>
    </div>
  );
}
