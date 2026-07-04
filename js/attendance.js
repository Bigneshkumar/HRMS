/* attendance.js — Attendance tracking module */

const Attendance = (() => {
    let activeTab = 'daily';
    let selectedUserId = null;
    let weekOffset = 0;
    let calMonth = new Date().getMonth();
    let calYear = new Date().getFullYear();

    function getUser() {
        return Data.getCurrentUser();
    }

    function isAdmin() {
        return getUser()?.role === 'admin';
    }

    function targetUserId() {
        return selectedUserId || getUser()?.id;
    }

    function render() {
        const user = getUser();
        if (!user) return;
        selectedUserId = selectedUserId || user.id;

        const html = `
            <div class="page-header">
                <div>
                    <h1 class="page-title">Attendance</h1>
                    <p class="page-subtitle">Track and review attendance records</p>
                </div>
                ${isAdmin() ? `
                    <div class="form-group" style="margin:0;min-width:200px">
                        <select class="form-select" id="att-emp-select">
                            ${Data.getAllStaff().map(e => `
                                <option value="${Utils.escapeHTML(e.id)}" ${e.id === selectedUserId ? 'selected' : ''}>
                                    ${Utils.escapeHTML(e.name)} (${Utils.escapeHTML(e.id)})
                                </option>
                            `).join('')}
                        </select>
                    </div>
                ` : ''}
            </div>

            <div class="tabs" id="att-tabs">
                <button class="tab ${activeTab === 'daily' ? 'active' : ''}" data-tab="daily">Daily</button>
                <button class="tab ${activeTab === 'weekly' ? 'active' : ''}" data-tab="weekly">Weekly</button>
                <button class="tab ${activeTab === 'monthly' ? 'active' : ''}" data-tab="monthly">Monthly</button>
                <button class="tab ${activeTab === 'heatmap' ? 'active' : ''}" data-tab="heatmap">Heatmap</button>
            </div>

            <div id="att-content"></div>
        `;

        Utils.setContent('#main-content', html);

        setTimeout(() => {
            bindTabs();
            renderTab();
        }, 120);
    }

    function bindTabs() {
        const tabs = Utils.$('#att-tabs');
        if (!tabs) return;
        tabs.addEventListener('click', e => {
            const tab = e.target.closest('.tab');
            if (!tab) return;
            activeTab = tab.dataset.tab;
            tabs.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            renderTab();
        });

        const select = Utils.$('#att-emp-select');
        if (select) {
            select.addEventListener('change', () => {
                selectedUserId = select.value;
                renderTab();
            });
        }
    }

    function renderTab() {
        const container = Utils.$('#att-content');
        if (!container) return;

        switch (activeTab) {
            case 'daily': container.innerHTML = renderDaily(); break;
            case 'weekly': container.innerHTML = renderWeekly(); break;
            case 'monthly': container.innerHTML = renderMonthly(); break;
            case 'heatmap': container.innerHTML = renderHeatmap(); break;
        }

        bindTabEvents();
    }

    function bindTabEvents() {
        // Weekly nav
        Utils.$('#week-prev')?.addEventListener('click', () => { weekOffset--; renderTab(); });
        Utils.$('#week-next')?.addEventListener('click', () => { weekOffset++; renderTab(); });

        // Monthly nav
        Utils.$('#cal-prev')?.addEventListener('click', () => {
            calMonth--;
            if (calMonth < 0) { calMonth = 11; calYear--; }
            renderTab();
        });
        Utils.$('#cal-next')?.addEventListener('click', () => {
            calMonth++;
            if (calMonth > 11) { calMonth = 0; calYear++; }
            renderTab();
        });
    }

    // ---- Daily Tab ----
    function renderDaily() {
        const today = Utils.getToday();
        const userId = targetUserId();
        const rec = Data.getTodayAttendance(userId);
        const user = Data.getUserById(userId);

        let statusBadge = '<span class="badge badge-danger">Absent</span>';
        let checkInTime = '—';
        let checkOutTime = '—';
        let hoursWorked = '0h';

        if (rec) {
            const badgeMap = {
                present: 'badge-success', 'half-day': 'badge-warning',
                leave: 'badge-info', absent: 'badge-danger'
            };
            statusBadge = `<span class="badge ${badgeMap[rec.status] || 'badge-info'}">${Utils.escapeHTML(rec.status)}</span>`;
            checkInTime = rec.checkIn ? Utils.formatDate(rec.checkIn, 'time') : '—';
            checkOutTime = rec.checkOut ? Utils.formatDate(rec.checkOut, 'time') : '—';
            hoursWorked = rec.hours ? `${rec.hours}h` : '0h';
        }

        let html = `
            <div class="stats-grid">
                <div class="stat-card emerald">
                    <div class="stat-card-header">
                        <div class="stat-card-icon">${Utils.Icons.clock}</div>
                        ${statusBadge}
                    </div>
                    <div class="stat-card-value">${hoursWorked}</div>
                    <div class="stat-card-label">Hours Worked Today</div>
                </div>
                <div class="stat-card cyan">
                    <div class="stat-card-header">
                        <div class="stat-card-icon">${Utils.Icons.check}</div>
                    </div>
                    <div class="stat-card-value" style="font-size:var(--fs-xl)">${checkInTime}</div>
                    <div class="stat-card-label">Check In</div>
                </div>
                <div class="stat-card violet">
                    <div class="stat-card-header">
                        <div class="stat-card-icon">${Utils.Icons.check}</div>
                    </div>
                    <div class="stat-card-value" style="font-size:var(--fs-xl)">${checkOutTime}</div>
                    <div class="stat-card-label">Check Out</div>
                </div>
            </div>
        `;

        if (isAdmin()) {
            html += renderTodayAllEmployees();
        }

        return html;
    }

    function renderTodayAllEmployees() {
        const today = Utils.getToday();
        const staff = Data.getAllStaff();
        const todayRecords = Data.getAttendanceByDate(today);

        const rows = staff.map(emp => {
            const rec = todayRecords.find(r => r.userId === emp.id);
            const status = rec?.status || 'absent';
            const badgeClass = { present: 'badge-success', 'half-day': 'badge-warning', leave: 'badge-info', absent: 'badge-danger' }[status] || 'badge-info';
            const initials = emp.name.split(' ').map(n => n[0]).join('').toUpperCase();
            return `
                <tr>
                    <td><span class="table-avatar">${Utils.escapeHTML(initials)}</span>${Utils.escapeHTML(emp.name)}</td>
                    <td>${Utils.escapeHTML(emp.id)}</td>
                    <td>${rec?.checkIn ? Utils.formatDate(rec.checkIn, 'time') : '—'}</td>
                    <td>${rec?.checkOut ? Utils.formatDate(rec.checkOut, 'time') : '—'}</td>
                    <td>${rec?.hours ? rec.hours + 'h' : '—'}</td>
                    <td><span class="badge ${badgeClass}">${Utils.escapeHTML(status)}</span></td>
                </tr>
            `;
        }).join('');

        return `
            <div class="dashboard-card" style="margin-top:var(--space-5)">
                <div class="dashboard-card-header">
                    <h3 class="dashboard-card-title">All Employees — Today</h3>
                </div>
                <div class="table-container">
                    <table class="data-table">
                        <thead><tr><th>Employee</th><th>ID</th><th>Check In</th><th>Check Out</th><th>Hours</th><th>Status</th></tr></thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
            </div>
        `;
    }

    // ---- Weekly Tab ----
    function getWeekDates(offset) {
        const now = new Date();
        const day = now.getDay();
        const monday = new Date(now);
        monday.setDate(now.getDate() - ((day + 6) % 7) + offset * 7);
        const dates = [];
        for (let i = 0; i < 7; i++) {
            const d = new Date(monday);
            d.setDate(monday.getDate() + i);
            dates.push(d);
        }
        return dates;
    }

    function renderWeekly() {
        const dates = getWeekDates(weekOffset);
        const records = Data.getAttendanceByUser(targetUserId());
        const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const start = Utils.formatDate(dates[0], 'short');
        const end = Utils.formatDate(dates[6], 'short');

        const statusColors = {
            present: 'var(--accent-emerald)',
            absent: 'var(--accent-rose)',
            'half-day': 'var(--accent-amber)',
            leave: 'var(--accent-blue)'
        };

        const cells = dates.map((d, i) => {
            const dateStr = d.toISOString().split('T')[0];
            const rec = records.find(r => r.date === dateStr);
            const status = rec?.status || (d <= new Date() && d.getDay() !== 0 && d.getDay() !== 6 ? 'absent' : '');
            const color = statusColors[status] || 'var(--bg-tertiary)';
            const isToday = dateStr === Utils.getToday();

            return `
                <div style="text-align:center;padding:var(--space-3);border-radius:var(--radius-md);background:var(--bg-card);border:1px solid ${isToday ? 'var(--accent-violet)' : 'var(--border-color-light)'}">
                    <div style="font-size:var(--fs-xs);color:var(--text-tertiary);margin-bottom:var(--space-2)">${dayNames[i]}</div>
                    <div style="font-size:var(--fs-sm);font-weight:600;margin-bottom:var(--space-2)">${d.getDate()}</div>
                    <div style="width:10px;height:10px;border-radius:50%;background:${color};margin:0 auto" title="${Utils.escapeHTML(status || 'N/A')}"></div>
                    ${rec?.hours ? `<div style="font-size:var(--fs-xs);color:var(--text-secondary);margin-top:var(--space-1)">${rec.hours}h</div>` : ''}
                </div>
            `;
        }).join('');

        return `
            <div class="dashboard-card">
                <div class="calendar-header">
                    <div class="calendar-nav">
                        <button class="btn btn-ghost btn-sm" id="week-prev">${Utils.Icons.chevronLeft} Prev</button>
                    </div>
                    <h3 class="calendar-title">${start} — ${end}</h3>
                    <div class="calendar-nav">
                        <button class="btn btn-ghost btn-sm" id="week-next">Next ${Utils.Icons.chevronRight}</button>
                    </div>
                </div>
                <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:var(--space-3)">
                    ${cells}
                </div>
                <div style="display:flex;gap:var(--space-4);margin-top:var(--space-4);font-size:var(--fs-xs);color:var(--text-tertiary);flex-wrap:wrap">
                    <span style="display:flex;align-items:center;gap:4px"><span style="width:10px;height:10px;border-radius:50%;background:var(--accent-emerald)"></span>Present</span>
                    <span style="display:flex;align-items:center;gap:4px"><span style="width:10px;height:10px;border-radius:50%;background:var(--accent-rose)"></span>Absent</span>
                    <span style="display:flex;align-items:center;gap:4px"><span style="width:10px;height:10px;border-radius:50%;background:var(--accent-amber)"></span>Half-day</span>
                    <span style="display:flex;align-items:center;gap:4px"><span style="width:10px;height:10px;border-radius:50%;background:var(--accent-blue)"></span>Leave</span>
                </div>
            </div>
        `;
    }

    // ---- Monthly Tab (Calendar) ----
    function renderMonthly() {
        const daysInMonth = Utils.getDaysInMonth(calYear, calMonth);
        const firstDay = Utils.getFirstDayOfMonth(calYear, calMonth);
        const records = Data.getAttendanceByUser(targetUserId());
        const today = Utils.getToday();
        const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        const title = Utils.formatDate(new Date(calYear, calMonth, 1), 'month-year');

        let gridHTML = dayLabels.map(d => `<div class="calendar-day-label">${d}</div>`).join('');

        // Empty cells before first day
        for (let i = 0; i < firstDay; i++) {
            gridHTML += `<div class="calendar-day other-month"></div>`;
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const rec = records.find(r => r.date === dateStr);
            const isToday = dateStr === today;

            let indicator = '';
            if (rec) {
                indicator = `<span class="day-indicator ${Utils.escapeHTML(rec.status)}"></span>`;
            }

            gridHTML += `
                <div class="calendar-day ${isToday ? 'today' : ''}">
                    ${day}
                    ${indicator}
                </div>
            `;
        }

        return `
            <div class="dashboard-card">
                <div class="calendar-header">
                    <div class="calendar-nav">
                        <button class="btn btn-ghost btn-sm" id="cal-prev">${Utils.Icons.chevronLeft}</button>
                    </div>
                    <h3 class="calendar-title">${Utils.escapeHTML(title)}</h3>
                    <div class="calendar-nav">
                        <button class="btn btn-ghost btn-sm" id="cal-next">${Utils.Icons.chevronRight}</button>
                    </div>
                </div>
                <div class="calendar calendar-grid">
                    ${gridHTML}
                </div>
                <div style="display:flex;gap:var(--space-4);margin-top:var(--space-4);font-size:var(--fs-xs);color:var(--text-tertiary);flex-wrap:wrap">
                    <span style="display:flex;align-items:center;gap:4px"><span class="day-indicator present" style="position:static;width:8px;height:8px"></span>Present</span>
                    <span style="display:flex;align-items:center;gap:4px"><span class="day-indicator absent" style="position:static;width:8px;height:8px"></span>Absent</span>
                    <span style="display:flex;align-items:center;gap:4px"><span class="day-indicator half-day" style="position:static;width:8px;height:8px"></span>Half-day</span>
                    <span style="display:flex;align-items:center;gap:4px"><span class="day-indicator leave" style="position:static;width:8px;height:8px"></span>Leave</span>
                </div>
            </div>
        `;
    }

    // ---- Heatmap Tab ----
    function renderHeatmap() {
        const records = Data.getAttendanceByUser(targetUserId());
        const today = new Date();
        const cells = [];

        // Go back ~26 weeks (6 months)
        const startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 182);
        // Align to Sunday
        startDate.setDate(startDate.getDate() - startDate.getDay());

        const d = new Date(startDate);
        while (d <= today) {
            const dateStr = d.toISOString().split('T')[0];
            const rec = records.find(r => r.date === dateStr);

            let level = '';
            if (rec) {
                if (rec.status === 'absent') level = 'absent';
                else if (rec.hours >= 8) level = 'level-4';
                else if (rec.hours >= 6) level = 'level-3';
                else if (rec.hours >= 4) level = 'level-2';
                else if (rec.hours > 0) level = 'level-1';
            }

            cells.push(`<div class="heatmap-cell ${level}" title="${dateStr}${rec ? ': ' + rec.status + ' (' + rec.hours + 'h)' : ''}"></div>`);
            d.setDate(d.getDate() + 1);
        }

        return `
            <div class="dashboard-card">
                <div class="dashboard-card-header">
                    <h3 class="dashboard-card-title">Attendance Heatmap — Last 6 Months</h3>
                </div>
                <div class="heatmap-container">
                    <div class="heatmap-grid">
                        ${cells.join('')}
                    </div>
                </div>
                <div class="heatmap-legend">
                    <span>Less</span>
                    <div class="heatmap-cell"></div>
                    <div class="heatmap-cell level-1"></div>
                    <div class="heatmap-cell level-2"></div>
                    <div class="heatmap-cell level-3"></div>
                    <div class="heatmap-cell level-4"></div>
                    <span>More</span>
                    <span style="margin-left:var(--space-3)">
                        <span class="heatmap-cell absent" style="display:inline-block;vertical-align:middle"></span> Absent
                    </span>
                </div>
            </div>
        `;
    }

    return { render };
})();
