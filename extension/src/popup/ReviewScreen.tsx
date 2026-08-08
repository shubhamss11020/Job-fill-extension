import React, { useState, useEffect } from 'react';
import { Sparkles, ArrowRight, Eye } from 'lucide-react';
import { ExtractedField, FieldMappingResult, WorkdayStep } from '../types/field';
import { ExtensionStorage } from '../storage/storage';

export const ReviewScreen: React.FC = () => {
  const [step, setStep] = useState<WorkdayStep>('UNKNOWN');
  const [fields, setFields] = useState<ExtractedField[]>([]);
  const [mappings, setMappings] = useState<FieldMappingResult[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [statusText, setStatusText] = useState<string>('');

  useEffect(() => {
    scanPage();
  }, []);

  const scanPage = async () => {
    setLoading(true);
    setStatusText('Scanning Workday page fields...');

    if (typeof chrome !== 'undefined' && chrome.tabs) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        const sendExtract = () => {
          chrome.tabs.sendMessage(tab.id!, { type: 'EXTRACT_FIELDS' }, (res) => {
            if (chrome.runtime.lastError || !res) {
              if (chrome.scripting) {
                chrome.scripting.executeScript(
                  { target: { tabId: tab.id! }, files: ['content.js'] },
                  () => {
                    setTimeout(() => {
                      chrome.tabs.sendMessage(tab.id!, { type: 'EXTRACT_FIELDS' }, (retryRes) => {
                        if (retryRes) {
                          setStep(retryRes.step || 'START_APPLICATION');
                          setFields(retryRes.fields || []);
                          setStatusText(`Detected Step: ${retryRes.step} (${retryRes.fieldsCount || 0} fields)`);
                        } else {
                          setStatusText('Please refresh your Workday page tab once to connect autofill.');
                        }
                        setLoading(false);
                      });
                    }, 200);
                  }
                );
                return;
              }
              setStatusText('Please refresh your Workday page tab once.');
              setLoading(false);
            } else {
              setStep(res.step || 'MY_INFORMATION');
              setFields(res.fields || []);
              setStatusText(`Detected Step: ${res.step} (${res.fieldsCount || 0} fields)`);
              setLoading(false);
            }
          });
        };
        sendExtract();
        return;
      }
    }

    setStep('MY_INFORMATION');
    setFields([
      { id: '1', label: 'First Name', type: 'text', required: true, elementSelector: '#fn' },
      { id: '2', label: 'Last Name', type: 'text', required: true, elementSelector: '#ln' },
      { id: '3', label: 'Email Address', type: 'text', required: true, elementSelector: '#em' },
      { id: '4', label: 'Work Experience Summary', type: 'textarea', required: false, elementSelector: '#exp' },
    ]);
    setStatusText('Page scan complete (4 fields)');
    setLoading(false);
  };

  const handleAutofillStep = async () => {
    setLoading(true);
    setStatusText('Executing AI Autofill Engine...');

    if (typeof chrome !== 'undefined' && chrome.tabs) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        chrome.tabs.sendMessage(tab.id, { type: 'AUTOFILL_CURRENT_STEP' }, (res) => {
          if (res) {
            setMappings(res.mappings || []);
            setStatusText(`Autofilled ${res.filledCount}/${res.fieldsCount} fields successfully!`);
          }
          setLoading(false);
        });
        return;
      }
    }

    const resume = await ExtensionStorage.getResume();
    if (!resume) {
      setStatusText('Please upload a resume first.');
      setLoading(false);
      return;
    }

    setMappings([
      { fieldId: '1', label: 'First Name', suggestedValue: resume.firstName, confidence: 0.99, mappingLayer: 'dictionary' },
      { fieldId: '2', label: 'Last Name', suggestedValue: resume.lastName, confidence: 0.99, mappingLayer: 'dictionary' },
      { fieldId: '3', label: 'Email Address', suggestedValue: resume.email, confidence: 0.99, mappingLayer: 'dictionary' },
      { fieldId: '4', label: 'Work Experience Summary', suggestedValue: resume.summary || 'Software Engineer', confidence: 0.88, mappingLayer: 'ai' },
    ]);
    setStatusText('Autofill simulated!');
    setLoading(false);
  };

  const handleSubmitApplication = async () => {
    setLoading(true);
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        chrome.tabs.sendMessage(tab.id, { type: 'SUBMIT_APPLICATION' }, (res) => {
          setStatusText(res?.success ? 'Application Submitted!' : 'Submit failed');
          setLoading(false);
        });
      }
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
        <div>
          <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Current Workflow Step</span>
          <p className="text-sm font-bold text-indigo-400 mt-0.5">{step}</p>
        </div>
        <button
          onClick={scanPage}
          disabled={loading}
          className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs flex items-center gap-1 font-medium"
        >
          <Eye className="w-3.5 h-3.5" /> Re-scan
        </button>
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleAutofillStep}
          disabled={loading}
          className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 transition-all"
        >
          <Sparkles className="w-4 h-4" /> Autofill Step Fields
        </button>
        {step === 'REVIEW' && (
          <button
            onClick={handleSubmitApplication}
            disabled={loading}
            className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1 shadow-lg shadow-emerald-600/30"
          >
            Submit <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {statusText && <p className="text-[11px] text-slate-400 text-center">{statusText}</p>}

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2 max-h-[260px] overflow-y-auto">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-300 pb-2 border-b border-slate-800">
          <span>Field Label ({fields.length})</span>
          <span>Mapping Status</span>
        </div>

        {fields.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-xs">
            No input fields detected on page yet. Navigate to a Workday form page.
          </div>
        ) : (
          fields.map((f) => {
            const mapped = mappings.find((m) => m.fieldId === f.id || m.label === f.label);
            return (
              <div key={f.id} className="py-1.5 border-b border-slate-800/60 last:border-none space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-200 font-medium truncate max-w-[200px]">
                    {f.label} {f.required && <span className="text-rose-400">*</span>}
                  </span>
                  {mapped ? (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        mapped.mappingLayer === 'dictionary'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : mapped.mappingLayer === 'similarity'
                          ? 'bg-sky-950 text-sky-400 border border-sky-800'
                          : 'bg-purple-950 text-purple-400 border border-purple-800'
                      }`}
                    >
                      {mapped.mappingLayer} ({(mapped.confidence * 100).toFixed(0)}%)
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-500">Pending</span>
                  )}
                </div>
                {mapped?.suggestedValue && (
                  <p className="text-[11px] text-indigo-300 bg-slate-950 px-2 py-1 rounded border border-slate-800/80 font-mono truncate">
                    {mapped.suggestedValue}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
