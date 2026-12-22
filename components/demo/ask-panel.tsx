"use client";

import { useState } from "react";
import { answer, suggestedQuestions, type Answer } from "@/lib/demo/ask";
import type { ReviewState } from "@/lib/demo/review";
import { ANALYSIS, DATA, INDEX } from "./model";
import type { TabId } from "./shared";
import { EmptyState } from "./ui";

type Props = {
  processed: boolean;
  review: ReviewState;
  onOpenFinding: (id: string) => void;
  goTo: (tab: TabId) => void;
};

type Turn = { id: number; question: string; reply: Answer };

const QUESTIONS = suggestedQuestions(ANALYSIS);

export function AskPanel({ processed, review, onOpenFinding, goTo }: Props) {
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);

  if (!processed) {
    return (
      <EmptyState title="Nothing to ask about yet">
        <p>Run processing first; the answers are computed from the published findings.</p>
        <button type="button" className="btn btn-primary" onClick={() => goTo("sources")}>
          Go to sources & processing
        </button>
      </EmptyState>
    );
  }

  const ask = (question: string) => {
    const q = question.trim();
    if (!q) return;
    const reply = answer(q, { data: DATA, analysis: ANALYSIS, index: INDEX }, review);
    setTurns((t) => [{ id: (t[0]?.id ?? 0) + 1, question: q, reply }, ...t].slice(0, 20));
    setInput("");
  };

  return (
    <div className="panel-stack">
      <header className="panel-head">
        <p className="eyebrow">Ask the data</p>
        <h1>Questions answered from the dataset</h1>
        <p>
          Rule-based answers, straight from the data. No AI guesswork.
        </p>
      </header>

      <div className="question-chips" role="group" aria-label="Example questions">
        {QUESTIONS.map((q) => (
          <button key={q} type="button" className="chip" onClick={() => ask(q)}>
            {q}
          </button>
        ))}
      </div>

      <form
        className="ask-form"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <label htmlFor="ask-input" className="sr-only">
          Your question
        </label>
        <input id="ask-input" type="text" value={input} maxLength={200} placeholder="e.g. Why was LAB-0014 flagged?" onChange={(e) => setInput(e.target.value)} autoComplete="off" />
        <button type="submit" className="btn btn-primary" disabled={!input.trim()}>
          Ask
        </button>
      </form>

      <div className="answers" aria-live="polite">
        {turns.map((t) => (
          <article key={t.id} className={`answer${t.reply.unsupported ? " is-unsupported" : ""}`}>
            <p className="answer-q">{t.question}</p>
            {t.reply.text.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
            {t.reply.findingIds.length ? (
              <div className="answer-links">
                <span className="hint">Open evidence:</span>
                {t.reply.findingIds.slice(0, 24).map((id) => (
                  <button key={id} type="button" className="chip chip-mono" onClick={() => onOpenFinding(id)}>
                    {id}
                  </button>
                ))}
                {t.reply.findingIds.length > 24 ? <span className="hint">+{t.reply.findingIds.length - 24} more in Findings</span> : null}
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
