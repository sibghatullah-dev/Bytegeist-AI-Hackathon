import OpenAI from 'openai';
import { CATEGORIES_BY_DEPT } from '../data/categories.js';

let client = null;

function getClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  if (!client) client = new OpenAI({ apiKey });
  return client;
}

const VALID_DEPTS = ['INF', 'PRM', 'SAF'];
const VALID_PRIORITIES = ['low', 'medium', 'high', 'emergency'];

function buildPrompt({ title, description }) {
  return `You are an AI assistant for a smart city civic services portal. Given a citizen's rough report, your job is to generate a professional request.
Decide and generate:
1) A professional, concise title for the request,
2) A detailed, formal description of the issue based on the user's input,
3) which department should handle it,
4) what category within that department best fits,
5) what priority level it deserves,
6) a one-sentence reasoning the resident will read.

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
  "title": "<generated professional title>",
  "description": "<generated professional description>",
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
  const title = typeof result.title === 'string' ? result.title : '';
  const description = typeof result.description === 'string' ? result.description : '';
  return { title, description, department: dept, category, priority, reasoning };
}

export async function categorize({ title, description }) {
  const model = getClient();
  if (!model) {
    const err = new Error('OPENAI_API_KEY is not configured on the server');
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const prompt = buildPrompt({ title, description });
  const response = await model.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.2,
    response_format: { type: 'json_object' }
  });

  const text = response.choices[0].message.content.trim();

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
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
