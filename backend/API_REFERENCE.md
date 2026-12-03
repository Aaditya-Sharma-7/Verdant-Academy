# Verdant Academy REST API Reference & Operational Guide

## 1. Overview & Architecture

The Verdant Academy REST API is built on **Node.js**, **Express**, and **MongoDB (Mongoose)**, following a modular domain-driven architecture.

### Key Architectural Pillars
- **Authentication**: Session-based with cryptographically secure opaque tokens hashed via SHA-256 and stored in MongoDB. Delivered via `HttpOnly`, `SameSite=Lax` cookies with `Bearer` Authorization fallback.
- **Authorization**: Role-Based Access Control (`admin`, `instructor`, `student`) strictly enforced at the route level with account status checks (`active`, `suspended`, `deactivated`).
- **Defensive Security**:
  - **NoSQL Injection Sanitization**: Strips `$` and `.` recursive query parameters and body keys.
  - **HTTP Security Headers**: Powered by `Helmet`.
  - **Rate Limiting**: Tiered memory rate limiters for auth endpoints (15 req/15 min) and general API endpoints (100 req/min).
  - **Input Validation**: Strict schema validation middleware.
  - **Error Masking**: Internal server errors (500) hide stack traces in production.
  - **Simulated Commerce**: Full server-side price calculation, idempotency keys, and payment simulation without external gateway dependencies.

---

## 2. Base Configuration & Global Standards

- **Base URL**: `http://localhost:5000/api/v1`
- **Default Port**: `5000`
- **Format**: JSON (`Content-Type: application/json`)

### Standard Success Response
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Operation completed successfully.",
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 10,
    "totalItems": 42,
    "totalPages": 5,
    "hasNext": true,
    "hasPrev": false
  }
}
```

### Standard Error Response
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Descriptive human-readable error message.",
  "errors": [ ... ]
}
```

---

## 3. Authentication & Session Management

All protected endpoints require an active session via cookie or `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register new student account |
| `POST` | `/auth/login` | Public | Authenticate user (admin, instructor, student) |
| `POST` | `/auth/logout` | Authenticated | Revoke current session and clear cookie |
| `POST` | `/auth/logout-all` | Authenticated | Revoke all active sessions for current user |
| `GET` | `/auth/sessions` | Authenticated | List all active sessions with IP and user agent |
| `DELETE` | `/auth/sessions/:id` | Authenticated | Revoke specific session by ID |
| `GET` | `/auth/me` | Authenticated | Retrieve current user profile and session status |
| `POST` | `/auth/change-password` | Authenticated | Change password & invalidate other sessions |
| `POST` | `/auth/forgot-password` | Public | Request expiring password reset token |
| `POST` | `/auth/reset-password` | Public | Consume single-use reset token and set new password |

---

## 4. Categories & Taxonomy

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/categories` | Public | List categories with course counts |
| `GET` | `/categories/:slugOrId` | Public | Get single category details |
| `POST` | `/categories` | Admin | Create category |
| `PUT` | `/categories/:id` | Admin | Update category details |
| `DELETE` | `/categories/:id` | Admin | Delete category (blocked if courses linked) |

---

## 5. Courses & Moderation

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/courses` | Public | Browse published courses (search, filter, pagination) |
| `GET` | `/courses/:slugOrId` | Public | Get public course details or instructor draft |
| `GET` | `/courses/instructor/my-courses` | Instructor | List courses owned by current instructor |
| `POST` | `/courses` | Instructor | Create new draft course |
| `GET` | `/courses/instructor/:id` | Instructor | Get instructor's course by ID |
| `PUT` | `/courses/:id` | Instructor | Update course details (auto-returns to draft if published) |
| `PATCH` | `/courses/instructor/:id/submit` | Instructor | Submit course for admin review |
| `DELETE` | `/courses/instructor/:id` | Instructor | Delete course (draft or rejected only) |
| `GET` | `/courses/admin/all` | Admin | View all courses across platform |
| `PATCH` | `/courses/admin/:id/approve` | Admin | Approve and publish submitted course |
| `PATCH` | `/courses/admin/:id/reject` | Admin | Reject submitted course with mandatory reason |
| `PATCH` | `/courses/admin/:id/publish` | Admin | Direct admin publication |
| `PATCH` | `/courses/admin/:id/unpublish` | Admin | Direct admin unpublish back to draft |
| `DELETE` | `/courses/admin/:id` | Admin | Administrative deletion of any course |

---

## 6. Curriculum & Lessons

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/courses/:courseId/curriculum` | Public | Retrieve curriculum sections and lessons |
| `POST` | `/courses/:courseId/sections` | Instructor | Create curriculum section |
| `PUT` | `/courses/sections/:sectionId` | Instructor | Update section title / order |
| `DELETE` | `/courses/sections/:sectionId` | Instructor | Delete section and associated lessons |
| `POST` | `/courses/sections/:sectionId/lessons` | Instructor | Create lesson in section |
| `PUT` | `/courses/lessons/:lessonId` | Instructor | Update lesson content and metadata |
| `DELETE` | `/courses/lessons/:lessonId` | Instructor | Delete lesson |
| `GET` | `/courses/lessons/:lessonId` | Contextual | Get lesson content (enrolled, free preview, or owner) |

---

## 7. Media & Uploads

