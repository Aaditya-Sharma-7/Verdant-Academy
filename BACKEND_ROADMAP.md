# VERDANT ACADEMY --- BACKEND IMPLEMENTATION ROADMAP

**Technology:** Node.js, Express.js, MongoDB, Mongoose\
**Frontend:** Existing Next.js App Router + TypeScript project\
**Execution method:** Antigravity --- one phase at a time\
**Architecture rule:** Follow the supplied modular backend architecture.
Do not replace it with a different architecture.

------------------------------------------------------------------------

## 1. Important instructions for Antigravity

Treat this document as the implementation plan and source of truth.

1.  Work only on the current phase. Do not start the next phase
    automatically.
2.  Before changing files, inspect the existing project, `SRS.md`,
    `AGENTS.md`, `package.json`, and current frontend
    services/types/providers.
3.  The existing Next.js frontend is at the project root. **Do not move
    it into a `frontend/` folder.**
4.  Create `backend/` beside the existing `src/`, `public/`, and root
    configuration files.
5.  Preserve the existing frontend UI, routes, components, styles, and
    behavior unless the current phase explicitly requires a small
    integration change.
6.  Do not delete, rename, rewrite, or reorganize existing files without
    explaining why and receiving approval.
7.  Follow the exact module convention:
    -   `*.controller.js`
    -   `*.routes.js`
    -   `*.service.js`
    -   `*.validation.js` Keep business logic in services, HTTP handling
        in controllers, route definitions in routes, and request
        validation in validation files.
8.  Use JavaScript for the Express backend unless the existing project
    requirements explicitly say otherwise. Keep the Next.js frontend in
    TypeScript.
9.  Use MongoDB with Mongoose. Use environment variables for secrets and
    configuration. Never hardcode credentials, API keys, database URLs,
    or token secrets.
10. Never store plaintext passwords. Hash passwords using bcrypt or
    bcryptjs with a suitable work factor.
11. Authentication and authorization must be enforced by the backend.
    Frontend guards are only for user experience and are not security.
12. Do not create fake success responses, dummy authentication,
    hardcoded dashboard statistics, or pretend payment success in
    production flows.
13. Add clear error handling, validation, safe logging, and tests for
    each completed phase.
14. Do not install unnecessary packages. Check the existing dependencies
    first and explain any new dependency.
15. At the end of each phase, run relevant tests and checks, list
    changed/created files, report results, list any environment
    variables needed, and STOP. Wait for my approval before proceeding.
16. If a requirement is unclear or conflicts with the existing project,
    stop and ask one concise question instead of guessing.
17. Never print `.env` secrets in terminal output, logs, reports, or
    generated documentation. Ensure `.env` is gitignored.

------------------------------------------------------------------------

## 2. Required project placement

Keep the current project root as it is:

``` text
course-platform/
├── src/                 # Existing Next.js frontend — preserve in place
├── public/              # Existing public assets — preserve in place
├── backend/             # New Express backend — create here
├── package.json         # Existing frontend package file
├── package-lock.json
├── SRS.md
├── AGENTS.md
├── next.config.ts
└── other existing config files
```

Do not create `frontend/`. Do not move the root `package.json` or
Next.js files.

------------------------------------------------------------------------

## 3. Backend folder structure to follow

This is the required architecture, adapted from the structure I supplied
for my other project. Keep its top-level organization and per-module
file naming convention. Add files only when required by an implemented
feature.

