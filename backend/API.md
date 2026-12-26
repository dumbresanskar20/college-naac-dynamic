# Your College Name NAAC Portal — REST API Documentation

Base URL: `/api` (e.g. `http://localhost:5000/api`)

All responses use standard JSON envelopes (`{ success, message, data, pagination }`). Protected routes require `Authorization: Bearer <jwt>` and enforce role-based module permissions on the backend.

## 1. System & Authentication
- `GET /api/health` — API & database status check
- `POST /api/auth/login` — Email/password login (rate-limited, returns JWT + RBAC permissions)
- `GET /api/auth/verify` — Validate token & return current user profile
- `PATCH /api/auth/me` — Update own display name, email, or password (verifies current password)

## 2. College Profile & Website Content (`/api/college`, `/api/news`, `/api/events`, `/api/gallery`, `/api/ticker`)
- `GET /api/college/overview` — Public college KPIs, active NAAC cycle summary, and Principal's message
- `GET|POST|PUT|DELETE /api/college/banners` — Homepage banner slider CRUD
- `GET|POST|PUT|DELETE /api/college/principal-messages` — Principal's message CRUD
- `GET|POST|PUT|DELETE /api/college/governing-body` — Governing Body & Management Council CRUD
- `GET|POST|PUT|DELETE /api/college/milestones` — Institutional history timeline CRUD
- `GET|POST|PUT|DELETE /api/news/announcements|ticker|circulars|holidays`
- `GET /api/ticker` — Public shortcut for announcement marquee
- `GET|POST|PUT|DELETE /api/events` & `/api/gallery`

## 3. Academics, Departments, Programmes & Faculty
- `GET|POST|PUT|DELETE /api/departments` & `GET /api/departments/detail/:slugOrId` (full department profile)
- `GET|POST|PUT|DELETE /api/programmes` & `GET /api/programmes/detail/:codeOrId` (UG/PG filterable)
- `GET|POST|PUT|DELETE /api/academic-years` & `/api/semesters`
- `GET|POST|PUT|DELETE /api/faculty` & `/api/staff` (`staffCategory`: `teaching` | `non_teaching`)
- `GET|POST|PUT|DELETE /api/academics/syllabus|timetables|calendar|exams|prospectus|fee-structure|student-downloads`
- `GET /api/downloads` — Public shortcut for student downloads

## 4. NAAC Accreditation & Supporting Evidence (`/api/naac`)
- `GET /api/naac/overview` — Public frameworks, published cycles, published certificates, criteria, SSR/AQAR summary
- `GET|POST|PUT|DELETE /api/naac/frameworks` — Configurable frameworks (`RAF_7C` and `MBGL_10A` supported without hardcoded logic)
- `GET|POST|PUT|DELETE /api/naac/cycles`
- `GET|POST|PUT|DELETE /api/naac/criteria` & `GET /api/naac/criteria/:codeOrId/detail`
- `GET|POST|PUT|DELETE /api/naac/key-indicators`
- `GET|POST|PUT|DELETE /api/naac/metrics`, `GET /api/naac/metrics/joined`, `PATCH /api/naac/metrics/:id/status`
- `GET|POST|PUT|DELETE /api/naac/documents` & `/api/naac/reports` (`SSR`, `AQAR`, `IIQA`, `DVV`, `SSS`) & `/api/naac/certificates`
  - **Privacy:** Public GET returns strictly `visibility = 'public'` and `publication_status = 'published'`.

## 5. IQAC Management (`/api/iqac`)
- `GET|POST|PUT|DELETE /api/iqac/members|meetings|minutes|action-reports|activities|best-practices|distinctiveness|audits`

## 6. Research & Collaborations (`/api/research`, `/api/collaborations`)
- `GET /api/research/overview`
- `GET|POST|PUT|DELETE /api/research/publications|projects|grants|patents|activities`
- `GET|POST|PUT|DELETE /api/collaborations` (MoUs & institutional linkages)

## 7. Placements, Committees, Infrastructure & Student Support
- `GET /api/placements/overview`
- `GET|POST|PUT|DELETE /api/placements/records|training|internships` & `/api/recruiters` (`confidentialNotes` stripped from public responses)
- `GET|POST|PUT|DELETE /api/committees`, `/api/committees/members`, `/api/committees/reports`, `GET /api/committees/detail/:slugOrId` (private investigation reports excluded publicly)
- `GET|POST|PUT|DELETE /api/infrastructure`, `/api/scholarships`, `/api/toppers`, `/api/achievements`, `/api/awards`, `/api/student-life`
- `GET|POST|PUT|DELETE /api/policies` & `/api/disclosures` (Mandatory Disclosure, Affiliations, NIRF)

## 8. Enquiries, Alumni, Feedback & Grievances
- `POST /api/admissions` (public), `GET|PATCH|DELETE /api/admissions` (protected)
- `POST /api/contact` (public), `GET|PATCH|DELETE /api/contact` (protected)
- `POST /api/alumni` (public), `GET|PATCH|DELETE /api/alumni` (protected private registry) & `/api/alumni-content/stories|events`
- `POST /api/feedback` (public), `GET /api/feedback/summary` (anonymized aggregate only), `GET|DELETE /api/feedback/responses` (admin private only), `GET|POST|PUT|DELETE /api/feedback/reports`
- `POST /api/grievances` (public submission with optional multipart attachment stored outside static directories), `GET|PATCH|DELETE /api/grievances` & `GET /api/grievances/:id/attachment` (protected)

## 9. Centralized Document Versioning, RBAC Users & Reports
- `GET /api/documents` (public list), `GET /api/documents/file/:documentKey` (stable public link, blocks private/unpublished docs)
- `GET /api/documents/all`, `POST /api/documents`, `POST /api/documents/batch`, `PUT /api/documents/:id` (increments version & archives previous file in `document_versions`), `GET /api/documents/:id/download`
- `GET|POST|PUT|DELETE /api/users`, `GET /api/users/roles`, `GET /api/users/audit-logs`
- `GET /api/reports/overview` & `GET /api/reports/summary`
