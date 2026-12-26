# NAAC-Supported Dynamic College Website Portal

Professional dynamic higher education portal converted from the existing School Portal while preserving its vanilla HTML5/CSS3/JS frontend, Node.js/Express backend, MySQL (`mysql2`) database, JWT/RBAC security, and dual Cloudinary/local file storage architecture.

## Highlights
- **Static Structure + Dynamic Data:** All layout, navigation, headings, and explanatory higher-education/NAAC content reside statically in 86 predefined HTML pages, while institutional records load dynamically from MySQL via REST APIs.
- **Separate Database:** Uses dedicated `college_naac_portal` schema (40+ relational InnoDB tables with FK constraints and migration tracking) without altering the original school database.
- **Configurable NAAC & IQAC Support:** Supports the Traditional 7-Criteria Revised Accreditation Framework alongside configurable reformed frameworks (Binary & MBGL Quality Attributes), Key Indicators, metrics review/publish workflow, SSR/AQAR/IIQA/DVV/SSS archives, IQAC meetings/minutes/ATRs, Best Practices, Distinctiveness, and Audits.
- **Privacy & RBAC Security:** 8 portal roles with backend permission middleware; confidential grievances, private feedback responses, and restricted documents are stored outside public web directories (`private_uploads/`) and served exclusively via authenticated endpoints with audit logging.

See [backend/DEPLOYMENT.md](backend/DEPLOYMENT.md) for installation & setup and [backend/API.md](backend/API.md) for endpoint documentation.