``` text
backend/
├── scripts/
│   ├── seedAdmin.js
│   └── createBackup.js
│
├── src/
│   ├── config/
│   │   ├── cloudinary.config.js
│   │   ├── constants.config.js
│   │   ├── db.config.js
│   │   ├── env.config.js
│   │   └── mailer.config.js
│   │
│   ├── database/
│   │   └── database.js
│   │
│   ├── email/
│   │   ├── templates/
│   │   │   ├── welcome.template.js
│   │   │   ├── verifyEmail.template.js
│   │   │   ├── resetPassword.template.js
│   │   │   └── instructorInvite.template.js
│   │   └── emailService.js
│   │
│   ├── middleware/
│   │   ├── authenticate.middleware.js
│   │   ├── authorize.middleware.js
│   │   ├── errorHandler.middleware.js
│   │   ├── notFound.middleware.js
│   │   ├── rateLimiter.middleware.js
│   │   ├── upload.middleware.js
│   │   └── validate.middleware.js
│   │
│   ├── models/
│   │   ├── User.model.js
│   │   ├── Session.model.js
│   │   ├── PasswordReset.model.js
│   │   ├── EmailVerification.model.js
│   │   ├── ActivityLog.model.js
│   │   ├── Category.model.js
│   │   ├── Course.model.js
│   │   ├── Lesson.model.js
│   │   ├── Enrollment.model.js
│   │   ├── Progress.model.js
│   │   ├── Review.model.js
│   │   ├── Cart.model.js
│   │   ├── Order.model.js
│   │   ├── Payment.model.js
│   │   ├── Coupon.model.js
│   │   ├── Notification.model.js
│   │   ├── Announcement.model.js
│   │   ├── Banner.model.js
│   │   ├── SupportTicket.model.js
│   │   └── Certificate.model.js
│   │
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.controller.js
│   │   │   ├── auth.routes.js
│   │   │   ├── auth.service.js
│   │   │   └── auth.validation.js
│   │   ├── admin/
│   │   │   ├── admin.controller.js
│   │   │   ├── admin.routes.js
│   │   │   ├── admin.service.js
│   │   │   └── admin.validation.js
│   │   ├── instructors/
│   │   │   ├── instructors.controller.js
│   │   │   ├── instructors.routes.js
│   │   │   ├── instructors.service.js
│   │   │   └── instructors.validation.js
│   │   ├── students/
│   │   │   ├── students.controller.js
│   │   │   ├── students.routes.js
│   │   │   ├── students.service.js
│   │   │   └── students.validation.js
│   │   ├── categories/
│   │   │   ├── categories.controller.js
│   │   │   ├── categories.routes.js
│   │   │   ├── categories.service.js
│   │   │   └── categories.validation.js
│   │   ├── courses/
│   │   │   ├── courses.controller.js
│   │   │   ├── courses.routes.js
│   │   │   ├── courses.service.js
│   │   │   └── courses.validation.js
│   │   ├── lessons/
│   │   │   ├── lessons.controller.js
│   │   │   ├── lessons.routes.js
│   │   │   ├── lessons.service.js
│   │   │   └── lessons.validation.js
│   │   ├── enrollments/
│   │   │   ├── enrollments.controller.js
│   │   │   ├── enrollments.routes.js
│   │   │   ├── enrollments.service.js
│   │   │   └── enrollments.validation.js
│   │   ├── progress/
│   │   │   ├── progress.controller.js
│   │   │   ├── progress.routes.js
│   │   │   ├── progress.service.js
│   │   │   └── progress.validation.js
│   │   ├── reviews/
│   │   │   ├── reviews.controller.js
│   │   │   ├── reviews.routes.js
│   │   │   ├── reviews.service.js
│   │   │   └── reviews.validation.js
│   │   ├── cart/
│   │   │   ├── cart.controller.js
│   │   │   ├── cart.routes.js
│   │   │   ├── cart.service.js
│   │   │   └── cart.validation.js
│   │   ├── orders/
│   │   │   ├── orders.controller.js
│   │   │   ├── orders.routes.js
│   │   │   ├── orders.service.js
│   │   │   └── orders.validation.js
│   │   ├── payments/
│   │   │   ├── payments.controller.js
│   │   │   ├── payments.routes.js
│   │   │   ├── payments.service.js
│   │   │   └── payments.validation.js
│   │   ├── coupons/
│   │   │   ├── coupons.controller.js
│   │   │   ├── coupons.routes.js
│   │   │   ├── coupons.service.js
│   │   │   └── coupons.validation.js
│   │   ├── notifications/
│   │   │   ├── notifications.controller.js
│   │   │   ├── notifications.routes.js
│   │   │   ├── notifications.service.js
│   │   │   └── notifications.validation.js
│   │   ├── announcements/
│   │   │   ├── announcements.controller.js
│   │   │   ├── announcements.routes.js
│   │   │   ├── announcements.service.js
│   │   │   └── announcements.validation.js
│   │   ├── banners/
│   │   │   ├── banners.controller.js
│   │   │   ├── banners.routes.js
│   │   │   ├── banners.service.js
│   │   │   └── banners.validation.js
│   │   ├── support/
│   │   │   ├── support.controller.js
│   │   │   ├── support.routes.js
│   │   │   ├── support.service.js
│   │   │   └── support.validation.js
│   │   ├── certificates/
│   │   │   ├── certificates.controller.js
│   │   │   ├── certificates.routes.js
│   │   │   ├── certificates.service.js
│   │   │   └── certificates.validation.js
│   │   ├── dashboard/
│   │   │   ├── dashboard.controller.js
│   │   │   ├── dashboard.routes.js
│   │   │   ├── dashboard.service.js
│   │   │   └── dashboard.validation.js
│   │   ├── uploads/
│   │   │   ├── uploads.controller.js
│   │   │   ├── uploads.routes.js
│   │   │   ├── uploads.service.js
│   │   │   └── uploads.validation.js
│   │   ├── activity-logs/
│   │   │   ├── activity-logs.controller.js
│   │   │   ├── activity-logs.routes.js
│   │   │   ├── activity-logs.service.js
│   │   │   └── activity-logs.validation.js
│   │   └── backup/
│   │       ├── backup.controller.js
│   │       ├── backup.routes.js
│   │       ├── backup.service.js
│   │       └── backup.validation.js
│   │
│   ├── pdf/
│   │   └── certificate.pdf.js
│   │
│   ├── services/
│   │   └── cloudinary.service.js
│   │
│   ├── utils/
│   │   ├── apiError.js
│   │   ├── apiResponse.js
│   │   ├── asyncHandler.js
│   │   ├── logger.js
│   │   ├── password.js
│   │   ├── token.js
│   │   └── pagination.js
│   │
│   ├── app.js
│   └── routes.js
│
├── tests/
│   ├── unit/
│   └── integration/
├── .env
├── .env.example
├── .gitignore
├── Dockerfile
├── package.json
└── server.js
```

