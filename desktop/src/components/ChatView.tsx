import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  FileDiff,
  Folder,
  Loader2,
  Mic,
  Monitor,
  PanelLeft,
  Plus,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { ModelInfo } from "../bridge";

type Phase = "idle" | "thinking" | "review" | "done";

type Props = {
  rootName: string | null;
  hasEditor: boolean;
  mode: "Agent" | "Plan";
  onMode: (mode: "Agent" | "Plan") => void;
  request: string;
  onRequest: (value: string) => void;
  phase: Phase;
  plan: string[] | null;
  summary: string | null;
  fileLabel: string | null;
  resultText: string | null;
  errorText: string | null;
  contextFiles: string[];
  activeFile: string | null;
  lastRequest: string | null;
  models: ModelInfo[];
  selectedModel: ModelInfo | null;
  ready: boolean;
  providerNote: string | null;
  onSelectModel: (model: ModelInfo) => void;
  onOpenSettings: () => void;
  onToggleSidebar: () => void;
  onOpenFolder: () => void;
  onOpenEditor: () => void;
  onSubmit: () => void;
  onOpenDiff: () => void;
  onAccept: () => void;
  onDiscard: () => void;
};

function providerLabel(provider: string) {
  if (provider === "openrouter") return "OpenRouter";
  if (provider === "gateway") return "Vercel AI Gateway";
  return "Ollama · local";
}

