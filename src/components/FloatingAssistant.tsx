import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bot,
  Send,
  User,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Copy,
  Check,
  Plus,
  RefreshCw,
  X,
  MessageCircle,
} from 'lucide-react';
import {
  askAssistant,
  buildProjectContext,
  checkAssistantHealth,
  type AssistantChatTurn,
  type AssistantHealthState,
} from '../services/assistantApi';
import type { SavedAnalysis } from '../types/brief';

export type AssistantRole = 'public' | 'workspace-owner' | 'client';

interface FloatingAssistantProps {
  role: AssistantRole;
  /** Currently authorised project — used as assistant context. */
  project?: SavedAnalysis;
}

interface DisplayTurn extends AssistantChatTurn {
  at: number;
}

const PUBLIC_PROMPTS = [
  'What is BriefReady and how does it work?',
  'Explain artificial intelligence with examples.',
  'Help me understand React.',
  'Write a professional email.',
  'Compare Python and Java.',
  'Help me debug my code.',
];

const OWNER_PROMPTS = [
  'Explain my current project.',
  'What information is still required?',
  'Which requirements need clarification first?',
  'Are there contradictory statements?',
  'What decisions are still pending?',
  'Identify potential scope risks.',
];

const CLIENT_PROMPTS = [
  'Explain my current project.',
  'What information is still required?',
  'Which questions are awaiting my response?',
  'What does this project brief mean?',
  'Why is this question being asked?',
  'What happens when I request a change?',
];

