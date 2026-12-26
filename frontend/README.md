# Frontend Architecture — Your College Name NAAC Portal

Static HTML5 + CSS3 + Vanilla JS architecture preserving the Royal Blue (`#1E3A8A`) & Gold (`#C79820`) visual theme while dynamically hydrating institutional & NAAC records via REST APIs (`CollegeAPI`).

- **86 Predefined HTML Pages** (`index.html`, college profile, departments/programmes, NAAC 7 Criteria + SSR/AQAR/IIQA/DVV/SSS, IQAC, Research, Placements, Committees, Infrastructure, Policies, Disclosures, Alumni, Feedback, Grievance, and `admin.html`)
- **Core JS Modules:**
  - `js/api.js` — Centralized HTTP client (`CollegeAPI`), `escapeHtml()`, authenticated blob file downloads, CSV exporter
  - `js/admin-auth.js` — Role-aware JWT modal & session bar
  - `js/main.js` — Sticky header, mobile drawer navigation, slider, counters, accordions, gallery lightbox
  - `js/content-loader.js` & `js/naac-loader.js` — Dynamic REST data loaders with loading/empty/error states
  - `js/admission.js` — Client validation & API submission for Admission Enquiry, Contact, Alumni Registration, Feedback Matrix, and Confidential Grievance forms
  - `js/admin-modules.js` & `js/admin-dashboard.js` — Role-filtered collapsible sidebar, KPI overview & charts, sortable/searchable CRUD tables, file uploads, and audit views
