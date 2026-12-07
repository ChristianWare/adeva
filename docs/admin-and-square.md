# Admin sign-in and the Square connection

How the admin's login and the "Connect Square" button work, how to set
them up, and how to test them. Written for whoever looks after the site.

## What's real and what's still sample data

- **Real:** signing in, the logins themselves, and the Square connection
  on the Settings page.
- **Still sample data:** bookings, clients, events and payments in the
  admin. They reset on refresh.
- **Not built yet:** the card form on the booking page. Connecting Square
  doesn't charge anyone. It gives the site what it needs to take payments
  once the card form is added.

## How Connect Square works

1. The owner opens Admin > Settings and presses **Connect Square**.
2. The site sends her to Square. She signs in to her own Square account
   and taps **Allow**. Her Square password never touches this site.
3. Square sends her back with a one-time code. The server swaps that code
   for an access token and a refresh token, encrypts both, and saves them.
4. Settings shows the business name and which location payments go to.

The site asks Square for the least it needs: read the business name and
locations, take and refund payments, look payments up, and add or look up
customers. That list is `SQUARE_SCOPES` in `src/lib/square/config.ts`.
Adding to it later means the owner has to connect again.

Square's access tokens last 30 days. The site renews the token once it is
6 days old, both when it is about to be used and from a daily job
(`vercel.json` > `/api/cron/square-refresh`). If the owner removes the
app from her Square Dashboard, or Square refuses a renewal, Settings shows
"Needs reconnecting" and a **Connect again** button.

Payment code gets the token from one place only:
`getSquareAccess()` in `src/lib/square/connection.ts`.

## One-time setup

### 1. Environment variables

Copy `.env.example` to `.env.local`, fill it in, and add the same names in
Vercel. The file explains each one. Keep real values out of git, chats and
emails.

`SQUARE_ACCESS_TOKEN` and `NEXT_PUBLIC_SQUARE_LOCATION_ID` are no longer
used and can be removed. The connection replaces them.

### 2. Database tables

```
npm run db:push
```

Neon's pooled connection string works for this. If it ever complains
about a "prepared statement", run it once with the direct string instead,
which is the same address without `-pooler` in the host name.

### 3. Logins

There is no sign-up page. Make each login from the command line:

```
npm run admin:user
```

It asks for a username, a name, a role and a password. `owner` sees
everything and is the only role that can connect or disconnect Square.
`support` has health details hidden. Run it again with the same username
to change a password, which signs that login out everywhere.

```
npm run admin:user -- --list
npm run admin:user -- --remove NAME
```

Five wrong passwords in a row lock a username for 15 minutes.

### 4. Redirect URL in Square

In the Square developer site, open the app, then **OAuth**. Set the
**Redirect URL** to this site's address plus
`/api/square/oauth/callback`. Settings shows the exact address under
"Setup details for site support".

| Mode | Where to set it | Redirect URL |
| --- | --- | --- |
| Sandbox, on your computer | OAuth page, Sandbox | `http://localhost:3000/api/square/oauth/callback` |
| Production | OAuth page, Production | `https://THE-LIVE-DOMAIN/api/square/oauth/callback` |

Square allows one Redirect URL per mode. Production must be `https`.

## Testing in sandbox

1. In the Square developer site, open **Sandbox test accounts** and open
   the test account's **Square Dashboard**. Leave that tab open. Square's
   sandbox only lets you authorize from a browser that already has a test
   account's dashboard open.
2. In the same browser, run the site (`npm run dev`), sign in as the
   owner, and go to Settings.
3. Press **Connect Square**, then **Allow**.
4. Settings should show the test account's name and "Connected".
5. Try **Check connection**, then **Disconnect**, then connect again.

Use `http://localhost:3000`, not `127.0.0.1`, so the address matches the
Redirect URL.

## Going live

1. In Vercel, set `SQUARE_ENVIRONMENT=production` and swap in the
   **Production** application ID and secret.
2. Set the Production Redirect URL (table above).
3. Redeploy, sign in as the owner, press **Connect Square**, and sign in
   with the real Square account.

Sandbox and production connections are saved separately, so testing never
touches the live connection.

## If something goes wrong

- **"That connection attempt ran out of time"**: the trip to Square took
  over 10 minutes, or it was started in a different browser or on a
  different address. Press Connect Square again.
- **"Square couldn't finish connecting"**: most often the application
  secret doesn't match the application ID's mode, or the Redirect URL in
  Square isn't exactly the one shown in Settings.
- **Square shows an error page before Allow (sandbox)**: the test
  account's Square Dashboard isn't open in that browser.
- **"Needs reconnecting" after changing `SQUARE_TOKEN_KEY`**: the saved
  tokens can't be unlocked with a new key. Connect again.
