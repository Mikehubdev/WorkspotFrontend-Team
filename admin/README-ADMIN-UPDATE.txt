WorkSpot Admin — API integration build

Included admin screens:
- admin dashboard.html
- workspace.html
- review.html
- confirmation.html
- users.html

Design and scope:
- Based on the supplied WorkSpot admin reference and the muhammad-work frontend branch.
- Square corners and restrained styling are retained; no new dashboard statistics or sections have been invented.
- Dashboard statistic cards remain the reference's static sample figures.
- The Users screen and its sample rows remain static because the documented API does not provide an admin users-directory endpoint.
- The public landing page (index.html and style.css) and workspace image asset are preserved.

Backend integration:
- config.js sets API_BASE_URL to http://localhost:5000 by default.
- Admin sign-in: POST /api/auth/login.
- Session validation: GET /api/auth/me; the account must have role "admin".
- Workspace list: GET /api/spaces.
- Workspace detail: GET /api/spaces/:id.
- Claim review: PATCH /api/spaces/:id/claim/review with {"decision":"approve"} or {"decision":"reject"}.
- The token is held in sessionStorage for the current browser session and sent as a Bearer token.

Important API limitation:
The supplied API documentation does not define a rejection-reason field for the claim review endpoint. The reference's required reason field is retained and validated in the interface, but the current documented endpoint accepts only the decision. The reason is therefore not submitted or persisted by this build. Ask the backend team to add/document reason support if it must be stored.

Run:
1. Start the WorkSpot backend on the same computer at http://localhost:5000.
2. If the backend is hosted elsewhere, edit API_BASE_URL in config.js.
3. Serve this folder with a local web server (recommended) and open admin dashboard.html.
4. Sign in using an administrator account.

Note: Opening pages directly with file:// may cause browser CORS/fetch restrictions. Use a local static server. No backend source files are included or modified.