**Structure rules:** - Keep the supplied top-level folders: `scripts`,
`src/config`, `src/database`, `src/email`, `src/middleware`,
`src/models`, `src/modules`, `src/pdf`, `src/services`, `src/utils`,
`app.js`, `routes.js`, `.env.example`, `Dockerfile`, `package.json`, and
`server.js`. - The LMS module names above replace the jewellery-specific
business modules. Do not create jewellery-related models or modules. -
Create a module's files in the phase when that module is implemented.
The tree is the target architecture, not an instruction to generate
every empty file on day one. - If a supporting file is genuinely needed,
place it in the closest existing folder and explain it. Do not create a
parallel architecture such as `controllers/`, `repositories/`, or
`features/` at the root.

------------------------------------------------------------------------

## 4. Product rules and role permissions

### Roles

Use one `User` collection/model with a controlled `role` field: -
`admin` - `instructor` - `student`

### Account status

Use controlled account status values: - `active` - `suspended` -
`deactivated`

Only active accounts can authenticate and use protected APIs.
Suspended/deactivated accounts must be rejected by backend
authorization, even if an old frontend session exists.

### Account creation rules

-   Student: can register through the public registration page.
-   Instructor: cannot register publicly. An Admin creates an Instructor
    account and supplies a temporary password or secure invitation flow.
    Require password change on first login.
-   Admin: no public registration. Initial Admin is created only by a
    secure seed script. Future Admin creation, if enabled, is Admin-only
    and must be audited.
-   Never accept a `role` sent by the public registration form. The
    backend must force the role to `student`.

### Route and data access rules

-   Admin APIs: Admin only.
-   Instructor APIs: Instructor only, with ownership checks for their
    own courses and related records.
-   Student APIs: Student only, with ownership checks for their own
    profile, cart, orders, enrollments, progress, and reviews.
-   Public APIs: only explicitly selected public data, such as published
    courses, public categories, and public instructor profiles.
-   A user must never gain access by changing localStorage, React state,
    request body, URL, or a role selector.
-   Remove role-switching UI/actions from the existing profile dropdown.
    Show only the dashboard for the authenticated role.

### Initial development Admin

Use environment variables for the seed account: - `ADMIN_NAME` -
`ADMIN_EMAIL` - `ADMIN_PASSWORD`

Do not hardcode a real password in source code or commit it. The seed
script must hash the password and be safe to run more than once (do not
create duplicate Admin accounts). Use a strong private development
password in the local `.env`; rotate it before deployment.

------------------------------------------------------------------------

# 5. Phased implementation plan and Antigravity prompts

