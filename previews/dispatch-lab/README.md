# AKHOO local helper-matching experiment

Isolated review prototype requested on 2026-12-05. It does not import the app,
authenticate, request location, call Supabase, send notifications, persist state,
or change any mobile release. All people, requests and map positions are synthetic.

From the repository root (Node 22 or later, no install needed to serve):

```powershell
node previews/dispatch-lab/server.mjs
```

Open **http://localhost:4192/** on the same computer. The server binds only to
`127.0.0.1`; this localhost link will not open the computer's preview on a phone.
Choose another port with the `PORT` environment variable if needed. Stop with Ctrl+C.
The server only serves explicitly listed preview files and existing logo/fonts,
blocks write methods and uses CSP `connect-src 'none'` to prevent network APIs.

## Try it

1. Start with three concurrent requests: the global plan proposes 3 helpers;
   nearest eligible helper in request order covers 2 requests in this example.
2. Select the tire request, simulate Samer's refusal, then expand the radius twice
   (3 to 5 km). Rami becomes a valid alternative.
3. Toggle helpers unavailable, try the all-busy and single-request scenarios,
   and reset. The results recalculate without contacting anyone.
4. Select each request to see why individual helpers qualify or are excluded.

## What it calculates

A bounded exhaustive assignment search maximizes the number of suggested
request/helper pairs, then minimizes their total straight-line distance.
Availability, suitable equipment, radius, a synthetic recent-notification cooldown,
and per-request refusals are hard constraints. Each helper gets at most one
suggestion. ID order breaks ties reproducibly. The greedy baseline uses exactly the
same eligibility rules and processes requests in the displayed order.

Grid units are synthetic 100 m units, not geographic coordinates. The map is a
schematic, not to physical scale. Lines are illustrative connections, not routes.
There is no predicted travel time, acceptance probability, promised response time,
or measured business improvement. Changes recalculate *all unaccepted proposals*;
this is not a reservation or acceptance workflow. Inputs are capped at 6 requests
and 10 helpers; the exhaustive method is not suitable for production-scale dispatch.

Future integration needs measured response data, accurate availability/location,
helper consent, acceptance/expiry and atomic reservation, real notification limits,
and a scalable matching method. This experiment alone establishes none of those.

## Verification

```powershell
node --test previews/dispatch-lab/model.test.mjs
# With the server running and repository Playwright dependency/browser binaries installed:
node previews/dispatch-lab/browser-check.mjs
node node_modules/eslint/bin/eslint.js previews/dispatch-lab/*.mjs
```

Seven model tests include 768 availability/radius/refusal combinations, exclusivity,
tool constraints, empty availability, alternative search, minimum-distance choice
and deterministic ties. Browser verification covers desktop Chromium, mobile-size
Chromium and WebKit, refusal -> expansion -> alternative, availability changes,
scenario/reset/replay, responsive overflow and no external traffic or browser storage.
It checks static-server file boundaries, CSP and denied POST requests too.
Screenshots/logs go in ignored `test-results/dispatch-lab/`.
These are browser viewport checks, not native iOS/Android device testing.

No production deployment. Branch auto-deployment is disabled in both Vercel project
configs. The experiment is outside Expo routes and `public/`; no home/navigation,
backend or app version changes. Existing Arabic fonts retain their license in
`previews/home-motion/assets/FONT-LICENSE.txt`.
