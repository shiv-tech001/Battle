import React from 'react';
import Editor from '@monaco-editor/react';

export default function CodeEditor({ value, onChange, language, onWarning }) {
  function handleEditorDidMount(editor, monaco) {
    // Block Ctrl+V / Cmd+V INSIDE Monaco
    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyV,
      () => { onWarning('paste_attempt'); }
    );
    // Block Ctrl+C / Cmd+C
    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyC,
      () => {}
    );
    // Block Ctrl+X / Cmd+X
    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyX,
      () => {}
    );
    // Catch any paste that slips through — immediately undo
    editor.onDidPaste(() => {
      editor.trigger('keyboard', 'undo', null);
      onWarning('paste_attempt');
    });
    // Block right-click context menu inside Monaco
    editor.onContextMenu((e) => {
      e.event.preventDefault();
      e.event.stopPropagation();
    });
    // Block drag-and-drop paste
    const domNode = editor.getDomNode();
    if (domNode) {
      domNode.addEventListener('drop', (e) => {
        e.preventDefault();
        onWarning('paste_attempt');
      });
    }
  }

  return (
    <div className="h-full w-full border border-[#2A2A2A] rounded-lg overflow-hidden" onContextMenu={e => e.preventDefault()}>
      <Editor
        height="100%"
        language={language}
        theme="vs-dark"
        value={value}
        onChange={onChange}
        onMount={handleEditorDidMount}
        options={{
          fontSize: 14,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
        }}
      />
    </div>
  );
}
