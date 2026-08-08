import { ExtractedField, FieldInputType } from '../types/field';

export class WorkdayExtractor {
  static extractFields(): ExtractedField[] {
    const fields: ExtractedField[] = [];
    let fieldCounter = 0;

    const inputElements = document.querySelectorAll<HTMLElement>(
      'input, textarea, select, [role="combobox"], [data-automation-id*="searchWidget"], [data-automation-id*="multiselectInput"]'
    );

    inputElements.forEach((el) => {
      const typeAttr = el.getAttribute('type');
      if (
        (typeAttr === 'hidden' && !el.getAttribute('data-automation-id')?.includes('file')) ||
        typeAttr === 'submit' ||
        typeAttr === 'button'
      ) {
        return;
      }

      let label = this.getLabelForElement(el);
      if (typeAttr === 'file' || el.getAttribute('data-automation-id')?.includes('file')) {
        label = label || 'Resume File Upload';
      }

      if (!label && !el.getAttribute('aria-label') && !el.getAttribute('placeholder')) {
        return;
      }

      const inputType = this.determineInputType(el, typeAttr);
      const isRequired = this.checkIsRequired(el, label);
      const options = this.extractOptionsForElement(el, inputType);
      const context = this.findSectionContext(el);

      const selector = this.generateUniqueSelector(el, fieldCounter++);
      const automationId = el.getAttribute('data-automation-id') || undefined;

      fields.push({
        id: `field_${fieldCounter}_${Date.now()}`,
        label: label || el.getAttribute('aria-label') || el.getAttribute('placeholder') || 'Form Field',
        placeholder: el.getAttribute('placeholder') || undefined,
        ariaLabel: el.getAttribute('aria-label') || undefined,
        type: inputType,
        required: isRequired,
        options: options.length > 0 ? options : undefined,
        elementSelector: selector,
        currentValue: (el as HTMLInputElement).value || el.textContent || '',
        sectionContext: context,
        dataAutomationId: automationId,
      });
    });

    const radioGroups = document.querySelectorAll<HTMLElement>('[role="radiogroup"], fieldset');
    radioGroups.forEach((group) => {
      const groupLabel = group.querySelector('legend, [id*="label"]')?.textContent?.trim() ||
        group.getAttribute('aria-label') || '';

      if (!groupLabel) return;

      const radioInputs = group.querySelectorAll<HTMLInputElement>('input[type="radio"]');
      const radioOptions: string[] = [];
      radioInputs.forEach((r) => {
        const rLabel = this.getLabelForElement(r) || r.value;
        if (rLabel) radioOptions.push(rLabel);
      });

      if (radioInputs.length > 0) {
        const selector = this.generateUniqueSelector(radioInputs[0], fieldCounter++);
        fields.push({
          id: `radio_group_${fieldCounter}`,
          label: groupLabel,
          type: 'radio',
          required: group.querySelector('*[required], [aria-required="true"]') !== null,
          options: radioOptions,
          elementSelector: selector,
          sectionContext: this.findSectionContext(group),
        });
      }
    });

    return this.deduplicateFields(fields);
  }

  private static getLabelForElement(el: HTMLElement): string {
    const id = el.getAttribute('id');
    if (id) {
      const labelEl = document.querySelector(`label[for="${CSS.escape(id)}"]`);
      if (labelEl && labelEl.textContent) {
        return labelEl.textContent.replace(/\*/g, '').trim();
      }
    }

    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy) {
      const labelEl = document.getElementById(labelledBy);
      if (labelEl && labelEl.textContent) {
        return labelEl.textContent.replace(/\*/g, '').trim();
      }
    }

    const parentContainer = el.closest('[data-automation-id="formField"], .wpt-form-field, div');
    if (parentContainer) {
      const labelEl = parentContainer.querySelector('label, [data-automation-id="formLabel"]');
      if (labelEl && labelEl.textContent) {
        return labelEl.textContent.replace(/\*/g, '').trim();
      }
    }

    return el.getAttribute('aria-label') || el.getAttribute('placeholder') || '';
  }

  private static determineInputType(el: HTMLElement, typeAttr: string | null): FieldInputType {
    const tagName = el.tagName.toLowerCase();
    if (typeAttr === 'file') return 'file';
    if (typeAttr === 'radio') return 'radio';
    if (typeAttr === 'checkbox') return 'checkbox';
    if (typeAttr === 'date' || el.getAttribute('data-automation-id')?.includes('date')) return 'date';
    if (tagName === 'textarea') return 'textarea';
    if (tagName === 'select') return 'select';

    if (
      el.getAttribute('role') === 'combobox' ||
      el.getAttribute('aria-haspopup') === 'listbox' ||
      el.getAttribute('data-automation-id')?.includes('search') ||
      el.getAttribute('data-automation-id')?.includes('select')
    ) {
      return 'search-select';
    }

    return 'text';
  }

  private static checkIsRequired(el: HTMLElement, labelText: string): boolean {
    if (el.hasAttribute('required') || el.getAttribute('aria-required') === 'true') {
      return true;
    }
    if (labelText.includes('*')) {
      return true;
    }
    const parent = el.closest('[data-automation-id="formField"]');
    return parent?.querySelector('.required, [aria-label*="required"]') !== null;
  }

  private static extractOptionsForElement(el: HTMLElement, type: FieldInputType): string[] {
    const options: string[] = [];
    if (type === 'select') {
      const optionElements = el.querySelectorAll<HTMLOptionElement>('option');
      optionElements.forEach((opt) => {
        if (opt.value && opt.text) {
          options.push(opt.text.trim());
        }
      });
    }
    return options;
  }

  private static findSectionContext(el: HTMLElement): string {
    const section = el.closest('fieldset, section, [data-automation-id*="section"], [role="group"]');
    const header = section?.querySelector('h1, h2, h3, h4, legend, [data-automation-id="sectionHeader"]');
    return header?.textContent?.trim() || '';
  }

  private static generateUniqueSelector(el: HTMLElement, index: number): string {
    if (el.id) {
      return `#${CSS.escape(el.id)}`;
    }
    const automationId = el.getAttribute('data-automation-id');
    if (automationId) {
      return `[data-automation-id="${automationId}"]`;
    }
    const name = el.getAttribute('name');
    if (name) {
      return `[name="${name}"]`;
    }
    const customAttr = `data-autofill-id-${index}`;
    el.setAttribute('data-autofill-id', customAttr);
    return `[data-autofill-id="${customAttr}"]`;
  }

  private static deduplicateFields(fields: ExtractedField[]): ExtractedField[] {
    const seen = new Set<string>();
    return fields.filter((f) => {
      const key = `${f.label}_${f.type}_${f.sectionContext}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  static extractJobInfo(): { role: string; company: string; description: string } {
    const roleEl = document.querySelector('h1, [data-automation-id="jobPostingHeader"]');
    const role = roleEl?.textContent?.trim() || document.title.split('-')[0]?.trim() || 'Software Engineer';

    const host = window.location.hostname;
    const companyMatch = host.match(/([a-zA-Z0-9]+)\.wd\d*\.myworkdayjobs/);
    const company = companyMatch ? companyMatch[1].toUpperCase() : 'Workday Employer';

    const descEl = document.querySelector('[data-automation-id="jobPostingDescription"], section[role="main"], main');
    const description = descEl?.textContent?.slice(0, 1500)?.trim() || `${role} at ${company}`;

    return { role, company, description };
  }
}
