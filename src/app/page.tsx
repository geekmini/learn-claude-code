"use client";

import { Terminal } from "lucide-react";
import { phases } from "@/data/phases";
import { PhaseCard } from "@/components/phase-card";
import { useProgress } from "@/components/progress-tracker";

export default function Home() {
  const { completed, toggle } = useProgress();

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border sticky top-0 z-50 bg-background/80 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
              <Terminal className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-foreground leading-tight">
                Build Claude Code
              </h1>
              <p className="text-xs text-muted-foreground">from scratch</p>
            </div>
          </div>
          <div className="text-xs text-muted-foreground font-mono">
            {completed.size} / {phases.length} completed
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-4xl mx-auto px-4 py-12 sm:py-16">
        <div className="space-y-4">
<h2 className="text-3xl sm:text-4xl font-bold text-foreground leading-tight">
            Build an AI Coding Agent
            <br />
            <span className="text-muted-foreground">from First Principles</span>
          </h2>
          <p className="text-base text-muted-foreground max-w-2xl leading-relaxed">
            A comprehensive roadmap for building a production-grade AI coding
            agent. Each phase covers architecture, key concepts, and code
            patterns.
          </p>
        </div>

      </section>

      {/* Cards */}
      <section className="max-w-4xl mx-auto px-4 pb-16">
        <div className="space-y-6">
          {phases.map((phase) => (
            <PhaseCard
              key={phase.id}
              phase={phase}
              isCompleted={completed.has(phase.id)}
              onToggleComplete={() => toggle(phase.id)}
            />
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-6">
        <div className="max-w-4xl mx-auto px-4 text-center text-xs text-muted-foreground">
          Built for educational purposes.
        </div>
      </footer>
    </div>
  );
}
