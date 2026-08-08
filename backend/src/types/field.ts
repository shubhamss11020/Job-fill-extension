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
