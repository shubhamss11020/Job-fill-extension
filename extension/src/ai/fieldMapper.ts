import { ExtractedField, FieldMappingResult } from '../types/field';
import { ResumeData, UserPreferences } from '../types/resume';
import { ExtensionStorage } from '../storage/storage';

const DICTIONARY_MAP: Record<string, string> = {
  'given name': 'firstName',
  'first name': 'firstName',
  'fname': 'firstName',
  'family name': 'lastName',
  'last name': 'lastName',
  'surname': 'lastName',
  'lname': 'lastName',
  'email': 'email',
  'email address': 'email',
  'phone': 'phone',
  'phone number': 'phone',
  'mobile': 'phone',
  'mobile phone': 'phone',
  'cell phone': 'phone',
  'address': 'addressLine1',
  'address line 1': 'addressLine1',
  'street address': 'addressLine1',
  'city': 'city',
  'town': 'city',
  'state': 'state',
  'province': 'state',
  'region': 'state',
  'postal code': 'zipCode',
  'zip code': 'zipCode',
  'zip': 'zipCode',
  'country': 'country',
  'location': 'location',
  'linkedin': 'links.linkedin',
  'linkedin profile': 'links.linkedin',
  'linkedin url': 'links.linkedin',
  'linkedin profile url': 'links.linkedin',
  'social network': 'links.linkedin',
  'github': 'links.github',
  'github profile': 'links.github',
  'github url': 'links.github',
  'website': 'links.portfolio',
  'portfolio': 'links.portfolio',
  'portfolio url': 'links.portfolio',
  'personal website': 'links.portfolio',
  'resume': 'resumeFile',
  'cv': 'resumeFile',
  'upload resume': 'resumeFile',
  'upload cv': 'resumeFile',
  'attach resume': 'resumeFile',
  'summary': 'summary',
  'work experience summary': 'summary',
  'cover letter': 'summary',
  'work authorization': 'workAuthorization',
  'sponsorship': 'requiresSponsorship',
  'require visa sponsorship': 'requiresSponsorship',
  'will you now or in the future require sponsorship': 'requiresSponsorship',
  'gender': 'gender',
  'race': 'raceEthnicity',
  'ethnicity': 'raceEthnicity',
  'veteran': 'veteranStatus',
  'disability': 'disabilityStatus',
};

