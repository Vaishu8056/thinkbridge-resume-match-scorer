
import { useState } from 'react';
import './App.css';

const SAMPLE_JD = `Role: AI Native Product Engineer (Full-Stack)
Seniority: Junior to Mid-Level (0–3 years)
Location: Chennai (Onsite / Hybrid)

About the Role:
We are looking for an AI Native Product Engineer who can build end-to-end web applications powered by LLMs. You will design structured AI workflows, build reliable REST APIs, and create clean user interfaces that help business teams automate manual tasks.

Must-Have Requirements:
- Strong proficiency in JavaScript/TypeScript, React.js, and Node.js / Express.js.
- Hands-on experience integrating LLM APIs (OpenAI, Azure AI, or open-source models) with structured JSON outputs.
- Experience building full-stack projects with relational or NoSQL databases (MySQL, PostgreSQL, or MongoDB).
- Ability to handle edge cases, API errors, and input validation cleanly.

Nice-to-Have:
- Experience parsing documents (PDF/DOCX) or building RAG/agentic pipelines.
- Familiarity with prompt guardrails, PII redaction, or evaluation rubrics.

Hard Constraints:
- Must be able to work from Chennai office or relocate immediately.`;

const SAMPLE_STRONG_RESUME = `B.Tech in Information Technology (2026) | CGPA: 8.4/10
Location: Chennai, Tamil Nadu

Technical Skills:
Languages: Java, JavaScript (ES6+), Python, SQL
Frontend: React.js, HTML5, CSS3, Responsive UI Design
Backend & DB: Node.js, Express.js, RESTful APIs, MongoDB, MySQL
AI & Tools: LLM API Integration (OpenAI / Groq JSON mode), Prompt Engineering, Git, GitHub, Postman

Projects:
1. AI Hiring & Resume Match Evaluator (Node.js, Express, React, LLM APIs)
- Built an end-to-end web application that extracts text from PDF resumes, redacts PII, and scores candidates against job descriptions using a 100-point weighted rubric.
- Enforced strict JSON schema validation and built a multi-provider fallback adapter to handle API authentication failures gracefully.

2. Course Recommendation & Inventory Engine (React.js, Node.js, Express.js, MongoDB)
- Designed and deployed a full-stack data-driven recommendation engine serving personalized course matches via REST APIs.
- Optimized backend lookup queries, reducing average API response time by 35%.

Internships:
- Software Development Intern at Adiuvo Diagnostics: Built frontend dashboard components in React.js and integrated backend REST APIs for diagnostic data workflows.
- Web Engineering Intern at Adventure Technology Solutions: Developed responsive web modules and automated API regression tests using Postman.`;

const SAMPLE_WEAK_RESUME = `Graduate in Commerce (2024)
Location: Mumbai, Maharashtra

Skills:
MS Excel, Tally ERP, Data Entry, Customer Support, Basic HTML, Communication, Team Management, AI Enthusiast (ChatGPT user).

Experience:
Operations Executive (2024 - Present)
- Managed daily invoice entries in MS Excel and coordinated with warehouse logistics teams.
- Used ChatGPT to draft customer email templates and summarize weekly reports.
- Handled customer support queries over phone and email.

Constraints:
- Looking strictly for remote roles based in Mumbai; unable to relocate.`;

