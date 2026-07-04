/* notifications.js — Notification panel module */

const Notifications = (() => {
    const { $, escapeHTML, timeAgo, generateId, on } = Utils;

    function render() {
        const user = Data.getCurrentUser();
        if (!user) return;

        const list = $('#notification-list');
        if (!list) return;

        const notifs = Data.getNotifications(user.id);

        if (!notifs.length) {
            list.innerHTML = `<div class="empty-state"><p>No notifications yet</p></div>`;
            return;
        }

        list.innerHTML = notifs.map(n => `
            <div class="activity-item ${n.read ? '' : 'unread'}" data-id="${escapeHTML(n.id)}">
                <span class="notif-icon">${n.icon || '🔔'}</span>
                <div class="notif-body">
                    <p class="notif-text">${escapeHTML(n.text)}</p>
                    <span class="notif-time">${timeAgo(n.createdAt)}</span>
                </div>
            </div>
        `).join('');

        list.querySelectorAll('.activity-item').forEach(item => {
            item.addEventListener('click', () => {
                const id = item.dataset.id;
                Data.markNotifRead(id);
                item.classList.remove('unread');
                updateBadge();
            });
        });
    }

    function updateBadge() {
        const user = Data.getCurrentUser();
        const badge = $('#notification-badge');
        if (!badge || !user) return;

        const unread = Data.getNotifications(user.id).filter(n => !n.read).length;
        badge.textContent = unread;
        badge.classList.toggle('hidden', unread === 0);
    }

    function notify(userId, text, type = 'info', icon = '🔔') {
        Data.addNotification({
            id: generateId(),
            userId,
            text,
            type,
            icon,
            read: false,
            createdAt: new Date().toISOString()
        });

        const user = Data.getCurrentUser();
        if (user && user.id === userId) {
            render();
            updateBadge();
        }
    }

    function togglePanel() {
        const panel = $('#notification-panel');
        if (!panel) return;
        const isHidden = panel.classList.contains('hidden');
        panel.classList.toggle('hidden');
        if (isHidden) render();
    }

    function init() {
        const btn = $('#notification-btn');
        if (btn) {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                togglePanel();
            });
        }

        const markAllBtn = $('#mark-all-read');
        if (markAllBtn) {
            markAllBtn.addEventListener('click', () => {
                const user = Data.getCurrentUser();
                if (user) {
                    Data.markAllRead(user.id);
                    render();
                    updateBadge();
                }
            });
        }

        document.addEventListener('click', (e) => {
            const panel = $('#notification-panel');
            if (!panel || panel.classList.contains('hidden')) return;
            if (!panel.contains(e.target) && !e.target.closest('#notification-btn')) {
                panel.classList.add('hidden');
            }
        });

        on('auth:login', () => {
            render();
            updateBadge();
        });

        updateBadge();
    }

    return { init, render, notify, updateBadge };
})();
