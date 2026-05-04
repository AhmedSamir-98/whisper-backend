# Whisper Backend Implementation Plan

This plan outlines the steps required to complete the backend functionality of the Whisper Q&A application, making all tests pass and joining the backend with the static frontend.

## Proposed Changes

We need to implement several unfinished functions across the middleware and controllers based on the project spec.

---

### Middleware

#### [MODIFY] `middleware/validate.js`
- Implement Zod validation logic: parse `req.body`, return `400` with validation issues on error, and update `req.body` with the parsed data on success.

#### [MODIFY] `middleware/rateLimit.js`
- Implement `rateLimit`: calculate `windowStart`, use `RateLimitHit.findOneAndUpdate` with upsert, and throw a `429` error if `count > max`.
- Implement `clientIp`: extract IP from `x-forwarded-for` header or fallback to `req.socket.remoteAddress`.

---

### Controllers

#### [MODIFY] `controllers/userController.js`
- `getPublicProfile`: find user by username, throw 404 if not found, and return the user. The `toJSON` logic on the model will automatically strip `passwordHash`, but we need to explicitly remove `email` for the public profile.
- `updateMe`: update the current user's profile with allowed fields (`displayName`, `bio`, `avatarUrl`, `acceptingQuestions`, `tags`) using `findByIdAndUpdate`.

#### [MODIFY] `controllers/questionController.js`
- `sendQuestion`: find recipient by username, verify they are accepting questions (403 if not), create a question, and return the 201 response omitting the recipient field to maintain anonymity.
- `listInbox`: fetch questions where the user is the recipient, filter by `status`, and implement pagination and `createdAt` desc sorting. Return `{ data, page, limit, total, totalPages }`.
- `getOwnedQuestion`: helper to fetch a question by id and verify ownership, returning 404/403 errors appropriately.
- `answerQuestion`: update question with answer text, set status to `answered`, set `answeredAt`, update `visibility` if provided.
- `updateQuestion`: handle patching of `answer`, `status`, and `visibility`. Set `answeredAt` and `status` if `answer` is updated.
- `removeQuestion`: delete a question by id if owned by the user. Return 204.
- `listPublicFeed`: find the user, fetch their questions that are `answered` and `public`, omit `recipient`, and return paginated results sorted by `answeredAt` desc.

#### [MODIFY] `controllers/feedController.js`
- `listGlobalFeed`: fetch all questions globally that are `answered` and `public`. Support `?tag=` filtering by first querying users with that tag and passing their IDs to the question query. Populate `recipient` with public fields and return paginated results.

---

## Open Questions
- The `authController.js` and `middleware/auth.js` files are already implemented in your current workspace, whereas the spec suggested they'd be TODOs. I assume we keep them as is and proceed with completing the rest of the backend? (Please confirm or I will just leave them as they are).

## Verification Plan

### Automated Tests
Once the endpoints are implemented, we will run the provided tester suite using:
```bash
node tester/run.js http://localhost:3000
```
This suite covers all required tests (`auth`, `profile`, `send-question`, `inbox`, `answer`, `public-feed`, `global-feed`, `edge`) and bonus tests (`bonus-rate-limit`, `bonus-private`).

### Manual Verification
1. Start the server via `npm start`.
2. Open `http://localhost:3000` in the browser to interact with the static frontend, verifying that sign-up, sending a question, answering, and reading the feed all work end-to-end.
