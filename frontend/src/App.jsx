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
  const [request, setRequest] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [answers, setAnswers] = useState({});
  const [validation, setValidation] = useState({});
  const [brief, setBrief] = useState(null);
  const [updated, setUpdated] = useState("");
  const [scope, setScope] = useState(null);

  // NEW: Traceability and Impact Simulator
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

  const pendingCount =
    missing.length - resolvedCount;

  const originalScore =
    Number(analysis?.score || 0);

  const score = Math.min(
    100,
    originalScore +
      Math.round(
        missing.length
          ? 15 * resolvedCount / missing.length
          : 0
      )
  );

  const locked = Boolean(busy);

  // =========================
  // WORKSPACE SNAPSHOT
  // =========================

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
    return (
      questions[i] ||
      `Please clarify: ${missing[i]}`
    );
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

  // =========================
  // ANALYZE REQUEST
  // =========================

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

  // =========================
  // UPDATE CLARIFICATION
  // =========================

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

  // =========================
  // VALIDATE ANSWER
  // =========================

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

  // =========================
  // GENERATE PROJECT BRIEF
  // =========================

  async function generateBrief() {
    setBusy("brief");
    setError("");

    try {
      const validAnswers = {};

      missing.forEach((detail, i) => {
        if (validation[i]?.resolved) {
          validAnswers[questionFor(i)] =
            answers[i];
        }
      });

      const data = await api(
        "/api/generate-brief",
        {
          request,
          analysis,
          answers: validAnswers,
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

    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  // =========================
  // SCOPE CHANGE DETECTOR
  // =========================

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

  // =========================
  // NEW: TRACEABILITY MATRIX
  // =========================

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
          answers: Object.fromEntries(
            missing.flatMap((detail, i) =>
              validation[i]?.resolved ? [[questionFor(i), answers[i]]] : []
            )
          ),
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

  // =========================
  // NEW: IMPACT SIMULATOR
  // =========================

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
          answers: Object.fromEntries(
            missing.flatMap((detail, i) =>
              validation[i]?.resolved ? [[questionFor(i), answers[i]]] : []
            )
          ),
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

  // =========================
  // PDF EXPORT
  // =========================

  function downloadPDF() {
    if (!brief) return;

    const doc = new jsPDF();
    let y = 18;

    function write(value, heading = false) {
      const content =
        String(value || "Not specified");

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
        write(
          `${m.phase} - ${m.duration}`,
          true
        );

        write(m.outcome);
      });

      write("Risk Mitigation", true);

      (plan.riskMitigation || []).forEach(r => {
        write(
          `${r.risk} (${r.severity})`,
          true
        );

        write(r.mitigation);
      });
    }

    // NEW: Traceability PDF
    if (trace) {
      write("Requirement Traceability", true);
      write(`In-scope coverage: ${trace.coverage}%`);
      write(`Covered: ${trace.covered}`);
      write(`Deferred: ${trace.deferred ?? 0}`);
      write(`Uncovered: ${trace.uncovered?.length || 0}`);
      write(`Total: ${trace.total}`);

      (trace.mappings || []).forEach(m => {
        write(
          `${m.requirementId}: ${m.requirementName}`,
          true
        );

        write(
          `Mapped tasks: ${
            (m.taskIds || []).join(", ") || m.status || "Uncovered"
          }`
        );

        write(`Status: ${m.status || ((m.taskIds || []).length ? "Covered" : "Uncovered")}`);
        write(m.rationale);
      });
    }

    // NEW: Impact simulation PDF
    if (impact) {
      write("Impact Simulation", true);
      write(`Proposed change: ${change}`);
      write(impact.changeSummary);
      write(`Risk: ${impact.risk}`);

      write(
        `Estimated additional effort: ${
          impact.estimatedAdditionalDays
        } days`
      );

      write(impact.estimateExplanation);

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

  // =========================
  // REUSABLE ITEMS
  // =========================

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

  // =========================
  // MAIN INTERFACE
  // =========================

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
          From vague client requests to actionable
          project briefs.
        </p>

        {error && (
          <div className="br-error" role="alert">
            {error}
          </div>
        )}

        {/* CLIENT INPUT */}

        <section className="br-card">
          <div className="br-eyebrow">
            01 / INPUT
          </div>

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
              setUpdated("");
              setAnswers({});
              setValidation({});
              setError("");
              clearIntelligence();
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

            <button
              disabled={locked}
              onClick={reset}
            >
              Reset
            </button>
          </div>
        </section>

        {/* WORKSPACE INTEGRATION */}

        {analysis && !locked && (
          <Workspace
            snapshot={workspaceSnapshot}
            onRestore={restoreWorkspace}
          />
        )}

        {/* ANALYSIS RESULTS */}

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

              <div className="br-score">
                {score}%
              </div>

              <p>
                Original: {originalScore}% →
                Current: {score}%
              </p>

              <div className="br-progress">
                <div
                  style={{
                    width: `${score}%`
                  }}
                />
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

            {/* PROJECT HEALTH */}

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
                Preliminary indicator, not a delivery
                guarantee.
              </p>
            </section>

            {/* REQUIREMENTS */}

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

            {/* INFORMATION TRACKER */}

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
                <div
                  className="br-item"
                  key={i}
                >
                  <h3>{detail}</h3>
                  <p>{questionFor(i)}</p>

                  <textarea
                    rows={3}
                    value={answers[i] || ""}
                    disabled={locked}
                    placeholder="Enter client clarification..."
                    onChange={e =>
                      updateAnswer(
                        i,
                        e.target.value
                      )
                    }
                  />

                  <div className="br-actions">
                    <button
                      className="br-primary"
                      disabled={locked}
                      onClick={() =>
                        validateAnswer(i)
                      }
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

                      <p>
                        {validation[i].feedback}
                      </p>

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

            {/* SCOPE INTELLIGENCE */}

            <section className="br-card">
              <div className="br-eyebrow">
                SCOPE INTELLIGENCE
              </div>

              <h2>Scope Change Detector</h2>

              <p className="br-muted">
                Compare original and revised
                client requests.
              </p>

              <h3>Original Client Request</h3>

              <pre className="br-pre">
                {request}
              </pre>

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

                  <p>
                    Estimated Risk: {scope.risk}
                  </p>

                  {items(
                    "Added Requirements",
                    scope.added
                  )}

                  {items(
                    "Removed Requirements",
                    scope.removed
                  )}

                  {items(
                    "Modified Requirements",
                    scope.modified
                  )}

                  {items(
                    "Unchanged Requirements",
                    scope.unchanged
                  )}

                  <h3>Potential Impact</h3>

                  <p>{scope.impact}</p>
                </>
              )}
            </section>
          </>
        )}

        {/* PROJECT BRIEF */}

        {brief && (
          <>
            <section className="br-card">
              <div className="br-eyebrow">
                04 / PROJECT BRIEF
              </div>

              <h2>{brief.title}</h2>
              <p>{brief.overview}</p>

              {items(
                "Requirements",
                brief.requirements
              )}

              {items(
                "Excluded Features",
                brief.excluded
              )}

              {items(
                "Risks",
                brief.risks
              )}

              {items(
                "Deliverables",
                brief.deliverables
              )}

              <h3>Project Details</h3>

              <p>Budget: {brief.budget}</p>
              <p>Timeline: {brief.timeline}</p>
              <p>Target Users: {brief.targetUsers}</p>

              <h3>
                Validated Client Clarifications
              </h3>

              {missing.map((detail, i) => (
                validation[i]?.resolved && (
                  <div
                    className="br-item"
                    key={i}
                  >
                    <strong>
                      {questionFor(i)}
                    </strong>

                    <p>{answers[i]}</p>
                  </div>
                )
              ))}
            </section>

            {/* AI EXECUTION PLAN */}

            {brief.executionPlan && (
              <section className="br-card">
                <div className="br-eyebrow">
                  05 / AI EXECUTION PLAN
                </div>

                <h2>
                  Intelligent Development Planner
                </h2>

                {items(
                  "Recommended Technology Stack",
                  brief.executionPlan.techStack
                )}

                <h3>Development Tasks</h3>

                {(brief.executionPlan.tasks || []).map(
                  (t, i) => (
                    <div
                      className="br-item"
                      key={t.id || i}
                    >
                      <div className="br-eyebrow">
                        {t.id ||
                          `TASK-${String(i + 1).padStart(3, "0")}`}
                      </div>

                      <h3>{t.task}</h3>

                      <p>
                        Priority: {t.priority}
                      </p>

                      <p>
                        Estimated duration: {t.duration}
                      </p>

                      <p>{t.description}</p>
                    </div>
                  )
                )}

                <h3>Project Milestones</h3>

                {(brief.executionPlan.milestones || []).map(
                  (m, i) => (
                    <div
                      className="br-item"
                      key={i}
                    >
                      <h3>{m.phase}</h3>

                      <p>
                        Estimated duration: {m.duration}
                      </p>

                      <p>{m.outcome}</p>
                    </div>
                  )
                )}

                <h3>Risk Mitigation</h3>

                {(brief.executionPlan.riskMitigation || []).map(
                  (r, i) => (
                    <div
                      className="br-item"
                      key={i}
                    >
                      <h3>{r.risk}</h3>

                      <p>
                        Severity: {r.severity}
                      </p>

                      <p>{r.mitigation}</p>
                    </div>
                  )
                )}

                <p className="br-muted">
                  AI-generated estimates should be
                  validated before implementation.
                </p>
              </section>
            )}

            {/* NEW: TRACEABILITY MATRIX */}

            <section className="br-card">
              <div className="br-eyebrow">
                06 / TRACEABILITY INTELLIGENCE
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

                  <div className="br-stats">
                    <div>
                      <strong>{trace.total}</strong>
                      Total
                    </div>

                    <div>
                      <strong>{trace.covered}</strong>
                      Covered
                    </div>

                    <div>
                      <strong>{trace.uncovered?.length || 0}</strong>
                      Uncovered
                    </div>
                    <div>
                      <strong>{trace.deferred ?? 0}</strong>
                      Deferred
                    </div>
                  </div>

                  <h3>Traceability Matrix</h3>

                  {(trace.mappings || []).map(
                    (m, i) => (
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
                    )
                  )}
                </>
              )}
            </section>

            {/* NEW: IMPACT SIMULATOR */}

            {trace && (
              <section className="br-card">
                <div className="br-eyebrow">
                  07 / IMPACT SIMULATOR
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
                  placeholder="Example: Add online payment using Razorpay to the first version."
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
                        <strong>
                          {impact.affectedTaskCount}
                        </strong>
                        Affected Tasks
                      </div>

                      <div>
                        <strong>
                          {impact.estimatedAdditionalDays}
                        </strong>
                        Extra Effort Days
                      </div>
                    </div>

                    <h3>Affected Requirements</h3>

                    {(impact.affectedRequirementIds || []).map(
                      id => (
                        <div
                          className="br-item"
                          key={id}
                        >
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

                    {(impact.affectedTasks || []).map(
                      (t, i) => (
                        <div
                          className="br-item"
                          key={i}
                        >
                          <div className="br-eyebrow">
                            {t.taskId}
                          </div>

                          <h3>
                            {findTask(t.taskId)?.task ||
                              t.taskId}
                          </h3>

                          <p>
                            <strong>Reason:</strong>{" "}
                            {t.reason}
                          </p>

                          <p>
                            <strong>Action:</strong>{" "}
                            {t.action}
                          </p>
                        </div>
                      )
                    )}

                    <h3>Effort Estimate</h3>

                    <p>
                      {impact.estimateExplanation}
                    </p>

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
            )}

            <button
              className="br-primary"
              disabled={locked}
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