Multer disk buffer with magic-byte validation, SVG rejection, and Cloudinary or secure storage.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/uploads/image` | Authenticated | Upload raster image (JPEG, PNG, WebP) |
| `POST` | `/uploads/video` | Authenticated | Upload lesson video file (MP4, WebM) |
| `POST` | `/uploads/attachment` | Authenticated | Upload lesson attachment (PDF, ZIP, DOCX) |
| `DELETE` | `/uploads/:publicId` | Authenticated | Delete uploaded asset (enforces ownership) |

---

## 8. Cart, Orders & Simulated Payments

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/cart` | Authenticated | Retrieve current user's cart |
| `POST` | `/cart/items` | Authenticated | Add course to cart |
| `DELETE` | `/cart/items/:courseId` | Authenticated | Remove course from cart |
| `POST` | `/cart/apply-coupon` | Authenticated | Apply discount coupon to cart |
| `POST` | `/cart/remove-coupon` | Authenticated | Remove applied coupon |
| `POST` | `/orders/checkout` | Authenticated | Create order from cart with server price validation |
| `GET` | `/orders/my-orders` | Authenticated | List current student's order history |
| `GET` | `/orders/:orderId` | Authenticated | View order details (owner or admin only) |
| `POST` | `/payments/process-simulated` | Authenticated | Process simulated payment (supports success/failure) |
| `POST` | `/payments/webhook` | System | Idempotent webhook receiver for payment confirmations |

---

## 9. Coupons (Administration)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/coupons` | Admin | List all promotional coupons |
| `POST` | `/coupons` | Admin | Create coupon (percentage or fixed discount) |
| `GET` | `/coupons/:id` | Admin | View coupon details |
| `PUT` | `/coupons/:id` | Admin | Update coupon rules, limits, and expiry |
| `DELETE` | `/coupons/:id` | Admin | Deactivate or delete coupon |

---

## 10. Enrollments, Progress, Reviews & Certificates

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/enrollments/my-courses` | Authenticated | List enrolled courses for current student |
| `GET` | `/enrollments/course/:courseId` | Authenticated | Check enrollment status for course |
| `POST` | `/enrollments/free-enroll/:courseId` | Authenticated | Directly enroll in free (₹0) course |
| `POST` | `/progress/lesson/:lessonId` | Student | Toggle lesson completion status |
| `GET` | `/progress/course/:courseId` | Student | Get course progress summary & completed lessons |
| `POST` | `/reviews/course/:courseId` | Student | Create or update course review (enrolled only) |
| `GET` | `/reviews/course/:courseId` | Public | List published reviews for course |
| `DELETE` | `/reviews/:reviewId` | Contextual | Delete review (owner or admin) |
| `GET` | `/certificates/course/:courseId` | Student | Generate or retrieve certificate (100% progress) |
| `GET` | `/certificates/verify/:certificateNumber` | Public | Public certificate verification endpoint |

---

## 11. Communication & Operations

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/notifications` | Authenticated | List user notifications with unread count |
| `PATCH` | `/notifications/:id/read` | Authenticated | Mark notification as read |
| `PATCH` | `/notifications/read-all` | Authenticated | Mark all notifications as read |
| `DELETE` | `/notifications/:id` | Authenticated | Delete notification |
| `GET` | `/announcements` | Admin | List administrative announcements |
| `POST` | `/announcements` | Admin | Create platform announcement |
| `GET` | `/announcements/public` | Public | Fetch published announcements for banner |
| `GET` | `/banners` | Admin | List promotional banners |
| `POST` | `/banners` | Admin | Create promotional banner |
| `GET` | `/banners/active` | Public | Fetch active promotional banner |
| `POST` | `/support/tickets` | Authenticated | Open new support ticket |
| `GET` | `/support/tickets` | Authenticated | List user's support tickets (or all for admin) |
| `GET` | `/support/tickets/:id` | Authenticated | View support ticket and message thread |
| `POST` | `/support/tickets/:id/messages` | Authenticated | Add message to ticket thread |
| `PATCH` | `/support/tickets/:id/status` | Contextual | Update ticket status (open, closed, resolved) |

---

## 12. Dashboards & Analytics

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/dashboards/admin` | Admin | Platform metrics, revenue, enrollments, user breakdown |
| `GET` | `/dashboards/instructor` | Instructor | Instructor revenue, enrolled students, course ratings |
| `GET` | `/dashboards/student` | Student | Enrolled courses, overall completion, active certificates |

---

## 13. Admin Management & Audit Logs

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/admin/users` | Admin | Search, filter, and paginate platform users |
| `POST` | `/admin/users/instructor` | Admin | Provision new instructor account |
| `GET` | `/admin/users/:id` | Admin | View user profile with session history |
| `PATCH` | `/admin/users/:id/status` | Admin | Change status (active, suspended, deactivated) |
| `POST` | `/admin/users/:id/revoke-sessions` | Admin | Force logout / revoke all sessions for user |
| `GET` | `/admin/activity-logs` | Admin | Query security and administrative audit logs |

---

## 14. Operational Runbook

### Starting the Server
```bash
# In backend directory
npm install
npm run dev      # Development with nodemon
npm start        # Production start
```

### Seeding Initial Administrator
```bash
npm run seed:admin
```

### Database Backup & Restore
```bash
# Export all MongoDB collections to timestamped JSON folder
npm run db:backup

# Restore from a backup folder
npm run db:restore -- backups/backup_2026-11-20T14-22-12-000Z

# Restore and drop existing collections first
npm run db:restore -- backups/backup_2026-11-20T14-22-12-000Z --drop
```

### Running Backend Automated Tests
```bash
npm test
```

### Containerization with Docker
```bash
# Build Docker image
docker build -t verdant-academy-backend ./backend

# Run container
docker run -p 5000:5000 --env-file backend/.env verdant-academy-backend
```
