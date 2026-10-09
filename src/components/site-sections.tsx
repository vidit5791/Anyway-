import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Code2, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { recommendFeatures, type Recommendation } from "@/lib/recommend.functions";

/* ---------- AI recommender ---------- */
const examples = [
  "I maintain a large TypeScript monorepo and spend hours reviewing PRs.",
  "Solo founder, I describe features in plain English and want working code.",
  "I live in the terminal and hate leaving it for an editor.",
];

export function Recommender() {
  const run = useServerFn(recommendFeatures);
  const [workflow, setWorkflow] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recs, setRecs] = useState<Recommendation[]>([]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true); setError(""); setRecs([]);
    try {
      const res = await run({ data: { workflow } });
      setRecs(res.recommendations);
      if (res.error) setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally { setLoading(false); }
  }

  return (
    <section className="recommend-section section wrap" id="recommend">
      <span className="mono-label eyebrow">Find your fit</span>
      <h2>Tell us how you work. We’ll point you to the right parts of Gridline.</h2>
      <form className="recommend-card" onSubmit={submit}>
        <textarea value={workflow} onChange={(e) => setWorkflow(e.target.value)} maxLength={1200} placeholder="Describe your stack, your team and the part of your day you’d hand off…" aria-label="Describe your workflow" />
        <div className="recommend-examples">{examples.map((x) => <button type="button" key={x} onClick={() => setWorkflow(x)}>{x}</button>)}</div>
        <div className="recommend-bar"><small>{workflow.length}/1200</small><button className="button button-dark" disabled={loading || workflow.trim().length < 10}>{loading ? "Thinking…" : "Recommend features"} <Sparkles /></button></div>
      </form>
      {error && <p className="recommend-error" role="alert">{error}</p>}
      {loading && <div className="recommend-grid">{[0, 1, 2].map((i) => <div key={i} className="rec-card skeleton" />)}</div>}
      {recs.length > 0 && <div className="recommend-grid">{recs.map((r, i) => <article className="rec-card" key={r.id} style={{ animationDelay: `${i * 90}ms` }}><small>0{i + 1}</small><h3>{r.name}</h3><p>{r.reason}</p></article>)}</div>}
    </section>
  );
}

/* ---------- App preview ---------- */
export function AppPreview() {
  return (
    <section className="preview-section section wrap" id="preview">
      <span className="mono-label eyebrow">The app</span>
      <h2>An editor, a plan and an agent, side by side.</h2>
      <Link className="button button-olive" to="/app">Open GridlineEditor <ArrowRight /></Link>
      <iframe className="workspace-preview" src="/app" title="GridlineEditor interactive workspace" loading="lazy" />
    </section>
  );
}

/* ---------- Download guide ---------- */
const platforms = {
  macOS: { file: "Gridline-x.y.z-universal.dmg", req: ["macOS [version] or later", "Apple silicon or Intel", "[X] GB RAM, [X] GB disk"], steps: ["Open the .dmg and drag Gridline to Applications.", "Launch Gridline and open a project folder.", "Optional: install the CLI from the command palette."] },
  Windows: { file: "Gridline-x.y.z-setup.exe", req: ["Windows [version] or later (64-bit)", "x64 or ARM64", "[X] GB RAM, [X] GB disk"], steps: ["Run the installer and follow the prompts.", "Launch Gridline from the Start menu.", "Open a folder or clone a repository."] },
  Linux: { file: "gridline_x.y.z_amd64.deb · .rpm · .AppImage", req: ["[Distribution / glibc version]", "x64 or ARM64", "[X] GB RAM, [X] GB disk"], steps: ["Install with your package manager, or mark the AppImage executable.", "Run gridline from your launcher or terminal.", "Open a folder or clone a repository."] },
} as const;
type Platform = keyof typeof platforms;

export function DownloadGuide() {
  const [os, setOs] = useState<Platform>("macOS");
  useEffect(() => { const ua = navigator.userAgent; if (/Win/.test(ua)) setOs("Windows"); else if (/Linux/.test(ua) && !/Android/.test(ua)) setOs("Linux"); }, []);
  const p = platforms[os];
  return (
    <section className="download-section section wrap" id="download">
      <span className="mono-label eyebrow">Download guide</span>
      <h2>Install Gridline in a couple of minutes.</h2>
      <div className="os-tabs" role="tablist">{(Object.keys(platforms) as Platform[]).map((k) => <button role="tab" aria-selected={k === os} key={k} onClick={() => setOs(k)}>{k}</button>)}</div>
      <div className="download-grid" key={os}>
        <div className="dl-card dl-main"><small>Installer</small><h3>Gridline for {os}</h3><code>{p.file}</code><a className="button button-olive" href="#download">Download for {os} <ArrowRight /></a><p className="placeholder-note">Version numbers and requirements are placeholders until release details are final.</p></div>
        <div className="dl-card"><small>System requirements</small><ul>{p.req.map((r) => <li key={r}>{r}</li>)}</ul></div>
        <div className="dl-card"><small>Setup</small><ol>{p.steps.map((s) => <li key={s}>{s}</li>)}</ol></div>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */
const faqs = [
  ["What does Gridline actually do?", "Gridline is a coding agent. It plans, asks clarifying questions, edits across files and shows its work as diffs and test results you can review."],
  ["Does my code leave my machine?", "Indexing runs locally and nothing leaves your machine unless you turn it on."],
  ["Which platforms are supported?", "Gridline is available for macOS, Windows and Linux. See the download guide for installer options."],
  ["Does it work with my existing tools?", "Yes. Gridline works with Git, your terminal, language servers and the keybindings you already use."],
  ["Can I use it from the terminal only?", "Yes. You can run agents from the command line and pick the results up in the editor later."],
  ["Do I need an account to download?", "No account is needed to download Gridline."],
  ["Will changes be applied without my approval?", "No. Every change arrives as a diff you can accept, reject or rework."],
  ["How do I get help?", "Email hello@substrate.dev — we read every message."],
];

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className="faq-section section wrap" id="faq">
      <h2>Questions, answered</h2>
      <div className="faq-list">{faqs.map(([q, a], i) => <div className={open === i ? "faq-item open" : "faq-item"} key={q}><button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<span>+</span></button><div className="faq-answer"><p>{a}</p></div></div>)}</div>
    </section>
  );
}

/* ---------- Code / Vibecode chooser ---------- */
export function PathChooser({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="chooser-backdrop" onClick={onClose}>
      <div className="chooser" role="dialog" aria-modal="true" aria-labelledby="chooser-title" onClick={(e) => e.stopPropagation()}>
        <button className="chooser-close" aria-label="Close" onClick={onClose}><X /></button>
        <span className="mono-label">Pick your path</span>
        <h3 id="chooser-title">How do you build?</h3>
        <div className="chooser-grid">
          <Link to="/app" onClick={onClose} className="path-card"><Code2 /><h4>Code</h4><p>Open your files, edit code and export your changes in GridlineEditor.</p><span>Open the editor <ArrowRight /></span></Link>
          <Link to="/app" onClick={onClose} className="path-card dark"><Sparkles /><h4>Vibecode</h4><p>Try the theme workflow: answer a question, approve a plan and review the diff. General agents are in development.</p><span>Try the workspace <ArrowRight /></span></Link>
        </div>
        <a className="chooser-dl" href="#download" onClick={onClose}>Or skip ahead to the download guide</a>
      </div>
    </div>
  );
}
