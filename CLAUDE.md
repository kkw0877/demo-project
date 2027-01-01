# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

A deliberately small prototype MVP: a community chat room owner uploads a KakaoTalk CSV export and gets a summary, action items, unanswered questions, topics, alerts and activity stats. There is no database, auth or persistence by design. UI text, error messages and the LLM prompt are in Korean.

## Commands

```bash
npm run dev      # needs OPENAI_API_KEY in .env or .env.local for the analysis call
npm run build
npm test         # node:test on lib/chat.test.ts and app/api/analyze/route.test.ts
node --test --test-name-pattern="통계" lib/chat.test.ts   # single test
npx tsc --noEmit # type check
npm run verify   # test + type check + build
bash scripts/e2e.sh          # browser check with a fake AI response (needs dev-browser); --real makes a billed call
node scripts/eval.mjs        # billed: checks real analysis of the sample; needs a running dev server. Run after prompt or model changes
```

There is no linter.

## Architecture

- `lib/chat.ts` is shared by the browser, the API route and the tests. It parses the CSV (requires `Date`, `User`, `Message` columns), computes stats and defines `MAX_MESSAGES`.
- `app/page.tsx` parses the file and computes stats **in the browser** over all messages, then POSTs only the last `MAX_MESSAGES` to `/api/analyze`. Stats never come from the LLM.
- `app/api/analyze/route.ts` calls the OpenAI Responses API. **Before changing anything under `app/api/`, or the response shape the UI renders, read [app/api/CLAUDE.md](app/api/CLAUDE.md).**

## Constraints

- `package.json` is `"type": "module"` and tests run `.ts` files directly through Node's type stripping (Node 22.18+), so anything the tests load (including `route.ts`) imports local modules with the `.ts` extension and TypeScript code must stay erasable (no enums or parameter properties).
- The GitHub repository is public. Only the fictional `sample/kakao-sample.csv` belongs in it, never a real chat export.
