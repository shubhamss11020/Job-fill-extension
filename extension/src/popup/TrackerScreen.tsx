import React, { useState, useEffect } from 'react';
import { Briefcase, Calendar, ExternalLink, Trash2 } from 'lucide-react';
import { ExtensionStorage } from '../storage/storage';
import { ApplicationLog } from '../types/resume';

export const TrackerScreen: React.FC = () => {
  const [logs, setLogs] = useState<ApplicationLog[]>([]);

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    const list = await ExtensionStorage.getApplications();
    setLogs(list);
  };

  const handleClear = async () => {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.remove(['workday_application_tracker'], () => loadLogs());
    } else {
      localStorage.removeItem('workday_application_tracker');
      loadLogs();
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-sm text-slate-100 flex items-center gap-1.5">
            <Briefcase className="w-4 h-4 text-indigo-400" />
            Application Tracker
          </h2>
          <p className="text-[11px] text-slate-400">Recorded Workday job applications ({logs.length})</p>
        </div>
        {logs.length > 0 && (
          <button
            onClick={handleClear}
            className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-red-400 rounded-lg border border-slate-800 transition"
            title="Clear Log History"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {logs.length === 0 ? (
        <div className="p-6 bg-slate-900/50 rounded-xl border border-slate-800 text-center space-y-2">
          <Briefcase className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-xs text-slate-400 font-medium">No job applications logged yet.</p>
          <p className="text-[10px] text-slate-500">Applications filled on Workday portals will appear here automatically.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
          {logs.map((log) => (
            <div key={log.id} className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 flex items-center justify-between text-xs hover:border-slate-700 transition">
              <div className="space-y-1">
                <div className="font-bold text-slate-200">{log.role}</div>
                <div className="text-[11px] font-semibold text-indigo-400 flex items-center gap-1">
                  <span>{log.company}</span>
                  <span className="text-slate-600">•</span>
                  <span className="text-slate-400 flex items-center gap-1 text-[10px]">
                    <Calendar className="w-3 h-3 text-slate-500" /> {log.date}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {log.status}
                </span>
                {log.url && (
                  <a href={log.url} target="_blank" rel="noreferrer" className="p-1 text-slate-400 hover:text-indigo-400">
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
