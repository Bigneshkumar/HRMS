const Dashboard = (() => {
    const { $, escapeHTML, setContent, showToast, formatDate, formatCurrency, timeAgo, Icons } = Utils;

    function render() {
        const user = Data.getCurrentUser();
        if (!user) return;
        user.role === 'admin' ? renderAdmin(user) : renderEmployee(user);
    }

    // ======================== EMPLOYEE DASHBOARD ========================

    function renderEmployee(user) {
        const firstName = escapeHTML(user.name.split(' ')[0]);
        const todayRecord = Data.getTodayAttendance(user.id);
        const balance = Data.getLeaveBalance(user.id);
        const todayMood = Data.getTodayMood(user.id);

        const checkedIn = todayRecord && todayRecord.checkIn;
        const checkedOut = todayRecord && todayRecord.checkOut;
        const checkInTime = checkedIn ? formatDate(todayRecord.checkIn, 'time') : null;

        const html = `
            <div class="page-header">
                <h1 class="page-title">Welcome back, ${firstName}!</h1>
                <p class="page-subtitle">${formatDate(new Date(), 'long')}</p>
            </div>

            <div class="quick-actions">
                <div class="quick-action-card glass-card-hover" data-nav="#/profile">
                    <span style="font-size:1.8rem">👤</span>
                    <span>Profile</span>
                </div>
                <div class="quick-action-card glass-card-hover" data-nav="#/attendance">
                    <span style="font-size:1.8rem">⏰</span>
                    <span>Attendance</span>
                </div>
                <div class="quick-action-card glass-card-hover" data-nav="#/leaves">
                    <span style="font-size:1.8rem">📅</span>
                    <span>Leave Requests</span>
                </div>
                <div class="quick-action-card glass-card-hover" data-nav="#/payroll">
                    <span style="font-size:1.8rem">💰</span>
                    <span>Payroll</span>
                </div>
            </div>

            <div class="dashboard-grid">
                <div class="dashboard-card glass-card">
                    <h3>Today's Attendance</h3>
                    <div class="checkin-btn-container">
                        <button class="checkin-btn ${checkedOut ? 'done' : checkedIn ? 'checked-in' : ''}" id="checkin-btn">
                            ${checkedOut ? '✓ Done' : checkedIn ? 'Check Out' : 'Check In'}
                        </button>
                        ${checkInTime ? `<p style="margin-top:0.75rem;opacity:0.7">Checked in at ${checkInTime}</p>` : ''}
                        ${checkedOut ? `<p style="margin-top:0.5rem;opacity:0.7">Checked out at ${formatDate(todayRecord.checkOut, 'time')} · ${todayRecord.hours}h</p>` : ''}
                    </div>
                </div>

                <div class="dashboard-card glass-card">
                    <h3>Leave Balance</h3>
                    <div class="leave-balance-list">
                        ${leaveBalanceBar('Paid Leave', balance.paid, 12, 'emerald')}
                        ${leaveBalanceBar('Sick Leave', balance.sick, 6, 'amber')}
                        ${leaveBalanceBar('Unpaid Leave', balance.unpaid, 10, 'rose')}
                    </div>
                </div>

                <div class="dashboard-card glass-card">
                    <h3>How are you feeling?</h3>
                    <div class="mood-selector" id="mood-selector">
                        ${['😊','😐','😟','😤','🤩'].map(m =>
                            `<button class="mood-option ${todayMood && todayMood.mood === m ? 'selected' : ''}" data-mood="${m}">${m}</button>`
                        ).join('')}
                    </div>
                </div>

                <div class="dashboard-card glass-card">
                    <h3>Recent Activity</h3>
                    <div class="activity-feed">
                        ${getEmployeeActivity(user.id)}
                    </div>
                </div>
            </div>
        `;

        setContent('#main-content', html);
        setTimeout(() => bindEmployeeEvents(user), 150);
    }

    function leaveBalanceBar(label, remaining, total, color) {
        const pct = Math.round((remaining / total) * 100);
        return `
            <div class="leave-balance-item">
                <div style="display:flex;justify-content:space-between;margin-bottom:0.35rem">
                    <span>${label}</span>
                    <span>${remaining}/${total}</span>
                </div>
                <div class="leave-progress-bar">
                    <div class="leave-progress-fill ${color}" style="width:${pct}%"></div>
                </div>
            </div>
        `;
    }

    function getEmployeeActivity(userId) {
        const attendance = Data.getAttendanceByUser(userId).slice(-5).reverse();
        const leaves = Data.getLeavesByUser(userId).slice(-5).reverse();

        const items = [];
        attendance.forEach(a => {
            if (a.checkIn) items.push({ time: a.checkIn, text: `Checked in on ${formatDate(a.date, 'short')}`, icon: '🟢' });
            if (a.checkOut) items.push({ time: a.checkOut, text: `Checked out on ${formatDate(a.date, 'short')}`, icon: '🔴' });
        });
        leaves.forEach(l => {
            items.push({ time: l.appliedOn, text: `Leave ${l.status}: ${formatDate(l.startDate, 'short')}`, icon: l.status === 'approved' ? '✅' : l.status === 'rejected' ? '❌' : '⏳' });
        });

        items.sort((a, b) => new Date(b.time) - new Date(a.time));
        const top5 = items.slice(0, 5);
        if (!top5.length) return '<div class="empty-state">No recent activity</div>';
        return top5.map(i => `
            <div class="activity-item">
                <span>${i.icon}</span>
                <span>${escapeHTML(i.text)}</span>
                <span style="margin-left:auto;opacity:0.6;font-size:0.8rem">${timeAgo(i.time)}</span>
            </div>
        `).join('');
    }

    function bindEmployeeEvents(user) {
        // Quick action navigation
        document.querySelectorAll('.quick-action-card[data-nav]').forEach(card => {
            card.addEventListener('click', () => location.hash = card.dataset.nav);
        });

        // Check-in / Check-out button
        const btn = $('#checkin-btn');
        if (btn) {
            btn.addEventListener('click', () => {
                const record = Data.getTodayAttendance(user.id);
                if (record && record.checkOut) return;

                if (record && record.checkIn) {
                    const result = Data.checkOut(user.id);
                    if (result) {
                        showToast(`Checked out! Worked ${result.hours}h today`, 'success');
                        render();
                    }
                } else {
                    const result = Data.checkIn(user.id);
                    if (result) {
                        showToast('Checked in successfully!', 'success');
                        render();
                    }
                }
            });
        }

        // Mood selector
        const moodSelector = $('#mood-selector');
        if (moodSelector) {
            moodSelector.addEventListener('click', e => {
                const opt = e.target.closest('.mood-option');
                if (!opt) return;
                Data.setMood(user.id, opt.dataset.mood);
                moodSelector.querySelectorAll('.mood-option').forEach(o => o.classList.remove('selected'));
                opt.classList.add('selected');
                showToast('Mood saved!', 'success');
            });
        }
    }

    // ======================== ADMIN DASHBOARD ========================

    function renderAdmin(user) {
        const employees = Data.getEmployees();
        const todayAttendance = Data.getAttendanceByDate(Utils.getToday());
        const presentToday = todayAttendance.filter(a => a.status === 'present' || a.status === 'half-day').length;
        const pendingLeaves = Data.getPendingLeaves();

        const totalHours = todayAttendance.reduce((sum, a) => sum + (a.hours || 0), 0);
        const avgHours = presentToday > 0 ? (totalHours / presentToday).toFixed(1) : '0';

        const html = `
            <div class="page-header">
                <h1 class="page-title">Admin Dashboard</h1>
                <p class="page-subtitle">${formatDate(new Date(), 'long')}</p>
            </div>

            <div class="stats-grid">
                <div class="stat-card violet">
                    <div class="stat-card-header">
                        <span class="stat-card-icon">${Icons.employees}</span>
                    </div>
                    <div class="stat-card-value" data-counter="${employees.length}">0</div>
                    <div class="stat-card-label">Total Employees</div>
                </div>
                <div class="stat-card cyan">
                    <div class="stat-card-header">
                        <span class="stat-card-icon">${Icons.check}</span>
                    </div>
                    <div class="stat-card-value" data-counter="${presentToday}">0</div>
                    <div class="stat-card-label">Present Today</div>
                </div>
                <div class="stat-card amber">
                    <div class="stat-card-header">
                        <span class="stat-card-icon">${Icons.leave}</span>
                    </div>
                    <div class="stat-card-value" data-counter="${pendingLeaves.length}">0</div>
                    <div class="stat-card-label">Pending Leaves</div>
                </div>
                <div class="stat-card emerald">
                    <div class="stat-card-header">
                        <span class="stat-card-icon">${Icons.clock}</span>
                    </div>
                    <div class="stat-card-value">${avgHours}h</div>
                    <div class="stat-card-label">Avg Hours Today</div>
                </div>
            </div>

            <div class="dashboard-grid">
                <div class="dashboard-card glass-card" style="grid-column:1/-1">
                    <h3>Pending Leave Approvals</h3>
                    ${renderPendingTable(pendingLeaves.slice(0, 5))}
                </div>

                <div class="dashboard-card glass-card">
                    <h3>Recent Activity</h3>
                    <div class="activity-feed">${getAdminActivity()}</div>
                </div>

                <div class="dashboard-card glass-card">
                    <h3>Quick Links</h3>
                    <div class="quick-actions">
                        <div class="quick-action-card glass-card-hover" data-nav="#/employees">
                            <span style="font-size:1.5rem">👥</span><span>Employees</span>
                        </div>
                        <div class="quick-action-card glass-card-hover" data-nav="#/attendance">
                            <span style="font-size:1.5rem">⏰</span><span>Attendance</span>
                        </div>
                        <div class="quick-action-card glass-card-hover" data-nav="#/leaves">
                            <span style="font-size:1.5rem">📋</span><span>Leave Management</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        setContent('#main-content', html);
        setTimeout(() => {
            // Animate counters
            document.querySelectorAll('[data-counter]').forEach(el => {
                Utils.animateCounter(el, parseInt(el.dataset.counter));
            });

            // Quick link nav
            document.querySelectorAll('.quick-action-card[data-nav]').forEach(card => {
                card.addEventListener('click', () => location.hash = card.dataset.nav);
            });

            // Leave action buttons
            document.querySelectorAll('[data-leave-action]').forEach(btn => {
                btn.addEventListener('click', () => handleLeaveAction(btn.dataset.leaveId, btn.dataset.leaveAction));
            });
        }, 150);
    }

    function renderPendingTable(leaves) {
        if (!leaves.length) {
            return '<div class="empty-state">No pending leave requests 🎉</div>';
        }

        const rows = leaves.map(l => {
            const emp = Data.getUserById(l.userId);
            const name = emp ? escapeHTML(emp.name) : 'Unknown';
            const days = Data.countDays(l.startDate, l.endDate);
            return `
                <tr>
                    <td>${name}</td>
                    <td><span class="badge badge-info">${escapeHTML(l.type)}</span></td>
                    <td>${formatDate(l.startDate, 'short')} — ${formatDate(l.endDate, 'short')}</td>
                    <td>${days}d</td>
                    <td>${escapeHTML(l.reason)}</td>
                    <td>
                        <button class="btn btn-success btn-sm" data-leave-action="approved" data-leave-id="${l.id}">Approve</button>
                        <button class="btn btn-danger btn-sm" data-leave-action="rejected" data-leave-id="${l.id}">Reject</button>
                    </td>
                </tr>
            `;
        }).join('');

        return `
            <div class="table-container">
                <table class="data-table">
                    <thead><tr>
                        <th>Employee</th><th>Type</th><th>Duration</th><th>Days</th><th>Reason</th><th>Actions</th>
                    </tr></thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
        `;
    }

    function handleLeaveAction(leaveId, status) {
        const leave = Data.updateLeave(leaveId, { status });
        if (!leave) return;

        const emp = Data.getUserById(leave.userId);
        const statusLabel = status === 'approved' ? 'approved ✅' : 'rejected ❌';

        showToast(`Leave ${statusLabel}`, status === 'approved' ? 'success' : 'warning');

        if (typeof Notifications !== 'undefined' && Notifications.notify) {
            Notifications.notify(leave.userId, `Your ${leave.type} leave has been ${status}`, status === 'approved' ? 'success' : 'alert');
        }

        render();
    }

    function getAdminActivity() {
        const allAttendance = Data.getAttendance();
        const allLeaves = Data.getLeaves();
        const items = [];

        allAttendance.slice(-10).forEach(a => {
            const emp = Data.getUserById(a.userId);
            const name = emp ? emp.name : 'Unknown';
            if (a.checkIn) items.push({ time: a.checkIn, text: `${name} checked in`, icon: '🟢' });
        });

        allLeaves.slice(-10).forEach(l => {
            const emp = Data.getUserById(l.userId);
            const name = emp ? emp.name : 'Unknown';
            items.push({ time: l.appliedOn, text: `${name} requested ${l.type} leave`, icon: '📋' });
        });

        items.sort((a, b) => new Date(b.time) - new Date(a.time));
        const top5 = items.slice(0, 5);
        if (!top5.length) return '<div class="empty-state">No recent activity</div>';
        return top5.map(i => `
            <div class="activity-item">
                <span>${i.icon}</span>
                <span>${escapeHTML(i.text)}</span>
                <span style="margin-left:auto;opacity:0.6;font-size:0.8rem">${timeAgo(i.time)}</span>
            </div>
        `).join('');
    }

    return { render };
})();
