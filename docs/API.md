# Stellar Milestones — API Reference

Base URL: `http://localhost:4000/api`

All protected routes require `Authorization: Bearer <token>`.

---

## Auth

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login, receive tokens |
| POST | `/auth/refresh` | Refresh access token |
| POST | `/auth/logout` | Invalidate refresh token |
| GET  | `/auth/me` | Get current user |

---

## Projects

| Method | Route | Description |
|--------|-------|-------------|
| GET    | `/projects` | List user's projects |
| POST   | `/projects` | Create project |
| GET    | `/projects/:id` | Get project by ID |
| PATCH  | `/projects/:id` | Update project |
| DELETE | `/projects/:id` | Delete project |
| POST   | `/projects/:id/assign` | Assign freelancer |

---

## Milestones

| Method | Route | Description |
|--------|-------|-------------|
| GET    | `/milestones/project/:projectId` | List milestones for a project |
| GET    | `/milestones/:id` | Get milestone by ID |
| POST   | `/milestones` | Create milestone |
| PATCH  | `/milestones/:id` | Update milestone |
| POST   | `/milestones/:id/submit` | Submit deliverables |
| POST   | `/milestones/:id/approve` | Approve milestone |
| POST   | `/milestones/:id/reject` | Reject milestone |

---

## Payments

| Method | Route | Description |
|--------|-------|-------------|
| GET    | `/payments/history` | User payment history |
| GET    | `/payments/milestone/:id` | Payments for a milestone |
| POST   | `/payments/escrow` | Lock funds into escrow |
| POST   | `/payments/release` | Release escrowed funds |
| POST   | `/payments/refund/:id` | Refund escrowed payment |

---

## Notifications

| Method | Route | Description |
|--------|-------|-------------|
| GET    | `/notifications` | Get user notifications |
| POST   | `/notifications/read` | Mark notifications as read |
