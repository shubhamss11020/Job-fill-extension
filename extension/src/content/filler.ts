import { ExtractedField, FieldMappingResult } from '../types/field';
import { ExtensionStorage } from '../storage/storage';

export class WorkdayFiller {
  static async fillField(field: ExtractedField, mapping: FieldMappingResult): Promise<boolean> {
    const el = document.querySelector<HTMLElement>(field.elementSelector);
    if (!el) {
      console.warn(`[Workday AI Filler] Element for field "${field.label}" not found with selector: ${field.elementSelector}`);
      return false;
    }

    if (field.type === 'file' || field.label.toLowerCase().includes('resume') || field.label.toLowerCase().includes('file')) {
      return await this.fillFileInput(el);
    }

    if (!mapping.suggestedValue) return false;

    if (mapping.confidence >= 0.90) {
      el.style.border = '2px solid #22c55e';
    } else if (mapping.confidence >= 0.65) {
      el.style.border = '2px solid #eab308';
    } else {
      el.style.border = '2px solid #f97316';
    }

    console.log(`[Workday AI Filler] Filling field "${field.label}" (${field.type}) => "${mapping.suggestedValue}" (Confidence: ${(mapping.confidence * 100).toFixed(0)}%)`);

    try {
      switch (field.type) {
        case 'date': {
          const normDate = this.normalizeDateString(mapping.suggestedValue, 'date', field.label);
          return await this.fillTextInput(el as HTMLInputElement | HTMLTextAreaElement, normDate);
        }

        case 'text':
        case 'textarea': {
          let val = mapping.suggestedValue;
          if (field.label.toLowerCase().includes('date') || field.label.toLowerCase().includes('month') || field.label.toLowerCase().includes('year')) {
            val = this.normalizeDateString(val, 'text', field.label);
          }
          return await this.fillTextInput(el as HTMLInputElement | HTMLTextAreaElement, val);
        }

        case 'select': {
          let val = mapping.suggestedValue;
          if (field.label.toLowerCase().includes('month')) {
            val = this.normalizeDateString(val, 'text', field.label);
          }
          return await this.fillStandardSelect(el as HTMLSelectElement, val);
        }

        case 'search-select': {
          let val = mapping.suggestedValue;
          if (field.label.toLowerCase().includes('month')) {
            val = this.normalizeDateString(val, 'text', field.label);
          }
          return await this.fillWorkdaySearchSelect(el, val);
        }

        case 'radio':
          return await this.fillRadioButton(el, mapping.suggestedValue);

        case 'checkbox':
          return await this.fillCheckbox(el as HTMLInputElement, mapping.suggestedValue);

        default:
          return await this.fillTextInput(el as HTMLInputElement, mapping.suggestedValue);
      }
    } catch (err) {
      console.error(`Failed to fill field "${field.label}":`, err);
      return false;
    }
  }

  private static setNativeValue(element: HTMLInputElement | HTMLTextAreaElement, value: string) {
    const prototype = element.tagName.toLowerCase() === 'textarea'
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;

    const valueSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
    if (valueSetter) {
      valueSetter.call(element, value);
    } else {
      element.value = value;
    }

    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
    element.dispatchEvent(new Event('blur', { bubbles: true }));
  }

  private static async fillTextInput(
    el: HTMLInputElement | HTMLTextAreaElement,
    value: string
  ): Promise<boolean> {
    el.focus();
    this.setNativeValue(el, value);
    el.blur();
    return true;
  }

  private static async fillStandardSelect(
    el: HTMLSelectElement,
    value: string
  ): Promise<boolean> {
    const options = Array.from(el.options);
    const targetOption = options.find(
      (opt) =>
        opt.text.toLowerCase().includes(value.toLowerCase()) ||
        opt.value.toLowerCase().includes(value.toLowerCase())
    );

    if (targetOption) {
      el.value = targetOption.value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.dispatchEvent(new Event('blur', { bubbles: true }));
      return true;
    }
    return false;
  }

  private static async fillWorkdaySearchSelect(
    el: HTMLElement,
    value: string
  ): Promise<boolean> {
    el.focus();
    el.click();

    if (el.tagName.toLowerCase() === 'input') {
      this.setNativeValue(el as HTMLInputElement, value);
    }

    await new Promise((r) => setTimeout(r, 400));

    const listboxItems = document.querySelectorAll<HTMLElement>(
      '[role="option"], [data-automation-id*="menuItem"], [data-automation-id="select-option"], ul[role="listbox"] li'
    );

    for (const item of Array.from(listboxItems)) {
      const text = item.textContent?.toLowerCase() || '';
      if (text.includes(value.toLowerCase())) {
        item.click();
        return true;
      }
    }

    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
    return true;
  }

