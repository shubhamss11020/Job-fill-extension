import { ResumeData, ResumePersona, UserPreferences, ApplicationLog } from '../types/resume';

const RESUME_KEY = 'workday_autofill_resume';
const RESUME_FILE_KEY = 'workday_autofill_resume_file';
const SETTINGS_KEY = 'workday_autofill_settings';
const PREFERENCES_KEY = 'workday_user_preferences';
const PERSONAS_KEY = 'workday_resume_personas';
const TRACKER_KEY = 'workday_application_tracker';

export interface StoredResumeFile {
  name: string;
  type: string;
  base64: string;
}

export interface AppSettings {
  geminiApiKey?: string;
  backendUrl?: string;
  autoNavigateNext?: boolean;
  enableAiFallback?: boolean;
}

export const defaultSettings: AppSettings = {
  backendUrl: 'http://localhost:3001',
  autoNavigateNext: false,
  enableAiFallback: true,
};

export const defaultPreferences: UserPreferences = {
  country: 'India',
  noticePeriod: 'Immediate / 2 Weeks',
  expectedSalary: 'Market Competitive',
  relocation: 'Yes',
  preferredLocation: 'Hybrid / Remote',
  workAuthorization: 'Authorized to work in India (Yes)',
  requiresSponsorship: 'No',
  howDidYouHear: 'Career Site / Campus',
};

export const ExtensionStorage = {
  async getResume(): Promise<ResumeData | null> {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.get([RESUME_KEY], (result) => {
          resolve((result[RESUME_KEY] as ResumeData) || null);
        });
      });
    } else {
      const raw = localStorage.getItem(RESUME_KEY);
      return raw ? JSON.parse(raw) : null;
    }
  },

  async saveResume(resume: ResumeData): Promise<void> {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.set({ [RESUME_KEY]: resume }, () => {
          resolve();
        });
      });
    } else {
      localStorage.setItem(RESUME_KEY, JSON.stringify(resume));
    }
  },

  async getResumeFile(): Promise<StoredResumeFile | null> {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.get([RESUME_FILE_KEY], (result) => {
          resolve((result[RESUME_FILE_KEY] as StoredResumeFile) || null);
        });
      });
    } else {
      const raw = localStorage.getItem(RESUME_FILE_KEY);
      return raw ? JSON.parse(raw) : null;
    }
  },

  async saveResumeFile(file: StoredResumeFile): Promise<void> {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.set({ [RESUME_FILE_KEY]: file }, () => {
          resolve();
        });
      });
    } else {
      localStorage.setItem(RESUME_FILE_KEY, JSON.stringify(file));
    }
  },

  async getPreferences(): Promise<UserPreferences> {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.get([PREFERENCES_KEY], (result) => {
          resolve({ ...defaultPreferences, ...(result[PREFERENCES_KEY] || {}) });
        });
      });
    } else {
      const raw = localStorage.getItem(PREFERENCES_KEY);
      return raw ? { ...defaultPreferences, ...JSON.parse(raw) } : defaultPreferences;
    }
  },

  async savePreferences(prefs: Partial<UserPreferences>): Promise<void> {
    const current = await this.getPreferences();
    const updated = { ...current, ...prefs };
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.set({ [PREFERENCES_KEY]: updated }, () => {
          resolve();
        });
      });
    } else {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify(updated));
    }
  },

  async getPersonas(): Promise<ResumePersona[]> {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.get([PERSONAS_KEY], (result) => {
          resolve((result[PERSONAS_KEY] as ResumePersona[]) || []);
        });
      });
    } else {
      const raw = localStorage.getItem(PERSONAS_KEY);
      return raw ? JSON.parse(raw) : [];
    }
  },

  async savePersonas(personas: ResumePersona[]): Promise<void> {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.set({ [PERSONAS_KEY]: personas }, () => {
          resolve();
        });
      });
    } else {
      localStorage.setItem(PERSONAS_KEY, JSON.stringify(personas));
    }
  },

  async getApplications(): Promise<ApplicationLog[]> {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.get([TRACKER_KEY], (result) => {
          resolve((result[TRACKER_KEY] as ApplicationLog[]) || []);
        });
      });
    } else {
      const raw = localStorage.getItem(TRACKER_KEY);
      return raw ? JSON.parse(raw) : [];
    }
  },

  async logApplication(app: Omit<ApplicationLog, 'id'>): Promise<void> {
    const current = await this.getApplications();
    const newLog: ApplicationLog = {
      ...app,
      id: `app_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    const updated = [newLog, ...current];
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.set({ [TRACKER_KEY]: updated }, () => {
          resolve();
        });
      });
    } else {
      localStorage.setItem(TRACKER_KEY, JSON.stringify(updated));
    }
  },

  async getSettings(): Promise<AppSettings> {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.get([SETTINGS_KEY], (result) => {
          resolve({ ...defaultSettings, ...(result[SETTINGS_KEY] || {}) });
        });
      });
    } else {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings;
    }
  },

  async saveSettings(settings: Partial<AppSettings>): Promise<void> {
    const current = await this.getSettings();
    const updated = { ...current, ...settings };
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.set({ [SETTINGS_KEY]: updated }, () => {
          resolve();
        });
      });
    } else {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
    }
  },
};
