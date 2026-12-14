# Resume-to-JD Match Scorer (AI Hiring Intelligence)

An evidence-backed recruiter decision-support tool built with **React**, **Node.js/Express**, and **Structured LLM JSON Outputs** for the Thinkbridge AI Native Product Engineer assessment.

## 1. Problem & Core Workflow
Recruiters often rely on manual keyword scanning or opaque AI scores. This application converts a Job Description (JD) and candidate resume (pasted text or text-based PDF) into an auditable hiring decision:
1. **Profile Extraction & PII Redaction:** Extracts skills, projects, experience, and timeline into a reviewable structured profile while excluding protected/personal traits (name, gender, age, photo, caste, religion).
2. **JD Requirement Interpretation:** Separates must-have requirements, nice-to-haves, seniority, and hard constraints.
3. **100-Point Weighted Rubric Scoring:** Scores candidates across 6 transparent dimensions (`Must-have skills: 30%`, `Relevant experience: 25%`, `Domain fit: 15%`, `Evidence of impact: 15%`, `Nice-to-have: 10%`, `Stability/constraints: 5%`), quoting direct resume evidence rather than isolated keywords.
4. **Decision Recommendation & Interviewer Guidance:** Assigns `Shortlist`, `Human review`, `Hold`, or `Reject` along with targeted interview verification questions.

## 2. Model Selection & Provider Architecture
* **Primary Endpoint:** Thinkbridge Azure AI Foundry (`/providers/microsoft/v1/systemone`).
* **Fallback Adapter:** OpenAI-compatible endpoint (`openai/gpt-oss-120b` via Groq) automatically triggered when the Azure resource returns `403 AuthenticationTypeDisabled` (key-based authentication disabled on the Azure subscription).
* **Selection Rationale:** Chosen for deterministic JSON schema adherence (`response_format: json_object`), low-temperature (`0.1`) factual extraction, and strong multi-criteria reasoning without hallucinating unsupported skills.

## 3. How to Run Locally
### Backend (`server/`)
1. Open a terminal in `server/` and run `npm install`.
2. Create a `.env` file in `server/` with:
   `PORT=5000`, `AZURE_AI_ENDPOINT`, `AZURE_AI_KEY`, `FALLBACK_API_ENDPOINT`, `FALLBACK_API_KEY`, and `FALLBACK_MODEL`.
3. Run `node server.js`.

### Frontend (`client/`)
1. Open a second terminal in `client/` and run `npm install`.
2. Run `npm run dev` and open `http://localhost:5173` in your browser.
3. Use **Load Strong Match Sample**, **Load Mismatch Sample**, or **Upload PDF** (sample files are also saved in `samples/`).

## 4. Known Limitations & Next Steps
* **Scanned/Image PDFs:** `pdf-parse` extracts text-based PDFs only; image-only PDFs are safely rejected with a prompt to paste text rather than scoring incomplete data. Adding OCR (e.g., Azure Document Intelligence) would support scanned resumes.
* **Batch Comparison:** Currently evaluates one resume against one JD per run; adding multi-candidate side-by-side ranking and CSV export would streamline high-volume recruiter workflows.