export function ChatView(props: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [modelMenu, setModelMenu] = useState(false);

  const busy = props.phase === "thinking";
  const canSubmit = props.request.trim().length >= 8 && !!props.activeFile && !busy && props.ready;
  const empty =
    props.phase === "idle" && !props.lastRequest && !props.resultText && !props.errorText && !props.plan;

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [props.phase, props.plan, props.resultText, props.errorText, props.lastRequest]);

  useEffect(() => {
    if (!props.activeFile || empty) return;
    inputRef.current?.focus();
  }, [props.activeFile, empty]);

  const groups = useMemo(() => {
    const byProvider = new Map<string, ModelInfo[]>();
    for (const model of props.models) {
      const list = byProvider.get(model.provider) ?? [];
      list.push(model);
      byProvider.set(model.provider, list);
    }
    return [...byProvider.entries()];
  }, [props.models]);

  const planIdea = () => {
    props.onMode("Plan");
    inputRef.current?.focus();
  };

  return (
    <div className={`chat-view${empty ? " is-home" : ""}`}>
      <div className="chat-topbar">
        <div className="chat-topbar-title">
          <Sparkles size={14} />
          <span>New Chat</span>
        </div>
        <div className="chat-top-actions">
          {props.hasEditor ? (
            <button type="button" className="chip-button" onClick={props.onOpenEditor}>
              Editor <ArrowUpRight size={13} />
            </button>
          ) : null}
          <button type="button" className="icon-button" title="Settings (Ctrl+,)" onClick={props.onOpenSettings}>
            <Settings size={15} />
          </button>
          <button type="button" className="icon-button" title="Toggle sidebar (Ctrl+B)" onClick={props.onToggleSidebar}>
            <PanelLeft size={15} />
          </button>
        </div>
      </div>

      <div className="chat-scroll" ref={scroller}>
        {empty ? (
          <div className="chat-hero">
            <img src="./icon.png" alt="" className="chat-hero-logo" draggable={false} />
            <h1>What are we building?</h1>
            <p>Ask Anyway to plan or change code in your workspace.</p>
          </div>
        ) : (
          <div className="chat-thread">
            {props.lastRequest ? (
              <div className="chat-msg is-user">
                <div className="chat-bubble">{props.lastRequest}</div>
                {props.contextFiles.length ? (
                  <div className="context-chips">
                    {props.contextFiles.map((file) => (
                      <span className="context-chip" key={file} title={file}>
                        {file.split(/[\\/]/).pop()}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            {busy ? (
              <div className="chat-working">
                <Loader2 size={15} className="spin" />
                <span>{props.mode === "Plan" ? "Building a plan" : "Drafting a change"} with {props.selectedModel?.name ?? "the model"}…</span>
              </div>
            ) : null}

            {props.errorText ? <div className="agent-error">{props.errorText}</div> : null}

            {props.phase === "review" && props.plan ? (
              <div className="agent-card">
                <div className="agent-card-head">
                  <FileDiff size={15} />
                  <span>Proposed changes</span>
                  {props.fileLabel ? <span className="agent-file-pill">{props.fileLabel}</span> : null}
                </div>
                {props.summary ? <p className="agent-summary">{props.summary}</p> : null}
                <ol className="agent-plan">
                  {props.plan.map((step, index) => (
                    <li key={index}>
                      <span className="step-index">{index + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <div className="agent-card-actions">
                  <button type="button" className="primary-button" onClick={props.onAccept}>
                    <Check size={14} />
                    Accept
                  </button>
                  <button type="button" className="ghost-button" onClick={props.onOpenDiff}>
                    Review diff
                  </button>
                  <button type="button" className="ghost-button danger" onClick={props.onDiscard}>
                    <Trash2 size={14} />
                    Discard
                  </button>
                </div>
              </div>
            ) : null}

            {props.phase === "done" && props.resultText ? (
              <div className="agent-result">
                <Check size={15} />
                <span>{props.resultText}</span>
              </div>
            ) : null}

            {props.phase === "done" && !props.resultText && props.plan ? (
              <div className="agent-card">
                <div className="agent-card-head">
                  <FileDiff size={15} />
                  <span>Plan</span>
                </div>
                {props.summary ? <p className="agent-summary">{props.summary}</p> : null}
                <ol className="agent-plan">
                  {props.plan.map((step, index) => (
                    <li key={index}>
                      <span className="step-index">{index + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div className="composer-area">
        {props.rootName ? (
          <div className="composer-context">
            <span className="composer-chip">
              <Folder size={12} />
              {props.rootName}
            </span>
            {props.activeFile ? (
              <span className="composer-chip" title={props.activeFile}>
                <FileDiff size={12} />
                {props.activeFile.split(/[\\/]/).pop()}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="composer-card">
          <textarea
            ref={inputRef}
            className="composer-input"
            rows={empty ? 3 : 2}
            value={props.request}
            placeholder="Plan, Build, / for skills, @ for context"
            onChange={(event) => props.onRequest(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                if (canSubmit) props.onSubmit();
              }
              if (event.key === "Tab" && event.shiftKey && empty) {
                event.preventDefault();
                planIdea();
              }
            }}
          />
          <div className="composer-footer">
            <button type="button" className="composer-plus" title="Attachments are coming soon" disabled>
              <Plus size={15} />
            </button>
            <div className="composer-selects">
              <button
                type="button"
                className={`mode-pill${props.mode === "Plan" ? " is-plan" : ""}`}
                onClick={() => props.onMode(props.mode === "Agent" ? "Plan" : "Agent")}
                title="Toggle Agent / Plan mode"
              >
                {props.mode === "Agent" ? "Build" : "Plan"}
              </button>
              <div className="model-select">
                <button
                  type="button"
                  className={`model-pill${modelMenu ? " is-open" : ""}`}
                  onClick={() => setModelMenu((open) => !open)}
                >
                  <span className="model-dot" data-provider={props.selectedModel?.provider ?? "ollama"} />
                  <span className="model-name">{props.selectedModel?.name ?? "Choose model"}</span>
                  {props.selectedModel?.free ? <span className="free-badge">Free</span> : null}
                  <ChevronDown size={13} />
                </button>
                {modelMenu ? (
                  <>
                    <div className="menu-scrim" onClick={() => setModelMenu(false)} />
                    <div className="model-menu" role="menu">
                      {groups.map(([provider, models]) => (
                        <div className="model-group" key={provider}>
                          <div className="model-group-title">{providerLabel(provider)}</div>
                          {models.map((model) => (
                            <button
                              type="button"
                              key={model.id}
                              className={`model-row${model.id === props.selectedModel?.id ? " is-active" : ""}`}
                              onClick={() => {
                                props.onSelectModel(model);
                                setModelMenu(false);
                              }}
                            >
                              <span className="model-dot" data-provider={model.provider} />
                              <span className="model-row-main">
                                <span className="model-row-name">{model.name}</span>
                                <span className="model-row-note">{model.note}</span>
                              </span>
                              {model.free ? <span className="free-badge">Free</span> : null}
                              {model.id === props.selectedModel?.id ? <Check size={13} /> : null}
                            </button>
                          ))}
                        </div>
                      ))}
                      <button
                        type="button"
                        className="model-manage"
                        onClick={() => {
                          setModelMenu(false);
                          props.onOpenSettings();
                        }}
                      >
                        Manage models & keys…
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
            <button type="button" className="composer-icon" title="Voice input is coming soon" disabled>
              <Mic size={15} />
            </button>
            <button
              type="button"
              className="composer-send"
              disabled={!canSubmit}
              onClick={props.onSubmit}
              title={canSubmit ? "Send (Enter)" : "Describe a change first"}
            >
              {busy ? <Loader2 size={15} className="spin" /> : <ArrowUp size={15} />}
            </button>
          </div>
        </div>

        {empty ? (
          <div className="composer-below">
            <button type="button" className="plan-chip" onClick={planIdea}>
              Plan an idea <kbd>Shift+Tab</kbd>
            </button>
            {!props.rootName ? (
              <button type="button" className="context-pick" onClick={props.onOpenFolder}>
                <Monitor size={12} />
                This PC
              </button>
            ) : null}
          </div>
        ) : null}

        {!props.ready && props.providerNote ? (
          <button type="button" className="composer-warning" onClick={props.onOpenSettings}>
            {props.providerNote} <span>Open settings</span>
          </button>
        ) : null}
        {!props.activeFile ? <div className="composer-hint">Open a file from the sidebar to give the agent context.</div> : null}
      </div>

      <div className="chat-footnote">
        Agent mode researches your workspace with read-only access — proposed edits open as a diff and only apply when you accept.
      </div>
    </div>
  );
}