Run each prompt separately. After a phase passes its acceptance
checklist, review the changes and then give Antigravity the next phase
prompt.

## PHASE 0 --- Project audit and implementation plan (no coding)

**Goal:** Understand the current project before creating or changing
anything.

**Give Antigravity this prompt:**

> Read this complete roadmap first. Inspect the existing Verdant Academy
> project, including `SRS.md`, `AGENTS.md`, root `package.json`, current
> `src/lib/services`, providers, types, validations, auth pages, role
> guards, profile dropdown, and dashboard routes. Do not modify any
> files in this phase.
>
> Report: 1. Existing frontend architecture and current authentication
> implementation. 2. Existing mock/static data and which frontend
> services will later connect to APIs. 3. Existing routes and
> role-specific pages. 4. Any existing backend-related files or
> dependencies. 5. A proposed API-to-frontend integration map. 6.
> Conflicts, missing requirements, and risks.
>
> Confirm that the backend will be created at root `backend/` and that
> the existing Next.js frontend will remain in place. Follow the exact
> backend architecture in this roadmap. Stop after the audit and wait
> for approval.

**Acceptance checklist:** - No files changed. - Audit accurately
describes the current project. - No frontend folder move is proposed. -
Any conflicts are reported before implementation.

------------------------------------------------------------------------

## PHASE 1 --- Backend foundation and server

**Goal:** Create the backend skeleton, environment validation, Express
app, central routes, and health endpoint. No business features yet.

**Prompt:**

> Implement only Phase 1 of the roadmap.
>
> Create `backend/` at the project root, beside the existing Next.js
> `src/` and `public/` folders. Do not move or modify the frontend.
>
> Initialize a separate backend `package.json` and configure a stable
> Node.js module system consistently (ES modules or CommonJS; choose one
> and use it everywhere). Add only necessary dependencies.
>
> Create the required architecture folders and only the files needed
> now: `src/config/env.config.js`, `src/config/constants.config.js`,
> `src/app.js`, `src/routes.js`, `server.js`, `.env.example`,
> `.gitignore`, and any minimal middleware/utilities required for a
> clean server.
>
> Configure Express JSON parsing, URL-encoded parsing, CORS for the
> local Next.js origin using environment variables, security headers,
> request size limits, centralized not-found and error handling, and a
> versioned API prefix such as `/api/v1`.
>
> Add `GET /api/v1/health` returning a truthful service status. Do not
> connect MongoDB yet and do not create fake business endpoints.
>
> Validate required environment variables at startup. Never log secret
> values. Ensure `.env` is ignored by Git. Add scripts for development,
> start, and test.
>
> Run the server and verify the health endpoint. Do not edit the root
> Next.js package scripts unless there is a demonstrated need. Stop
> after Phase 1 and report all changes and test results.

**Acceptance checklist:** - Backend starts independently. - Health
endpoint returns success. - CORS allows only configured origins. -
Invalid/missing required configuration fails clearly. - `.env` is not
tracked. - Existing Next.js app still starts and builds.

------------------------------------------------------------------------

## PHASE 2 --- MongoDB connection, base utilities, User model, Admin seed

**Goal:** Establish the database and core account model safely.

**Prompt:**

> Implement only Phase 2. First inspect the completed Phase 1 code and
> preserve its conventions.
>
> Add MongoDB/Mongoose connection using `src/config/db.config.js` and
> the supplied `src/database/` folder. Add reusable `apiError`,
> `apiResponse`, `asyncHandler`, `logger`, and pagination utilities in
> `src/utils/` where needed.
>
> Create `User.model.js` with validated fields for name, normalized
> unique email, password hash, role (`admin`, `instructor`, `student`),
> status (`active`, `suspended`, `deactivated`), `mustChangePassword`,
> `passwordChangedAt`, `createdBy`, profile fields, and timestamps. Add
> appropriate indexes. Never return the password hash in API responses.
>
> Implement password hashing/comparison helpers in `utils/password.js`.
> Ensure passwords are never stored or logged in plaintext.
>
> Create `scripts/seedAdmin.js`. Read `ADMIN_NAME`, `ADMIN_EMAIL`, and
> `ADMIN_PASSWORD` from backend environment variables. Hash the
> password. Make the script idempotent: rerunning it must not create
> duplicate Admin accounts or silently reset an existing Admin password.
>
> Add safe startup database connection and graceful shutdown. Add
> `.env.example` entries, but no real credentials.
>
> Test successful connection, failed connection handling, User
> validation, password hashing, and seed behavior. Do not build
> login/register endpoints yet. Stop after Phase 2.