// ---------------------------------------------------------------------------
// Lightweight Markdown renderer (headings, lists, tables, code, inline marks)
// ---------------------------------------------------------------------------

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const pattern = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\n]+\*)|(_[^_\n]+_)/g;
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) {
      nodes.push(<React.Fragment key={`${keyPrefix}-t${k++}`}>{text.slice(last, m.index)}</React.Fragment>);
    }
    const token = m[0];
    if (token.startsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-c${k++}`}
          className="rounded px-1 py-0.5 font-mono text-[0.85em]"
          style={{ background: 'rgba(32,169,154,0.14)', color: '#0F5E56' }}
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**')) {
      nodes.push(<strong key={`${keyPrefix}-b${k++}`}>{token.slice(2, -2)}</strong>);
    } else {
      nodes.push(<em key={`${keyPrefix}-i${k++}`}>{token.slice(1, -1)}</em>);
    }
    last = m.index + token.length;
  }
  if (last < text.length) {
    nodes.push(<React.Fragment key={`${keyPrefix}-t${k++}`}>{text.slice(last)}</React.Fragment>);
  }
  return nodes;
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?[\s:|-]+\|?\s*$/.test(line) && line.includes('-');
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

function renderMarkdown(text: string): React.ReactNode[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (/^```/.test(line.trim())) {
      const lang = line.trim().slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <div key={key++} className="my-2 overflow-hidden rounded-lg border" style={{ borderColor: 'rgba(20,43,59,0.2)' }}>
          {lang && (
            <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-white" style={{ background: '#142B3B' }}>
              {lang}
            </div>
          )}
          <pre className="overflow-x-auto p-3 text-[12px] leading-relaxed" style={{ background: '#101D29', color: '#D8F3EE' }}>
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const content = renderInline(heading[2], `h${key}`);
      const cls =
        level === 1
          ? 'text-[15px] font-extrabold mt-3 mb-1'
          : level === 2
          ? 'text-sm font-bold mt-3 mb-1'
          : 'text-[13px] font-bold mt-2 mb-0.5';
      blocks.push(<div key={key++} className={cls} style={{ color: '#142B3B' }}>{content}</div>);
      i++;
      continue;
    }

    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const header = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={key++} className="my-2 overflow-x-auto rounded-lg border" style={{ borderColor: 'rgba(20,43,59,0.2)' }}>
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr style={{ background: 'rgba(32,169,154,0.15)' }}>
                {header.map((cell, ci) => (
                  <th key={ci} className="border-b px-2.5 py-1.5 text-left font-bold" style={{ borderColor: 'rgba(20,43,59,0.2)', color: '#142B3B' }}>
                    {renderInline(cell, `th${key}-${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} style={ri % 2 === 1 ? { background: 'rgba(32,169,154,0.06)' } : undefined}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="border-b px-2.5 py-1.5 align-top" style={{ borderColor: 'rgba(20,43,59,0.1)', color: '#2A3B47' }}>
                      {renderInline(cell, `td${key}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (/^\s*[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*•]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={key++} className="my-1.5 list-disc space-y-1 pl-5">
          {items.map((item, ii) => (
            <li key={ii} className="leading-relaxed">{renderInline(item, `ul${key}-${ii}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={key++} className="my-1.5 list-decimal space-y-1 pl-5">
          {items.map((item, ii) => (
            <li key={ii} className="leading-relaxed">{renderInline(item, `ol${key}-${ii}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote key={key++} className="my-2 border-l-4 pl-3 py-1" style={{ borderColor: '#F4775B', background: 'rgba(244,119,91,0.08)' }}>
          {quote.map((q, qi) => (
            <p key={qi} className="leading-relaxed" style={{ color: '#5A4636' }}>{renderInline(q, `q${key}-${qi}`)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    if (line.trim() === '') {
      i++;
      continue;
    }

    const para: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^```/.test(lines[i].trim()) &&
      !/^(#{1,4})\s+/.test(lines[i]) &&
      !/^\s*[-*•]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !(lines[i].includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      para.push(lines[i]);
      i++;
    }
    blocks.push(
      <p key={key++} className="my-1 leading-relaxed" style={{ color: '#22333F' }}>
        {renderInline(para.join(' '), `p${key}`)}
      </p>
    );
  }

  return blocks;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const HEALTH_LABELS: Record<AssistantHealthState, string> = {
  checking: 'Connecting to BriefReady AI...',
  connected: 'AI Assistant is ready.',
  ai_not_configured: 'AI configuration is incomplete. Please contact the administrator.',
  unavailable: 'Unable to connect right now. Please try again.',
};

const ROLE_LABELS: Record<AssistantRole, string> = {
  public: 'Guest',
  'workspace-owner': 'Workspace Owner',
  client: 'Client',
};

function newConversationId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `conv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatTime(at: number): string {
  return new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export const FloatingAssistant: React.FC<FloatingAssistantProps> = ({
  role,
  project,
}) => {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<DisplayTurn[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<AssistantHealthState>('checking');
  const [conversationId, setConversationId] = useState<string>(() => newConversationId());
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [unread, setUnread] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const prompts =
    role === 'public' ? PUBLIC_PROMPTS : role === 'workspace-owner' ? OWNER_PROMPTS : CLIENT_PROMPTS;

  const context = useMemo(
    () =>
      project && role !== 'public' ? buildProjectContext(project, role) : undefined,
    [project, role]
  );

  const refreshHealth = async () => {
    setHealth('checking');
    const result = await checkAssistantHealth();
    setHealth(result.state);
  };

  useEffect(() => {
    void refreshHealth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (
      error &&
      (error.includes('not reachable') ||
        error.includes('starting or unavailable') ||
        error.includes('Unable to reach'))
    ) {
      void refreshHealth();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    });
  };

  const send = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || loading) return;
    setError(null);
    const now = Date.now();
    const nextTurns: DisplayTurn[] = [
      ...turns,
      { role: 'user', content: trimmed, at: now },
    ];
    setTurns(nextTurns);
    setInput('');
    setLoading(true);
    scrollToBottom();

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const outcome = await askAssistant({
      role: role === 'public' ? 'public' : role,
      message: trimmed,
      conversationId,
      projectId: project?.id,
      projectContext: context,
      history: nextTurns.slice(0, -1).map(({ role: r, content }) => ({ role: r, content })),
      signal: controller.signal,
    });
    setLoading(false);
    if (outcome.ok) {
      setConversationId(outcome.conversationId || conversationId);
      setTurns((prev) => [...prev, { role: 'assistant', content: outcome.reply, at: Date.now() }]);
      if (!open) setUnread(true);
      if (health !== 'connected') void refreshHealth();
    } else {
      setError(outcome.message);
      if (outcome.kind !== 'cancelled') {
        setTurns((prev) => prev.slice(0, -1));
        setInput(trimmed);
      }
    }
    scrollToBottom();
  };

  const startNewConversation = () => {
    abortRef.current?.abort();
    setTurns([]);
    setError(null);
    setInput('');
    setConversationId(newConversationId());
  };

  const copyReply = async (idx: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx((c) => (c === idx ? null : c)), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const hasProject = Boolean(project && role !== 'public');
  const aiBlocked = health === 'ai_not_configured';
  const welcomeText =
    role === 'public'
      ? "Hello! I'm your BriefReady AI Assistant. I can answer general questions, help with programming and writing, and explain how BriefReady turns rough project requests into clear briefs. What would you like to know?"
      : role === 'workspace-owner'
      ? "Hello! I'm your BriefReady AI Assistant. Ask me about this project — missing information, clarification priorities, scope risks — or anything else. What would you like to know?"
      : "Hello! I'm your BriefReady AI Assistant. I can explain your project requirements, questions and brief in plain language — or answer general questions. What would you like to know?";

  const widget = (
    <>
      {/* Floating action button */}
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) {
            setUnread(false);
            requestAnimationFrame(scrollToBottom);
          }
        }}
        aria-label={open ? 'Close AI Assistant' : 'Open AI Assistant'}
        className="fixed bottom-5 right-5 z-[90] w-14 h-14 rounded-full flex items-center justify-center text-white shadow-[0_10px_30px_-8px_rgba(20,43,59,0.6)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        style={{
          background: 'linear-gradient(135deg,#142B3B 0%,#1E4A5A 55%,#20A99A 140%)',
        }}
      >
        {open ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
        {!open && unread && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#F4775B] border-2 border-white" />
        )}
        {!open && health === 'checking' && (
          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#A99AEF] border-2 border-white animate-pulse" />
        )}
      </button>

      {/* Chat panel */}
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="BriefReady AI Assistant"
          className="fixed z-[90] flex flex-col overflow-hidden rounded-2xl shadow-[0_24px_60px_-20px_rgba(20,43,59,0.55)] border"
          style={{
            borderColor: 'rgba(20,43,59,0.2)',
            background: '#F6F1E8',
            right: '1.25rem',
            bottom: '5.5rem',
            width: 'min(400px, calc(100vw - 2.5rem))',
            height: 'min(600px, calc(100dvh - 8rem))',
          }}
        >
          {/* Header */}
          <div
            className="px-4 py-3.5 flex items-center justify-between gap-2 shrink-0"
            style={{ background: 'linear-gradient(110deg,#142B3B 0%,#1E4A5A 55%,#20A99A 140%)' }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(246,241,232,0.15)' }}>
                <Bot className="w-5 h-5" style={{ color: '#A99AEF' }} />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">BriefReady AI Assistant</div>
                <div className="text-[11px] truncate" style={{ color: 'rgba(246,241,232,0.75)' }}>
                  Your Intelligent AI Companion · {ROLE_LABELS[role]}
                  {project && role !== 'public' ? ` · ${project.projectName}` : ''}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={startNewConversation}
                disabled={turns.length === 0}
                className="p-1.5 rounded-lg text-white/85 hover:bg-white/15 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
                title="New conversation"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-white/85 hover:bg-white/15 cursor-pointer transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Health strip — only when not connected */}
          {health !== 'connected' && (
            <div
              className="px-4 py-2 flex items-center gap-2 text-[11px] font-semibold shrink-0"
              style={{
                background:
                  health === 'checking'
                    ? 'rgba(169,154,239,0.18)'
                    : health === 'ai_not_configured'
                    ? 'rgba(244,119,91,0.15)'
                    : 'rgba(244,119,91,0.15)',
                color: health === 'checking' ? '#3A2E6E' : '#8A3B22',
              }}
            >
              {health === 'checking' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5" />
              )}
              <span className="flex-1">{HEALTH_LABELS[health]}</span>
              {health === 'unavailable' && (
                <button
                  type="button"
                  onClick={() => void refreshHealth()}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold"
                  style={{ background: 'rgba(255,255,255,0.7)', color: '#142B3B' }}
                >
                  <RefreshCw className="w-3 h-3" /> Retry
                </button>
              )}
            </div>
          )}

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3.5" style={{ background: '#F6F1E8' }}>
            {turns.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3" style={{ background: 'rgba(32,169,154,0.15)' }}>
                  <Sparkles className="w-6 h-6" style={{ color: '#20A99A' }} />
                </div>
                <p className="text-sm font-bold" style={{ color: '#142B3B' }}>
                  Your BriefReady AI Assistant
                </p>
                <p className="mt-1 text-xs leading-relaxed max-w-[300px]" style={{ color: 'rgba(20,43,59,0.6)' }}>
                  {welcomeText}
                </p>
                {health === 'connected' && (
                  <div className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold" style={{ color: '#1E7A55' }}>
                    <CheckCircle2 className="w-3 h-3" /> AI Assistant is ready.
                  </div>
                )}
                <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                  {prompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => send(p)}
                      disabled={loading || aiBlocked}
                      className="rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                      style={{
                        borderColor: 'rgba(32,169,154,0.4)',
                        background: '#FFFFFF',
                        color: '#0F5E56',
                      }}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {turns.map((turn, i) => (
              <div key={i} className={`flex gap-2 ${turn.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div
                  className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    background: turn.role === 'user' ? '#142B3B' : 'rgba(32,169,154,0.18)',
                    color: turn.role === 'user' ? '#F6F1E8' : '#0F5E56',
                  }}
                >
                  {turn.role === 'user' ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
                </div>
                <div className={`flex flex-col ${turn.role === 'user' ? 'items-end' : 'items-start'} max-w-[82%]`}>
                  <div
                    className="rounded-2xl px-3 py-2 text-[13px]"
                    style={
                      turn.role === 'user'
                        ? { background: '#142B3B', color: '#F6F1E8', borderBottomRightRadius: 4 }
                        : {
                            background: '#FFFFFF',
                            color: '#22333F',
                            border: '1px solid rgba(20,43,59,0.12)',
                            borderBottomLeftRadius: 4,
                            boxShadow: '0 1px 3px rgba(20,43,59,0.08)',
                          }
                    }
                  >
                    {turn.role === 'assistant' ? renderMarkdown(turn.content) : <p className="leading-relaxed whitespace-pre-wrap">{turn.content}</p>}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 px-1">
                    <span className="text-[9px] font-medium" style={{ color: 'rgba(20,43,59,0.45)' }}>
                      {formatTime(turn.at)}
                    </span>
                    {turn.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => void copyReply(i, turn.content)}
                        className="inline-flex items-center gap-0.5 text-[9px] font-semibold cursor-pointer"
                        style={{ color: 'rgba(15,94,86,0.7)' }}
                      >
                        {copiedIdx === i ? <><Check className="w-2.5 h-2.5" /> Copied</> : <><Copy className="w-2.5 h-2.5" /> Copy</>}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex gap-2">
                <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0" style={{ background: 'rgba(32,169,154,0.18)', color: '#0F5E56' }}>
                  <Bot className="w-3 h-3" />
                </div>
                <div className="rounded-2xl px-3.5 py-2.5" style={{ background: '#FFFFFF', border: '1px solid rgba(20,43,59,0.12)', borderBottomLeftRadius: 4 }}>
                  <span className="flex gap-1">
                    {[0, 1, 2].map((d) => (
                      <span
                        key={d}
                        className="w-1.5 h-1.5 rounded-full animate-bounce"
                        style={{ background: '#20A99A', animationDelay: `${d * 150}ms` }}
                      />
                    ))}
                  </span>
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[11px]" style={{ borderColor: 'rgba(244,119,91,0.4)', background: 'rgba(244,119,91,0.1)', color: '#8A3B22' }}>
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span className="flex-1">{error}</span>
                {health === 'unavailable' && (
                  <button type="button" onClick={() => void refreshHealth()} className="shrink-0 font-bold underline cursor-pointer">
                    Retry
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Suggested prompts while chatting */}
          {turns.length > 0 && !loading && (
            <div className="px-3 pt-2 flex flex-wrap gap-1.5 shrink-0">
              {prompts.slice(0, 3).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => send(p)}
                  disabled={aiBlocked}
                  className="rounded-full px-2.5 py-1 text-[10px] font-semibold cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                  style={{ background: 'rgba(32,169,154,0.12)', color: '#0F5E56' }}
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="px-3 py-2.5 flex items-end gap-2 shrink-0 border-t"
            style={{ borderColor: 'rgba(20,43,59,0.12)', background: '#EFE7D8' }}
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              placeholder={
                aiBlocked
                  ? 'AI is not configured — contact the administrator'
                  : hasProject
                  ? 'Ask about this project or anything else…'
                  : 'Ask me anything…'
              }
              disabled={aiBlocked}
              className="flex-1 resize-none rounded-xl border px-3 py-2 text-[13px] focus:outline-none"
              style={{
                borderColor: 'rgba(20,43,59,0.2)',
                background: '#FFFFFF',
                color: '#142B3B',
              }}
            />
            <button
              type="submit"
              disabled={!input.trim() || loading || aiBlocked}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white disabled:opacity-45 disabled:pointer-events-none cursor-pointer transition-all hover:brightness-110"
              style={{ background: 'linear-gradient(135deg,#142B3B,#20A99A)' }}
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );

  return typeof document !== 'undefined' ? createPortal(widget, document.body) : null;
};
