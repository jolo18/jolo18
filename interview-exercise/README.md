# Test Automation Exercise - Library Loans API

Welcome! This is a small hands-on exercise. It takes about 35 minutes.

## Your task

This folder has a small API for a library. People can become members,
borrow books, renew loans and return books.

Build an automated test suite for this API.

- `API.md` tells you what the API **should** do.
- Your tests should check that the API really does it.
- If you find something that does not match `API.md`, write it down as a bug.

## Rules

- **Use AI tools as much as you like** (Claude or any other). We want to see
  how you work with them.
- Use any language and test tool you like (Java, JavaScript, Python,
  Rest Assured, Playwright, Postman, anything).
- Please share your screen and talk about what you are thinking.
- You can ask the interviewer questions at any time.
- It is fine if you do not finish. A few good tests are better than many
  weak ones.

## Start the API

You need Node.js 18 or newer.

```bash
cd interview-exercise
npm start
```

The API runs at `http://localhost:3000`. Check it works:

```bash
curl http://localhost:3000/health
```

Call `POST /reset` to put the data back to the start. This is useful
before each test.

## What to hand in at the end

1. Your tests, and how to run them.
2. A short list of the bugs you found.
3. A few words on what you would test next if you had more time.
