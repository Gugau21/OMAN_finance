# API Sequence Diagrams

## Story 1: See all live stocks

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend

    User->>Frontend: Open stock list page

    Note over Frontend,Backend: 1. Subscribe to live updates first (STOMP /ws)
    Frontend->>Backend: SUBSCRIBE /topic/market/status
    Frontend->>Backend: SUBSCRIBE /topic/stocks/sparkline
    Frontend->>Backend: SUBSCRIBE /topic/stocks/stat

    Note over Frontend,Backend: 2. Load initial snapshots (REST)
    Frontend->>Backend: GET /api/market/status
    Backend-->>Frontend: 200 OK
    Frontend->>Backend: GET /api/stocks
    Backend-->>Frontend: 200 OK
    Frontend->>Backend: GET /api/stocks/sparkline
    Backend-->>Frontend: 200 OK
    Frontend->>Backend: GET /api/stocks/stat
    Backend-->>Frontend: 200 OK
    Frontend-->>User: Render 30 stocks with sparklines, prices & changes

    loop Every minute (while market is open)
        Backend-->>Frontend: PUSH /topic/stocks/sparkline
        Backend-->>Frontend: PUSH /topic/stocks/stat
        Frontend-->>User: Update row sparklines & stats
    end

    opt Market opens or closes
        Backend-->>Frontend: PUSH /topic/market/status
    end

    User->>Frontend: Sort by Price / Change / Symbol
    Note over Frontend: Sorted locally in browser (no API call)
```

---

## Story 2: See specific stock

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend

    User->>Frontend: Open stock page (e.g. AAPL)

    Note over Frontend,Backend: 1. Subscribe to live updates for this stock (STOMP /ws)
    Frontend->>Backend: SUBSCRIBE /topic/market/status
    Frontend->>Backend: SUBSCRIBE /topic/stocks/{symbol}/candles
    Frontend->>Backend: SUBSCRIBE /topic/stocks/{symbol}/stat

    Note over Frontend,Backend: 2. Load initial snapshots (REST)
    Frontend->>Backend: GET /api/market/status
    Backend-->>Frontend: 200 OK
    Frontend->>Backend: GET /api/stocks/{symbol}
    alt Tracked symbol
        Backend-->>Frontend: 200 OK
    else Unknown symbol
        Backend-->>Frontend: 404 Not Found
    end
    Frontend->>Backend: GET /api/stocks/{symbol}/candles
    Backend-->>Frontend: 200 OK
    Frontend->>Backend: GET /api/stocks/{symbol}/stat
    Backend-->>Frontend: 200 OK
    Frontend-->>User: Render name, price, 60m chart, volume bars & market status

    loop Every minute (while market is open)
        Backend-->>Frontend: PUSH /topic/stocks/{symbol}/candles
        Backend-->>Frontend: PUSH /topic/stocks/{symbol}/stat
        Frontend-->>User: Append candle & update live price/change
    end

    User->>Frontend: Toggle Candle/Line view or hover a candle
    Note over Frontend: Handled locally in browser (no API call)
```

---

## Story 3: Create account

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend

    User->>Frontend: Fill registration form & submit
    Frontend->>Backend: POST /api/auth/register

    alt Registration succeeds
        Backend-->>Frontend: 201 Created (Set-Cookie: SESSION)
        Frontend-->>User: Update header & redirect to stock list
    else Invalid fields
        Backend-->>Frontend: 400 Bad Request
        Frontend-->>User: Show field validation errors
    else Email already taken
        Backend-->>Frontend: 409 Conflict
        Frontend-->>User: Show "An account with this email already exists"
    end
```

---

## Story 4: Log in

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend

    Note over User,Backend: Opening a private page while logged out
    User->>Frontend: Open /portfolio
    Frontend->>Backend: GET /api/portfolio
    Backend-->>Frontend: 401 Unauthorized
    Frontend-->>User: Redirect to /login (remember /portfolio)

    Note over User,Backend: Submitting login form
    User->>Frontend: Enter email & password
    Frontend->>Backend: POST /api/auth/login

    alt Valid credentials
        Backend-->>Frontend: 200 OK (Set-Cookie: SESSION)
        Frontend-->>User: Show name + Logout in header & redirect to /portfolio
    else Wrong email or password
        Backend-->>Frontend: 401 Unauthorized
        Frontend-->>User: Show "Invalid email or password"
    end

    Note over User,Backend: Staying logged in after a page refresh
    User->>Frontend: Refresh browser
    Frontend->>Backend: GET /api/account (browser sends SESSION cookie)
    Backend-->>Frontend: 200 OK
    Frontend-->>User: Keep user logged in & show name in header
```