**Acceptance checklist:** - MongoDB connects using `MONGODB_URI`. - User
roles/status values are restricted. - Password hashes are stored;
plaintext is never stored or returned. - Seed script is idempotent. - No
real secret is committed.

------------------------------------------------------------------------

## PHASE 3 --- Authentication, sessions, and public Student registration

**Goal:** Implement real authentication before connecting dashboard
data.

**Prompt:**

> Implement only Phase 3 using the existing module-per-feature
> convention.
>
> Create the `auth` module with controller, routes, service, and
> validation files. Implement: - Student registration (backend must
> force role=`student`; reject/ignore any submitted role safely). -
> Login for existing Admin, Instructor, and Student accounts. -
> Current-user/session endpoint. - Logout and server-side session
> revocation. - Password change. - Forgot-password and reset-password
> flow using one-time, expiring, securely stored reset tokens. - Email
> verification token flow if required by the existing frontend/SRS;
> tokens must be single-use and expire.
>
> Create/use `Session.model.js`, `PasswordReset.model.js`, and
> `EmailVerification.model.js` as needed. Implement secure session
> handling. Prefer opaque random session tokens stored hashed
> server-side and sent using `HttpOnly`, `Secure` in production, and
> appropriate `SameSite` cookies. Never put authentication tokens in
> localStorage. Add CSRF protection appropriate to the chosen
> cookie-based design.
>
> Add authentication middleware that loads the current user from a valid
> session and checks account status on every protected request. Add
> validation, rate limits for login/register/password-reset endpoints,
> generic responses that do not reveal whether an email exists, and safe
> audit logging.
>
> Do not allow public Instructor or Admin registration. Do not trust
> role values from the client. Do not create demo-login or role-switch
> APIs.
>
> Add automated tests for registration, duplicate email, login
> success/failure, disabled accounts, session expiry/revocation, logout,
> password change, and reset-token expiry/reuse. Stop after Phase 3.

**Acceptance checklist:** - Student can register. - All three existing
roles can log in through the correct login flow. - Public registration
cannot create Admin/Instructor. - Suspended/deactivated users cannot
access protected endpoints. - Logout invalidates the session
server-side. - Tokens are not stored in localStorage. - Auth errors and
rate limits behave correctly.

------------------------------------------------------------------------

## PHASE 4 --- Role authorization and Admin account management

**Goal:** Enforce role boundaries and let Admin manage Instructor
accounts.

**Prompt:**

> Implement only Phase 4.
>
> Create `authorize.middleware.js` and apply authentication plus role
> authorization to every protected route. Authorization must be checked
> on the backend, not only in Next.js.
>
> Implement Admin APIs to: - List/search/filter/paginate users. - View a
> user. - Create Instructor accounts. - Set a temporary password or send
> a secure invitation. - Force `mustChangePassword=true` for a newly
> created Instructor. - Update account status (`active`, `suspended`,
> `deactivated`). - Revoke a user's active sessions when status changes
> or an Admin chooses to do so. - View relevant account activity.
>
> Do not expose public Instructor registration. Do not let an Instructor
> or Student create users. Do not allow an Admin to accidentally change
> their own role or remove their last active Admin without a deliberate
> safe rule.
>
> Record important actions in `ActivityLog.model.js` with actor, action,
> target, timestamp, and safe metadata. Never log passwords, reset
> tokens, session tokens, or secrets.
>
> Add tests proving Student and Instructor cannot call Admin APIs, and
> users cannot access another user's private data. Stop after Phase 4.

**Acceptance checklist:** - Only Admin can create/manage Instructor
accounts. - New Instructor must change temporary password at first
login. - Role and account status cannot be changed by unauthorized
users. - Account status change revokes sessions as designed. - Admin
actions are audited.

------------------------------------------------------------------------

## PHASE 5 --- Frontend authentication integration

**Goal:** Connect the existing Next.js auth UI to the real backend
without redesigning it.

**Prompt:**

