
import { useState, useEffect, useRef } from "react";

const API = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

async function workspaceApi(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  const contentType =
    response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    throw new Error("Workspace backend unavailable.");
  }

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || "Workspace API failed.");
  }

  return data;
}

function formatDate(date) {
  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "Unknown date"
    : parsed.toLocaleString();
}

function cloneSnapshot(value) {
  return JSON.parse(JSON.stringify(value));
}

function VersionReport({ comparison }) {
  const result = comparison.result;

  const sections = [
    { key: "added", title: "Added Requirements" },
    { key: "removed", title: "Removed Requirements" },
    { key: "modified", title: "Modified Requirements" },
    { key: "constraintChanges", title: "Constraint Changes" },
    { key: "unchanged", title: "Unchanged Requirements" }
  ];

  const getItems = key =>
    Array.isArray(result[key]) ? result[key] : [];

  return (
    <div className="br-item br-version-compare">
      <div className="br-eyebrow">
        SMART VERSION ANALYSIS
      </div>

      <h3>
        Version {comparison.from} → Version {comparison.to}
      </h3>

      <div className="br-stats">
        <div className="br-item br-added">
          <strong>{getItems("added").length}</strong>
          <div>Added</div>
        </div>

        <div className="br-item br-modified">
          <strong>{getItems("modified").length}</strong>
          <div>Modified</div>
        </div>

        <div className="br-item br-removed">
          <strong>{getItems("removed").length}</strong>
          <div>Removed</div>
        </div>
      </div>

      <div className="br-item">
        <div className="br-eyebrow">
          RISK ASSESSMENT
        </div>

        <h3>Overall Risk</h3>

        <strong
          className={
            result.risk === "Low"
              ? "br-success"
              : "br-warning"
          }
        >
          {result.risk || "Not assessed"}
        </strong>
      </div>

      {sections.map(section => (
        <div className="br-item" key={section.key}>
          <h3>{section.title}</h3>

          {getItems(section.key).length > 0 ? (
            <ul>
              {getItems(section.key).map((item, index) => (
                <li key={index}>
                  {String(item)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="br-muted">
              {section.key === "unchanged"
                ? "No unchanged requirements identified."
                : "No changes detected."}
            </p>
          )}
        </div>
      ))}

      <div className="br-item">
        <div className="br-eyebrow">
          AI IMPACT ASSESSMENT
        </div>

        <h3>Project Impact</h3>

        <p>
          {result.impact || "No impact assessment available."}
        </p>
      </div>

      <p className="br-muted">
        AI-generated assessment. Review changes before approval.
        Missing generated sections are not necessarily
        removed requirements.
      </p>
    </div>
  );
}

export default function Workspace({
  snapshot,
  onRestore,
  locked = false
}) {
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState("");
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [versionA, setVersionA] = useState("");
  const [versionB, setVersionB] = useState("");
  const [comparison, setComparison] = useState(null);

  const busy = useRef(false);

  const isDisabled = loading || locked;

  const current = projects.find(
    p => String(p.id) === selected
  );

  const versions = current?.project_data?.versions || [];

  const hasSnapshot = Boolean(snapshot?.request?.trim());

  async function loadProjects() {
    if (busy.current || locked) return;

    busy.current = true;
    setLoading(true);
    setMessage("");

    try {
      const data = await workspaceApi("/api/workspaces");

      setProjects(data.workspaces || []);
      setComparison(null);
      setMessage("Workspaces refreshed.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    async function fetchInitialProjects() {
      try {
        const data = await workspaceApi(
          "/api/workspaces",
          { signal: controller.signal }
        );

        if (!controller.signal.aborted) {
          setProjects(data.workspaces || []);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          setMessage(error.message);
        }
      }
    }

    fetchInitialProjects();

    return () => controller.abort();
  }, []);

  function selectWorkspace(value) {
    setSelected(value);
    setMessage("");
    setComparison(null);
    setVersionA("");
    setVersionB("");
  }

  async function saveProject() {
    if (busy.current || locked) return;

    if (!hasSnapshot) {
      setMessage("Analyze a client request first.");
      return;
    }

    if (!name.trim()) {
      setMessage("Enter a workspace name.");
      return;
    }

    busy.current = true;
    setLoading(true);
    setMessage("");

    try {
      const savedSnapshot = cloneSnapshot(snapshot);

      const data = await workspaceApi(
        "/api/workspaces",
        {
          method: "POST",
          body: JSON.stringify({
            name: name.trim(),
            project_data: {
              versions: [
                {
                  number: 1,
                  date: new Date().toISOString(),
                  snapshot: savedSnapshot
                }
              ]
            }
          })
        }
      );

      if (!data.workspace?.id) {
        throw new Error("Workspace was not returned.");
      }

      setProjects(prev => [data.workspace, ...prev]);
      setSelected(String(data.workspace.id));
      setName("");
      setComparison(null);
      setVersionA("");
      setVersionB("");

      setMessage("Workspace saved successfully!");
    } catch (error) {
      setMessage(error.message);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  async function saveNewVersion() {
    if (busy.current || locked) return;

    if (!selected) {
      setMessage("Select a workspace first.");
      return;
    }

    if (!hasSnapshot) {
      setMessage("Analyze a client request first.");
      return;
    }

    busy.current = true;
    setLoading(true);
    setMessage("");

    try {
      const data = await workspaceApi(
        `/api/workspaces/${selected}/versions`,
        {
          method: "POST",
          body: JSON.stringify({
            snapshot: cloneSnapshot(snapshot)
          })
        }
      );

      if (!data.workspace) {
        throw new Error(
          "Updated workspace was not returned."
        );
      }

      setProjects(prev =>
        prev.map(p =>
          String(p.id) === selected
            ? data.workspace
            : p
        )
      );

      setComparison(null);
      setVersionA("");
      setVersionB("");

      setMessage(
        `Version ${data.version} saved successfully!`
      );
    } catch (error) {
      setMessage(error.message);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  async function restoreVersion(versionNumber) {
    if (busy.current || locked || !selected) return;

    busy.current = true;
    setLoading(true);
    setMessage("");

    try {
      const data = await workspaceApi(
        `/api/workspaces/${selected}`
      );

      const found =
        data.workspace?.project_data?.versions?.find(
          v => String(v.number) === String(versionNumber)
        );

      if (!found?.snapshot) {
        throw new Error("Workspace version not found.");
      }

      if (typeof onRestore !== "function") {
        throw new Error("Restore handler unavailable.");
      }

      onRestore(cloneSnapshot(found.snapshot));

      setProjects(prev =>
        prev.map(p =>
          String(p.id) === selected
            ? data.workspace
            : p
        )
      );

      setComparison(null);
      setMessage(`Version ${found.number} restored.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  async function compareVersions() {
    if (busy.current || locked) return;

    setMessage("");
    setComparison(null);

    if (!selected || !versionA || !versionB) {
      setMessage(
        "Select a workspace and two versions."
      );
      return;
    }

    if (versionA === versionB) {
      setMessage("Select two different versions.");
      return;
    }

    busy.current = true;
    setLoading(true);

    try {
      const data = await workspaceApi(
        `/api/workspaces/${selected}`
      );

      const savedVersions =
        data.workspace?.project_data?.versions || [];

      const first = savedVersions.find(
        v => String(v.number) === versionA
      );

      const second = savedVersions.find(
        v => String(v.number) === versionB
      );

      if (!first?.snapshot || !second?.snapshot) {
        throw new Error("Saved version data not found.");
      }

      const result = await workspaceApi(
        "/api/compare-versions",
        {
          method: "POST",
          body: JSON.stringify({
            firstSnapshot: first.snapshot,
            secondSnapshot: second.snapshot
          })
        }
      );

      if (!result.comparison) {
        throw new Error("Comparison result unavailable.");
      }

      setProjects(prev =>
        prev.map(p =>
          String(p.id) === selected
            ? data.workspace
            : p
        )
      );

      setComparison({
        from: first.number,
        to: second.number,
        result: result.comparison
      });

      setMessage("Smart comparison completed.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  return (
    <section className="br-card">
      <div className="br-eyebrow">
        CLOUD WORKSPACE / VERSION CONTROL
      </div>

      <h2>Project Workspace</h2>

      <p className="br-muted">
        Save, restore and intelligently compare project
        versions using Neon PostgreSQL and AI.
      </p>

      <div className="br-stats">
        <div className="br-item">
          <div className="br-muted">
            Saved Workspaces
          </div>

          <div className="br-score">
            {projects.length}
          </div>
        </div>

        <div className="br-item">
          <div className="br-muted">
            Selected Versions
          </div>

          <div className="br-score">
            {versions.length}
          </div>
        </div>

        <div className="br-item">
          <div className="br-muted">
            Current Snapshot
          </div>

          <strong
            className={
              hasSnapshot
                ? "br-success"
                : "br-warning"
            }
          >
            {hasSnapshot ? "Available" : "Not available"}
          </strong>
        </div>
      </div>

      <div className="br-item">
        <h3>Create Workspace</h3>

        <label htmlFor="workspace-name">
          Workspace name
        </label>

        <input
          id="workspace-name"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Enter workspace name"
          maxLength={80}
          disabled={isDisabled}
        />

        <div className="br-actions">
          <button
            className="br-primary"
            onClick={saveProject}
            disabled={isDisabled || !hasSnapshot}
          >
            Save New Workspace
          </button>

          <button
            onClick={loadProjects}
            disabled={isDisabled}
          >
            Refresh Workspaces
          </button>
        </div>

        {!hasSnapshot && (
          <p className="br-warning">
            Analyze a client request before saving
            a workspace.
          </p>
        )}
      </div>

      <div className="br-item">
        <h3>Saved Workspaces</h3>

        {projects.length === 0 && !loading && (
          <p className="br-muted">
            No saved workspaces yet.
          </p>
        )}

        <label htmlFor="workspace-select">
          Select workspace
        </label>

        <select
          id="workspace-select"
          value={selected}
          disabled={isDisabled}
          onChange={e => selectWorkspace(e.target.value)}
        >
          <option value="">Select workspace</option>

          {projects.map(p => (
            <option key={p.id} value={String(p.id)}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {current && (
        <>
          <div className="br-item">
            <h3>Workspace Version Control</h3>

            <p className="br-muted">
              Workspace: {current.name}
            </p>

            <p className="br-muted">
              Total versions: {versions.length}
            </p>

            <div className="br-actions">
              <button
                className="br-primary"
                onClick={saveNewVersion}
                disabled={isDisabled || !hasSnapshot}
              >
                Save New Version
              </button>
            </div>
          </div>

          <div className="br-item">
            <h3>Version History</h3>

            {[...versions].reverse().map(v => (
              <div className="br-item" key={v.number}>
                <div className="br-change-header">
                  <strong>Version {v.number}</strong>

                  <span className="br-change-badge br-added">
                    Saved
                  </span>
                </div>

                <p className="br-muted">
                  {formatDate(v.date)}
                </p>

                <div className="br-actions">
                  <button
                    disabled={isDisabled}
                    onClick={() => restoreVersion(v.number)}
                  >
                    Restore Version
                  </button>
                </div>
              </div>
            ))}
          </div>

          {versions.length >= 2 && (
            <div className="br-item">
              <div className="br-eyebrow">
                AI VERSION COMPARISON
              </div>

              <h3>Compare Versions</h3>

              <p className="br-muted">
                Identify requirement changes, constraint
                changes, risk and project impact.
              </p>

              <label htmlFor="version-a">
                First version
              </label>

              <select
                id="version-a"
                value={versionA}
                disabled={isDisabled}
                onChange={e => {
                  setVersionA(e.target.value);
                  setComparison(null);
                  setMessage("");
                }}
              >
                <option value="">
                  Select first version
                </option>

                {versions.map(v => (
                  <option
                    key={v.number}
                    value={String(v.number)}
                  >
                    Version {v.number}
                  </option>
                ))}
              </select>

              <label htmlFor="version-b">
                Second version
              </label>

              <select
                id="version-b"
                value={versionB}
                disabled={isDisabled}
                onChange={e => {
                  setVersionB(e.target.value);
                  setComparison(null);
                  setMessage("");
                }}
              >
                <option value="">
                  Select second version
                </option>

                {versions.map(v => (
                  <option
                    key={v.number}
                    value={String(v.number)}
                  >
                    Version {v.number}
                  </option>
                ))}
              </select>

              <div className="br-actions">
                <button
                  className="br-primary"
                  onClick={compareVersions}
                  disabled={
                    isDisabled ||
                    !versionA ||
                    !versionB
                  }
                >
                  {loading
                    ? "Processing..."
                    : "Smart Compare Versions"}
                </button>
              </div>
            </div>
          )}

          {comparison && (
            <VersionReport comparison={comparison} />
          )}
        </>
      )}

      {loading && (
        <p className="br-muted" role="status">
          Processing workspace...
        </p>
      )}

      {message && (
        <div className="br-item" role="status">
          {message}
        </div>
      )}
    </section>
  );
}
