export type WorkdayStep =
  | 'LOGIN'
  | 'START_APPLICATION'
  | 'MY_INFORMATION'
  | 'MY_EXPERIENCE'
  | 'APPLICATION_QUESTIONS'
  | 'VOLUNTARY_DISCLOSURES'
  | 'REVIEW'
  | 'SUBMIT'
  | 'UNKNOWN';

export type FieldInputType =
  | 'text'
  | 'textarea'
  | 'select'
  | 'search-select'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'file'
  | 'unknown';

export interface ExtractedField {
  id: string;
  label: string;
  placeholder?: string;
  ariaLabel?: string;
  type: FieldInputType;
  required: boolean;
  options?: string[];
  elementSelector: string;
  currentValue?: string;
  sectionContext?: string;
  dataAutomationId?: string;
}

export interface FieldMappingResult {
  fieldId: string;
  label: string;
  suggestedValue: string;
  confidence: number;
  mappingLayer: 'dictionary' | 'similarity' | 'ai';
  matchedKey?: string;
  reason?: string;
}

export interface FillReport {
  timestamp: string;
  step: WorkdayStep;
  fieldsFound: number;
  fieldsFilled: number;
  mappings: FieldMappingResult[];
  errors: string[];
}
