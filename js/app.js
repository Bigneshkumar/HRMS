/* app.js — Main router & application initializer */

const App = (() => {
    let currentUser = null;

    const ROUTES = {
        '#/dashboard':  { title: 'Dashboard',        icon: 'dashboard',  render: () => Dashboard.render(),                  admin: false },
        '#/profile':    { title: 'My Profile',        icon: 'profile',    render: () => Employees.renderProfile(currentUser.id), admin: false },
        '#/employees':  { title: 'Employees',         icon: 'employees',  render: () => Employees.renderDirectory(),         admin: true },
        '#/attendance': { title: 'Attendance',         icon: 'attendance', render: () => Attendance.render(),                 admin: false },
        '#/leave':      { title: 'Leave',              icon: 'leave',      render: () => Leave.render(),                      admin: false },
        '#/payroll':    { title: 'Payroll',             icon: 'payroll',    render: () => Payroll.render(),                    admin: false },
        '#/analytics':  { title: 'Analytics',          icon: 'analytics',  render: () => Analytics.render(),                  admin: true }
    };

    function getNavItems() {
        if (!currentUser) return [];
        const isAdmin = currentUser.role === 'admin';
        const pendingCount = isAdmin ? Data.getPendingLeaves().length : 0;

        const items = [
            { hash: '#/dashboard', icon: 'dashboard', label: 'Dashboard' }
        ];

        if (isAdmin) {
            items.push({ hash: '#/employees', icon: 'employees', label: 'Employees' });
        } else {
            items.push({ hash: '#/profile', icon: 'profile', label: 'My Profile' });
        }

        items.push({ hash: '#/attendance', icon: 'attendance', label: 'Attendance' });
        items.push({
            hash: '#/leave', icon: 'leave',
            label: isAdmin ? 'Leave Management' : 'Leave',
            badge: isAdmin && pendingCount > 0 ? pendingCount : null
        });
        items.push({ hash: '#/payroll', icon: 'payroll', label: 'Payroll' });

        if (isAdmin) {
            items.push({ hash: '#/analytics', icon: 'analytics', label: 'Analytics' });
        }

        return items;
    }

    function renderSidebar() {
        const nav = Utils.$('#sidebar-nav');
        const userEl = Utils.$('#sidebar-user');
        if (!nav || !currentUser) return;

        const items = getNavItems();
        const hash = location.hash || '#/dashboard';

        nav.innerHTML = items.map(item => `
            <a href="${item.hash}" class="nav-item ${item.hash === hash ? 'active' : ''}" data-route="${item.hash}">
                <span class="nav-icon">${Utils.Icons[item.icon] || ''}</span>
                <span class="nav-label">${item.label}</span>
                ${item.badge ? `<span class="nav-badge">${item.badge}</span>` : ''}
            </a>
        `).join('');

        if (userEl) {
            const initials = currentUser.name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
            userEl.innerHTML = `
                <div class="sidebar-avatar">${initials}</div>
                <div class="sidebar-user-info">
                    <span class="sidebar-user-name">${Utils.escapeHTML(currentUser.name)}</span>
                    <span class="badge ${currentUser.role === 'admin' ? 'badge-violet' : 'badge-info'}">${currentUser.role}</span>
                </div>
            `;
        }
    }

    function updateActiveNav(hash) {
        Utils.$$('.nav-item').forEach(el => {
            el.classList.toggle('active', el.dataset.route === hash);
        });
    }

    function navigate(hash) {
        if (!hash || !currentUser) hash = '#/dashboard';

        // Handle employee profile routes: #/employees/:id
        const profileMatch = hash.match(/^#\/employees\/(.+)$/);
        if (profileMatch) {
            const empId = profileMatch[1];
            if (currentUser.role !== 'admin') {
                location.hash = '#/dashboard';
                return;
            }
            Utils.$('#breadcrumb-current').textContent = 'Employee Profile';
            updateActiveNav('#/employees');
            Employees.renderProfile(empId);
            return;
        }

        const route = ROUTES[hash];
        if (!route) {
            location.hash = '#/dashboard';
            return;
        }

        // Admin-only guard
        if (route.admin && currentUser.role !== 'admin') {
            location.hash = '#/dashboard';
            return;
        }

        const breadcrumb = Utils.$('#breadcrumb-current');
        if (breadcrumb) breadcrumb.textContent = route.title;

        updateActiveNav(hash);
        route.render();
    }

    function setupRouter() {
        window.addEventListener('hashchange', () => navigate(location.hash));
        navigate(location.hash || '#/dashboard');
    }

    function setupThemeToggle() {
        const btn = Utils.$('#theme-toggle');
        if (!btn) return;

        btn.addEventListener('click', () => {
            const current = Data.getTheme();
            const next = current === 'dark' ? 'light' : 'dark';
            Data.setTheme(next);
            document.documentElement.dataset.theme = next;
        });
    }

    function setupLogout() {
        const btn = Utils.$('#logout-btn');
        if (!btn) return;
        btn.addEventListener('click', () => {
            Data.clearSession();
            location.reload();
        });
    }

    function setupMobileMenu() {
        const menuBtn = Utils.$('#mobile-menu-btn');
        const sidebar = Utils.$('#sidebar');
        const overlay = Utils.$('#sidebar-overlay');
        if (!menuBtn || !sidebar) return;

        const toggle = () => {
            sidebar.classList.toggle('open');
            if (overlay) overlay.classList.toggle('hidden');
        };

        menuBtn.addEventListener('click', toggle);
        if (overlay) overlay.addEventListener('click', toggle);
    }

    function setupGlobalSearch() {
        const input = Utils.$('#global-search');
        if (!input) return;

        input.addEventListener('input', Utils.debounce((e) => {
            const query = e.target.value.trim().toLowerCase();
            if (query.length < 2) return;

            const employees = Data.getAllStaff();
            const match = employees.find(emp =>
                emp.name.toLowerCase().includes(query) ||
                emp.id.toLowerCase().includes(query) ||
                emp.email.toLowerCase().includes(query)
            );

            if (match) {
                input.value = '';
                location.hash = `#/employees/${match.id}`;
            }
        }, 400));

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const query = input.value.trim().toLowerCase();
                if (!query) return;
                const employees = Data.getAllStaff();
                const match = employees.find(emp =>
                    emp.name.toLowerCase().includes(query) ||
                    emp.id.toLowerCase().includes(query)
                );
                if (match) {
                    input.value = '';
                    location.hash = `#/employees/${match.id}`;
                }
            }
        });
    }

    function setupNotificationPanel() {
        const btn = Utils.$('#notification-btn');
        const panel = Utils.$('#notification-panel');
        const badge = Utils.$('#notification-badge');
        const markAllBtn = Utils.$('#mark-all-read');
        if (!btn || !panel) return;

        function updateBadge() {
            if (!currentUser || !badge) return;
            const notifs = Data.getNotifications(currentUser.id);
            const unread = notifs.filter(n => !n.read).length;
            badge.textContent = unread;
            badge.classList.toggle('hidden', unread === 0);
        }

        function renderNotifList() {
            const list = Utils.$('#notification-list');
            if (!list || !currentUser) return;
            const notifs = Data.getNotifications(currentUser.id);

            if (notifs.length === 0) {
                list.innerHTML = '<div class="empty-state" style="padding:2rem"><p>No notifications</p></div>';
                return;
            }

            list.innerHTML = notifs.map(n => `
                <div class="notification-item ${n.read ? '' : 'unread'}" data-id="${n.id}">
                    <span class="notification-icon">${n.icon || '🔔'}</span>
                    <div class="notification-body">
                        <p>${Utils.escapeHTML(n.text)}</p>
                        <span class="notification-time">${Utils.timeAgo(n.createdAt)}</span>
                    </div>
                </div>
            `).join('');

            list.querySelectorAll('.notification-item').forEach(item => {
                item.addEventListener('click', () => {
                    Data.markNotifRead(item.dataset.id);
                    item.classList.remove('unread');
                    updateBadge();
                });
            });
        }

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            panel.classList.toggle('hidden');
            if (!panel.classList.contains('hidden')) renderNotifList();
        });

        if (markAllBtn) {
            markAllBtn.addEventListener('click', () => {
                if (currentUser) {
                    Data.markAllRead(currentUser.id);
                    renderNotifList();
                    updateBadge();
                }
            });
        }

        document.addEventListener('click', (e) => {
            if (!panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) {
                panel.classList.add('hidden');
            }
        });

        updateBadge();
    }

    function showApp() {
        Utils.$('#auth-container')?.classList.add('hidden');
        const app = Utils.$('#app-container');
        if (app) app.classList.remove('hidden');

        currentUser = Data.getCurrentUser();
        renderSidebar();
        setupRouter();
        setupThemeToggle();
        setupLogout();
        setupMobileMenu();
        setupGlobalSearch();
        setupNotificationPanel();
    }

    function showAuth() {
        Utils.$('#app-container')?.classList.add('hidden');
        const auth = Utils.$('#auth-container');
        if (auth) auth.classList.remove('hidden');
        Auth.renderLogin();
    }

    function hideLoadingScreen() {
        const screen = Utils.$('#loading-screen');
        if (!screen) return;
        setTimeout(() => {
            screen.classList.add('fade-out');
            setTimeout(() => screen.remove(), 500);
        }, 1500);
    }

    function init() {
        Data.seed();

        // Apply saved theme
        const theme = Data.getTheme();
        document.documentElement.dataset.theme = theme;

        // Check session
        const user = Data.getCurrentUser();
        if (user) {
            showApp();
        } else {
            showAuth();
        }

        hideLoadingScreen();

        // Listen for login event from Auth module
        Utils.on('auth:login', () => {
            showApp();
        });
    }

    document.addEventListener('DOMContentLoaded', init);

    return { init, navigate };
})();
