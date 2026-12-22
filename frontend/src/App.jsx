import { useState } from "react";
import { jsPDF } from "jspdf";
import "./App.css";

const API = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const DEMO = `Build an ecommerce website with user login,
product search, shopping cart and admin dashboard.

The budget is 50000 INR and deadline is 30 days.
The website must be mobile-friendly.
Include online payment, but exclude online payment
from the first version.`;

const SCOPE_DEMO = `Build an ecommerce website with user login,
product search, shopping cart, wishlist, product reviews
and live chat support.

The website must be mobile-friendly.
Exclude online payment and email notifications
from the first version.`;

async function api(path, body) {
  const response = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    throw new Error(
      "Backend unavailable. Please check the backend URL and deployment."
    );
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Backend request failed.");
  }

  return data;
}

export default function App() {
  const [request, setRequest] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [answers, setAnswers] = useState({});
  const [validation, setValidation] = useState({});
  const [brief, setBrief] = useState(null);
  const [updated, setUpdated] = useState("");
  const [scope, setScope] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const missing = analysis?.missing || [];
  const questions = analysis?.questions || [];

  const resolvedCount = missing.filter(
    (_, i) => validation[i]?.resolved
  ).length;

  const pendingCount = missing.length - resolvedCount;

  const originalScore = Number(analysis?.score || 0);

  const score = Math.min(
    100,
    originalScore +
      Math.round(
        missing.length
          ? 15 * resolvedCount / missing.length
          : 0
      )
  );

  function questionFor(i) {
    return questions[i] || `Please clarify: ${missing[i]}`;
  }

  function reset() {
    setRequest("");
    setAnalysis(null);
    setAnswers({});
    setValidation({});
    setBrief(null);
    setScope(null);
    setUpdated("");
    setError("");
  }

  async function analyze() {
    if (!request.trim()) {
      setError("Please enter a client request.");
      return;
    }

    setBusy("analyze");
    setError("");

    try {
      const data = await api("/api/analyze", {
        request
      });

      setAnalysis(data);
      setAnswers({});
      setValidation({});
      setBrief(null);
      setScope(null);
      setUpdated("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  function updateAnswer(i, value) {
    setAnswers(old => ({
      ...old,
      [i]: value
    }));

    setValidation(old => {
      const next = { ...old };
      delete next[i];
      return next;
    });

    setBrief(null);
  }

  async function validateAnswer(i) {
    if (!answers[i]?.trim()) {
      setError("Please enter an answer first.");
      return;
    }

    setBusy(`validate-${i}`);
    setError("");

    try {
      const result = await api(
        "/api/validate-clarification",
        {
          request,
          question: questionFor(i),
          answer: answers[i],
          missingDetail: missing[i]
        }
      );

      setValidation(old => ({
        ...old,
        [i]: result
      }));

      setBrief(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  async function generateBrief() {
    setBusy("brief");
    setError("");

    try {
      const validAnswers = {};

      missing.forEach((detail, i) => {
        if (validation[i]?.resolved) {
          validAnswers[questionFor(i)] = answers[i];
        }
      });

      const data = await api("/api/generate-brief", {
        request,
        analysis,
        answers: validAnswers,
        resolutions: {},
        missingStatus: missing.map((detail, i) => ({
          detail,
          resolved: Boolean(validation[i]?.resolved)
        }))
      });

      setBrief(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  async function compareScope() {
    if (!updated.trim()) {
      setError("Enter the revised client request.");
      return;
    }

    setBusy("scope");
    setError("");

    try {
      const data = await api("/api/compare-scope", {
        original: request,
        updated
      });

      setScope(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  function downloadPDF() {
    if (!brief) return;

    const doc = new jsPDF();
    let y = 18;

    function write(value, heading = false) {
      const content = String(value || "Not specified");

      doc.setFont(
        "helvetica",
        heading ? "bold" : "normal"
      );

      doc.setFontSize(heading ? 14 : 10);

      const lines = doc.splitTextToSize(content, 175);

      lines.forEach(line => {
        if (y > 275) {
          doc.addPage();
          y = 18;
        }

        doc.text(line, 17, y);
        y += 6;
      });

      y += 3;
    }

    write("BriefReady - Project Brief", true);
    write(brief.title, true);
    write("Overview", true);
    write(brief.overview);

    [
      ["Requirements", brief.requirements],
      ["Excluded Features", brief.excluded],
      ["Risks", brief.risks],
      ["Deliverables", brief.deliverables]
    ].forEach(([label, values]) => {
      write(label, true);

      (values || []).forEach(item => {
        write(`- ${item}`);
      });
    });

    write("Project Details", true);
    write(`Budget: ${brief.budget}`);
    write(`Timeline: ${brief.timeline}`);
    write(`Target Users: ${brief.targetUsers}`);

    write("Client Clarifications", true);

    missing.forEach((detail, i) => {
      if (validation[i]?.resolved) {
        write(`${questionFor(i)}: ${answers[i]}`);
      }
    });

    const plan = brief.executionPlan;

    if (plan) {
      write("Development Plan", true);
      write("Technology Stack", true);
      write((plan.techStack || []).join(", "));

      (plan.tasks || []).forEach((task, i) => {
        write(`Task ${i + 1}: ${task.task}`, true);
        write(`Priority: ${task.priority}`);
        write(`Estimated duration: ${task.duration}`);
        write(task.description);
      });

      write("Milestones", true);

      (plan.milestones || []).forEach(m => {
        write(`${m.phase} - ${m.duration}`, true);
        write(m.outcome);
      });

      write("Risk Mitigation", true);

      (plan.riskMitigation || []).forEach(r => {
        write(`${r.risk} (${r.severity})`, true);
        write(r.mitigation);
      });
    }

    doc.save("BriefReady-Project-Brief.pdf");
  }

  function items(title, values) {
    return (
      <div className="br-card">
        <h3>{title}</h3>

        {values?.length ? (
          <ul>
            {values.map((v, i) => (
              <li key={i}>{v}</li>
            ))}
          </ul>
        ) : (
          <p className="br-muted">None detected.</p>
        )}
      </div>
    );
  }

  const locked = Boolean(busy);

  return (
    <div className="br-app">
      <header className="br-header">
        <div>
          <strong>◈ BriefReady</strong>
          <span> AI Workspace</span>
        </div>

        <div className="br-pill">
          Request Analyzer
        </div>
      </header>

      <main className="br-main">
        <div className="br-eyebrow">
          ✦ REQUIREMENTS WORKSPACE
        </div>

        <h1>Project Request Analyzer</h1>

        <p className="br-muted">
          From vague client requests to actionable project briefs.
        </p>

        {error && (
          <div className="br-error">{error}</div>
        )}

        <section className="br-card">
          <div className="br-eyebrow">01 / INPUT</div>
          <h2>Client Request</h2>

          <textarea
            rows={7}
            value={request}
            disabled={locked}
            placeholder="Enter your client project request..."
            onChange={e => {
              setRequest(e.target.value);
              setAnalysis(null);
              setBrief(null);
              setScope(null);
              setAnswers({});
              setValidation({});
              setError("");
            }}
          />

          <div className="br-actions">
            <button
              disabled={locked}
              onClick={() => {
                reset();
                setRequest(DEMO);
              }}
            >
              Load Demo
            </button>

            <button
              className="br-primary"
              disabled={locked}
              onClick={analyze}
            >
              {busy === "analyze"
                ? "Analyzing..."
                : "✦ Analyze Request"}
            </button>

            <button disabled={locked} onClick={reset}>
              Reset
            </button>
          </div>
        </section>

        {analysis && (
          <>
            <section className="br-card">
              <div className="br-eyebrow">
                02 / ANALYSIS
              </div>

              <h2>Project Readiness</h2>

              <p className="br-muted">
                Estimated coverage with AI-validated
                clarifications.
              </p>

              <div className="br-score">{score}%</div>

              <p>
                Original: {originalScore}% → Current: {score}%
              </p>

              <div className="br-progress">
                <div style={{ width: `${score}%` }} />
              </div>

              <div className="br-stats">
                <div>
                  <strong>
                    {analysis.requirements?.length || 0}
                  </strong>
                  Requirements
                </div>

                <div>
                  <strong>
                    {analysis.contradictions?.length || 0}
                  </strong>
                  Conflicts
                </div>

                <div>
                  <strong>{pendingCount}</strong>
                  Pending details
                </div>
              </div>
            </section>

            <section className="br-card">
              <div className="br-eyebrow">
                PROJECT HEALTH
              </div>

              <h2>Risk Indicator</h2>

              <h3>
                {analysis.contradictions?.length
                  ? "High Risk"
                  : pendingCount > 0
                  ? "Medium Risk"
                  : "Low Risk"}
              </h3>

              <p className="br-muted">
                Preliminary indicator, not a delivery guarantee.
              </p>
            </section>

            <section className="br-card">
              <h2>✓ Detected Requirements</h2>

              {(analysis.requirements || []).map((r, i) => (
                <div className="br-item" key={i}>
                  <strong>{r.name}</strong>
                  <p className="br-muted">
                    Evidence: {r.evidence}
                  </p>
                </div>
              ))}
            </section>

            {items("Excluded Features", analysis.excluded)}
            {items("⚠ Contradictions", analysis.contradictions)}

            <section className="br-card">
              <div className="br-eyebrow">
                INFORMATION TRACKER
              </div>

              <h2>Missing Information</h2>

              <p>
                {resolvedCount} / {missing.length} resolved
              </p>

              {missing.map((detail, i) => (
                <div className="br-item" key={i}>
                  <h3>{detail}</h3>
                  <p>{questionFor(i)}</p>

                  <textarea
                    rows={3}
                    value={answers[i] || ""}
                    disabled={locked}
                    placeholder="Enter client clarification..."
                    onChange={e =>
                      updateAnswer(i, e.target.value)
                    }
                  />

                  <div className="br-actions">
                    <button
                      className="br-primary"
                      disabled={locked}
                      onClick={() => validateAnswer(i)}
                    >
                      {busy === `validate-${i}`
                        ? "Validating..."
                        : "✦ Validate Answer"}
                    </button>
                  </div>

                  {validation[i] && (
                    <div
                      className={
                        validation[i].resolved
                          ? "br-success"
                          : "br-warning"
                      }
                    >
                      <strong>
                        {validation[i].resolved
                          ? "✓ Resolved"
                          : `⚠ ${validation[i].status}`}
                      </strong>

                      <p>{validation[i].feedback}</p>

                      {!validation[i].resolved &&
                        validation[i].followUp && (
                          <p>
                            Follow-up: {validation[i].followUp}
                          </p>
                        )}
                    </div>
                  )}
                </div>
              ))}

              <button
                className="br-primary"
                disabled={locked}
                onClick={generateBrief}
              >
                {busy === "brief"
                  ? "Generating..."
                  : "✦ Generate Project Brief"}
              </button>
            </section>

            <section className="br-card">
              <div className="br-eyebrow">
                SCOPE INTELLIGENCE
              </div>

              <h2>Scope Change Detector</h2>

              <p className="br-muted">
                Compare original and revised client requests.
              </p>

              <h3>Original Client Request</h3>
              <pre className="br-pre">{request}</pre>

              <h3>Revised Client Request</h3>

              <textarea
                rows={5}
                value={updated}
                disabled={locked}
                placeholder="Enter revised request..."
                onChange={e => {
                  setUpdated(e.target.value);
                  setScope(null);
                }}
              />

              <div className="br-actions">
                <button
                  disabled={locked}
                  onClick={() => {
                    setUpdated(SCOPE_DEMO);
                    setScope(null);
                  }}
                >
                  Load Scope Demo
                </button>

                <button
                  className="br-primary"
                  disabled={locked}
                  onClick={compareScope}
                >
                  {busy === "scope"
                    ? "Comparing..."
                    : "Compare Scope"}
                </button>
              </div>

              {scope && (
                <>
                  <h3>Scope Change Report</h3>
                  <p>Estimated Risk: {scope.risk}</p>

                  {items("Added Requirements", scope.added)}
                  {items("Removed Requirements", scope.removed)}
                  {items("Modified Requirements", scope.modified)}
                  {items("Unchanged Requirements", scope.unchanged)}

                  <h3>Potential Impact</h3>
                  <p>{scope.impact}</p>
                </>
              )}
            </section>
          </>
        )}

        {brief && (
          <>
            <section className="br-card">
              <div className="br-eyebrow">
                04 / PROJECT BRIEF
              </div>

              <h2>{brief.title}</h2>
              <p>{brief.overview}</p>

              {items("Requirements", brief.requirements)}
              {items("Excluded Features", brief.excluded)}
              {items("Risks", brief.risks)}
              {items("Deliverables", brief.deliverables)}

              <h3>Project Details</h3>
              <p>Budget: {brief.budget}</p>
              <p>Timeline: {brief.timeline}</p>
              <p>Target Users: {brief.targetUsers}</p>

              <h3>Validated Client Clarifications</h3>

              {missing.map((detail, i) => (
                validation[i]?.resolved && (
                  <div className="br-item" key={i}>
                    <strong>{questionFor(i)}</strong>
                    <p>{answers[i]}</p>
                  </div>
                )
              ))}
            </section>

            {brief.executionPlan && (
              <section className="br-card">
                <div className="br-eyebrow">
                  05 / AI EXECUTION PLAN
                </div>

                <h2>Intelligent Development Planner</h2>

                {items(
                  "Recommended Technology Stack",
                  brief.executionPlan.techStack
                )}

                <h3>Development Tasks</h3>

                {(brief.executionPlan.tasks || []).map((t, i) => (
                  <div className="br-item" key={i}>
                    <div className="br-eyebrow">
                      TASK {i + 1}
                    </div>

                    <h3>{t.task}</h3>
                    <p>Priority: {t.priority}</p>
                    <p>Estimated duration: {t.duration}</p>
                    <p>{t.description}</p>
                  </div>
                ))}

                <h3>Project Milestones</h3>

                {(brief.executionPlan.milestones || []).map((m, i) => (
                  <div className="br-item" key={i}>
                    <h3>{m.phase}</h3>
                    <p>Estimated duration: {m.duration}</p>
                    <p>{m.outcome}</p>
                  </div>
                ))}

                <h3>Risk Mitigation</h3>

                {(brief.executionPlan.riskMitigation || []).map((r, i) => (
                  <div className="br-item" key={i}>
                    <h3>{r.risk}</h3>
                    <p>Severity: {r.severity}</p>
                    <p>{r.mitigation}</p>
                  </div>
                ))}

                <p className="br-muted">
                  AI-generated estimates should be validated
                  before implementation.
                </p>
              </section>
            )}

            <button
              className="br-primary"
              onClick={downloadPDF}
            >
              ↓ Download Project PDF
            </button>
          </>
        )}
      </main>
    </div>
  );
}