---

## Story 5: Log out

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend

    User->>Frontend: Click Logout
    Frontend->>Backend: POST /api/auth/logout
    Backend-->>Frontend: 204 No Content (clears SESSION cookie)
    Frontend-->>User: Show Login / Create account in header & go to stock list

    Note over User,Backend: Trying to go back to a private page after logout
    User->>Frontend: Press Back button or open /portfolio
    Frontend->>Backend: GET /api/portfolio
    Backend-->>Frontend: 401 Unauthorized
    Frontend-->>User: Redirect to /login
```

---

## Story 6: Password reset while logged out

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend
    participant Email

    User->>Frontend: Click "Forgot password?" & submit email
    Frontend->>Backend: POST /api/auth/password-reset { email }
    opt Account exists for email
        Note over Backend: Generate token, invalidate older unused ones, save (token, userId, 15m expiry)
        Backend->>Email: Send link: /reset-password?token={token}
    end
    Backend-->>Frontend: 202 Accepted (empty body, no token)
    Frontend-->>User: Show "If an account exists, we've sent a link"

    Email-->>User: User clicks /reset-password?token={token}
    User->>Frontend: Browser opens /reset-password?token={token}
    Note over Frontend: Reads token from URL query string
    Frontend->>Backend: POST /api/auth/password-reset/check { token }
    Note over Backend: Check token exists, unused & unexpired (does not consume it)

    alt Token is valid
        Backend-->>Frontend: 204 No Content
        Frontend-->>User: Show new password form
        User->>Frontend: Enter newPassword & confirmation (checked on frontend)
        Frontend->>Backend: POST /api/auth/password-reset/confirm { token, newPassword }
        alt Reset succeeds
            Note over Backend: Look up userId by token, set password, burn token, end all sessions
            Backend-->>Frontend: 204 No Content (clears SESSION cookie)
            Frontend-->>User: Confirm & redirect to /login
        else Validation error
            Backend-->>Frontend: 400 Bad Request { code: VALIDATION_FAILED, fieldErrors }
            Frontend-->>User: Show field errors
        else Token expired or already used
            Backend-->>Frontend: 422 Unprocessable Entity { code: RESET_TOKEN_INVALID }
            Frontend-->>User: Show error & offer to send a new link
        end
    else Token is expired, used, or unknown
        Backend-->>Frontend: 422 Unprocessable Entity { code: RESET_TOKEN_INVALID }
        Frontend-->>User: Show error & offer to send a new link
    end
```

---

## Story 7: Change password

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend

    User->>Frontend: Fill current + new password on Account page
    Frontend->>Backend: PUT /api/account/password

    alt Password changed
        Backend-->>Frontend: 204 No Content (other sessions ended, current kept)
        Frontend-->>User: Show confirmation
    else Wrong current password
        Backend-->>Frontend: 422 Unprocessable Entity
        Frontend-->>User: Show error (nothing changed)
    else New password invalid
        Backend-->>Frontend: 400 Bad Request
        Frontend-->>User: Show validation error
    end
```

---

## Story 8: See account

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend

    User->>Frontend: Click user's name in header
    Frontend->>Backend: GET /api/account

    alt Logged in
        Backend-->>Frontend: 200 OK
        Frontend-->>User: Render name, email, created date & action links
    else Session missing or expired
        Backend-->>Frontend: 401 Unauthorized
        Frontend-->>User: Redirect to /login
    end
```

---

## Stories 9 & 10: See portfolio holdings & summary

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend

    User->>Frontend: Open portfolio page

    Frontend->>Backend: SUBSCRIBE /user/queue/portfolio (authenticated via SESSION cookie)
    Frontend->>Backend: GET /api/portfolio

    alt Logged in
        Backend-->>Frontend: 200 OK
        Frontend-->>User: Render summary cards & holdings list (or empty state)

        loop Every minute (while market is open) or on trade / cash change
            Backend-->>Frontend: PUSH /user/queue/portfolio
            Frontend-->>User: Replace summary cards, holdings, P/L, return & cash balance
        end
    else Not logged in
        Backend-->>Frontend: 401 Unauthorized
        Frontend-->>User: Redirect to /login
    end
