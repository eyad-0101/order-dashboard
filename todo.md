# Project TODO

- [x] Bring the uploaded Arabic delivery dashboard source into the editable project workspace.
- [x] Add a dedicated `/login` RTL Arabic route that retains the Cairo font, existing brand mark, and dashboard visual language.
- [x] Connect the login form to the local username/password sign-in handler and preserve the intended return destination.
- [x] Redirect unauthenticated visits to protected dashboard routes to `/login` without changing authenticated dashboard navigation, permissions, or logout controls.
- [x] Add automated route/auth-flow coverage for the login route and protected-route redirect behavior.
- [x] Verify the rendered login route at desktop and mobile sizes, run type checking and tests, and validate a production build.
- [x] Diagnose and fix the failing `deliveryAccounts` database query used by the dashboard.
- [x] Diagnose and fix the client-side `Unexpected token '<'` parsing error.
- [x] Add regression coverage and verify the dashboard query, tests, type checks, and production build after the fixes.
- [x] Trace and eliminate the remaining `Unexpected token '<'` error from the current dashboard page load.
- [x] Verify a clean authenticated page reload with request-level regression coverage, tests, type checks, and a production build.
- [x] Package the current verified project source, including the parsing-error fix, into a downloadable ZIP archive.
- [x] Add multi-user local authentication with salted scrypt password hashes and a bootstrap administrator.
- [x] Add admin-only user creation, role promotion/demotion, last-admin protection, and username-based account linking.
- [x] Add the Arabic admin user-management panel and password-hashing regression coverage.