> Implement only Phase 5. Inspect the existing auth pages,
> `AuthProvider`, `auth.service.ts`, validations, role guards, dashboard
> layouts, and profile dropdown before editing.
>
> Connect existing Student registration, login, Admin login, Instructor
> login, current-user, logout, and password-change flows to the real
> backend API. Keep the current visual design and routes unless a route
> correction is essential.
>
> Update frontend auth service/types/providers to use the backend
> response contract. Use cookie-based sessions with
> `credentials: "include"` (or the equivalent configured client). Do not
> store session tokens in localStorage/sessionStorage. Keep only
> non-sensitive UI state client-side.
>
> Remove demo role selection and all profile-dropdown options that allow
> switching to Student/Instructor/Admin. The authenticated user's
> server-verified role determines the single dashboard destination.
>
> Add appropriate loading, error, expired-session, and unauthorized
> states. Protect route layouts for user experience, but remember that
> API authorization is the real security boundary.
>
> Do not redesign pages or change unrelated components. Test each role's
> login/logout and direct URL access. Stop after Phase 5.

**Acceptance checklist:** - Existing UI remains visually consistent. -
Student registration/login works against backend. - Admin and Instructor
login work. - No role-switching UI or client-side role override
remains. - Refreshing the page restores the session using the backend. -
Expired/invalid sessions return users to the correct login flow.

------------------------------------------------------------------------

## PHASE 6 --- Categories and Courses

**Goal:** Replace course/category mock data with persistent MongoDB
data.

**Prompt:**

> Implement only Phase 6.
>
> Create `Category.model.js` and `Course.model.js`, plus `categories`
> and `courses` modules using controller/routes/service/validation
> files.
>
> Category features: Admin create/update/delete, list, search, slug,
> active/inactive status, ordering, and public listing of active
> categories.
>
> Course features: Instructor create/update their own courses, save
> drafts, submit for approval, and view their own courses. Admin can
> review, approve, reject with reason, publish, unpublish, and manage
> all courses. Public users can view only published courses. Add
> filtering, sorting, pagination, and safe search.
>
> Course data should support title, slug, description, short
> description, category, instructor, level, language, thumbnail, preview
> media reference, price, discount where applicable, learning outcomes,
> requirements, tags, status, approval metadata, and timestamps.
> Validate ownership and relationships on every write.
>
> Connect existing frontend category/course services and pages only
> after API contracts are stable. Preserve existing UI. Do not create
> fake course records to make the API appear populated. If seed/demo
> data is needed for development, create an explicit optional seed
> script and label it as demo data.
>
> Add tests for role permissions, course ownership, publishing rules,
> category references, filtering, and public visibility. Stop after
> Phase 6.

**Acceptance checklist:** - Categories and courses persist in MongoDB. -
Only published courses appear publicly. - Instructor can edit only their
own courses. - Admin controls approval and publication. - Existing
catalog/detail pages use real API data without visual redesign.

------------------------------------------------------------------------

## PHASE 7 --- Lessons, uploads, and course content

**Goal:** Implement course curriculum and secure media handling.

**Prompt:**

> Implement only Phase 7.
>
> Create `Lesson.model.js`, the `lessons` module, `uploads` module,
> `upload.middleware.js`, and Cloudinary configuration/service following
> the supplied structure.
>
> Support course sections/lessons or an equivalent normalized curriculum
> design. Instructors can manage lessons only for courses they own and
> have permission to edit. Admin can moderate/manage all content.
> Students can access lesson content only when they have a valid
> enrollment or an explicitly free/public preview.
>
> Use Cloudinary for images and appropriate media assets. Do not upload
> large course videos to MongoDB. Use a suitable video hosting/provider
> integration only after confirming credentials and requirements;
> otherwise store a secure external media reference and leave provider
> integration clearly pending.
>
> Validate file type, file size, ownership, and upload permissions. Do
> not trust client-supplied MIME type alone. Restrict private media
> access where required. Clean up replaced/deleted assets safely.
>
> Connect existing course builder and learning UI only where needed.
> Test unauthorized upload, wrong file type, file size limit, course
> ownership, and student access. Stop after Phase 7.

**Acceptance checklist:** - Curriculum and lessons persist. - Instructor
ownership is enforced. - Enrolled students can access permitted
content. - Upload restrictions work. - No video files are stored
directly in MongoDB.

------------------------------------------------------------------------

## PHASE 8 --- Cart, orders, payments, and coupons

**Goal:** Implement commerce with verified payment status.

