/* payroll.js — Salary slips & payroll management */

const Payroll = (() => {
    function getInitials(name) {
        return name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
    }

    function calcEarnings(s) {
        return (s.basic || 0) + (s.hra || 0) + (s.da || 0) + (s.ta || 0) + (s.medical || 0);
    }

    function calcDeductions(s) {
        return (s.pf || 0) + (s.tax || 0);
    }

    function renderSlip(user) {
        const s = user.salary || {};
        const earnings = [
            ['Basic Salary', s.basic],
            ['House Rent Allowance', s.hra],
            ['Dearness Allowance', s.da],
            ['Travel Allowance', s.ta],
            ['Medical Allowance', s.medical]
        ];
        const deductions = [
            ['Provident Fund', s.pf],
            ['Income Tax', s.tax]
        ];
        const totalEarnings = calcEarnings(s);
        const totalDeductions = calcDeductions(s);
        const net = totalEarnings - totalDeductions;
        const now = new Date();
        const monthYear = Utils.formatDate(now, 'month-year');

        return `
            <div class="salary-slip">
                <div class="salary-slip-header">
                    <div class="salary-slip-title">
                        <h3>Salary Slip</h3>
                        <p>${Utils.escapeHTML(monthYear)}</p>
                    </div>
                    <div class="salary-slip-employee">
                        <strong>${Utils.escapeHTML(user.name)}</strong>
                        <span>${Utils.escapeHTML(user.id)} • ${Utils.escapeHTML(user.dept)}</span>
                        <span>${Utils.escapeHTML(user.designation)}</span>
                    </div>
                </div>
                <div class="salary-slip-body">
                    <div class="salary-section">
                        <h4>Earnings</h4>
                        ${earnings.map(([label, val]) => `
                            <div class="salary-row">
                                <span class="salary-label">${label}</span>
                                <span class="salary-value">${Utils.formatCurrency(val || 0)}</span>
                            </div>
                        `).join('')}
                        <div class="salary-row salary-subtotal">
                            <span class="salary-label">Total Earnings</span>
                            <span class="salary-value">${Utils.formatCurrency(totalEarnings)}</span>
                        </div>
                    </div>
                    <div class="salary-section">
                        <h4>Deductions</h4>
                        ${deductions.map(([label, val]) => `
                            <div class="salary-row">
                                <span class="salary-label">${label}</span>
                                <span class="salary-value">${Utils.formatCurrency(val || 0)}</span>
                            </div>
                        `).join('')}
                        <div class="salary-row salary-subtotal">
                            <span class="salary-label">Total Deductions</span>
                            <span class="salary-value">${Utils.formatCurrency(totalDeductions)}</span>
                        </div>
                    </div>
                    <div class="salary-row salary-net">
                        <span class="salary-label">Net Salary</span>
                        <span class="salary-value">${Utils.formatCurrency(net)}</span>
                    </div>
                </div>
                <div class="salary-slip-actions">
                    <button class="btn btn-primary" onclick="window.print()">
                        ${Utils.Icons.download} Download / Print
                    </button>
                </div>
            </div>
        `;
    }

    function renderEditModal(user) {
        const s = user.salary || {};
        const fields = [
            { key: 'basic', label: 'Basic Salary' },
            { key: 'hra', label: 'HRA' },
            { key: 'da', label: 'Dearness Allowance' },
            { key: 'ta', label: 'Travel Allowance' },
            { key: 'medical', label: 'Medical Allowance' },
            { key: 'pf', label: 'Provident Fund' },
            { key: 'tax', label: 'Income Tax' }
        ];

        const html = `
            <h3 style="margin-bottom:1rem">Edit Salary — ${Utils.escapeHTML(user.name)}</h3>
            <form id="salary-edit-form">
                ${fields.map(f => `
                    <div class="form-group">
                        <label class="form-label">${f.label}</label>
                        <input type="number" class="form-input" name="${f.key}" value="${s[f.key] || 0}" min="0" step="500">
                    </div>
                `).join('')}
                <div style="display:flex;gap:0.75rem;margin-top:1.25rem">
                    <button type="submit" class="btn btn-primary">Save Changes</button>
                    <button type="button" class="btn btn-ghost" onclick="Utils.hideModal()">Cancel</button>
                </div>
            </form>
        `;

        Utils.showModal(html);

        Utils.$('#salary-edit-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const form = e.target;
            const salary = {};
            fields.forEach(f => {
                salary[f.key] = parseInt(form[f.key].value) || 0;
            });
            Data.updateUser(user.id, { salary });
            Utils.hideModal();
            Utils.showToast('Salary updated successfully', 'success');
            render();
        });
    }

    function renderAdminView(currentUser) {
        const employees = Data.getAllStaff();
        const selectedId = renderAdminView._selectedId || employees[0]?.id;

        let html = `
            <div class="page-header">
                <div>
                    <h1 class="page-title">Payroll Management</h1>
                    <p class="page-subtitle">View and manage employee salary details</p>
                </div>
            </div>

            <div class="dashboard-grid">
                <div class="dashboard-card" style="grid-column: 1 / -1">
                    <div class="filter-bar" style="margin-bottom:1.5rem">
                        <div class="form-group" style="margin:0;min-width:250px">
                            <select class="form-select" id="payroll-employee-select">
                                ${employees.map(emp => `
                                    <option value="${emp.id}" ${emp.id === selectedId ? 'selected' : ''}>
                                        ${Utils.escapeHTML(emp.name)} (${emp.id})
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                        <button class="btn btn-secondary" id="payroll-edit-btn">
                            ${Utils.Icons.edit} Edit Salary
                        </button>
                    </div>
                    <div id="payroll-slip-container">
                        ${renderSlip(Data.getUserById(selectedId) || employees[0])}
                    </div>
                </div>
            </div>

            <div class="dashboard-card" style="margin-top:1.5rem">
                <h3 style="margin-bottom:1rem">Payroll Summary</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Employee</th>
                                <th>Department</th>
                                <th>Basic</th>
                                <th>Gross</th>
                                <th>Deductions</th>
                                <th>Net Salary</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${employees.map(emp => {
                                const s = emp.salary || {};
                                const gross = calcEarnings(s);
                                const ded = calcDeductions(s);
                                return `
                                    <tr>
                                        <td>
                                            <div style="display:flex;align-items:center;gap:0.75rem">
                                                <div class="table-avatar">${getInitials(emp.name)}</div>
                                                <div>
                                                    <div style="font-weight:500">${Utils.escapeHTML(emp.name)}</div>
                                                    <div style="font-size:0.8rem;opacity:0.6">${emp.id}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>${Utils.escapeHTML(emp.dept)}</td>
                                        <td>${Utils.formatCurrency(s.basic || 0)}</td>
                                        <td>${Utils.formatCurrency(gross)}</td>
                                        <td>${Utils.formatCurrency(ded)}</td>
                                        <td><strong>${Utils.formatCurrency(gross - ded)}</strong></td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        Utils.setContent('#main-content', html);

        setTimeout(() => {
            const select = Utils.$('#payroll-employee-select');
            const editBtn = Utils.$('#payroll-edit-btn');

            if (select) {
                select.addEventListener('change', () => {
                    renderAdminView._selectedId = select.value;
                    const emp = Data.getUserById(select.value);
                    if (emp) {
                        Utils.$('#payroll-slip-container').innerHTML = renderSlip(emp);
                    }
                });
            }

            if (editBtn) {
                editBtn.addEventListener('click', () => {
                    const empId = select?.value || selectedId;
                    const emp = Data.getUserById(empId);
                    if (emp) renderEditModal(emp);
                });
            }
        }, 150);
    }

    function renderEmployeeView(currentUser) {
        const html = `
            <div class="page-header">
                <div>
                    <h1 class="page-title">My Salary</h1>
                    <p class="page-subtitle">View your monthly salary breakdown</p>
                </div>
            </div>
            <div class="dashboard-grid">
                <div class="dashboard-card" style="grid-column: 1 / -1">
                    ${renderSlip(currentUser)}
                </div>
            </div>
        `;
        Utils.setContent('#main-content', html);
    }

    function render() {
        const user = Data.getCurrentUser();
        if (!user) return;
        if (user.role === 'admin') {
            renderAdminView(user);
        } else {
            renderEmployeeView(user);
        }
    }

    return { render };
})();
