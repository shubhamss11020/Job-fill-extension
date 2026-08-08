export interface WorkExperience {
  company: string;
  title: string;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
  location?: string;
  description?: string;
  summary?: string;
}

export interface Education {
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  startDate?: string;
  endDate?: string;
  gpa?: string;
}

export interface Certification {
  name: string;
  issuer?: string;
  date?: string;
}

export interface Links {
  linkedin?: string;
  github?: string;
  portfolio?: string;
  twitter?: string;
  other?: string[];
}

export interface ResumeData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  addressLine1?: string;
  skills: string[];
  experience: WorkExperience[];
  education: Education[];
  certifications?: Certification[];
  links: Links;
  summary?: string;
  workAuthorization?: string;
  requiresSponsorship?: string;
  gender?: string;
  raceEthnicity?: string;
  veteranStatus?: string;
  disabilityStatus?: string;
  customAnswers?: Record<string, string>;
}

export interface ResumePersona {
  id: string;
  name: string;
  targetRole: string;
  isDefault: boolean;
  resume: ResumeData;
}

export interface UserPreferences {
  noticePeriod?: string;
  expectedSalary?: string;
  relocation?: string;
  preferredLocation?: string;
  country?: string;
  workAuthorization?: string;
  requiresSponsorship?: string;
  howDidYouHear?: string;
}

export interface ApplicationLog {
  id: string;
  company: string;
  role: string;
  date: string;
  url: string;
  status: 'Applied' | 'Draft';
  matchScore?: number;
}