**Prompt:**

> Implement only Phase 8. First inspect the existing checkout/cart/order
> UI and SRS for the intended payment provider and business rules.
>
> Create `Cart.model.js`, `Order.model.js`, `Payment.model.js`,
> `Coupon.model.js`, and the corresponding `cart`, `orders`, `payments`,
> and `coupons` modules.
>
> Implement student cart operations, server-side price calculation,
> coupon validation, order creation, payment initiation, verified
> payment webhook handling, payment status updates,
> refunds/failed-payment handling as supported by the selected provider,
> and Admin order/payment views.
>
> Never trust a price, discount, payment status, user ID, or ownership
> value supplied by the browser. Recalculate prices from database
> records on the server. Verify payment signatures/webhooks using the
> provider's official mechanism. Make webhook processing idempotent.
> Never store card details or sensitive payment credentials.
>
> Do not pretend a payment succeeded. If provider credentials or
> provider selection are not available, implement the provider-neutral
> service boundary and tests, then stop and ask for the required
> provider decision before enabling live payments.
>
> Add tests for price tampering, invalid coupons, duplicate webhook
> events, failed/cancelled payments, and access to another user's
> orders. Stop after Phase 8.

**Acceptance checklist:** - Server calculates all totals. - Payment
success comes only from verified provider confirmation. - Duplicate
webhooks do not duplicate orders/enrollments. - Students see only their
own cart/orders. - No fake live-payment success path exists.

------------------------------------------------------------------------

## PHASE 9 --- Enrollments, learning progress, reviews, certificates

**Goal:** Complete the core learning lifecycle.

**Prompt:**

> Implement only Phase 9.
>
> Create `Enrollment.model.js`, `Progress.model.js`, `Review.model.js`,
> `Certificate.model.js`, and their modules.
>
> Enrollment must be created only after a verified successful payment or
> an explicitly authorized free-course enrollment. Prevent duplicate
> enrollments.
>
> Students can view their own enrolled courses, update lesson
> completion/progress, continue learning, and view their own
> certificates. Enforce enrollment before protected lesson access.
>
> Reviews must be limited to eligible enrolled students and follow the
> project's review rules. Prevent users from editing/deleting another
> user's review. Admin moderation must be supported.
>
> Generate certificates only when the configured completion requirements
> are satisfied. Use `src/pdf/` for PDF generation. Store certificate
> metadata and a unique verification identifier; provide a public
> verification endpoint that reveals only intended certificate
> information.
>
> Connect existing student learning, my-courses, progress, reviews, and
> certificates pages to the API while preserving UI.
>
> Add tests for enrollment eligibility, progress ownership, completion
> rules, duplicate reviews, and certificate verification. Stop after
> Phase 9.

**Acceptance checklist:** - Paid/free enrollment rules are enforced. -
Student data is private to its owner. - Progress is stored
persistently. - Certificate generation checks completion. - Public
certificate verification reveals limited safe data.

------------------------------------------------------------------------

## PHASE 10 --- Dashboards, notifications, announcements, banners, support

**Goal:** Power the existing role dashboards and communication features.

**Prompt:**

> Implement only Phase 10.
>
> Create the `Notification`, `Announcement`, `Banner`, and
> `SupportTicket` models and their modules using the required module
> file convention. Complete the `dashboard` module.
>
> Dashboard APIs must return role-specific, database-derived
> summaries: - Admin: platform totals, users, courses, enrollments,
> orders, payments, pending approvals, and relevant activity. -
> Instructor: only their own courses, enrolled students, reviews, and
> earnings/payout summaries allowed by the business rules. - Student:
> only their own enrollments, learning progress, orders, notifications,
> and certificates.
>
> Implement notifications with read/unread state and ownership checks.
> Admin can manage announcements and banners. Public endpoints return
> only active/published announcements and banners. Implement support
> ticket creation and role-appropriate management.
>
> Do not use hardcoded statistics. Add pagination and query limits.
> Connect existing dashboard services and views without redesigning the
> UI.
>
> Add tests for role-specific dashboard data and privacy boundaries.
> Stop after Phase 10.

**Acceptance checklist:** - Dashboard figures come from database
queries. - Each role receives only authorized data. - Notification
ownership is enforced. - Only published banners/announcements are
public. - Existing dashboards remain visually consistent.

------------------------------------------------------------------------

