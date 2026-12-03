# Backend setup

## Data model

- `User`: name, unique normalized email, bcrypt password hash, email verification status, and timestamps.
- `OtpChallenge`: normalized email, signup/login purpose, HMAC-protected one-time-code hash, expiry, attempt count, and (for signup) pending name/password hash. Challenges expire after 10 minutes and allow at most five guesses.

Passwords are one-way hashed with bcrypt; the original password is never stored. OTP codes are never returned by the API.

## Run locally

1. Copy `.env.example` to `.env` and set `JWT_SECRET` to a random secret of at least 32 characters. Local development generates a temporary secret if `JWT_SECRET` is absent; the secret changes at each restart.
2. Start MongoDB locally, or set `MONGODB_URI` to your MongoDB connection string.
3. Optional for sending real email: set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM`. If mail is not configured in development, the OTP is printed to the backend console. Email delivery is required in production.
4. Run `npm start` from this directory. The Vite frontend proxies `/api` requests to `http://localhost:3000`.

The authentication API is:

- `POST /api/auth/signup` with `{ "name", "email", "password" }`
- `POST /api/auth/login` with `{ "email", "password" }`
- `POST /api/auth/verify-otp` with `{ "email", "otp", "purpose": "signup" | "login" }`

Successful verification returns a one-hour JWT. Cart requests are `GET /api/cart`, `POST /api/cart` with a `productId`, and `PATCH /api/cart/:productId` with `{ "change": 1 | -1 }`.
