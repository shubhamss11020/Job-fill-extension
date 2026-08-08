import { Router, Request, Response } from 'express';
import { GeminiService } from '../services/gemini.js';

const router = Router();

router.post('/parse-resume', async (req: Request, res: Response) => {
  try {
    const { resumeText, apiKey } = req.body;
    if (!resumeText) {
      return res.status(400).json({ error: 'Missing resumeText in request body' });
    }

    const gemini = new GeminiService(apiKey);
    const parsed = await gemini.parseResumeText(resumeText, apiKey);
    return res.json({ success: true, resume: parsed });
  } catch (err: any) {
    console.error('Error parsing resume with Gemini:', err);
    return res.status(500).json({ error: err.message || 'Failed to parse resume' });
  }
});

router.post('/map-field', async (req: Request, res: Response) => {
  try {
    const { field, resume, apiKey } = req.body;
    if (!field || !resume) {
      return res.status(400).json({ error: 'Missing field or resume in request body' });
    }

    const gemini = new GeminiService(apiKey);
    const mapping = await gemini.mapAmbiguousField(field, resume, apiKey);
    return res.json({ success: true, mapping });
  } catch (err: any) {
    console.error('Error mapping field with Gemini:', err);
    return res.status(500).json({ error: err.message || 'Failed to map field' });
  }
});

router.post('/generate-answer', async (req: Request, res: Response) => {
  try {
    const { questionLabel, resume, apiKey, jobDescription, preferences } = req.body;
    if (!questionLabel || !resume) {
      return res.status(400).json({ error: 'Missing questionLabel or resume in request body' });
    }

    const gemini = new GeminiService(apiKey);
    const answer = await gemini.generateQuestionAnswer(questionLabel, resume, apiKey, jobDescription, preferences);
    return res.json({ success: true, answer });
  } catch (err: any) {
    console.error('Error generating question answer:', err);
    return res.status(500).json({ error: err.message || 'Failed to generate answer' });
  }
});

export default router;
