export const gridlineFeatures = [
  { id: "plan-mode", name: "Plan mode", text: "Drafts a plan and asks clarifying questions before touching any file." },
  { id: "background-agents", name: "Background agents", text: "Agents work in their own workspaces while you keep coding." },
  { id: "review", name: "Review-ready diffs", text: "Every change arrives as a diff with test results and a drafted pull request." },
  { id: "memory", name: "Code memory", text: "Ask Gridline Chat about past reviews, branches and decisions." },
  { id: "cli", name: "Terminal & CLI", text: "Run agents from the command line and pick results up in the editor." },
  { id: "repo-sync", name: "Repo sync", text: "Branches, issues and reviews are detected so tasks start with context." },
  { id: "local-index", name: "Local indexing", text: "Indexing runs on your machine; nothing leaves unless you turn it on." },
  { id: "tool-context", name: "Tool context", text: "Connect Git, CI, issue trackers and chat so agents see what you see." },
  { id: "tab-completion", name: "Tab completion", text: "Inline suggestions in the editor with the keybindings you know." },
] as const;

export type FeatureId = (typeof gridlineFeatures)[number]["id"];
