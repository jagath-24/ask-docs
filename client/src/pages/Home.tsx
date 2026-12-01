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
  Play,
  Palette,
  Lock,
  ExternalLink,
  RefreshCw,
  BarChart2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

type ViewMode = "chat" | "sources" | "widget" | "overview" | "settings";
type SourceTab = "files" | "website";
type Modal =
  | null
  | "domain"
  | "customize"
  | "pipeline"
  | "video"
  | "platform"
  | "getstarted"
  | "widget-chat";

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
  const [activeModal, setActiveModal] = useState<Modal>(null);
  const [settingsTab, setSettingsTab] = useState<"workspace" | "security" | "domains" | "integrations" | "notifications">("workspace");
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [sessionTimeout, setSessionTimeout] = useState("30");
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifIndex, setNotifIndex] = useState(true);
  const [notifQuery, setNotifQuery] = useState(false);
  const [widgetOpen, setWidgetOpen] = useState(true);
  const [widgetDraft, setWidgetDraft] = useState("");
  const [widgetMessages, setWidgetMessages] = useState<{ role: "user" | "bot"; text: string }[]>([
    { role: "bot", text: "Hi! Ask me anything about Acme's product, policies, or operating playbooks." },
  ]);
  const [widgetStreaming, setWidgetStreaming] = useState(false);
  const [domains, setDomains] = useState(["app.acme.io", "docs.acme.io"]);
  const [domainInput, setDomainInput] = useState("");
  const [accentColor, setAccentColor] = useState("#fe7d66");
  const [widgetTitle, setWidgetTitle] = useState("Ask Acme");
  const [widgetGreeting, setWidgetGreeting] = useState("Hi! Ask me anything about Acme's product, policies, or operating playbooks.");
  const [signupEmail, setSignupEmail] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, role: "user", content: "What's our incident response SLA for a P1 outage?" },
    { id: 2, role: "assistant", content: assistantAnswer, sources: [1, 2, 3] },
  ]);
  const streamTimer = useRef<number | null>(null);
  const widgetStreamTimer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (streamTimer.current) window.clearInterval(streamTimer.current);
      if (widgetStreamTimer.current) window.clearInterval(widgetStreamTimer.current);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const closeModal = () => setActiveModal(null);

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
      ? "I found a relevant passage in the on-call handbook: severity-one events should page the primary and secondary rotations together. [3]\n\nI can only answer from the connected knowledge base, so I'm keeping this response grounded in that source."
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

  const sendWidgetMessage = (text?: string) => {
    const question = (text ?? widgetDraft).trim();
    if (!question || widgetStreaming) return;
    const botAnswer = "P1 incidents should be acknowledged within **15 minutes**. An incident commander must be assigned within **30 minutes**. [1]";
    setWidgetMessages((m) => [...m, { role: "user", text: question }]);
    setWidgetDraft("");
    setWidgetStreaming(true);
    let display = "";
    let cursor = 0;
    setWidgetMessages((m) => [...m, { role: "bot", text: "" }]);
    widgetStreamTimer.current = window.setInterval(() => {
      cursor = Math.min(cursor + 6, botAnswer.length);
      display = botAnswer.slice(0, cursor).replace(/\*\*(.*?)\*\*/g, "$1");
      setWidgetMessages((m) => m.map((msg, i) => i === m.length - 1 ? { ...msg, text: display } : msg));
      if (cursor >= botAnswer.length) {
        window.clearInterval(widgetStreamTimer.current!);
        setWidgetStreaming(false);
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
    notify(`Knowledge base "${knowledgeBaseName.trim()}" created`);
  };

  const copyEmbed = async () => {
    await navigator.clipboard?.writeText('<script src="https://cdn.askdocs.ai/widget.js" data-kb="ops-handbook"></script>');
    notify("Embed snippet copied");
  };

  const addDomain = (e: FormEvent) => {
    e.preventDefault();
    const d = domainInput.trim().replace(/^https?:\/\//, "").split("/")[0];
    if (!d || domains.includes(d)) return;
    setDomains((prev) => [...prev, d]);
    setDomainInput("");
    notify(`${d} added to allowlist`);
  };

  const title = viewMode === "chat" ? "Ask your knowledge base" : viewMode === "sources" ? "Source library" : viewMode === "widget" ? "Embed AskDocs anywhere" : viewMode === "overview" ? "Workspace overview" : "Settings";
  const subtitle =
    viewMode === "chat"
      ? "Answers are grounded in your connected sources and always show their work."
      : viewMode === "sources"
        ? "Manage the documents and websites that power your answers."
        : viewMode === "widget"
          ? "Give your users a source-backed assistant without building another chat UI."
          : viewMode === "overview"
            ? "A snapshot of your knowledge bases, usage, and pipeline health."
            : "Configure your workspace, integrations, and account preferences.";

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

          <button className="workspace-select" type="button" onClick={() => notify("Workspace switcher is ready for your team")}>
            <span className="workspace-avatar">A</span>
            <span className="workspace-copy"><strong>Acme · Product & Ops</strong><small>Personal workspace</small></span>
            <ChevronDown size={15} />
          </button>

          <div className="nav-group">
            <div className="nav-label">Workspace</div>
            <button className={`side-nav-item ${viewMode === "overview" ? "active" : ""}`} type="button" onClick={() => setViewMode("overview")}><Activity size={16} /><span>Overview</span></button>
            <button className={`side-nav-item ${viewMode === "chat" ? "active" : ""}`} type="button" onClick={() => setViewMode("chat")}><MessageCircle size={16} /><span>AskDocs</span><span className="nav-count">1</span></button>
            <button className={`side-nav-item ${viewMode === "sources" ? "active" : ""}`} type="button" onClick={() => setViewMode("sources")}><FolderOpen size={16} /><span>Sources</span><span className="nav-count muted">{sources.length}</span></button>
            <button className={`side-nav-item ${viewMode === "widget" ? "active" : ""}`} type="button" onClick={() => setViewMode("widget")}><Code2 size={16} /><span>Embed widget</span></button>
          </div>

          <div className="nav-group manage-group">
            <div className="nav-label">Manage</div>
            <button className="side-nav-item" type="button" onClick={() => setShowNewKb(true)}><Plus size={16} /><span>New knowledge base</span></button>
            <button className={`side-nav-item ${viewMode === "settings" ? "active" : ""}`} type="button" onClick={() => setViewMode("settings")}><Settings2 size={16} /><span>Settings</span></button>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-heading"><span>Starter plan</span><ArrowUpRight size={14} /></div>
            <div className="plan-copy">2 of 3 knowledge bases used</div>
            <div className="plan-meter"><span /></div>
            <button type="button" onClick={() => setActiveModal("platform")}>View plan details <ChevronRight size={13} /></button>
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
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={13} /><strong>{viewMode === "chat" ? "AskDocs" : viewMode === "sources" ? "Sources" : viewMode === "widget" ? "Embed widget" : viewMode === "overview" ? "Overview" : "Settings"}</strong></div>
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
              <div className="eyebrow"><span className="eyebrow-line" />{viewMode === "chat" ? "GROUNDED CONVERSATION" : viewMode === "sources" ? "KNOWLEDGE MANAGEMENT" : viewMode === "widget" ? "DISTRIBUTION" : viewMode === "overview" ? "WORKSPACE" : "CONFIGURATION"}</div>
              <div className="page-title-row"><h1>{title}</h1><span className="live-badge"><span /> Live</span></div>
              <p>{subtitle}</p>
            </div>
            <div className="header-actions">
              {viewMode === "settings" ? (
                <button className="primary-btn" type="button" onClick={() => notify("Settings saved")}><Check size={15} /> Save changes</button>
              ) : (
                <>
                  <button className="secondary-btn" type="button" onClick={() => setViewMode("widget")}><Code2 size={16} /> Share widget</button>
                  <button className="primary-btn" type="button" onClick={() => setShowAddSource(true)}><Plus size={17} /> Add source</button>
                </>
              )}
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
              {/* ── Live Preview ── */}
              <div className="widget-preview surface-card">
                <div className="widget-preview-head">
                  <div><div className="panel-kicker">LIVE PREVIEW</div><h2>Customer-facing assistant</h2></div>
                  <span className="preview-state"><span /> Preview</span>
                </div>
                <div className="site-preview">
                  <div className="site-preview-nav">
                    <div className="site-logo"><span /> Acme</div>
                    <div className="site-links">
                      {["Platform", "Resources", "Pricing", "Company"].map((link) => (
                        <button key={link} type="button" className="site-nav-link" onClick={() => setActiveModal("platform")}>{link}</button>
                      ))}
                    </div>
                    <button type="button" className="site-cta-btn" onClick={() => setActiveModal("getstarted")}>Get started</button>
                  </div>
                  <div className="site-preview-body">
                    <span className="preview-tag">THE OPERATIONS PLATFORM</span>
                    <h3>Move faster with<br /><em>clearer answers.</em></h3>
                    <p>Give every team instant access to the knowledge they need to do their best work.</p>
                    <div className="preview-cta">
                      <button type="button" className="explore-btn" onClick={() => setActiveModal("platform")}>Explore platform <ArrowUpRight size={14} /></button>
                      <button type="button" className="watch-link" onClick={() => setActiveModal("video")}><span className="play-circle">▶</span> Watch overview</button>
                    </div>
                  </div>

                  {/* Widget bubble — interactive */}
                  {widgetOpen ? (
                    <div className="widget-bubble">
                      <div className="widget-bubble-head">
                        <span className="widget-mini-mark" style={{ background: accentColor }}><Sparkles size={12} /></span>
                        <strong>{widgetTitle}</strong>
                        <span className="widget-online"><span /> Online</span>
                        <button type="button" onClick={() => setWidgetOpen(false)} aria-label="Close widget" style={{ border: 0, background: "transparent", padding: 2, cursor: "pointer", marginLeft: "auto", color: "#abb5c3" }}><X size={14} /></button>
                      </div>
                      <div className="widget-bubble-body widget-bubble-scroll">
                        {widgetMessages.map((msg, i) => (
                          <div key={i}>
                            {msg.role === "bot" ? (
                              <div className="widget-answer" style={{ marginBottom: 8 }}>
                                <span className="widget-mini-mark" style={{ background: accentColor, flexShrink: 0 }}><Sparkles size={11} /></span>
                                <p dangerouslySetInnerHTML={{ __html: msg.text.replace(/\[(\d+)\]/g, '<span class="widget-citation">[$1]</span>') }} />
                              </div>
                            ) : (
                              <div className="widget-question">{msg.text}</div>
                            )}
                          </div>
                        ))}
                        {widgetStreaming && <div style={{ color: "#aab3c3", fontSize: 9, padding: "0 2px 6px 26px" }}>Thinking…</div>}
                      </div>
                      <div className="widget-bubble-input">
                        <input
                          value={widgetDraft}
                          onChange={(e) => setWidgetDraft(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sendWidgetMessage(); } }}
                          placeholder="Ask a question…"
                          style={{ flex: 1, border: 0, outline: "none", fontSize: 9, background: "transparent", color: "#3d4e6b" }}
                        />
                        <button type="button" onClick={() => sendWidgetMessage()} style={{ border: 0, background: "transparent", padding: 0, cursor: "pointer", color: accentColor }}>
                          <Send size={13} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="widget-reopen-btn"
                      onClick={() => setWidgetOpen(true)}
                      style={{ background: accentColor }}
                    >
                      <Sparkles size={15} />
                    </button>
                  )}
                </div>
              </div>

              {/* ── Config panel ── */}
              <div className="widget-config surface-card">
                <div className="panel-kicker">INSTALLATION</div>
                <h2>One line to go live</h2>
                <p>Paste this snippet before the closing <code>&lt;/body&gt;</code> tag on any website.</p>
                <div className="embed-code">
                  <span><span className="code-muted">&lt;</span><span className="code-tag">script</span> <span className="code-prop">src</span><span className="code-muted">=</span><span className="code-string">"https://cdn.askdocs.ai/widget.js"</span> <span className="code-prop">data-kb</span><span className="code-muted">=</span><span className="code-string">"ops-handbook"</span><span className="code-muted">&gt;&lt;/</span><span className="code-tag">script</span><span className="code-muted">&gt;</span></span>
                  <button type="button" onClick={copyEmbed} aria-label="Copy embed snippet"><Copy size={15} /></button>
                </div>
                <div className="config-divider" />
                <div className="config-row">
                  <span className="config-icon"><ShieldCheck size={15} /></span>
                  <div><strong>Grounded answers only</strong><p>Every response links back to a source chunk.</p></div>
                  <Check size={16} className="config-check" />
                </div>
                <div className="config-row" style={{ cursor: "pointer" }} onClick={() => setActiveModal("domain")}>
                  <span className="config-icon"><Globe2 size={15} /></span>
                  <div><strong>Domain protection</strong><p>{domains.length} approved domain{domains.length !== 1 ? "s" : ""} · click to manage</p></div>
                  <ChevronRight size={16} style={{ color: "#9aa7b8" }} />
                </div>
                <button className="primary-btn full-width" type="button" onClick={() => setActiveModal("customize")}>
                  <Palette size={15} /> Customize appearance
                </button>
              </div>
            </section>
          )}

          {viewMode === "overview" && (
            <section className="overview-layout">
              <div className="overview-kb-list surface-card">
                <div className="card-topbar">
                  <div className="card-heading">
                    <div className="card-heading-icon"><BookOpen size={17} /></div>
                    <div><strong>Knowledge bases</strong><span>Your team's connected collections</span></div>
                  </div>
                  <button className="primary-btn compact" type="button" onClick={() => setShowNewKb(true)}><Plus size={14} /> New</button>
                </div>
                {[
                  { name: "Operations handbook", sources: sources.length, chunks: 1284, queries: 47, color: "coral", active: true },
                  { name: "Customer support FAQ", sources: 6, chunks: 892, queries: 31, color: "violet", active: false },
                  { name: "Engineering runbooks", sources: 4, chunks: 503, queries: 12, color: "blue", active: false },
                ].map((kb) => (
                  <div className="overview-kb-row" key={kb.name}>
                    <span className={`table-source-icon ${kb.color}`}><BookOpen size={15} /></span>
                    <div className="overview-kb-info">
                      <strong>{kb.name}</strong>
                      <span>{kb.sources} sources · {kb.chunks.toLocaleString()} chunks</span>
                    </div>
                    <div className="overview-kb-stats">
                      <span className="overview-stat"><MessageCircle size={12} />{kb.queries} queries today</span>
                      {kb.active && <span className="live-badge"><span /> Active</span>}
                    </div>
                    <button className="secondary-btn compact" type="button" onClick={() => { setViewMode("chat"); notify(`Switched to ${kb.name}`); }}>Open <ChevronRight size={13} /></button>
                  </div>
                ))}
              </div>

              <div className="overview-right">
                <div className="surface-card overview-activity-card">
                  <div className="card-topbar" style={{ minHeight: 55 }}>
                    <div className="card-heading">
                      <div className="card-heading-icon"><Zap size={16} /></div>
                      <div><strong>Recent activity</strong></div>
                    </div>
                  </div>
                  <div className="overview-activity-list">
                    {[
                      { icon: <FileText size={13} />, text: "Incident response playbook re-indexed", time: "2m ago", color: "coral" },
                      { icon: <MessageCircle size={13} />, text: "47 questions answered today", time: "ongoing", color: "violet" },
                      { icon: <Upload size={13} />, text: "Support escalation matrix uploaded", time: "1h ago", color: "blue" },
                      { icon: <Globe2 size={13} />, text: "docs.acme.io crawl completed (12 pages)", time: "4h ago", color: "green" },
                      { icon: <ShieldCheck size={13} />, text: "All systems operational", time: "checked 5m ago", color: "green" },
                    ].map((item, i) => (
                      <div className="overview-activity-item" key={i}>
                        <span className={`table-source-icon ${item.color}`} style={{ width: 24, height: 24, borderRadius: 6, flexShrink: 0 }}>{item.icon}</span>
                        <span className="overview-activity-text">{item.text}</span>
                        <span className="overview-activity-time">{item.time}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="surface-card overview-usage-card">
                  <div className="overview-usage-head"><strong>Starter plan usage</strong><button type="button" onClick={() => setActiveModal("platform")} className="overview-upgrade-btn">Upgrade <ArrowUpRight size={12} /></button></div>
                  {[
                    { label: "Knowledge bases", used: 2, total: 3, pct: 66 },
                    { label: "Sources", used: sources.length + 5, total: 25, pct: Math.round(((sources.length + 5) / 25) * 100) },
                    { label: "Questions / month", used: 312, total: 500, pct: 62 },
                  ].map((item) => (
                    <div className="overview-usage-row" key={item.label}>
                      <div className="overview-usage-label"><span>{item.label}</span><span>{item.used} / {item.total}</span></div>
                      <div className="plan-meter" style={{ marginTop: 5 }}><span style={{ width: `${item.pct}%` }} /></div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {viewMode === "settings" && (
            <section className="settings-layout">
              <div className="settings-nav surface-card">
                {([
                  { icon: <Users size={15} />, label: "Workspace", tab: "workspace" },
                  { icon: <ShieldCheck size={15} />, label: "Security", tab: "security" },
                  { icon: <Globe2 size={15} />, label: "Domains", tab: "domains" },
                  { icon: <Database size={15} />, label: "Integrations", tab: "integrations" },
                  { icon: <Bell size={15} />, label: "Notifications", tab: "notifications" },
                ] as const).map((item) => (
                  <button key={item.tab} className={`settings-nav-item ${settingsTab === item.tab ? "active" : ""}`} type="button" onClick={() => setSettingsTab(item.tab)}>
                    {item.icon}<span>{item.label}</span>
                  </button>
                ))}
              </div>

              <div className="settings-content">

                {/* ── Workspace tab ── */}
                {settingsTab === "workspace" && (<>
                  <div className="surface-card settings-section">
                    <div className="settings-section-head"><strong>Workspace details</strong><span>Update your workspace name and display preferences.</span></div>
                    <div className="settings-fields">
                      <label className="field-label"><span>Workspace name</span><input defaultValue="Acme · Product & Ops" /></label>
                      <label className="field-label"><span>Display slug</span><input defaultValue="acme-product-ops" /></label>
                      <label className="field-label"><span>Timezone</span>
                        <select style={{ padding: "10px 11px", fontSize: 11, border: "1px solid #dfe6ee", borderRadius: 7, color: "#42536e", outline: 0 }}>
                          <option>UTC</option><option>America/New_York</option><option>Europe/London</option><option>Asia/Tokyo</option>
                        </select>
                      </label>
                    </div>
                    <div className="modal-foot" style={{ marginTop: 18 }}>
                      <span />
                      <button className="primary-btn" type="button" onClick={() => notify("Workspace details saved")}><Check size={14} /> Save changes</button>
                    </div>
                  </div>

                  <div className="surface-card settings-section">
                    <div className="settings-section-head"><strong>Members</strong><span>Manage who has access to this workspace.</span></div>
                    <div className="settings-members">
                      {[
                        { name: "Jordan Lee", email: "jordan@acme.io", role: "Admin", initials: "JL" },
                        { name: "Sam Rivera", email: "sam@acme.io", role: "Editor", initials: "SR" },
                        { name: "Alex Kim", email: "alex@acme.io", role: "Viewer", initials: "AK" },
                      ].map((member) => (
                        <div className="settings-member-row" key={member.email}>
                          <div className="settings-member-avatar">{member.initials}</div>
                          <div className="settings-member-info"><strong>{member.name}</strong><span>{member.email}</span></div>
                          <span className="type-pill">{member.role}</span>
                          <button className="row-menu" type="button" onClick={() => notify(`Member options for ${member.name}`)}><MoreHorizontal size={16} /></button>
                        </div>
                      ))}
                    </div>
                    <button className="secondary-btn compact" style={{ marginTop: 14 }} type="button" onClick={() => notify("Invite email sent")}><Plus size={14} /> Invite member</button>
                  </div>

                  <div className="surface-card settings-section">
                    <div className="settings-section-head"><strong>API keys</strong><span>Use these keys to call the AskDocs API from your own applications.</span></div>
                    <div className="settings-api-row">
                      <div className="embed-code" style={{ flex: 1, marginTop: 0 }}>
                        <span style={{ fontFamily: "DM Mono, monospace", fontSize: 10, color: "#9fbbef" }}>sk-ask-••••••••••••••••••••••••••••••••••••</span>
                        <button type="button" onClick={() => { navigator.clipboard?.writeText("sk-ask-demo-key"); notify("API key copied"); }} aria-label="Copy key"><Copy size={14} /></button>
                      </div>
                      <button className="secondary-btn compact" type="button" onClick={() => notify("New API key generated")}><Plus size={14} /> New key</button>
                    </div>
                  </div>

                  <div className="surface-card settings-section settings-danger">
                    <div className="settings-section-head"><strong>Danger zone</strong><span>Irreversible actions — proceed with care.</span></div>
                    <button className="secondary-btn compact settings-danger-btn" type="button" onClick={() => notify("Contact support to delete your workspace")}>Delete workspace</button>
                  </div>
                </>)}

                {/* ── Security tab ── */}
                {settingsTab === "security" && (<>
                  <div className="surface-card settings-section">
                    <div className="settings-section-head"><strong>Two-factor authentication</strong><span>Add a second layer of protection to all workspace member accounts.</span></div>
                    <div className="settings-toggle-row">
                      <div>
                        <strong>Require 2FA for all members</strong>
                        <p>Members who haven't set up 2FA will be locked out until they do.</p>
                      </div>
                      <button
                        type="button"
                        className={`toggle-btn ${twoFAEnabled ? "on" : ""}`}
                        onClick={() => { setTwoFAEnabled((v) => !v); notify(twoFAEnabled ? "2FA requirement removed" : "2FA required for all members"); }}
                        aria-pressed={twoFAEnabled}
                      >
                        <span />
                      </button>
                    </div>
                  </div>

                  <div className="surface-card settings-section">
                    <div className="settings-section-head"><strong>Session timeout</strong><span>Automatically sign members out after a period of inactivity.</span></div>
                    <label className="field-label" style={{ maxWidth: 260 }}>
                      <span>Timeout after</span>
                      <select value={sessionTimeout} onChange={(e) => setSessionTimeout(e.target.value)} style={{ padding: "10px 11px", fontSize: 11, border: "1px solid #dfe6ee", borderRadius: 7, color: "#42536e", outline: 0 }}>
                        <option value="15">15 minutes</option>
                        <option value="30">30 minutes</option>
                        <option value="60">1 hour</option>
                        <option value="480">8 hours</option>
                        <option value="0">Never</option>
                      </select>
                    </label>
                    <div className="modal-foot" style={{ marginTop: 18 }}>
                      <span />
                      <button className="primary-btn" type="button" onClick={() => notify(`Session timeout set to ${sessionTimeout === "0" ? "never" : sessionTimeout + " minutes"}`)}><Check size={14} /> Save</button>
                    </div>
                  </div>

                  <div className="surface-card settings-section">
                    <div className="settings-section-head"><strong>Active sessions</strong><span>Devices currently signed in to your workspace.</span></div>
                    {[
                      { device: "Chrome on macOS", location: "San Francisco, US", time: "Now · current session" },
                      { device: "Safari on iPhone", location: "San Francisco, US", time: "2h ago" },
                      { device: "Firefox on Windows", location: "New York, US", time: "Yesterday" },
                    ].map((s) => (
                      <div className="settings-session-row" key={s.device}>
                        <div className="settings-session-info">
                          <strong>{s.device}</strong>
                          <span>{s.location} · {s.time}</span>
                        </div>
                        {!s.time.includes("current") && (
                          <button className="secondary-btn compact settings-danger-btn" type="button" style={{ fontSize: 9 }} onClick={() => notify(`${s.device} session revoked`)}>Revoke</button>
                        )}
                        {s.time.includes("current") && <span className="live-badge"><span />Active</span>}
                      </div>
                    ))}
                    <button className="secondary-btn compact settings-danger-btn" style={{ marginTop: 14 }} type="button" onClick={() => notify("All other sessions revoked")}>Revoke all other sessions</button>
                  </div>
                </>)}

                {/* ── Domains tab ── */}
                {settingsTab === "domains" && (<>
                  <div className="surface-card settings-section">
                    <div className="settings-section-head"><strong>Allowed domains</strong><span>Only these domains can load your embedded widget. Requests from any other origin are blocked.</span></div>
                    <div className="domain-list" style={{ marginTop: 0 }}>
                      {domains.map((d) => (
                        <div className="domain-row" key={d}>
                          <Lock size={13} className="domain-icon" />
                          <span className="domain-name">{d}</span>
                          <button type="button" className="domain-remove" onClick={() => { setDomains((prev) => prev.filter((x) => x !== d)); notify(`${d} removed`); }} aria-label="Remove domain"><X size={13} /></button>
                        </div>
                      ))}
                      {domains.length === 0 && <p style={{ color: "#a0abbb", fontSize: 10, padding: "10px 0" }}>No domains added — widget loads on any origin.</p>}
                    </div>
                    <form onSubmit={addDomain} style={{ marginTop: 14 }}>
                      <label className="field-label">
                        <span>Add a domain</span>
                        <div className="input-with-icon">
                          <Globe2 size={16} />
                          <input value={domainInput} onChange={(e) => setDomainInput(e.target.value)} placeholder="app.example.com or *.example.com" />
                        </div>
                      </label>
                      <div className="modal-foot" style={{ marginTop: 14 }}>
                        <span><ShieldCheck size={13} /> Wildcard subdomains supported</span>
                        <button className="primary-btn" type="submit" disabled={!domainInput.trim()}><Plus size={14} /> Add domain</button>
                      </div>
                    </form>
                  </div>

                  <div className="surface-card settings-section">
                    <div className="settings-section-head"><strong>CORS policy</strong><span>Control which HTTP methods and headers are allowed from embedded origins.</span></div>
                    <div className="settings-toggle-row">
                      <div><strong>Allow credentials</strong><p>Permit cookies and auth headers from allowed domains.</p></div>
                      <button type="button" className="toggle-btn on" onClick={() => notify("CORS credentials setting updated")} aria-pressed={true}><span /></button>
                    </div>
                  </div>
                </>)}

                {/* ── Integrations tab ── */}
                {settingsTab === "integrations" && (<>
                  <div className="surface-card settings-section">
                    <div className="settings-section-head"><strong>Connected integrations</strong><span>Connect external tools to sync sources automatically.</span></div>
                    {[
                      { name: "Notion", desc: "Sync pages and databases as sources", icon: "N", connected: true, color: "violet" },
                      { name: "Google Drive", desc: "Import Docs, Sheets, and PDFs", icon: "G", connected: false, color: "blue" },
                      { name: "Confluence", desc: "Pull spaces and pages from Confluence Cloud", icon: "C", connected: false, color: "coral" },
                      { name: "Slack", desc: "Answer questions directly in Slack channels", icon: "S", connected: false, color: "green" },
                    ].map((intg) => (
                      <div className="settings-intg-row" key={intg.name}>
                        <span className={`table-source-icon ${intg.color}`} style={{ width: 32, height: 32, borderRadius: 8, fontSize: 13, fontWeight: 700, color: "white", display: "grid", placeItems: "center" }}>{intg.icon}</span>
                        <div className="settings-member-info">
                          <strong>{intg.name}</strong>
                          <span>{intg.desc}</span>
                        </div>
                        {intg.connected ? (
                          <button className="secondary-btn compact settings-danger-btn" type="button" style={{ fontSize: 9 }} onClick={() => notify(`${intg.name} disconnected`)}>Disconnect</button>
                        ) : (
                          <button className="primary-btn compact" type="button" onClick={() => notify(`${intg.name} OAuth flow started`)}><Plus size={12} /> Connect</button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="surface-card settings-section">
                    <div className="settings-section-head"><strong>Webhooks</strong><span>Receive a POST request whenever a source is indexed or a question is answered.</span></div>
                    <label className="field-label">
                      <span>Webhook URL</span>
                      <div className="input-with-icon">
                        <ExternalLink size={16} />
                        <input placeholder="https://your-server.com/webhook" />
                      </div>
                    </label>
                    <div className="modal-foot" style={{ marginTop: 14 }}>
                      <span><ShieldCheck size={13} /> Signed with HMAC-SHA256</span>
                      <button className="primary-btn" type="button" onClick={() => notify("Webhook saved")}><Check size={14} /> Save webhook</button>
                    </div>
                  </div>
                </>)}

                {/* ── Notifications tab ── */}
                {settingsTab === "notifications" && (<>
                  <div className="surface-card settings-section">
                    <div className="settings-section-head"><strong>Email notifications</strong><span>Choose what activity triggers an email to workspace admins.</span></div>
                    {[
                      { label: "Source indexing complete", desc: "When a file or website finishes indexing.", state: notifEmail, set: setNotifEmail },
                      { label: "New source added", desc: "When any member uploads or connects a source.", state: notifIndex, set: setNotifIndex },
                      { label: "Weekly query digest", desc: "A summary of questions asked each week.", state: notifQuery, set: setNotifQuery },
                    ].map((n) => (
                      <div className="settings-toggle-row" key={n.label}>
                        <div><strong>{n.label}</strong><p>{n.desc}</p></div>
                        <button
                          type="button"
                          className={`toggle-btn ${n.state ? "on" : ""}`}
                          onClick={() => { n.set((v: boolean) => !v); notify(`"${n.label}" ${n.state ? "disabled" : "enabled"}`); }}
                          aria-pressed={n.state}
                        ><span /></button>
                      </div>
                    ))}
                    <div className="modal-foot" style={{ marginTop: 18 }}>
                      <span />
                      <button className="primary-btn" type="button" onClick={() => notify("Notification preferences saved")}><Check size={14} /> Save preferences</button>
                    </div>
                  </div>

                  <div className="surface-card settings-section">
                    <div className="settings-section-head"><strong>Notification email</strong><span>Digest emails are sent to this address.</span></div>
                    <label className="field-label" style={{ maxWidth: 340 }}>
                      <span>Email address</span>
                      <input type="email" defaultValue="jordan@acme.io" />
                    </label>
                    <div className="modal-foot" style={{ marginTop: 14 }}>
                      <span />
                      <button className="primary-btn" type="button" onClick={() => notify("Notification email updated")}><Check size={14} /> Save</button>
                    </div>
                  </div>
                </>)}

              </div>
            </section>
          )}

          <section className="pipeline-strip">
            <div className="pipeline-label">
              <span className="pipeline-icon"><Database size={15} /></span>
              <div><strong>Your RAG pipeline is healthy</strong><span>FastAPI embeddings · Qdrant retrieval · Groq generation</span></div>
            </div>
            <div className="pipeline-steps">
              <span className="pipeline-step done"><span>1</span> Ingest</span><i />
              <span className="pipeline-step done"><span>2</span> Chunk</span><i />
              <span className="pipeline-step done"><span>3</span> Embed</span><i />
              <span className="pipeline-step done"><span>4</span> Retrieve</span><i />
              <span className="pipeline-step live"><span>5</span> Answer</span>
            </div>
            <button type="button" onClick={() => setActiveModal("pipeline")}><ArrowUpRight size={14} /> View pipeline</button>
          </section>
        </div>
      </main>

      {/* ══════════ MODALS ══════════ */}

      {/* Add source */}
      {showAddSource && <div className="modal-backdrop" onMouseDown={() => setShowAddSource(false)}><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="add-source-title" onMouseDown={(event) => event.stopPropagation()}><div className="modal-head"><div><div className="panel-kicker">KNOWLEDGE BASE</div><h2 id="add-source-title">Add a source</h2><p>Upload a file or connect a website to ground your answers.</p></div><button className="modal-close" type="button" onClick={() => setShowAddSource(false)} aria-label="Close"><X size={18} /></button></div><div className="source-tabs"><button className={sourceTab === "files" ? "active" : ""} type="button" onClick={() => setSourceTab("files")}><Upload size={16} /> Upload files</button><button className={sourceTab === "website" ? "active" : ""} type="button" onClick={() => setSourceTab("website")}><Globe2 size={16} /> Website URL</button></div><form onSubmit={addSource}>{sourceTab === "files" ? <label className="dropzone"><input type="file" accept=".pdf,.docx,.txt" onChange={(event) => setSourceInput(event.target.files?.[0]?.name ?? "")} /><span className="dropzone-icon"><Upload size={19} /></span><strong>{sourceInput || "Drop a file here, or browse"}</strong><small>PDF, DOCX, or TXT · up to 25 MB</small></label> : <label className="field-label"><span>Website URL</span><div className="input-with-icon"><Link2 size={16} /><input autoFocus value={sourceInput} onChange={(event) => setSourceInput(event.target.value)} placeholder="https://docs.example.com" /></div><small>We'll crawl up to 20 pages on the same domain.</small></label>}<div className="modal-foot"><span><ShieldCheck size={14} /> Sources stay private to your workspace</span><div><button className="secondary-btn" type="button" onClick={() => setShowAddSource(false)}>Cancel</button><button className="primary-btn" type="submit" disabled={!sourceInput.trim()}><Plus size={16} /> Add source</button></div></div></form></div></div>}

      {/* New KB */}
      {showNewKb && <div className="modal-backdrop" onMouseDown={() => setShowNewKb(false)}><form className="modal-card small-modal" onSubmit={createKnowledgeBase} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><div className="modal-head"><div><div className="panel-kicker">WORKSPACE</div><h2>New knowledge base</h2><p>Start a focused source collection for a team or product.</p></div><button className="modal-close" type="button" onClick={() => setShowNewKb(false)} aria-label="Close"><X size={18} /></button></div><label className="field-label"><span>Name</span><input autoFocus value={knowledgeBaseName} onChange={(event) => setKnowledgeBaseName(event.target.value)} placeholder="e.g. Customer support" /></label><div className="new-kb-note"><span className="note-icon"><Sparkles size={15} /></span><span>Each knowledge base keeps its own sources, retrieval settings, and embed key.</span></div><div className="modal-foot"><span /> <div><button className="secondary-btn" type="button" onClick={() => setShowNewKb(false)}>Cancel</button><button className="primary-btn" type="submit"><Plus size={16} /> Create</button></div></div></form></div>}

      {/* Domain protection modal */}
      {activeModal === "domain" && (
        <div className="modal-backdrop" onMouseDown={closeModal}>
          <div className="modal-card" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="panel-kicker">WIDGET SECURITY</div>
                <h2>Domain protection</h2>
                <p>Only these domains can load your embedded widget. Requests from other origins are blocked.</p>
              </div>
              <button className="modal-close" type="button" onClick={closeModal} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="domain-list">
              {domains.map((d) => (
                <div className="domain-row" key={d}>
                  <Lock size={13} className="domain-icon" />
                  <span className="domain-name">{d}</span>
                  <button type="button" className="domain-remove" onClick={() => { setDomains((prev) => prev.filter((x) => x !== d)); notify(`${d} removed`); }} aria-label="Remove domain"><X size={13} /></button>
                </div>
              ))}
              {domains.length === 0 && <p style={{ color: "#a0abbb", fontSize: 10, padding: "10px 0" }}>No domains added — widget loads on any origin.</p>}
            </div>
            <form onSubmit={addDomain} style={{ marginTop: 14 }}>
              <label className="field-label">
                <span>Add a domain</span>
                <div className="input-with-icon">
                  <Globe2 size={16} />
                  <input autoFocus value={domainInput} onChange={(e) => setDomainInput(e.target.value)} placeholder="app.example.com" />
                </div>
              </label>
              <div className="modal-foot">
                <span><ShieldCheck size={14} /> Wildcard subdomains supported (*.example.com)</span>
                <div>
                  <button className="secondary-btn" type="button" onClick={closeModal}>Close</button>
                  <button className="primary-btn" type="submit" disabled={!domainInput.trim()}><Plus size={15} /> Add domain</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customize appearance modal */}
      {activeModal === "customize" && (
        <div className="modal-backdrop" onMouseDown={closeModal}>
          <div className="modal-card" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="panel-kicker">WIDGET</div>
                <h2>Customize appearance</h2>
                <p>Changes update the live preview instantly.</p>
              </div>
              <button className="modal-close" type="button" onClick={closeModal} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="customize-fields">
              <label className="field-label">
                <span>Widget title</span>
                <input value={widgetTitle} onChange={(e) => setWidgetTitle(e.target.value)} />
              </label>
              <label className="field-label">
                <span>Greeting message</span>
                <input value={widgetGreeting} onChange={(e) => setWidgetGreeting(e.target.value)} />
              </label>
              <label className="field-label">
                <span>Accent color</span>
                <div className="color-picker-row">
                  {["#fe7d66", "#8d7bff", "#5d9bf2", "#45c58b", "#1d2b4c", "#f59e0b"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`color-swatch ${accentColor === c ? "selected" : ""}`}
                      style={{ background: c }}
                      onClick={() => setAccentColor(c)}
                      aria-label={`Set accent color to ${c}`}
                    />
                  ))}
                  <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="color-custom-input" title="Custom color" />
                </div>
              </label>
            </div>
            <div className="modal-foot">
              <span><Sparkles size={14} /> Preview updates live in the widget panel</span>
              <div>
                <button className="secondary-btn" type="button" onClick={closeModal}>Cancel</button>
                <button className="primary-btn" type="button" onClick={() => { closeModal(); notify("Appearance saved"); }}><Check size={15} /> Save</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Video modal */}
      {activeModal === "video" && (
        <div className="modal-backdrop" onMouseDown={closeModal}>
          <div className="modal-card" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="panel-kicker">PRODUCT OVERVIEW</div>
                <h2>Watch overview</h2>
              </div>
              <button className="modal-close" type="button" onClick={closeModal} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="video-placeholder">
              <div className="video-play-icon"><Play size={28} /></div>
              <p>How AskDocs grounds every answer in your sources</p>
              <span>3 min · no signup required</span>
            </div>
            <div className="modal-foot">
              <span />
              <button className="primary-btn" type="button" onClick={() => { closeModal(); notify("Opening full video…"); }}>
                <ExternalLink size={14} /> Open full screen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Platform / plan details modal */}
      {activeModal === "platform" && (
        <div className="modal-backdrop" onMouseDown={closeModal}>
          <div className="modal-card" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="panel-kicker">PLATFORM</div>
                <h2>AskDocs platform</h2>
                <p>Source-grounded AI for every team. Pick the plan that fits your scale.</p>
              </div>
              <button className="modal-close" type="button" onClick={closeModal} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="plan-cards-grid">
              {[
                { name: "Starter", price: "Free", features: ["3 knowledge bases", "25 sources", "500 questions/mo", "Embed widget"], current: true },
                { name: "Team", price: "$49/mo", features: ["Unlimited knowledge bases", "200 sources", "5,000 questions/mo", "Custom branding", "Priority support"], current: false },
                { name: "Enterprise", price: "Custom", features: ["Unlimited everything", "SSO & SAML", "On-prem option", "SLA guarantee", "Dedicated CSM"], current: false },
              ].map((plan) => (
                <div className={`plan-option ${plan.current ? "current" : ""}`} key={plan.name}>
                  <div className="plan-option-head">
                    <strong>{plan.name}</strong>
                    {plan.current && <span className="current-badge">Current</span>}
                    <span className="plan-price">{plan.price}</span>
                  </div>
                  <ul className="plan-feature-list">
                    {plan.features.map((f) => <li key={f}><CheckCircle2 size={12} />{f}</li>)}
                  </ul>
                  <button
                    className={plan.current ? "secondary-btn" : "primary-btn"}
                    type="button"
                    style={{ width: "100%", marginTop: 14, justifyContent: "center" }}
                    onClick={() => { closeModal(); notify(plan.current ? "You're on the Starter plan" : `Upgrade to ${plan.name} started`); }}
                  >
                    {plan.current ? "Current plan" : `Upgrade to ${plan.name}`}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Get started modal */}
      {activeModal === "getstarted" && (
        <div className="modal-backdrop" onMouseDown={closeModal}>
          <form className="modal-card small-modal" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); closeModal(); notify(`Welcome! Check your inbox at ${signupEmail}`); }}>
            <div className="modal-head">
              <div>
                <div className="panel-kicker">GET STARTED</div>
                <h2>Try AskDocs free</h2>
                <p>No credit card required. Up and running in 2 minutes.</p>
              </div>
              <button className="modal-close" type="button" onClick={closeModal} aria-label="Close"><X size={18} /></button>
            </div>
            <label className="field-label" style={{ marginTop: 16 }}>
              <span>Work email</span>
              <input autoFocus type="email" value={signupEmail} onChange={(e) => setSignupEmail(e.target.value)} placeholder="you@company.com" required />
            </label>
            <div className="new-kb-note" style={{ marginTop: 14 }}>
              <span className="note-icon"><ShieldCheck size={15} /></span>
              <span>Free forever on Starter. No spam — ever.</span>
            </div>
            <div className="modal-foot">
              <span />
              <div>
                <button className="secondary-btn" type="button" onClick={closeModal}>Cancel</button>
                <button className="primary-btn" type="submit" disabled={!signupEmail.trim()}><Sparkles size={14} /> Create free account</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Pipeline details modal */}
      {activeModal === "pipeline" && (
        <div className="modal-backdrop" onMouseDown={closeModal}>
          <div className="modal-card" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="panel-kicker">RAG PIPELINE</div>
                <h2>Pipeline details</h2>
                <p>Live status of every stage in your retrieval-augmented generation flow.</p>
              </div>
              <button className="modal-close" type="button" onClick={closeModal} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="pipeline-detail-list">
              {[
                { step: "Ingest", desc: "Files and URLs accepted via API or dashboard", status: "healthy", latency: "—", provider: "AskDocs storage" },
                { step: "Chunk", desc: "Documents split into ~400-token semantic chunks", status: "healthy", latency: "1.2s avg", provider: "AskDocs chunker" },
                { step: "Embed", desc: "Chunks vectorised with text-embedding-3-small", status: "healthy", latency: "0.4s avg", provider: "FastAPI / OpenAI" },
                { step: "Retrieve", desc: "Top-k nearest neighbours from vector store", status: "healthy", latency: "18ms avg", provider: "Qdrant" },
                { step: "Answer", desc: "LLM generates grounded response with citations", status: "live", latency: "1.1s avg", provider: "Groq / Llama 3" },
              ].map((s, i) => (
                <div className="pipeline-detail-row" key={s.step}>
                  <div className={`pipeline-detail-num ${s.status}`}>{i + 1}</div>
                  <div className="pipeline-detail-info">
                    <strong>{s.step}</strong>
                    <span>{s.desc}</span>
                    <span className="pipeline-detail-meta">{s.provider} · {s.latency}</span>
                  </div>
                  <span className={`pipeline-detail-badge ${s.status}`}>
                    {s.status === "live" ? <AlertCircle size={12} /> : <CheckCircle2 size={12} />}
                    {s.status === "live" ? "Live" : "Healthy"}
                  </span>
                </div>
              ))}
            </div>
            <div className="modal-foot">
              <span><RefreshCw size={13} /> Last checked 5s ago</span>
              <button className="secondary-btn" type="button" onClick={closeModal}>Close</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast"><Check size={15} /> {toast}</div>}
    </div>
  );
}

function SlidersHorizontalIcon() {
  return <span className="sliders-icon"><span /><span /><span /></span>;
}
