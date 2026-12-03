// Library Loans API - a small in-memory API for a test automation exercise.
// No dependencies. Start with: npm start

const http = require('http');

const PORT = Number(process.env.PORT) || 3000;
const API_KEY = process.env.API_KEY || '';

const LOAN_DAYS = 14;
const RENEW_DAYS = 7;
const MAX_RENEWALS = 2;
const MAX_ACTIVE_LOANS = 3;
const FEE_PER_DAY = 5;
const MAX_FEE = 100;

let books, members, loans, nextMemberId, nextLoanId;

function reset() {
  books = [
    { id: 1, title: 'Clean Code', author: 'Robert C. Martin', totalCopies: 3, availableCopies: 3 },
    { id: 2, title: 'The Pragmatic Programmer', author: 'Andrew Hunt', totalCopies: 2, availableCopies: 2 },
    { id: 3, title: 'Refactoring', author: 'Martin Fowler', totalCopies: 1, availableCopies: 1 },
    { id: 4, title: 'Domain-Driven Design', author: 'Eric Evans', totalCopies: 1, availableCopies: 0 },
    { id: 5, title: 'Working Effectively with Legacy Code', author: 'Michael Feathers', totalCopies: 4, availableCopies: 4 },
    { id: 6, title: 'Release It!', author: 'Michael Nygard', totalCopies: 2, availableCopies: 2 }
  ];
  members = [];
  loans = [];
  nextMemberId = 1;
  nextLoanId = 1;
}
reset();

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function parseDate(value, field) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError(400, `${field} must be a date in YYYY-MM-DD format`);
  }
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, `${field} is not a real date`);
  }
  return date;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function daysBetween(from, to) {
  return Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86400000);
}

function findOr404(list, id, name) {
  const item = list.find((entry) => entry.id === Number(id));
  if (!item) throw new ApiError(404, `${name} ${id} not found`);
  return item;
}

function requireId(value, field) {
  if (!Number.isInteger(value) || value < 1) {
    throw new ApiError(400, `${field} is required and must be a whole number`);
  }
  return value;
}

const routes = [
  ['GET', /^\/health$/, () => [200, { status: 'ok' }]],

  ['POST', /^\/reset$/, () => {
    reset();
    return [200, { status: 'reset' }];
  }],

  ['GET', /^\/books$/, (_match, _body, query) => {
    const available = query.get('available');
    if (available !== null && available !== 'true' && available !== 'false') {
      throw new ApiError(400, 'available must be true or false');
    }
    let result = books;
    if (available === 'true') result = books.filter((book) => book.availableCopies > 0);
    if (available === 'false') result = books.filter((book) => book.availableCopies === 0);
    return [200, result];
  }],

  ['GET', /^\/books\/(\d+)$/, (match) => [200, findOr404(books, match[1], 'Book')]],

  ['POST', /^\/members$/, (_match, body) => {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    if (!name) throw new ApiError(400, 'name is required');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new ApiError(400, 'email is required and must be valid');
    if (members.some((member) => member.email === email)) {
      throw new ApiError(409, 'A member with this email already exists');
    }
    const member = { id: nextMemberId++, name, email };
    members.push(member);
    return [201, member];
  }],

  ['GET', /^\/members\/(\d+)$/, (match) => {
    const member = findOr404(members, match[1], 'Member');
    const activeLoans = loans.filter((loan) => loan.memberId === member.id && loan.status === 'active').length;
    return [200, { ...member, activeLoans }];
  }],

  ['POST', /^\/loans$/, (_match, body) => {
    const memberId = requireId(body.memberId, 'memberId');
    const bookId = requireId(body.bookId, 'bookId');
    const borrowedOn = body.borrowedOn === undefined ? today() : body.borrowedOn;
    parseDate(borrowedOn, 'borrowedOn');

    const member = findOr404(members, memberId, 'Member');
    const book = findOr404(books, bookId, 'Book');

    const active = loans.filter((loan) => loan.memberId === member.id && loan.status === 'active');
    if (active.length > MAX_ACTIVE_LOANS) {
      throw new ApiError(409, `A member can have at most ${MAX_ACTIVE_LOANS} active loans`);
    }
    if (book.availableCopies < 1) {
      throw new ApiError(409, 'No copies of this book are available');
    }

    book.availableCopies -= 1;
    const loan = {
      id: nextLoanId++,
      memberId: member.id,
      bookId: book.id,
      borrowedOn,
      dueOn: addDays(borrowedOn, LOAN_DAYS),
      renewals: 0,
      status: 'active',
      returnedOn: null,
      lateFee: 0
    };
    loans.push(loan);
    return [201, loan];
  }],

  ['GET', /^\/loans\/(\d+)$/, (match) => [200, findOr404(loans, match[1], 'Loan')]],

  ['POST', /^\/loans\/(\d+)\/renew$/, (match) => {
    const loan = findOr404(loans, match[1], 'Loan');
    if (loan.renewals >= MAX_RENEWALS) {
      throw new ApiError(409, `A loan can be renewed at most ${MAX_RENEWALS} times`);
    }
    loan.renewals += 1;
    loan.dueOn = addDays(loan.dueOn, RENEW_DAYS);
    return [200, loan];
  }],

  ['POST', /^\/loans\/(\d+)\/return$/, (match, body) => {
    const loan = findOr404(loans, match[1], 'Loan');
    if (loan.status === 'returned') throw new ApiError(409, 'This loan is already returned');

    const returnedOn = body.returnedOn === undefined ? today() : body.returnedOn;
    parseDate(returnedOn, 'returnedOn');
    if (daysBetween(loan.borrowedOn, returnedOn) < 0) {
      throw new ApiError(400, 'returnedOn cannot be before borrowedOn');
    }

    const daysLate = Math.max(0, daysBetween(loan.dueOn, returnedOn));
    loan.status = 'returned';
    loan.returnedOn = returnedOn;
    loan.lateFee = daysLate * FEE_PER_DAY;
    return [200, loan];
  }]
];

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 100000) reject(new ApiError(413, 'Request body is too large'));
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return reject(new ApiError(400, 'Request body must be a JSON object'));
        }
        resolve(parsed);
      } catch {
        reject(new ApiError(400, 'Request body is not valid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function send(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (API_KEY && path !== '/health' && req.headers['x-api-key'] !== API_KEY) {
      throw new ApiError(401, 'Missing or wrong x-api-key header');
    }

    const pathMatches = routes.filter(([, pattern]) => pattern.test(path));
    if (pathMatches.length === 0) throw new ApiError(404, 'Route not found');
    const route = pathMatches.find(([method]) => method === req.method);
    if (!route) throw new ApiError(405, `${req.method} is not allowed on this route`);

    const body = req.method === 'POST' ? await readBody(req) : {};
    const [status, payload] = route[2](path.match(route[1]), body, url.searchParams);
    send(res, status, payload);
  } catch (error) {
    if (error instanceof ApiError) return send(res, error.status, { error: error.message });
    console.error(error);
    send(res, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`Library Loans API running at http://localhost:${PORT}`);
  if (API_KEY) console.log('API key mode is ON: send the x-api-key header on every request');
});
