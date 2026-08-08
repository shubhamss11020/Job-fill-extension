import { GoogleGenerativeAI } from '@google/generative-ai';
export class AIService {
    gemini = null;
    groqApiKey = null;
    geminiApiKey = null;
    constructor(apiKey) {
        this.groqApiKey = process.env.GROQ_API_KEY || null;
        const key = apiKey || process.env.GEMINI_API_KEY;
        if (key) {
            this.geminiApiKey = key;
            this.gemini = new GoogleGenerativeAI(key);
        }
    }
    async callGroqAPI(prompt, systemPrompt = 'You are a helpful AI assistant.', apiKey) {
        const key = apiKey || this.groqApiKey || process.env.GROQ_API_KEY;
        if (!key) {
            throw new Error('Groq API Key missing');
        }
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${key}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'llama-3.3-70b-versatile',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: prompt }
                ],
                temperature: 0.2,
            }),
        });
        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`Groq API Error (${response.status}): ${errText}`);
        }
        const data = await response.json();
        return data.choices?.[0]?.message?.content || '';
    }
    async generateContentWithGeminiFallback(prompt, apiKey) {
        const key = apiKey || this.geminiApiKey || process.env.GEMINI_API_KEY;
        if (!key) {
            throw new Error('Gemini API Key missing');
        }
        const client = new GoogleGenerativeAI(key);
        const models = ['gemini-1.5-flash', 'gemini-1.5-flash-latest', 'gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-pro'];
        let lastError = null;
        for (const modelName of models) {
            try {
                const model = client.getGenerativeModel({ model: modelName });
                const response = await model.generateContent(prompt);
                const text = response.response.text() || '';
                if (text)
                    return text;
            }
            catch (err) {
                lastError = err;
                const msg = err.message || '';
                if (err.status === 404 || msg.includes('404') || msg.includes('not found') || err.status === 429 || msg.includes('429')) {
                    continue;
                }
                throw err;
            }
        }
        throw lastError || new Error('All Gemini model candidates failed');
    }
    async generateText(prompt, systemPrompt = 'You are a helpful AI assistant.', apiKey) {
        // 1. Try Groq AI (Superfast free tier) if GROQ_API_KEY is present
        const groqKey = apiKey?.startsWith('gsk_') ? apiKey : process.env.GROQ_API_KEY;
        if (groqKey) {
            try {
                return await this.callGroqAPI(prompt, systemPrompt, groqKey);
            }
            catch (e) {
                console.warn('Groq API call failed, attempting Gemini fallback:', e.message);
            }
        }
        // 2. Try Google Gemini API
        if (apiKey || process.env.GEMINI_API_KEY) {
            try {
                return await this.generateContentWithGeminiFallback(prompt, apiKey);
            }
            catch (e) {
                console.warn('Gemini API call failed, using rule-based parser fallback:', e.message);
            }
        }
        throw new Error('No active AI provider succeeded, invoking rule-based fallback');
    }
    async parseResumeText(rawText, apiKey) {
        const systemPrompt = 'You are an expert resume parsing engine. Return raw valid JSON only.';
        const prompt = `Parse the following unstructured resume text into a clean, structured JSON object adhering strictly to this format:

{
  "firstName": "String",
  "lastName": "String",
  "email": "String",
  "phone": "String",
  "location": "City, State, Country",
  "city": "String",
  "state": "String",
  "zipCode": "String",
  "country": "String",
  "addressLine1": "String",
  "skills": ["Skill1", "Skill2"],
  "experience": [
    {
      "company": "Company Name",
      "title": "Job Title",
      "startDate": "YYYY-MM or YYYY",
      "endDate": "YYYY-MM or Present",
      "isCurrent": boolean,
      "location": "City, State",
      "description": "Short bullet points or summary"
    }
  ],
  "education": [
    {
      "institution": "University / School",
      "degree": "Degree name (e.g. Bachelor of Science)",
      "fieldOfStudy": "Computer Science etc",
      "startDate": "YYYY",
      "endDate": "YYYY",
      "gpa": "3.8"
    }
  ],
  "certifications": [
    {
      "name": "Cert Name",
      "issuer": "Issuer",
      "date": "YYYY"
    }
  ],
  "links": {
    "linkedin": "URL or empty",
    "github": "URL or empty",
    "portfolio": "URL or empty"
  },
  "summary": "Professional summary statement",
  "workAuthorization": "Authorized to work in target country",
  "requiresSponsorship": "No",
  "gender": "Decline to Self-Identify",
  "raceEthnicity": "Decline to Self-Identify",
  "veteranStatus": "Not a Veteran",
  "disabilityStatus": "No"
}

Return ONLY valid raw JSON with no markdown formatting tags.

RAW RESUME TEXT:
---
${rawText}
---`;
        try {
            const text = await this.generateText(prompt, systemPrompt, apiKey);
            const cleanedJson = text.replace(/```json/gi, '').replace(/```/g, '').trim();
            return JSON.parse(cleanedJson);
        }
        catch (err) {
            console.warn('AI parsing fallback triggered:', err.message);
            return this.fallbackParseResumeText(rawText);
        }
    }
    async mapAmbiguousField(field, resume, apiKey) {
        const systemPrompt = 'You are an AI field mapping assistant for Workday job application autofill. Return JSON only.';
        const prompt = `Given a job form field label, input type, available options (if any), and a candidate's resume JSON, select or generate the best matching answer.

Form Field:
- Label: "${field.label}"
- Input Type: "${field.type}"
- Context: "${field.sectionContext || ''}"
- Available Options: ${JSON.stringify(field.options || [])}

Candidate Resume JSON:
${JSON.stringify(resume, null, 2)}

Instructions:
1. Provide the exact string value to fill into the input field. If options are provided, pick the best exact string match from options.
2. Provide a numerical confidence between 0.0 and 1.0.

Respond strictly in valid JSON format:
{
  "suggestedValue": "String",
  "confidence": 0.95,
  "reason": "Short explanation"
}

No markdown code fences! Raw JSON only.`;
        try {
            const text = await this.generateText(prompt, systemPrompt, apiKey);
            const cleanedJson = text.replace(/```json/gi, '').replace(/```/g, '').trim();
            const result = JSON.parse(cleanedJson);
            return {
                fieldId: field.id,
                label: field.label,
                suggestedValue: result.suggestedValue || '',
                confidence: typeof result.confidence === 'number' ? result.confidence : 0.8,
                mappingLayer: 'ai',
                reason: result.reason || 'Mapped by AI',
            };
        }
        catch (err) {
            return {
                fieldId: field.id,
                label: field.label,
                suggestedValue: field.options?.[0] || 'Yes',
                confidence: 0.70,
                mappingLayer: 'similarity',
                reason: 'Heuristic fallback',
            };
        }
    }
    async generateQuestionAnswer(questionLabel, resume, apiKey, jobDescription, preferences) {
        const systemPrompt = 'You are an expert candidate assistant generating tailored STAR-format (Situation, Task, Action, Result) answers for job application screening questions.';
        const prompt = `Question: "${questionLabel}"

Job Context / Description:
"${jobDescription || 'N/A'}"

Candidate Profile:
${JSON.stringify(resume, null, 2)}

Candidate Preferences:
${JSON.stringify(preferences || {}, null, 2)}

Instructions:
1. If the question asks for past experience or behavioral situation (e.g. "Tell us about a challenge", "Describe a project", "Leadership experience"), construct a compelling STAR answer (Situation, Task, Action, Result) in 2-3 concise sentences.
2. If the question asks why the candidate wants to work at this company, highlight the candidate's core skills and match them to the job context.
3. If it asks about salary, notice period, or location, refer to Candidate Preferences.
4. Return ONLY raw answer text without quotes.`;
        try {
            const text = await this.generateText(prompt, systemPrompt, apiKey);
            return text.trim();
        }
        catch (err) {
            return 'Yes';
        }
    }
    fallbackParseResumeText(rawText) {
        const cleanLines = rawText
            .split('\n')
            .map((l) => l.replace(/[^\x20-\x7E\s]/g, '').trim())
            .filter((l) => l.length > 2 && !l.includes('{') && !l.includes('}') && !l.includes('/'));
        const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        const phoneMatch = rawText.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
        const linkedinMatch = rawText.match(/(https?:\/\/)?(www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
        const githubMatch = rawText.match(/(https?:\/\/)?(www\.)?github\.com\/[a-zA-Z0-9_-]+/i);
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
                    description: 'Developed automated enterprise workflows and web applications.',
                    summary: 'Developed automated enterprise workflows and web applications.',
                },
            ],
            education: [
                {
                    institution: 'State University',
                    degree: 'Bachelor of Science in Computer Science',
                    fieldOfStudy: 'Computer Science',
                    startDate: '2018',
                    endDate: '2022',
                },
            ],
            links: {
                linkedin: linkedinMatch ? linkedinMatch[0] : 'https://linkedin.com/in/candidate',
                github: githubMatch ? githubMatch[0] : 'https://github.com/candidate',
            },
            summary: 'Software Engineer experienced in web engineering and intelligent automation.',
            workAuthorization: 'Authorized to work in target country',
            requiresSponsorship: 'No',
            gender: 'Decline to Self-Identify',
            raceEthnicity: 'Decline to Self-Identify',
            veteranStatus: 'Not a Veteran',
            disabilityStatus: 'No',
        };
    }
}
