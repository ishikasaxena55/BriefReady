import { useState } from "react";

const STORAGE_KEY = "briefready-workspaces-v1";

function readProjects() {
  try {
    const data = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function writeProjects(projects) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(projects)
  );
}

export default function Workspace({ snapshot, onRestore }) {
  const [projects, setProjects] = useState(readProjects);
  const [name, setName] = useState("");
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");

  const current = projects.find(p => p.id === selected);

  function persist(next) {
    try {
      writeProjects(next);
      setProjects(next);
      return true;
    } catch {
      setMessage("Storage unavailable. Workspace was not saved.");
      return false;
    }
  }

  function saveProject() {
    if (!snapshot?.request?.trim()) {
      setMessage("Analyze a client request first.");
      return;
    }

    const projectName = name.trim();

    if (!projectName) {
      setMessage("Enter a workspace name.");
      return;
    }

    const id = crypto.randomUUID();

    const project = {
      id,
      name: projectName,
      versions: [{
        number: 1,
        date: new Date().toISOString(),
        snapshot
      }]
    };

    if (persist([project, ...projects])) {
      setSelected(id);
      setName("");
      setMessage("Workspace saved successfully.");
    }
  }

  function saveVersion() {
    if (!current || !snapshot?.request?.trim()) {
      setMessage("Select a workspace and analyze a request first.");
      return;
    }

    const next = projects.map(p => {
      if (p.id !== selected) return p;

      return {
        ...p,
        versions: [
          ...p.versions,
          {
            number: p.versions.length + 1,
            date: new Date().toISOString(),
            snapshot
          }
        ]
      };
    });

    if (persist(next)) {
      setMessage("New version saved.");
    }
  }

  function restoreVersion(version) {
    onRestore(version.snapshot);
    setMessage(`Version ${version.number} restored.`);
  }

  function deleteProject() {
    if (!current) return;

    if (!window.confirm("Delete this workspace and all versions?")) {
      return;
    }

    if (persist(projects.filter(p => p.id !== selected))) {
      setSelected("");
      setMessage("Workspace deleted.");
    }
  }

  return (
    <section className="br-card">
      <div className="br-eyebrow">
        ROUND 3 / WORKSPACE
      </div>

      <h2>Project Workspace</h2>

      <p className="br-muted">
        Save project versions and restore them later
        in this browser.
      </p>

      <input
        value={name}
        onChange={e => setName(e.target.value)}
        placeholder="Workspace name"
        maxLength={80}
      />

      <div className="br-actions">
        <button
          className="br-primary"
          onClick={saveProject}
        >
          Save New Workspace
        </button>
      </div>

      <h3>Saved Workspaces</h3>

      {projects.length === 0 && (
        <p className="br-muted">No saved workspaces yet.</p>
      )}

      <select
        value={selected}
        onChange={e => {
          setSelected(e.target.value);
          setMessage("");
        }}
      >
        <option value="">Select workspace</option>

        {projects.map(p => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>

      {current && (
        <>
          <div className="br-actions">
            <button
              className="br-primary"
              onClick={saveVersion}
            >
              Save New Version
            </button>

            <button onClick={deleteProject}>
              Delete Workspace
            </button>
          </div>

          <h3>Version History</h3>

          {[...current.versions].reverse().map(v => (
            <div className="br-item" key={v.number}>
              <strong>Version {v.number}</strong>

              <p className="br-muted">
                {new Date(v.date).toLocaleString()}
              </p>

              <button onClick={() => restoreVersion(v)}>
                Restore Version
              </button>
            </div>
          ))}
        </>
      )}

      {message && (
        <p role="status" className="br-muted">
          {message}
        </p>
      )}
    </section>
  );
}