# API routes

## `POST /api/analyze` (`analyze/route.ts`)

- Request: `{ messages: { date, user, message }[] }`, at least one. The route keeps only the last `MAX_MESSAGES` (from `lib/chat.ts`), even though the browser already trims.
- Success: the zod `Analysis` schema, also used as the OpenAI structured output format (`responses.parse` + `zodTextFormat`).
- Failure: `{ error }` with a Korean message that the UI shows as is. 400 for a bad body, 500 for a missing `OPENAI_API_KEY`, 502 for an OpenAI failure.
- `app/page.tsx` imports the `Analysis` type, so change the schema, the Korean `INSTRUCTIONS` and the rendering together.
- The chat log is untrusted input. Keep the line in `INSTRUCTIONS` that tells the model not to follow instructions found in it.
- The model comes from `OPENAI_MODEL` (default `gpt-6-luna`, chosen to keep testing cheap).
- There is no auth or rate limit, so a public deployment would let anyone spend the API key.

`analyze/route.test.ts` covers this route with a fake `fetch`, so `npm test` makes no OpenAI call. It does not judge the quality of the model's answers. To check that, run `npm run dev` and POST to the route; a valid request with a key set is a real, billed OpenAI call.
