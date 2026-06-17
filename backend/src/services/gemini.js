import { GoogleGenerativeAI } from '@google/generative-ai';
import { CATEGORIES_BY_DEPT } from '../data/categories.js';

let client = null;

function getModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!client) client = new GoogleGenerativeAI(apiKey);
  return client.getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  });
}

const VALID_DEPTS = ['INF', 'PRM', 'SAF'];
const VALID_PRIORITIES = ['low', 'medium', 'high', 'emergency'];

function buildPrompt({ title, description }) {
  return `You are an intake classifier for a smart city civic services portal. Given a citizen's report, decide:
1) which department should handle it,
2) what category within that department best fits,
3) what priority level it deserves,
4) a one-sentence reasoning the resident will read.

Departments and their valid categories:
- INF (Infrastructure): Roads & Potholes, Water Main, Street Lights, Waste Collection, Public Works, Drainage, Other
- PRM (Permits & Licensing): License Issue, Permit Inquiry, Compliance Complaint, Inspection Request, Other
- SAF (Public Safety): Emergency Report, Suspicious Activity, Incident Report, Safety Hazard, Noise Complaint, Other

Priority guide:
- emergency: immediate threat to life or safety (gas leak, downed live wire, active hazard)
- high: significant property damage, blocking critical infrastructure, or affects many residents
- medium: notable issue but not immediately dangerous (most reports land here)
- low: cosmetic, minor inconvenience, non-urgent

Title: ${title || '(none provided)'}
Description: ${description}

Respond ONLY with a JSON object using this exact shape:
{
  "department": "INF" | "PRM" | "SAF",
  "category": "<one of the categories listed for the chosen department>",
  "priority": "low" | "medium" | "high" | "emergency",
  "reasoning": "<one short sentence explaining the classification>"
}`;
}

function clampToValid(result) {
  const dept = VALID_DEPTS.includes(result.department) ? result.department : 'INF';
  const categories = CATEGORIES_BY_DEPT[dept] || [];
  const category = categories.includes(result.category) ? result.category : 'Other';
  const priority = VALID_PRIORITIES.includes(result.priority) ? result.priority : 'medium';
  const reasoning = typeof result.reasoning === 'string' ? result.reasoning.slice(0, 280) : '';
  return { department: dept, category, priority, reasoning };
}

export async function categorize({ title, description }) {
  const model = getModel();
  if (!model) {
    const err = new Error('GEMINI_API_KEY is not configured on the server');
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const prompt = buildPrompt({ title, description });
  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    // Sometimes the model wraps JSON in ``` fences despite the responseMimeType — strip them
    const stripped = text.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    try {
      parsed = JSON.parse(stripped);
    } catch {
      const err = new Error('AI returned a non-JSON response');
      err.code = 'AI_BAD_RESPONSE';
      err.raw = text;
      throw err;
    }
  }

  return clampToValid(parsed);
}
