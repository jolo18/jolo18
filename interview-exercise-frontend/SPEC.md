# Workshop Booking - what the app should do

The app runs at `http://localhost:4000`. It is a small site where a person
signs in, finds a workshop, books seats and manages their bookings.

Demo account:

- Email: `tester@example.com`
- Password: `Test@1234`

Everything is saved in the browser. A new browser profile starts clean.
The **Reset demo data** button at the bottom of every page also puts the
app back to the start.

## 1. Sign in

- The page has an **Email** field, a **Password** field and a **Sign in** button.
- An empty email shows `Email is required.`
- An empty password shows `Password is required.`
- A wrong email or password shows `Email or password is incorrect.` and you stay on the page.
- The password is hidden by default. The **Show** button shows it and the button changes to **Hide**.
- After a correct sign-in you see the **Workshops** page. Your email is shown in the header.
- You stay signed in after a page reload.
- If you are **not** signed in, opening any other page takes you to **Sign in**.

## 2. Workshops

- The list takes a moment to load. While it loads, the page shows `Loading workshops…`
- There are 8 workshops. Each card shows the category, title, date, price and seats left.
- Above the list, the page shows how many are visible, for example `Showing 3 of 8 workshops`.
- A workshop with no seats shows `Sold out` and its **Book** button is disabled.

### Search

- Search matches the workshop **title** as you type.
- Upper and lower case do **not** matter. Typing `sql` finds `SQL for Testers`.
- If nothing matches, the page shows `No workshops match your search.`

### Category

- The choices are `All`, `Design`, `Testing` and `Data`.
- Search and category work **together**. With category `Testing` and search
  `API`, only `API Testing with Postman` is shown.

### Sort

- `Date: earliest first` is the default.
- `Price: low to high` puts the cheapest workshop first.

## 3. Booking

Pressing **Book** on a workshop opens a booking window.

### Seats

- You can book from 1 up to **5** seats in one booking.
- You can never choose more seats than the workshop has left. If a workshop
  has 2 seats left, the choices are 1 and 2.

### Price

- Total = price per seat × seats, minus any discount.
- Amounts are shown like `₹1,350.00`.

### Promo code

- The code `SAVE10` takes 10% off the total. Upper and lower case do not matter.
- A good code shows `Code applied: 10% off.`
- A wrong code shows `This code is not valid.`
- An empty code shows `Enter a promo code.`
- A code can be used only **once** per booking. Applying it again shows
  `This code is already applied.` and the total does not change.

### Confirm

- While the booking is being saved, the **Confirm booking** button is
  disabled and shows `Saving…`. A double click must make only **one** booking.
- After saving, the window closes and the page shows
  `Booking confirmed. Reference WB-1001.` (the number goes up by 1 each time).
- The workshop's seats left goes down by the number of seats booked.
- **Close** closes the window without booking. So does the `Esc` key.

## 4. My bookings

- The header link shows the number of bookings, for example `My bookings (2)`.
- Bookings are listed newest first. Each one shows the workshop title,
  the reference, the number of seats and the total paid.
- With no bookings, the page shows `You have no bookings yet.`
- **Cancel** asks `Cancel this booking?`
  - **Keep booking** closes the question and changes nothing.
  - **Yes, cancel** removes the booking and gives the seats back to the workshop.
- Bookings are still there after a page reload.

## 5. Sign out

- **Sign out** takes you to the **Sign in** page.
- After signing out, you cannot open **Workshops** or **My bookings**
  until you sign in again.
