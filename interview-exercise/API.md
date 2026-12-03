# Library Loans API - what it should do

Base URL: `http://localhost:3000`

All requests and responses use JSON. Errors look like this:

```json
{ "error": "A short message" }
```

Dates are always `YYYY-MM-DD`.

## Books

The library starts with 6 books. Each book has `id`, `title`, `author`,
`totalCopies` and `availableCopies`.

| Method | Path | What it does |
|---|---|---|
| GET | `/books` | List all books |
| GET | `/books?available=true` | Only books with at least one free copy |
| GET | `/books?available=false` | Only books with no free copy |
| GET | `/books/{id}` | One book. `404` if it does not exist |

Any other value for `available` gives `400`.

## Members

| Method | Path | What it does |
|---|---|---|
| POST | `/members` | Create a member. Returns `201` |
| GET | `/members/{id}` | One member, with `activeLoans` count. `404` if not found |

Body for `POST /members`:

```json
{ "name": "Asha", "email": "asha@example.com" }
```

Rules:

- `name` and `email` are required. A missing or bad value gives `400`.
- Emails must be unique. Upper and lower case do not matter, so
  `Asha@Example.com` and `asha@example.com` are the same email.
  A repeated email gives `409`.

## Loans

| Method | Path | What it does |
|---|---|---|
| POST | `/loans` | Borrow a book. Returns `201` |
| GET | `/loans/{id}` | One loan. `404` if not found |
| POST | `/loans/{id}/renew` | Extend the due date |
| POST | `/loans/{id}/return` | Give the book back |

A loan looks like this:

```json
{
  "id": 1,
  "memberId": 1,
  "bookId": 2,
  "borrowedOn": "2026-01-01",
  "dueOn": "2026-01-15",
  "renewals": 0,
  "status": "active",
  "returnedOn": null,
  "lateFee": 0
}
```

### Borrow: `POST /loans`

```json
{ "memberId": 1, "bookId": 2, "borrowedOn": "2026-01-01" }
```

- `borrowedOn` is optional. If you leave it out, today is used.
- `dueOn` is 14 days after `borrowedOn`.
- The book's `availableCopies` goes down by 1.
- Missing or bad `memberId` / `bookId` gives `400`.
- Unknown member or book gives `404`.
- No free copy of the book gives `409`.
- A member can have at most **3 active loans**. A 4th gives `409`.

### Renew: `POST /loans/{id}/renew`

- Adds 7 days to `dueOn` and adds 1 to `renewals`.
- A loan can be renewed at most **2 times**. A 3rd try gives `409`.
- A returned loan cannot be renewed. This gives `409`.

### Return: `POST /loans/{id}/return`

```json
{ "returnedOn": "2026-01-20" }
```

- `returnedOn` is optional. If you leave it out, today is used.
- `status` becomes `returned`.
- The book's `availableCopies` goes up by 1.
- Late fee is **5 per day** after `dueOn`. On time means a fee of 0.
- The late fee is never more than **100**.
- `returnedOn` before `borrowedOn` gives `400`.
- Returning the same loan twice gives `409`.

## Helpers

| Method | Path | What it does |
|---|---|---|
| GET | `/health` | Returns `{ "status": "ok" }` |
| POST | `/reset` | Clears all members and loans and restores the books |
