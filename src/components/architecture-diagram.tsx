"use client";

import { useEffect, useRef, useId, useState } from "react";
import { Check, Copy } from "lucide-react";
import mermaid from "mermaid";

mermaid.initialize({
  startOnLoad: false,
  theme: "dark",
  themeVariables: {
    primaryColor: "#27272a",
    primaryTextColor: "#e4e4e7",
    primaryBorderColor: "#3f3f46",
    lineColor: "#71717a",
    secondaryColor: "#18181b",
    tertiaryColor: "#27272a",
    fontFamily: "ui-monospace, monospace",
    fontSize: "13px",
  },
  flowchart: {
    htmlLabels: true,
    curve: "basis",
    padding: 12,
  },
});

export function ArchitectureDiagram({ diagram }: { diagram: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const id = useId().replace(/:/g, "_");
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(diagram);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  useEffect(() => {
    if (!containerRef.current) return;

    let cancelled = false;
    const renderDiagram = async () => {
      // Use a unique ID with a random suffix to avoid collisions
      // from React strict mode double-invocation or re-renders
      const renderId = `mermaid_${id}_${Math.random().toString(36).slice(2, 8)}`;
      try {
        const { svg } = await mermaid.render(renderId, diagram);
        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
        }
      } catch {
        // Clean up any orphaned mermaid element from a failed render
        document.getElementById(renderId)?.remove();
        // Fallback: show raw diagram as text
        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = `<pre style="padding:1rem;font-size:12px;color:#a1a1aa">${diagram}</pre>`;
        }
      }
    };

    renderDiagram();
    return () => { cancelled = true; };
  }, [diagram, id]);

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 bg-muted/50 border-b border-border">
        <span className="text-sm font-medium text-foreground">
          Architecture
        </span>
        <button
          onClick={handleCopy}
          className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
          aria-label="Copy mermaid diagram"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
      <div
        ref={containerRef}
        className="p-4 overflow-x-auto flex justify-center [&_svg]:max-w-full"
      />
    </div>
  );
}
