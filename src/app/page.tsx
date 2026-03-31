"use client";

import { useState } from "react";
import { Terminal, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import { phases } from "@/data/phases";
import { PhaseCard } from "@/components/phase-card";
import { useProgress, ProgressBar } from "@/components/progress-tracker";

export default function Home() {
  const { completed, toggle } = useProgress();
  const [showAll, setShowAll] = useState(false);

  const visiblePhases = showAll ? phases : phases.slice(0, 5);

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
          <div className="flex items-center gap-4">
            <div className="hidden sm:block w-48">
              <ProgressBar completed={completed.size} total={phases.length} />
            </div>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <ExternalLink className="w-5 h-5" />
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-4xl mx-auto px-4 py-12 sm:py-16">
        <div className="space-y-4">
          <p className="text-sm font-mono text-muted-foreground">
            14 phases &middot; beginner &rarr; advanced &middot; based on real
            source code analysis
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground leading-tight">
            Build an AI Coding Agent
            <br />
            <span className="text-muted-foreground">from First Principles</span>
          </h2>
          <p className="text-base text-muted-foreground max-w-2xl leading-relaxed">
            A comprehensive roadmap for building a production-grade AI coding
            assistant like Claude Code. Each phase covers architecture, key
            concepts, code patterns, and the actual source files from the 1,900+
            file, 512K+ LoC codebase.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8">
          {[
            { label: "Phases", value: "14" },
            { label: "Source Files Analyzed", value: "1,900+" },
            { label: "Lines of Code", value: "512K+" },
            { label: "Tools Covered", value: "43" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border border-border p-3 bg-card"
            >
              <div className="text-xl font-bold font-mono text-foreground">
                {stat.value}
              </div>
              <div className="text-xs text-muted-foreground">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Mobile progress */}
        <div className="sm:hidden mt-6">
          <div className="text-xs text-muted-foreground mb-1">
            Progress: {completed.size} / {phases.length} phases
          </div>
          <ProgressBar completed={completed.size} total={phases.length} />
        </div>
      </section>

      {/* Timeline */}
      <section className="max-w-4xl mx-auto px-4 pb-16">
        <div className="space-y-4">
          {visiblePhases.map((phase) => (
            <PhaseCard
              key={phase.id}
              phase={phase}
              isCompleted={completed.has(phase.id)}
              onToggleComplete={() => toggle(phase.id)}
            />
          ))}
        </div>

        {/* Show more / Show less */}
        {phases.length > 5 && (
          <div className="ml-14 mt-6">
            <button
              onClick={() => setShowAll(!showAll)}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              {showAll ? (
                <>
                  <ChevronUp className="w-4 h-4" />
                  Show less
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4" />
                  Show all {phases.length} phases ({phases.length - 5} more)
                </>
              )}
            </button>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-6">
        <div className="max-w-4xl mx-auto px-4 text-center text-xs text-muted-foreground">
          Built for educational purposes. Based on source code analysis of Claude
          Code by Anthropic.
        </div>
      </footer>
    </div>
  );
}
