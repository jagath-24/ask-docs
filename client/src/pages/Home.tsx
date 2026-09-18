import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  Activity,
  ArrowUpRight,
  Bell,
  BookOpen,
  BrainCircuit,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Code2,
  Copy,
  Database,
  FileText,
  FolderOpen,
  Globe2,
  Layers3,
  Link2,
  MessageCircle,
  MoreHorizontal,
  Paperclip,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  X,
  Zap,
} from "lucide-react";

type ViewMode = "chat" | "sources" | "widget";
type SourceTab = "files" | "website";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources?: number[];
  streaming?: boolean;
};

type Source = {
  id: number;
  title: string;
  kind: "PDF" | "DOCX" | "URL" | "TXT";
  meta: string;
  score: string;
  quote: string;
  color: string;
};

const initialSources: Source[] = [
  {
    id: 1,
    title: "Incident response playbook",
    kind: "PDF",
    meta: "12 pages · updated 2m ago",
    score: "0.94",
    quote: "P1 incidents require an acknowledged response within 15 minutes and an incident commander assigned within 30 minutes.",
    color: "coral",
  },
  {
    id: 2,
    title: "Support escalation matrix",
    kind: "DOCX",
    meta: "6 pages · updated yesterday",
    score: "0.89",
    quote: "The on-call engineer owns the first response while the support lead coordinates customer communication every 30 minutes.",
    color: "violet",
  },
  {
    id: 3,
    title: "On-call handbook",
    kind: "URL",
    meta: "docs.acme.io/on-call · crawled 4h ago",
    score: "0.84",
    quote: "For severity-one events, page the primary and secondary rotations together. Escalate to the platform lead after 10 minutes without acknowledgement.",
    color: "blue",
  },
];

const assistantAnswer =
  "For a P1 outage, the first response should be acknowledged within **15 minutes**. An incident commander should be assigned within **30 minutes**, with customer updates coordinated every 30 minutes after that. [1] [2]\n\nIf the primary on-call does not acknowledge within 10 minutes, page the secondary rotation and escalate to the platform lead. [3]";

function renderCitations(text: string, onCitation: () => void): ReactNode[] {
  return text.split(/(\[\d+\])/g).map((part, index) => {
    if (/^\[\d+\]$/.test(part)) {
      return (
        <button className="citation" key={`${part}-${index}`} onClick={onCitation} type="button">
          {part}
        </button>
      );
    }
    return <span key={`${part}-${index}`}>{part}</span>;
  });
}

function SourceIcon({ kind }: { kind: Source["kind"] }) {
  if (kind === "URL") return <Globe2 size={15} />;
  return <FileText size={15} />;
}

