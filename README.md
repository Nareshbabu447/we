# Postmark Studio

GitHub Pages only serves static files, so run this on a Node host (for example Render).

## Deploy on Render
1. Push these files to a GitHub repository.
2. In Render: New > Web Service > connect the repository.
3. Build command: `npm install`. Start command: `npm start`.
4. Add environment variables: APP_USER, APP_PASSWORD. SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS are optional defaults; the host and port can also be entered in the page.

## Run locally
    cp .env.example .env    # edit the values
    npm install
    node --env-file=.env server.js
Open http://localhost:3001

## Limits
- Only "Send test email" sends real mail. Batch and scheduled sending are simulated.
- There is no suppression or unsubscribe storage yet.
- Never commit `.env`.