```

---

## Story 11: Deposit and withdraw demo money

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend

    User->>Frontend: Open deposit / withdraw page
    Frontend->>Backend: GET /api/cash
    Backend-->>Frontend: 200 OK
    Frontend-->>User: Show cash balance, net withdrawn & form

    alt User deposits money
        User->>Frontend: Enter amount & click Deposit
        Frontend->>Backend: POST /api/cash/deposit
        alt Valid amount (<= 100,000 USD)
            Backend-->>Frontend: 200 OK
            Frontend-->>User: Update cash balance immediately & show confirmation
        else Invalid amount or over 100,000
            Backend-->>Frontend: 400 Bad Request
            Frontend-->>User: Show validation error
        end
    else User withdraws money
        User->>Frontend: Enter amount & click Withdraw
        Frontend->>Backend: POST /api/cash/withdrawal
        alt Enough cash
            Backend-->>Frontend: 200 OK
            Frontend-->>User: Update cash balance immediately & show confirmation
        else More than available cash
            Backend-->>Frontend: 422 Unprocessable Entity
            Frontend-->>User: Show insufficient cash error (nothing withdrawn)
        else Invalid amount
            Backend-->>Frontend: 400 Bad Request
            Frontend-->>User: Show validation error
        end
    end
```

---

## Story 12: Buy stocks

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend

    Note over User,Frontend: User is on stock detail page (price already loaded via Story 2)
    User->>Frontend: Click Buy

    alt User is not logged in
        Frontend-->>User: Redirect to /login (then back here)
    else User is logged in
        Frontend->>Backend: GET /api/cash
        Backend-->>Frontend: 200 OK
        Frontend-->>User: Show Buy form (current price, estimated total, cash balance)

        User->>Frontend: Enter quantity & confirm Buy
        Frontend->>Backend: POST /api/trades/buy

        alt Trade succeeds
            Backend-->>Frontend: 200 OK (cash & holding saved together)
            Frontend-->>User: Show confirmation with final price, total & new balance
        else Not enough cash
            Backend-->>Frontend: 422 Unprocessable Entity
            Frontend-->>User: Show insufficient cash error (nothing bought)
        else Invalid quantity / unknown stock / no market data
            Backend-->>Frontend: 400 / 404 / 503
            Frontend-->>User: Show error
        end
    end
```

---

## Story 13: Sell stocks

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend

    Note over User,Frontend: User is on stock detail page or portfolio page
    Frontend->>Backend: GET /api/portfolio
    Backend-->>Frontend: 200 OK
    Frontend-->>User: Show Sell button (only if user owns > 0 shares)

    User->>Frontend: Click Sell, enter quantity (or "Sell all") & confirm
    Frontend->>Backend: POST /api/trades/sell

    alt Trade succeeds
        Backend-->>Frontend: 200 OK (cash & holding updated, removed if 0 left)
        Frontend-->>User: Show confirmation with final price, proceeds & new balance
    else Quantity exceeds shares owned
        Backend-->>Frontend: 422 Unprocessable Entity
        Frontend-->>User: Show error with shares owned (nothing sold)
    else Invalid quantity / unknown stock / no market data
        Backend-->>Frontend: 400 / 404 / 503
        Frontend-->>User: Show error
    end
```

---

## Story 14: Pin / unpin a stock

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend

    Note over User,Frontend: Logged-in user opens stock list or stock detail page
    Frontend->>Backend: GET /api/pins
    Backend-->>Frontend: 200 OK
    Frontend-->>User: Render Pinned section & star icons

    alt User clicks outlined star (pin)
        User->>Frontend: Pin stock
        Frontend->>Backend: PUT /api/pins/{symbol}
        Backend-->>Frontend: 204 No Content
        Frontend-->>User: Fill star & move stock to Pinned section
    else User clicks filled star (unpin)
        User->>Frontend: Unpin stock
        Frontend->>Backend: DELETE /api/pins/{symbol}
        Backend-->>Frontend: 204 No Content
        Frontend-->>User: Outline star & move stock back to main list
    end
```
