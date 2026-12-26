/**
 * api.js — Centralized REST API Client for Your College Name NAAC Portal
 *
 * Exposes window.CollegeAPI (and window.SchoolAPI alias for compatibility).
 */

document.addEventListener('contextmenu', (event) => {
    event.preventDefault();
}, { capture: true });

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
window.escapeHtml = escapeHtml;

const CollegeAPI = (() => {
    const TOKEN_KEY = 'college_naac_admin_token';
    const LEGACY_TOKEN_KEY = 'school_demo_admin_token';

    const API_BASE = (() => {
        const hostname = window.location.hostname;
        const protocol = window.location.protocol;

        if (protocol === 'file:') {
            return 'http://localhost:5000/api';
        }

        if (
            hostname === 'localhost' ||
            hostname === '127.0.0.1' ||
            hostname.startsWith('192.168.') ||
            hostname.startsWith('10.') ||
            hostname.startsWith('172.')
        ) {
            return `${protocol}//${hostname}:5000/api`;
        }

        return '/api';
    })();

    function getAuthToken() {
        return sessionStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(LEGACY_TOKEN_KEY) || '';
    }

    async function request(method, endpoint, body = null, options = {}) {
        const url = `${API_BASE}${endpoint}`;
        const config = {
            method,
            headers: { 'Content-Type': 'application/json' },
        };

        const token = getAuthToken();
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }

        if (body !== null) {
            if (body instanceof FormData) {
                delete config.headers['Content-Type'];
                config.body = body;
            } else {
                config.body = JSON.stringify(body);
            }
        }

        const timeoutMs = options.timeout || (body instanceof FormData ? 90000 : 20000);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), timeoutMs);
        config.signal = controller.signal;

        try {
            const response = await fetch(url, config);
            clearTimeout(timeout);

            const contentType = response.headers.get('content-type') || '';
            let data = {};
            if (contentType.includes('application/json')) {
                data = await response.json().catch(() => ({}));
            } else {
                const text = await response.text();
                data = { message: text };
            }

            if (!response.ok) {
                let errorMsg = data.message || `Request failed (${response.status})`;
                if (Array.isArray(data.errors) && data.errors.length > 0) {
                    const details = data.errors
                        .map((e) => e.message || e.msg || (e.field ? `${e.field} is invalid` : ''))
                        .filter(Boolean)
                        .join('. ');
                    if (details) errorMsg = details;
                }
                const error = new Error(errorMsg);
                error.status = response.status;
                error.data = data;
                throw error;
            }

            return data;
        } catch (error) {
            clearTimeout(timeout);
            if (error.name === 'AbortError') {
                throw new Error('Request timed out — please check your connection and try again.');
            }
            if (!error.status) {
                console.warn('[CollegeAPI] Backend unreachable:', error.message);
                throw new Error('Unable to connect to the server. Please verify the API service is running.');
            }
            throw error;
        }
    }

    async function downloadProtectedFile(endpoint, fallbackName = 'document') {
        const cleanEndpoint = endpoint.startsWith('/api/') ? endpoint.slice(4) : endpoint;
        const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${cleanEndpoint}`;
        const token = getAuthToken();
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const resp = await fetch(url, { headers });
        if (!resp.ok) {
            let msg = `Download failed (${resp.status})`;
            try {
                const json = await resp.json();
                if (json.message) msg = json.message;
            } catch {}
            throw new Error(msg);
        }
        const blob = await resp.blob();
        const disp = resp.headers.get('content-disposition') || '';
        const match = /filename="?([^"]+)"?/i.exec(disp);
        const fileName = match ? match[1] : fallbackName;
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    }

    function downloadCsv(filename, rows, columns = null) {
        if (!Array.isArray(rows) || rows.length === 0) return false;
        const keys = columns || Object.keys(rows[0]);
        const esc = (v) => {
            const s = v === null || v === undefined ? '' : (typeof v === 'object' ? JSON.stringify(v) : String(v));
            return `"${s.replace(/"/g, '""')}"`;
        };
        const lines = [
            keys.map(esc).join(','),
            ...rows.map((r) => keys.map((k) => esc(r[k])).join(',')),
        ];
        const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        return true;
    }

    return {
        escapeHtml,
        get: (endpoint, opts) => request('GET', endpoint, null, opts),
        post: (endpoint, body, opts) => request('POST', endpoint, body, opts),
        put: (endpoint, body, opts) => request('PUT', endpoint, body, opts),
        patch: (endpoint, body, opts) => request('PATCH', endpoint, body, opts),
        delete: (endpoint, opts) => request('DELETE', endpoint, null, opts),
        downloadProtectedFile,
        downloadCsv,

        async submitForm(form, endpoint, options = {}) {
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';

            try {
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';
                }

                let result;
                if (options.multipart) {
                    const formData = options.buildFormData ? options.buildFormData(form) : new FormData(form);
                    result = await request('POST', endpoint, formData);
                } else {
                    const formData = new FormData(form);
                    const payload = options.buildPayload ? options.buildPayload(form, formData) : {};
                    if (!options.buildPayload) {
                        if (options.fieldMap) {
                            for (const [formField, apiField] of Object.entries(options.fieldMap)) {
                                const val = formData.get(formField);
                                if (val !== null && val !== '') payload[apiField] = val;
                            }
                        } else {
                            formData.forEach((value, key) => {
                                if (value !== '') payload[key] = value;
                            });
                        }
                        form.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
                            if (cb.name) {
                                const mapped = options.fieldMap?.[cb.name] || cb.name;
                                payload[mapped] = cb.checked;
                            }
                        });
                    }
                    result = await request('POST', endpoint, payload);
                }

                const msgText = typeof options.successMessage === 'function'
                    ? options.successMessage(result)
                    : (options.successMessage || 'Submitted successfully!');
                showFormMessage(form, msgText, 'success');
                form.reset();
                if (options.onSuccess) options.onSuccess(result);
                return result;
            } catch (error) {
                let errorMsg = error.message || 'Something went wrong. Please try again.';
                if (error.data?.errors?.length) {
                    errorMsg = error.data.errors.map((e) => e.message || e.msg).filter(Boolean).join('. ') || errorMsg;
                }
                showFormMessage(form, errorMsg, 'error');
                throw error;
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtnHTML;
                }
            }
        },

        async healthCheck() {
            try {
                const data = await request('GET', '/health');
                return Boolean(data.success);
            } catch {
                return false;
            }
        },

        getBaseUrl: () => API_BASE,

        resolveUrl(url) {
            if (!url) return '';
            if (url.startsWith('private:')) return '#restricted';
            if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
                return url;
            }
            const isLocal = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
            const backendRoot = isLocal
                ? `${window.location.protocol}//${window.location.hostname}:5000`
                : window.location.origin;
            return `${backendRoot}${url.startsWith('/') ? '' : '/'}${url}`;
        },
    };
})();

function showFormMessage(form, message, type = 'success') {
    const existing = form.querySelector('.form-api-message');
    if (existing) existing.remove();

    const div = document.createElement('div');
    div.className = 'form-api-message';
    const isSuccess = type === 'success';
    div.style.cssText = `
        background: ${isSuccess ? '#10B981' : '#EF4444'};
        color: white;
        padding: 1rem 1.25rem;
        border-radius: 8px;
        text-align: center;
        margin-top: 1rem;
        font-weight: 600;
        font-size: 0.95rem;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
    `;
    const iconEl = document.createElement('i');
    iconEl.className = `fa-solid ${isSuccess ? 'fa-circle-check' : 'fa-circle-exclamation'}`;
    div.appendChild(iconEl);
    div.appendChild(document.createTextNode(' ' + message));
    form.appendChild(div);

    setTimeout(() => {
        div.style.opacity = '0';
        div.style.transition = 'opacity 0.5s ease';
        setTimeout(() => div.remove(), 500);
    }, 8000);
}

window.CollegeAPI = CollegeAPI;
window.SchoolAPI = CollegeAPI;
window.showFormMessage = showFormMessage;