export class FieldMapper {
  static mapField(field: ExtractedField, resume: ResumeData, preferences?: UserPreferences): FieldMappingResult {
    const normalizedLabel = field.label.toLowerCase().replace(/[*:]/g, '').trim();

    if (preferences) {
      if (normalizedLabel.includes('country')) {
        const val = preferences.country || resume.country || 'India';
        const match = field.options ? field.options.find(o => o.toLowerCase().includes(val.toLowerCase())) : val;
        return {
          fieldId: field.id,
          label: field.label,
          suggestedValue: match || val,
          confidence: 0.99,
          mappingLayer: 'dictionary',
          reason: 'User Preference Memory (Country)',
        };
      }
      if (normalizedLabel.includes('authorized to work') || normalizedLabel.includes('work authorization') || normalizedLabel.includes('legally authorized')) {
        const val = preferences.workAuthorization || 'Yes';
        const match = field.options ? field.options.find(o => o.toLowerCase().includes('yes') || o.toLowerCase().includes('authorized')) : val;
        return {
          fieldId: field.id,
          label: field.label,
          suggestedValue: match || val,
          confidence: 0.99,
          mappingLayer: 'dictionary',
          reason: 'User Preference Memory (Work Authorization)',
        };
      }
      if (normalizedLabel.includes('how did you hear') || normalizedLabel.includes('source') || normalizedLabel.includes('where did you hear')) {
        const val = preferences.howDidYouHear || 'Career Site / Campus';
        const match = field.options ? field.options.find(o => o.toLowerCase().includes('career') || o.toLowerCase().includes('campus') || o.toLowerCase().includes('website')) : val;
        return {
          fieldId: field.id,
          label: field.label,
          suggestedValue: match || val,
          confidence: 0.99,
          mappingLayer: 'dictionary',
          reason: 'User Preference Memory (Source)',
        };
      }
      if (normalizedLabel.includes('notice period')) {
        return {
          fieldId: field.id,
          label: field.label,
          suggestedValue: preferences.noticePeriod || 'Immediate / 2 Weeks',
          confidence: 0.99,
          mappingLayer: 'dictionary',
          reason: 'User Preference Memory (Notice Period)',
        };
      }
      if (normalizedLabel.includes('salary') || normalizedLabel.includes('compensation')) {
        return {
          fieldId: field.id,
          label: field.label,
          suggestedValue: preferences.expectedSalary || 'Market Competitive',
          confidence: 0.99,
          mappingLayer: 'dictionary',
          reason: 'User Preference Memory (Expected Salary)',
        };
      }
    }

    for (const [key, path] of Object.entries(DICTIONARY_MAP)) {
      if (normalizedLabel === key || normalizedLabel.includes(key)) {
        const val = this.getValueByPath(resume, path);
        if (val) {
          return {
            fieldId: field.id,
            label: field.label,
            suggestedValue: val,
            confidence: 0.99,
            mappingLayer: 'dictionary',
            matchedKey: path,
            reason: `Direct dictionary match for "${key}"`,
          };
        }
      }
    }

    const layer2Result = this.applyLayer2Matching(field, normalizedLabel, resume);
    if (layer2Result && layer2Result.confidence >= 0.75) {
      return layer2Result;
    }

    if (layer2Result) {
      return layer2Result;
    }

    return {
      fieldId: field.id,
      label: field.label,
      suggestedValue: '',
      confidence: 0.0,
      mappingLayer: 'ai',
      reason: 'Requires Gemini AI fallback mapping',
    };
  }

