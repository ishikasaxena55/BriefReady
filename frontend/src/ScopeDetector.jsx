import { useState } from "react";

export default function ScopeDetector(props) {
  return (
    <ScopeDetectorContent
      key={props.original || ""}
      {...props}
    />
  );
}

function ScopeDetectorContent({
  original = "",
  api,
  onReport
}) {
  const [updated, setUpdated] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function compare() {
    if (!original.trim()) {
      setError("Analyze the original client request first.");
      return;
    }

    if (!updated.trim()) {
      setError("Enter the revised client request.");
      return;
    }

    setLoading(true);
    setError("");
    setReport(null);
    onReport?.(null);

    try {
      const response = await fetch(`${api}/compare-scope`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          original,
          updated
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Comparison failed.");
      }

      setReport(data);
      onReport?.(data);
    } catch (err) {
      setError(err.message || "Unable to compare scope.");
    } finally {
      setLoading(false);
    }
  }

  function loadSample() {
    setUpdated(
      "Build an ecommerce website with user login, product search, shopping cart and mobile-friendly design. Add wishlist, product reviews and live chat support. Exclude online payment and email notifications."
    );

    setReport(null);
    setError("");
    onReport?.(null);
  }

  return (
    <section className="panel">
      <div className="step">06 / SCOPE INTELLIGENCE</div>

      <h2>Scope Change Detector</h2>

      <p className="muted">
        Compare the original request with a revised client request.
      </p>

      <h3>Original Client Request</h3>

      {original.trim() ? (
        <div className="item">
          <p style={{ whiteSpace: "pre-wrap" }}>
            {original}
          </p>
        </div>
      ) : (
        <div className="error">
          Analyze the original request first.
        </div>
      )}

      <h3>Revised Client Request</h3>

      <textarea
        value={updated}
        disabled={loading}
        placeholder="Paste revised client requirements here..."
        onChange={e => {
          setUpdated(e.target.value);
          setReport(null);
          setError("");
          onReport?.(null);
        }}
        style={{
          width: "100%",
          minHeight: "150px",
          display: "block"
        }}
      />

      <div className="actions">
        <button
          className="ghost"
          disabled={loading}
          onClick={loadSample}
        >
          Load Scope Demo
        </button>

        <button
          className="primary"
          disabled={loading}
          onClick={compare}
        >
          {loading ? "Comparing..." : "Compare Scope"}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {report && (
        <div className="scope-report">
          <h3>Scope Change Report</h3>

          <p>
            <strong>Estimated Risk:</strong> {report.risk}
          </p>

          {[
            ["Added Requirements", "added", "green"],
            ["Removed Requirements", "removed", "red"],
            ["Modified Requirements", "modified", "orange"],
            ["Unchanged Requirements", "unchanged", ""]
          ].map(([label, key, color]) => (
            <div className="item" key={key}>
              <strong className={color}>
                {label} ({report[key]?.length || 0})
              </strong>

              {report[key]?.length ? (
                <ul>
                  {report[key].map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p>None detected.</p>
              )}
            </div>
          ))}

          <div className="item">
            <strong>Potential Impact</strong>
            <p>{report.impact}</p>
          </div>
        </div>
      )}
    </section>
  );
}