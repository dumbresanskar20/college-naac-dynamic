/**
 * admin-auth.js — Role-Based JWT Authentication & Session Management
 */
const AdminAuth = (() => {
    const TOKEN_KEY = 'college_naac_admin_token';
    const USER_KEY = 'college_naac_admin_user';
    const LEGACY_TOKEN_KEY = 'school_demo_admin_token';
    const LEGACY_USER_KEY = 'school_demo_admin_user';
    let currentUser = null;

    function isAdminDashboard() {
        const p = window.location.pathname.toLowerCase();
        return p.endsWith('admin.html') || p.endsWith('/admin') || p.endsWith('/admin/');
    }

    function createLoginModal() {
        if (document.getElementById('adminLoginModal')) return;

        const modal = document.createElement('div');
        modal.id = 'adminLoginModal';
        modal.className = 'admin-modal-overlay';
        modal.innerHTML = `
            <div class="admin-modal">
                <button class="admin-modal-close" id="adminModalClose" aria-label="Close">
                    <i class="fa-solid fa-xmark"></i>
                </button>
                <div class="admin-modal-header">
                    <div class="admin-modal-icon">
                        <i class="fa-solid fa-user-shield"></i>
                    </div>
                    <h2>College Admin Login</h2>
                    <p>Your College Name — NAAC &amp; IQAC Portal</p>
                </div>
                <form id="adminLoginForm" class="admin-login-form">
                    <div class="admin-form-group">
                        <label for="adminEmail"><i class="fa-solid fa-envelope"></i> Email Address</label>
                        <input type="email" id="adminEmail" name="email" placeholder="Enter institutional email" required autocomplete="email">
                    </div>
                    <div class="admin-form-group">
                        <label for="adminPassword"><i class="fa-solid fa-lock"></i> Password</label>
                        <div class="admin-password-wrapper">
                            <input type="password" id="adminPassword" name="password" placeholder="Enter your password" required autocomplete="current-password">
                            <button type="button" class="admin-password-toggle" id="adminPasswordToggle" aria-label="Toggle password visibility">
                                <i class="fa-solid fa-eye"></i>
                            </button>
                        </div>
                    </div>
                    <div id="adminLoginError" class="admin-login-error" style="display:none;"></div>
                    <button type="submit" class="admin-login-submit" id="adminLoginSubmit">
                        <i class="fa-solid fa-right-to-bracket"></i> Sign In
                    </button>
                </form>
                <div class="admin-modal-footer">
                    <p><i class="fa-solid fa-shield-halved"></i> Role-Based Protected Administration</p>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        bindModalEvents();
    }

    function createProfileModal() {
        if (document.getElementById('adminProfileModal')) return;

        const modal = document.createElement('div');
        modal.id = 'adminProfileModal';
        modal.className = 'admin-modal-overlay';
        modal.innerHTML = `
            <div class="admin-modal admin-profile-modal" role="dialog" aria-modal="true" aria-labelledby="adminProfileTitle">
                <button type="button" class="admin-modal-close" id="adminProfileModalClose" aria-label="Close">
                    <i class="fa-solid fa-xmark"></i>
                </button>
                <div class="admin-modal-header">
                    <div class="admin-modal-icon"><i class="fa-solid fa-user-gear"></i></div>
                    <h2 id="adminProfileTitle">Profile &amp; Settings</h2>
                    <p>Update your portal account details</p>
                </div>
                <form id="adminProfileForm" class="admin-login-form">
                    <div class="admin-form-group">
                        <label for="adminProfileName"><i class="fa-solid fa-user"></i> Display Name</label>
                        <input type="text" id="adminProfileName" name="name" maxlength="255" autocomplete="name" required>
                    </div>
                    <div class="admin-form-group">
                        <label for="adminProfileEmail"><i class="fa-solid fa-envelope"></i> Login Email</label>
                        <input type="email" id="adminProfileEmail" name="email" maxlength="191" autocomplete="email" required>
                    </div>
                    <p class="admin-profile-help">Current password is required to change your email or password.</p>
                    <div class="admin-form-group">
                        <label for="adminCurrentPassword"><i class="fa-solid fa-key"></i> Current Password</label>
                        <input type="password" id="adminCurrentPassword" name="currentPassword" autocomplete="current-password">
                    </div>
                    <div class="admin-form-group">
                        <label for="adminNewPassword"><i class="fa-solid fa-lock"></i> New Password</label>
                        <input type="password" id="adminNewPassword" name="newPassword" minlength="8" maxlength="72" autocomplete="new-password">
                    </div>
                    <div class="admin-form-group">
                        <label for="adminConfirmPassword"><i class="fa-solid fa-shield-halved"></i> Confirm New Password</label>
                        <input type="password" id="adminConfirmPassword" name="confirmPassword" minlength="8" maxlength="72" autocomplete="new-password">
                    </div>
                    <div id="adminProfileError" class="admin-login-error" style="display:none;"></div>
                    <button type="submit" class="admin-login-submit" id="adminProfileSubmit">
                        <i class="fa-solid fa-floppy-disk"></i> Save Changes
                    </button>
                </form>
            </div>
        `;
        document.body.appendChild(modal);

        document.getElementById('adminProfileModalClose').addEventListener('click', hideProfileModal);
        modal.addEventListener('click', (e) => { if (e.target === modal) hideProfileModal(); });
        document.getElementById('adminProfileForm').addEventListener('submit', handleProfileUpdate);
    }

    function showProfileError(msg) {
        const el = document.getElementById('adminProfileError');
        if (!el) return;
        el.innerHTML = '';
        const i = document.createElement('i');
        i.className = 'fa-solid fa-circle-exclamation';
        el.appendChild(i);
        el.appendChild(document.createTextNode(' ' + msg));
        el.style.display = 'flex';
    }

    function showProfileModal() {
        if (!currentUser) return;
        createProfileModal();
        const modal = document.getElementById('adminProfileModal');
        document.getElementById('adminProfileName').value = currentUser.name || currentUser.displayName || '';
        document.getElementById('adminProfileEmail').value = currentUser.email || '';
        document.getElementById('adminCurrentPassword').value = '';
        document.getElementById('adminNewPassword').value = '';
        document.getElementById('adminConfirmPassword').value = '';
        document.getElementById('adminProfileError').style.display = 'none';
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function hideProfileModal() {
        const modal = document.getElementById('adminProfileModal');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    async function handleProfileUpdate(e) {
        e.preventDefault();
        const name = document.getElementById('adminProfileName').value.trim();
        const email = document.getElementById('adminProfileEmail').value.trim();
        const currentPassword = document.getElementById('adminCurrentPassword').value;
        const newPassword = document.getElementById('adminNewPassword').value;
        const confirmPassword = document.getElementById('adminConfirmPassword').value;

        if (!name || !email) {
            showProfileError('Display name and email are required.');
            return;
        }
        if (newPassword && newPassword !== confirmPassword) {
            showProfileError('New password and confirmation do not match.');
            return;
        }
        const nameChanged = name !== (currentUser.name || currentUser.displayName || '');
        const emailChanged = email.toLowerCase() !== (currentUser.email || '').toLowerCase();
        if (!nameChanged && !emailChanged && !newPassword) {
            showProfileError('No profile changes were made.');
            return;
        }
        if ((emailChanged || newPassword) && !currentPassword) {
            showProfileError('Current password is required to change email or password.');
            return;
        }

        const payload = {};
        if (nameChanged) payload.name = name;
        if (emailChanged) payload.email = email;
        if (emailChanged || newPassword) payload.currentPassword = currentPassword;
        if (newPassword) payload.newPassword = newPassword;

        const submitBtn = document.getElementById('adminProfileSubmit');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

        try {
            const response = await CollegeAPI.patch('/auth/me', payload);
            const updatedUser = response.data?.user;
            const token = response.data?.token;
            if (!updatedUser || !token) throw new Error('Invalid profile update response.');

            saveSession(token, updatedUser);
            hideProfileModal();
            updateTopBar(true);
            showToast('Profile updated successfully', 'success');
        } catch (err) {
            showProfileError(err.message || 'Unable to update profile.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Changes';
        }
    }

    function saveSession(token, user) {
        const normalized = {
            id: user.id || user.uid,
            email: user.email,
            name: user.name || user.displayName || 'Portal Admin',
            displayName: user.name || user.displayName || 'Portal Admin',
            role: user.role || 'super_admin',
            designation: user.designation || '',
            departmentId: user.departmentId || null,
            permissions: Array.isArray(user.permissions) ? user.permissions : [],
            isAdmin: true,
        };
        currentUser = normalized;
        sessionStorage.setItem(TOKEN_KEY, token);
        sessionStorage.setItem(LEGACY_TOKEN_KEY, token);
        sessionStorage.setItem(USER_KEY, JSON.stringify(normalized));
        sessionStorage.setItem(LEGACY_USER_KEY, JSON.stringify(normalized));
    }

    function clearSession() {
        sessionStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(LEGACY_TOKEN_KEY);
        sessionStorage.removeItem(USER_KEY);
        sessionStorage.removeItem(LEGACY_USER_KEY);
        currentUser = null;
    }

    function bindModalEvents() {
        const modal = document.getElementById('adminLoginModal');
        const closeBtn = document.getElementById('adminModalClose');
        const form = document.getElementById('adminLoginForm');
        const toggle = document.getElementById('adminPasswordToggle');

        closeBtn.addEventListener('click', hideModal);
        modal.addEventListener('click', (e) => { if (e.target === modal) hideModal(); });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.classList.contains('active')) hideModal();
        });
        toggle.addEventListener('click', () => {
            const input = document.getElementById('adminPassword');
            const icon = toggle.querySelector('i');
            if (input.type === 'password') {
                input.type = 'text';
                icon.className = 'fa-solid fa-eye-slash';
            } else {
                input.type = 'password';
                icon.className = 'fa-solid fa-eye';
            }
        });
        form.addEventListener('submit', handleLogin);
    }

    function showModal() {
        createLoginModal();
        const modal = document.getElementById('adminLoginModal');
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        setTimeout(() => document.getElementById('adminEmail')?.focus(), 200);
    }

    function hideModal() {
        const modal = document.getElementById('adminLoginModal');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
            document.getElementById('adminLoginForm')?.reset();
            clearError();
        }
    }

    function showError(msg) {
        const el = document.getElementById('adminLoginError');
        if (!el) return;
        el.innerHTML = '';
        const icon = document.createElement('i');
        icon.className = 'fa-solid fa-circle-exclamation';
        el.appendChild(icon);
        el.appendChild(document.createTextNode(' ' + msg));
        el.style.display = 'flex';
    }

    function clearError() {
        const el = document.getElementById('adminLoginError');
        if (el) {
            el.style.display = 'none';
            el.textContent = '';
        }
    }

    async function handleLogin(e) {
        e.preventDefault();
        clearError();
        const email = document.getElementById('adminEmail').value.trim();
        const password = document.getElementById('adminPassword').value;
        const submitBtn = document.getElementById('adminLoginSubmit');

        if (!email || !password) {
            showError('Please enter both email and password.');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in...';

        try {
            const response = await CollegeAPI.post('/auth/login', { email, password });
            const token = response.data?.token;
            const user = response.data?.user;
            if (!token || !user) throw new Error('Invalid login response from server.');

            saveSession(token, user);
            hideModal();
            updateTopBar(true);
            showToast(`Welcome, ${user.name}!`, 'success');

            if (isAdminDashboard()) {
                window.location.reload();
            } else {
                window.location.href = 'admin.html';
            }
        } catch (err) {
            showError(err.message || 'Invalid email or password.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Sign In';
        }
    }

    function handleLogout() {
        clearSession();
        updateTopBar(false);
        showToast('Signed out successfully', 'info');
        if (isAdminDashboard()) {
            window.location.href = 'index.html';
        }
    }

    function updateTopBar(isLoggedIn) {
        document.querySelectorAll('.admin-login-btn').forEach((btn) => {
            btn.parentElement?.querySelector('#quickLogoutBtn')?.remove();

            if (isLoggedIn && currentUser) {
                const displayName = currentUser.displayName || currentUser.name || 'Admin';
                btn.innerHTML = '<i class="fa-solid fa-gauge-high"></i>';
                btn.appendChild(document.createTextNode(` ${displayName}`));
                btn.classList.add('admin-logged-in');
                btn.href = isAdminDashboard() ? '#' : 'admin.html';

                const newBtn = btn.cloneNode(true);
                newBtn.removeAttribute('data-admin-auth-bound');
                btn.parentNode.replaceChild(newBtn, btn);
                bindAdminButton(newBtn);

                const logoutBtn = document.createElement('button');
                logoutBtn.id = 'quickLogoutBtn';
                logoutBtn.title = 'Sign Out';
                logoutBtn.style.cssText = 'color:#fff;background:#dc2626;border:none;padding:4px 8px;border-radius:6px;cursor:pointer;margin-left:6px;font-size:0.75rem;';
                logoutBtn.innerHTML = '<i class="fa-solid fa-right-from-bracket"></i>';
                logoutBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleLogout();
                });
                newBtn.parentNode.insertBefore(logoutBtn, newBtn.nextSibling);
            } else {
                btn.innerHTML = '<i class="fa-solid fa-user-lock"></i> Admin Login';
                btn.classList.remove('admin-logged-in');
                btn.href = '#';

                const newBtn = btn.cloneNode(true);
                newBtn.removeAttribute('data-admin-auth-bound');
                btn.parentNode.replaceChild(newBtn, btn);
                bindAdminButton(newBtn);
            }
        });
    }

    function bindAdminButton(btn) {
        if (btn.dataset.adminAuthBound === 'true') return;
        btn.dataset.adminAuthBound = 'true';
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (currentUser) {
                if (isAdminDashboard()) toggleAdminDropdown(btn);
                else window.location.href = 'admin.html';
            } else {
                showModal();
            }
        });
    }

    function toggleAdminDropdown(btn) {
        const existing = document.querySelector('.admin-dropdown-menu');
        if (existing) { existing.remove(); return; }

        const dropdown = document.createElement('div');
        dropdown.className = 'admin-dropdown-menu';
        dropdown.innerHTML = `
            <div class="admin-dropdown-item admin-dropdown-info">
                <i class="fa-solid fa-circle-user"></i>
                <div>
                    <strong class="admin-dropdown-name"></strong>
                    <small class="admin-dropdown-email"></small>
                    <div class="admin-dropdown-role" style="font-size:0.7rem;color:#64748b;text-transform:uppercase;margin-top:2px;"></div>
                </div>
            </div>
            <div class="admin-dropdown-divider"></div>
            <button type="button" class="admin-dropdown-item" id="adminProfileSettingsBtn">
                <i class="fa-solid fa-user-gear"></i> Profile &amp; Settings
            </button>
            <a href="index.html" class="admin-dropdown-item">
                <i class="fa-solid fa-globe"></i> View Public Portal
            </a>
            <div class="admin-dropdown-divider"></div>
            <button type="button" class="admin-dropdown-item admin-dropdown-logout" id="adminLogoutBtn">
                <i class="fa-solid fa-right-from-bracket"></i> Sign Out
            </button>
        `;
        dropdown.querySelector('.admin-dropdown-name').textContent = currentUser?.displayName || 'Admin';
        dropdown.querySelector('.admin-dropdown-email').textContent = currentUser?.email || '';
        dropdown.querySelector('.admin-dropdown-role').textContent = String(currentUser?.role || '').replace(/_/g, ' ');
        btn.parentElement.style.position = 'relative';
        btn.parentElement.appendChild(dropdown);
        requestAnimationFrame(() => dropdown.classList.add('active'));

        dropdown.querySelector('#adminProfileSettingsBtn').addEventListener('click', (ev) => {
            ev.stopPropagation();
            dropdown.remove();
            showProfileModal();
        });
        dropdown.querySelector('#adminLogoutBtn').addEventListener('click', (ev) => {
            ev.stopPropagation();
            dropdown.remove();
            handleLogout();
        });

        const close = (ev) => {
            if (!dropdown.contains(ev.target) && ev.target !== btn) {
                dropdown.remove();
                document.removeEventListener('click', close);
            }
        };
        setTimeout(() => document.addEventListener('click', close), 10);
    }

    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `admin-toast admin-toast-${type}`;
        const icon = document.createElement('i');
        icon.className = `fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-info'}`;
        toast.appendChild(icon);
        toast.appendChild(document.createTextNode(' ' + message));
        document.body.appendChild(toast);
        requestAnimationFrame(() => toast.classList.add('active'));
        setTimeout(() => {
            toast.classList.remove('active');
            setTimeout(() => toast.remove(), 400);
        }, 3000);
    }

    function hasPermission(perm) {
        if (!currentUser) return false;
        const r = String(currentUser.role || '').toLowerCase();
        if (r === 'super_admin' || r === 'admin') return true;
        return Array.isArray(currentUser.permissions) && currentUser.permissions.includes(perm);
    }

    function checkExistingSession() {
        const token = sessionStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(LEGACY_TOKEN_KEY);
        const raw = sessionStorage.getItem(USER_KEY) || sessionStorage.getItem(LEGACY_USER_KEY);
        if (token && raw) {
            try {
                currentUser = JSON.parse(raw);
                updateTopBar(true);
            } catch {
                clearSession();
            }
        }
    }

    function init() {
        checkExistingSession();
        document.querySelectorAll('.admin-login-btn').forEach(bindAdminButton);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();

    return {
        login: showModal,
        logout: handleLogout,
        isLoggedIn: () => !!currentUser,
        getUser: () => currentUser,
        getToken: () => sessionStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(LEGACY_TOKEN_KEY),
        hasPermission,
        showToast,
    };
})();

window.AdminAuth = AdminAuth;
