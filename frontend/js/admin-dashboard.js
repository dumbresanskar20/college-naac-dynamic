/**
 * admin-dashboard.js — College & NAAC Admin Control Panel Engine
 */
const AdminDashboard = (() => {
    const { MODULES, ASYNC_SOURCES, h, fmtDate } = window.AdminModules || { MODULES: {}, ASYNC_SOURCES: {}, h: (v) => String(v ?? ''), fmtDate: (d) => d };

    let currentModule = 'dashboard';
    let currentPage = 1;
    const pageLimit = 15;
    let moduleData = [];
    let filteredData = [];
    let sortKey = null;
    let sortDir = 'asc';
    let editingItemId = null;
    let pendingDeleteId = null;
    const lookupCache = {};
    let lastReportSummary = null;

    function init() {
        bindSidebarGroups();
        bindTableControls();
        bindModals();
        checkSystemHealth();

        if (!window.AdminAuth || !AdminAuth.isLoggedIn()) {
            renderUnauthenticatedGate();
            setTimeout(() => window.AdminAuth?.login(), 350);
            return;
        }

        applySidebarRbac();
        switchModule('dashboard');
    }

    function renderUnauthenticatedGate() {
        const overview = document.getElementById('overviewSection');
        if (overview) {
            overview.innerHTML = `
                <div class="content-card" style="padding:3rem 1.5rem;text-align:center;">
                    <i class="fa-solid fa-user-lock" style="font-size:2.5rem;color:var(--primary);margin-bottom:1rem;"></i>
                    <h2 style="color:var(--primary);">Administrator Sign-In Required</h2>
                    <p style="color:var(--dark-muted);max-width:520px;margin:0.5rem auto 1.5rem;">Sign in with your institutional role account (Super Admin, Principal, IQAC Coordinator, NAAC Coordinator, HOD, Faculty, Office Staff, or Placement Officer).</p>
                    <button type="button" class="btn-primary-action" id="btnGateLogin" style="margin:0 auto;">
                        <i class="fa-solid fa-right-to-bracket"></i> Open Admin Login
                    </button>
                </div>
            `;
            document.getElementById('btnGateLogin')?.addEventListener('click', () => window.AdminAuth.login());
        }
    }

    async function checkSystemHealth() {
        const pill = document.getElementById('systemHealthPill');
        const text = document.getElementById('systemHealthText');
        if (!pill || !text) return;
        const ok = await CollegeAPI.healthCheck();
        pill.classList.toggle('degraded', !ok);
        text.textContent = ok ? 'API Connected' : 'API Offline';
    }

    function applySidebarRbac() {
        document.querySelectorAll('.sidebar-item button[data-module]').forEach((btn) => {
            const modKey = btn.dataset.module;
            if (modKey === 'dashboard') return;
            if (modKey === 'reports') {
                btn.closest('.sidebar-item').style.display = AdminAuth.hasPermission('reports.view') || AdminAuth.hasPermission('dashboard.view') ? '' : 'none';
                return;
            }
            const cfg = MODULES[modKey];
            if (cfg?.permission && !AdminAuth.hasPermission(cfg.permission)) {
                btn.closest('.sidebar-item').style.display = 'none';
            }
        });
    }

    function bindSidebarGroups() {
        document.querySelectorAll('.sidebar-group-header').forEach((hdr) => {
            hdr.addEventListener('click', () => {
                hdr.closest('.sidebar-group')?.classList.toggle('collapsed');
            });
        });

        document.querySelectorAll('.sidebar-item button[data-module]').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (!AdminAuth.isLoggedIn()) return AdminAuth.login();
                switchModule(btn.dataset.module);
            });
        });

        document.getElementById('sidebarLogoutBtn')?.addEventListener('click', () => {
            AdminAuth.logout();
        });
    }

    function switchModule(modKey) {
        currentModule = modKey;
        currentPage = 1;
        sortKey = null;
        sortDir = 'asc';

        document.querySelectorAll('.sidebar-item button[data-module]').forEach((b) => {
            b.classList.toggle('active', b.dataset.module === modKey);
        });

        const overviewEl = document.getElementById('overviewSection');
        const reportsEl = document.getElementById('reportsSection');
        const crudCard = document.getElementById('crudWorkspaceCard');

        overviewEl.style.display = modKey === 'dashboard' ? 'block' : 'none';
        reportsEl.style.display = modKey === 'reports' ? 'block' : 'none';
        crudCard.style.display = (modKey !== 'dashboard' && modKey !== 'reports') ? 'block' : 'none';

        if (modKey === 'dashboard') {
            loadOverviewDashboard();
            return;
        }
        if (modKey === 'reports') {
            loadReportsView();
            return;
        }

        const cfg = MODULES[modKey];
        if (!cfg) return;

        document.getElementById('currentModuleTitle').textContent = cfg.title;
        document.getElementById('btnAddNew').style.display = cfg.noAdd ? 'none' : '';
        document.getElementById('searchInput').value = '';
        document.getElementById('filterStatus').value = '';
        loadModuleData(modKey);
    }

    // ─── Dashboard Overview KPIs & Charts ───────────────────────
    async function loadOverviewDashboard() {
        try {
            const res = await CollegeAPI.get('/reports/overview');
            const d = res.data || {};
            const k = d.kpis || {};
            const map = {
                'kpi-departments': k.totalDepartments,
                'kpi-programmes': k.totalProgrammes,
                'kpi-faculty': k.totalFaculty,
                'kpi-naacMetrics': k.totalNaacMetrics,
                'kpi-supportingDocs': k.totalSupportingDocuments,
                'kpi-publishedDocs': k.publishedDocuments,
                'kpi-pendingDocs': k.pendingDocumentation,
                'kpi-iqacActivities': k.iqacActivities,
                'kpi-publications': k.researchPublications,
                'kpi-placements': k.studentsPlaced,
                'kpi-admissions': k.admissionEnquiries,
                'kpi-alumni': k.alumniRegistrations,
                'kpi-feedback': k.feedbackSubmissions,
                'kpi-grievances': k.pendingGrievances,
                'kpi-events': k.upcomingEvents,
            };
            Object.entries(map).forEach(([id, val]) => {
                const el = document.getElementById(id);
                if (el) el.textContent = String(val ?? 0);
            });

            // Internal Documentation Readiness Bar Chart
            const critChart = document.getElementById('chartCriterionProgress');
            const critRows = d.internalDocumentationBreakdown || [];
            if (critChart) {
                critChart.innerHTML = critRows.length ? critRows.map((c) => {
                    const tot = c.totalMetrics || 0;
                    const pub = c.publishedMetrics || 0;
                    const pct = tot > 0 ? Math.round((pub / tot) * 100) : 0;
                    return `
                        <div class="progress-bar-row">
                            <div class="progress-bar-meta">
                                <span><strong>${h(c.criterionCode)}</strong> — ${h(c.title)}</span>
                                <span>${pub}/${tot} metrics (${pct}%)</span>
                            </div>
                            <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${pct}%;"></div></div>
                        </div>
                    `;
                }).join('') : '<p style="color:#64748b;">No metrics recorded for default framework yet.</p>';
            }

            // Research by Department Bar Chart
            const resChart = document.getElementById('chartResearchByDept');
            const resRows = d.researchByDepartment || [];
            if (resChart) {
                const maxCnt = Math.max(1, ...resRows.map((r) => r.count || 0));
                resChart.innerHTML = resRows.length ? resRows.map((r) => {
                    const pct = Math.round(((r.count || 0) / maxCnt) * 100);
                    return `
                        <div class="progress-bar-row">
                            <div class="progress-bar-meta"><span>${h(r.department)}</span><span><strong>${h(r.count)}</strong> publications</span></div>
                            <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${pct}%;"></div></div>
                        </div>
                    `;
                }).join('') : '<p style="color:#64748b;">No research publications recorded yet.</p>';
            }
        } catch (err) {
            showToast(err.message || 'Unable to load dashboard KPIs', 'error');
        }
    }

    async function loadReportsView() {
        const body = document.getElementById('reportsBodyContent');
        if (!body) return;
        body.innerHTML = '<p>Generating institutional report summary...</p>';
        try {
            const res = await CollegeAPI.get('/reports/summary');
            const d = res.data || {};
            lastReportSummary = d;
            const iq = d.iqac || {};
            body.innerHTML = `
                <div class="naac-disclaimer-note">${h(d.disclaimer)}</div>
                <div class="admin-charts-grid">
                    <div class="chart-card">
                        <h3>IQAC Operational Snapshot</h3>
                        <p>Active Members: <strong>${h(iq.members || 0)}</strong></p>
                        <p>Meetings Held: <strong>${h(iq.meetings || 0)}</strong></p>
                        <p>Action Reports Completed: <strong>${h(iq.completedAtrs || 0)} / ${h(iq.totalAtrs || 0)}</strong></p>
                        <p>Best Practices Documented: <strong>${h(iq.bestPractices || 0)}</strong> | Academic Audits: <strong>${h(iq.audits || 0)}</strong></p>
                    </div>
                    <div class="chart-card">
                        <h3>Feedback &amp; Grievance Status</h3>
                        <p><strong>Feedback Summary:</strong> ${(d.feedbackByStakeholder || []).map((f) => `${h(f.stakeholder_type)}: ${h(f.responses)} (avg ${h(f.avgRating)})`).join(' | ') || 'None'}</p>
                        <p style="margin-top:0.5rem;"><strong>Grievances by Status:</strong> ${(d.grievancesByStatus || []).map((g) => `${h(g.status)}: ${h(g.count)}`).join(' | ') || 'None'}</p>
                    </div>
                </div>
                <h4 style="margin:1.25rem 0 0.5rem;color:var(--primary);">Placement Summary by Academic Year</h4>
                <div class="data-table-wrap"><table class="portal-table">
                    <thead><tr><th>Academic Year</th><th>Eligible Students</th><th>Placed Students</th></tr></thead>
                    <tbody>${(d.placementsByYear || []).map((p) => `<tr><td>${h(p.academic_year)}</td><td>${h(p.eligible)}</td><td><strong>${h(p.placed)}</strong></td></tr>`).join('') || '<tr><td colspan="3">No placement summary rows.</td></tr>'}</tbody>
                </table></div>
            `;
        } catch (err) {
            body.innerHTML = `<p style="color:#dc2626;">${h(err.message)}</p>`;
        }
    }

    // ─── Module Table Loading, Search, Filter, Sort, Pagination ─
    async function loadModuleData(modKey) {
        const cfg = MODULES[modKey];
        const tbody = document.getElementById('tableBody');
        const theadRow = document.getElementById('tableHeaderRow');
        if (!cfg || !tbody || !theadRow) return;

        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;"><i class="fa-solid fa-spinner fa-spin"></i> Loading ${h(cfg.title)}...</td></tr>`;

        try {
            const sep = cfg.adminEndpoint.includes('?') ? '&' : '?';
            const res = await CollegeAPI.get(`${cfg.adminEndpoint}${sep}limit=100`);
            moduleData = Array.isArray(res.data) ? res.data : (res.data?.items || []);
            applyFiltersAndRender();
        } catch (err) {
            moduleData = [];
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:#dc2626;">${h(err.message)}</td></tr>`;
        }
    }

    function applyFiltersAndRender() {
        const cfg = MODULES[currentModule];
        if (!cfg) return;
        const q = (document.getElementById('searchInput')?.value || '').trim().toLowerCase();
        const st = document.getElementById('filterStatus')?.value || '';

        filteredData = moduleData.filter((item) => {
            if (st === 'active') {
                const isAct = item.isActive !== false && item.isActive !== 0;
                const isPub = !item.publicationStatus || item.publicationStatus === 'published';
                if (!isAct || !isPub) return false;
            } else if (st === 'inactive') {
                const isAct = item.isActive === false || item.isActive === 0;
                const notPub = item.publicationStatus && item.publicationStatus !== 'published';
                if (!isAct && !notPub) return false;
            }
            if (q) {
                const hay = JSON.stringify(item).toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        if (sortKey) {
            filteredData.sort((a, b) => {
                const av = String(a[sortKey] ?? '').toLowerCase();
                const bv = String(b[sortKey] ?? '').toLowerCase();
                if (av < bv) return sortDir === 'asc' ? -1 : 1;
                if (av > bv) return sortDir === 'asc' ? 1 : -1;
                return 0;
            });
        }

        renderTable();
    }

    function renderTable() {
        const cfg = MODULES[currentModule];
        const theadRow = document.getElementById('tableHeaderRow');
        const tbody = document.getElementById('tableBody');

        theadRow.innerHTML = cfg.columns.map((c) => `
            <th class="admin-sort-th" data-sort="${h(c.key)}">
                ${h(c.label)} ${sortKey === c.key ? (sortDir === 'asc' ? '▲' : '▼') : ''}
            </th>
        `).join('') + '<th style="width:155px;">Actions</th>';

        theadRow.querySelectorAll('.admin-sort-th').forEach((th) => {
            th.addEventListener('click', () => {
                const key = th.dataset.sort;
                if (sortKey === key) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
                else { sortKey = key; sortDir = 'asc'; }
                applyFiltersAndRender();
            });
        });

        const total = filteredData.length;
        const totalPages = Math.max(1, Math.ceil(total / pageLimit));
        if (currentPage > totalPages) currentPage = totalPages;
        const startIdx = (currentPage - 1) * pageLimit;
        const pageSlice = filteredData.slice(startIdx, startIdx + pageLimit);

        if (!pageSlice.length) {
            tbody.innerHTML = `<tr><td colspan="${cfg.columns.length + 1}" style="text-align:center;padding:2rem;color:#64748b;">No matching records found.</td></tr>`;
        } else {
            tbody.innerHTML = pageSlice.map((item) => {
                const cells = cfg.columns.map((col) => {
                    const val = item[col.key];
                    const formatted = col.format ? col.format(val, item) : h(val ?? '—');
                    return `<td>${formatted}</td>`;
                }).join('');

                const viewBtn = `<button type="button" class="btn-icon js-row-view" data-id="${item.id}" title="View Details" style="color:#0f766e;"><i class="fa-solid fa-eye"></i></button>`;
                const editBtn = cfg.noEdit ? '' : `<button type="button" class="btn-icon js-row-edit" data-id="${item.id}" title="Edit / Update" style="color:#2563eb;"><i class="fa-solid fa-pen-to-square"></i></button>`;
                const delBtn = cfg.noDelete ? '' : `<button type="button" class="btn-icon js-row-delete" data-id="${item.id}" title="Delete" style="color:#dc2626;"><i class="fa-solid fa-trash"></i></button>`;

                return `<tr>${cells}<td><div style="display:flex;gap:6px;">${viewBtn}${editBtn}${delBtn}</div></td></tr>`;
            }).join('');
        }

        document.getElementById('paginationInfo').textContent = `Showing ${pageSlice.length} of ${total} entries`;
        document.getElementById('pageIndicator').textContent = `Page ${currentPage} of ${totalPages}`;
        document.getElementById('btnPrevPage').disabled = currentPage <= 1;
        document.getElementById('btnNextPage').disabled = currentPage >= totalPages;
    }

    function bindTableControls() {
        document.getElementById('tableBody')?.addEventListener('click', (e) => {
            const viewBtn = e.target.closest('.js-row-view');
            if (viewBtn) return viewItem(Number(viewBtn.dataset.id));
            const editBtn = e.target.closest('.js-row-edit');
            if (editBtn) return editItem(Number(editBtn.dataset.id));
            const delBtn = e.target.closest('.js-row-delete');
            if (delBtn) return deleteItem(Number(delBtn.dataset.id));
            const dlBtn = e.target.closest('.js-protected-dl');
            if (dlBtn) return downloadProtected(dlBtn.dataset.url, dlBtn.dataset.name);
        });

        document.getElementById('searchInput')?.addEventListener('input', () => {
            currentPage = 1;
            applyFiltersAndRender();
        });
        document.getElementById('filterStatus')?.addEventListener('change', () => {
            currentPage = 1;
            applyFiltersAndRender();
        });
        document.getElementById('btnPrevPage')?.addEventListener('click', () => {
            if (currentPage > 1) { currentPage--; renderTable(); }
        });
        document.getElementById('btnNextPage')?.addEventListener('click', () => {
            currentPage++; renderTable();
        });
        document.getElementById('btnAddNew')?.addEventListener('click', () => openCrudModal(null));
        document.getElementById('btnExportCSV')?.addEventListener('click', () => {
            const cfg = MODULES[currentModule];
            if (!cfg) return;
            const cols = cfg.columns.map((c) => c.key);
            if (!CollegeAPI.downloadCsv(`your-college-name-${currentModule}-${new Date().toISOString().slice(0, 10)}.csv`, filteredData, cols)) {
                showToast('No rows available to export', 'info');
            }
        });
        document.getElementById('btnDownloadReportJson')?.addEventListener('click', () => {
            if (!lastReportSummary) return;
            const rows = (lastReportSummary.placementsByYear || []).map((r) => ({ ...r }));
            if (!rows.length) rows.push(lastReportSummary.iqac || { info: 'Summary' });
            CollegeAPI.downloadCsv(`your-college-name-summary-report-${new Date().toISOString().slice(0, 10)}.csv`, rows);
        });
    }

    // ─── CRUD Modal & Async Foreign-Key Select Loading ───────────
    async function loadLookupOptions(sourceKey) {
        if (lookupCache[sourceKey]) return lookupCache[sourceKey];
        const spec = ASYNC_SOURCES[sourceKey];
        if (!spec) return [];
        try {
            const res = await CollegeAPI.get(spec.endpoint);
            const list = Array.isArray(res.data) ? res.data : [];
            const mapped = list.map((it) => ({ val: it[spec.valueKey], label: it[spec.labelKey] || it.name || it.title }));
            lookupCache[sourceKey] = mapped;
            return mapped;
        } catch {
            return [];
        }
    }

    async function openCrudModal(item = null) {
        const cfg = MODULES[currentModule];
        if (!cfg) return;
        editingItemId = item ? item.id : null;

        document.getElementById('crudModalTitle').textContent = item ? `Edit ${cfg.title}` : `Add New ${cfg.title}`;
        document.getElementById('crudModalSubtitle').textContent = item ? `Record #${item.id}` : 'Complete fields below';
        const fieldsBox = document.getElementById('crudFormFields');
        fieldsBox.innerHTML = '<div style="padding:1rem;color:#64748b;">Loading form controls...</div>';

        document.getElementById('crudModal').classList.add('active');
        document.body.style.overflow = 'hidden';

        // Preload async lookups needed for this module
        const sources = [...new Set(cfg.fields.map((f) => f.asyncSource).filter(Boolean))];
        await Promise.all(sources.map(loadLookupOptions));

        fieldsBox.innerHTML = cfg.fields.map((f) => {
            const fullCls = f.fullWidth || f.type === 'textarea' ? 'dashboard-form-full' : '';
            const rawVal = item && item[f.name] !== undefined && item[f.name] !== null ? item[f.name] : (f.default ?? '');
            const reqAttr = f.required && (!item || f.type !== 'password') ? 'required' : '';

            if (f.type === 'select') {
                let opts = [];
                if (f.asyncSource) {
                    opts = [{ val: '', label: f.emptyLabel || '-- Select --' }, ...(lookupCache[f.asyncSource] || [])];
                } else {
                    opts = (f.options || []).map((o) => (typeof o === 'object' ? o : { val: o, label: o }));
                }
                return `
                    <div class="dashboard-form-group ${fullCls}">
                        <label>${h(f.label)}${f.required ? ' *' : ''}</label>
                        <select name="${h(f.name)}" ${reqAttr}>
                            ${opts.map((o) => `<option value="${h(o.val)}" ${String(rawVal) === String(o.val) ? 'selected' : ''}>${h(o.label)}</option>`).join('')}
                        </select>
                    </div>
                `;
            }

            if (f.type === 'textarea') {
                return `
                    <div class="dashboard-form-group dashboard-form-full">
                        <label>${h(f.label)}${f.required ? ' *' : ''}</label>
                        <textarea name="${h(f.name)}" rows="3" ${reqAttr}>${h(rawVal)}</textarea>
                    </div>
                `;
            }

            if (f.type === 'file') {
                const formats = (f.accept || '').split(',')
                    .filter((type) => type.startsWith('.'))
                    .map((ext) => ext === '.webp' ? 'WebP' : ext.slice(1).toUpperCase())
                    .join(', ');
                return `
                    <div class="dashboard-form-group ${fullCls}">
                        <label>${h(f.label)}</label>
                        <input type="file" name="${h(f.name)}" ${f.multiple ? 'multiple' : ''} ${f.accept ? `accept="${h(f.accept)}"` : ''}>
                        ${formats ? `<small>${h(formats)}</small>` : ''}
                        ${item && (item.fileUrl || item.imageUrl || item.photoUrl || item.docUrl) ? '<small style="color:#64748b;">Leave empty to keep existing uploaded file.</small>' : ''}
                    </div>
                `;
            }

            return `
                <div class="dashboard-form-group ${fullCls}">
                    <label>${h(f.label)}${f.required ? ' *' : ''}</label>
                    <input type="${h(f.type || 'text')}" name="${h(f.name)}" value="${h(f.type === 'password' ? '' : rawVal)}" ${reqAttr}>
                </div>
            `;
        }).join('');
    }

    async function handleCrudSubmit(e) {
        e.preventDefault();
        const cfg = MODULES[currentModule];
        if (!cfg) return;
        const form = e.target;
        const submitBtn = document.getElementById('crudModalSubmit');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

        try {
            const method = editingItemId ? (cfg.patchOnlyStatus ? 'patch' : 'put') : 'post';
            const url = editingItemId ? `${cfg.endpoint}/${editingItemId}` : cfg.endpoint;
            let payload;
            const formData = new FormData(form);
            const hasFiles = Array.from(form.querySelectorAll('input[type="file"]')).some((i) => i.files && i.files.length > 0);

            if (cfg.multipart || hasFiles) {
                payload = hasFiles ? await window.prepareAdminUploads(formData) : formData;
            } else {
                payload = {};
                formData.forEach((v, k) => {
                    if (v === '' && editingItemId && k === 'password') return;
                    if (v === 'true') payload[k] = true;
                    else if (v === 'false') payload[k] = false;
                    else payload[k] = v;
                });
            }

            let convertedBanner = false;
            try {
                await CollegeAPI[method](url, payload);
            } catch (error) {
                if (cfg !== MODULES.departments || !hasFiles || !await window.retryDepartmentBanner(payload, error)) {
                    throw error;
                }
                convertedBanner = true;
                await CollegeAPI[method](url, payload);
            }
            // Invalidate lookup cache in case a department/framework/criterion/committee was edited
            Object.keys(lookupCache).forEach((k) => delete lookupCache[k]);
            closeCrudModal();
            const message = `${cfg.title} ${method === 'post' ? 'created' : 'updated'} successfully!`;
            showToast(convertedBanner ? message + ' Banner saved as WebP.' : message, 'success');
            loadModuleData(currentModule);
        } catch (err) {
            showToast(err.message || 'Failed to save record', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save Record';
        }
    }

    function viewItem(id) {
        const item = moduleData.find((r) => Number(r.id) === Number(id));
        if (!item) return;
        const body = document.getElementById('viewDetailBody');
        document.getElementById('viewDetailTitle').textContent = `${MODULES[currentModule]?.title || 'Record'} #${id}`;
        body.innerHTML = `<div class="data-table-wrap"><table class="portal-table"><tbody>
            ${Object.entries(item).map(([k, v]) => `<tr><th style="width:190px;">${h(k)}</th><td>${typeof v === 'object' && v !== null ? h(JSON.stringify(v)) : h(v)}</td></tr>`).join('')}
        </tbody></table></div>`;
        document.getElementById('viewDetailModal').classList.add('active');
    }

    function editItem(id) {
        const item = moduleData.find((r) => Number(r.id) === Number(id));
        if (item) openCrudModal(item);
    }

    function deleteItem(id) {
        pendingDeleteId = id;
        document.getElementById('confirmDeleteText').textContent = `Delete record #${id} from ${MODULES[currentModule]?.title || 'this module'}?`;
        document.getElementById('confirmDeleteModal').classList.add('active');
    }

    async function confirmDelete() {
        if (!pendingDeleteId) return;
        const cfg = MODULES[currentModule];
        const okBtn = document.getElementById('confirmDeleteOk');
        okBtn.disabled = true;
        try {
            await CollegeAPI.delete(`${cfg.endpoint}/${pendingDeleteId}`);
            document.getElementById('confirmDeleteModal').classList.remove('active');
            pendingDeleteId = null;
            showToast('Record deleted successfully', 'success');
            loadModuleData(currentModule);
        } catch (err) {
            showToast(err.message || 'Delete failed', 'error');
        } finally {
            okBtn.disabled = false;
        }
    }

    function closeCrudModal() {
        document.getElementById('crudModal')?.classList.remove('active');
        document.body.style.overflow = '';
        editingItemId = null;
    }

    function bindModals() {
        document.getElementById('crudModalClose')?.addEventListener('click', closeCrudModal);
        document.getElementById('crudModalCancel')?.addEventListener('click', closeCrudModal);
        document.getElementById('crudForm')?.addEventListener('submit', handleCrudSubmit);
        document.getElementById('viewDetailClose')?.addEventListener('click', () => {
            document.getElementById('viewDetailModal').classList.remove('active');
        });
        document.getElementById('confirmDeleteCancel')?.addEventListener('click', () => {
            pendingDeleteId = null;
            document.getElementById('confirmDeleteModal').classList.remove('active');
        });
        document.getElementById('confirmDeleteOk')?.addEventListener('click', confirmDelete);
    }

    async function downloadProtected(endpoint, fallbackName) {
        try {
            await CollegeAPI.downloadProtectedFile(endpoint, fallbackName);
        } catch (err) {
            showToast(err.message || 'Unable to download protected file', 'error');
        }
    }

    function showToast(msg, type = 'success') {
        if (window.AdminAuth?.showToast) window.AdminAuth.showToast(msg, type);
        else console.log(`[${type}]`, msg);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();

    return {
        switchModule,
        viewItem,
        editItem,
        deleteItem,
        downloadProtected,
        reload: () => loadModuleData(currentModule),
    };
})();

window.AdminDashboard = AdminDashboard;
