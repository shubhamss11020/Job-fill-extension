import { WorkdayDetector } from './detector';
import { WorkdayExtractor } from './extractor';
import { WorkdayFiller } from './filler';
import { WorkdayValidator } from './validator';
import { WorkdayNavigator } from './navigator';
import { WorkdayObserver } from './observer';
import { FieldMapper } from '../ai/fieldMapper';
import { ExtensionStorage } from '../storage/storage';
import { FieldMappingResult } from '../types/field';
import { ResumeData } from '../types/resume';

class WorkdayContentController {
  private observer: WorkdayObserver;
  private isAutoFilling: boolean = false;
  private floatingBadge: HTMLElement | null = null;

  constructor() {
    this.observer = new WorkdayObserver(() => this.handleDomMutation());
    this.initMessageListeners();
    this.injectBadge();
  }

  private initMessageListeners() {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
        this.handleMessage(message).then(sendResponse);
        return true;
      });
    }
  }

  private async handleMessage(message: any): Promise<any> {
    switch (message.type) {
      case 'PING':
        return { status: 'PONG', step: WorkdayDetector.detectStep() };

      case 'DETECT_STEP':
        return { step: WorkdayDetector.detectStep() };

      case 'EXTRACT_FIELDS': {
        const fields = WorkdayExtractor.extractFields();
        return { step: WorkdayDetector.detectStep(), fieldsCount: fields.length, fields };
      }

      case 'AUTOFILL_CURRENT_STEP': {
        const resume = await ExtensionStorage.getResume();
        if (!resume) {
          return { success: false, error: 'No resume found. Please upload resume first.' };
        }
        return await this.runAutofillFlow(resume);
      }

      case 'SUBMIT_APPLICATION': {
        const success = await WorkdayNavigator.triggerFinalSubmit();
        return { success };
      }

      default:
        return { error: 'Unknown message type' };
    }
  }

  private async runAutofillFlow(resume: ResumeData): Promise<any> {
    this.isAutoFilling = true;
    this.updateBadge('Extracting fields...', 'blue');

    const jobInfo = WorkdayExtractor.extractJobInfo();
    const preferences = await ExtensionStorage.getPreferences();

    console.log('[Workday AI] Job Posting Detected:', jobInfo);
    console.log('[Workday AI] Starting Autofill Flow with Resume:', resume);

    await ExtensionStorage.logApplication({
      company: jobInfo.company,
      role: jobInfo.role,
      date: new Date().toLocaleDateString(),
      url: window.location.href,
      status: 'Draft',
    });

    const fields = WorkdayExtractor.extractFields();
    console.log(`[Workday AI] Found ${fields.length} fields on page.`, fields);

    const mappings: FieldMappingResult[] = [];
    let filledCount = 0;

    for (const field of fields) {
      let mapping = FieldMapper.mapField(field, resume, preferences);

      if (mapping.confidence < 0.75) {
        try {
          mapping = await FieldMapper.resolveAiMapping(field, resume, jobInfo.description, preferences);
        } catch (e) {
          console.warn('AI mapping error:', e);
        }
      }

      mappings.push(mapping);

      if (mapping.suggestedValue) {
        const filled = await WorkdayFiller.fillField(field, mapping);
        if (filled) filledCount++;
      }
    }

    const validation = WorkdayValidator.validateCurrentStep(fields);
    const currentStep = WorkdayDetector.detectStep();

    this.updateBadge(`Filled ${filledCount}/${fields.length} fields (${currentStep})`, 'green');
    this.isAutoFilling = false;

    if (currentStep === 'REVIEW') {
      this.showReviewModal(mappings);
    }

    return {
      success: true,
      step: currentStep,
      fieldsCount: fields.length,
      filledCount,
      mappings,
      validation,
    };
  }

  private handleDomMutation() {
    if (this.isAutoFilling) return;
    const currentStep = WorkdayDetector.detectStep();
    const fields = WorkdayExtractor.extractFields();
    this.updateBadge(`Workday: ${currentStep} (${fields.length} fields)`, 'purple');
  }

  private injectBadge() {
    if (document.getElementById('workday-ai-autofill-badge')) return;

    const badge = document.createElement('div');
    badge.id = 'workday-ai-autofill-badge';
    badge.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 9999999;
      background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%);
      color: #ffffff;
      padding: 12px 20px;
      border-radius: 9999px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 14px;
      font-weight: 700;
      box-shadow: 0 12px 30px rgba(79, 70, 229, 0.4);
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      transition: all 0.25s ease;
      border: 1px solid rgba(255,255,255,0.3);
    `;

    badge.innerHTML = `
      <span style="width: 10px; height: 10px; border-radius: 50%; background: #22c55e; box-shadow: 0 0 8px #22c55e;"></span>
      <span>✨ Autofill Form with AI</span>
    `;

    badge.onmouseenter = () => {
      badge.style.transform = 'translateY(-2px) scale(1.03)';
      badge.style.boxShadow = '0 16px 36px rgba(79, 70, 229, 0.5)';
    };

    badge.onmouseleave = () => {
      badge.style.transform = 'none';
      badge.style.boxShadow = '0 12px 30px rgba(79, 70, 229, 0.4)';
    };

    badge.onclick = async () => {
      const resume = await ExtensionStorage.getResume();
      if (!resume) {
        alert('Please upload your resume in the extension popup first!');
        return;
      }
      this.runAutofillFlow(resume);
    };

    document.body.appendChild(badge);
    this.floatingBadge = badge;
  }

  private updateBadge(text: string, color: 'blue' | 'green' | 'purple' | 'red') {
    if (!this.floatingBadge) return;
    const dotColors = {
      blue: '#3b82f6',
      green: '#22c55e',
      purple: '#a855f7',
      red: '#ef4444',
    };
    const spanDot = this.floatingBadge.querySelector('span');
    const spanText = this.floatingBadge.querySelectorAll('span')[1];
    if (spanDot) spanDot.style.background = dotColors[color];
    if (spanText) spanText.textContent = text;
  }

  private showReviewModal(mappings: FieldMappingResult[]) {
    const existing = document.getElementById('workday-review-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'workday-review-overlay';
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(15, 23, 42, 0.75);
      backdrop-filter: blur(4px);
      z-index: 9999999;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: system-ui, -apple-system, sans-serif;
    `;

    const modal = document.createElement('div');
    modal.style.cssText = `
      background: #ffffff;
      width: 560px;
      max-width: 90vw;
      max-height: 80vh;
      border-radius: 16px;
      padding: 24px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
      display: flex;
      flex-direction: column;
      gap: 16px;
    `;

    const rowsHtml = mappings
      .map(
        (m) => `
      <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
        <span style="font-weight: 500; color: #334155; font-size: 13px;">${m.label}</span>
        <span style="font-weight: 600; color: #0f172a; font-size: 13px;">${m.suggestedValue || '<em style="color:#94a3b8">Empty</em>'}</span>
      </div>
    `
      )
      .join('');

    modal.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between;">
        <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 0;">Final Application Review</h2>
        <span style="background: #e0e7ff; color: #4338ca; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 600;">Workday Review Step</span>
      </div>
      <p style="font-size: 13px; color: #64748b; margin: 0;">Review your mapped fields below before submitting your job application.</p>
      <div style="flex: 1; overflow-y: auto; max-height: 340px; padding-right: 4px;">
        ${rowsHtml}
      </div>
      <div style="display: flex; gap: 12px; justify-content: flex-end; margin-top: 8px;">
        <button id="review-cancel-btn" style="background: #f1f5f9; color: #475569; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 600; cursor: pointer;">Cancel</button>
        <button id="review-submit-btn" style="background: #4f46e5; color: #ffffff; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer;">Confirm & Submit Application</button>
      </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    document.getElementById('review-cancel-btn')?.addEventListener('click', () => overlay.remove());
    document.getElementById('review-submit-btn')?.addEventListener('click', async () => {
      overlay.remove();
      this.updateBadge('Submitting application...', 'blue');
      const submitted = await WorkdayNavigator.triggerFinalSubmit();
      if (submitted) {
        this.updateBadge('Application Submitted Successfully!', 'green');
      } else {
        this.updateBadge('Submit button not found', 'red');
      }
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new WorkdayContentController());
} else {
  new WorkdayContentController();
}
