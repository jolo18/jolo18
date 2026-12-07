(function () {
  'use strict';

  const DEMO_USER = { email: 'tester@example.com', password: 'Test@1234' };
  const PROMO_CODES = { SAVE10: 10 };
  const CATEGORIES = ['All', 'Design', 'Testing', 'Data'];
  const STORAGE_KEYS = ['wb_session', 'wb_bookings', 'wb_taken', 'wb_counter'];

  const WORKSHOPS = [
    { id: 1, title: 'Playwright Basics', category: 'Testing', date: '2027-01-12', price: 1500, seats: 12 },
    { id: 2, title: 'Playwright Basics: Part 2', category: 'Testing', date: '2027-01-19', price: 1800, seats: 2 },
    { id: 3, title: 'Figma for Beginners', category: 'Design', date: '2027-01-08', price: 1200, seats: 8 },
    { id: 4, title: 'Design Systems in Practice', category: 'Design', date: '2027-02-02', price: 2500, seats: 0 },
    { id: 5, title: 'SQL for Testers', category: 'Data', date: '2027-01-15', price: 999, seats: 20 },
    { id: 6, title: 'API Testing with Postman', category: 'Testing', date: '2027-01-26', price: 1350, seats: 5 },
    { id: 7, title: 'Data Storytelling', category: 'Data', date: '2027-02-10', price: 2200, seats: 3 },
    { id: 8, title: 'Accessible Web Design', category: 'Design', date: '2027-01-22', price: 1750, seats: 6 }
  ];

  let config = {
    maxSeatsPerBooking: 5,
    labels: { signIn: 'Sign in', signOut: 'Sign out', book: 'Book', confirmBooking: 'Confirm booking' }
  };

  const header = document.getElementById('header');
  const main = document.getElementById('main');
  const dialogRoot = document.getElementById('dialog-root');

  // ---------- Small helpers ----------

  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      localStorage.setItem(key, JSON.stringify(value));
    },
    clear() {
      STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    }
  };

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (char) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
    ));
  }

  function money(amount) {
    return '₹' + amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatDate(iso) {
    return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
    });
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function seatsLeft(workshop) {
    const taken = store.get('wb_taken', {});
    return workshop.seats - (taken[workshop.id] || 0);
  }

  function seatsText(count) {
    if (count <= 0) return 'Sold out';
    return count === 1 ? '1 seat left' : `${count} seats left`;
  }

  // ---------- Pretend back end ----------

  async function loadWorkshops() {
    await wait(300 + Math.random() * 1200);
    return currentWorkshops();
  }

  function currentWorkshops() {
    return WORKSHOPS.map((workshop) => ({ ...workshop, seatsLeft: seatsLeft(workshop) }));
  }

  async function saveBooking(workshop, seats, total) {
    await wait(600);
    const counter = store.get('wb_counter', 1000) + 1;
    store.set('wb_counter', counter);

    const booking = {
      reference: 'WB-' + counter,
      workshopId: workshop.id,
      title: workshop.title,
      seats,
      total
    };
    const bookings = store.get('wb_bookings', []);
    bookings.push(booking);
    store.set('wb_bookings', bookings);

    const taken = store.get('wb_taken', {});
    taken[workshop.id] = (taken[workshop.id] || 0) + seats;
    store.set('wb_taken', taken);
    return booking;
  }

  function removeBooking(reference) {
    const bookings = store.get('wb_bookings', []);
    const booking = bookings.find((item) => item.reference === reference);
    if (!booking) return;
    store.set('wb_bookings', bookings.filter((item) => item.reference !== reference));

    const taken = store.get('wb_taken', {});
    taken[booking.workshopId] = Math.max(0, (taken[booking.workshopId] || 0) - booking.seats);
    store.set('wb_taken', taken);
  }

  // ---------- Header ----------

  function renderHeader() {
    const session = store.get('wb_session', null);
    if (!session) {
      header.innerHTML = '<span class="brand">Workshop Booking</span>';
      return;
    }
    const count = store.get('wb_bookings', []).length;
    const current = location.hash;
    header.innerHTML = `
      <span class="brand">Workshop Booking</span>
      <nav aria-label="Main">
        <a href="#/workshops" ${current === '#/bookings' ? '' : 'aria-current="page"'}>Workshops</a>
        <a href="#/bookings" data-testid="nav-bookings" ${current === '#/bookings' ? 'aria-current="page"' : ''}>My bookings (${count})</a>
      </nav>
      <span class="user" data-testid="user-email">${esc(session.email)}</span>
      <button type="button" id="signout">${esc(config.labels.signOut)}</button>`;
    document.getElementById('signout').addEventListener('click', () => {
      localStorage.removeItem('wb_session');
      location.hash = '#/signin';
    });
  }

  // ---------- Sign in ----------

  function renderSignIn() {
    main.innerHTML = `
      <form class="signin" id="signin-form" novalidate>
        <h1>${esc(config.labels.signIn)}</h1>
        <div class="field">
          <label for="email">Email</label>
          <input id="email" name="email" type="text" inputmode="email" autocomplete="username">
          <p class="error" id="email-error" role="alert"></p>
        </div>
        <div class="field">
          <label for="password">Password</label>
          <div class="password-row">
            <input id="password" name="password" type="password" autocomplete="current-password">
            <button type="button" id="toggle-password" aria-pressed="false">Show</button>
          </div>
          <p class="error" id="password-error" role="alert"></p>
        </div>
        <p class="error" id="form-error" role="alert"></p>
        <button type="submit" class="primary">${esc(config.labels.signIn)}</button>
        <p class="hint">Demo account: ${esc(DEMO_USER.email)} / ${esc(DEMO_USER.password)}</p>
      </form>`;

    const email = document.getElementById('email');
    const password = document.getElementById('password');
    const toggle = document.getElementById('toggle-password');

    toggle.addEventListener('click', () => {
      const show = password.type === 'password';
      password.type = show ? 'text' : 'password';
      toggle.textContent = show ? 'Hide' : 'Show';
      toggle.setAttribute('aria-pressed', String(show));
    });

    document.getElementById('signin-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const emailValue = email.value.trim();
      const passwordValue = password.value;
      const emailError = emailValue ? '' : 'Email is required.';
      const passwordError = passwordValue ? '' : 'Password is required.';
      document.getElementById('email-error').textContent = emailError;
      document.getElementById('password-error').textContent = passwordError;
      document.getElementById('form-error').textContent = '';
      if (emailError || passwordError) return;

      if (emailValue.toLowerCase() !== DEMO_USER.email || passwordValue !== DEMO_USER.password) {
        document.getElementById('form-error').textContent = 'Email or password is incorrect.';
        return;
      }
      store.set('wb_session', { email: DEMO_USER.email });
      location.hash = '#/workshops';
    });
  }

  // ---------- Workshops ----------

  function renderWorkshops() {
    main.innerHTML = `
      <h1>Workshops</h1>
      <p class="banner" id="banner" role="status" hidden></p>
      <div class="controls">
        <div>
          <label for="search">Search workshops</label>
          <input id="search" type="search" autocomplete="off">
        </div>
        <div>
          <label for="category">Category</label>
          <select id="category">${CATEGORIES.map((name) => `<option>${name}</option>`).join('')}</select>
        </div>
        <div>
          <label for="sort">Sort by</label>
          <select id="sort">
            <option value="date">Date: earliest first</option>
            <option value="price">Price: low to high</option>
          </select>
        </div>
      </div>
      <p class="count" id="result-count" data-testid="result-count" role="status"></p>
      <ul class="cards" id="cards"></ul>`;

    const view = { search: '', category: 'All', sort: 'date' };
    const cards = document.getElementById('cards');
    const count = document.getElementById('result-count');
    const banner = document.getElementById('banner');
    let all = null;

    function visibleWorkshops() {
      let list = all;
      if (view.category !== 'All') {
        list = list.filter((workshop) => workshop.category === view.category);
      } else if (view.search) {
        list = list.filter((workshop) => workshop.title.includes(view.search));
      }
      const sorted = list.slice();
      if (view.sort === 'price') {
        sorted.sort((a, b) => a.price - b.price);
      } else {
        sorted.sort((a, b) => a.date.localeCompare(b.date));
      }
      return sorted;
    }

    function draw() {
      if (all === null) {
        count.textContent = 'Loading workshops…';
        cards.innerHTML = '';
        return;
      }
      const list = visibleWorkshops();
      count.textContent = list.length === 0
        ? 'No workshops match your search.'
        : `Showing ${list.length} of ${all.length} workshops`;
      cards.innerHTML = list.map((workshop) => `
        <li class="card" data-testid="workshop-card">
          <span class="chip">${esc(workshop.category)}</span>
          <h2>${esc(workshop.title)}</h2>
          <p class="meta">${formatDate(workshop.date)}</p>
          <p class="price">${money(workshop.price)}</p>
          <p class="meta" data-testid="seats-left">${seatsText(workshop.seatsLeft)}</p>
          <button type="button" data-id="${workshop.id}"
            aria-label="${esc(config.labels.book)} ${esc(workshop.title)}"
            ${workshop.seatsLeft <= 0 ? 'disabled' : ''}>${esc(config.labels.book)}</button>
        </li>`).join('');
    }

    document.getElementById('search').addEventListener('input', (event) => {
      view.search = event.target.value.trim();
      draw();
    });
    document.getElementById('category').addEventListener('change', (event) => {
      view.category = event.target.value;
      draw();
    });
    document.getElementById('sort').addEventListener('change', (event) => {
      view.sort = event.target.value;
      draw();
    });

    cards.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-id]');
      if (!button || all === null) return;
      const workshop = all.find((item) => item.id === Number(button.dataset.id));
      openBookingDialog(workshop, (booking) => {
        all = currentWorkshops();
        banner.textContent = `Booking confirmed. Reference ${booking.reference}.`;
        banner.hidden = false;
        renderHeader();
        draw();
      });
    });

    draw();
    loadWorkshops().then((list) => {
      all = list;
      if (document.getElementById('cards') === cards) draw();
    });
  }

  // ---------- Booking dialog ----------

  function closeDialog() {
    dialogRoot.innerHTML = '';
  }

  function openBookingDialog(workshop, onBooked) {
    const draft = { seats: 1, discountPercent: 0 };
    const seatOptions = [];
    for (let seats = 1; seats <= config.maxSeatsPerBooking; seats += 1) {
      seatOptions.push(`<option value="${seats}">${seats}</option>`);
    }

    dialogRoot.innerHTML = `
      <div class="backdrop">
        <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="booking-title" tabindex="-1">
          <h2 id="booking-title">${esc(workshop.title)}</h2>
          <p class="meta">${formatDate(workshop.date)} · ${seatsText(workshop.seatsLeft)}</p>
          <div>
            <label for="seats">Seats</label>
            <select id="seats">${seatOptions.join('')}</select>
          </div>
          <div>
            <label for="promo">Promo code</label>
            <div class="row">
              <input id="promo" type="text" autocomplete="off">
              <button type="button" id="apply-promo">Apply</button>
            </div>
            <p class="error" id="promo-message" role="alert"></p>
          </div>
          <dl class="summary">
            <div><dt>Price per seat</dt><dd>${money(workshop.price)}</dd></div>
            <div><dt>Discount</dt><dd data-testid="discount"></dd></div>
            <div><dt>Total</dt><dd data-testid="total"></dd></div>
          </dl>
          <div class="actions">
            <button type="button" id="close-dialog">Close</button>
            <button type="button" id="confirm-booking" class="primary">${esc(config.labels.confirmBooking)}</button>
          </div>
        </div>
      </div>`;

    const dialog = dialogRoot.querySelector('.dialog');
    const promo = document.getElementById('promo');
    const promoMessage = document.getElementById('promo-message');
    const confirm = document.getElementById('confirm-booking');

    function total() {
      return Math.round(workshop.price * draft.seats * (100 - draft.discountPercent)) / 100;
    }

    function drawSummary() {
      dialog.querySelector('[data-testid="discount"]').textContent = draft.discountPercent + '%';
      dialog.querySelector('[data-testid="total"]').textContent = money(total());
    }

    document.getElementById('seats').addEventListener('change', (event) => {
      draft.seats = Number(event.target.value);
      drawSummary();
    });

    document.getElementById('apply-promo').addEventListener('click', () => {
      const code = promo.value.trim().toUpperCase();
      if (!code) {
        promoMessage.textContent = 'Enter a promo code.';
        return;
      }
      const percent = PROMO_CODES[code];
      if (!percent) {
        promoMessage.textContent = 'This code is not valid.';
        return;
      }
      draft.discountPercent += percent;
      promoMessage.textContent = `Code applied: ${percent}% off.`;
      drawSummary();
    });

    confirm.addEventListener('click', async () => {
      confirm.textContent = 'Saving…';
      const booking = await saveBooking(workshop, draft.seats, total());
      closeDialog();
      onBooked(booking);
    });

    document.getElementById('close-dialog').addEventListener('click', closeDialog);
    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeDialog();
    });

    drawSummary();
    dialog.focus();
  }

  // ---------- My bookings ----------

  function renderBookings() {
    const bookings = store.get('wb_bookings', []).slice().reverse();
    main.innerHTML = `
      <h1>My bookings</h1>
      ${bookings.length === 0
        ? '<p id="no-bookings">You have no bookings yet.</p>'
        : `<ul class="bookings">${bookings.map((booking) => `
            <li class="booking" data-testid="booking">
              <h2>${esc(booking.title)}</h2>
              <p class="meta">Reference ${esc(booking.reference)}</p>
              <p>${booking.seats === 1 ? '1 seat' : booking.seats + ' seats'}</p>
              <p>Total paid ${money(booking.total)}</p>
              <button type="button" data-reference="${esc(booking.reference)}"
                aria-label="Cancel booking ${esc(booking.reference)}">Cancel</button>
            </li>`).join('')}</ul>`}`;

    main.querySelectorAll('button[data-reference]').forEach((button) => {
      button.addEventListener('click', () => openCancelDialog(button.dataset.reference));
    });
  }

  function openCancelDialog(reference) {
    dialogRoot.innerHTML = `
      <div class="backdrop">
        <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="cancel-title" tabindex="-1">
          <h2 id="cancel-title">Cancel this booking?</h2>
          <p class="meta">Reference ${esc(reference)}. The seats will be released.</p>
          <div class="actions">
            <button type="button" id="keep-booking">Keep booking</button>
            <button type="button" id="confirm-cancel" class="primary">Yes, cancel</button>
          </div>
        </div>
      </div>`;

    const dialog = dialogRoot.querySelector('.dialog');
    document.getElementById('keep-booking').addEventListener('click', closeDialog);
    document.getElementById('confirm-cancel').addEventListener('click', () => {
      removeBooking(reference);
      closeDialog();
      renderHeader();
      renderBookings();
    });
    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeDialog();
    });
    dialog.focus();
  }

  // ---------- Routing ----------

  const routes = {
    '#/signin': { render: renderSignIn },
    '#/workshops': { render: renderWorkshops, needsSignIn: true },
    '#/bookings': { render: renderBookings }
  };

  function route() {
    const signedIn = store.get('wb_session', null) !== null;
    const page = routes[location.hash];

    if (!page) {
      location.hash = signedIn ? '#/workshops' : '#/signin';
      return;
    }
    if (page.needsSignIn && !signedIn) {
      location.hash = '#/signin';
      return;
    }
    if (page.render === renderSignIn && signedIn) {
      location.hash = '#/workshops';
      return;
    }
    closeDialog();
    renderHeader();
    page.render();
  }

  document.getElementById('reset').addEventListener('click', () => {
    store.clear();
    if (location.hash === '#/signin') route();
    else location.hash = '#/signin';
  });

  window.addEventListener('hashchange', route);

  fetch('config.json', { cache: 'no-store' })
    .then((response) => response.json())
    .then((loaded) => {
      config = {
        maxSeatsPerBooking: loaded.maxSeatsPerBooking || config.maxSeatsPerBooking,
        labels: { ...config.labels, ...loaded.labels }
      };
    })
    .catch(() => {})
    .finally(route);
})();
