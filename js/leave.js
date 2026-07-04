/* leave.js — Leave management module */

const Leave = (() => {
    let statusFilter = 'all';

    function getUser() {
        return Data.getCurrentUser();
    }

    function isAdmin() {
        return getUser()?.role === 'admin';
    }

    function render() {
        const user = getUser();
        if (!user) return;

        const html = isAdmin() ? renderAdminView(user) : renderEmployeeView(user);
        Utils.setContent('#main-content', html);

        setTimeout(() => bindEvents(), 120);
    }

    // ========== EMPLOYEE VIEW ==========
    function renderEmployeeView(user) {
        const balance = Data.getLeaveBalance(user.id);
        const leaves = Data.getLeavesByUser(user.id).sort((a, b) => new Date(b.appliedOn) - new Date(a.appliedOn));

        const maxLeaves = { paid: 12, sick: 6, unpaid: 10 };

        return `
            <div class="page-header">
                <div>
                    <h1 class="page-title">Leave Management</h1>
                    <p class="page-subtitle">Apply for leave and track your requests</p>
                </div>
                <button class="btn btn-primary" id="apply-leave-btn">${Utils.Icons.plus} Apply for Leave</button>
            </div>

            <div class="stats-grid">
                ${['paid', 'sick', 'unpaid'].map((type, i) => {
                    const colors = ['emerald', 'amber', 'rose'];
                    const icons = ['🏖️', '🏥', '📋'];
                    const labels = ['Paid Leave', 'Sick Leave', 'Unpaid Leave'];
                    const used = maxLeaves[type] - balance[type];
                    const pct = (balance[type] / maxLeaves[type]) * 100;
                    return `
                        <div class="stat-card ${colors[i]}">
                            <div class="stat-card-header">
                                <div class="stat-card-icon">${icons[i]}</div>
                            </div>
                            <div class="stat-card-value">${balance[type]}</div>
                            <div class="stat-card-label">${labels[i]} Remaining</div>
                            <div style="margin-top:var(--space-3)">
                                <div class="leave-progress-bar">
                                    <div class="leave-progress-fill ${type}" style="width:${pct}%"></div>
                                </div>
                                <div style="font-size:var(--fs-xs);color:var(--text-tertiary);margin-top:var(--space-1)">${used} used of ${maxLeaves[type]}</div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>

            <div class="dashboard-card">
                <div class="dashboard-card-header">
                    <h3 class="dashboard-card-title">Leave History</h3>
                </div>
                ${leaves.length ? `
                    <div class="table-container">
                        <table class="data-table">
                            <thead><tr><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Status</th><th>Comment</th></tr></thead>
                            <tbody>
                                ${leaves.map(l => {
                                    const days = Data.countDays(l.startDate, l.endDate);
                                    const badgeMap = { pending: 'badge-warning', approved: 'badge-success', rejected: 'badge-danger' };
                                    return `
                                        <tr>
                                            <td style="text-transform:capitalize">${Utils.escapeHTML(l.type)}</td>
                                            <td>${Utils.formatDate(l.startDate, 'short')}</td>
                                            <td>${Utils.formatDate(l.endDate, 'short')}</td>
                                            <td>${days}</td>
                                            <td><span class="badge ${badgeMap[l.status]}">${Utils.escapeHTML(l.status)}</span></td>
                                            <td>${Utils.escapeHTML(l.adminComment || '—')}</td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                ` : `
                    <div class="empty-state">
                        <div class="empty-state-icon">📋</div>
                        <div class="empty-state-title">No leave requests yet</div>
                        <div class="empty-state-text">Click "Apply for Leave" to submit your first request</div>
                    </div>
                `}
            </div>
        `;
    }

    // ========== ADMIN VIEW ==========
    function renderAdminView(user) {
        const pending = Data.getPendingLeaves();
        const allLeaves = Data.getLeaves().sort((a, b) => new Date(b.appliedOn) - new Date(a.appliedOn));
        const filtered = statusFilter === 'all' ? allLeaves : allLeaves.filter(l => l.status === statusFilter);

        return `
            <div class="page-header">
                <div>
                    <h1 class="page-title">Leave Management</h1>
                    <p class="page-subtitle">Review and manage employee leave requests</p>
                </div>
            </div>

            ${pending.length ? `
                <div class="dashboard-card" style="margin-bottom:var(--space-5)">
                    <div class="dashboard-card-header">
                        <h3 class="dashboard-card-title">Pending Requests (${pending.length})</h3>
                    </div>
                    <div class="table-container">
                        <table class="data-table">
                            <thead><tr><th>Employee</th><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Reason</th><th>Actions</th></tr></thead>
                            <tbody>
                                ${pending.map(l => {
                                    const emp = Data.getUserById(l.userId);
                                    const days = Data.countDays(l.startDate, l.endDate);
                                    const initials = emp ? emp.name.split(' ').map(n => n[0]).join('') : '?';
                                    return `
                                        <tr>
                                            <td><span class="table-avatar">${Utils.escapeHTML(initials)}</span>${Utils.escapeHTML(emp?.name || 'Unknown')}</td>
                                            <td style="text-transform:capitalize">${Utils.escapeHTML(l.type)}</td>
                                            <td>${Utils.formatDate(l.startDate, 'short')}</td>
                                            <td>${Utils.formatDate(l.endDate, 'short')}</td>
                                            <td>${days}</td>
                                            <td>${Utils.escapeHTML(l.reason || '—')}</td>
                                            <td>
                                                <div style="display:flex;gap:var(--space-2)">
                                                    <button class="btn btn-success btn-sm leave-action" data-id="${l.id}" data-action="approved">Approve</button>
                                                    <button class="btn btn-danger btn-sm leave-action" data-id="${l.id}" data-action="rejected">Reject</button>
                                                </div>
                                            </td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            ` : ''}

            <div class="dashboard-card">
                <div class="dashboard-card-header">
                    <h3 class="dashboard-card-title">All Leave Requests</h3>
                </div>
                <div class="filter-bar">
                    ${['all', 'pending', 'approved', 'rejected'].map(s => `
                        <button class="filter-chip ${statusFilter === s ? 'active' : ''}" data-filter="${s}">
                            ${s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
                        </button>
                    `).join('')}
                </div>
                ${filtered.length ? `
                    <div class="table-container">
                        <table class="data-table">
                            <thead><tr><th>Employee</th><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Status</th><th>Comment</th></tr></thead>
                            <tbody>
                                ${filtered.map(l => {
                                    const emp = Data.getUserById(l.userId);
                                    const days = Data.countDays(l.startDate, l.endDate);
                                    const badgeMap = { pending: 'badge-warning', approved: 'badge-success', rejected: 'badge-danger' };
                                    return `
                                        <tr>
                                            <td>${Utils.escapeHTML(emp?.name || 'Unknown')}</td>
                                            <td style="text-transform:capitalize">${Utils.escapeHTML(l.type)}</td>
                                            <td>${Utils.formatDate(l.startDate, 'short')}</td>
                                            <td>${Utils.formatDate(l.endDate, 'short')}</td>
                                            <td>${days}</td>
                                            <td><span class="badge ${badgeMap[l.status]}">${Utils.escapeHTML(l.status)}</span></td>
                                            <td>${Utils.escapeHTML(l.adminComment || '—')}</td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                ` : `
                    <div class="empty-state">
                        <div class="empty-state-icon">📋</div>
                        <div class="empty-state-title">No leave requests found</div>
                    </div>
                `}
            </div>
        `;
    }

    // ========== EVENT BINDINGS ==========
    function bindEvents() {
        // Apply leave button
        Utils.$('#apply-leave-btn')?.addEventListener('click', showApplyModal);

        // Filter chips (admin)
        Utils.$$('.filter-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                statusFilter = chip.dataset.filter;
                render();
            });
        });

        // Approve/Reject buttons (admin)
        Utils.$$('.leave-action').forEach(btn => {
            btn.addEventListener('click', () => {
                showActionModal(btn.dataset.id, btn.dataset.action);
            });
        });
    }

    // ========== APPLY LEAVE MODAL ==========
    function showApplyModal() {
        const now = new Date();
        let pickerMonth = now.getMonth();
        let pickerYear = now.getFullYear();
        let startDate = null;
        let endDate = null;

        function renderModal() {
            const content = `
                <h2 style="margin-bottom:var(--space-5);font-size:var(--fs-xl);font-weight:700">Apply for Leave</h2>

                <div class="form-group">
                    <label class="form-label">Leave Type</label>
                    <select class="form-select" id="leave-type">
                        <option value="paid">Paid Leave</option>
                        <option value="sick">Sick Leave</option>
                        <option value="unpaid">Unpaid Leave</option>
                    </select>
                </div>

                <div class="form-group">
                    <label class="form-label">Select Dates</label>
                    <div id="leave-calendar" class="dashboard-card" style="padding:var(--space-4)">
                        ${renderPickerCalendar(pickerYear, pickerMonth, startDate, endDate)}
                    </div>
                    <div id="date-range-text" style="font-size:var(--fs-sm);color:var(--text-secondary);margin-top:var(--space-2)">
                        ${formatRangeText(startDate, endDate)}
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label">Remarks</label>
                    <textarea class="form-textarea" id="leave-remarks" rows="3" placeholder="Reason for leave..."></textarea>
                </div>

                <button class="btn btn-primary btn-block" id="submit-leave">Submit Request</button>
            `;

            Utils.showModal(content, { wide: true });

            setTimeout(() => {
                bindPickerEvents();
                Utils.$('#submit-leave')?.addEventListener('click', handleSubmit);
            }, 50);
        }

        function bindPickerEvents() {
            Utils.$('#picker-prev')?.addEventListener('click', () => {
                pickerMonth--;
                if (pickerMonth < 0) { pickerMonth = 11; pickerYear--; }
                refreshPicker();
            });
            Utils.$('#picker-next')?.addEventListener('click', () => {
                pickerMonth++;
                if (pickerMonth > 11) { pickerMonth = 0; pickerYear++; }
                refreshPicker();
            });

            Utils.$$('.picker-day[data-date]').forEach(cell => {
                cell.addEventListener('click', () => {
                    const clicked = cell.dataset.date;
                    if (!startDate || (startDate && endDate)) {
                        startDate = clicked;
                        endDate = null;
                    } else {
                        if (clicked < startDate) {
                            endDate = startDate;
                            startDate = clicked;
                        } else {
                            endDate = clicked;
                        }
                    }
                    refreshPicker();
                });
            });
        }

        function refreshPicker() {
            const cal = Utils.$('#leave-calendar');
            if (cal) cal.innerHTML = renderPickerCalendar(pickerYear, pickerMonth, startDate, endDate);
            const text = Utils.$('#date-range-text');
            if (text) text.textContent = formatRangeText(startDate, endDate);
            bindPickerEvents();
        }

        function handleSubmit() {
            const user = getUser();
            const type = Utils.$('#leave-type')?.value;
            const remarks = Utils.$('#leave-remarks')?.value?.trim();

            if (!startDate) {
                Utils.showToast('Please select at least a start date', 'error');
                return;
            }

            const finalEnd = endDate || startDate;
            const days = Data.countDays(startDate, finalEnd);
            const balance = Data.getLeaveBalance(user.id);

            if (balance[type] !== undefined && days > balance[type]) {
                Utils.showToast(`Insufficient ${type} leave balance. You have ${balance[type]} days remaining.`, 'error');
                return;
            }

            const leave = {
                id: Utils.generateId(),
                userId: user.id,
                type,
                startDate,
                endDate: finalEnd,
                reason: remarks || '',
                status: 'pending',
                adminComment: '',
                appliedOn: new Date().toISOString()
            };

            Data.addLeave(leave);

            // Notify admins
            const admins = Data.getUsers().filter(u => u.role === 'admin');
            admins.forEach(admin => {
                Data.addNotification({
                    id: Utils.generateId(),
                    userId: admin.id,
                    text: `${user.name} applied for ${days} day(s) ${type} leave`,
                    type: 'leave',
                    icon: '📋',
                    read: false,
                    createdAt: new Date().toISOString()
                });
            });

            Utils.hideModal();
            Utils.showToast('Leave request submitted successfully', 'success');
            Utils.emit('notification:refresh');
            render();
        }

        renderModal();
    }

    // ========== CALENDAR PICKER ==========
    function renderPickerCalendar(year, month, start, end) {
        const daysInMonth = Utils.getDaysInMonth(year, month);
        const firstDay = Utils.getFirstDayOfMonth(year, month);
        const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const title = Utils.formatDate(new Date(year, month, 1), 'month-year');
        const today = Utils.getToday();

        let gridHTML = dayLabels.map(d => `<div class="calendar-day-label">${d}</div>`).join('');

        for (let i = 0; i < firstDay; i++) {
            gridHTML += `<div class="calendar-day other-month"></div>`;
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = dateStr === today;
            const isPast = dateStr < today;

            let classes = 'calendar-day picker-day';
            if (isToday) classes += ' today';
            if (isPast) classes += ' other-month';

            if (start && end) {
                if (dateStr === start) classes += ' selected range-start';
                else if (dateStr === end) classes += ' selected range-end';
                else if (dateStr > start && dateStr < end) classes += ' range';
            } else if (start && dateStr === start) {
                classes += ' selected';
            }

            gridHTML += `<div class="${classes}" data-date="${dateStr}">${day}</div>`;
        }

        return `
            <div class="calendar-header">
                <button class="btn btn-ghost btn-sm" id="picker-prev">${Utils.Icons.chevronLeft}</button>
                <span class="calendar-title">${Utils.escapeHTML(title)}</span>
                <button class="btn btn-ghost btn-sm" id="picker-next">${Utils.Icons.chevronRight}</button>
            </div>
            <div class="calendar-grid">${gridHTML}</div>
        `;
    }

    function formatRangeText(start, end) {
        if (!start) return 'Click on a date to select start date';
        if (!end) return `Start: ${Utils.formatDate(start, 'short')} — Click another date for end`;
        const days = Data.countDays(start, end);
        return `${Utils.formatDate(start, 'short')} → ${Utils.formatDate(end, 'short')} (${days} day${days > 1 ? 's' : ''})`;
    }

    // ========== ADMIN ACTION MODAL ==========
    function showActionModal(leaveId, action) {
        const label = action === 'approved' ? 'Approve' : 'Reject';
        const btnClass = action === 'approved' ? 'btn-success' : 'btn-danger';

        const content = `
            <h2 style="margin-bottom:var(--space-5);font-size:var(--fs-xl);font-weight:700">${label} Leave Request</h2>
            <div class="form-group">
                <label class="form-label">Comment (optional)</label>
                <textarea class="form-textarea" id="admin-comment" rows="3" placeholder="Add a comment..."></textarea>
            </div>
            <div style="display:flex;gap:var(--space-3)">
                <button class="btn ${btnClass}" id="confirm-action" style="flex:1">${label}</button>
                <button class="btn btn-ghost" id="cancel-action" style="flex:1">Cancel</button>
            </div>
        `;

        Utils.showModal(content);

        setTimeout(() => {
            Utils.$('#confirm-action')?.addEventListener('click', () => {
                const comment = Utils.$('#admin-comment')?.value?.trim() || '';
                const leave = Data.updateLeave(leaveId, {
                    status: action,
                    adminComment: comment
                });

                if (leave) {
                    // Notify the employee
                    const statusText = action === 'approved' ? 'approved' : 'rejected';
                    Data.addNotification({
                        id: Utils.generateId(),
                        userId: leave.userId,
                        text: `Your ${leave.type} leave request has been ${statusText}`,
                        type: action === 'approved' ? 'success' : 'alert',
                        icon: action === 'approved' ? '✅' : '❌',
                        read: false,
                        createdAt: new Date().toISOString()
                    });

                    Utils.hideModal();
                    Utils.showToast(`Leave request ${statusText}`, 'success');
                    Utils.emit('notification:refresh');
                    render();
                }
            });

            Utils.$('#cancel-action')?.addEventListener('click', () => Utils.hideModal());
        }, 50);
    }

    return { render };
})();
