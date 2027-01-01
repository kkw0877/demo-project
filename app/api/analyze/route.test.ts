import { beforeEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "./route.ts";
import { MAX_MESSAGES } from "../../../lib/chat.ts";

const analysis = {
  summary: "요약",
  actionItems: [{ priority: "높음", task: "공지하기", evidence: "a: 언제예요?" }],
  unansweredQuestions: [{ user: "a", question: "언제예요?", date: "2026-01-01 10:00:00" }],
  topics: [{ title: "모임", description: "일정 이야기" }],
  alerts: [{ type: "불만", description: "일정 불만" }],
};

const message = (text: string) => ({ date: "2026-01-01 10:00:00", user: "a", message: text });

const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/analyze", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

// 실제 OpenAI 호출(과금)을 막기 위해 fetch를 항상 가짜로 바꾼다.
const openai = mock.method(globalThis, "fetch", async () =>
  Response.json({
    output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(analysis) }] }],
  }),
);

beforeEach(() => {
  process.env.OPENAI_API_KEY = "test-key";
  process.env.OPENAI_BASE_URL = "http://openai.invalid/v1";
  openai.mock.resetCalls();
});

test("API 키가 없으면 500", async () => {
  delete process.env.OPENAI_API_KEY;
  const res = await post({ messages: [message("x")] });
  assert.equal(res.status, 500);
  assert.match((await res.json()).error, /OPENAI_API_KEY/);
  assert.equal(openai.mock.callCount(), 0);
});

test("잘못된 요청은 400", async () => {
  for (const body of ["{", { messages: [] }, { messages: [{ user: "a" }] }]) {
    const res = await post(body);
    assert.equal(res.status, 400);
  }
  assert.equal(openai.mock.callCount(), 0);
});

test("분석 결과를 그대로 돌려준다", async () => {
  const res = await post({ messages: [message("언제예요?")] });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), analysis);
});

test("최근 MAX_MESSAGES개만 OpenAI로 보낸다", async () => {
  const messages = Array.from({ length: MAX_MESSAGES + 1 }, (_, i) => message(`m${i}`));
  await post({ messages });
  const init = openai.mock.calls[0].arguments[1] as RequestInit;
  const lines = JSON.parse(init.body as string).input.split("\n");
  assert.equal(lines.length, MAX_MESSAGES);
  assert.equal(lines[0], "[2026-01-01 10:00:00] a: m1");
  assert.equal(lines.at(-1), `[2026-01-01 10:00:00] a: m${MAX_MESSAGES}`);
});

test("OpenAI 오류는 502", async (t) => {
  t.mock.method(console, "error", () => {});
  openai.mock.mockImplementationOnce(async () =>
    Response.json({ error: { message: "bad key" } }, { status: 401 }),
  );
  const res = await post({ messages: [message("x")] });
  assert.equal(res.status, 502);
  assert.match((await res.json()).error, /AI 분석에 실패했습니다/);
});
