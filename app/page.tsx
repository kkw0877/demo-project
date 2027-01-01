"use client";

import { useState } from "react";
import { getStats, MAX_MESSAGES, parseChat } from "../lib/chat";
import type { Analysis } from "./api/analyze/route";

export default function Home() {
  const [stats, setStats] = useState<ReturnType<typeof getStats>>();
  const [result, setResult] = useState<Analysis>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setStats(undefined);
    setResult(undefined);
    setError("");
    setLoading(true);
    try {
      const messages = parseChat(await file.text());
      setStats(getStats(messages));
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: messages.slice(-MAX_MESSAGES) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
      input.value = ""; // 같은 파일을 다시 선택할 수 있게
    }
  }

  const maxDaily = Math.max(...(stats?.daily.map(([, n]) => n) ?? [1]));

  return (
    <main>
      <h1>채팅방 분석기</h1>
      <p className="muted">카카오톡에서 내보낸 CSV를 올려주세요. 대화 내용은 분석을 위해 OpenAI로 전송됩니다.</p>
      <input type="file" accept=".csv" onChange={handleFile} disabled={loading} />

      {error && <p className="error">{error}</p>}
      {loading && <p>분석 중입니다...</p>}

      {result && (
        <>
          <Card title="요약">
            <p>{result.summary}</p>
          </Card>
          <Card title="액션 아이템">
            <List
              items={result.actionItems.map((a) => (
                <>
                  <span className="tag">{a.priority}</span> {a.task}
                  <div className="muted">{a.evidence}</div>
                </>
              ))}
            />
          </Card>
          <Card title="답 못 받은 질문">
            <List
              items={result.unansweredQuestions.map((q) => (
                <>
                  <b>{q.user}</b>: {q.question}
                  <div className="muted">{q.date}</div>
                </>
              ))}
            />
          </Card>
          <Card title="주의 필요 상황">
            <List
              items={result.alerts.map((a) => (
                <>
                  <span className="tag">{a.type}</span> {a.description}
                </>
              ))}
            />
          </Card>
          <Card title="주요 토픽">
            <List
              items={result.topics.map((t) => (
                <>
                  <b>{t.title}</b>
                  <div>{t.description}</div>
                </>
              ))}
            />
          </Card>
        </>
      )}

      {stats && (
        <Card title="활동 통계">
          <p>
            메시지 {stats.messageCount.toLocaleString()}개 · 참여자 {stats.userCount}명 · {stats.from} ~ {stats.to}
          </p>
          {stats.messageCount > MAX_MESSAGES && (
            <p className="muted">AI 분석은 최근 {MAX_MESSAGES.toLocaleString()}개 메시지만 대상으로 합니다.</p>
          )}
          <h3>활발한 멤버</h3>
          <ol>
            {stats.topUsers.map(([user, n]) => (
              <li key={user}>
                {user} ({n}개)
              </li>
            ))}
          </ol>
          <h3>일별 메시지 수</h3>
          {stats.daily.map(([day, n]) => (
            <div className="bar-row" key={day}>
              <span>{day}</span>
              <div className="bar" style={{ width: `${(n / maxDaily) * 60}%` }} />
              <span>{n}</span>
            </div>
          ))}
        </Card>
      )}
    </main>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function List({ items }: { items: React.ReactNode[] }) {
  if (!items.length) return <p className="muted">해당 없음</p>;
  return (
    <ul>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
