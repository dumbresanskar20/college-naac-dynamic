/**
 * content-loader.js — Shared Dynamic Content Loader for Your College Name Portal
 *
 * Keeps all layout/headings/explanatory content static in HTML while dynamically
 * loading MySQL records via REST APIs with loading, empty, and error states.
 */
(() => {
    const h = (v) => (window.escapeHtml ? window.escapeHtml(v) : String(v ?? ''));
    const resolve = (u) => (u ? CollegeAPI.resolveUrl(u) : '');

    function safeHref(url) {
        if (!url || url === '#restricted') return '#';
        const trimmed = String(url).trim();
        if (/^(https?:\/\/|\/|[a-zA-Z0-9_-]+\.html)/i.test(trimmed)) {
            return trimmed.startsWith('/uploads/') ? resolve(trimmed) : trimmed;
        }
        return '#';
    }

    function formatDate(d) {
        if (!d) return '';
        const parsed = new Date(d);
        if (Number.isNaN(parsed.getTime())) return h(d);
        return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    }

    function renderLoading(el, label = 'Loading records...') {
        if (!el) return;
        el.innerHTML = `<div class="dynamic-state"><i class="fa-solid fa-spinner fa-spin"></i><p>${h(label)}</p></div>`;
    }

    function renderEmpty(el, msg = 'No records are currently published in this section.') {
        if (!el) return;
        el.innerHTML = `<div class="dynamic-state"><i class="fa-regular fa-folder-open"></i><p>${h(msg)}</p></div>`;
    }

    function renderError(el, msg = 'Unable to load records from the server. Please refresh or try again later.') {
        if (!el) return;
        el.innerHTML = `<div class="dynamic-state dynamic-error"><i class="fa-solid fa-triangle-exclamation"></i><p>${h(msg)}</p></div>`;
    }

    window.PortalUI = { h, resolve, safeHref, formatDate, renderLoading, renderEmpty, renderError };

    async function populateDeptDropdowns(selectIds = []) {
        const els = selectIds.map((id) => document.getElementById(id)).filter(Boolean);
        if (!els.length) return [];
        try {
            const res = await CollegeAPI.get('/departments');
            const depts = res.data || [];
            els.forEach((sel) => {
                const defaultOpt = sel.querySelector('option[value="all"], option[value=""]');
                const placeholder = defaultOpt ? defaultOpt.outerHTML : '<option value="all">All Departments</option>';
                sel.innerHTML = placeholder + depts.map((d) => `<option value="${d.id}">${h(d.name)}</option>`).join('');
            });
            return depts;
        } catch {
            return [];
        }
    }

    async function populateProgrammeSelect(selectId) {
        const sel = document.getElementById(selectId);
        if (!sel) return;
        try {
            const res = await CollegeAPI.get('/programmes');
            const progs = res.data || [];
            const firstOpt = sel.querySelector('option')?.outerHTML || '<option value="">Select Interested Programme</option>';
            sel.innerHTML = firstOpt + progs.map((p) => `<option value="${h(p.name)}">${h(p.name)} (${h(p.programmeType)})</option>`).join('');
        } catch { /* keep static fallback options in select */ }
    }

    // ─── 1. Global Announcement Ticker ──────────────────────────
    async function loadTicker() {
        const track = document.getElementById('tickerTrack');
        if (!track) return;
        try {
            const res = await CollegeAPI.get('/ticker');
            const items = res.data || [];
            if (!items.length) return;
            const html = items.map((item) => {
                const link = item.link ? safeHref(item.link) : 'news.html';
                return `<span class="ticker-item"><i class="fa-solid fa-bullhorn"></i> <a href="${h(link)}">${h(item.text)}</a></span>`;
            }).join('');
            track.innerHTML = html + html; // seamless marquee duplication
        } catch { /* retain minimal accessible link */ }
    }

    // ─── 2. Homepage Loaders ────────────────────────────────────
    async function loadHomepage() {
        const slider = document.getElementById('heroSlider');
        const statsGrid = document.getElementById('homepageStatsGrid');
        if (!slider && !statsGrid) return;

        // Banners
        if (slider) {
            try {
                const res = await CollegeAPI.get('/college/banners');
                const banners = res.data || [];
                if (banners.length) {
                    const slidesContainer = slider.querySelector('.hero-slides-list') || slider;
                    const slidesMarkup = banners.map((b, i) => `
                        <div class="hero-slide ${i === 0 ? 'active' : ''}">
                            <img src="${h(resolve(b.imageUrl) || 'assets/college_campus_hero.jpg')}" alt="${h(b.title)}">
                            <div class="hero-overlay"></div>
                            <div class="container">
                                <div class="hero-content">
                                    ${b.badgeText ? `<span class="hero-badge">${h(b.badgeText)}</span>` : ''}
                                    <h1>${h(b.title)}</h1>
                                    ${b.subtitle ? `<p>${h(b.subtitle)}</p>` : ''}
                                    <div class="hero-ctas">
                                        ${b.primaryCtaLabel ? `<a href="${h(safeHref(b.primaryCtaUrl || 'programmes.html'))}" class="btn btn-secondary"><i class="fa-solid fa-graduation-cap"></i> ${h(b.primaryCtaLabel)}</a>` : ''}
                                        ${b.secondaryCtaLabel ? `<a href="${h(safeHref(b.secondaryCtaUrl || 'naac.html'))}" class="btn btn-white"><i class="fa-solid fa-award"></i> ${h(b.secondaryCtaLabel)}</a>` : ''}
                                    </div>
                                </div>
                            </div>
                        </div>
                    `).join('');
                    slidesContainer.innerHTML = slidesMarkup;
                    if (window.initHeroSlider) window.initHeroSlider();
                }
            } catch { /* static initial banner remains cleanly if API unavailable */ }
        }

        // College Overview (Stats, Principal Message, NAAC Cycle)
        if (statsGrid) {
            try {
                const res = await CollegeAPI.get('/college/overview');
                const d = res.data || {};
                const s = d.stats || {};
                const map = {
                    departments: s.departments,
                    programmes: s.programmes,
                    faculty: s.faculty,
                    publications: s.publications,
                    collaborations: s.collaborations,
                    placed: s.studentsPlaced,
                };
                Object.entries(map).forEach(([key, val]) => {
                    const el = statsGrid.querySelector(`[data-stat="${key}"]`);
                    if (el && typeof val === 'number') {
                        el.setAttribute('data-target', String(val));
                        el.textContent = String(val) + (val >= 10 ? '+' : '');
                    }
                });
                if (window.runStatCounters) window.runStatCounters();

                const pmBox = document.getElementById('homePrincipalMessageBox');
                if (pmBox && d.principalMessage) {
                    const pm = d.principalMessage;
                    pmBox.innerHTML = `
                        <div class="leader-portrait-card" style="display:grid;grid-template-columns:220px 1fr;gap:2rem;align-items:center;text-align:left;">
                            <div class="leader-img-box" style="margin:0 auto;">
                                <img src="${h(resolve(pm.photoUrl) || 'assets/demo-portrait.png')}" alt="${h(pm.principalName)}">
                            </div>
                            <div>
                                <span class="badge-status badge-info" style="margin-bottom:0.5rem;">${h(pm.designation || 'Principal')}</span>
                                <h3 style="margin-bottom:0.25rem;">${h(pm.principalName)}</h3>
                                <p style="font-size:0.88rem;color:var(--dark-muted);margin-bottom:0.75rem;">${h(pm.qualification || '')}</p>
                                ${pm.quote ? `<blockquote style="border-left:3px solid var(--secondary);padding-left:0.9rem;font-style:italic;color:var(--primary);margin-bottom:0.75rem;">"${h(pm.quote)}"</blockquote>` : ''}
                                <p style="color:var(--dark-muted);line-height:1.7;">${h((pm.message || '').slice(0, 320))}${(pm.message || '').length > 320 ? '...' : ''}</p>
                                <a href="principal-message.html" class="btn btn-primary" style="margin-top:1rem;">Read Full Message</a>
                            </div>
                        </div>
                    `;
                }

                const naacBox = document.getElementById('homeNaacCycleSummary');
                if (naacBox && d.naacSummary) {
                    const n = d.naacSummary;
                    naacBox.innerHTML = `
                        <div class="metric-card-row">
                            <div class="metric-card-header">
                                <span class="metric-number-chip">${h(n.frameworkCode || 'NAAC')}</span>
                                <span class="badge-status badge-sample">${h(n.status)}</span>
                            </div>
                            <h4>${h(n.cycleName)}</h4>
                            <p style="font-size:0.92rem;color:var(--dark-muted);margin-top:0.35rem;">
                                Framework: <strong>${h(n.frameworkName || '')}</strong> | Label: <strong>${h(n.gradeOrLevel || 'Sample Placeholder')}</strong>
                            </p>
                            <div style="margin-top:0.85rem;display:flex;gap:0.6rem;flex-wrap:wrap;">
                                <a href="naac.html" class="btn btn-primary btn-sm">Explore NAAC Portal</a>
                                <a href="iqac.html" class="btn btn-outline-dark btn-sm">IQAC Cell</a>
                            </div>
                        </div>
                    `;
                }
            } catch (err) {
                console.warn('[Homepage Overview]', err.message);
            }
        }

        // Announcements & Events on Homepage
        const annBox = document.getElementById('homepageAnnouncements');
        if (annBox) {
            renderLoading(annBox, 'Loading announcements...');
            try {
                const res = await CollegeAPI.get('/news/announcements?limit=4');
                const items = (res.data || []).slice(0, 4);
                if (!items.length) renderEmpty(annBox, 'No active announcements right now.');
                else annBox.innerHTML = items.map((a) => `
                    <div class="notice-item" style="padding:0.9rem 0;border-bottom:1px solid #e2e8f0;">
                        <div style="display:flex;justify-content:space-between;gap:0.5rem;align-items:center;margin-bottom:0.3rem;">
                            <strong style="color:var(--primary);">${h(a.title)}</strong>
                            <span class="badge-status badge-info">${h(a.category || 'notice')}</span>
                        </div>
                        <p style="font-size:0.88rem;color:var(--dark-muted);">${h(a.content)}</p>
                        ${a.fileUrl ? `<a href="${h(resolve(a.fileUrl))}" target="_blank" rel="noopener" style="font-size:0.82rem;font-weight:600;color:var(--primary);"><i class="fa-solid fa-file"></i> View Notice</a>` : ''}
                    </div>
                `).join('');
            } catch { renderError(annBox, 'Could not load college announcements.'); }
        }

        const evtBox = document.getElementById('homepageEvents');
        if (evtBox) {
            renderLoading(evtBox, 'Loading upcoming events...');
            try {
                const res = await CollegeAPI.get('/events?limit=4');
                const items = (res.data || []).slice(0, 4);
                if (!items.length) renderEmpty(evtBox, 'No upcoming events scheduled.');
                else evtBox.innerHTML = items.map((ev) => `
                    <div class="notice-item" style="padding:0.9rem 0;border-bottom:1px solid #e2e8f0;">
                        <div style="font-size:0.8rem;font-weight:700;color:var(--secondary);"><i class="fa-regular fa-calendar"></i> ${formatDate(ev.eventDate || ev.date)} ${ev.eventTime ? '• ' + h(ev.eventTime) : ''}</div>
                        <strong style="color:var(--primary);display:block;margin:0.2rem 0;">${h(ev.title)}</strong>
                        <p style="font-size:0.86rem;color:var(--dark-muted);">${h(ev.venue || 'Campus Venue')}</p>
                    </div>
                `).join('');
            } catch { renderError(evtBox, 'Could not load upcoming events.'); }
        }

        // Departments Preview on Homepage
        const homeDepts = document.getElementById('homeDepartmentsPreview');
        if (homeDepts) {
            renderLoading(homeDepts, 'Loading academic departments...');
            try {
                const res = await CollegeAPI.get('/departments');
                const depts = (res.data || []).slice(0, 5);
                if (!depts.length) renderEmpty(homeDepts, 'No departments listed yet.');
                else homeDepts.innerHTML = depts.map((d) => `
                    <div class="info-card">
                        <div class="card-icon"><i class="fa-solid fa-building-columns"></i></div>
                        <h3>${h(d.name)}</h3>
                        <p style="font-size:0.88rem;color:var(--dark-muted);margin:0.5rem 0 0.85rem;">${h((d.description || '').slice(0, 125))}...</p>
                        <p style="font-size:0.82rem;color:var(--primary);font-weight:600;">HOD: ${h(d.hodName || 'Department Head')}</p>
                        <a href="department.html?slug=${encodeURIComponent(d.slug)}" class="btn btn-outline-dark" style="margin-top:0.85rem;">View Department</a>
                    </div>
                `).join('');
            } catch { renderError(homeDepts, 'Unable to load departments.'); }
        }

        // Programmes Preview on Homepage
        const homeProgs = document.getElementById('homeProgrammesPreview');
        if (homeProgs) {
            renderLoading(homeProgs, 'Loading UG & PG programmes...');
            try {
                const res = await CollegeAPI.get('/programmes');
                const progs = (res.data || []).slice(0, 6);
                if (!progs.length) renderEmpty(homeProgs, 'No academic programmes listed yet.');
                else homeProgs.innerHTML = progs.map((p) => `
                    <div class="info-card">
                        <span class="badge-status badge-info" style="margin-bottom:0.6rem;">${h(p.programmeType)} • ${h(p.duration || '')}</span>
                        <h3>${h(p.name)}</h3>
                        <p style="font-size:0.84rem;color:var(--dark-muted);margin:0.35rem 0;">${h(p.departmentName || '')}</p>
                        <p style="font-size:0.86rem;color:var(--dark-muted);">${h((p.description || '').slice(0, 110))}...</p>
                        <a href="programme.html?slug=${encodeURIComponent(p.slug)}" class="btn btn-primary" style="margin-top:0.85rem;">Programme Details</a>
                    </div>
                `).join('');
            } catch { renderError(homeProgs, 'Unable to load programmes.'); }
        }

        // Recruiters Strip on Homepage
        const homeRecs = document.getElementById('homeRecruitersStrip');
        if (homeRecs) {
            try {
                const res = await CollegeAPI.get('/recruiters');
                const recs = res.data || [];
                if (!recs.length) renderEmpty(homeRecs, 'No recruiters published.');
                else homeRecs.innerHTML = recs.map((r) => `
                    <div class="card" style="text-align:center;padding:1.25rem;">
                        <img src="${h(resolve(r.logoUrl) || 'assets/demo-logo.png')}" alt="${h(r.companyName)}" style="height:48px;object-fit:contain;margin:0 auto 0.6rem;">
                        <strong style="display:block;color:var(--primary);font-size:0.95rem;">${h(r.companyName)}</strong>
                        <small style="color:var(--dark-muted);">${h(r.industrySector || '')}</small>
                    </div>
                `).join('');
            } catch { renderError(homeRecs, 'Unable to load recruiters.'); }
        }

        // Gallery Preview on Homepage
        const homeGal = document.getElementById('homeGalleryPreview');
        if (homeGal) {
            try {
                const res = await CollegeAPI.get('/gallery?limit=4');
                const items = (res.data || []).slice(0, 4);
                if (!items.length) renderEmpty(homeGal, 'No gallery images yet.');
                else {
                    homeGal.innerHTML = items.map((g) => `
                        <div class="gallery-item" data-category="${h(g.category)}">
                            <img src="${h(resolve(g.imageUrl) || 'assets/demo-campus.png')}" alt="${h(g.title)}">
                            <div class="gallery-caption">${h(g.title)}</div>
                        </div>
                    `).join('');
                    if (window.bindLightbox) window.bindLightbox();
                }
            } catch { renderError(homeGal, 'Unable to load gallery highlights.'); }
        }
    }

    // ─── 3. College Profile Pages ───────────────────────────────
    async function loadPrincipalMessagePage() {
        const box = document.getElementById('principalMessageContainer');
        if (!box) return;
        renderLoading(box, "Loading Principal's message...");
        try {
            const res = await CollegeAPI.get('/college/principal-messages');
            const list = res.data || [];
            if (!list.length) return renderEmpty(box, "Principal's message has not been published yet.");
            const pm = list[0];
            box.innerHTML = `
                <div class="detail-hero-box" style="display:grid;grid-template-columns:260px 1fr;gap:2.5rem;align-items:start;">
                    <div style="text-align:center;">
                        <img src="${h(resolve(pm.photoUrl) || 'assets/demo-portrait.png')}" alt="${h(pm.principalName)}" style="width:220px;height:220px;object-fit:cover;border-radius:16px;border:4px solid var(--secondary);margin:0 auto 1rem;">
                        <h3 style="color:var(--primary);">${h(pm.principalName)}</h3>
                        <p style="font-weight:600;color:var(--secondary);">${h(pm.designation || 'Principal')}</p>
                        ${pm.qualification ? `<p style="font-size:0.85rem;color:var(--dark-muted);">${h(pm.qualification)}</p>` : ''}
                        ${pm.tenureFrom ? `<p style="font-size:0.82rem;color:var(--dark-muted);">Serving since ${h(pm.tenureFrom)}</p>` : ''}
                    </div>
                    <div>
                        <h2 style="color:var(--primary);margin-bottom:0.75rem;">${h(pm.title || "From the Principal's Desk")}</h2>
                        ${pm.quote ? `<blockquote style="border-left:4px solid var(--secondary);padding:0.75rem 1rem;background:#fff;border-radius:8px;font-style:italic;color:var(--primary);margin-bottom:1.25rem;">"${h(pm.quote)}"</blockquote>` : ''}
                        <div style="white-space:pre-line;line-height:1.85;color:var(--dark);">${h(pm.message)}</div>
                    </div>
                </div>
            `;
        } catch { renderError(box); }
    }

    async function loadGoverningAndManagement() {
        const govGrid = document.getElementById('governingBodyGrid');
        const mgmtGrid = document.getElementById('managementGrid');
        if (!govGrid && !mgmtGrid) return;

        const target = govGrid || mgmtGrid;
        renderLoading(target, 'Loading council and management members...');
        try {
            const res = await CollegeAPI.get('/college/governing-body');
            let items = res.data || [];
            if (govGrid && !mgmtGrid) {
                const govOnly = items.filter((m) => m.memberGroup === 'governing_body');
                if (govOnly.length) items = govOnly;
            } else if (mgmtGrid && !govGrid) {
                const mgmtOnly = items.filter((m) => m.memberGroup === 'management');
                if (mgmtOnly.length) items = mgmtOnly;
            }
            if (!items.length) return renderEmpty(target, 'No member profiles published.');
            target.innerHTML = items.map((m) => `
                <div class="faculty-card">
                    <div class="faculty-img-wrap">
                        <img src="${h(resolve(m.photoUrl) || 'assets/demo-portrait.png')}" alt="${h(m.name)}">
                    </div>
                    <div class="faculty-info">
                        <h3>${h(m.name)}</h3>
                        <p class="faculty-designation">${h(m.designation)}</p>
                        ${m.organizationRole ? `<p class="faculty-dept">${h(m.organizationRole)}</p>` : ''}
                        ${m.qualification ? `<p style="font-size:0.82rem;color:var(--dark-muted);margin-top:0.25rem;">${h(m.qualification)}</p>` : ''}
                        ${m.bio ? `<p style="font-size:0.85rem;color:var(--dark-muted);margin-top:0.5rem;">${h(m.bio)}</p>` : ''}
                    </div>
                </div>
            `).join('');
        } catch { renderError(target); }
    }

    async function loadMilestonesPage() {
        const box = document.getElementById('milestonesTimeline');
        if (!box) return;
        renderLoading(box, 'Loading institutional milestones...');
        try {
            const res = await CollegeAPI.get('/college/milestones');
            const items = res.data || [];
            if (!items.length) return renderEmpty(box, 'No institutional milestones added yet.');
            box.innerHTML = items.map((m) => `
                <div class="metric-card-row">
                    <div class="metric-card-header">
                        <span class="metric-number-chip">${h(m.yearLabel)}</span>
                        <span class="badge-status badge-info">${h(m.category || 'Milestone')}</span>
                    </div>
                    <h3 style="color:var(--primary);margin-bottom:0.35rem;">${h(m.title)}</h3>
                    <p style="color:var(--dark-muted);">${h(m.description || '')}</p>
                </div>
            `).join('');
        } catch { renderError(box); }
    }

    // ─── 4. Departments Listing & Reusable Department Detail ─────
    async function loadDepartmentsList() {
        const grid = document.getElementById('departmentsGrid');
        if (!grid) return;
        renderLoading(grid, 'Loading departments...');
        try {
            const res = await CollegeAPI.get('/departments');
            const depts = res.data || [];
            if (!depts.length) return renderEmpty(grid, 'No departments currently listed.');
            grid.innerHTML = depts.map((d) => `
                <div class="info-card" style="display:flex;flex-direction:column;justify-content:space-between;">
                    <div>
                        <img src="${h(resolve(d.imageUrl) || 'assets/demo-science.png')}" alt="${h(d.name)}" style="width:100%;height:170px;object-fit:cover;border-radius:8px;margin-bottom:1rem;">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;">
                            <span class="badge-status badge-info">${h(d.code)}</span>
                            ${d.establishmentYear ? `<small style="color:var(--dark-muted);">Est. ${h(d.establishmentYear)}</small>` : ''}
                        </div>
                        <h3>${h(d.name)}</h3>
                        <p style="font-size:0.88rem;color:var(--dark-muted);margin:0.5rem 0;">${h(d.description || '')}</p>
                    </div>
                    <div style="border-top:1px solid #e2e8f0;padding-top:0.85rem;margin-top:0.5rem;">
                        <p style="font-size:0.84rem;margin-bottom:0.6rem;"><strong>HOD:</strong> ${h(d.hodName || 'Assigned Head')}</p>
                        <a href="department.html?slug=${encodeURIComponent(d.slug)}" class="btn btn-primary" style="width:100%;text-align:center;">Explore Department</a>
                    </div>
                </div>
            `).join('');
        } catch { renderError(grid); }
    }

    async function loadDepartmentDetailPage() {
        const container = document.getElementById('departmentDetailContainer');
        if (!container) return;

        const switcher = document.getElementById('deptSwitcherBar');
        let slugOrId = new URLSearchParams(window.location.search).get('slug') || new URLSearchParams(window.location.search).get('id');

        renderLoading(container, 'Loading department profile...');
        try {
            const listRes = await CollegeAPI.get('/departments');
            const allDepts = listRes.data || [];
            if (!allDepts.length) return renderEmpty(container, 'No departments configured in the database.');

            if (!slugOrId) slugOrId = allDepts[0].slug;
            if (switcher) {
                switcher.innerHTML = allDepts.map((d) => `
                    <a href="department.html?slug=${encodeURIComponent(d.slug)}" class="criterion-pill ${d.slug === slugOrId || String(d.id) === slugOrId ? 'active' : ''}">
                        ${h(d.code)} — ${h(d.name.replace(/^Department of /i, ''))}
                    </a>
                `).join('');
            }

            const detailRes = await CollegeAPI.get(`/departments/detail/${encodeURIComponent(slugOrId)}`);
            const data = detailRes.data;
            const dept = data.department;

            const titleEl = document.getElementById('deptPageTitle');
            const bcEl = document.getElementById('deptBreadcrumbName');
            if (titleEl) titleEl.textContent = dept.name;
            if (bcEl) bcEl.textContent = dept.name;

            const renderDocRows = (docs, emptyText) => !docs.length
                ? `<p style="color:var(--dark-muted);">${h(emptyText)}</p>`
                : docs.map((doc) => `
                    <div class="doc-item-card">
                        <div>
                            <strong>${h(doc.title)}</strong>
                            <p style="font-size:0.84rem;color:var(--dark-muted);">${h(doc.academicYear || '')} ${doc.semester ? '• ' + h(doc.semester) : ''}</p>
                        </div>
                        ${doc.fileUrl || doc.downloadUrl ? `<a href="${h(resolve(doc.fileUrl || doc.downloadUrl))}" target="_blank" rel="noopener" class="btn btn-outline-dark btn-sm"><i class="fa-solid fa-download"></i> View File</a>` : ''}
                    </div>
                `).join('');

            container.innerHTML = `
                <div class="detail-hero-box" style="display:grid;grid-template-columns:1fr 280px;gap:2rem;align-items:center;">
                    <div>
                        <span class="badge-status badge-info" style="margin-bottom:0.5rem;">Department Code: ${h(dept.code)} ${dept.establishmentYear ? '• Est. ' + h(dept.establishmentYear) : ''}</span>
                        <h2 style="color:var(--primary);margin-bottom:0.75rem;">${h(dept.name)}</h2>
                        <p style="line-height:1.8;color:var(--dark);margin-bottom:1rem;">${h(dept.description || '')}</p>
                        <div style="display:flex;flex-wrap:wrap;gap:1.25rem;font-size:0.9rem;color:var(--dark-muted);">
                            ${dept.email ? `<span><i class="fa-solid fa-envelope"></i> ${h(dept.email)}</span>` : ''}
                            ${dept.contactInfo ? `<a href="tel:${h(dept.contactInfo.replace(/[^+0-9]/g, ''))}"><i class="fa-solid fa-phone"></i> ${h(dept.contactInfo)}</a>` : ''}
                        </div>
                    </div>
                    <div>
                        <img src="${h(resolve(dept.imageUrl) || 'assets/demo-science.png')}" alt="${h(dept.name)}" style="width:100%;height:190px;object-fit:cover;border-radius:12px;">
                    </div>
                </div>

                <div class="grid-2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:1.5rem;margin-bottom:2rem;">
                    <div class="info-card">
                        <h3><i class="fa-solid fa-user-tie"></i> HOD's Message</h3>
                        <div style="display:flex;gap:1rem;align-items:center;margin:0.85rem 0;">
                            <img src="${h(resolve(dept.hodPhotoUrl) || 'assets/demo-portrait.png')}" alt="${h(dept.hodName || 'HOD')}" style="width:70px;height:70px;border-radius:50%;object-fit:cover;">
                            <div>
                                <strong>${h(dept.hodName || 'Head of Department')}</strong>
                                <div style="font-size:0.84rem;color:var(--dark-muted);">Head, ${h(dept.name)}</div>
                            </div>
                        </div>
                        <p style="color:var(--dark-muted);line-height:1.7;">${h(dept.hodMessage || 'Welcome to our department.')}</p>
                    </div>
                    <div class="info-card">
                        <h3><i class="fa-solid fa-bullseye"></i> Department Vision &amp; Mission</h3>
                        <p style="margin-top:0.75rem;"><strong>Vision:</strong> ${h(dept.vision || 'Excellence in higher education and ethical inquiry.')}</p>
                        <p style="margin-top:0.65rem;"><strong>Mission:</strong> ${h(dept.mission || 'Promote student-centric teaching and applied research.')}</p>
                    </div>
                </div>

                <section style="margin-bottom:2rem;">
                    <h3 class="section-title" style="text-align:left;font-size:1.45rem;">Programmes Offered</h3>
                    ${data.programmes.length ? `<div class="grid-3" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1rem;">${data.programmes.map((p) => `
                        <div class="info-card">
                            <span class="badge-status badge-info">${h(p.programmeType)} • ${h(p.duration)}</span>
                            <h4 style="margin:0.5rem 0;">${h(p.name)}</h4>
                            <p style="font-size:0.86rem;color:var(--dark-muted);">Intake: ${h(p.intakeCapacity)} | Semesters: ${h(p.semestersCount)}</p>
                            <a href="programme.html?slug=${encodeURIComponent(p.slug)}" class="btn btn-outline-dark btn-sm" style="margin-top:0.65rem;">View Syllabus &amp; Eligibility</a>
                        </div>`).join('')}</div>` : '<p>No programmes mapped to this department.</p>'}
                </section>

                <section style="margin-bottom:2rem;">
                    <h3 class="section-title" style="text-align:left;font-size:1.45rem;">Department Faculty</h3>
                    ${data.faculty.length ? `<div class="faculty-grid">${data.faculty.map((f) => `
                        <div class="faculty-card">
                            <div class="faculty-img-wrap"><img src="${h(resolve(f.photoUrl || f.imageUrl) || 'assets/demo-portrait.png')}" alt="${h(f.name)}"></div>
                            <div class="faculty-info">
                                <h3>${h(f.name)}</h3>
                                <p class="faculty-designation">${h(f.designation)}</p>
                                <p style="font-size:0.84rem;color:var(--dark-muted);">${h(f.qualification || '')}</p>
                                <p style="font-size:0.82rem;color:var(--primary);">${h(f.specialization || '')}</p>
                            </div>
                        </div>`).join('')}</div>` : '<p>No faculty profiles listed for this department.</p>'}
                </section>

                <div class="grid-2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:1.5rem;margin-bottom:2rem;">
                    <div>
                        <h3 style="color:var(--primary);margin-bottom:0.75rem;">Departmental Laboratories</h3>
                        ${data.laboratories.length ? data.laboratories.map((l) => `<div class="metric-card-row"><strong>${h(l.name)}</strong><p style="font-size:0.86rem;color:var(--dark-muted);margin-top:0.25rem;">${h(l.description || '')}</p></div>`).join('') : '<p style="color:var(--dark-muted);">Shared central laboratories and computing centre used.</p>'}
                    </div>
                    <div>
                        <h3 style="color:var(--primary);margin-bottom:0.75rem;">Syllabus &amp; Timetables</h3>
                        ${renderDocRows([...(data.syllabus || []), ...(data.timetables || [])], 'No departmental syllabus or timetable documents uploaded yet.')}
                    </div>
                </div>

                <div class="grid-2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:1.5rem;margin-bottom:2rem;">
                    <div>
                        <h3 style="color:var(--primary);margin-bottom:0.75rem;">Departmental Research</h3>
                        ${(data.research?.publications?.length || data.research?.projects?.length) ? [
                            ...data.research.publications.map((r) => `<div class="metric-card-row"><span class="badge-status badge-info">${h(r.publicationYear)}</span> <strong>${h(r.title)}</strong><div style="font-size:0.84rem;color:var(--dark-muted);">${h(r.authors)}</div></div>`),
                            ...data.research.projects.map((p) => `<div class="metric-card-row"><span class="badge-status badge-published">Project</span> <strong>${h(p.title)}</strong><div style="font-size:0.84rem;color:var(--dark-muted);">PI: ${h(p.principalInvestigator)}</div></div>`),
                        ].join('') : '<p style="color:var(--dark-muted);">No published departmental research entries yet.</p>'}
                    </div>
                    <div>
                        <h3 style="color:var(--primary);margin-bottom:0.75rem;">Achievements, Events &amp; Documents</h3>
                        ${[
                            ...(data.achievements || []).map((a) => `<div class="metric-card-row"><span class="badge-status badge-sample">Achievement</span> <strong>${h(a.title)}</strong><div style="font-size:0.84rem;color:var(--dark-muted);">${h(a.studentName || '')}</div></div>`),
                            ...(data.events || []).map((ev) => `<div class="metric-card-row"><span class="badge-status badge-info">${formatDate(ev.eventDate)}</span> <strong>${h(ev.title)}</strong></div>`),
                        ].join('') || '<p style="color:var(--dark-muted);">No recent events listed.</p>'}
                        ${renderDocRows(data.documents || [], 'No additional departmental NAAC documents uploaded.')}
                    </div>
                </div>

                ${data.gallery?.length ? `
                    <section>
                        <h3 class="section-title" style="text-align:left;font-size:1.45rem;">Department Gallery</h3>
                        <div class="gallery-grid">${data.gallery.map((g) => `<div class="gallery-item"><img src="${h(resolve(g.imageUrl) || 'assets/demo-campus.png')}" alt="${h(g.title)}"><div class="gallery-caption">${h(g.title)}</div></div>`).join('')}</div>
                    </section>` : ''}
            `;
            if (window.bindLightbox) window.bindLightbox();
        } catch {
            renderError(container, 'Unable to load the requested department details.');
        }
    }

    // ─── 5. Programmes Listing & Detail ─────────────────────────
    async function loadProgrammesList() {
        const grid = document.getElementById('programmesGrid');
        if (!grid) return;

        const defaultType = grid.dataset.programmeType || 'all';
        const deptSel = document.getElementById('progDeptFilter');
        const typeSel = document.getElementById('progTypeFilter');
        const searchInp = document.getElementById('progSearchInput');

        if (typeSel && defaultType !== 'all') typeSel.value = defaultType;
        await populateDeptDropdowns(['progDeptFilter']);

        async function fetchAndRender() {
            renderLoading(grid, 'Loading academic programmes...');
            const pType = typeSel ? typeSel.value : defaultType;
            const deptId = deptSel ? deptSel.value : 'all';
            const q = searchInp ? searchInp.value.trim() : '';
            const params = new URLSearchParams();
            if (pType && pType !== 'all') params.set('programmeType', pType);
            if (deptId && deptId !== 'all') params.set('departmentId', deptId);
            if (q) params.set('search', q);

            try {
                const res = await CollegeAPI.get(`/programmes?${params.toString()}`);
                const progs = res.data || [];
                if (!progs.length) return renderEmpty(grid, 'No matching academic programmes found.');
                grid.innerHTML = progs.map((p) => `
                    <div class="info-card" style="display:flex;flex-direction:column;justify-content:space-between;">
                        <div>
                            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
                                <span class="badge-status badge-info">${h(p.programmeType)}</span>
                                <span style="font-size:0.82rem;font-weight:600;color:var(--secondary);">${h(p.code)}</span>
                            </div>
                            <h3>${h(p.name)}</h3>
                            <p style="font-size:0.85rem;color:var(--primary);font-weight:600;margin:0.25rem 0;">${h(p.departmentName || 'General')}</p>
                            <p style="font-size:0.88rem;color:var(--dark-muted);margin:0.5rem 0;">${h(p.description || '')}</p>
                            <ul style="font-size:0.84rem;color:var(--dark);padding-left:1rem;margin-top:0.5rem;">
                                <li><strong>Duration:</strong> ${h(p.duration || '')} (${h(p.semestersCount)} Semesters)</li>
                                <li><strong>Intake Capacity:</strong> ${h(p.intakeCapacity)} Students</li>
                                ${p.feeInfo ? `<li><strong>Indicative Fee:</strong> ${h(p.feeInfo)}</li>` : ''}
                            </ul>
                        </div>
                        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:1rem;">
                            <a href="programme.html?slug=${encodeURIComponent(p.slug)}" class="btn btn-primary btn-sm">Full Details</a>
                            ${p.syllabusUrl ? `<a href="${h(resolve(p.syllabusUrl))}" target="_blank" rel="noopener" class="btn btn-outline-dark btn-sm"><i class="fa-solid fa-file"></i> Syllabus</a>` : ''}
                        </div>
                    </div>
                `).join('');
            } catch { renderError(grid); }
        }

        deptSel?.addEventListener('change', fetchAndRender);
        typeSel?.addEventListener('change', fetchAndRender);
        searchInp?.addEventListener('input', fetchAndRender);
        fetchAndRender();
    }

    async function loadProgrammeDetailPage() {
        const box = document.getElementById('programmeDetailContainer');
        if (!box) return;
        let slugOrId = new URLSearchParams(window.location.search).get('slug') || new URLSearchParams(window.location.search).get('id');

        renderLoading(box, 'Loading programme details...');
        try {
            const listRes = await CollegeAPI.get('/programmes');
            const all = listRes.data || [];
            if (!all.length) return renderEmpty(box, 'No programmes available.');
            if (!slugOrId) slugOrId = all[0].slug;

            const switcher = document.getElementById('progSwitcherBar');
            if (switcher) {
                switcher.innerHTML = all.map((p) => `<a href="programme.html?slug=${encodeURIComponent(p.slug)}" class="criterion-pill ${p.slug === slugOrId ? 'active' : ''}">${h(p.code)}</a>`).join('');
            }

            const res = await CollegeAPI.get(`/programmes/detail/${encodeURIComponent(slugOrId)}`);
            const { programme: p, documents: docs } = res.data;
            const titleEl = document.getElementById('progPageTitle');
            if (titleEl) titleEl.textContent = p.name;

            box.innerHTML = `
                <div class="detail-hero-box">
                    <span class="badge-status badge-info">${h(p.programmeType)} • ${h(p.degreeType || '')} • Code: ${h(p.code)}</span>
                    <h2 style="color:var(--primary);margin:0.5rem 0;">${h(p.name)}</h2>
                    <p style="color:var(--dark-muted);margin-bottom:1rem;">Offered by <strong>${h(p.departmentName || 'Academic Department')}</strong> | Duration: <strong>${h(p.duration)}</strong> | Total Semesters: <strong>${h(p.semestersCount)}</strong> | Annual Intake: <strong>${h(p.intakeCapacity)}</strong></p>
                    <p style="line-height:1.8;">${h(p.description || '')}</p>
                    <div style="margin-top:1.25rem;display:flex;gap:0.75rem;flex-wrap:wrap;">
                        <a href="admission-enquiry.html" class="btn btn-primary">Apply / Admission Enquiry</a>
                        ${p.syllabusUrl ? `<a href="${h(resolve(p.syllabusUrl))}" target="_blank" rel="noopener" class="btn btn-outline-dark"><i class="fa-solid fa-file"></i> Download Syllabus</a>` : ''}
                    </div>
                </div>
                <div class="grid-3" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1.25rem;margin-bottom:2rem;">
                    <div class="info-card"><h4>Eligibility Criteria</h4><p style="margin-top:0.5rem;color:var(--dark-muted);">${h(p.eligibility || 'As per university norms.')}</p></div>
                    <div class="info-card"><h4>Fee Overview</h4><p style="margin-top:0.5rem;color:var(--dark-muted);">${h(p.feeInfo || 'Refer to approved Fee Structure page.')}</p></div>
                    <div class="info-card"><h4>Career &amp; Progression Opportunities</h4><p style="margin-top:0.5rem;color:var(--dark-muted);">${h(p.careerOpportunities || 'Industry roles, competitive exams & higher studies.')}</p></div>
                </div>
                <h3 style="color:var(--primary);margin-bottom:0.85rem;">Semester-wise Syllabus &amp; Programme Documents</h3>
                ${docs?.length ? docs.map((d) => `
                    <div class="doc-item-card">
                        <div><strong>${h(d.title)}</strong><div style="font-size:0.84rem;color:var(--dark-muted);">${h(d.docType)} • ${h(d.semester || 'All Semesters')} • ${h(d.academicYear || '')}</div></div>
                        ${d.fileUrl ? `<a href="${h(resolve(d.fileUrl))}" target="_blank" rel="noopener" class="btn btn-primary btn-sm"><i class="fa-solid fa-download"></i> Download</a>` : ''}
                    </div>
                `).join('') : '<p style="color:var(--dark-muted);">Check general syllabus repository for consolidated semester files.</p>'}
            `;
        } catch { renderError(box); }
    }

    // ─── 6. Faculty & Non-Teaching Staff ────────────────────────
    async function loadFacultyPage() {
        const grid = document.getElementById('facultyGrid');
        if (!grid) return;

        const deptSel = document.getElementById('facultyDeptFilter');
        const catSel = document.getElementById('facultyCategoryFilter');
        const searchInp = document.getElementById('facultySearchInput');
        await populateDeptDropdowns(['facultyDeptFilter']);

        async function fetchFaculty() {
            renderLoading(grid, 'Loading faculty & staff profiles...');
            const params = new URLSearchParams();
            if (deptSel?.value && deptSel.value !== 'all') params.set('departmentId', deptSel.value);
            if (catSel?.value && catSel.value !== 'all') params.set('staffCategory', catSel.value);
            if (searchInp?.value.trim()) params.set('search', searchInp.value.trim());

            try {
                const res = await CollegeAPI.get(`/faculty?${params.toString()}`);
                const items = res.data || [];
                if (!items.length) return renderEmpty(grid, 'No matching faculty or staff profiles found.');
                grid.innerHTML = items.map((f) => `
                    <div class="faculty-card">
                        <div class="faculty-img-wrap">
                            <img src="${h(resolve(f.photoUrl || f.imageUrl) || 'assets/demo-portrait.png')}" alt="${h(f.name)}">
                        </div>
                        <div class="faculty-info">
                            <span class="badge-status ${f.staffCategory === 'non_teaching' ? 'badge-draft' : 'badge-info'}" style="margin-bottom:0.35rem;">
                                ${f.staffCategory === 'non_teaching' ? 'Non-Teaching Staff' : 'Teaching Faculty'}
                            </span>
                            <h3>${h(f.name)}</h3>
                            <p class="faculty-designation">${h(f.designation)}</p>
                            <p class="faculty-dept">${h(f.department || '')}</p>
                            ${f.qualification ? `<p style="font-size:0.83rem;color:var(--dark-muted);margin-top:0.3rem;"><strong>Qual:</strong> ${h(f.qualification)}</p>` : ''}
                            ${f.specialization ? `<p style="font-size:0.83rem;color:var(--dark-muted);"><strong>Area:</strong> ${h(f.specialization)}</p>` : ''}
                            <p style="font-size:0.82rem;color:var(--primary);margin-top:0.25rem;">
                                ${f.teachingExperience ? `Teaching: ${h(f.teachingExperience)}` : ''}
                                ${f.researchExperience ? ` | Research: ${h(f.researchExperience)}` : ''}
                            </p>
                            ${f.email ? `<p style="font-size:0.8rem;color:var(--dark-muted);margin-top:0.25rem;"><i class="fa-solid fa-envelope"></i> ${h(f.email)}</p>` : ''}
                            ${f.profileDocUrl ? `<a href="${h(resolve(f.profileDocUrl))}" target="_blank" rel="noopener" class="btn btn-outline-dark btn-sm" style="margin-top:0.65rem;">View Profile</a>` : ''}
                        </div>
                    </div>
                `).join('');
            } catch { renderError(grid); }
        }

        deptSel?.addEventListener('change', fetchFaculty);
        catSel?.addEventListener('change', fetchFaculty);
        searchInp?.addEventListener('input', fetchFaculty);
        fetchFaculty();
    }

    // ─── 7. Academic Documents (Syllabus, Timetable, Calendar, Prospectus, Fee, Student Downloads)
    async function loadAcademicDocWidget(containerId, endpoint, emptyMsg) {
        const box = document.getElementById(containerId);
        if (!box) return;

        const deptSel = document.getElementById('acadDeptFilter');
        const yearSel = document.getElementById('acadYearFilter');
        const searchInp = document.getElementById('acadSearchInput');
        if (deptSel && !deptSel.dataset.bound) {
            deptSel.dataset.bound = '1';
            await populateDeptDropdowns(['acadDeptFilter']);
        }

        async function run() {
            renderLoading(box, 'Loading documents...');
            const params = new URLSearchParams();
            if (deptSel?.value && deptSel.value !== 'all') params.set('departmentId', deptSel.value);
            if (yearSel?.value && yearSel.value !== 'all') params.set('academicYear', yearSel.value);
            if (searchInp?.value.trim()) params.set('search', searchInp.value.trim());

            try {
                const res = await CollegeAPI.get(`${endpoint}?${params.toString()}`);
                const items = res.data || [];
                if (!items.length) return renderEmpty(box, emptyMsg);
                box.innerHTML = items.map((d) => `
                    <div class="doc-item-card">
                        <div>
                            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.3rem;">
                                ${d.academicYear ? `<span class="badge-status badge-info">${h(d.academicYear)}</span>` : ''}
                                ${d.semester ? `<span class="badge-status badge-sample">${h(d.semester)}</span>` : ''}
                                ${d.departmentName ? `<span class="badge-status badge-published">${h(d.departmentName)}</span>` : ''}
                            </div>
                            <h4 style="color:var(--primary);margin-bottom:0.2rem;">${h(d.title)}</h4>
                            <p style="font-size:0.88rem;color:var(--dark-muted);">${h(d.description || '')}</p>
                            ${d.programmeName ? `<small style="color:var(--primary);font-weight:600;">Programme: ${h(d.programmeName)}</small>` : ''}
                        </div>
                        ${d.fileUrl ? `<a href="${h(resolve(d.fileUrl))}" target="_blank" rel="noopener" class="btn btn-primary btn-sm"><i class="fa-solid fa-file-arrow-down"></i> Download</a>` : ''}
                    </div>
                `).join('');
            } catch { renderError(box); }
        }

        deptSel?.addEventListener('change', run);
        yearSel?.addEventListener('change', run);
        searchInp?.addEventListener('input', run);
        run();
    }

    // ─── 8. Toppers, Scholarships, Student Life & Achievements ────
    async function loadUniversityToppers() {
        const box = document.getElementById('toppersContainer');
        if (!box) return;
        const yearSel = document.getElementById('toppersYearFilter');

        try {
            const yrs = await CollegeAPI.get('/toppers/years');
            if (yearSel && yrs.data?.length) {
                yearSel.innerHTML = '<option value="all">All Academic Years</option>' + yrs.data.map((y) => `<option value="${h(y)}">${h(y)}</option>`).join('');
            }
        } catch {}

        async function run() {
            renderLoading(box, 'Loading university rank holders...');
            const y = yearSel?.value && yearSel.value !== 'all' ? `?academicYear=${encodeURIComponent(yearSel.value)}` : '';
            try {
                const res = await CollegeAPI.get(`/toppers${y}`);
                const items = res.data || [];
                if (!items.length) return renderEmpty(box, 'No university toppers listed for the selected year.');
                box.innerHTML = items.map((t) => `
                    <div class="faculty-card">
                        <div class="faculty-img-wrap">
                            <img src="${h(resolve(t.imageUrl) || 'assets/demo-portrait.png')}" alt="${h(t.studentName)}">
                        </div>
                        <div class="faculty-info">
                            <span class="badge-status badge-sample">Rank #${h(t.rankNum)} • ${h(t.academicYear)}</span>
                            <h3 style="margin-top:0.35rem;">${h(t.studentName)}</h3>
                            <p class="faculty-designation">${h(t.programmeName)}</p>
                            <p style="font-weight:700;color:var(--primary);margin:0.3rem 0;">${h(t.percentage)} ${t.cgpa ? `(CGPA ${h(t.cgpa)})` : ''}</p>
                            ${t.remarks ? `<p style="font-size:0.84rem;color:var(--dark-muted);">${h(t.remarks)}</p>` : ''}
                        </div>
                    </div>
                `).join('');
            } catch { renderError(box); }
        }
        yearSel?.addEventListener('change', run);
        run();
    }

    async function loadScholarshipsPage() {
        const box = document.getElementById('scholarshipsContainer');
        if (!box) return;
        const filter = document.getElementById('scholarshipTypeFilter');

        async function run() {
            renderLoading(box, 'Loading scholarships & freeship schemes...');
            const q = filter?.value && filter.value !== 'all' ? `?providerType=${encodeURIComponent(filter.value)}` : '';
            try {
                const res = await CollegeAPI.get(`/scholarships${q}`);
                const items = res.data || [];
                if (!items.length) return renderEmpty(box, 'No scholarship records available.');
                box.innerHTML = items.map((s) => `
                    <div class="metric-card-row">
                        <div class="metric-card-header">
                            <span class="metric-number-chip">${h(s.providerType)}</span>
                            ${s.academicYear ? `<span class="badge-status badge-info">${h(s.academicYear)}</span>` : ''}
                        </div>
                        <h3 style="color:var(--primary);margin-bottom:0.35rem;">${h(s.title)}</h3>
                        ${s.benefitAmount ? `<p><strong>Benefit:</strong> ${h(s.benefitAmount)}</p>` : ''}
                        ${s.eligibility ? `<p style="margin-top:0.3rem;"><strong>Eligibility:</strong> ${h(s.eligibility)}</p>` : ''}
                        ${s.applicationProcess ? `<p style="margin-top:0.3rem;color:var(--dark-muted);"><strong>Application Process:</strong> ${h(s.applicationProcess)}</p>` : ''}
                        ${s.deadline ? `<p style="font-size:0.85rem;color:var(--secondary);font-weight:600;margin-top:0.3rem;">Deadline: ${h(s.deadline)}</p>` : ''}
                        ${s.docUrl ? `<a href="${h(resolve(s.docUrl))}" target="_blank" rel="noopener" class="btn btn-outline-dark btn-sm" style="margin-top:0.65rem;"><i class="fa-solid fa-file"></i> View Guidelines</a>` : ''}
                    </div>
                `).join('');
            } catch { renderError(box); }
        }
        filter?.addEventListener('change', run);
        run();
    }

    async function loadStudentLifePage() {
        const box = document.getElementById('studentLifeContainer');
        if (!box) return;
        const fixedCategory = box.dataset.category || 'all';
        const filter = document.getElementById('studentLifeFilter');

        async function run() {
            renderLoading(box, 'Loading activities...');
            const cat = filter ? filter.value : fixedCategory;
            const q = cat && cat !== 'all' ? `?category=${encodeURIComponent(cat)}` : '';
            try {
                const res = await CollegeAPI.get(`/student-life${q}`);
                const items = res.data || [];
                if (!items.length) return renderEmpty(box, 'No activities published under this category yet.');
                box.innerHTML = items.map((a) => `
                    <div class="info-card">
                        <img src="${h(resolve(a.imageUrl) || 'assets/demo-field.png')}" alt="${h(a.title)}" style="width:100%;height:190px;object-fit:cover;border-radius:8px;margin-bottom:0.85rem;">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;">
                            <span class="badge-status badge-info">${h(String(a.category).replace(/_/g, ' '))}</span>
                            ${a.activityDate ? `<small style="color:var(--dark-muted);">${formatDate(a.activityDate)}</small>` : ''}
                        </div>
                        <h3>${h(a.title)}</h3>
                        ${a.venue ? `<p style="font-size:0.83rem;color:var(--primary);margin:0.25rem 0;"><i class="fa-solid fa-location-dot"></i> ${h(a.venue)}</p>` : ''}
                        <p style="font-size:0.88rem;color:var(--dark-muted);margin-top:0.35rem;">${h(a.description || '')}</p>
                        ${a.outcomes ? `<p style="font-size:0.84rem;color:var(--primary);margin-top:0.45rem;"><strong>Outcomes:</strong> ${h(a.outcomes)}</p>` : ''}
                    </div>
                `).join('');
            } catch { renderError(box); }
        }
        filter?.addEventListener('change', run);
        run();
    }

    async function loadAchievementsPage() {
        const box = document.getElementById('achievementsContainer');
        if (!box) return;
        const typeSel = document.getElementById('achTypeFilter');

        async function run() {
            renderLoading(box, 'Loading student & faculty achievements...');
            const q = typeSel?.value && typeSel.value !== 'all' ? `?recipientType=${encodeURIComponent(typeSel.value)}` : '';
            try {
                const res = await CollegeAPI.get(`/achievements${q}`);
                const items = res.data || [];
                if (!items.length) return renderEmpty(box, 'No achievement records published yet.');
                box.innerHTML = items.map((a) => `
                    <div class="info-card">
                        <img src="${h(resolve(a.imageUrl) || 'assets/demo-science.png')}" alt="${h(a.title)}" style="width:100%;height:180px;object-fit:cover;border-radius:8px;margin-bottom:0.85rem;">
                        <span class="badge-status badge-sample">${h(a.recipientType || 'student')} • ${h(a.category || 'achievement')}</span>
                        <h3 style="margin:0.5rem 0 0.25rem;">${h(a.title)}</h3>
                        <p style="font-weight:600;color:var(--primary);font-size:0.88rem;">${h(a.studentName || '')} ${a.departmentName ? '• ' + h(a.departmentName) : ''}</p>
                        <p style="font-size:0.88rem;color:var(--dark-muted);margin-top:0.4rem;">${h(a.description || '')}</p>
                    </div>
                `).join('');
            } catch { renderError(box); }
        }
        typeSel?.addEventListener('change', run);
        run();
    }

    // ─── 9. Research, Placements, Committees, Infrastructure, Policies, Disclosures
    async function loadResearchPages() {
        const overviewEl = document.getElementById('researchOverviewStats');
        if (overviewEl) {
            try {
                const res = await CollegeAPI.get('/research/overview');
                const o = res.data || {};
                Object.entries(o).forEach(([k, v]) => {
                    const target = overviewEl.querySelector(`[data-res-stat="${k}"]`);
                    if (target) target.textContent = String(v);
                });
            } catch {}
        }

        const pubTable = document.getElementById('publicationsContainer');
        if (pubTable) {
            renderLoading(pubTable, 'Loading research publications...');
            try {
                const res = await CollegeAPI.get('/research/publications');
                const rows = res.data || [];
                if (!rows.length) renderEmpty(pubTable, 'No publications recorded.');
                else pubTable.innerHTML = `
                    <div class="data-table-wrap"><table class="portal-table">
                        <thead><tr><th>Title</th><th>Authors</th><th>Department</th><th>Type / Journal</th><th>Year</th><th>Ref (Sample)</th></tr></thead>
                        <tbody>${rows.map((r) => `
                            <tr>
                                <td><strong>${h(r.title)}</strong></td>
                                <td>${h(r.authors)}</td>
                                <td>${h(r.departmentName || 'General')}</td>
                                <td>${h(r.publicationType)} — ${h(r.journalOrConference || '')}</td>
                                <td>${h(r.publicationYear)}</td>
                                <td>${h(r.doi || 'Sample Record')}</td>
                            </tr>
                        `).join('')}</tbody>
                    </table></div>
                `;
            } catch { renderError(pubTable); }
        }

        const projBox = document.getElementById('projectsContainer');
        if (projBox) {
            renderLoading(projBox, 'Loading research projects...');
            try {
                const res = await CollegeAPI.get('/research/projects');
                const rows = res.data || [];
                if (!rows.length) renderEmpty(projBox, 'No research projects recorded.');
                else projBox.innerHTML = rows.map((p) => `
                    <div class="metric-card-row">
                        <div class="metric-card-header"><span class="metric-number-chip">${h(p.projectStatus)}</span><span class="badge-status badge-info">${h(p.fundingAmount || 'Seed Support')}</span></div>
                        <h3 style="color:var(--primary);">${h(p.title)}</h3>
                        <p style="font-size:0.88rem;margin:0.35rem 0;"><strong>PI:</strong> ${h(p.principalInvestigator)} | <strong>Agency:</strong> ${h(p.fundingAgency || '')} | <strong>Dept:</strong> ${h(p.departmentName || '')}</p>
                        <p style="font-size:0.88rem;color:var(--dark-muted);">${h(p.summary || '')}</p>
                    </div>
                `).join('');
            } catch { renderError(projBox); }
        }

        const grantBox = document.getElementById('grantsContainer');
        if (grantBox) {
            renderLoading(grantBox, 'Loading research grants...');
            try {
                const res = await CollegeAPI.get('/research/grants');
                const rows = res.data || [];
                if (!rows.length) renderEmpty(grantBox, 'No research grants recorded.');
                else grantBox.innerHTML = `<div class="data-table-wrap"><table class="portal-table">
                    <thead><tr><th>Grant Title</th><th>Recipient</th><th>Department</th><th>Agency</th><th>Amount</th><th>Year</th><th>Status</th></tr></thead>
                    <tbody>${rows.map((g) => `<tr><td><strong>${h(g.title)}</strong></td><td>${h(g.recipientName)}</td><td>${h(g.departmentName || '')}</td><td>${h(g.grantingAgency)}</td><td>${h(g.amount || '')}</td><td>${h(g.sanctionYear || '')}</td><td><span class="badge-status badge-published">${h(g.status)}</span></td></tr>`).join('')}</tbody>
                </table></div>`;
            } catch { renderError(grantBox); }
        }

        const patBox = document.getElementById('patentsContainer');
        if (patBox) {
            renderLoading(patBox, 'Loading patent & IPR entries...');
            try {
                const res = await CollegeAPI.get('/research/patents');
                const rows = res.data || [];
                if (!rows.length) renderEmpty(patBox, 'No IPR / patent demonstration records yet.');
                else patBox.innerHTML = rows.map((pt) => `
                    <div class="metric-card-row">
                        <div class="metric-card-header"><span class="metric-number-chip">${h(pt.applicationNumber || 'Sample Entry')}</span><span class="badge-status badge-sample">${h(pt.patentStatus)}</span></div>
                        <h3 style="color:var(--primary);">${h(pt.title)}</h3>
                        <p style="font-size:0.88rem;"><strong>Inventors:</strong> ${h(pt.inventors)} | <strong>Filed:</strong> ${formatDate(pt.filingDate)}</p>
                        <p style="font-size:0.88rem;color:var(--dark-muted);margin-top:0.25rem;">${h(pt.summary || '')}</p>
                    </div>
                `).join('');
            } catch { renderError(patBox); }
        }

        const actBox = document.getElementById('researchActivitiesContainer');
        if (actBox) {
            renderLoading(actBox, 'Loading research seminars & workshops...');
            try {
                const res = await CollegeAPI.get('/research/activities');
                const rows = res.data || [];
                if (!rows.length) renderEmpty(actBox, 'No research workshops listed.');
                else actBox.innerHTML = rows.map((a) => `
                    <div class="info-card">
                        <span class="badge-status badge-info">${h(a.activityType)} • ${formatDate(a.activityDate)}</span>
                        <h3 style="margin:0.5rem 0;">${h(a.title)}</h3>
                        <p style="font-size:0.86rem;color:var(--dark-muted);">${h(a.description || '')}</p>
                        ${a.outcomes ? `<p style="font-size:0.84rem;color:var(--primary);margin-top:0.4rem;"><strong>Outcome:</strong> ${h(a.outcomes)}</p>` : ''}
                    </div>
                `).join('');
            } catch { renderError(actBox); }
        }

        const mouBox = document.getElementById('collaborationsContainer');
        if (mouBox) {
            renderLoading(mouBox, 'Loading MoUs & collaborations...');
            try {
                const res = await CollegeAPI.get('/collaborations');
                const rows = res.data || [];
                if (!rows.length) renderEmpty(mouBox, 'No active collaborations recorded.');
                else mouBox.innerHTML = rows.map((m) => `
                    <div class="metric-card-row">
                        <div class="metric-card-header"><span class="metric-number-chip">${h(m.collaborationType)}</span><span class="badge-status badge-published">${h(m.validity || m.status)}</span></div>
                        <h3 style="color:var(--primary);">${h(m.organizationName)}</h3>
                        <p style="font-weight:600;margin-bottom:0.35rem;">${h(m.title)}</p>
                        <p style="font-size:0.88rem;color:var(--dark-muted);"><strong>Objectives:</strong> ${h(m.objectives || '')}</p>
                        ${m.outcomes ? `<p style="font-size:0.86rem;color:var(--primary);margin-top:0.3rem;"><strong>Outcomes:</strong> ${h(m.outcomes)}</p>` : ''}
                    </div>
                `).join('');
            } catch { renderError(mouBox); }
        }
    }

    async function loadPlacementsPages() {
        const plOverview = document.getElementById('placementOverviewStats');
        if (plOverview) {
            try {
                const res = await CollegeAPI.get('/placements/overview');
                const o = res.data || {};
                Object.entries(o).forEach(([k, v]) => {
                    const el = plOverview.querySelector(`[data-pl-stat="${k}"]`);
                    if (el) el.textContent = String(v);
                });
            } catch {}
        }

        const plTable = document.getElementById('placementStatsContainer');
        if (plTable) {
            renderLoading(plTable, 'Loading aggregate placement statistics...');
            try {
                const res = await CollegeAPI.get('/placements/records');
                const rows = res.data || [];
                if (!rows.length) renderEmpty(plTable, 'No published placement summary records yet.');
                else plTable.innerHTML = `<div class="data-table-wrap"><table class="portal-table">
                    <thead><tr><th>Academic Year</th><th>Programme</th><th>Department</th><th>Eligible</th><th>Placed</th><th>Highest Package</th><th>Average / Median</th><th>Report</th></tr></thead>
                    <tbody>${rows.map((r) => `<tr>
                        <td><strong>${h(r.academicYear)}</strong></td>
                        <td>${h(r.programmeName)}</td>
                        <td>${h(r.departmentName || '')}</td>
                        <td>${h(r.studentsEligible)}</td>
                        <td><strong>${h(r.studentsPlaced)}</strong></td>
                        <td>${h(r.highestPackage || '-')}</td>
                        <td>${h(r.averagePackage || '-')} ${r.medianPackage ? `/ ${h(r.medianPackage)}` : ''}</td>
                        <td>${r.reportUrl ? `<a href="${h(resolve(r.reportUrl))}" target="_blank" rel="noopener">View File</a>` : '-'}</td>
                    </tr>`).join('')}</tbody>
                </table></div>`;
            } catch { renderError(plTable); }
        }

        const recGrid = document.getElementById('recruitersGrid');
        if (recGrid) {
            renderLoading(recGrid, 'Loading campus recruiters...');
            try {
                const res = await CollegeAPI.get('/recruiters');
                const rows = res.data || [];
                if (!rows.length) renderEmpty(recGrid, 'No recruiters listed yet.');
                else recGrid.innerHTML = rows.map((r) => `
                    <div class="info-card" style="text-align:center;">
                        <img src="${h(resolve(r.logoUrl) || 'assets/demo-logo.png')}" alt="${h(r.companyName)}" style="height:54px;object-fit:contain;margin:0 auto 0.75rem;">
                        <h3>${h(r.companyName)}</h3>
                        <span class="badge-status badge-info" style="margin:0.35rem 0;">${h(r.industrySector || 'Industry Partner')}</span>
                        ${r.hiringRoles ? `<p style="font-size:0.84rem;color:var(--primary);margin-top:0.35rem;">Roles: ${h(r.hiringRoles)}</p>` : ''}
                        <p style="font-size:0.85rem;color:var(--dark-muted);margin-top:0.3rem;">${h(r.description || '')}</p>
                    </div>
                `).join('');
            } catch { renderError(recGrid); }
        }

        const trBox = document.getElementById('trainingContainer');
        if (trBox) {
            renderLoading(trBox, 'Loading pre-placement training activities...');
            try {
                const res = await CollegeAPI.get('/placements/training');
                const rows = res.data || [];
                if (!rows.length) renderEmpty(trBox, 'No training workshops scheduled yet.');
                else trBox.innerHTML = rows.map((t) => `
                    <div class="metric-card-row">
                        <div class="metric-card-header"><span class="metric-number-chip">${h(t.category)}</span><span class="badge-status badge-info">${formatDate(t.activityDate)}</span></div>
                        <h3 style="color:var(--primary);">${h(t.title)}</h3>
                        <p style="font-size:0.88rem;color:var(--dark-muted);margin-top:0.3rem;">${h(t.description || '')}</p>
                        ${t.outcomes ? `<p style="font-size:0.85rem;color:var(--primary);margin-top:0.3rem;"><strong>Outcomes:</strong> ${h(t.outcomes)}</p>` : ''}
                    </div>
                `).join('');
            } catch { renderError(trBox); }
        }

        const intBox = document.getElementById('internshipsContainer');
        if (intBox) {
            renderLoading(intBox, 'Loading internship opportunities...');
            try {
                const res = await CollegeAPI.get('/placements/internships');
                const rows = res.data || [];
                if (!rows.length) renderEmpty(intBox, 'No active internship cohorts listed.');
                else intBox.innerHTML = rows.map((i) => `
                    <div class="info-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;"><span class="badge-status badge-published">${h(i.status)}</span><small>${h(i.duration || '')}</small></div>
                        <h3 style="margin:0.5rem 0;">${h(i.title)}</h3>
                        <p style="font-weight:600;color:var(--primary);font-size:0.9rem;">${h(i.organizationName)}</p>
                        <p style="font-size:0.85rem;color:var(--dark-muted);margin:0.4rem 0;">${h(i.description || '')}</p>
                        <small style="color:var(--secondary);font-weight:600;">Target: ${h(i.programmeName || i.departmentName || 'All Eligible')} • ${h(i.stipendInfo || '')}</small>
                    </div>
                `).join('');
            } catch { renderError(intBox); }
        }
    }

    async function loadCommitteesAndInfra() {
        const commGrid = document.getElementById('committeesGrid');
        if (commGrid) {
            renderLoading(commGrid, 'Loading institutional committees & cells...');
            try {
                const res = await CollegeAPI.get('/committees');
                const items = res.data || [];
                if (!items.length) renderEmpty(commGrid, 'No committees published.');
                else commGrid.innerHTML = items.map((c) => `
                    <div class="info-card" style="display:flex;flex-direction:column;justify-content:space-between;">
                        <div>
                            <span class="badge-status badge-info">${h(c.category)}</span>
                            <h3 style="margin:0.5rem 0;">${h(c.name)}</h3>
                            <p style="font-size:0.86rem;color:var(--dark-muted);margin-bottom:0.65rem;">${h(c.description || '')}</p>
                            ${c.chairpersonName ? `<p style="font-size:0.84rem;"><strong>Chair:</strong> ${h(c.chairpersonName)}</p>` : ''}
                        </div>
                        <a href="committee.html?slug=${encodeURIComponent(c.slug)}" class="btn btn-primary btn-sm" style="margin-top:0.9rem;text-align:center;">View Composition &amp; Reports</a>
                    </div>
                `).join('');
            } catch { renderError(commGrid); }
        }

        const commDetail = document.getElementById('committeeDetailContainer');
        if (commDetail) {
            let slug = new URLSearchParams(window.location.search).get('slug') || new URLSearchParams(window.location.search).get('id');
            renderLoading(commDetail, 'Loading committee details...');
            try {
                const allRes = await CollegeAPI.get('/committees');
                const all = allRes.data || [];
                if (!all.length) return renderEmpty(commDetail, 'No committees found.');
                if (!slug) slug = all[0].slug;

                const pills = document.getElementById('committeeSwitcherBar');
                if (pills) {
                    pills.innerHTML = all.map((c) => `<a href="committee.html?slug=${encodeURIComponent(c.slug)}" class="criterion-pill ${c.slug === slug ? 'active' : ''}">${h(c.name)}</a>`).join('');
                }

                const res = await CollegeAPI.get(`/committees/detail/${encodeURIComponent(slug)}`);
                const { committee: c, members, reports } = res.data;
                document.getElementById('commPageTitle')?.replaceChildren(document.createTextNode(c.name));

                commDetail.innerHTML = `
                    <div class="detail-hero-box">
                        <span class="badge-status badge-info">${h(c.category)} Committee / Cell</span>
                        <h2 style="color:var(--primary);margin:0.5rem 0;">${h(c.name)}</h2>
                        <p style="line-height:1.75;">${h(c.description || '')}</p>
                        <div style="margin-top:1rem;display:flex;gap:1.5rem;flex-wrap:wrap;font-size:0.9rem;">
                            ${c.chairpersonName ? `<span><strong>Chairperson:</strong> ${h(c.chairpersonName)}</span>` : ''}
                            ${c.coordinatorName ? `<span><strong>Coordinator:</strong> ${h(c.coordinatorName)}</span>` : ''}
                            ${c.officialEmail ? `<span><strong>Email:</strong> ${h(c.officialEmail)}</span>` : ''}
                            ${c.officeLocation ? `<span><strong>Office:</strong> ${h(c.officeLocation)}</span>` : ''}
                        </div>
                    </div>
                    <div class="grid-2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:1.25rem;margin-bottom:2rem;">
                        <div class="info-card"><h4>Objectives</h4><p style="margin-top:0.5rem;color:var(--dark-muted);">${h(c.objectives || '')}</p></div>
                        <div class="info-card"><h4>Core Functions</h4><p style="margin-top:0.5rem;color:var(--dark-muted);">${h(c.functions || '')}</p></div>
                    </div>
                    <h3 style="color:var(--primary);margin-bottom:0.75rem;">Committee Members</h3>
                    ${members?.length ? `<div class="data-table-wrap"><table class="portal-table"><thead><tr><th>Name</th><th>Designation</th><th>Department</th><th>Committee Role</th></tr></thead><tbody>${members.map((m) => `<tr><td><strong>${h(m.memberName)}</strong></td><td>${h(m.designation || '')}</td><td>${h(m.department || '')}</td><td><span class="badge-status badge-info">${h(m.committeeRole)}</span></td></tr>`).join('')}</tbody></table></div>` : '<p>Member composition managed via administration.</p>'}
                    <h3 style="color:var(--primary);margin:1.5rem 0 0.75rem;">Published Minutes &amp; Activity Reports</h3>
                    ${reports?.length ? reports.map((r) => `<div class="doc-item-card"><div><strong>${h(r.title)}</strong><div style="font-size:0.84rem;color:var(--dark-muted);">${h(r.reportType)} • ${formatDate(r.eventDate)}</div><p style="font-size:0.86rem;margin-top:0.25rem;">${h(r.summary || '')}</p></div>${r.fileUrl ? `<a href="${h(resolve(r.fileUrl))}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">View File</a>` : ''}</div>`).join('') : '<p style="color:var(--dark-muted);">Confidential investigation records remain restricted; public activity summaries will appear here once published.</p>'}
                `;
            } catch { renderError(commDetail); }
        }

        const infraGrid = document.getElementById('infrastructureGrid');
        if (infraGrid) {
            const defaultCat = infraGrid.dataset.category || 'all';
            const catSel = document.getElementById('infraCategoryFilter');
            if (catSel && defaultCat !== 'all') catSel.value = defaultCat;

            const loadInfra = async () => {
                renderLoading(infraGrid, 'Loading campus infrastructure records...');
                const cat = catSel ? catSel.value : defaultCat;
                const q = cat && cat !== 'all' ? `?category=${encodeURIComponent(cat)}` : '';
                try {
                    const res = await CollegeAPI.get(`/infrastructure${q}`);
                    const rows = res.data || [];
                    if (!rows.length) return renderEmpty(infraGrid, 'No infrastructure records found under this filter.');
                    infraGrid.innerHTML = rows.map((f) => `
                        <div class="info-card">
                            <img src="${h(resolve(f.imageUrl) || 'assets/demo-campus.png')}" alt="${h(f.name)}" style="width:100%;height:190px;object-fit:cover;border-radius:8px;margin-bottom:0.85rem;">
                            <span class="badge-status badge-info">${h(f.category)}</span>
                            <h3 style="margin:0.5rem 0;">${h(f.name)}</h3>
                            <p style="font-size:0.88rem;color:var(--dark-muted);">${h(f.description || '')}</p>
                            <div style="font-size:0.83rem;color:var(--primary);margin-top:0.55rem;">
                                ${f.capacity ? `<span><strong>Capacity:</strong> ${h(f.capacity)}</span>` : ''}
                                ${f.timings ? `<span style="display:block;"><strong>Timings:</strong> ${h(f.timings)}</span>` : ''}
                                ${f.equipmentInfo ? `<span style="display:block;color:var(--dark-muted);"><strong>Equipment:</strong> ${h(f.equipmentInfo)}</span>` : ''}
                            </div>
                        </div>
                    `).join('');
                } catch { renderError(infraGrid); }
            };
            catSel?.addEventListener('change', loadInfra);
            loadInfra();
        }
    }

    async function loadPoliciesAndDisclosures() {
        const polBox = document.getElementById('policiesContainer');
        if (polBox) {
            renderLoading(polBox, 'Loading institutional policies...');
            try {
                const res = await CollegeAPI.get('/policies');
                const rows = res.data || [];
                if (!rows.length) renderEmpty(polBox, 'No policies published yet.');
                else polBox.innerHTML = rows.map((p) => `
                    <div class="doc-item-card">
                        <div>
                            <span class="badge-status badge-info">${h(p.category)}</span>
                            <h4 style="color:var(--primary);margin:0.35rem 0 0.2rem;">${h(p.title)}</h4>
                            <p style="font-size:0.88rem;color:var(--dark-muted);">${h(p.description || '')}</p>
                            <small style="color:var(--dark-muted);">AY: ${h(p.academicYear || '-')} • Published: ${formatDate(p.publicationDate)}</small>
                        </div>
                        ${p.fileUrl ? `<a href="${h(resolve(p.fileUrl))}" target="_blank" rel="noopener" class="btn btn-primary btn-sm"><i class="fa-solid fa-file"></i> View Policy</a>` : ''}
                    </div>
                `).join('');
            } catch { renderError(polBox); }
        }

        const discBox = document.getElementById('disclosuresContainer');
        if (discBox) {
            const cat = discBox.dataset.category || 'all';
            renderLoading(discBox, 'Loading institutional disclosures...');
            try {
                const q = cat !== 'all' ? `?category=${encodeURIComponent(cat)}` : '';
                const res = await CollegeAPI.get(`/disclosures${q}`);
                const rows = res.data || [];
                if (!rows.length) renderEmpty(discBox, 'No disclosure records published.');
                else discBox.innerHTML = rows.map((d) => `
                    <div class="doc-item-card">
                        <div>
                            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.3rem;">
                                <span class="badge-status badge-info">${h(d.category)}</span>
                                ${d.referenceCode ? `<span class="badge-status badge-sample">${h(d.referenceCode)}</span>` : ''}
                            </div>
                            <h4 style="color:var(--primary);">${h(d.title)}</h4>
                            <p style="font-size:0.88rem;color:var(--dark-muted);">${h(d.description || '')}</p>
                        </div>
                        ${d.fileUrl ? `<a href="${h(resolve(d.fileUrl))}" target="_blank" rel="noopener" class="btn btn-primary btn-sm"><i class="fa-solid fa-download"></i> View Document</a>` : ''}
                    </div>
                `).join('');
            } catch { renderError(discBox); }
        }
    }

    async function loadGalleryAndNewsAndAlumniAndFeedback() {
        // Gallery Page
        const galGrid = document.getElementById('galleryGrid');
        if (galGrid) {
            const catBtns = document.querySelectorAll('.gallery-cat-btn');
            let activeCat = 'all';
            const runGal = async () => {
                renderLoading(galGrid, 'Loading gallery albums...');
                const q = activeCat !== 'all' ? `?category=${encodeURIComponent(activeCat)}` : '';
                try {
                    const res = await CollegeAPI.get(`/gallery${q}`);
                    const rows = res.data || [];
                    if (!rows.length) return renderEmpty(galGrid, 'No photos available in this category.');
                    galGrid.innerHTML = rows.map((g) => `
                        <div class="gallery-item" data-category="${h(g.category)}">
                            <img src="${h(resolve(g.imageUrl) || 'assets/demo-campus.png')}" alt="${h(g.title)}">
                            <div class="gallery-caption">${h(g.title)}</div>
                        </div>
                    `).join('');
                    if (window.bindLightbox) window.bindLightbox();
                } catch { renderError(galGrid); }
            };
            catBtns.forEach((btn) => btn.addEventListener('click', () => {
                catBtns.forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
                activeCat = btn.dataset.filter || 'all';
                runGal();
            }));
            runGal();
        }

        // News Page (Announcements, Circulars, Events, Holidays)
        const newsAnn = document.getElementById('newsAnnouncementsContainer');
        if (newsAnn) {
            renderLoading(newsAnn, 'Loading announcements...');
            try {
                const res = await CollegeAPI.get('/news/announcements');
                const items = res.data || [];
                if (!items.length) renderEmpty(newsAnn, 'No announcements available.');
                else newsAnn.innerHTML = items.map((a) => `
                    <div class="metric-card-row">
                        <div class="metric-card-header"><span class="metric-number-chip">${h(a.category || 'Notice')}</span><span class="badge-status badge-info">${formatDate(a.createdAt)}</span></div>
                        <h3 style="color:var(--primary);">${h(a.title)}</h3>
                        <p style="margin-top:0.35rem;color:var(--dark-muted);">${h(a.content)}</p>
                        ${a.fileUrl ? `<a href="${h(resolve(a.fileUrl))}" target="_blank" rel="noopener" class="btn btn-outline-dark btn-sm" style="margin-top:0.6rem;">Download Notice</a>` : ''}
                    </div>
                `).join('');
            } catch { renderError(newsAnn); }
        }

        const circBox = document.getElementById('newsCircularsContainer');
        if (circBox) {
            try {
                const res = await CollegeAPI.get('/news/circulars');
                const items = res.data || [];
                if (!items.length) renderEmpty(circBox, 'No circulars issued.');
                else circBox.innerHTML = items.map((c) => `
                    <div class="doc-item-card"><div><strong>${h(c.title)}</strong><div style="font-size:0.84rem;color:var(--dark-muted);">${formatDate(c.eventDate)} • ${h(c.description || '')}</div></div>${c.fileUrl ? `<a href="${h(resolve(c.fileUrl))}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">View File</a>` : ''}</div>
                `).join('');
            } catch { renderError(circBox); }
        }

        const evPageBox = document.getElementById('newsEventsContainer');
        if (evPageBox) {
            try {
                const res = await CollegeAPI.get('/events');
                const items = res.data || [];
                if (!items.length) renderEmpty(evPageBox, 'No upcoming events scheduled.');
                else evPageBox.innerHTML = items.map((e) => `
                    <div class="info-card"><span class="badge-status badge-info">${formatDate(e.eventDate || e.date)} ${e.eventTime ? '• ' + h(e.eventTime) : ''}</span><h3 style="margin:0.5rem 0;">${h(e.title)}</h3><p style="font-size:0.85rem;color:var(--primary);">${h(e.venue || '')}</p><p style="font-size:0.88rem;color:var(--dark-muted);margin-top:0.35rem;">${h(e.description || '')}</p></div>
                `).join('');
            } catch { renderError(evPageBox); }
        }

        const holBox = document.getElementById('holidaysListContainer');
        if (holBox) {
            try {
                const res = await CollegeAPI.get('/news/holidays');
                const items = res.data || [];
                if (!items.length) renderEmpty(holBox, 'No holidays listed yet.');
                else holBox.innerHTML = items.map((hl) => `<div class="metric-card-row"><strong>${h(hl.title)}</strong> — <span style="color:var(--secondary);font-weight:600;">${formatDate(hl.eventDate)}</span><p style="font-size:0.86rem;color:var(--dark-muted);">${h(hl.description || '')}</p></div>`).join('');
            } catch { renderError(holBox); }
        }

        // Alumni Page
        const alumBox = document.getElementById('alumniStoriesContainer');
        if (alumBox) {
            renderLoading(alumBox, 'Loading alumni stories, committee & contributions...');
            try {
                const [stRes, evRes] = await Promise.all([
                    CollegeAPI.get('/alumni-content/stories'),
                    CollegeAPI.get('/alumni-content/events'),
                ]);
                const stories = stRes.data || [];
                if (!stories.length) renderEmpty(alumBox, 'No alumni updates published yet.');
                else alumBox.innerHTML = stories.map((s) => `
                    <div class="info-card">
                        <span class="badge-status badge-info">${h(s.entryType)} ${s.batchYear ? '• Batch ' + h(s.batchYear) : ''}</span>
                        <h3 style="margin:0.5rem 0 0.25rem;">${h(s.title)}</h3>
                        ${s.alumniName ? `<p style="font-weight:600;color:var(--primary);font-size:0.88rem;">${h(s.alumniName)} ${s.designationOrg ? '— ' + h(s.designationOrg) : ''}</p>` : ''}
                        <p style="font-size:0.88rem;color:var(--dark-muted);margin-top:0.4rem;">${h(s.description || '')}</p>
                        ${s.fileUrl ? `<a href="${h(resolve(s.fileUrl))}" target="_blank" rel="noopener" class="btn btn-outline-dark btn-sm" style="margin-top:0.65rem;">View Report</a>` : ''}
                    </div>
                `).join('');

                const alumEv = document.getElementById('alumniEventsContainer');
                if (alumEv) {
                    const evs = evRes.data || [];
                    if (!evs.length) renderEmpty(alumEv, 'No upcoming alumni reunions.');
                    else alumEv.innerHTML = evs.map((e) => `<div class="metric-card-row"><strong>${h(e.title)}</strong> — ${formatDate(e.eventDate || e.date)} (${h(e.venue || '')})<p style="font-size:0.86rem;color:var(--dark-muted);">${h(e.description || '')}</p></div>`).join('');
                }
            } catch { renderError(alumBox); }
        }

        // Public Aggregate Feedback Summary + Reports
        const fbSummary = document.getElementById('feedbackPublicSummary');
        if (fbSummary) {
            try {
                const [sumRes, repRes] = await Promise.all([
                    CollegeAPI.get('/feedback/summary'),
                    CollegeAPI.get('/feedback/reports'),
                ]);
                const d = sumRes.data || {};
                const byType = d.byStakeholder || [];
                fbSummary.innerHTML = byType.length ? `
                    <p style="margin-bottom:0.75rem;color:var(--dark-muted);"><strong>Total Recorded Stakeholder Feedback Submissions:</strong> ${h(d.totalResponses)} (Individual responses remain private; only anonymized aggregate statistics are displayed.)</p>
                    <div class="grid-4" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:1rem;">
                        ${byType.map((s) => `<div class="info-card" style="text-align:center;"><span class="badge-status badge-info">${h(s.stakeholderType)}</span><h3 style="margin:0.5rem 0;color:var(--primary);">${h(s.averageRating ?? '-')} / 5.0</h3><small>${h(s.responseCount)} Responses</small></div>`).join('')}
                    </div>
                ` : '<p>Feedback analytics will display once responses are submitted.</p>';

                const repBox = document.getElementById('feedbackReportsContainer');
                if (repBox) {
                    const reps = repRes.data || [];
                    if (!reps.length) renderEmpty(repBox, 'No feedback analysis reports published yet.');
                    else repBox.innerHTML = reps.map((r) => `
                        <div class="doc-item-card"><div><strong>${h(r.title)}</strong><div style="font-size:0.84rem;color:var(--dark-muted);">${h(r.academicYear)} • ${h(r.departmentName)}</div></div>${r.reportUrl ? `<a href="${h(resolve(r.reportUrl))}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Download Report</a>` : ''}</div>
                    `).join('');
                }
            } catch { /* non-fatal */ }
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        loadTicker();
        loadHomepage();
        loadPrincipalMessagePage();
        loadGoverningAndManagement();
        loadMilestonesPage();
        loadDepartmentsList();
        loadDepartmentDetailPage();
        loadProgrammesList();
        loadProgrammeDetailPage();
        loadFacultyPage();
        loadAcademicDocWidget('syllabusContainer', '/academics/syllabus', 'No syllabus documents uploaded yet.');
        loadAcademicDocWidget('timetableContainer', '/academics/timetables', 'No timetables published yet.');
        loadAcademicDocWidget('calendarEventsContainer', '/academics/calendar', 'No academic calendar milestones listed.');
        loadAcademicDocWidget('examScheduleContainer', '/academics/exams', 'No examination schedules posted.');
        loadAcademicDocWidget('prospectusDocsContainer', '/academics/prospectus', 'Prospectus documents not yet uploaded.');
        loadAcademicDocWidget('feeStructureDocsContainer', '/academics/fee-structure', 'Fee structure documents not yet uploaded.');
        loadAcademicDocWidget('studentDownloadsContainer', '/academics/student-downloads', 'No student downloads posted.');
        loadUniversityToppers();
        loadScholarshipsPage();
        loadStudentLifePage();
        loadAchievementsPage();
        loadResearchPages();
        loadPlacementsPages();
        loadCommitteesAndInfra();
        loadPoliciesAndDisclosures();
        loadGalleryAndNewsAndAlumniAndFeedback();
        populateProgrammeSelect('admInterestedProg');
        populateDeptDropdowns(['fbDepartment', 'grvDepartment']);
    });
})();
