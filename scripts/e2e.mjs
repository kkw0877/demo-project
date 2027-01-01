// scripts/e2e.sh가 dev-browser로 실행한다. Node가 아닌 QuickJS 샌드박스라 import를 쓸 수 없다.
const { url, real } = JSON.parse(await readFile("e2e-config.json"));
const csv = await readFile("kakao-sample.csv");
const SECTIONS = ["요약", "액션 아이템", "답 못 받은 질문", "주의 필요 상황", "주요 토픽", "활동 통계"];

const page = await browser.newPage();
const consoleErrors = [];
page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
page.on("pageerror", (e) => consoleErrors.push(e.message));
await page.goto(url);
await page.waitForLoadState("networkidle");

// /api/analyze 요청을 기록하고, real이 아니면 가짜 응답을 돌려준다.
await page.evaluate((real) => {
  const original = window.fetch.bind(window);
  window.analyzeCalls = [];
  window.fetch = async (input, init) => {
    if (!String(input).includes("/api/analyze")) return original(input, init);
    window.analyzeCalls.push(JSON.parse(init.body).messages.length);
    if (real) return original(input, init);
    return Response.json({ summary: "(가짜) 요약", actionItems: [], unansweredQuestions: [], topics: [], alerts: [] });
  };
}, real);

const upload = (text) =>
  page.evaluate((text) => {
    const input = document.querySelector("input[type=file]");
    const dt = new DataTransfer();
    dt.items.add(new File([text], "chat.csv", { type: "text/csv" }));
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, text);

const failures = [];
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` — ${detail}`}`);
  if (!ok) failures.push(name);
};

await upload(csv);
// 성공하면 요약 카드가, 실패하면 오류 문구가 나타난다.
await page.waitForFunction(
  () => document.querySelector(".error") || [...document.querySelectorAll("h2")].some((h) => h.textContent === "요약"),
  null,
  { timeout: 90000 },
);
const titles = await page.locator("h2").allTextContents();
const errorText = (await page.locator(".error").allTextContents()).join(" ");
const calls = await page.evaluate(() => window.analyzeCalls);
check("6개 섹션 표시", JSON.stringify(titles) === JSON.stringify(SECTIONS), `${JSON.stringify(titles)} ${errorText}`);
check("분석 요청 1회, 메시지 50개", JSON.stringify(calls) === "[50]", JSON.stringify(calls));

await upload("a,b\n1,2\n");
await page.waitForSelector(".error", { timeout: 10000 });
const invalid = await page.locator(".error").textContent();
const callsAfter = await page.evaluate(() => window.analyzeCalls.length);
check("잘못된 CSV 안내", invalid.includes("카카오톡 CSV 형식이 아닙니다") && callsAfter === calls.length, invalid);
check("콘솔 에러 없음", consoleErrors.length === 0, consoleErrors.join(" | "));

if (failures.length) throw new Error(`E2E 실패: ${failures.join(", ")}`);
