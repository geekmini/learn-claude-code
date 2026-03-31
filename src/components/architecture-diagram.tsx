"use client";

import { useEffect, useRef, useId } from "react";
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

  useEffect(() => {
    if (!containerRef.current) return;

    const renderDiagram = async () => {
      try {
        const { svg } = await mermaid.render(`mermaid_${id}`, diagram);
        if (containerRef.current) {
          containerRef.current.innerHTML = svg;
        }
      } catch {
        // Fallback: show raw diagram as text
        if (containerRef.current) {
          containerRef.current.innerHTML = `<pre style="padding:1rem;font-size:12px;color:#a1a1aa">${diagram}</pre>`;
        }
      }
    };

    renderDiagram();
  }, [diagram, id]);

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <div className="px-4 py-2 bg-muted/50 border-b border-border">
        <span className="text-sm font-medium text-foreground">
          Architecture
        </span>
      </div>
      <div
        ref={containerRef}
        className="p-4 overflow-x-auto flex justify-center [&_svg]:max-w-full"
      />
    </div>
  );
}
