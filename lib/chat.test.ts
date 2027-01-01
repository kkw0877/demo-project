import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseChat, getStats } from "./chat.ts";

test("BOM, 따옴표 안의 쉼표와 줄바꿈을 처리한다", () => {
  const csv = '\uFEFFDate,User,Message\r\n2026-01-01 10:00:00,"민수","안녕, 반가워\n요"\r\n';
  assert.deepEqual(parseChat(csv), [
    { date: "2026-01-01 10:00:00", user: "민수", message: "안녕, 반가워\n요" },
  ]);
});

test("컬럼이 없거나 메시지가 없으면 에러", () => {
  assert.throws(() => parseChat("a,b\n1,2"), /없는 컬럼/);
  assert.throws(() => parseChat("Date,User,Message\n"), /메시지가 없습니다/);
});

test("통계를 계산한다", () => {
  const m = (date: string, user: string) => ({ date, user, message: "x" });
  const stats = getStats([m("2026-01-02 09:00:00", "b"), m("2026-01-01 09:00:00", "a"), m("2026-01-02 10:00:00", "a")]);
  assert.equal(stats.messageCount, 3);
  assert.equal(stats.userCount, 2);
  assert.equal(stats.from, "2026-01-01");
  assert.equal(stats.to, "2026-01-02");
  assert.deepEqual(stats.topUsers[0], ["a", 2]);
  assert.deepEqual(stats.daily, [["2026-01-01", 1], ["2026-01-02", 2]]);
});

test("Date, User, Message 중 하나가 빈 행은 제외한다", () => {
  const csv = "Date,User,Message\n,a,x\n2026-01-01 10:00:00,,x\n2026-01-01 10:00:00,a,\n2026-01-01 10:00:00,b,ok";
  assert.deepEqual(parseChat(csv), [{ date: "2026-01-01 10:00:00", user: "b", message: "ok" }]);
});

test("topUsers는 메시지 수 내림차순으로 최대 5명이다", () => {
  const messages = ["a", "b", "c", "d", "e", "f"].flatMap((user, i) =>
    Array.from({ length: i + 1 }, () => ({ date: "2026-01-01 09:00:00", user, message: "x" })),
  );
  assert.deepEqual(getStats(messages).topUsers, [["f", 6], ["e", 5], ["d", 4], ["c", 3], ["b", 2]]);
});

test("샘플 CSV를 읽을 수 있다", () => {
  const csv = readFileSync(new URL("../sample/kakao-sample.csv", import.meta.url), "utf8");
  assert.ok(parseChat(csv).length > 30);
});
