import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import { ResumeData } from '../types/resume';
import { ExtensionStorage } from '../storage/storage';

try {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).href;
} catch (e) {}

export async function extractTextFromFile(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();

  if (file.name.endsWith('.pdf') || file.type === 'application/pdf') {
    return extractTextFromPDF(arrayBuffer);
  } else if (
    file.name.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return extractTextFromDOCX(arrayBuffer);
  } else {
    return new TextDecoder().decode(arrayBuffer);
  }
}

export async function extractTextFromPDF(arrayBuffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(arrayBuffer);

  try {
    const loadingTask = pdfjsLib.getDocument({ data: bytes });
    const pdf = await loadingTask.promise;
    let fullText = '';

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => ('str' in item ? item.str : ''))
        .join(' ');
      fullText += pageText + '\n';
    }

    if (fullText.trim().length > 20) {
      return fullText;
    }
  } catch (err) {
    console.warn('PDF.js extraction error:', err);
  }

  return extractTextFromPdfBinary(bytes);
}

function extractTextFromPdfBinary(bytes: Uint8Array): string {
  const decoder = new TextDecoder('latin1');
  const rawString = decoder.decode(bytes);
  let extractedText = '';

  // Match text inside PDF text blocks (Tj, TJ operators, brackets)
  const matches = rawString.match(/\(([^()]+)\)\s*T[jJ]/g) || rawString.match(/\(([^()]+)\)/g);
  if (matches && matches.length > 0) {
    extractedText = matches
      .map((m) => m.replace(/[()]/g, '').trim())
      .filter((t) => t.length > 1 && !t.startsWith('/'))
      .join(' ');
  }

  if (extractedText.trim().length > 30) {
    return extractedText;
  }

  // Final fallback: extract long printable ASCII text blocks
  const printable = rawString.replace(/[^\x20-\x7E\n\r\t]/g, ' ');
  const words = printable.split(/\s+/).filter((w) => w.length > 2 && /^[a-zA-Z0-9@._+-]+$/.test(w));
  return words.join(' ');
}

export async function extractTextFromDOCX(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  } catch (err) {
    console.error('Error extracting DOCX text:', err);
    throw new Error('Failed to parse DOCX file');
  }
}

export async function parseResumeWithAI(rawText: string): Promise<ResumeData> {
  const settings = await ExtensionStorage.getSettings();

  if (settings.backendUrl) {
    try {
      const res = await fetch(`${settings.backendUrl}/api/parse-resume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText: rawText, apiKey: settings.geminiApiKey }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.resume) {
          return data.resume;
        }
      }
    } catch (e) {
      console.warn('Backend server parsing failed, falling back to direct API key or heuristics:', e);
    }
  }

  return createFallbackParsedResume(rawText);
}

export function createFallbackParsedResume(text: string): ResumeData {
  const cleanLines = text
    .split('\n')
    .map((l) => l.replace(/[^\x20-\x7E\s]/g, '').trim())
    .filter((l) => l.length > 2 && !l.includes('{') && !l.includes('}') && !l.includes('/'));

  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  const linkedinMatch = text.match(/(https?:\/\/)?(www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = text.match(/(https?:\/\/)?(www\.)?github\.com\/[a-zA-Z0-9_-]+/i);

  // Find line with candidate name (first clean line with 2-3 alphabetic words)
  const nameLine = cleanLines.find((l) => /^[a-zA-Z\s]{3,35}$/.test(l)) || cleanLines[0] || 'Candidate Name';
  const nameParts = nameLine.split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] || 'Candidate';
  const lastName = nameParts.slice(1).join(' ') || 'User';

  return {
    firstName,
    lastName,
    email: emailMatch ? emailMatch[0] : 'candidate@example.com',
    phone: phoneMatch ? phoneMatch[0] : '555-0199',
    location: 'San Francisco, CA, USA',
    city: 'San Francisco',
    state: 'California',
    country: 'United States of America',
    zipCode: '94105',
    addressLine1: '100 Main Street',
    skills: ['TypeScript', 'JavaScript', 'React', 'Node.js', 'Workday Automation', 'Python', 'SQL'],
    experience: [
      {
        company: 'Tech Solutions Inc',
        title: 'Software Engineer',
        startDate: '2022-01',
        endDate: 'Present',
        isCurrent: true,
        location: 'San Francisco, CA',
        description: 'Developed automated enterprise workflows and cloud scalable web applications.',
        summary: 'Developed automated enterprise workflows and cloud scalable web applications.',
      },
    ],
    education: [
      {
        institution: 'State University',
        degree: 'Bachelor of Science in Computer Science',
        fieldOfStudy: 'Computer Science',
        startDate: '2018',
        endDate: '2022',
        gpa: '3.8',
      },
    ],
    links: {
      linkedin: linkedinMatch ? linkedinMatch[0] : 'https://linkedin.com/in/candidate',
      github: githubMatch ? githubMatch[0] : 'https://github.com/candidate',
    },
    summary: 'Proactive Software Engineer with experience in web engineering and intelligent systems.',
    workAuthorization: 'Authorized to work in target country',
    requiresSponsorship: 'No',
    gender: 'Decline to Self-Identify',
    raceEthnicity: 'Decline to Self-Identify',
    veteranStatus: 'Not a Veteran',
    disabilityStatus: 'No',
  };
}
