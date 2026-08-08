import React, { useState, useEffect } from 'react';
import { Sliders, Save, CheckCircle2 } from 'lucide-react';
import { ExtensionStorage, defaultPreferences } from '../storage/storage';
import { UserPreferences } from '../types/resume';

export const PreferencesScreen: React.FC = () => {
  const [prefs, setPrefs] = useState<UserPreferences>(defaultPreferences);
  const [saved, setSaved] = useState<boolean>(false);

  useEffect(() => {
    loadPrefs();
  }, []);

  const loadPrefs = async () => {
    const data = await ExtensionStorage.getPreferences();
    setPrefs(data);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await ExtensionStorage.savePreferences(prefs);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <form onSubmit={handleSave} className="p-4 space-y-4">
      <div>
        <h2 className="font-bold text-sm text-slate-100 flex items-center gap-1.5">
          <Sliders className="w-4 h-4 text-indigo-400" />
          User Preference Memory
        </h2>
        <p className="text-[11px] text-slate-400">Recurring candidate preferences auto-mapped into Workday screening questions.</p>
      </div>

      <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Target Country</label>
          <input
            type="text"
            value={prefs.country || ''}
            onChange={(e) => setPrefs({ ...prefs, country: e.target.value })}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            placeholder="e.g. India / United States"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Work Authorization</label>
          <input
            type="text"
            value={prefs.workAuthorization || ''}
            onChange={(e) => setPrefs({ ...prefs, workAuthorization: e.target.value })}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            placeholder="e.g. Authorized to work in India (Yes)"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">How Did You Hear About Us? (Source)</label>
          <input
            type="text"
            value={prefs.howDidYouHear || ''}
            onChange={(e) => setPrefs({ ...prefs, howDidYouHear: e.target.value })}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            placeholder="e.g. Career Site / Campus / LinkedIn"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Requires Visa Sponsorship?</label>
          <input
            type="text"
            value={prefs.requiresSponsorship || ''}
            onChange={(e) => setPrefs({ ...prefs, requiresSponsorship: e.target.value })}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            placeholder="e.g. No"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Notice Period</label>
          <input
            type="text"
            value={prefs.noticePeriod || ''}
            onChange={(e) => setPrefs({ ...prefs, noticePeriod: e.target.value })}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            placeholder="e.g. Immediate / 2 Weeks"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Expected Salary</label>
          <input
            type="text"
            value={prefs.expectedSalary || ''}
            onChange={(e) => setPrefs({ ...prefs, expectedSalary: e.target.value })}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            placeholder="e.g. Market Competitive"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Relocation Preference</label>
          <input
            type="text"
            value={prefs.relocation || ''}
            onChange={(e) => setPrefs({ ...prefs, relocation: e.target.value })}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            placeholder="e.g. Yes / Flexible"
          />
        </div>
      </div>

      <button
        type="submit"
        className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/30 transition"
      >
        {saved ? (
          <>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            Saved Preferences!
          </>
        ) : (
          <>
            <Save className="w-3.5 h-3.5" />
            Save Preferences
          </>
        )}
      </button>
    </form>
  );
};