  private static async fillRadioButton(el: HTMLElement, value: string): Promise<boolean> {
    const parentContainer = el.closest('[role="radiogroup"], fieldset, div') || document.body;
    const radios = parentContainer.querySelectorAll<HTMLInputElement>('input[type="radio"]');

    for (const radio of Array.from(radios)) {
      const label = radio.closest('label')?.textContent || radio.value || '';
      if (
        label.toLowerCase().includes(value.toLowerCase()) ||
        (value.toLowerCase() === 'yes' && label.toLowerCase().includes('yes')) ||
        (value.toLowerCase() === 'no' && label.toLowerCase().includes('no'))
      ) {
        radio.click();
        radio.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
    }
    return false;
  }

  private static async fillCheckbox(el: HTMLInputElement, value: string): Promise<boolean> {
    const shouldCheck = ['true', 'yes', 'agree', 'checked', '1'].includes(value.toLowerCase());
    if (el.checked !== shouldCheck) {
      el.click();
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return true;
  }

  private static async fillFileInput(el: HTMLElement): Promise<boolean> {
    try {
      const resumeFile = await ExtensionStorage.getResumeFile();
      const resumeData = await ExtensionStorage.getResume();

      let file: File | null = null;

      if (resumeFile && resumeFile.base64) {
        const base64Data = resumeFile.base64.includes(',') ? resumeFile.base64.split(',')[1] : resumeFile.base64;
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: resumeFile.type || 'application/pdf' });
        file = new File([blob], resumeFile.name || 'Resume.pdf', { type: resumeFile.type || 'application/pdf' });
      } else if (resumeData) {
        const candidateText = `
Name: ${resumeData.firstName} ${resumeData.lastName}
Email: ${resumeData.email}
Phone: ${resumeData.phone}
Location: ${resumeData.city || ''}, ${resumeData.state || ''}, ${resumeData.country || ''}

SUMMARY:
${resumeData.summary || ''}

SKILLS:
${resumeData.skills?.join(', ') || ''}

EXPERIENCE:
${resumeData.experience?.map((e) => `${e.title} at ${e.company} (${e.startDate} - ${e.endDate})\n${e.description || ''}`).join('\n\n') || ''}

EDUCATION:
${resumeData.education?.map((ed) => `${ed.degree} - ${ed.institution} (${ed.startDate} - ${ed.endDate})`).join('\n') || ''}
        `.trim();

        const blob = new Blob([candidateText], { type: 'text/plain' });
        file = new File([blob], `${resumeData.firstName || 'Candidate'}_Resume.txt`, { type: 'text/plain' });
      }

      if (!file) {
        console.warn('[Workday AI Filler] No resume data or file found to attach');
        return false;
      }

      const fileInput = el.tagName.toLowerCase() === 'input'
        ? (el as HTMLInputElement)
        : el.querySelector<HTMLInputElement>('input[type="file"]') || document.querySelector<HTMLInputElement>('input[type="file"]');

      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);

      if (fileInput) {
        fileInput.files = dataTransfer.files;
        fileInput.dispatchEvent(new Event('input', { bubbles: true }));
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
        fileInput.dispatchEvent(new Event('blur', { bubbles: true }));
      }

      const dropzoneContainer = el.closest('[data-automation-id*="drop-zone"], [data-automation-id*="file-upload"], div') || el;
      try {
        const dropEvent = new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer });
        dropzoneContainer.dispatchEvent(dropEvent);
      } catch (e) {
        // Ignore synthetic drag event fallback errors if unsupported
      }

      console.log(`[Workday AI Filler] Successfully attached resume file "${file.name}" to Workday dropzone!`);
      return true;
    } catch (err) {
      console.error('[Workday AI Filler] File upload attachment error:', err);
      return false;
    }
  }

  private static normalizeDateString(value: string, targetType: string, fieldLabel: string = ''): string {
    if (!value) return '';
    const clean = value.trim();
    const labelLower = fieldLabel.toLowerCase();

    const months: Record<string, { num: string; name: string }> = {
      jan: { num: '01', name: 'January' }, january: { num: '01', name: 'January' },
      feb: { num: '02', name: 'February' }, february: { num: '02', name: 'February' },
      mar: { num: '03', name: 'March' }, march: { num: '03', name: 'March' },
      apr: { num: '04', name: 'April' }, april: { num: '04', name: 'April' },
      may: { num: '05', name: 'May' },
      jun: { num: '06', name: 'June' }, june: { num: '06', name: 'June' },
      jul: { num: '07', name: 'July' }, july: { num: '07', name: 'July' },
      aug: { num: '08', name: 'August' }, august: { num: '08', name: 'August' },
      sep: { num: '09', name: 'September' }, september: { num: '09', name: 'September' },
      oct: { num: '10', name: 'October' }, october: { num: '10', name: 'October' },
      nov: { num: '11', name: 'November' }, november: { num: '11', name: 'November' },
      dec: { num: '12', name: 'December' }, december: { num: '12', name: 'December' },
    };

    // Match "may/2025", "May 2025", "july 2026", "July 2026", "05/2025", "2025-05"
    const match = clean.match(/^([a-zA-Z]{3,9}|\d{1,2})[\/\s\.-](\d{4})$/);
    if (match) {
      const mKey = match[1].toLowerCase();
      const yearStr = match[2];
      const monthObj = months[mKey];
      const monthNum = monthObj ? monthObj.num : mKey.padStart(2, '0');

      if (labelLower.includes('month') || labelLower.includes('mm')) {
        return monthNum;
      }
      if (labelLower.includes('year') || labelLower.includes('yyyy')) {
        return yearStr;
      }
      if (targetType === 'date') {
        return `${monthNum}/01/${yearStr}`;
      }
      return `${monthNum}/${yearStr}`;
    }

    const singleM = months[clean.toLowerCase()];
    if (singleM) {
      if (labelLower.includes('month') || labelLower.includes('mm')) {
        return singleM.num;
      }
      return singleM.name;
    }

    return value;
  }
}
