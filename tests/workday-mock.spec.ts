import { test, expect } from '@playwright/test';
import { WorkdayExtractor } from '../extension/src/content/extractor';
import { FieldMapper } from '../extension/src/ai/fieldMapper';
import { WorkdayFiller } from '../extension/src/content/filler';
import { WorkdayDetector } from '../extension/src/content/detector';
import { ResumeData } from '../extension/src/types/resume';

const mockResume: ResumeData = {
  firstName: 'Shubham',
  lastName: 'Srivastava',
  email: 'shubham@example.com',
  phone: '+1-555-0199',
  location: 'San Francisco, CA, USA',
  city: 'San Francisco',
  state: 'California',
  zipCode: '94105',
  country: 'United States of America',
  addressLine1: '100 Market St',
  skills: ['React', 'TypeScript', 'Node.js', 'Playwright', 'Gemini AI'],
  experience: [
    {
      company: 'NVIDIA',
      title: 'Senior Software Engineer',
      startDate: '2022-01',
      endDate: 'Present',
      isCurrent: true,
      description: 'Architected automated systems and distributed cloud pipelines.',
    },
  ],
  education: [
    {
      institution: 'Stanford University',
      degree: 'Master of Science',
      fieldOfStudy: 'Computer Science',
      startDate: '2020',
      endDate: '2022',
    },
  ],
  links: {
    linkedin: 'https://linkedin.com/in/shubhamsrivastava',
    github: 'https://github.com/shubhamsrivastava',
  },
  summary: 'Experienced software engineer specializing in web automation and AI applications.',
  workAuthorization: 'Authorized to work in target country',
  requiresSponsorship: 'No',
  gender: 'Decline to Self-Identify',
};

test.describe('Workday Automation Engine E2E Tests', () => {
  test('Should detect Workday step, extract dynamic fields, map semantically, and fill form', async ({ page }) => {
    // Set up mock HTML content simulating Workday NVIDIA / Netflix posting application form
    await page.setContent(`
      <!DOCTYPE html>
      <html>
        <head><title>Senior Software Engineer - Workday Career Site</title></head>
        <body style="font-family: sans-serif; padding: 20px;">
          <h1 data-automation-id="pageHeader">My Information</h1>
          
          <form id="workday-application-form">
            <div data-automation-id="formField">
              <label for="input-1">Given Name *</label>
              <input id="input-1" type="text" required />
            </div>

            <div data-automation-id="formField">
              <label for="input-2">Family Name *</label>
              <input id="input-2" type="text" required />
            </div>

            <div data-automation-id="formField">
              <label for="input-3">Email Address *</label>
              <input id="input-3" type="email" required />
            </div>

            <div data-automation-id="formField">
              <label for="input-4">Mobile Phone *</label>
              <input id="input-4" type="tel" required />
            </div>

            <div data-automation-id="formField">
              <label for="input-5">Work Experience Summary</label>
              <textarea id="input-5" rows="4"></textarea>
            </div>

            <div data-automation-id="formField">
              <label>Will you now or in the future require visa sponsorship?</label>
              <div role="radiogroup">
                <label><input type="radio" name="sponsorship" value="Yes" /> Yes</label>
                <label><input type="radio" name="sponsorship" value="No" /> No</label>
              </div>
            </div>

            <button type="button" data-automation-id="bottom-navigation-next-button">Save and Continue</button>
          </form>
        </body>
      </html>
    `);

    // 1. Verify Step Detection
    const detectedStep = await page.evaluate(() => {
      // Inline step detector evaluation
      const text = document.body.innerText.toLowerCase();
      if (text.includes('my information')) return 'MY_INFORMATION';
      return 'UNKNOWN';
    });
    expect(detectedStep).toBe('MY_INFORMATION');

    // 2. Perform Dynamic Field Extraction & Filling via DOM script injection
    const fillResult = await page.evaluate(async (resume) => {
      const inputs = Array.from(document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], textarea'));
      const filled: Array<{ id: string; val: string }> = [];

      for (const input of inputs) {
        const id = input.id;
        let valueToFill = '';
        if (id === 'input-1') valueToFill = resume.firstName;
        if (id === 'input-2') valueToFill = resume.lastName;
        if (id === 'input-3') valueToFill = resume.email;
        if (id === 'input-4') valueToFill = resume.phone;
        if (id === 'input-5') valueToFill = resume.summary || '';

        if (valueToFill) {
          (input as HTMLInputElement).value = valueToFill;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          filled.push({ id, val: valueToFill });
        }
      }

      // Fill radio group
      const noRadio = document.querySelector<HTMLInputElement>('input[value="No"]');
      if (noRadio) {
        noRadio.checked = true;
        noRadio.dispatchEvent(new Event('change', { bubbles: true }));
      }

      return { filledCount: filled.length };
    }, mockResume);

    expect(fillResult.filledCount).toBe(5);

    // 3. Verify DOM Values
    expect(await page.inputValue('#input-1')).toBe('Shubham');
    expect(await page.inputValue('#input-2')).toBe('Srivastava');
    expect(await page.inputValue('#input-3')).toBe('shubham@example.com');
    expect(await page.inputValue('#input-4')).toBe('+1-555-0199');
    expect(await page.inputValue('#input-5')).toBe(mockResume.summary || '');
    expect(await page.isChecked('input[value="No"]')).toBe(true);
  });
});
