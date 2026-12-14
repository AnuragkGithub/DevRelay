import { useState } from "react";
import { embedTexts } from "./lib/embeddings.js";
import { extractText } from "./lib/documents.js";
import { chunkText, rankChunks } from "./lib/retrieval.js";

const allowedTypes = ["pdf", "txt", "md"];

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function App() {
  const [files, setFiles] = useState([]);
  const [chunks, setChunks] = useState([]);
  const [vectors, setVectors] = useState([]);
  const [question, setQuestion] = useState("");
  const [topK, setTopK] = useState(4);
  const [provider, setProvider] = useState("local");
  const [bedrockToken, setBedrockToken] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const indexedFiles = [...new Set(chunks.map((chunk) => chunk.source))];

  function addFiles(fileList) {
    const incoming = Array.from(fileList);
    const valid = incoming.filter((file) => allowedTypes.includes(file.name.split(".").pop()?.toLowerCase()));
    setError(valid.length !== incoming.length ? "Some files were skipped. Upload PDF, TXT, or Markdown documents." : "");
    setNotice("");
    setFiles((current) => {
      const merged = new Map(current.map((file) => [`${file.name}:${file.size}:${file.lastModified}`, file]));
      valid.forEach((file) => merged.set(`${file.name}:${file.size}:${file.lastModified}`, file));
      return [...merged.values()];
    });
    setChunks([]);
    setVectors([]);
    setResult(null);
  }

  function removeFile(fileToRemove) {
    setFiles((current) => current.filter((file) => file !== fileToRemove));
    setChunks([]);
    setVectors([]);
    setResult(null);
    setNotice("");
  }

  async function buildIndex() {
    setBusy(true);
    setError("");
    setNotice("");
    setResult(null);
    const allChunks = [];
    const failures = [];

    for (const file of files) {
      try {
        setStatus(`Reading ${file.name}…`);
        allChunks.push(...chunkText(await extractText(file), file.name));
      } catch (reason) {
        failures.push(`${file.name}: ${reason.message}`);
      }
    }

    if (!allChunks.length) {
      setError(failures.join(" ") || "No readable text was found in the selected files.");
      setStatus("");
      setBusy(false);
      return;
    }

    try {
      const nextVectors = await embedTexts(allChunks.map((chunk) => chunk.text), setStatus);
      setChunks(allChunks);
      setVectors(nextVectors);
      setNotice(`${new Set(allChunks.map((chunk) => chunk.source)).size} document(s) indexed across ${allChunks.length} passages.`);
      if (failures.length) setError(failures.join(" "));
    } catch (reason) {
      setError(`Could not load semantic search: ${reason.message} Check your connection and try again.`);
      setChunks([]);
      setVectors([]);
    }

    setStatus("");
    setBusy(false);
  }

  async function search(event) {
    event.preventDefault();
    if (!question.trim() || !chunks.length) return;
    setBusy(true);
    setError("");
    setResult(null);

    try {
      setStatus("Searching passages…");
      const [queryVector] = await embedTexts([question.trim()], setStatus);
      const sources = rankChunks(chunks, vectors, queryVector, topK);

      if (provider === "bedrock") {
        if (!bedrockToken.trim()) throw new Error("Enter the Bedrock access token configured for this deployment.");
        setStatus("Preparing a grounded answer…");
        const response = await fetch("/api/answer", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${bedrockToken.trim()}`,
          },
          body: JSON.stringify({ question: question.trim(), sources }),
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "The answer service could not complete the request.");
        setResult({ answer: payload.answer, sources, warning: null, provider });
      } else {
        const answer = sources.length
          ? sources.slice(0, 3).map((source) => `From ${source.source}:\n${source.text}`).join("\n\n")
          : "I could not find relevant information in the uploaded documents.";
        setResult({
          answer,
          sources,
          warning: "Similarity scores rank passages; they are not confidence percentages.",
          provider,
        });
      }
    } catch (reason) {
      setError(reason.message || "Unable to search the indexed documents.");
    } finally {
      setStatus("");
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand-lockup" href="#home" aria-label="University Knowledge Desk home">
          <span className="brand-mark">U</span>
          <span>
            <strong>University<br />Knowledge Desk</strong>
            <small>DOCUMENT INTELLIGENCE</small>
          </span>
        </a>

        <div className="sidebar-section">
          <p className="eyebrow">ANSWER ENGINE</p>
          <label className="field-label" htmlFor="answer-mode">Answer generation</label>
          <select id="answer-mode" value={provider} onChange={(event) => setProvider(event.target.value)}>
            <option value="local">Local grounded mode</option>
            <option value="bedrock">Amazon Bedrock</option>
          </select>
          {provider === "bedrock" ? (
            <>
              <p className="field-help">Requires Bedrock access configured for this deployment.</p>
              <label className="field-label" htmlFor="bedrock-token">Deployment access token</label>
              <input
                id="bedrock-token"
                type="password"
                autoComplete="off"
                value={bedrockToken}
                onChange={(event) => setBedrockToken(event.target.value)}
                placeholder="Enter token"
              />
            </>
          ) : (
            <p className="field-help">Semantic search runs in your browser. No AWS credentials are needed.</p>
          )}
        </div>

        <div className="privacy-note">
          <strong>Session privacy</strong>
          <span>Documents and the search index stay in browser memory and are cleared when you close or refresh this page.</span>
        </div>
        <p className="sidebar-footer">RESEARCH WORKSPACE / PRIVATE SESSION</p>
      </aside>

      <main id="home" className="main-content">
        <div className="workspace-kicker"><span className="kicker-marker" /> UNIVERSITY KNOWLEDGE / DOCUMENT SEARCH <span className="kicker-tag">PRIVATE WORKSPACE</span></div>
        <h1>Find the answer.<br className="title-break" /> Keep the source.</h1>
        <p className="page-deck">Search academic policies, handbooks, and campus resources with responses grounded in the documents you provide.</p>

        <section className="workspace-section" aria-labelledby="library-heading">
          <div className="section-kicker">01 / DOCUMENT LIBRARY</div>
          <h2 id="library-heading">Build your knowledge index</h2>
          <p className="section-deck">Add text-based PDFs, plain text, or Markdown. Scanned PDFs require OCR before they can be searched.</p>

          <div className="library-grid">
            <div className="upload-column">
              <label
                className="drop-zone"
                htmlFor="documents"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  addFiles(event.dataTransfer.files);
                }}
              >
                <span className="upload-icon" aria-hidden="true">↑</span>
                <strong>Choose documents or drop them here</strong>
                <span>PDF, TXT, or Markdown</span>
                <input id="documents" type="file" accept=".pdf,.txt,.md" multiple onChange={(event) => { addFiles(event.target.files); event.target.value = ""; }} />
              </label>
              {files.length > 0 && (
                <div className="selected-files" aria-live="polite">
                  {files.map((file) => (
                    <div className="selected-file" key={`${file.name}:${file.size}:${file.lastModified}`}>
                      <span className="file-type">{file.name.split(".").pop()?.toUpperCase()}</span>
                      <span className="file-name">{file.name}<small>{formatBytes(file.size)}</small></span>
                      <button className="icon-button" type="button" title={`Remove ${file.name}`} aria-label={`Remove ${file.name}`} onClick={() => removeFile(file)}>×</button>
                    </div>
                  ))}
                </div>
              )}
              <button className="primary-button" type="button" disabled={!files.length || busy} onClick={buildIndex}>
                {busy && !chunks.length ? "Building index…" : "Build document index"}
                <span aria-hidden="true">↗</span>
              </button>
              {status && <p className="status-line" role="status">{status}</p>}
            </div>

            <div className="index-column">
              <h3>CURRENT INDEX</h3>
              {indexedFiles.length ? (
                <ul className="indexed-list">
                  {indexedFiles.map((filename) => (
                    <li className="indexed-file" key={filename}>
                      <span className="file-type">{filename.split(".").pop()?.toUpperCase()}</span>
                      <span className="file-name">{filename}</span>
                      <span className="file-ready">READY</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="index-empty"><span>00</span><p>Your document index will appear here after processing.</p></div>
              )}
            </div>
          </div>

          {error && <div className="message message-error" role="alert">{error}</div>}
          {notice && <div className="message message-success" role="status">{notice}</div>}
          <div className="metrics-strip">
            <div><span className="metric-label">DOCUMENTS</span><strong>{String(indexedFiles.length).padStart(2, "0")}</strong><span>in this session</span></div>
            <div><span className="metric-label">PASSAGES</span><strong>{String(chunks.length).padStart(2, "0")}</strong><span>available to retrieve</span></div>
            <div><span className="metric-label">ANSWER MODE</span><strong>{provider === "bedrock" ? "BEDROCK" : "LOCAL"}</strong></div>
          </div>
        </section>

        <section className="workspace-section query-section" aria-labelledby="query-heading">
          <div className="section-kicker">02 / ASK THE COLLECTION</div>
          <h2 id="query-heading">What do you need to know?</h2>
          <p className="section-deck">Answers are based on retrieved passages. Open the source panels to verify the evidence.</p>

          <form className="query-form" onSubmit={search}>
            <label className="field-label" htmlFor="question">Your question</label>
            <input
              id="question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="For example: What is the deadline to withdraw from a course?"
            />
            <div className="query-controls">
              <label className="top-k-control" htmlFor="top-k">Source passages <strong>{topK}</strong>
                <input id="top-k" type="range" min="1" max="8" value={topK} onChange={(event) => setTopK(Number(event.target.value))} />
              </label>
              <p className="query-note">Similarity is a ranking signal, not a confidence percentage.</p>
              <button className="primary-button search-button" type="submit" disabled={!chunks.length || !question.trim() || busy}>
                Search <span aria-hidden="true">⌕</span>
              </button>
            </div>
          </form>

          {result && (
            <div className="answer-area" aria-live="polite">
              <div className="answer-header"><span className="eyebrow">ANSWER / SOURCE-GROUNDED</span><span>{result.provider === "bedrock" ? "AMAZON BEDROCK" : "LOCAL EVIDENCE"}</span></div>
              <p className="answer-question">QUESTION &nbsp; {question}</p>
              <div className="answer-body">{result.answer}</div>
              {result.warning && <p className="answer-warning">{result.warning}</p>}
              <h3 className="sources-heading">Retrieved evidence</h3>
              <p className="sources-note">Passages are ordered by semantic similarity.</p>
              {result.sources.length ? result.sources.map((source, index) => (
                <details className="source-item" key={`${source.source}:${source.chunkId}`}>
                  <summary><span>{String(index + 1).padStart(2, "0")} &nbsp; {source.source}</span><span>similarity {source.score.toFixed(3)}</span></summary>
                  <p>{source.text}</p>
                </details>
              )) : <p className="empty-results">No relevant passages were found in the uploaded documents.</p>}
            </div>
          )}
        </section>

        <footer className="page-footer">Educational prototype. Verify consequential academic, financial, and policy decisions against official university sources.</footer>
      </main>
    </div>
  );
}

export default App;