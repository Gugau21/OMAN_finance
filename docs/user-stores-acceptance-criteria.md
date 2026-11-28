## 1. See all live stocks

**Acceptance criteria:**

- See a list of all 30 stocks. For each stock we see:
  - Name and symbol
  - Minimized "Line" graph
  - Current live price in USD (15 minute delay)
  - Change (% and numerical) from the last 60 minutes
- You can see a specific stock by clicking on it
- You can sort the list by Price, Change, or Symbol

## 2. See specific stock

**Acceptance criteria:**

- See the name and symbol of the specific stock
- See the current live price in USD (15 minute delay)
- See a graph with the price history for the last 60 minutes (1 candle per minute)
- See a bar graph with the volume history for the last 60 minutes (1 bar per minute)
- See the change (% and numerical) from the last 60 minutes
- The graph must update every minute
- Be able to change the graph representation between "Candle" and "Line"
- See whether the market is closed or open
- See the stock price when hovering the mouse over a specific candle or point on the line

## 3. Create account

**Acceptance criteria:**

- A registration form asks for name, email, password and password confirmation
- Email must be a valid format and not already registered; if it is, show "An account with this email already exists"
- Password must be at least 8 characters with at least one letter and one digit. The rules are shown on the form before submitting
- Password and confirmation must match, or an error is shown
- A new account starts with a demo cash balance of 0 USD
- After registering, the user is logged in and taken to the stock list page

## 4. Log in

**Acceptance criteria:**

- The login form asks for email and password
- Wrong credentials show "Invalid email or password". The message doesn't reveal which of the two was wrong
- After logging in, the user goes back to the page they came from (default: the stock list)
- The header shows the user's name and a Logout button instead of Login / Create account
- The user stays logged in after a page refresh, until they log out or the session expires (e.g. after 7 days)
- Stock list and stock detail pages stay viewable without logging in. Account, portfolio and trading need a login
- Opening a private page while logged out redirects to login, then back to that page

## 5. Log out

**Acceptance criteria:**

- A Logout button is visible on every page while logged in
- After logout the session is invalidated on the server, not just in the browser
- The user is taken to the stock list, and the header shows Login / Create account again
- Using the browser's Back button or refreshing a private page after logout redirects to login

## 6. Password reset while logged out

**Acceptance criteria:**

- The login page has a "Forgot password?" link
- The user enters their email and gets the same message whether or not the account exists ("If an account exists, we've sent a link")
- If the account exists, an email with a reset link is sent
- The link expires after 15 minutes
- The link opens a form for a new password and its confirmation, with the same rules as in story 3
- The link works only once. An expired or used link shows an error and offers to send a new one
- After the reset, the old password no longer works and the new one does
- All existing sessions of that user are logged out

## 7. Change password

**Acceptance criteria:**

- The account page has a Change password form with current password, new password and confirmation
- A wrong current password shows an error, and nothing changes
- The new password follows the rules from story 3
- On success a confirmation is shown. The current session stays logged in and all other sessions are logged out

## 8. See account

**Acceptance criteria:**

- Clicking the user's name in the header opens the account page
- The page shows the name, email and account creation date
- The page links to Change password (story 7) and to deposit/withdraw (story 11)

## 9. See portfolio holdings

**Acceptance criteria:**

- The portfolio page lists every stock the user owns. Each row shows:
  - Name and symbol
  - Quantity owned
  - Current price in USD (15 minute delay)
  - Current value (quantity × current price)
  - Profit/loss (% and numerical) against the amount paid
- Clicking a row opens the stock detail page
- Current price, value and profit/loss update every minute
- With no holdings, the page shows "You don't own any stocks yet" and a link to the stock list

## 10. See portfolio summary

**Acceptance criteria:**

- At the top of the portfolio page, see:
  - Current demo cash balance
  - Total invested (sum of amounts paid for current holdings)
  - Current holdings value
  - Total account value (cash + holdings value)
  - Total profit/loss (% and numerical)
- The values update every minute, together with the holdings list

## 11. Deposit and withdraw demo money

**Acceptance criteria:**

- The user enters an amount in USD: positive, with at most 2 decimal places, and at most 100,000 per deposit
- Invalid amounts show an error, and nothing changes
- After a successful deposit, the cash balance goes up by that amount immediately and a confirmation is shown
- The user can't withdraw more than their cash balance. An error shows the maximum available
- After a successful withdrawal, the cash balance goes down by that amount immediately and a confirmation is shown

## 12. Buy stocks

**Acceptance criteria:**

- The stock detail page has a Buy button. Logged-out users who click it are sent to login
- The user enters a quantity in whole shares, at least 1
- Before confirming, the form shows the current price, an estimated total cost and the cash balance
- The trade uses the latest price the server has when it runs, and the final price and total are shown in the confirmation
- If the cash balance isn't enough, an error is shown and nothing is bought
- On success, cash goes down by the total and the holding goes up by the quantity. All of this is saved together or not at all
- The new holding shows up in the portfolio right away

## 13. Sell stocks

**Acceptance criteria:**

- A Sell button is shown on the stock detail page, and on each portfolio row, only when the user owns that stock
- The user enters a quantity from 1 up to the number owned. A "Sell all" option fills in the full amount
- Before confirming, the form shows the current price and the estimated proceeds for those shares
- The trade uses the latest price the server has when it runs, and the final price and total are shown in the confirmation
- On success, cash goes up by the proceeds and the holding goes down. All of this is saved together or not at all
- Selling the last share removes the stock from the portfolio

## 14. Pin / unpin a stock WiP

**Acceptance criteria:**

- Each stock list row and the stock detail page have a pin icon that switches between pinned and unpinned
- The icon shows the current state: filled star when pinned, outlined star when not
- Pins are saved to the account, so they stay after logout and on other devices
- Logged-out users don't see the pin icon
- Pinned stocks appear in a "Pinned" section above the other stocks
- Sorting by Price, Change, or Symbol applies within each section
- Unpinning a stock moves it back to the main list straight away
- With no pinned stocks, the list looks the same as in Iteration 1

## XX. Get company name per symbol (refactor)