  private static applyLayer2Matching(
    field: ExtractedField,
    normalizedLabel: string,
    resume: ResumeData
  ): FieldMappingResult | null {
    if (field.sectionContext?.toLowerCase().includes('experience') || normalizedLabel.includes('job title') || normalizedLabel.includes('company') || normalizedLabel.includes('start date') || normalizedLabel.includes('end date')) {
      const exp = resume.experience?.[0];
      if (exp) {
        if (normalizedLabel.includes('start date') || normalizedLabel.includes('from date') || normalizedLabel.includes('from') || (field.type === 'date' && normalizedLabel.includes('start'))) {
          return {
            fieldId: field.id,
            label: field.label,
            suggestedValue: exp.startDate || 'May 2025',
            confidence: 0.85,
            mappingLayer: 'similarity',
            matchedKey: 'experience[0].startDate',
          };
        }
        if (normalizedLabel.includes('end date') || normalizedLabel.includes('to date') || normalizedLabel.includes('to') || (field.type === 'date' && normalizedLabel.includes('end'))) {
          return {
            fieldId: field.id,
            label: field.label,
            suggestedValue: exp.endDate || 'July 2026',
            confidence: 0.85,
            mappingLayer: 'similarity',
            matchedKey: 'experience[0].endDate',
          };
        }
        if (normalizedLabel.includes('title') || normalizedLabel.includes('role') || normalizedLabel.includes('position')) {
          return {
            fieldId: field.id,
            label: field.label,
            suggestedValue: exp.title,
            confidence: 0.85,
            mappingLayer: 'similarity',
            matchedKey: 'experience[0].title',
          };
        }
        if (normalizedLabel.includes('company') || normalizedLabel.includes('employer')) {
          return {
            fieldId: field.id,
            label: field.label,
            suggestedValue: exp.company,
            confidence: 0.85,
            mappingLayer: 'similarity',
            matchedKey: 'experience[0].company',
          };
        }
        if (normalizedLabel.includes('description') || normalizedLabel.includes('duties')) {
          return {
            fieldId: field.id,
            label: field.label,
            suggestedValue: exp.description || exp.summary || '',
            confidence: 0.80,
            mappingLayer: 'similarity',
            matchedKey: 'experience[0].description',
          };
        }
      }
    }

    if (field.sectionContext?.toLowerCase().includes('education') || normalizedLabel.includes('school') || normalizedLabel.includes('university') || normalizedLabel.includes('degree')) {
      const edu = resume.education?.[0];
      if (edu) {
        if (normalizedLabel.includes('school') || normalizedLabel.includes('university') || normalizedLabel.includes('institution')) {
          return {
            fieldId: field.id,
            label: field.label,
            suggestedValue: edu.institution,
            confidence: 0.85,
            mappingLayer: 'similarity',
            matchedKey: 'education[0].institution',
          };
        }
        if (normalizedLabel.includes('degree')) {
          return {
            fieldId: field.id,
            label: field.label,
            suggestedValue: edu.degree,
            confidence: 0.85,
            mappingLayer: 'similarity',
            matchedKey: 'education[0].degree',
          };
        }
      }
    }

    if (field.options && field.options.length > 0) {
      if (normalizedLabel.includes('country')) {
        const match = field.options.find(opt => opt.toLowerCase().includes('united states') || opt.toLowerCase().includes(resume.country?.toLowerCase() || 'usa'));
        if (match) {
          return {
            fieldId: field.id,
            label: field.label,
            suggestedValue: match,
            confidence: 0.90,
            mappingLayer: 'similarity',
            matchedKey: 'country',
          };
        }
      }
      if (normalizedLabel.includes('authorization') || normalizedLabel.includes('authorized')) {
        const match = field.options.find(opt => opt.toLowerCase().includes('yes') || opt.toLowerCase().includes('authorized'));
        if (match) {
          return {
            fieldId: field.id,
            label: field.label,
            suggestedValue: match,
            confidence: 0.90,
            mappingLayer: 'similarity',
            matchedKey: 'workAuthorization',
          };
        }
      }
    }

    return null;
  }

  static async resolveAiMapping(
    field: ExtractedField,
    resume: ResumeData,
    jobDescription?: string,
    preferences?: any
  ): Promise<FieldMappingResult> {
    const settings = await ExtensionStorage.getSettings();

    if (settings.backendUrl) {
      try {
        const isQuestion = field.type === 'textarea' || field.label.length > 25 || field.label.toLowerCase().includes('why') || field.label.toLowerCase().includes('describe');
        const endpoint = isQuestion ? '/api/generate-answer' : '/api/map-field';

        const payload = isQuestion
          ? { questionLabel: field.label, resume, apiKey: settings.geminiApiKey, jobDescription, preferences }
          : { field, resume, apiKey: settings.geminiApiKey, jobDescription, preferences };

        const res = await fetch(`${settings.backendUrl}${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const data = await res.json();
          if (isQuestion && data.success && data.answer) {
            return {
              fieldId: field.id,
              label: field.label,
              suggestedValue: data.answer,
              confidence: 0.88,
              mappingLayer: 'ai',
              reason: 'STAR Behavioral Answer generated by AI',
            };
          }
          if (data.success && data.mapping) {
            return data.mapping;
          }
        }
      } catch (e) {
        console.warn('Backend server mapping failed:', e);
      }
    }

    return {
      fieldId: field.id,
      label: field.label,
      suggestedValue: field.options?.[0] || 'Yes',
      confidence: 0.5,
      mappingLayer: 'ai',
      reason: 'Default heuristic fallback for AI field',
    };
  }

  private static getValueByPath(obj: any, path: string): string | null {
    const parts = path.split('.');
    let current = obj;
    for (const part of parts) {
      if (!current) return null;
      current = current[part];
    }
    if (typeof current === 'string') return current;
    if (typeof current === 'number') return String(current);
    if (Array.isArray(current)) return current.join(', ');
    return null;
  }
}