## PHASE 11 --- Security, activity logs, sessions, backup, and operational readiness

**Goal:** Harden the completed backend and prepare it for deployment.

**Prompt:**

> Implement only Phase 11 after all earlier phases are accepted.
>
> Review the whole backend for security and reliability. Complete or
> improve: - Login and sensitive-route rate limiting. - Session
> listing/revocation and logout-all-devices if supported by the session
> design. - Account status enforcement on every protected request. -
> Password reset and email verification expiry/single-use behavior. -
> Activity logs for security-sensitive Admin and account actions. -
> Input validation, NoSQL injection protection, safe CORS, security
> headers, request limits, and safe error responses. - Structured
> logging with secret/token/password redaction. - Database indexes and
> query pagination. - Backup and restore scripts with documented safe
> procedures. Never expose backups publicly. - Production environment
> validation and graceful shutdown. - Dockerfile for the backend only,
> if compatible with the project deployment target. - API documentation
> (OpenAPI/Swagger or a clear maintained API reference). - Unit and
> integration test coverage for critical authentication, authorization,
> ownership, payment, and learning flows.
>
> Review `.env.example`, `.gitignore`, and deployment documentation. Do
> not include real secrets. Do not claim the system is production-ready
> unless the required tests and deployment checks actually pass.
>
> Run the full backend test suite and a frontend production build.
> Report known limitations and any manual configuration still required.
> Stop after Phase 11.

**Acceptance checklist:** - Critical security tests pass. - Session
revocation and account status work. - Secrets are not exposed in logs or
Git. - Backup/restore procedure is documented and tested safely. - API
documentation and environment documentation are complete. - Frontend
production build still passes.

------------------------------------------------------------------------

## 6. API conventions

Use a consistent versioned prefix: `/api/v1`.

Use a consistent response envelope, for example:

``` json
{
  "success": true,
  "message": "Request completed successfully",
  "data": {},
  "meta": {}
}
```

For errors, return a safe message and suitable HTTP status. Do not
expose stack traces, database internals, secrets, or raw exception
details in production.

Use standard status codes consistently: - `200` successful read/update -
`201` resource created - `204` successful deletion with no response
body, when appropriate - `400` invalid request - `401` unauthenticated -
`403` authenticated but not authorized - `404` resource not found -
`409` duplicate/conflict - `422` validation failure, if used
consistently - `429` rate limit exceeded - `500` unexpected server error

All list endpoints should support validated pagination and sensible
maximum page sizes.

------------------------------------------------------------------------

## 7. Suggested environment variable names

Add only variables required by the active phase. Keep `.env.example` as
placeholders and never put real values in it.

``` dotenv
NODE_ENV=development
PORT=5000
API_PREFIX=/api/v1
FRONTEND_URL=http://localhost:3000
MONGODB_URI=

SESSION_SECRET=
SESSION_COOKIE_NAME=verdant_session
SESSION_TTL_DAYS=7

ADMIN_NAME=
ADMIN_EMAIL=
ADMIN_PASSWORD=

MAIL_HOST=
MAIL_PORT=
MAIL_USER=
MAIL_PASSWORD=
MAIL_FROM=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

PAYMENT_PROVIDER=
PAYMENT_PUBLIC_KEY=
PAYMENT_SECRET_KEY=
PAYMENT_WEBHOOK_SECRET=
```

Do not generate or invent actual secret values. Configure them locally
and privately. Use separate secrets and provider credentials for
development and production.

------------------------------------------------------------------------

## 8. Final workflow for me

1.  Save this document in the project root as
    `BACKEND_IMPLEMENTATION_ROADMAP.md`.
2.  Open the `course-platform` project in Antigravity.
3.  Give Antigravity the full document and ask it to read it as the
    source of truth.
4.  Run **Phase 0 only** first.
5.  Review its audit. Then send only the Phase 1 prompt.
6.  After each phase, inspect the changed files and test results before
    approving the next phase.
7.  Never ask Antigravity to execute all phases in one prompt.
8.  Keep this roadmap updated if a requirement is deliberately changed.

**Master instruction to Antigravity:**\
"Follow `BACKEND_IMPLEMENTATION_ROADMAP.md` strictly. Execute only the
phase I explicitly request. Do not skip phases, combine phases, or
continue automatically. Preserve the supplied folder architecture and
the existing Next.js frontend."
