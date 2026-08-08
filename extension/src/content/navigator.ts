import { WorkdayStep } from '../types/field';
import { WorkdayDetector } from './detector';
import { retry } from '../utils/retry';

export class WorkdayNavigator {
  static getNextButton(): HTMLElement | null {
    const automationButton = document.querySelector<HTMLElement>(
      '[data-automation-id="bottom-navigation-next-button"], [data-automation-id="pageFooterNextButton"], [data-automation-id="click_next"]'
    );
    if (automationButton) return automationButton;

    const buttons = document.querySelectorAll<HTMLElement>('button, a[role="button"], input[type="submit"]');
    for (const btn of Array.from(buttons)) {
      const text = btn.textContent?.toLowerCase().trim() || '';
      if (
        (text.includes('next') || text.includes('save and continue') || text.includes('continue')) &&
        !text.includes('back')
      ) {
        return btn;
      }
    }
    return null;
  }

  static getSubmitButton(): HTMLElement | null {
    const automationSubmit = document.querySelector<HTMLElement>(
      '[data-automation-id="bottom-navigation-submit-button"], [data-automation-id="submit-button"]'
    );
    if (automationSubmit) return automationSubmit;

    const buttons = document.querySelectorAll<HTMLElement>('button, a[role="button"], input[type="submit"]');
    for (const btn of Array.from(buttons)) {
      const text = btn.textContent?.toLowerCase().trim() || '';
      if (text === 'submit' || text === 'submit application') {
        return btn;
      }
    }
    return null;
  }

  static async advanceStep(): Promise<{ success: boolean; newStep: WorkdayStep; isReview: boolean }> {
    const currentStep = WorkdayDetector.detectStep();

    if (currentStep === 'REVIEW') {
      return { success: true, newStep: 'REVIEW', isReview: true };
    }

    const nextBtn = await retry(() => this.getNextButton(), 4, 400);
    if (nextBtn) {
      nextBtn.click();
      await new Promise((r) => setTimeout(r, 1500));
      const newStep = WorkdayDetector.detectStep();
      return { success: true, newStep, isReview: newStep === 'REVIEW' };
    }

    return { success: false, newStep: currentStep, isReview: false };
  }

  static async triggerFinalSubmit(): Promise<boolean> {
    const submitBtn = await retry(() => this.getSubmitButton(), 4, 400);
    if (submitBtn) {
      submitBtn.click();
      return true;
    }
    return false;
  }
}
