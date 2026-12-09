import { useEffect, useRef, useState } from "react";
import { basicSetup, EditorView } from "codemirror";
import { Compartment, EditorState, Prec, StateEffect, StateField } from "@codemirror/state";
import { Decoration, keymap, ViewPlugin, WidgetType, type ViewUpdate } from "@codemirror/view";
import { Sparkles, X } from "lucide-react";
import { highlightExtension, languageFor } from "../editor-theme";

type Props = {
  filePath: string;
  value: string;
  readOnly?: boolean;
  onChange?: (value: string) => void;
  onCursor?: (line: number, column: number) => void;
  onInlineEdit?: (request: string, selection: string) => void;
  onComplete?: (prefix: string) => Promise<string>;
};

type Suggestion = { pos: number; text: string } | null;

const setSuggestion = StateEffect.define<Suggestion>();

class GhostText extends WidgetType {
  constructor(readonly text: string) {
    super();
  }
  eq(other: GhostText) {
    return other.text === this.text;
  }
  toDOM() {
    const span = document.createElement("span");
    span.className = "cm-ghost";
    span.textContent = this.text;
    return span;
  }
}

const suggestionField = StateField.define<Suggestion>({
  create: () => null,
  update(value, tr) {
    if (tr.docChanged || tr.selection) return null;
    for (const effect of tr.effects) if (effect.is(setSuggestion)) return effect.value;
    return value;
  },
  provide: (field) =>
    EditorView.decorations.from(field, (value) =>
      value
        ? Decoration.set([Decoration.widget({ widget: new GhostText(value.text), side: 1 }).range(value.pos)])
        : Decoration.none,
    ),
});

export function CodeEditor({ filePath, value, readOnly = false, onChange, onCursor, onInlineEdit, onComplete }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const valueRef = useRef(value);
  const callbacks = useRef({ onChange, onCursor, onInlineEdit, onComplete });
  callbacks.current = { onChange, onCursor, onInlineEdit, onComplete };
  valueRef.current = value;
  const [prompt, setPrompt] = useState<string | null>(null);
  const selectionRef = useRef("");
  const promptInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (prompt !== null) requestAnimationFrame(() => promptInput.current?.focus());
  }, [prompt]);

  useEffect(() => {
    if (!host.current) return;
    const language = new Compartment();
    const state = EditorState.create({
      doc: valueRef.current,
      extensions: [
        basicSetup,
        highlightExtension(),
        language.of(languageFor(filePath)),
        EditorState.readOnly.of(readOnly),
        Prec.highest(
          keymap.of([
            {
              key: "Mod-k",
              run: (view) => {
                const range = view.state.selection.main;
                selectionRef.current = view.state.sliceDoc(range.from, range.to);
                setPrompt("");
                return true;
              },
            },
            {
              key: "Tab",
              run: (view) => {
                const suggestion = view.state.field(suggestionField, false);
                if (!suggestion) return false;
                view.dispatch({
                  changes: { from: suggestion.pos, insert: suggestion.text },
                  selection: { anchor: suggestion.pos + suggestion.text.length },
                  effects: setSuggestion.of(null),
                });
                return true;
              },
            },
          ]),
        ),
        suggestionField,
        ...(readOnly
          ? []
          : [
              ViewPlugin.fromClass(
                class {
                  timer: ReturnType<typeof setTimeout> | null = null;
                  constructor(readonly view: EditorView) {
                    this.schedule();
                  }
                  update(update: ViewUpdate) {
                    if (update.docChanged || update.selectionSet) this.schedule();
                  }
                  destroy() {
                    if (this.timer) clearTimeout(this.timer);
                  }
                  schedule() {
                    if (this.timer) clearTimeout(this.timer);
                    this.timer = setTimeout(() => void this.request(), 700);
                  }
                  async request() {
                    const view = this.view;
                    const sel = view.state.selection.main;
                    if (!sel.empty) return;
                    const pos = sel.head;
                    if (pos !== view.state.doc.lineAt(pos).to) return;
                    const before = view.state.sliceDoc(Math.max(0, pos - 1_200), pos);
                    if (!before.trim()) return;
                    const completion = (await callbacks.current.onComplete?.(before)) ?? "";
                    if (!completion || view.state.selection.main.head !== pos) return;
                    view.dispatch({ effects: setSuggestion.of({ pos, text: completion }) });
                  }
                },
              ),
            ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const next = update.state.doc.toString();
            valueRef.current = next;
            callbacks.current.onChange?.(next);
          }
          if (update.selectionSet || update.docChanged) {
            const pos = update.state.selection.main.head;
            const line = update.state.doc.lineAt(pos);
            callbacks.current.onCursor?.(line.number, pos - line.from + 1);
          }
        }),
      ],
    });
    const view = new EditorView({ state, parent: host.current });
    viewRef.current = view;
    view.focus();
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // The parent remounts this component per file (key={path}), so the view is created once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filePath, readOnly]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (value === current) return;
    view.dispatch({
      changes: { from: 0, to: current.length, insert: value },
      selection: { anchor: Math.min(view.state.selection.main.head, value.length) },
    });
  }, [value]);

  const submitInline = () => {
    if (prompt === null) return;
    const text = prompt.trim();
    if (!text) return;
    callbacks.current.onInlineEdit?.(text, selectionRef.current);
    setPrompt(null);
  };

  return (
    <div className="editor-host" ref={host}>
      {prompt !== null ? (
        <div className="inline-edit">
          <Sparkles size={14} />
          <input
            ref={promptInput}
            value={prompt}
            placeholder={selectionRef.current ? "Describe a change for the selection…" : "Describe an inline edit…"}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") submitInline();
              if (event.key === "Escape") setPrompt(null);
            }}
          />
          <button type="button" className="inline-edit-run" onClick={submitInline} disabled={!prompt.trim()}>
            Generate
          </button>
          <button type="button" className="inline-edit-close" title="Close" onClick={() => setPrompt(null)}>
            <X size={13} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
