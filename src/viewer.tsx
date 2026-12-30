import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./viewer.css";

interface Section {
  id: string;
  label: string;
  text: string;
  tokens: number;
}

interface PromptEntry {
  id: string;
  kind: string;
  label: string;
  startedAt: string;
  provider: string;
  model: string;
  temperature: number;
  numCtx: number;
  contextLimit: number;
  promptTokens: number;
  sections: Section[];
  messages: unknown;
  rawRequest: unknown;
  response: string;
  status: string;
  error?: string;
}

function Viewer() {
  const [history, setHistory] = useState<PromptEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    window.emberlore.promptHistory().then((items) => {
      const list = (items || []) as PromptEntry[];
      setHistory(list);
      setSelectedId(list[0]?.id || null);
    });
    return window.emberlore.onPromptEvent((event) => {
      if (event.type === "chunk") {
        setHistory((current) =>
          current.map((item) =>
            item.id === event.id ? { ...item, response: item.response + event.text, status: "streaming" } : item,
          ),
        );
        return;
      }
      if (event.type === "upsert" && event.entry) {
        const entry = event.entry as PromptEntry;
        setHistory((current) => {
          const rest = current.filter((item) => item.id !== entry.id);
          return [entry, ...rest].slice(0, 20);
        });
        setSelectedId((current) => current || entry.id);
      }
    });
  }, []);

  const selected = useMemo(
    () => history.find((item) => item.id === selectedId) || history[0] || null,
    [history, selectedId],
  );

  async function copy(text: string, label: string) {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    window.setTimeout(() => setCopied(""), 1200);
  }

  const assembled = selected
    ? selected.sections.map((section) => `## ${section.label} (${section.tokens} tokens)\n${section.text}`).join("\n\n")
    : "";

  return (
    <div className="viewer">
      <aside>
        <h1>Requests</h1>
        <p>Last {history.length} of 20</p>
        {history.map((item) => (
          <button
            key={item.id}
            className={item.id === selected?.id ? "active" : ""}
            onClick={() => setSelectedId(item.id)}
          >
            <strong>{item.label}</strong>
            <span>
              {item.kind} · {item.promptTokens} tok · {item.status}
            </span>
          </button>
        ))}
      </aside>
      <main>
        {!selected ? <p className="empty">Play a turn and the prompt sent to the model will appear here.</p> : null}
        {selected ? (
          <>
            <header>
              <div>
                <h1>{selected.label}</h1>
                <p>
                  {selected.provider} · {selected.model} · {selected.status}
                </p>
              </div>
              <div className="actions">
                <button onClick={() => copy(assembled, "prompt")}>
                  {copied === "prompt" ? "Copied" : "Copy prompt"}
                </button>
                <button onClick={() => copy(JSON.stringify(selected.rawRequest, null, 2), "json")}>
                  {copied === "json" ? "Copied" : "Copy JSON"}
                </button>
                <button
                  onClick={() =>
                    window.emberlore.exportPrompt({
                      name: `emberlore-${selected.kind}`,
                      data: selected,
                    })
                  }
                >
                  Export
                </button>
              </div>
            </header>
            <section className="meter">
              <strong>{selected.promptTokens} prompt tokens</strong>
              <span>
                context {selected.contextLimit || selected.numCtx} · reply reserve included in the budget · temperature{" "}
                {selected.temperature}
              </span>
              <div className="bar">
                <i
                  style={{
                    width: `${Math.min(100, (selected.promptTokens / Math.max(1, selected.contextLimit || selected.numCtx)) * 100)}%`,
                  }}
                />
              </div>
            </section>
            <section className="options">
              <h2>Request options</h2>
              <pre>
                {JSON.stringify(
                  {
                    provider: selected.provider,
                    model: selected.model,
                    temperature: selected.temperature,
                    num_ctx: selected.numCtx,
                    contextLimit: selected.contextLimit,
                  },
                  null,
                  2,
                )}
              </pre>
            </section>
            {selected.sections.map((section) => (
              <section key={section.id} className="block">
                <h2>
                  {section.label} <span>{section.tokens} tokens</span>
                </h2>
                <pre>{section.text}</pre>
              </section>
            ))}
            <section className="block">
              <h2>Streamed response</h2>
              <pre>{selected.response || (selected.status === "streaming" ? "Waiting for tokens…" : "(empty)")}</pre>
              {selected.error ? <p className="error">{selected.error}</p> : null}
            </section>
            <section className="block">
              <h2>Raw JSON request</h2>
              <pre>{JSON.stringify(selected.rawRequest, null, 2)}</pre>
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Viewer />
  </StrictMode>,
);
