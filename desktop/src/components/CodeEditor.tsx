import { useEffect, useRef } from "react";
import { basicSetup, EditorView } from "codemirror";
import { Compartment, EditorState } from "@codemirror/state";
import { highlightExtension, languageFor } from "../editor-theme";

type Props = {
  filePath: string;
  value: string;
  readOnly?: boolean;
  onChange?: (value: string) => void;
  onCursor?: (line: number, column: number) => void;
};

export function CodeEditor({ filePath, value, readOnly = false, onChange, onCursor }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const valueRef = useRef(value);
  const callbacks = useRef({ onChange, onCursor });
  callbacks.current = { onChange, onCursor };
  valueRef.current = value;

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

  return <div className="editor-host" ref={host} />;
}
