import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import * as Dialog from '@radix-ui/react-dialog';
import { diffLines } from 'diff';
import { ArrowLeft, ArrowUp, Bell, CheckCircle2, ChevronDown, ChevronRight, Clock, Cloud, Download, FileCode2, Files, FolderOpen, GitBranch, Import, Infinity, MessageSquare, PanelLeft, PanelRight, Plus, Search, Terminal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import mark from '@/assets/gridline-mark.png.asset.json';
import { sampleFiles, themeProposal, type WorkspaceFile } from '@/lib/workspace-files';
import './workspace.css';

function IconButton({ label, children, onClick }: { label: string; children: ReactNode; onClick: () => void }) {
  return <Button variant="ghost" size="icon" className="ws-icon" title={label} aria-label={label} onClick={onClick}>{children}</Button>;
}
const initialPlan = 'Add dark theme variables in styles.css\nUse the variables for the page background\nReview the changes before applying';
export function GridlineWorkspace() {
  const [project, setProject] = useState('');
  const [files, setFiles] = useState<WorkspaceFile[]>(sampleFiles);
  const [tabs, setTabs] = useState<string[]>([]);
  const [active, setActive] = useState('');
  const [sidebar, setSidebar] = useState(true);
  const [agent, setAgent] = useState(true);
  const [view, setView] = useState('files');
  const [search, setSearch] = useState('');
  const [quickOpen, setQuickOpen] = useState(false);
  const [terminal, setTerminal] = useState(false);
  const [output, setOutput] = useState('Browser workspace — no local shell connected.\n');
  const [command, setCommand] = useState('');
  const [notice, setNotice] = useState('');
  const [prompt, setPrompt] = useState('');
  const [request, setRequest] = useState('');
  const [mode, setMode] = useState('Agent');
  const [phase, setPhase] = useState<'idle'|'question'|'approved'|'review'|'done'|'unsupported'>('idle');
  const [systemTheme, setSystemTheme] = useState(true);
  const [planText, setPlanText] = useState(initialPlan);
  const [editingPlan, setEditingPlan] = useState(false);
  const [proposal, setProposal] = useState<{ name: string; before: string; after: string } | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [result, setResult] = useState('');
  const upload = useRef<HTMLInputElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const current = files.find(f => f.name === active);
  const changed = files.filter(f => f.content !== f.saved);
  const reviewing = proposal?.name === active;

  function openFile(name: string) { setActive(name); setTabs(t => t.includes(name) ? t : [...t, name]); setQuickOpen(false); }
  function enter() { setProject('gridline-demo'); setTabs([]); setActive(''); }
  function newAgent() { if (!project) enter(); setAgent(true); setPrompt(''); setRequest(''); setPhase('idle'); setResult(''); }
  function exportFile() {
    if (!current) { setNotice('Open a file to export.'); return; }
    const url = URL.createObjectURL(new Blob([current.content], { type:'text/plain' }));
    const a = document.createElement('a'); a.href=url; a.download=current.name.split('/').pop() ?? current.name; a.click(); URL.revokeObjectURL(url);
  }
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(t); }, [notice]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key.toLowerCase() === 'p') { e.preventDefault(); if (project) { setSearch(''); setQuickOpen(true); } }
      if (e.key.toLowerCase() === 'j') { e.preventDefault(); setTerminal(t => !t); }
      if (e.shiftKey && e.key.toLowerCase() === 'l') { e.preventDefault(); newAgent(); }
      if (e.key.toLowerCase() === 's') { e.preventDefault(); exportFile(); }
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  });
  function submit() {
    if (!prompt.trim() || proposal) return;
    setRequest(prompt.trim()); setHistory(h => [prompt.trim(), ...h]); setPrompt(''); setEditingPlan(false); setPlanText(initialPlan);
    if (/theme|dark|light|background/i.test(prompt) && files.some(f => f.name === 'styles.css')) setPhase('question');
    else setPhase('unsupported');
  }
  function approve() {
    const css = files.find(f => f.name === 'styles.css'); if (!css) return;
    setProposal({ name:css.name, before:css.content, after:themeProposal(css.content, systemTheme) });
    openFile(css.name); setSidebar(false); setPhase('review');
  }
  function resolve(accept: boolean) {
    if (!proposal) return;
    if (accept) setFiles(fs => fs.map(f => f.name === proposal.name ? { ...f, content:proposal.after } : f));
    setResult(accept ? 'Changes accepted. Export styles.css to keep your changes.' : 'Changes rejected. Your original file is unchanged.');
    setProposal(null); setPhase('done');
  }
  const menuActions: Record<string, { label: string; action: () => void }[]> = {
    File:[{label:'Open sample project',action:enter},{label:'Import files…',action:() => upload.current?.click()},{label:'Export current file',action:exportFile},{label:'Close project',action:() => setProject('')}],
    View:[{label:'Toggle sidebar',action:() => setSidebar(s => !s)},{label:'Toggle terminal',action:() => setTerminal(s => !s)},{label:'Toggle agent panel',action:() => setAgent(s => !s)}],
    Go:[{label:'Go to file…',action:() => {setSearch('');setQuickOpen(true);}}],
    Terminal:[{label:'Open browser console',action:() => setTerminal(true)}],
    Help:[{label:'About Gridline',action:() => setNotice('Gridline · made by Substrate · browser workspace in development')}],
  };
  return <div className="workspace">
    <input hidden ref={upload} type="file" multiple accept=".js,.ts,.tsx,.jsx,.html,.css,.json,.md,.txt,.py,.rs,.go,.yml,.yaml" onChange={async e => {
      const selected = Array.from(e.target.files ?? []); if (!selected.length) return;
      if (selected.some(f => f.size > 1024 * 1024)) {setNotice('Choose text files smaller than 1 MB each.'); return;}
      const imported = await Promise.all(selected.map(async f => {const content=await f.text();return {name:f.name,content,saved:content};}));
      setFiles(fs => [...fs.filter(f => !imported.some(i => i.name === f.name)), ...imported]); setProject('local-workspace'); openFile(imported[0]?.name ?? ''); e.target.value='';
    }} />
    <header className="ws-top">
      <Link to="/" title="Back to website" className="ws-logo"><img src={mark.url} alt="Gridline" /></Link>
      {Object.entries(menuActions).map(([name, actions]) => <Dropdown.Root key={name}><Dropdown.Trigger asChild><Button variant="ghost" className={`ws-menu-trigger ${['Go','Terminal','Help'].includes(name) ? 'ws-desktop-menu' : ''}`}>{name}</Button></Dropdown.Trigger><Dropdown.Portal><Dropdown.Content className="ws-menu" align="start" sideOffset={4}>{actions.map(a => <Dropdown.Item key={a.label} className="ws-menu-item" onSelect={a.action}>{a.label}</Dropdown.Item>)}</Dropdown.Content></Dropdown.Portal></Dropdown.Root>)}
      <IconButton label="Toggle sidebar" onClick={() => setSidebar(s => !s)}><PanelLeft /></IconButton>
      <div className="ws-top-title">{project ? `${project} — Gridline` : 'Gridline'}</div>
      <small>In development</small>
      <IconButton label="New agent" onClick={newAgent}><Plus /></IconButton>
      <IconButton label="Toggle agent panel" onClick={() => setAgent(a => !a)}><PanelRight /></IconButton>
      <IconButton label="Close project" onClick={() => setProject('')}><X /></IconButton>
    </header>
    {!project ? <main className="ws-welcome"><div className="ws-welcome-inner">
      <div className="ws-wordmark"><span className="ws-logo"><img src={mark.url} alt="" /></span><h1>GRIDLINE</h1></div>
      <p className="ws-subtitle">GridlineEditor · Browser workspace</p>
      <div className="ws-start-grid">
        <Button variant="ghost" onClick={() => upload.current?.click()}><FolderOpen />Open project files</Button>
        <Button variant="ghost" onClick={enter}><Import />Open sample project</Button>
        <Button variant="ghost" onClick={() => setNotice('SSH connections are in development.')}><Terminal />Connect via SSH · Planned</Button>
        <Button variant="ghost" className="ws-dark" onClick={() => setNotice('Cloud agents are in development.')}><Cloud />Cloud agents · Planned</Button>
      </div>
      <div className="ws-recent"><h2>Sample project</h2><Button variant="ghost" onClick={enter}>gridline-demo <span>Theme toggle · 5 files</span></Button></div>
      <Link className="ws-welcome-bottom" to="/">Back to Gridline <ArrowLeft className="inline" /></Link>
    </div></main> : <main className="ws-ide">
      {sidebar && <aside className="ws-sidebar"><div className="ws-activities">{[['files',Files],['search',Search],['changes',GitBranch]].map(([name, Icon]) => {const key=String(name);const Symbol=Icon as typeof Files;return <Button key={key} variant="ghost" size="icon" className={`ws-icon ${view===key?'ws-active':''}`} title={key} aria-label={key} onClick={() => setView(key)}><Symbol /></Button>;})}</div>
        <div className="ws-files"><div className="ws-heading"><ChevronDown />{view==='files'?project:view==='changes'?'Source control':'Search files'}</div>
          {view==='search' && <input className="ws-input" aria-label="Search files" placeholder="Search" value={search} onChange={e => setSearch(e.target.value)} />}
          {view==='files' && <><div className="ws-folder"><ChevronRight />.github</div><div className="ws-folder"><ChevronRight />assets</div></>}
          {(view==='changes'?changed:files.filter(f => view!=='search'||f.name.toLowerCase().includes(search.toLowerCase()))).map(f => <Button variant="ghost" className={`ws-file ${active===f.name?'ws-active':''}`} key={f.name} onClick={() => openFile(f.name)}><FileCode2 />{f.name}{f.content!==f.saved?' •':''}</Button>)}
          {view==='changes' && !changed.length && <p className="ws-note">No changes.</p>}
        </div>
        <details className="ws-detail"><summary>Outline</summary><p>{current?.content.match(/(?:function|class)\s+\w+/g)?.join(', ') || 'No symbols in the open file.'}</p></details>
        <details className="ws-detail"><summary>Timeline</summary><p>{result || 'No changes reviewed yet.'}</p></details>
      </aside>}
      <section className="ws-editor">
        <div className="ws-tabs">{tabs.map(name => <div key={name} className={`ws-tab ${active===name?'on':''}`}><Button variant="ghost" onClick={() => openFile(name)}>{name}{files.find(f=>f.name===name)?.content!==files.find(f=>f.name===name)?.saved?' •':''}</Button><Button variant="ghost" className="ws-close" aria-label={`Close ${name}`} onClick={() => {const next=tabs.filter(t=>t!==name);setTabs(next);if(active===name)setActive(next.at(-1)??'');}}><X /></Button></div>)}</div>
        {current ? <>{reviewing && proposal ? <><div className="ws-review-bar"><span>Proposed changes · {current.name}</span><Button variant="outline" onClick={() => resolve(false)}>Reject</Button><Button onClick={() => resolve(true)}>Accept</Button></div><div className="ws-diff" aria-label="Proposed file changes">{diffLines(proposal.before,proposal.after).flatMap((part,i)=>part.value.replace(/\n$/,'').split('\n').map((line,j)=><div key={`${i}-${j}`} className={`ws-diff-line ${part.added?'added':part.removed?'removed':''}`}><span>{j+1}</span><i>{part.added?'+':part.removed?'−':' '}</i>{line||' '}</div>))}</div></> : <><div className="ws-edit-bar"><span>{current.name} · {current.content!==current.saved?'Modified':'Unchanged'}</span><Button variant="ghost" onClick={() => setFiles(fs=>fs.map(f=>f.name===active?{...f,content:f.saved}:f))}>Revert</Button><Button variant="ghost" onClick={exportFile}><Download />Export</Button></div><div className="ws-code-wrap"><div className="ws-line-numbers" ref={gutter}>{current.content.split('\n').map((_,i)=><div key={i}>{i+1}</div>)}</div><textarea spellCheck={false} className="ws-code-input" aria-label={`Edit ${current.name}`} value={current.content} onScroll={e=>{if(gutter.current)gutter.current.scrollTop=e.currentTarget.scrollTop;}} onChange={e=>{const content=e.target.value;setFiles(fs=>fs.map(f=>f.name===active?{...f,content}:f));}} onKeyDown={e=>{if(e.key==='Tab'){e.preventDefault();const el=e.currentTarget,start=el.selectionStart,end=el.selectionEnd;setFiles(fs=>fs.map(f=>f.name===active?{...f,content:f.content.slice(0,start)+'  '+f.content.slice(end)}:f));requestAnimationFrame(()=>el.setSelectionRange(start+2,start+2));}}} /></div></>}</> : <div className="ws-empty"><img src={mark.url} alt="Gridline" /><div className="ws-empty-actions"><Button variant="ghost" onClick={newAgent}>New Agent <kbd>Ctrl Shift L</kbd></Button><Button variant="ghost" onClick={()=>setTerminal(t=>!t)}>Show Terminal <kbd>Ctrl J</kbd></Button><Button variant="ghost" onClick={()=>{setSearch('');setQuickOpen(true);}}>Search Files <kbd>Ctrl P</kbd></Button><Button variant="ghost" onClick={()=>upload.current?.click()}>Import Files <Plus /></Button></div></div>}
        {terminal && <section className="ws-terminal"><header>Browser console <IconButton label="Close terminal" onClick={()=>setTerminal(false)}><X /></IconButton></header><pre>{output}</pre><form onSubmit={e=>{e.preventDefault();const response=command==='ls'?files.map(f=>f.name).join('\n'):command==='pwd'?`/${project}`:command==='help'?'Available commands: ls, pwd, clear, help':'Shell execution is in development.';setOutput(o=>command==='clear'?'':o+'$ '+command+'\n'+response+'\n');setCommand('');}}>$ <input aria-label="Terminal command" value={command} onChange={e=>setCommand(e.target.value)} /></form></section>}
      </section>
      {agent && <aside className="ws-agent"><header className="ws-agent-header"><MessageSquare /><span>{request?request.slice(0,24):'New Agent'}</span><IconButton label="Reset agent" onClick={newAgent}><Plus /></IconButton><Dropdown.Root><Dropdown.Trigger asChild><Button variant="ghost" size="icon" className="ws-icon" title="History" aria-label="History"><Clock /></Button></Dropdown.Trigger><Dropdown.Portal><Dropdown.Content className="ws-menu" align="end">{history.length?history.map((h,i)=><Dropdown.Item key={i} className="ws-menu-item" onSelect={()=>setPrompt(h)}>{h.slice(0,50)}</Dropdown.Item>):<div className="ws-menu-item">No conversations yet.</div>}</Dropdown.Content></Dropdown.Portal></Dropdown.Root><IconButton label="Close agent panel" onClick={()=>setAgent(false)}><X /></IconButton></header>
        <div className="ws-messages">
          {!request && <div className="ws-agent-intro"><h2>Plans before patches.</h2><p>Theme workflow · Interactive example</p><Button variant="ghost" onClick={()=>setPrompt('Add a dark theme to this project')}>Add a dark theme to this project <ArrowUp /></Button></div>}
          {request && <div className="ws-user-message">{request}</div>}
          {phase==='unsupported' && <p className="ws-note">General coding agents are in development. The working example supports adding a dark theme to styles.css.</p>}
          {['question','approved','review','done'].includes(phase) && <div><span className="ws-agent-label">Theme example · styles.css</span><div className="ws-plan"><h3>Plan · 1 file</h3>{editingPlan?<textarea aria-label="Edit plan" value={planText} onChange={e=>setPlanText(e.target.value)} />:planText.split('\n').map((s,i)=><div key={i} className="ws-plan-step"><CheckCircle2 />{s}</div>)}<div className="ws-plan-actions"><Button variant="ghost" onClick={()=>setEditingPlan(e=>!e)}>{editingPlan?'Save plan':'Edit plan'}</Button></div></div>
            {phase==='question' && <div className="ws-plan"><h3>Question</h3><p>Should the theme follow the system setting by default?</p><div className="ws-plan-actions"><Button variant="outline" onClick={()=>{setSystemTheme(true);setPhase('approved');}}>Yes, follow system</Button><Button variant="outline" onClick={()=>{setSystemTheme(false);setPhase('approved');}}>No, light by default</Button></div></div>}
            {phase==='approved' && <div className="ws-plan"><p>{systemTheme?'Follows the system setting.':'Light by default; the existing button toggles dark mode.'}</p><div className="ws-plan-actions"><Button onClick={approve} disabled={editingPlan}>Approve plan</Button></div></div>}
            {phase==='review' && <div className="ws-plan"><h3>Artifacts</h3><p>Diff ready · styles.css</p><p className="ws-agent-label">Tests not run · local execution in development</p><div className="ws-plan-actions"><Button variant="outline" onClick={()=>{openFile('styles.css');setAgent(false);}}>Review file</Button></div></div>}
            {phase==='done' && <div className="ws-plan"><CheckCircle2 /><p role="status">{result}</p></div>}
          </div>}
        </div>
        <form className="ws-composer" onSubmit={e=>{e.preventDefault();submit();}}><textarea aria-label="Agent request" placeholder="Plan, Build, / for skills, @ for context" value={prompt} onChange={e=>setPrompt(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();submit();}}} /><div className="ws-composer-bottom"><Infinity /><select aria-label="Agent mode" value={mode} onChange={e=>setMode(e.target.value)}><option>Agent</option><option>Plan</option></select><span>Theme example</span><Button className="ws-send" type="submit" title="Send" aria-label="Send" disabled={!prompt.trim()||!!proposal}><ArrowUp /></Button></div></form>
      </aside>}
    </main>}
    <footer className="ws-status"><div><GitBranch />{project?'main':'Gridline'}<span>{project}</span><span>{changed.length} modified</span></div><div className="ws-status-right"><span>Browser session only</span><span>UTF-8</span><span>Gridline Tab · In development</span><Bell /></div></footer>
    <Dialog.Root open={quickOpen} onOpenChange={setQuickOpen}><Dialog.Portal><Dialog.Overlay className="ws-overlay" /><Dialog.Content className="ws-dialog"><Dialog.Title>Go to file</Dialog.Title><Dialog.Description className="sr-only">Find and open a project file.</Dialog.Description><input placeholder="Search files by name" aria-label="Quick file search" value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){const f=files.find(f=>f.name.toLowerCase().includes(search.toLowerCase()));if(f)openFile(f.name);}}} />{files.filter(f=>f.name.toLowerCase().includes(search.toLowerCase())).map(f=><Button variant="ghost" key={f.name} onClick={()=>openFile(f.name)}><FileCode2 />{f.name}</Button>)}</Dialog.Content></Dialog.Portal></Dialog.Root>
    {notice && <div role="status" className="ws-notice">{notice}</div>}
  </div>;
}