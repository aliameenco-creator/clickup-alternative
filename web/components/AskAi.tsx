"use client";

import { useState, useTransition } from "react";
import { askAi } from "@/app/actions";

const SUGGESTIONS = [
  "What is our payroll this month?",
  "Who is working on what right now?",
  "Which invoices are overdue?",
  "Who is on leave today?",
  "What changed since yesterday?",
];

/**
 * The "ask your business" box. Sends the question to a server action that
 * reads live, role-scoped data and returns the answer (logged to ai_queries).
 */
export default function AskAi() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [asked, setAsked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(q: string) {
    const text = q.trim();
    if (!text || pending) return;
    setError(null);
    start(async () => {
      const res = await askAi(text);
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setAsked(text);
      setAnswer(res.answer);
      setQuestion("");
    });
  }

  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <form
        className="ai-bar"
        style={{ border: "none", boxShadow: "none", margin: 0 }}
        onSubmit={(e) => {
          e.preventDefault();
          submit(question);
        }}
      >
        <div className="orb" />
        <input
          className="ai-text"
          style={{ border: "none", outline: "none", background: "transparent", width: "100%", font: "inherit" }}
          placeholder="Ask your business anything — payroll, tasks, leave, invoices, equipment…"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          aria-label="Ask the AI"
        />
        <button className="btn primary" type="submit" disabled={pending || !question.trim()}>
          {pending ? "Reading…" : "Ask"}
        </button>
      </form>

      <div className="actions" style={{ flexWrap: "wrap", padding: "0 16px 12px" }}>
        {SUGGESTIONS.map((sug) => (
          <button key={sug} className="btn" type="button" disabled={pending} onClick={() => submit(sug)}
            style={{ fontSize: 12 }}>
            {sug}
          </button>
        ))}
      </div>

      {error && (
        <div className="meta" style={{ color: "var(--danger)", padding: "0 16px 14px" }}>{error}</div>
      )}
      {answer && (
        <div style={{ padding: "0 16px 16px" }}>
          <div className="meta" style={{ marginBottom: 6 }}>You asked: “{asked}”</div>
          <div className="bubble" style={{ whiteSpace: "pre-wrap" }}>{answer}</div>
        </div>
      )}
    </div>
  );
}