export default function App() {
  const [jobDescription, setJobDescription] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [loading, setLoading] = useState(false);
  const [pdfUploading, setPdfUploading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState('scorecard');

  const handleLoadSample = (type) => {
    setError('');
    setResult(null);
    setJobDescription(SAMPLE_JD);
    setResumeText(
      type === 'strong' ? SAMPLE_STRONG_RESUME : SAMPLE_WEAK_RESUME
    );
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPdfUploading(true);
    setError('');

    const formData = new FormData();
    formData.append('resumeFile', file);

    try {
      const res = await fetch(
        'http://localhost:5000/api/extract-pdf',
        {
          method: 'POST',
          body: formData
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error || 'Could not extract text from PDF.'
        );
      }

      setResumeText(data.text);
    } catch (err) {
      setError(err.message);
    } finally {
      setPdfUploading(false);
      e.target.value = '';
    }
  };

  const handleEvaluate = async () => {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch(
        'http://localhost:5000/api/evaluate',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            jobDescription,
            resumeText
          })
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.details
            ? `${data.error}: ${data.details}`
            : data.error
        );
      }

      setResult(data);
      setActiveTab('scorecard');

    } catch (err) {
      setError(
        err.message ||
        'Evaluation failed. Check that the backend server is running.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getDecisionBadgeClass = (label = '') => {
    const normalized = label.toLowerCase();

    if (normalized.includes('shortlist')) return 'badge-shortlist';
    if (normalized.includes('review')) return 'badge-review';
    if (normalized.includes('hold')) return 'badge-hold';

    return 'badge-reject';
  };

  return (
    <div className="app-container">

      {/* Header */}
      <header className="app-header">
        <div>
          <h1>Resume-to-JD Match Scorer</h1>
          <p className="subtitle">
            Evidence-Backed AI Hiring Intelligence •
            Bias-Guarded Recruiter Decision Support
          </p>
        </div>

        <div className="sample-buttons">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleLoadSample('strong')}
          >
            Load Strong Match Sample
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleLoadSample('weak')}
          >
            Load Mismatch Sample
          </button>
        </div>
      </header>

      {/* Input Section */}
      <section className="input-grid">

        <div className="card">
          <div className="card-header">
            <h2>1. Job Description / Role Requirement</h2>
          </div>

          <textarea
            rows={11}
            placeholder="Paste the Job Description or structured role requirement here..."
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
          />
        </div>

        <div className="card">
          <div className="card-header">
            <h2>2. Candidate Resume</h2>

            <label className="upload-btn">
              {pdfUploading ? 'Extracting PDF...' : 'Upload PDF'}

              <input
                type="file"
                accept=".pdf"
                onChange={handlePdfUpload}
                disabled={pdfUploading}
                hidden
              />
            </label>
          </div>

          <textarea
            rows={11}
            placeholder="Paste candidate resume text here or upload a text-based PDF above..."
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
          />
        </div>

      </section>

      {/* Evaluate Button */}
      <div className="action-bar">
        <button
          type="button"
          className="btn-primary"
          onClick={handleEvaluate}
          disabled={
            loading ||
            !jobDescription.trim() ||
            !resumeText.trim()
          }
        >
          {loading
            ? 'Analyzing Evidence & Scoring Rubric...'
            : 'Evaluate Candidate Match'}
        </button>

        <span className="guardrail-note">
          Fairness Guardrail: Name, age, gender, photo, caste,
          and religion are excluded from scoring.
        </span>
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-banner">
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Results Section */}
      {result && (
        <main className="results-section">

          {/* Model Information */}
          <div className="meta-banner">
            <div>
              <strong>Model Used:</strong>{' '}
              {result._meta?.modelUsed} (
              {result._meta?.providerUsed})

              <p className="meta-rationale">
                <strong>Selection Rationale:</strong>{' '}
                {result._meta?.selectionRationale}
              </p>
            </div>

            {result._meta?.fallbackTriggered && (
              <span
                className="fallback-pill"
                title={result._meta?.primaryWarning}
              >
                Fallback Adapter Active (Azure Key Auth Disabled)
              </span>
            )}
          </div>

          {/* Score Summary */}
          <div className="summary-banner card">

            <div className="score-circle">
              <span className="score-number">
                {result.overall_score}
              </span>

              <span className="score-max">/ 100</span>
            </div>

            <div className="decision-details">

              <div className="decision-top">
                <span
                  className={`decision-badge ${getDecisionBadgeClass(
                    result.decision?.label
                  )}`}
                >
                  {result.decision?.label}
                </span>

                <span className="confidence-tag">
                  Confidence:{' '}
                  <strong>
                    {result.decision?.confidence}
                  </strong>
                </span>
              </div>

              <p className="exec-summary">
                {result.decision?.executive_summary}
              </p>

              {result.decision?.human_review_triggers?.length > 0 && (
                <div className="review-triggers">
                  <strong>Human Review Triggers:</strong>{' '}
                  {result.decision.human_review_triggers.join(' • ')}
                </div>
              )}

            </div>
          </div>

          {/* Tabs */}
          <div className="tabs">

            <button
              className={
                activeTab === 'scorecard'
                  ? 'tab active'
                  : 'tab'
              }
              onClick={() => setActiveTab('scorecard')}
            >
              Weighted Rubric & Evidence
            </button>

            <button
              className={
                activeTab === 'profile'
                  ? 'tab active'
                  : 'tab'
              }
              onClick={() => setActiveTab('profile')}
            >
              Extracted Profile & JD Check
            </button>

            <button
              className={
                activeTab === 'interview'
                  ? 'tab active'
                  : 'tab'
              }
              onClick={() => setActiveTab('interview')}
            >
              Interviewer Guidance (
              {result.interviewer_guidance?.length || 0})
            </button>

          </div>

          {/* SCORECARD TAB */}
          {activeTab === 'scorecard' && (
            <div className="tab-content">

              <div className="rubric-grid">

                {Object.entries(result.rubric_scores || {}).map(
                  ([key, item]) => {

                    const pct = item.max
                      ? Math.round((item.score / item.max) * 100)
                      : 0;

                    const title = key
                      .replace(/_/g, ' ')
                      .replace(/\b\w/g, (c) => c.toUpperCase());

                    return (
                      <div
                        key={key}
                        className="card rubric-card"
                      >

                        <div className="rubric-header">
                          <h3>{title}</h3>

                          <span className="rubric-points">
                            {item.score} / {item.max}
                          </span>
                        </div>

                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <p className="rubric-rationale">
                          {item.rationale}
                        </p>

                        {item.evidence_quotes?.length > 0 && (
                          <ul className="quote-list">
                            {item.evidence_quotes.map((q, idx) => (
                              <li key={idx}>“{q}”</li>
                            ))}
                          </ul>
                        )}

                      </div>
                    );
                  }
                )}

              </div>

              {/* Strengths and Gaps */}
              <div className="two-col-grid">

                <div className="card">
                  <h3>Verified Strengths</h3>

                  {result.evidence_analysis?.verified_strengths?.map(
                    (s, idx) => (
                      <div
                        key={idx}
                        className="evidence-item strength"
                      >
                        <strong>{s.claim}</strong>

                        <p className="evidence-quote">
                          Evidence: “{s.resume_evidence}”
                        </p>

                        <small>
                          JD Alignment: {s.jd_alignment}
                        </small>
                      </div>
                    )
                  )}
                </div>

                <div className="card">
                  <h3>Gaps & Uncertainties</h3>

                  {result.evidence_analysis?.identified_gaps?.map(
                    (g, idx) => (
                      <div
                        key={idx}
                        className="evidence-item gap"
                      >

                        <div className="gap-header">
                          <strong>
                            {g.missing_requirement}
                          </strong>

                          <span className="severity-pill">
                            {g.severity}
                          </span>
                        </div>

                        <p>{g.note}</p>
                      </div>
                    )
                  )}

                  {result.evidence_analysis?.uncertainties_and_contradictions?.length > 0 && (
                    <div className="uncertainty-box">
                      <strong>Uncertainties / Flags:</strong>

                      <ul>
                        {result.evidence_analysis.uncertainties_and_contradictions.map(
                          (u, idx) => (
                            <li key={idx}>{u}</li>
                          )
                        )}
                      </ul>
                    </div>
                  )}

                </div>

              </div>
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="two-col-grid">

              <div className="card">
                <h3>Extracted Candidate Profile (Reviewable)</h3>

                <p className="pii-notice">
                  {result.extracted_profile?.redacted_notice}
                </p>

                <p>
                  <strong>Headline:</strong>{' '}
                  {result.extracted_profile?.summary_headline}
                </p>

                <p>
                  <strong>Estimated Experience:</strong>{' '}
                  {result.extracted_profile?.total_estimated_experience_years}
                </p>

                <p>
                  <strong>Extraction Confidence:</strong>{' '}
                  {result.extracted_profile?.extraction_confidence}
                </p>

                <h4>Skills Extracted</h4>

                <div className="tag-list">
                  {result.extracted_profile?.skills?.map(
                    (skill, idx) => (
                      <span key={idx} className="skill-tag">
                        {skill}
                      </span>
                    )
                  )}
                </div>

                <h4>Projects & Experience</h4>

                {result.extracted_profile?.experience?.map(
                  (exp, idx) => (
                    <div key={idx} className="sub-item">

                      <strong>{exp.role}</strong>{' '}
                      ({exp.duration})

                      <ul>
                        {exp.key_highlights?.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>

                    </div>
                  )
                )}

                {result.extracted_profile?.projects?.map(
                  (proj, idx) => (
                    <div key={idx} className="sub-item">

                      <strong>{proj.name}</strong>{' '}
                      [{proj.tech_stack?.join(', ')}]

                      <p>{proj.outcome}</p>

                    </div>
                  )
                )}

              </div>

              <div className="card">
                <h3>JD Requirement Interpretation</h3>

                <p>
                  <strong>Role:</strong>{' '}
                  {result.jd_interpretation?.role_title}{' '}
                  ({result.jd_interpretation?.seniority_level})
                </p>

                <h4>Must-Have Requirements</h4>

                <ul>
                  {result.jd_interpretation?.must_have_requirements?.map(
                    (m, idx) => (
                      <li key={idx}>{m}</li>
                    )
                  )}
                </ul>

                <h4>Nice-to-Have Requirements</h4>

                <ul>
                  {result.jd_interpretation?.nice_to_have_requirements?.map(
                    (n, idx) => (
                      <li key={idx}>{n}</li>
                    )
                  )}
                </ul>

                <h4>Hard Constraints</h4>

                <ul>
                  {result.jd_interpretation?.hard_constraints?.map(
                    (c, idx) => (
                      <li key={idx}>{c}</li>
                    )
                  )}
                </ul>

                {result.jd_interpretation?.jd_ambiguities_or_missing_details?.length > 0 && (
                  <>
                    <h4>JD Ambiguities Flagged</h4>

                    <ul>
                      {result.jd_interpretation.jd_ambiguities_or_missing_details.map(
                        (a, idx) => (
                          <li key={idx}>{a}</li>
                        )
                      )}
                    </ul>
                  </>
                )}

              </div>
            </div>
          )}

          {/* INTERVIEW TAB */}
          {activeTab === 'interview' && (
            <div className="card">

              <h3>Targeted Verification Questions</h3>

              <p className="subtitle">
                Generated from specific resume claims, missing JD
                evidence, and potential trade-offs.
              </p>

              {result.interviewer_guidance?.map(
                (item, idx) => (
                  <div key={idx} className="interview-card">

                    <h4>
                      Q{idx + 1}. {item.question}
                    </h4>

                    <p>
                      <strong>Verifies:</strong>{' '}
                      {item.target_gap_or_claim}
                    </p>

                    <p className="strong-answer">
                      <strong>
                        What a Strong Answer Demonstrates:
                      </strong>{' '}
                      {item.what_strong_answer_demonstrates}
                    </p>

                  </div>
                )
              )}

            </div>
          )}

        </main>
      )}

    </div>
  );
}
