/**
 * Public NAAC and IQAC records. Only the section pages opt into this layout.
 */
(() => {
    const page = document.querySelector('.quality-page');
    if (!page) return;

    const { h, resolve, safeHref, formatDate, renderLoading, renderEmpty, renderError } = window.PortalUI;
    const byId = id => page.querySelector('#' + id);
    const toggle = page.querySelector('.quality-menu button');
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
        toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') !== 'true');
    });

    // Escape record values before combining cells with links or expandable text.
    const info = (...values) => values.filter(Boolean).map(h).join(' · ');
    const note = (...values) => values.some(Boolean) ? `<small>${info(...values)}</small>` : '';
    const details = (label, text) => text
        ? `<details><summary>${h(label)}</summary><p>${h(text)}</p></details>` : '';
    const expandableTitle = (title, content) => content
        ? `<details class="quality-title"><summary>${h(title)}</summary>${content}</details>` : h(title);

    function fileLink(url, title) {
        if (!url) return '';
        const href = safeHref(resolve(url));
        if (href === '#') return '';
        const label = h('Open or download ' + (title || 'document'));
        return `<a class="quality-file" href="${h(href)}" target="_blank" rel="noopener" aria-label="${label}" title="${label}">
            <svg width="34" height="36" viewBox="0 0 32 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
                <path d="M19 34H3V2h15l9 9v7M18 2v10h9"/>
                <path d="M22 20h5v7h4l-6.5 7-6.5-7h4z"/>
                <path d="M7 26c5-3 9-15 6-15s2 11 7 10-10-1-13 5Z" stroke-width="1.3"/>
            </svg>
        </a>`;
    }

    function table(label, headers, body) {
        return `<table class="quality-table" aria-label="${h(label)}">
            <thead><tr>${headers.map(title => `<th scope="col">${h(title)}</th>`).join('')}</tr></thead>
            <tbody>${body}</tbody>
        </table>`;
    }

    const row = (first, title, action) => `<tr><td>${first || '—'}</td><td>${title}</td><td>${action || '—'}</td></tr>`;
    const group = title => `<tr><th colspan="3">${h(title)}</th></tr>`;

    function records(box, list, label, headers, renderRow) {
        if (!list?.length) return renderEmpty(box, `No ${label.toLowerCase()} available.`);
        box.innerHTML = table(label, headers, list.map(renderRow).join(''));
    }

    // Ignore older responses when a search or filter changes before the request finishes.
    function bindRecords(id, endpoint, label, headers, renderRow, filters = {}) {
        const box = byId(id);
        if (!box) return;
        let request = 0;
        async function refresh() {
            const current = ++request;
            const params = new URLSearchParams();
            for (const [key, field] of Object.entries(filters)) {
                const value = field?.value.trim();
                if (value && value !== 'all') params.set(key, value);
            }
            if (box.dataset.reportType) params.set('reportType', box.dataset.reportType);
            renderLoading(box);
            try {
                const res = await CollegeAPI.get(endpoint + (params.size ? '?' + params : ''));
                if (current === request) records(box, res.data, label, headers, renderRow);
            } catch {
                if (current === request) renderError(box);
            }
        }
        Object.values(filters).forEach(field => field?.addEventListener(field.type === 'search' ? 'input' : 'change', refresh));
        refresh();
    }

    function criterionRow(c) {
        const code = String(c.criterionCode || '').toUpperCase();
        const href = /^C[1-7]$/.test(code)
            ? `criterion-${code[1]}.html`
            : `criterion-1.html?code=${encodeURIComponent(code)}&frameworkId=${encodeURIComponent(c.frameworkId)}`;
        return row(h(code), expandableTitle(c.title, note(c.description) + note(c.weightage && 'Weightage ' + c.weightage)),
            `<a href="${h(href)}" aria-label="View metrics for ${h(c.title)}">View metrics</a>`);
    }

    async function loadOverview() {
        const cycles = byId('naacCycleStatusCards');
        const criteria = byId('naacCriteriaOverviewGrid');
        const certs = byId('naacCertificatesContainer');
        const boxes = [cycles, criteria, certs].filter(Boolean);
        if (!boxes.length) return;
        boxes.forEach(box => renderLoading(box));
        try {
            const { data } = await CollegeAPI.get('/naac/overview');
            if (cycles) {
                records(cycles, data.cycles, 'Assessment cycles', ['Framework', 'Assessment cycle', 'Grade / level'], c =>
                    row(h(c.frameworkCode), h(c.cycleName) + note(c.frameworkName, c.accreditationStatus)
                        + note(c.validityPeriod, formatDate(c.accreditationDate)) + details('Remarks', c.remarks),
                    h(c.gradeOrLevel) + note(c.cgpa && 'CGPA ' + c.cgpa)));
            }
            if (certs) {
                records(certs, data.certificates, 'Accreditation certificates', ['Authority', 'Title', 'Download'], c =>
                    row(h(c.authority), h(c.title) + note(c.cycleLabel, c.gradeOrLevel, c.validityPeriod) + note(c.remarks),
                        fileLink(c.certificateUrl, c.title)));
            }
            if (byId('naacMetricsContainer')) {
                setupExplorer(data);
            } else if (criteria) {
                const list = data.criteria || [];
                const traditional = list.filter(c => /^C[1-7]$/i.test(c.criterionCode));
                records(criteria, traditional.length ? traditional : list, 'Criteria', ['Criterion', 'Title', 'Evidence'], criterionRow);
            }
        } catch {
            boxes.forEach(box => renderError(box));
            if (byId('naacMetricsContainer')) renderError(byId('naacMetricsContainer'));
        }
    }

    function setupExplorer({ frameworks = [], cycles = [], criteria = [] }) {
        const framework = byId('naacFrameworkFilter');
        const cycle = byId('naacCycleFilter');
        const criterion = byId('naacCriterionFilter');
        const year = byId('naacYearFilter');
        const box = byId('naacMetricsContainer');
        frameworks.forEach(f => framework.add(new Option(f.name, f.id, false, Boolean(f.isDefault))));
        cycles.forEach(c => cycle.add(new Option(c.cycleName, c.id)));

        function updateCriteria() {
            const list = criteria.filter(c => !framework.value || String(c.frameworkId) === framework.value);
            criterion.options.length = 1;
            list.forEach(c => criterion.add(new Option(c.criterionCode + ' — ' + (c.shortName || c.title), c.id)));
            records(byId('naacCriteriaOverviewGrid'), list, 'Criteria', ['Code', 'Title', 'Evidence'], criterionRow);
        }

        let request = 0;
        async function loadMetrics() {
            const current = ++request;
            renderLoading(box);
            const params = new URLSearchParams();
            if (framework.value) params.set('frameworkId', framework.value);
            if (cycle.value !== 'all') params.set('cycleId', cycle.value);
            if (criterion.value !== 'all') params.set('criterionId', criterion.value);
            if (year.value !== 'all') params.set('academicYear', year.value);
            try {
                const { data } = await CollegeAPI.get('/naac/metrics/joined?' + params);
                if (current !== request) return;
                if (!data?.length) return renderEmpty(box, 'No published metrics match the selected filters.');
                let previous;
                const rows = data.map(m => {
                    const heading = indicatorTitle(m) || m.criterionTitle;
                    const header = heading && previous !== heading ? group(heading) : '';
                    previous = heading;
                    return header + metricRows(m, m.documents || []);
                }).join('');
                box.innerHTML = table('Published metrics', metricHeaders, rows);
            } catch {
                if (current === request) renderError(box);
            }
        }

        updateCriteria();
        framework.addEventListener('change', updateCriteria);
        [framework, cycle, criterion, year].forEach(field => field.addEventListener('change', loadMetrics));
        loadMetrics();
    }

    const metricHeaders = ['Metric No.', 'Title', 'Download'];
    const indicatorTitle = m => m.indicatorCode
        ? `Key Indicator – ${m.indicatorCode} ${m.indicatorTitle || ''}` : '';

    function metricRows(m, documents) {
        let links = m.externalLinks;
        if (!Array.isArray(links) && m.externalLinksJson) {
            try { links = JSON.parse(m.externalLinksJson); } catch { links = []; }
        }
        const references = Array.isArray(links) ? links.map(link => {
            const href = safeHref(link?.url);
            return href === '#' ? '' : `<small><a href="${h(href)}">${h(link.label || 'Evidence link')}</a></small>`;
        }).join('') : '';
        const context = note(m.metricType, m.academicYear, m.departmentName, m.coordinatorName)
            + note(m.metricDescription) + references;
        if (!documents.length) return row(h(m.metricNumber), expandableTitle(m.metricTitle, context));
        return documents.map(doc => {
            const title = doc.title || m.metricTitle;
            const more = (title === m.metricTitle ? '' : note(m.metricTitle)) + context
                + note(doc.description) + note(doc.academicYear !== m.academicYear && doc.academicYear, doc.departmentName);
            return row(h(m.metricNumber), expandableTitle(title, more), fileLink(doc.fileUrl, title));
        }).join('');
    }

    async function loadCriterion() {
        const box = byId('criterionDetailContainer');
        if (!box) return;
        const query = new URLSearchParams(location.search);
        const code = query.get('code') || document.body.dataset.criterionCode;
        const framework = query.get('frameworkId');
        const suffix = framework ? '?frameworkId=' + encodeURIComponent(framework) : '';
        document.querySelector('#navMenu .nav-link[href="naac.html"]')?.classList.add('active');
        renderLoading(box);
        try {
            const { data } = await CollegeAPI.get('/naac/criteria/' + encodeURIComponent(code) + '/detail' + suffix);
            const { criterion, keyIndicators = [], metrics = [], documents = [] } = data;
            const about = page.querySelector('.quality-about');
            if (code !== document.body.dataset.criterionCode) {
                page.querySelector('h1').textContent = criterion.title;
                page.querySelector('[aria-current]')?.removeAttribute('aria-current');
                about.querySelector('p').textContent = '';
            }
            about.insertAdjacentHTML('beforeend', `<p>${info(data.framework?.name, criterion.weightage && 'Illustrative weightage ' + criterion.weightage)}</p>
                <p>${h(criterion.description)}</p>`);
            const groups = new Map(keyIndicators.map(ki => [ki.id, {
                title: indicatorTitle({ indicatorCode: ki.indicatorCode, indicatorTitle: ki.title }),
                description: ki.description, metrics: []
            }]));
            const metricFiles = new Map();
            for (const m of metrics) {
                const key = m.keyIndicatorId;
                if (!groups.has(key)) groups.set(key, { title: indicatorTitle(m) || 'Published metrics', metrics: [] });
                groups.get(key).metrics.push(m);
                metricFiles.set(m.id, []);
            }
            const other = [];
            for (const doc of documents) (metricFiles.get(doc.metricId) || other).push(doc);

            let rows = '';
            for (const section of groups.values()) {
                rows += group(section.title);
                if (!section.metrics.length) {
                    rows += row('', h(section.description) + note('No published metrics yet.'));
                } else {
                    rows += section.metrics.map(m => metricRows(m, metricFiles.get(m.id))).join('');
                    if (section.description) about.insertAdjacentHTML('beforeend', `<p><strong>${h(section.title)}</strong> ${h(section.description)}</p>`);
                }
            }
            if (other.length) {
                rows += group('Supporting documents') + other.map(doc =>
                    row('', h(doc.title) + note(doc.academicYear, doc.departmentName) + note(doc.description),
                        fileLink(doc.fileUrl, doc.title))).join('');
            }
            if (rows) box.innerHTML = table(criterion.title, metricHeaders, rows);
            else renderEmpty(box, 'No published metrics or supporting documents yet.');
        } catch { renderError(box); }
    }

    function reportRow(r) {
        let highlights = '';
        if (r.aggregateMetricsJson) {
            try {
                const stats = JSON.parse(r.aggregateMetricsJson);
                highlights = note('Respondents ' + stats.totalRespondents, 'Overall mean ' + stats.overallMeanScore,
                    'Curriculum ' + stats.curriculumSatisfaction, 'Teaching ' + stats.teachingEffectiveness) + note(stats.note);
            } catch { /* The report is still available without survey statistics. */ }
        }
        return row(h(r.academicYear || r.submissionYear || r.reportType),
            expandableTitle(r.title, note(formatDate(r.publicationDate), r.summary) + highlights), fileLink(r.fileUrl, r.title));
    }

    function loadReports() {
        bindRecords('naacReportsContainer', '/naac/reports', 'Published reports', ['Year', 'Title', 'Download'],
            reportRow, { academicYear: byId('reportYearFilter') });

        const category = byId('docCategoryFilter');
        if (!category) return;
        CollegeAPI.get('/documents/categories').then(({ data }) => {
            data.forEach(c => category.add(new Option(c.name, c.slug)));
        }).catch(() => { category.disabled = true; });
        bindRecords('supportingDocsContainer', '/documents', 'Supporting documents', ['Year', 'Title', 'Download'], d =>
            row(h(d.academicYear), h(d.title) + note(d.categorySlug, 'v' + (d.versionNumber || 1), d.documentKey, d.departmentName)
                + note(d.description), fileLink(d.downloadUrl, d.title)),
        { categorySlug: category, academicYear: byId('docYearFilter'), search: byId('docSearchInput') });
    }

    function loadIqac() {
        bindRecords('iqacMembersGrid', '/iqac/members', 'IQAC members', ['Photo', 'Name and designation', 'Role'], m =>
            row(`<img class="quality-portrait" src="${h(resolve(m.photoUrl) || 'assets/demo-portrait.png')}" alt="" loading="lazy">`,
                h(m.name) + note(m.designation, m.department), h(m.iqacRole) + note(m.tenure)));

        bindRecords('iqacMeetingsContainer', '/iqac/meetings', 'IQAC meetings', ['Date', 'Title', 'Notice'], m =>
            row(formatDate(m.meetingDate), expandableTitle(m.title, note(m.academicYear, m.venue)
                + (m.agenda ? `<p>${h(m.agenda)}</p>` : '')), fileLink(m.noticeUrl, m.title)));

        bindRecords('iqacMinutesContainer', '/iqac/minutes', 'Meeting minutes', ['Date', 'Title', 'Download'], m =>
            row(formatDate(m.meetingDate), h(m.title) + note(m.academicYear, m.minutesSummary)
                + details('Key decisions', m.decisions), fileLink(m.fileUrl, m.title)));

        bindRecords('iqacAtrContainer', '/iqac/action-reports', 'Action taken reports', ['Year', 'Action item', 'Download'], r =>
            row(h(r.academicYear), h(r.actionItem) + note(r.responsibleDepartment, r.progressStatus,
                formatDate(r.completionDate || r.targetDate)) + note(r.remarks), fileLink(r.fileUrl, r.actionItem)));

        bindRecords('iqacActivitiesContainer', '/iqac/activities', 'IQAC activities', ['Date', 'Title', 'Download'], a =>
            row(formatDate(a.activityDate), h(a.title) + note(a.category, a.description)
                + details('Outcomes', a.outcomes), fileLink(a.docUrl, a.title)));

        bindRecords('bestPracticesContainer', '/iqac/best-practices', 'Best practices', ['Year', 'Practice', 'Download'], b =>
            row(h(b.academicYear || 'Current cycle'), h(b.title) + note(b.objectives)
                + details('Context', b.context) + details('Practice', b.practiceDescription)
                + details('Evidence of success', b.evidenceOfSuccess) + details('Challenges', b.challenges)
                + details('Resources', b.resourcesRequired), fileLink(b.docUrl, b.title)));

        bindRecords('distinctivenessContainer', '/iqac/distinctiveness', 'Institutional distinctiveness',
            ['Year', 'Title', 'Priority'], d => row(h(d.academicYear), h(d.title) + note(d.description)
                + details('Objectives', d.objectives) + details('Outcomes', d.outcomes), h(d.institutionalPriority)));

        bindRecords('auditReportsContainer', '/iqac/audits', 'Audit reports', ['Year', 'Title', 'Download'], a =>
            row(h(a.academicYear), h(a.title) + note(a.auditType, a.auditors, formatDate(a.auditDate))
                + note(a.summary), fileLink(a.fileUrl, a.title)));
    }

    loadOverview();
    loadCriterion();
    loadReports();
    loadIqac();
})();
