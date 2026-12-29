
import { useState } from "react";
import { jsPDF } from "jspdf";
import Workspace from "./Workspace";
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

const MODULES = [
  { id: "analyzer", icon: "◈", name: "Request Analyzer" },
  { id: "workspace", icon: "▤", name: "Cloud Workspace" },
  { id: "brief", icon: "▣", name: "Project Brief" },
  { id: "plan", icon: "☷", name: "Execution Plan" },
  { id: "scope", icon: "⇄", name: "Scope Detector" },
  { id: "trace", icon: "⌘", name: "Traceability" },
  { id: "impact", icon: "◎", name: "Impact Simulator" }
];

async function api(path, body) {
  const response = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  const contentType =
    response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    throw new Error(
      "Backend unavailable. Check backend URL."
    );
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Backend request failed."
    );
  }

  return data;
}

export default function App() {
  const [page, setPage] = useState("analyzer");
  const [menuOpen, setMenuOpen] = useState(false);

  const [request, setRequest] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [answers, setAnswers] = useState({});
  const [validation, setValidation] = useState({});
  const [brief, setBrief] = useState(null);
  const [updated, setUpdated] = useState("");
  const [scope, setScope] = useState(null);
  const [trace, setTrace] = useState(null);
  const [change, setChange] = useState("");
  const [impact, setImpact] = useState(null);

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
    originalScore + Math.round(
      missing.length
        ? 15 * resolvedCount / missing.length
        : 0
    )
  );

  const locked = Boolean(busy);

  const currentModule =
    MODULES.find(m => m.id === page) || MODULES[0];

  const workspaceSnapshot = {
    request,
    analysis,
    answers,
    validation,
    brief,
    updated,
    scope,
    trace,
    change,
    impact
  };

  function navigate(id) {
    setPage(id);
    setMenuOpen(false);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function restoreWorkspace(snapshot) {
    if (!snapshot) return;

    setRequest(snapshot.request || "");
    setAnalysis(snapshot.analysis || null);
    setAnswers(snapshot.answers || {});
    setValidation(snapshot.validation || {});
    setBrief(snapshot.brief || null);
    setUpdated(snapshot.updated || "");
    setScope(snapshot.scope || null);
    setTrace(snapshot.trace || null);
    setChange(snapshot.change || "");
    setImpact(snapshot.impact || null);
    setError("");
  }

  function clearIntelligence() {
    setTrace(null);
    setChange("");
    setImpact(null);
  }

  function questionFor(i) {
    return questions[i] ||
      `Please clarify: ${missing[i]}`;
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
    clearIntelligence();
  }

  function updateRequest(value) {
    reset();
    setRequest(value);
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
      clearIntelligence();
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
    clearIntelligence();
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
      clearIntelligence();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  function validAnswers() {
    const result = {};

    missing.forEach((detail, i) => {
      if (validation[i]?.resolved) {
        result[questionFor(i)] = answers[i];
      }
    });

    return result;
  }

  async function generateBrief() {
    setBusy("brief");
    setError("");

    try {
      const data = await api(
        "/api/generate-brief",
        {
          request,
          analysis,
          answers: validAnswers(),
          resolutions: {},
          missingStatus: missing.map(
            (detail, i) => ({
              detail,
              resolved: Boolean(
                validation[i]?.resolved
              )
            })
          )
        }
      );

      setBrief(data);
      clearIntelligence();
      navigate("brief");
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
      const data = await api(
        "/api/compare-scope",
        {
          original: request,
          updated
        }
      );

      setScope(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  async function generateTrace() {
    const requirements =
      analysis?.requirements || [];

    const tasks =
      brief?.executionPlan?.tasks || [];

    if (!requirements.length || !tasks.length) {
      setError(
        "Generate requirements and execution plan first."
      );
      return;
    }

    setBusy("trace");
    setError("");

    try {
      const data = await api(
        "/api/traceability",
        {
          requirements,
          tasks,
          request,
          answers: validAnswers(),
          projectContext: { brief, analysis }
        }
      );

      setTrace(data);
      setImpact(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  async function simulateImpact() {
    if (!change.trim()) {
      setError("Enter a proposed requirement change.");
      return;
    }

    if (!trace) {
      setError("Generate traceability matrix first.");
      return;
    }

    setBusy("impact");
    setError("");

    try {
      const data = await api(
        "/api/simulate-impact",
        {
          change,
          requirements: trace.requirements,
          tasks: trace.tasks,
          mappings: trace.mappings,
          request,
          answers: validAnswers(),
          resolutions: {},
          projectContext: { brief, analysis }
        }
      );

      setImpact(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  function findTask(id) {
    return trace?.tasks?.find(
      task => task.id === id
    );
  }

  function findRequirement(id) {
    return trace?.requirements?.find(
      req => req.id === id
    );
  }

  function downloadPDF() {
    if (!brief) return;

    const doc = new jsPDF();
    let y = 18;

    function write(value, heading = false) {
      const content = String(
        value ?? "Not specified"
      );

      doc.setFont(
        "helvetica",
        heading ? "bold" : "normal"
      );

      doc.setFontSize(heading ? 14 : 10);

      const lines =
        doc.splitTextToSize(content, 175);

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
    
     write("Future Scope", true);

if (brief.futureScope?.length) {
  brief.futureScope.forEach(item => {
    write(`- ${item}`);
  });
} else {
  write("No future scope specified.");
}
    write("Project Details", true);
    write(`Budget: ${brief.budget}`);
    write(`Timeline: ${brief.timeline}`);
    write(`Target Users: ${brief.targetUsers}`);

    write("Client Clarifications", true);

    missing.forEach((detail, i) => {
      if (validation[i]?.resolved) {
        write(
          `${questionFor(i)}: ${answers[i]}`
        );
      }
    });

    const plan = brief.executionPlan;

    if (plan) {
      write("Development Plan", true);
      write("Technology Stack", true);
      write((plan.techStack || []).join(", "));

      (plan.tasks || []).forEach((task, i) => {
        write(
          `${task.id || `Task ${i + 1}`}: ${task.task}`,
          true
        );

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

    if (trace) {
      write("Requirement Traceability", true);
      write(`In-scope coverage: ${trace.coverage}%`);
      write(`Covered: ${trace.covered}`);
      write(`Deferred: ${trace.deferred ?? 0}`);

      const uncovered = Array.isArray(trace.uncovered)
        ? trace.uncovered.length
        : Number(trace.uncovered || 0);

      write(`Uncovered: ${uncovered}`);
      write(`Total: ${trace.total}`);

      (trace.mappings || []).forEach(m => {
        write(
          `${m.requirementId}: ${m.requirementName}`,
          true
        );

        write(
          `Mapped tasks: ${
            (m.taskIds || []).join(", ") ||
            m.status ||
            "Uncovered"
          }`
        );

        write(`Status: ${m.status || "Unknown"}`);
        write(m.rationale);
      });
    }

    if (impact) {
      write("Impact Simulation", true);
      write(`Proposed change: ${change}`);
      write(impact.changeSummary);
      write(`Risk: ${impact.risk}`);

      write(
  `Estimated additional effort: ${
    impact.estimatedAdditionalDays
  } person-days`
);

      write(impact.estimateExplanation);
      write("Additional Cost Estimate", true);
write(
  impact.estimatedAdditionalCost ||
  "Not specified; team rate required."
);

write("Timeline Impact", true);
write(
  impact.estimatedTimeline ||
  "Not specified; depends on staffing."
);
      (impact.affectedTasks || []).forEach(t => {
        write(`${t.taskId}`, true);
        write(`Reason: ${t.reason}`);
        write(`Action: ${t.action}`);
      });

      write("Recommendations", true);

      (impact.recommendations || []).forEach(r => {
        write(`- ${r}`);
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
          <p className="br-muted">
            None detected.
          </p>
        )}
      </div>
    );
  }

  function prerequisite(text, target, label) {
    return (
      <section className="br-card">
        <div className="br-eyebrow">
          WORKSPACE STATUS
        </div>

        <h2>Complete the previous step</h2>
        <p className="br-muted">{text}</p>

        <button
          className="br-primary"
          disabled={locked}
          onClick={() => navigate(target)}
        >
          {label} →
        </button>
      </section>
    );
  }

  return (
    <div className="br-app br-shell">

      {/* MOBILE HEADER */}

      <header className="br-mobile-header">
        <button
          className="br-menu-toggle"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          ☰
        </button>

        <strong>◈ BriefReady</strong>
      </header>

      {menuOpen && (
        <button
          className="br-sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`br-sidebar ${
          menuOpen ? "is-open" : ""
        }`}
      >
        <div className="br-brand">
          <div className="br-brand-icon">◈</div>

          <div>
            <strong>BriefReady</strong>
            <span>AI Workspace</span>
          </div>
        </div>

        <div className="br-nav-label">
          WORKSPACE MODULES
        </div>

        <nav className="br-nav">
          {MODULES.map(module => (
            <button
              key={module.id}
              className={`br-nav-link ${
                page === module.id ? "active" : ""
              }`}
              aria-current={
                page === module.id ? "page" : undefined
              }
              disabled={locked}
              onClick={() => navigate(module.id)}
            >
              <span className="br-nav-icon">
                {module.icon}
              </span>

              <span>{module.name}</span>
            </button>
          ))}
        </nav>

        <div className="br-sidebar-footer">
          <span className="br-status-dot" />
          <span>Round 3 Workspace</span>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}

      <main className="br-main br-content">

        <header className="br-page-header">
          <div className="br-eyebrow">
            BRIEFREADY / AI WORKSPACE
          </div>

          <h1>{currentModule.name}</h1>

          <p className="br-muted">
            Intelligent requirements and project
            planning workspace.
          </p>
        </header>

        {error && (
          <div className="br-error" role="alert">
            {error}
          </div>
        )}

        {/* 1. REQUEST ANALYZER */}

        {page === "analyzer" && (
          <>
            <section className="br-card">
              <div className="br-eyebrow">
                01 / CLIENT INPUT
              </div>

              <h2>Project Request Analyzer</h2>

              <textarea
                rows={7}
                value={request}
                disabled={locked}
                placeholder="Enter your client project request..."
                onChange={e =>
                  updateRequest(e.target.value)
                }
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

                <button
                  disabled={locked}
                  onClick={reset}
                >
                  Reset
                </button>
              </div>
            </section>

            {analysis && (
              <>
                <section className="br-card">
                  <div className="br-eyebrow">
                    PROJECT READINESS
                  </div>

                  <h2>Readiness Score</h2>

                  <div className="br-score">
                    {score}%
                  </div>

                  <p className="br-muted">
                    Original: {originalScore}% →
                    Current: {score}%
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
                      Pending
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
                    Preliminary indicator, not a
                    delivery guarantee.
                  </p>
                </section>

                <section className="br-card">
                  <h2>✓ Detected Requirements</h2>

                  {(analysis.requirements || []).map(
                    (r, i) => (
                      <div
                        className="br-item"
                        key={r.id || i}
                      >
                        <div className="br-eyebrow">
                          {r.id ||
                            `REQ-${String(i + 1).padStart(3, "0")}`}
                        </div>

                        <strong>{r.name}</strong>

                        <p className="br-muted">
                          Evidence: {r.evidence}
                        </p>
                      </div>
                    )
                  )}
                </section>

                {items(
                  "Excluded Features",
                  analysis.excluded
                )}

                {items(
                  "⚠ Contradictions",
                  analysis.contradictions
                )}

                <section className="br-card">
                  <div className="br-eyebrow">
                    INFORMATION TRACKER
                  </div>

                  <h2>Missing Information</h2>

                  <p>
                    {resolvedCount} / {missing.length}
                    {" "}resolved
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
                                Follow-up:{" "}
                                {validation[i].followUp}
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
              </>
            )}
          </>
        )}

        {/* 2. CLOUD WORKSPACE */}

        <div hidden={page !== "workspace"}>
          <Workspace
            snapshot={workspaceSnapshot}
            onRestore={snapshot => {
              restoreWorkspace(snapshot);
              navigate("analyzer");
            }}
            locked={locked}
          />
        </div>

        {/* 3. PROJECT BRIEF */}

        {page === "brief" && (
          brief ? (
            <section className="br-card">
              <div className="br-eyebrow">
                PROJECT BRIEF
              </div>

              <h2>{brief.title}</h2>
              <p>{brief.overview}</p>

              {items("Requirements", brief.requirements)}
              {items("Excluded Features", brief.excluded)} 
              {items("Future Scope", brief.futureScope)}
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

              <div className="br-actions">
                <button
                  className="br-primary"
                  disabled={locked}
                  onClick={downloadPDF}
                >
                  ↓ Download Project PDF
                </button>

                <button
                  disabled={locked}
                  onClick={() => navigate("plan")}
                >
                  View Execution Plan →
                </button>
              </div>
            </section>
          ) : prerequisite(
            "Analyze a request and generate a project brief first.",
            "analyzer",
            "Open Request Analyzer"
          )
        )}

        {/* 4. EXECUTION PLAN */}

        {page === "plan" && (
          brief?.executionPlan ? (
            <section className="br-card">
              <div className="br-eyebrow">
                AI EXECUTION PLAN
              </div>

              <h2>Intelligent Development Planner</h2>

              {items(
                "Recommended Technology Stack",
                brief.executionPlan.techStack
              )}

              <h3>Development Tasks</h3>

              {(brief.executionPlan.tasks || []).map(
                (t, i) => (
                  <div className="br-item" key={t.id || i}>
                    <div className="br-eyebrow">
                      {t.id ||
                        `TASK-${String(i + 1).padStart(3, "0")}`}
                    </div>

                    <h3>{t.task}</h3>
                    <p>Priority: {t.priority}</p>
                    <p>Estimated duration: {t.duration}</p>
                    <p>{t.description}</p>
                  </div>
                )
              )}

              <h3>Project Milestones</h3>

              {(brief.executionPlan.milestones || []).map(
                (m, i) => (
                  <div className="br-item" key={i}>
                    <h3>{m.phase}</h3>
                    <p>Estimated duration: {m.duration}</p>
                    <p>{m.outcome}</p>
                  </div>
                )
              )}

              <h3>Risk Mitigation</h3>

              {(brief.executionPlan.riskMitigation || []).map(
                (r, i) => (
                  <div className="br-item" key={i}>
                    <h3>{r.risk}</h3>
                    <p>Severity: {r.severity}</p>
                    <p>{r.mitigation}</p>
                  </div>
                )
              )}

              <p className="br-muted">
                AI-generated estimates should be
                validated before implementation.
              </p>

              <div className="br-actions">
                <button
                  className="br-primary"
                  disabled={locked}
                  onClick={() => navigate("trace")}
                >
                  Open Traceability →
                </button>
              </div>
            </section>
          ) : prerequisite(
            "Generate a project brief to access the execution plan.",
            "analyzer",
            "Open Request Analyzer"
          )
        )}

        {/* 5. SCOPE DETECTOR */}

        {page === "scope" && (
          analysis ? (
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
                  {items("Constraint Changes", scope.constraintChanges)}
                  <h3>Potential Impact</h3>
                  <p>{scope.impact}</p>
                </>
              )}
            </section>
          ) : prerequisite(
            "Analyze the original client request before comparing scope.",
            "analyzer",
            "Open Request Analyzer"
          )
        )}

        {/* 6. TRACEABILITY */}

        {page === "trace" && (
          brief ? (
            <section className="br-card">
              <div className="br-eyebrow">
                TRACEABILITY INTELLIGENCE
              </div>

              <h2>Requirement Traceability</h2>

              <p className="br-muted">
                Map requirements to development tasks
                and identify coverage gaps.
              </p>

              <button
                className="br-primary"
                disabled={locked}
                onClick={generateTrace}
              >
                {busy === "trace"
                  ? "Mapping Requirements..."
                  : "✦ Generate Traceability Matrix"}
              </button>

              {trace && (
                <>
                  <h3>In-Scope Requirement Coverage</h3>

                  <div className="br-score">
                    {trace.coverage}%
                  </div>

                  <div className="br-progress">
                    <div
                      style={{
                        width: `${trace.coverage}%`
                      }}
                    />
                  </div>

                  <div className="br-stats br-stats-four">
                    <div>
                      <strong>{trace.total}</strong>
                      Total
                    </div>

                    <div>
                      <strong>{trace.covered}</strong>
                      Covered
                    </div>

                    <div>
                      <strong>
                        {Array.isArray(trace.uncovered)
                          ? trace.uncovered.length
                          : trace.uncovered ?? 0}
                      </strong>
                      Uncovered
                    </div>

                    <div>
                      <strong>{trace.deferred ?? 0}</strong>
                      Deferred
                    </div>
                  </div>

                  <h3>Traceability Matrix</h3>

                  {(trace.mappings || []).map((m, i) => (
                    <div
                      className="br-item"
                      key={m.requirementId || i}
                    >
                      <div className="br-eyebrow">
                        {m.requirementId}
                      </div>

                      <h3>{m.requirementName}</h3>

                      <p>
                        {m.status === "Deferred"
                          ? "◷ Deferred (out of scope)"
                          : (m.taskIds || []).length
                          ? "✓ Covered"
                          : "⚠ Uncovered"}
                      </p>

                      <strong>Mapped Tasks</strong>

                      {(m.taskIds || []).length ? (
                        <ul>
                          {m.taskIds.map(id => (
                            <li key={id}>
                              {id} — {
                                findTask(id)?.task ||
                                "Development task"
                              }
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="br-muted">
                          {m.status === "Deferred"
                            ? "Deferred from this version."
                            : "No matching task identified."}
                        </p>
                      )}

                      <p className="br-muted">
                        Rationale: {m.rationale}
                      </p>
                    </div>
                  ))}

                  <div className="br-actions">
                    <button
                      className="br-primary"
                      disabled={locked}
                      onClick={() => navigate("impact")}
                    >
                      Open Impact Simulator →
                    </button>
                  </div>
                </>
              )}
            </section>
          ) : prerequisite(
            "Generate a project brief and execution plan first.",
            "analyzer",
            "Open Request Analyzer"
          )
        )}

        {/* 7. IMPACT SIMULATOR */}

        {page === "impact" && (
          trace ? (
            <section className="br-card">
              <div className="br-eyebrow">
                IMPACT SIMULATOR
              </div>

              <h2>Change Impact Simulator</h2>

              <p className="br-muted">
                Simulate a proposed change without
                modifying the original project.
              </p>

              <textarea
                rows={5}
                value={change}
                disabled={locked}
                placeholder="Example: Add online payment to the first version."
                onChange={e => {
                  setChange(e.target.value);
                  setImpact(null);
                }}
              />

              <div className="br-actions">
                <button
                  disabled={locked}
                  onClick={() => {
                    setChange(
                      "Add online payment integration to the first version of the ecommerce website."
                    );
                    setImpact(null);
                  }}
                >
                  Load Change Demo
                </button>

                <button
                  className="br-primary"
                  disabled={locked}
                  onClick={simulateImpact}
                >
                  {busy === "impact"
                    ? "Simulating..."
                    : "✦ Simulate Impact"}
                </button>
              </div>

              {impact && (
                <>
                  <h3>Impact Assessment</h3>

                  <div className="br-item">
                    <strong>Change Summary</strong>
                    <p>{impact.changeSummary}</p>
                  </div>

                  <div className="br-stats">
                    <div>
                      <strong>{impact.risk}</strong>
                      Risk
                    </div>

                    <div>
                      <strong>{impact.affectedTaskCount}</strong>
                      Affected Tasks
                    </div>

                    <div>
                      <strong>{impact.estimatedAdditionalDays}</strong>
                     Extra Effort (Person-days)
                    </div>
                  </div>

                  <h3>Affected Requirements</h3>

                  {(impact.affectedRequirementIds || []).map(
                    id => (
                      <div className="br-item" key={id}>
                        <strong>{id}</strong>

                        <p>
                          {findRequirement(id)?.name ||
                            "Requirement"}
                        </p>
                      </div>
                    )
                  )}

                  {!impact.affectedRequirementIds?.length && (
                    <p className="br-muted">
                      No existing requirements identified.
                    </p>
                  )}

                  <h3>Affected Development Tasks</h3>

                  {(impact.affectedTasks || []).map((t, i) => (
                    <div className="br-item" key={i}>
                      <div className="br-eyebrow">
                        {t.taskId}
                      </div>

                      <h3>
                        {findTask(t.taskId)?.task || t.taskId}
                      </h3>

                      <p>
                        <strong>Reason:</strong> {t.reason}
                      </p>

                      <p>
                        <strong>Action:</strong> {t.action}
                      </p>
                    </div>
                  ))}
                     
                   <div className="br-item">
  <h3>Estimated Additional Cost</h3>
  <p>
    {impact.estimatedAdditionalCost ||
      "Not specified; team rate required."}
  </p>
</div>

<div className="br-item">
  <h3>Estimated Timeline Impact</h3>
  <p>
    {impact.estimatedTimeline ||
      "Not specified; depends on staffing."}
  </p>
</div>

                  <h3>Effort Estimate</h3>
                  <p>{impact.estimateExplanation}</p>

                  <p className="br-muted">
                    Additional effort is an AI estimate,
                    not a guaranteed calendar delay.
                  </p>

                  {items(
                    "Recommendations",
                    impact.recommendations
                  )}
                </>
              )}
            </section>
          ) : prerequisite(
            "Generate the traceability matrix before simulating a change.",
            "trace",
            "Open Traceability"
          )
        )}

        {brief && page !== "brief" && page !== "workspace" && (
          <div className="br-actions br-export">
            <button
              className="br-primary"
              disabled={locked}
              onClick={downloadPDF}
            >
              ↓ Download Project PDF
            </button>
          </div>
        )}

      </main>
    </div>
  );
}