export default function Home() {
  const [viewMode, setViewMode] = useState<ViewMode>("chat");
  const [sourcesOpen, setSourcesOpen] = useState(true);
  const [showAddSource, setShowAddSource] = useState(false);
  const [showNewKb, setShowNewKb] = useState(false);
  const [sourceTab, setSourceTab] = useState<SourceTab>("files");
  const [sourceInput, setSourceInput] = useState("");
  const [knowledgeBaseName, setKnowledgeBaseName] = useState("Operations handbook");
  const [draft, setDraft] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [toast, setToast] = useState("");
  const [sources, setSources] = useState<Source[]>(initialSources);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: "user",
      content: "What's our incident response SLA for a P1 outage?",
    },
    {
      id: 2,
      role: "assistant",
      content: assistantAnswer,
      sources: [1, 2, 3],
    },
  ]);
  const streamTimer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (streamTimer.current) window.clearInterval(streamTimer.current);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const notify = (message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2800);
  };

  const sendMessage = (event?: FormEvent) => {
    event?.preventDefault();
    const question = draft.trim();
    if (!question || isStreaming) return;

    const answer = question.toLowerCase().includes("where")
      ? "I found a relevant passage in the on-call handbook: severity-one events should page the primary and secondary rotations together. [3]\n\nI can only answer from the connected knowledge base, so I’m keeping this response grounded in that source."
      : "Based on the connected knowledge base, the strongest match is the incident response playbook. P1 incidents require a response within **15 minutes**, with an incident commander assigned within **30 minutes**. [1]";

    setMessages((current) => [
      ...current,
      { id: Date.now(), role: "user", content: question },
      { id: Date.now() + 1, role: "assistant", content: "", sources: [1, 2], streaming: true },
    ]);
    setDraft("");
    setIsStreaming(true);

    let cursor = 0;
    streamTimer.current = window.setInterval(() => {
      cursor = Math.min(cursor + 7, answer.length);
      setMessages((current) =>
        current.map((message, index) =>
          index === current.length - 1
            ? { ...message, content: answer.slice(0, cursor), streaming: cursor < answer.length }
            : message,
        ),
      );
      if (cursor >= answer.length) {
        if (streamTimer.current) window.clearInterval(streamTimer.current);
        setIsStreaming(false);
      }
    }, 22);
  };

  const addSource = (event: FormEvent) => {
    event.preventDefault();
    const value = sourceInput.trim();
    if (!value) return;
    const isUrl = sourceTab === "website";
    setSources((current) => [
      {
        id: Date.now(),
        title: isUrl ? value.replace(/^https?:\/\//, "").split("/")[0] : value,
        kind: isUrl ? "URL" : value.toLowerCase().endsWith(".docx") ? "DOCX" : "PDF",
        meta: isUrl ? "Queued for crawl · same domain only" : "Queued for extraction · chunking next",
        score: "—",
        quote: isUrl ? "Website source queued. AskDocs will crawl up to 20 pages on the same domain." : "File source queued. Text extraction and embedding will start in the background.",
        color: isUrl ? "blue" : "coral",
      },
      ...current,
    ]);
    setSourceInput("");
    setShowAddSource(false);
    notify(isUrl ? "Website queued for crawl" : "Source queued for indexing");
  };

  const createKnowledgeBase = (event: FormEvent) => {
    event.preventDefault();
    if (!knowledgeBaseName.trim()) return;
    setShowNewKb(false);
    notify(`Knowledge base “${knowledgeBaseName.trim()}” created`);
  };

  const copyEmbed = async () => {
    await navigator.clipboard?.writeText('<script src="https://cdn.askdocs.ai/widget.js" data-kb="ops-handbook"></script>');
    notify("Embed snippet copied");
  };

  const title = viewMode === "chat" ? "Ask your knowledge base" : viewMode === "sources" ? "Source library" : "Embed AskDocs anywhere";
  const subtitle =
    viewMode === "chat"
      ? "Answers are grounded in your connected sources and always show their work."
      : viewMode === "sources"
        ? "Manage the documents and websites that power your answers."
        : "Give your users a source-backed assistant without building another chat UI.";

  return (
    <div className="askdocs-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand-row">
            <div className="brand-mark"><Sparkles size={16} strokeWidth={2.4} /></div>
            <div>
              <div className="brand-name">AskDocs</div>
              <div className="brand-subtitle">Knowledge workspace</div>
            </div>
          </div>

          <button className="workspace-select" type="button" onClick={() => notify("Workspace switcher is ready for your team") }>
            <span className="workspace-avatar">A</span>
            <span className="workspace-copy"><strong>Acme · Product & Ops</strong><small>Personal workspace</small></span>
            <ChevronDown size={15} />
          </button>

          <div className="nav-group">
            <div className="nav-label">Workspace</div>
            <button className="side-nav-item" type="button" onClick={() => notify("Overview is coming next") }><Activity size={16} /><span>Overview</span></button>
            <button className={`side-nav-item ${viewMode === "chat" ? "active" : ""}`} type="button" onClick={() => setViewMode("chat")}><MessageCircle size={16} /><span>AskDocs</span><span className="nav-count">1</span></button>
            <button className={`side-nav-item ${viewMode === "sources" ? "active" : ""}`} type="button" onClick={() => setViewMode("sources")}><FolderOpen size={16} /><span>Sources</span><span className="nav-count muted">{sources.length}</span></button>
            <button className={`side-nav-item ${viewMode === "widget" ? "active" : ""}`} type="button" onClick={() => setViewMode("widget")}><Code2 size={16} /><span>Embed widget</span></button>
          </div>

          <div className="nav-group manage-group">
            <div className="nav-label">Manage</div>
            <button className="side-nav-item" type="button" onClick={() => setShowNewKb(true)}><Plus size={16} /><span>New knowledge base</span></button>
            <button className="side-nav-item" type="button" onClick={() => notify("Settings are coming next") }><Settings2 size={16} /><span>Settings</span></button>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-heading"><span>Starter plan</span><ArrowUpRight size={14} /></div>
            <div className="plan-copy">2 of 3 knowledge bases used</div>
            <div className="plan-meter"><span /></div>
            <button type="button" onClick={() => notify("Plan details opened")}>View plan details <ChevronRight size={13} /></button>
          </div>
          <div className="user-row">
            <div className="user-avatar">JL</div>
            <div className="user-copy"><strong>Jordan Lee</strong><span>Admin</span></div>
            <MoreHorizontal size={17} className="muted-icon" />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={13} /><strong>{viewMode === "chat" ? "AskDocs" : viewMode === "sources" ? "Sources" : "Embed widget"}</strong></div>
          <div className="topbar-actions">
            <div className="system-status"><span className="status-dot" /> All systems operational</div>
            <button className="icon-btn" type="button" aria-label="Help" onClick={() => notify("AskDocs support center opened")}><CircleHelp size={17} /></button>
            <button className="icon-btn notification-btn" type="button" aria-label="Notifications" onClick={() => notify("No new notifications")}><Bell size={17} /><span /></button>
            <div className="top-avatar">JL</div>
          </div>
        </header>

        <div className="main-scroll">
          <section className="page-header">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" />{viewMode === "chat" ? "GROUNDED CONVERSATION" : viewMode === "sources" ? "KNOWLEDGE MANAGEMENT" : "DISTRIBUTION"}</div>
              <div className="page-title-row"><h1>{title}</h1><span className="live-badge"><span /> Live</span></div>
              <p>{subtitle}</p>
            </div>
            <div className="header-actions">
              <button className="secondary-btn" type="button" onClick={() => setViewMode("widget")}><Code2 size={16} /> Share widget</button>
              <button className="primary-btn" type="button" onClick={() => setShowAddSource(true)}><Plus size={17} /> Add source</button>
            </div>
          </section>

          <section className="stats-grid">
            <div className="stat-card stat-card-coral"><div className="stat-icon"><BookOpen size={17} /></div><div><span className="stat-label">Sources</span><strong>{sources.length + 5}</strong><small><span className="positive">+2</span> this week</small></div><div className="stat-spark spark-coral"><span /><span /><span /><span /><span /><span /></div></div>
            <div className="stat-card stat-card-violet"><div className="stat-icon"><Layers3 size={17} /></div><div><span className="stat-label">Indexed chunks</span><strong>1,284</strong><small><span className="positive">+184</span> this week</small></div><div className="stat-spark spark-violet"><span /><span /><span /><span /><span /><span /></div></div>
            <div className="stat-card stat-card-blue"><div className="stat-icon"><BrainCircuit size={17} /></div><div><span className="stat-label">Retrieval avg.</span><strong>0.92</strong><small><span className="positive">+0.04</span> vs last month</small></div><div className="stat-spark spark-blue"><span /><span /><span /><span /><span /><span /></div></div>
            <div className="stat-card stat-card-green"><div className="stat-icon"><Clock3 size={17} /></div><div><span className="stat-label">Last indexed</span><strong>2m ago</strong><small><span className="positive">All synced</span></small></div><div className="stat-spark spark-green"><span /><span /><span /><span /><span /><span /></div></div>
          </section>

          {viewMode === "chat" && (
            <section className={`workspace-grid ${sourcesOpen ? "" : "sources-collapsed"}`}>
              <div className="chat-card surface-card">
                <div className="card-topbar">
                  <div className="card-heading"><div className="card-heading-icon"><MessageCircle size={17} /></div><div><strong>Conversation</strong><span><span className="mini-dot" /> {knowledgeBaseName}</span></div></div>
                  <div className="card-tools"><span className="grounding-pill"><ShieldCheck size={13} /> Grounded only</span><button className="dots-btn" type="button" onClick={() => notify("Conversation options opened")}><MoreHorizontal size={18} /></button></div>
                </div>
                <div className="conversation-scroll">
                  <div className="conversation-date"><span>Today, 10:42 AM</span></div>
                  {messages.map((message) => (
                    <div className={`message-row ${message.role}`} key={message.id}>
                      {message.role === "assistant" && <div className="assistant-avatar"><Sparkles size={14} /></div>}
                      <div className="message-column">
                        <div className="message-meta"><span>{message.role === "assistant" ? "AskDocs" : "You"}</span><span>{message.role === "assistant" ? "Grounded response" : "10:43 AM"}</span></div>
                        <div className={`message-bubble ${message.role === "assistant" ? "assistant-bubble" : "user-bubble"}`}>
                          {message.content.split("\n").map((paragraph, paragraphIndex) => (
                            <p key={`${message.id}-${paragraphIndex}`}>{renderCitations(paragraph.replace(/\*\*(.*?)\*\*/g, "$1"), () => setSourcesOpen(true))}{message.streaming && paragraphIndex === message.content.split("\n").length - 1 ? <span className="typing-cursor" /> : null}</p>
                          ))}
                        </div>
                        {message.role === "assistant" && message.sources && !message.streaming && <div className="message-sources"><span>Sources</span>{message.sources.map((sourceId) => <button type="button" key={sourceId} onClick={() => setSourcesOpen(true)}>[{sourceId}]</button>)}</div>}
                      </div>
                    </div>
                  ))}
                  {isStreaming && <div className="retrieval-note"><span className="retrieval-pulse"><span /><span /><span /></span> Searching 1,284 indexed chunks for the best context…</div>}
                </div>
                <form className="chat-composer" onSubmit={sendMessage}>
                  <button className="composer-icon" type="button" aria-label="Attach source" onClick={() => setShowAddSource(true)}><Paperclip size={17} /></button>
                  <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} placeholder="Ask a question about your knowledge base…" rows={1} />
                  <div className="composer-bottom"><span><Zap size={13} /> Answers cite your sources</span><button className="send-btn" type="submit" disabled={!draft.trim() || isStreaming} aria-label="Send message"><Send size={16} /></button></div>
                </form>
              </div>

              <aside className="source-panel surface-card">
                <div className="source-panel-header"><div><div className="panel-kicker">RETRIEVED CONTEXT</div><h2>Sources <span>{sources.length}</span></h2></div><button className="panel-toggle" type="button" aria-label="Collapse sources" onClick={() => setSourcesOpen(false)}><PanelRightClose size={16} /></button></div>
                <div className="source-panel-note"><ShieldCheck size={15} /><span>These passages were used to generate the answer above.</span></div>
                <div className="sources-scroll">
                  {sources.slice(0, 3).map((source, index) => (
                    <div className="retrieved-source" key={source.id}><div className="retrieved-source-top"><span className={`source-rank ${source.color}`}>{index + 1}</span><span className="match-score">{source.score} match</span></div><div className="retrieved-title"><SourceIcon kind={source.kind} /><strong>{source.title}</strong></div><p>{source.quote}</p><div className="source-footer"><span>{source.kind} · {source.meta.split("·")[0]}</span><button type="button" onClick={() => notify("Source chunk opened")}>View chunk <ArrowUpRight size={12} /></button></div></div>
                  ))}
                </div>
                <button className="panel-footer-btn" type="button" onClick={() => setViewMode("sources")}>View all sources <ArrowUpRight size={14} /></button>
              </aside>
              {!sourcesOpen && <button className="reopen-sources" type="button" onClick={() => setSourcesOpen(true)}><PanelRightOpen size={15} /> Show sources</button>}
            </section>
          )}

          {viewMode === "sources" && (
            <section className="source-library surface-card">
              <div className="library-toolbar"><div className="library-heading"><div className="card-heading-icon"><FolderOpen size={17} /></div><div><strong>Connected sources</strong><span>Files and websites your assistant can use</span></div></div><div className="library-actions"><div className="search-box"><Search size={15} /><input placeholder="Search sources" /></div><button className="secondary-btn compact" type="button" onClick={() => notify("Filters opened")}><SlidersHorizontalIcon /> Filter</button><button className="primary-btn compact" type="button" onClick={() => setShowAddSource(true)}><Plus size={15} /> Add source</button></div></div>
              <div className="source-table-head"><span>Source</span><span>Type</span><span>Sync status</span><span>Chunks</span><span /></div>
              <div className="source-table">
                {[...sources, { id: 101, title: "Product FAQ", kind: "TXT" as const, meta: "54 entries · updated 3d ago", score: "—", quote: "", color: "green" }].map((source) => (
                  <div className="source-table-row" key={source.id}><div className="table-source-name"><span className={`table-source-icon ${source.color}`}><SourceIcon kind={source.kind} /></span><div><strong>{source.title}</strong><span>{source.meta}</span></div></div><span className="type-pill">{source.kind}</span><span className="sync-status"><span className="status-dot" /> Indexed</span><span className="chunk-count">{source.id === 101 ? "214" : source.score === "—" ? "Queued" : `${source.id === 1 ? 428 : source.id === 2 ? 302 : 196}`}</span><button className="row-menu" type="button" onClick={() => notify("Source actions opened")}><MoreHorizontal size={17} /></button></div>
                ))}
              </div>
              <div className="library-footer"><span>Showing {sources.length + 1} of {sources.length + 5} sources</span><button type="button" onClick={() => notify("Source list refreshed")}><Activity size={14} /> Refresh index</button></div>
            </section>
          )}

          {viewMode === "widget" && (
            <section className="widget-layout">
              <div className="widget-preview surface-card"><div className="widget-preview-head"><div><div className="panel-kicker">LIVE PREVIEW</div><h2>Customer-facing assistant</h2></div><span className="preview-state"><span /> Preview</span></div><div className="site-preview"><div className="site-preview-nav"><div className="site-logo"><span /> Acme</div><div className="site-links"><span>Platform</span><span>Resources</span><span>Pricing</span><span>Company</span></div><button type="button">Get started</button></div><div className="site-preview-body"><span className="preview-tag">THE OPERATIONS PLATFORM</span><h3>Move faster with<br /><em>clearer answers.</em></h3><p>Give every team instant access to the knowledge they need to do their best work.</p><div className="preview-cta"><span>Explore platform <ArrowUpRight size={14} /></span><span className="watch-link"><span className="play-circle">▶</span> Watch overview</span></div></div><div className="widget-bubble"><div className="widget-bubble-head"><span className="widget-mini-mark"><Sparkles size={12} /></span><strong>Ask Acme</strong><span className="widget-online"><span /> Online</span><X size={14} /></div><div className="widget-bubble-body"><p>Hi! Ask me anything about Acme’s product, policies, or operating playbooks.</p><div className="widget-question">What is your P1 response SLA?</div><div className="widget-answer"><span className="widget-mini-mark"><Sparkles size={11} /></span><p>P1 incidents should be acknowledged within <strong>15 minutes</strong>. <span className="widget-citation">[1]</span></p></div></div><div className="widget-bubble-input">Ask a question… <Send size={13} /></div></div></div></div>
              <div className="widget-config surface-card"><div className="panel-kicker">INSTALLATION</div><h2>One line to go live</h2><p>Paste this snippet before the closing <code>&lt;/body&gt;</code> tag on any website.</p><div className="embed-code"><span><span className="code-muted">&lt;</span><span className="code-tag">script</span> <span className="code-prop">src</span><span className="code-muted">=</span><span className="code-string">"https://cdn.askdocs.ai/widget.js"</span> <span className="code-prop">data-kb</span><span className="code-muted">=</span><span className="code-string">"ops-handbook"</span><span className="code-muted">&gt;&lt;/</span><span className="code-tag">script</span><span className="code-muted">&gt;</span></span><button type="button" onClick={copyEmbed} aria-label="Copy embed snippet"><Copy size={15} /></button></div><div className="config-divider" /><div className="config-row"><span className="config-icon"><ShieldCheck size={15} /></span><div><strong>Grounded answers only</strong><p>Every response links back to a source chunk.</p></div><Check size={16} className="config-check" /></div><div className="config-row"><span className="config-icon"><Globe2 size={15} /></span><div><strong>Domain protection</strong><p>Only approved websites can load this widget.</p></div><button type="button" onClick={() => notify("Domain settings opened")}><ChevronRight size={16} /></button></div><button className="primary-btn full-width" type="button" onClick={() => notify("Widget customization opened")}><Settings2 size={15} /> Customize appearance</button></div>
            </section>
          )}

          <section className="pipeline-strip"><div className="pipeline-label"><span className="pipeline-icon"><Database size={15} /></span><div><strong>Your RAG pipeline is healthy</strong><span>FastAPI embeddings · Qdrant retrieval · Groq generation</span></div></div><div className="pipeline-steps"><span className="pipeline-step done"><span>1</span> Ingest</span><i /><span className="pipeline-step done"><span>2</span> Chunk</span><i /><span className="pipeline-step done"><span>3</span> Embed</span><i /><span className="pipeline-step done"><span>4</span> Retrieve</span><i /><span className="pipeline-step live"><span>5</span> Answer</span></div><button type="button" onClick={() => notify("Pipeline details opened")}><ArrowUpRight size={14} /> View pipeline</button></section>
        </div>
      </main>

      {showAddSource && <div className="modal-backdrop" onMouseDown={() => setShowAddSource(false)}><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="add-source-title" onMouseDown={(event) => event.stopPropagation()}><div className="modal-head"><div><div className="panel-kicker">KNOWLEDGE BASE</div><h2 id="add-source-title">Add a source</h2><p>Upload a file or connect a website to ground your answers.</p></div><button className="modal-close" type="button" onClick={() => setShowAddSource(false)} aria-label="Close"><X size={18} /></button></div><div className="source-tabs"><button className={sourceTab === "files" ? "active" : ""} type="button" onClick={() => setSourceTab("files")}><Upload size={16} /> Upload files</button><button className={sourceTab === "website" ? "active" : ""} type="button" onClick={() => setSourceTab("website")}><Globe2 size={16} /> Website URL</button></div><form onSubmit={addSource}>{sourceTab === "files" ? <label className="dropzone"><input type="file" accept=".pdf,.docx,.txt" onChange={(event) => setSourceInput(event.target.files?.[0]?.name ?? "")} /><span className="dropzone-icon"><Upload size={19} /></span><strong>{sourceInput || "Drop a file here, or browse"}</strong><small>PDF, DOCX, or TXT · up to 25 MB</small></label> : <label className="field-label"><span>Website URL</span><div className="input-with-icon"><Link2 size={16} /><input autoFocus value={sourceInput} onChange={(event) => setSourceInput(event.target.value)} placeholder="https://docs.example.com" /></div><small>We’ll crawl up to 20 pages on the same domain.</small></label>}<div className="modal-foot"><span><ShieldCheck size={14} /> Sources stay private to your workspace</span><div><button className="secondary-btn" type="button" onClick={() => setShowAddSource(false)}>Cancel</button><button className="primary-btn" type="submit" disabled={!sourceInput.trim()}><Plus size={16} /> Add source</button></div></div></form></div></div>}

      {showNewKb && <div className="modal-backdrop" onMouseDown={() => setShowNewKb(false)}><form className="modal-card small-modal" onSubmit={createKnowledgeBase} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><div className="modal-head"><div><div className="panel-kicker">WORKSPACE</div><h2>New knowledge base</h2><p>Start a focused source collection for a team or product.</p></div><button className="modal-close" type="button" onClick={() => setShowNewKb(false)} aria-label="Close"><X size={18} /></button></div><label className="field-label"><span>Name</span><input autoFocus value={knowledgeBaseName} onChange={(event) => setKnowledgeBaseName(event.target.value)} placeholder="e.g. Customer support" /></label><div className="new-kb-note"><span className="note-icon"><Sparkles size={15} /></span><span>Each knowledge base keeps its own sources, retrieval settings, and embed key.</span></div><div className="modal-foot"><span /> <div><button className="secondary-btn" type="button" onClick={() => setShowNewKb(false)}>Cancel</button><button className="primary-btn" type="submit"><Plus size={16} /> Create</button></div></div></form></div>}

      {toast && <div className="toast"><Check size={15} /> {toast}</div>}
    </div>
  );
}

function SlidersHorizontalIcon() {
  return <span className="sliders-icon"><span /><span /><span /></span>;
}
