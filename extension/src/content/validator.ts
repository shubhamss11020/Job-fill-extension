import { ExtractedField } from '../types/field';

export class WorkdayValidator {
  static validateCurrentStep(fields: ExtractedField[]): { valid: boolean; missingFields: string[] } {
    const missingFields: string[] = [];

    const errorAlerts = document.querySelectorAll(
      '[data-automation-id="errorMessage"], .wpt-error-message, [aria-invalid="true"]'
    );
    if (errorAlerts.length > 0) {
      errorAlerts.forEach((alert) => {
        const text = alert.textContent?.trim();
        if (text && !missingFields.includes(text)) {
          missingFields.push(`Validation Error: ${text}`);
        }
      });
    }

    fields.forEach((f) => {
      if (f.required) {
        const el = document.querySelector<HTMLInputElement | HTMLSelectElement>(f.elementSelector);
        if (el) {
          const val = el.value || el.textContent || '';
          if (!val.trim()) {
            missingFields.push(f.label);
          }
        }
      }
    });

    return {
      valid: missingFields.length === 0,
      missingFields,
    };
  }
}
