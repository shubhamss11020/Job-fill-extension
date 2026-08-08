import React, { useState, useEffect } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { ExtensionStorage } from '../storage/storage';
import { extractTextFromFile, parseResumeWithAI } from '../ai/parser';
import { ResumeData } from '../types/resume';

export const UploadResume: React.FC<{ onResumeLoaded?: () => void }> = ({ onResumeLoaded }) => {
  const [resume, setResume] = useState<ResumeData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [jsonMode, setJsonMode] = useState<boolean>(false);
  const [editedJsonText, setEditedJsonText] = useState<string>('');

  useEffect(() => {
    loadSavedResume();
  }, []);

  const loadSavedResume = async () => {
    const saved = await ExtensionStorage.getResume();
    if (saved) {
      setResume(saved);
      setEditedJsonText(JSON.stringify(saved, null, 2));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);
    setStatusMsg(`Extracting text from ${file.name}...`);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result as string;
        await ExtensionStorage.saveResumeFile({ name: file.name, type: file.type, base64 });
      };
      reader.readAsDataURL(file);

      const rawText = await extractTextFromFile(file);
      setStatusMsg('Parsing structured profile with AI...');
      const parsed = await parseResumeWithAI(rawText);

      await ExtensionStorage.saveResume(parsed);
      setResume(parsed);
      setEditedJsonText(JSON.stringify(parsed, null, 2));
      setStatusMsg('Resume successfully parsed and saved!');
      if (onResumeLoaded) onResumeLoaded();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to process resume file');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveJson = async () => {
    try {
      const parsed = JSON.parse(editedJsonText);
      await ExtensionStorage.saveResume(parsed);
      setResume(parsed);
      setJsonMode(false);
      setStatusMsg('Resume profile updated!');
    } catch (err) {
      setError('Invalid JSON syntax. Please verify edits.');
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="border-2 border-dashed border-slate-700 hover:border-indigo-500 transition-colors rounded-xl p-5 text-center bg-slate-900/60 relative">
        <input
          type="file"
          accept=".pdf,.docx,.txt"
          onChange={handleFileUpload}
          disabled={loading}
          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
        />
        <div className="flex flex-col items-center gap-2">
          <div className="p-3 bg-indigo-600/20 text-indigo-400 rounded-full">
            {loading ? <RefreshCw className="w-6 h-6 animate-spin" /> : <Upload className="w-6 h-6" />}
          </div>
          <div>
            <p className="font-semibold text-sm text-slate-200">
              {loading ? 'Processing Resume...' : 'Drop your Resume (PDF or DOCX)'}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">Click to browse or drag file here</p>
          </div>
        </div>
      </div>

      {statusMsg && !error && (
        <div className="flex items-center gap-2 text-xs bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 p-2.5 rounded-lg">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-xs bg-rose-950/60 border border-rose-800/60 text-rose-300 p-2.5 rounded-lg">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {resume && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-400" />
              <h3 className="font-semibold text-xs text-slate-200 uppercase tracking-wider">Candidate Profile</h3>
            </div>
            <button
              onClick={() => setJsonMode(!jsonMode)}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
            >
              {jsonMode ? 'View Summary' : 'Edit Raw JSON'}
            </button>
          </div>

          {!jsonMode ? (
            <div className="text-xs space-y-2">
              <div className="flex justify-between border-b border-slate-800 pb-1.5">
                <span className="text-slate-400">Name</span>
                <span className="font-medium text-slate-200">{resume.firstName} {resume.lastName}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1.5">
                <span className="text-slate-400">Email</span>
                <span className="font-medium text-slate-200">{resume.email}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1.5">
                <span className="text-slate-400">Phone</span>
                <span className="font-medium text-slate-200">{resume.phone}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1.5">
                <span className="text-slate-400">Skills</span>
                <span className="font-medium text-slate-200 truncate max-w-[200px]">
                  {resume.skills?.slice(0, 4).join(', ') || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Experience</span>
                <span className="font-medium text-slate-200">
                  {resume.experience?.[0]?.company ? `${resume.experience[0].title} at ${resume.experience[0].company}` : '1 Position'}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <textarea
                value={editedJsonText}
                onChange={(e) => setEditedJsonText(e.target.value)}
                rows={8}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-[11px] font-mono text-slate-300 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={handleSaveJson}
                className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold"
              >
                Save JSON Changes
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
