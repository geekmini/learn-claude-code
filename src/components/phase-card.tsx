"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  FileCode,
  BookOpen,
  Target,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CodeBlock } from "./code-block";
import { ArchitectureDiagram } from "./architecture-diagram";
import type { Phase } from "@/data/phases";

const difficultyColors = {
  beginner: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  intermediate: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  advanced: "bg-rose-500/10 text-rose-400 border-rose-500/20",
};

export function PhaseCard({
  phase,
  isCompleted,
  onToggleComplete,
}: {
  phase: Phase;
  isCompleted: boolean;
  onToggleComplete: () => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="relative">
      {/* Timeline connector */}
      <div className="absolute left-6 top-0 bottom-0 w-px bg-border -translate-x-1/2" />

      {/* Timeline dot */}
      <div className="absolute left-6 top-6 -translate-x-1/2 z-10">
        <button
          onClick={onToggleComplete}
          className="block transition-transform hover:scale-110"
          aria-label={isCompleted ? "Mark as incomplete" : "Mark as complete"}
        >
          {isCompleted ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          ) : (
            <Circle className="w-5 h-5 text-muted-foreground" />
          )}
        </button>
      </div>

      {/* Card */}
      <div className="ml-14">
        <Card
          className={`transition-all duration-200 border ${
            isCompleted
              ? "border-emerald-500/20 bg-emerald-500/5"
              : "border-border bg-card"
          }`}
        >
          {/* Header - always visible */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full text-left p-5 flex items-start gap-4 cursor-pointer"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="text-xs font-mono text-muted-foreground">
                  Phase {phase.id}
                </span>
                <Badge
                  variant="outline"
                  className={`text-[10px] px-1.5 py-0 ${difficultyColors[phase.difficulty]}`}
                >
                  {phase.difficulty}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {phase.estimatedFiles}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-foreground leading-tight">
                {phase.title}
              </h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                {phase.subtitle}
              </p>
            </div>
            <div className="mt-1 text-muted-foreground shrink-0">
              {isExpanded ? (
                <ChevronDown className="w-5 h-5" />
              ) : (
                <ChevronRight className="w-5 h-5" />
              )}
            </div>
          </button>

          {/* Expandable content */}
          {isExpanded && (
            <CardContent className="px-5 pb-5 pt-0 space-y-6">
              {/* Overview */}
              <div>
                <p className="text-sm text-foreground/80 leading-relaxed">
                  {phase.overview}
                </p>
              </div>

              {/* Key Concepts */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <BookOpen className="w-4 h-4 text-muted-foreground" />
                  <h4 className="text-sm font-semibold text-foreground">
                    Key Concepts
                  </h4>
                </div>
                <p className="text-xs text-muted-foreground mb-3">
                  {phase.keyConceptsIntro}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {phase.concepts.map((concept) => (
                    <div
                      key={concept.title}
                      className="rounded-md border border-border p-3 bg-muted/30"
                    >
                      <h5 className="text-sm font-medium text-foreground mb-1">
                        {concept.title}
                      </h5>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {concept.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Architecture */}
              <div>
                <ArchitectureDiagram diagram={phase.mermaidDiagram} />
              </div>

              {/* Code Snippet */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <FileCode className="w-4 h-4 text-muted-foreground" />
                  <h4 className="text-sm font-semibold text-foreground">
                    Implementation
                  </h4>
                </div>
                <CodeBlock
                  title={phase.codeSnippet.title}
                  code={phase.codeSnippet.code}
                  language={phase.codeSnippet.language}
                />
              </div>

              {/*
               * Key Source Files — hidden from end users.
               * Each phase.keyFiles[] maps to real Claude Code source paths.
               * See src/data/phases.ts for the full reference list per phase.
               */}

              {/* Learning Objectives */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Target className="w-4 h-4 text-muted-foreground" />
                  <h4 className="text-sm font-semibold text-foreground">
                    Learning Objectives
                  </h4>
                </div>
                <ul className="space-y-1.5">
                  {phase.learningObjectives.map((obj) => (
                    <li
                      key={obj}
                      className="flex items-start gap-2 text-sm text-foreground/80"
                    >
                      <span className="text-muted-foreground mt-0.5 shrink-0">
                        &bull;
                      </span>
                      {obj}
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
