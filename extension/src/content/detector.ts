import { WorkdayStep } from '../types/field';

export class WorkdayDetector {
  static detectStep(): WorkdayStep {
    const textContent = document.body ? document.body.innerText.toLowerCase() : '';
    const heading = document.querySelector('h1, h2, h3, [data-automation-id="pageHeader"]');
    const headingText = heading ? heading.textContent?.toLowerCase() || '' : '';

    if (
      headingText.includes('autofill with resume') ||
      textContent.includes('autofill with resume') ||
      textContent.includes('make completing your job application easier') ||
      textContent.includes('upload either doc, docx')
    ) {
      return 'START_APPLICATION';
    }

    if (
      headingText.includes('my information') ||
      textContent.includes('contact information') ||
      textContent.includes('name and address') ||
      document.querySelector('input[data-automation-id*="legalName"]') !== null
    ) {
      return 'MY_INFORMATION';
    }

    if (
      headingText.includes('my experience') ||
      textContent.includes('work experience') ||
      textContent.includes('job history') ||
      textContent.includes('resume/cv')
    ) {
      return 'MY_EXPERIENCE';
    }

    if (
      headingText.includes('application questions') ||
      headingText.includes('questions') ||
      (textContent.includes('voluntary disclosures') === false && textContent.includes('questionnaire'))
    ) {
      return 'APPLICATION_QUESTIONS';
    }

    if (
      headingText.includes('voluntary disclosures') ||
      headingText.includes('self-identify') ||
      textContent.includes('equal employment opportunity') ||
      textContent.includes('veteran status')
    ) {
      return 'VOLUNTARY_DISCLOSURES';
    }

    if (
      headingText.includes('review') ||
      textContent.includes('please review your application') ||
      document.querySelector('[data-automation-id="bottom-navigation-next-button"]')?.textContent?.toLowerCase().includes('submit')
    ) {
      return 'REVIEW';
    }

    if (
      textContent.includes('sign in') ||
      textContent.includes('create account') ||
      document.querySelector('input[type="password"]')
    ) {
      return 'LOGIN';
    }

    return 'MY_INFORMATION';
  }
}
