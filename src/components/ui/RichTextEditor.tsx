"use client";

import React, { useRef } from "react";
import { Bold, Italic, List, Link as LinkIcon, Code } from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Write formatted announcement or notes...",
  rows = 5,
}: RichTextEditorProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const wrapSelection = (before: string, after = before) => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || "text";
    const updated =
      value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(updated);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    }, 0);
  };

  return (
    <div className="rounded-xl border border-white/10 bg-black/50 overflow-hidden focus-within:border-blaze-500/60 transition">
      <div className="flex items-center gap-1 px-2.5 py-1.5 border-b border-white/10 bg-white/[0.02]">
        <button
          type="button"
          onClick={() => wrapSelection("**")}
          className="p-1.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white"
          title="Bold"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => wrapSelection("_")}
          className="p-1.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white"
          title="Italic"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => wrapSelection("\n• ", "")}
          className="p-1.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white"
          title="Bullet"
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => wrapSelection("[", "](https://)")}
          className="p-1.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white"
          title="Link"
        >
          <LinkIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => wrapSelection("`")}
          className="p-1.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white"
          title="Code"
        >
          <Code className="h-3.5 w-3.5" />
        </button>
      </div>
      <textarea
        ref={ref}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none resize-y"
      />
    </div>
  );
}
