const Employees = (() => {
    const { $, escapeHTML, setContent, showToast, showModal, hideModal, formatDate, formatCurrency, Icons, debounce } = Utils;

    let searchTerm = '';
    let activeDept = 'All';

    function render() {
        const user = Data.getCurrentUser();
        if (!user) return;
        if (user.role === 'admin') renderDirectory();
        else renderProfile(user.id);
    }

    // ======================== PROFILE ========================

    function renderProfile(userId) {
        const viewer = Data.getCurrentUser();
        const user = Data.getUserById(userId);
        if (!user) {
            setContent('#main-content', '<div class="empty-state">Employee not found</div>');
            return;
        }

        const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
        const isAdmin = viewer && viewer.role === 'admin';
        const sal = user.salary || {};

        const html = `
            <div class="page-header" style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap">
                <h1 class="page-title">${isAdmin && userId !== viewer.id ? escapeHTML(user.name) : 'My Profile'}</h1>
                <button class="btn btn-primary btn-sm" id="edit-profile-btn">${Icons.edit} Edit</button>
            </div>

            <div class="profile-header glass-card">
                <div class="profile-avatar" style="background:linear-gradient(135deg,#8b5cf6,#06b6d4)">${initials}</div>
                <div>
                    <h2>${escapeHTML(user.name)}</h2>
                    <span class="badge ${user.role === 'admin' ? 'badge-violet' : 'badge-info'}">${escapeHTML(user.role)}</span>
                    <p style="opacity:0.7;margin-top:0.25rem">${escapeHTML(user.dept || '')} · ${escapeHTML(user.designation || '')}</p>
                    <p style="opacity:0.6;font-size:0.85rem;margin-top:0.25rem">${escapeHTML(user.email)}</p>
                    ${user.phone ? `<p style="opacity:0.6;font-size:0.85rem">${escapeHTML(user.phone)}</p>` : ''}
                </div>
            </div>

            <div class="profile-sections">
                <div class="profile-section glass-card">
                    <h3>Personal Details</h3>
                    ${profileField('Name', user.name)}
                    ${profileField('Email', user.email)}
                    ${profileField('Phone', user.phone)}
                    ${profileField('Address', user.address)}
                    ${profileField('Date of Birth', user.dob ? formatDate(user.dob, 'long') : '—')}
                </div>

                <div class="profile-section glass-card">
                    <h3>Job Details</h3>
                    ${profileField('Employee ID', user.id)}
                    ${profileField('Department', user.dept)}
                    ${profileField('Designation', user.designation)}
                    ${profileField('Join Date', user.joinDate ? formatDate(user.joinDate, 'long') : '—')}
                    ${profileField('Status', `<span class="badge badge-${user.status === 'active' ? 'success' : 'danger'}">${user.status}</span>`)}
                </div>

                <div class="profile-section glass-card" style="grid-column:1/-1">
                    <h3>Salary Details</h3>
                    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:1rem">
                        ${profileField('Basic', formatCurrency(sal.basic || 0))}
                        ${profileField('HRA', formatCurrency(sal.hra || 0))}
                        ${profileField('DA', formatCurrency(sal.da || 0))}
                        ${profileField('TA', formatCurrency(sal.ta || 0))}
                        ${profileField('Medical', formatCurrency(sal.medical || 0))}
                    </div>
                </div>
            </div>
        `;

        setContent('#main-content', html);
        setTimeout(() => {
            const editBtn = $('#edit-profile-btn');
            if (editBtn) editBtn.addEventListener('click', () => openEditModal(userId));
        }, 150);
    }

    function profileField(label, value) {
        return `
            <div class="profile-field">
                <span class="form-label">${escapeHTML(label)}</span>
                <span>${typeof value === 'string' && value.startsWith('<') ? value : escapeHTML(value || '—')}</span>
            </div>
        `;
    }

    // ======================== EDIT MODAL ========================

    function openEditModal(userId) {
        const viewer = Data.getCurrentUser();
        const user = Data.getUserById(userId);
        if (!user) return;
        const isAdmin = viewer && viewer.role === 'admin';

        const fields = isAdmin ? [
            { key: 'name', label: 'Name', type: 'text', value: user.name },
            { key: 'phone', label: 'Phone', type: 'text', value: user.phone },
            { key: 'address', label: 'Address', type: 'text', value: user.address },
            { key: 'dept', label: 'Department', type: 'text', value: user.dept },
            { key: 'designation', label: 'Designation', type: 'text', value: user.designation },
            { key: 'dob', label: 'Date of Birth', type: 'date', value: user.dob },
            { key: 'status', label: 'Status', type: 'select', value: user.status, options: ['active', 'inactive'] },
        ] : [
            { key: 'phone', label: 'Phone', type: 'text', value: user.phone },
            { key: 'address', label: 'Address', type: 'text', value: user.address },
        ];

        const formFields = fields.map(f => {
            if (f.type === 'select') {
                const opts = f.options.map(o => `<option value="${o}" ${f.value === o ? 'selected' : ''}>${o}</option>`).join('');
                return `<div class="form-group"><label class="form-label">${f.label}</label><select class="form-select" name="${f.key}">${opts}</select></div>`;
            }
            return `<div class="form-group"><label class="form-label">${f.label}</label><input class="form-input" type="${f.type}" name="${f.key}" value="${escapeHTML(f.value || '')}"></div>`;
        }).join('');

        const modalHTML = `
            <h2 style="margin-bottom:1.5rem">Edit Profile</h2>
            <form id="edit-profile-form">
                ${formFields}
                <div style="display:flex;gap:0.75rem;justify-content:flex-end;margin-top:1.5rem">
                    <button type="button" class="btn btn-ghost" id="cancel-edit">Cancel</button>
                    <button type="submit" class="btn btn-primary">Save Changes</button>
                </div>
            </form>
        `;

        showModal(modalHTML);

        setTimeout(() => {
            const form = $('#edit-profile-form');
            if (!form) return;

            $('#cancel-edit').addEventListener('click', hideModal);
            form.addEventListener('submit', e => {
                e.preventDefault();
                const updates = {};
                fields.forEach(f => {
                    const input = form.querySelector(`[name="${f.key}"]`);
                    if (input) updates[f.key] = input.value.trim();
                });

                if (updates.phone && !Utils.validatePhone(updates.phone)) {
                    showToast('Invalid phone number', 'error');
                    return;
                }

                Data.updateUser(userId, updates);
                hideModal();
                showToast('Profile updated!', 'success');
                renderProfile(userId);
            });
        }, 100);
    }

    // ======================== DIRECTORY (ADMIN) ========================

    function renderDirectory() {
        const employees = Data.getAllStaff();
        const depts = ['All', ...new Set(employees.map(e => e.dept).filter(Boolean))];

        const html = `
            <div class="page-header" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem">
                <div>
                    <h1 class="page-title">Employees</h1>
                    <p class="page-subtitle">${employees.length} team members</p>
                </div>
                <div class="form-input-wrapper" style="min-width:240px">
                    <input type="text" class="form-input" id="emp-search" placeholder="Search by name, ID or department..." value="${escapeHTML(searchTerm)}">
                </div>
            </div>

            <div class="filter-bar" id="dept-filters">
                ${depts.map(d => `<button class="filter-chip ${d === activeDept ? 'active' : ''}" data-dept="${escapeHTML(d)}">${escapeHTML(d)}</button>`).join('')}
            </div>

            <div class="table-container glass-card" style="margin-top:1rem">
                <table class="data-table" id="emp-table">
                    <thead><tr>
                        <th>Employee</th>
                        <th>ID</th>
                        <th>Department</th>
                        <th>Designation</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr></thead>
                    <tbody id="emp-tbody"></tbody>
                </table>
            </div>
        `;

        setContent('#main-content', html);
        setTimeout(() => {
            populateTable(employees);
            bindDirectoryEvents(employees);
        }, 150);
    }

    function populateTable(allEmployees) {
        let filtered = allEmployees;
        if (activeDept !== 'All') filtered = filtered.filter(e => e.dept === activeDept);
        if (searchTerm) {
            const q = searchTerm.toLowerCase();
            filtered = filtered.filter(e =>
                e.name.toLowerCase().includes(q) ||
                e.id.toLowerCase().includes(q) ||
                (e.dept || '').toLowerCase().includes(q)
            );
        }

        const tbody = $('#emp-tbody');
        if (!tbody) return;

        if (!filtered.length) {
            tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state">No employees found</div></td></tr>';
            return;
        }

        tbody.innerHTML = filtered.map(e => {
            const initials = e.name.split(' ').map(n => n[0]).join('').toUpperCase();
            return `
                <tr>
                    <td>
                        <div style="display:flex;align-items:center;gap:0.75rem">
                            <div class="table-avatar" style="background:linear-gradient(135deg,#8b5cf6,#06b6d4)">${initials}</div>
                            <span>${escapeHTML(e.name)}</span>
                        </div>
                    </td>
                    <td>${escapeHTML(e.id)}</td>
                    <td>${escapeHTML(e.dept || '—')}</td>
                    <td>${escapeHTML(e.designation || '—')}</td>
                    <td><span class="badge badge-${e.status === 'active' ? 'success' : 'danger'}">${escapeHTML(e.status)}</span></td>
                    <td><button class="btn btn-ghost btn-sm" data-view-id="${e.id}">${Icons.eye} View</button></td>
                </tr>
            `;
        }).join('');
    }

    function bindDirectoryEvents(employees) {
        const searchInput = $('#emp-search');
        if (searchInput) {
            searchInput.addEventListener('input', debounce(e => {
                searchTerm = e.target.value;
                populateTable(employees);
            }, 250));
        }

        const filters = $('#dept-filters');
        if (filters) {
            filters.addEventListener('click', e => {
                const chip = e.target.closest('.filter-chip');
                if (!chip) return;
                activeDept = chip.dataset.dept;
                filters.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                populateTable(employees);
            });
        }

        const tbody = $('#emp-tbody');
        if (tbody) {
            tbody.addEventListener('click', e => {
                const btn = e.target.closest('[data-view-id]');
                if (btn) location.hash = `#/employees/${btn.dataset.viewId}`;
            });
        }
    }

    return { render, renderProfile, renderDirectory };
})();
