// 실행 중인 서버에 샘플을 보내 실제 분석 결과를 확인한다. 과금되는 OpenAI 호출이다.
import { readFileSync } from "node:fs";
import { parseChat } from "../lib/chat.ts";

const url = `http://localhost:${process.env.PORT || 3123}/api/analyze`;
const csv = readFileSync(new URL("../sample/kakao-sample.csv", import.meta.url), "utf8");

const res = await fetch(url, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ messages: parseChat(csv) }),
});
const data = await res.json();
if (!res.ok) throw new Error(`${res.status} ${data.error}`);

const questions = data.unansweredQuestions.map((q) => q.question);
console.log(questions.map((q) => `  - ${q}`).join("\n"));

const checks = [
  ["회의록 위치", /회의록/, true],
  ["데모 일정", /데모/, true],
  ["API 비용", /사용료|결제|비용/, true],
  ["저장소 권한", /저장소|권한/, true],
  ["모바일 지원(답이 있었던 질문)", /모바일/, false],
];
for (const [name, pattern, expected] of checks) {
  const ok = questions.some((q) => pattern.test(q)) === expected;
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${expected ? "포함" : "제외"}`);
  if (!ok) process.exitCode = 1;
}
