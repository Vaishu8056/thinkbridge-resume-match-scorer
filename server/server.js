import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

dotenv.config();

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: '5mb' }));

async function callAIModel(systemPrompt, userPrompt) {
  const azureEndpoint = process.env.AZURE_AI_ENDPOINT;
  const azureKey = process.env.AZURE_AI_KEY;
  const fallbackEndpoint = process.env.FALLBACK_API_ENDPOINT;
  const fallbackKey = process.env.FALLBACK_API_KEY;
  const fallbackModel = process.env.FALLBACK_MODEL || 'llama-3.3-70b-versatile';

  const errors = [];

  if (azureEndpoint && azureKey) {
    try {
      const azureUrl = azureEndpoint.endsWith('/chat/completions')
        ? azureEndpoint
        : `${azureEndpoint}/chat/completions?api-version=2024-10-21`;

      const res = await fetch(azureUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': azureKey,
          'Authorization': `Bearer ${azureKey}`
        },
        body: JSON.stringify({
          model: process.env.AZURE_MODEL || 'gpt-4o',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          response_format: { type: 'json_object' },
          temperature: 0.1
        })
      });

      if (res.ok) {
        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        return {
          parsed: JSON.parse(content),
          providerUsed: 'Thinkbridge Azure AI Foundry',
          modelUsed: data.model || process.env.AZURE_MODEL || 'gpt-4o',
          fallbackTriggered: false
        };
      } else {
        const errText = await res.text();
        errors.push(`Azure AI (${res.status}): ${errText.slice(0, 180)}`);
      }
    } catch (err) {
      errors.push(`Azure AI Network Error: ${err.message}`);
    }
  }

  if (fallbackEndpoint && fallbackKey) {
    try {
      const res = await fetch(fallbackEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${fallbackKey}`
        },
        body: JSON.stringify({
          model: fallbackModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          response_format: { type: 'json_object' },
          temperature: 0.1
        })
      });

      if (res.ok) {
        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        return {
          parsed: JSON.parse(content),
          providerUsed: 'OpenAI-Compatible Fallback Adapter',
          modelUsed: data.model || fallbackModel,
          fallbackTriggered: true,
          primaryWarning: errors.join(' | ')
        };
      } else {
        const errText = await res.text();
        errors.push(`Fallback API (${res.status}): ${errText.slice(0, 180)}`);
      }
    } catch (err) {
      errors.push(`Fallback Network Error: ${err.message}`);
    }
  }

  throw new Error(errors.join(' || ') || 'No valid AI provider credentials configured.');
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    primaryEndpoint: process.env.AZURE_AI_ENDPOINT || 'Not configured',
    fallbackConfigured: Boolean(process.env.FALLBACK_API_KEY),
    recommendedModel: process.env.FALLBACK_API_KEY
      ? (process.env.FALLBACK_MODEL || 'llama-3.3-70b-versatile')
      : (process.env.AZURE_MODEL || 'gpt-4o'),
    selectionRationale:
      'Selected for deterministic JSON schema adherence, low-temperature evidence extraction, and strong multi-criteria reasoning without hallucinating unsupported candidate attributes.'
  });
});

app.post('/api/extract-pdf', upload.single('resumeFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded. Please upload a PDF or paste resume text.' });
    }
    if (req.file.mimetype !== 'application/pdf') {
      return res.status(400).json({
        error: `Unsupported file format (${req.file.mimetype}). Please upload a text-based PDF or paste resume text directly.`
      });
    }

    const pdfData = await pdfParse(req.file.buffer);
    const extractedText = (pdfData.text || '').trim();

    if (extractedText.length < 50) {
      return res.status(422).json({
        error: 'This PDF appears to be scanned/image-only or contains too little readable text. Please paste the resume text manually to avoid inaccurate scoring.'
      });
    }

    res.json({ text: extractedText, pageCount: pdfData.numpages });
  } catch (err) {
    res.status(500).json({ error: `Failed to parse PDF: ${err.message}` });
  }
});
app.post('/api/evaluate', async (req, res) => {
  try {
    const { jobDescription, resumeText } = req.body;

    if (!jobDescription || jobDescription.trim().length < 30) {
      return res.status(400).json({ error: 'Please provide a complete Job Description or structured role requirement (at least 30 characters).' });
    }
    if (!resumeText || resumeText.trim().length < 50) {
      return res.status(400).json({ error: 'Please provide readable resume text (at least 50 characters).' });
    }

    const systemPrompt = `You are an objective, evidence-based Hiring Intelligence & Resume Evaluation engine.
Your job is to compare a candidate's resume against a Job Description (JD) and return ONLY a strictly valid JSON object.

CRITICAL FAIRNESS & GUARDRAIL RULES:
1. PRIVACY & BIAS PROTECTION: Completely ignore and redact candidate name, gender, age, photo, caste, religion, marital status, nationality, or inferred personal traits. Refer to the candidate strictly as "Candidate".
2. EVIDENCE OVER INFERENCE: Never assume a skill exists unless directly supported by resume text. Clearly distinguish "Resume does not mention X" from "Candidate lacks ability in X".
3. RESILIENT TO KEYWORD STUFFING: Reward demonstrated hands-on usage, scope, ownership, and measurable outcomes far higher than isolated buzzword lists.
4. EXACT WEIGHTED RUBRIC (Must sum to 100):
   - must_have_skills (max 30)
   - relevant_experience (max 25)
   - domain_problem_fit (max 15)
   - evidence_of_impact (max 15)
   - nice_to_have_skills (max 10)
   - stability_practical_constraints (max 5)
5. DECISION LABELS (Pick strictly one): "Shortlist", "Human review", "Hold", or "Reject".

Return ONLY this exact JSON structure:
{
  "extracted_profile": {
    "redacted_notice": "PII (name, contact, demographics) excluded per fairness guardrails",
    "summary_headline": "string",
    "total_estimated_experience_years": "string",
    "skills": ["string"],
    "experience": [
      { "role": "string", "duration": "string", "key_highlights": ["string"] }
    ],
    "projects": [
      { "name": "string", "tech_stack": ["string"], "outcome": "string" }
    ],
    "education": ["string"],
    "achievements": ["string"],
    "extraction_confidence": "High | Medium | Low",
    "low_confidence_notes": ["string"]
  },
  "jd_interpretation": {
    "role_title": "string",
    "seniority_level": "string",
    "must_have_requirements": ["string"],
    "nice_to_have_requirements": ["string"],
    "hard_constraints": ["string"],
    "jd_ambiguities_or_missing_details": ["string"]
  },
  "rubric_scores": {
    "must_have_skills": { "score": 0, "max": 30, "rationale": "string", "evidence_quotes": ["string"] },
    "relevant_experience": { "score": 0, "max": 25, "rationale": "string", "evidence_quotes": ["string"] },
    "domain_problem_fit": { "score": 0, "max": 15, "rationale": "string", "evidence_quotes": ["string"] },
    "evidence_of_impact": { "score": 0, "max": 15, "rationale": "string", "evidence_quotes": ["string"] },
    "nice_to_have_skills": { "score": 0, "max": 10, "rationale": "string", "evidence_quotes": ["string"] },
    "stability_practical_constraints": { "score": 0, "max": 5, "rationale": "string", "evidence_quotes": ["string"] }
  },
  "overall_score": 0,
  "decision": {
    "label": "Shortlist | Human review | Hold | Reject",
    "confidence": "High | Medium | Low",
    "executive_summary": "string",
    "human_review_triggers": ["string"]
  },
  "evidence_analysis": {
    "verified_strengths": [
      { "claim": "string", "resume_evidence": "exact quote or factual reference", "jd_alignment": "string" }
    ],
    "identified_gaps": [
      { "missing_requirement": "string", "severity": "Critical | Moderate | Minor", "note": "string" }
    ],
    "uncertainties_and_contradictions": ["string"]
  },
  "interviewer_guidance": [
    {
      "question": "string",
      "target_gap_or_claim": "string",
      "what_strong_answer_demonstrates": "string"
    }
  ]
}`;

    const userPrompt = `JOB DESCRIPTION / ROLE REQUIREMENT:\n"""\n${jobDescription}\n"""\n\nCANDIDATE RESUME:\n"""\n${resumeText}\n"""`;

    const aiResponse = await callAIModel(systemPrompt, userPrompt);
    const result = aiResponse.parsed;

    if (result.rubric_scores) {
      const r = result.rubric_scores;
      const computedTotal =
        (Number(r.must_have_skills?.score) || 0) +
        (Number(r.relevant_experience?.score) || 0) +
        (Number(r.domain_problem_fit?.score) || 0) +
        (Number(r.evidence_of_impact?.score) || 0) +
        (Number(r.nice_to_have_skills?.score) || 0) +
        (Number(r.stability_practical_constraints?.score) || 0);
      result.overall_score = Math.min(100, Math.max(0, Math.round(computedTotal)));
    }

    res.json({
      ...result,
      _meta: {
        providerUsed: aiResponse.providerUsed,
        modelUsed: aiResponse.modelUsed,
        fallbackTriggered: aiResponse.fallbackTriggered,
        primaryWarning: aiResponse.primaryWarning || null,
        selectionRationale:
          'Chosen for deterministic JSON schema adherence, low-temperature evidence extraction, and auditable multi-criteria reasoning.'
      }
    });
  } catch (err) {
    res.status(502).json({
      error: 'AI Evaluation Failed',
      details: err.message
    });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
