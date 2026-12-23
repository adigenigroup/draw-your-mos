# Draw Your MOS: email confirmation setup (v2.1)

## How it works
1. A user finishes the Butter Bar Compass and enters their email twice, plus a consent box.
2. `/api/send-code` emails them a 6-digit code (valid for 15 minutes) through Resend.
3. They type the code. `/api/verify-code` checks it against a signed token. Each code works once and locks after 6 wrong tries.
   One address can be sent 5 codes per 15 minutes and 12 a day. The counters are in Netlify Blobs under a keyed hash, never the address itself.
4. On success the report unlocks. Then:
   - the Netlify form `compass-report` records the lead with `verified = yes`
   - Resend emails the verified lead to NOTIFY_EMAIL (info@adigenigroup.com)

If the functions are missing (for example, a drag-and-drop deploy), the site still works: it falls back to the old gate and records `verified = no`.

## Mentor cards (v4.5)
The mentor form at `/share-your-story/` uses the same code step. `/api/send-code` (with `purpose: 'mentor'`) sends the code, then `/api/mentor-submit` checks it, emails the mentor a copy of their card, and emails the full card to NOTIFY_EMAIL with JSON and CSV attachments. No new environment variables are needed.

## Updates signup (v4.11)
The signup on `/contact/` emails the address a confirm link (7 days, 2 an hour, 3 a day). Nobody is added, and the team isn't emailed, until the person presses Confirm. The signup travels encrypted inside the link, so nothing is stored before that.

## One-time setup (about 20 minutes)
1. **Resend** (resend.com, free tier is 3,000 emails a month): create an account, then go to **Domains → Add domain → drawyourmos.com**.
2. Add the DNS records Resend shows (SPF/DKIM) in **Netlify → Domains → drawyourmos.com → DNS records**. Wait until Resend shows "Verified".
3. In Resend, create an **API key** with sending access.
4. In **Netlify → Site configuration → Environment variables**, add:
   - `RESEND_API_KEY`: the key from step 3
   - `CODE_SECRET` (optional): any long random string. If left out, the functions derive one from `RESEND_API_KEY`.
   - `FROM_EMAIL`: `Draw Your MOS <report@drawyourmos.com>`
   - `NOTIFY_EMAIL`: `info@adigenigroup.com` (comma-separate to add more people)
5. **Deploy with functions.** Drag-and-drop (Netlify Drop) does **not** run functions. Use one of these:
   - Git: put this folder's contents (the whole repo) in the `adigenigroup/draw-your-mos` repo and push. Netlify builds automatically.
   - CLI: `npm i -g netlify-cli`, then `npm ci --ignore-scripts` and `netlify deploy --build --prod` from this folder.
6. Test it: take the Compass with your own email, enter the code, and confirm the notification reaches info@adigenigroup.com.

## Files
- `index.html`: the site (v2.1)
- `netlify/functions/send-code.mjs`: emails the code (rate-limited to 5 a minute per IP)
- `netlify/functions/verify-code.mjs`: checks the code, notifies the team (10 a minute per IP)
- `netlify/functions/mentor-submit.mjs`: checks a mentor's code, emails them a copy of their card and emails the team the full card with JSON + CSV (10 a minute per IP)
- `netlify/lib/guard.mjs`: shared checks and limits used by every function
- `netlify.toml`: build settings, functions folder and security headers
