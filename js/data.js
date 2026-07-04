/* data.js — Storage layer & seed data */

const Data = (() => {
    const KEYS = {
        users: 'hrms_users',
        attendance: 'hrms_attendance',
        leaves: 'hrms_leaves',
        notifications: 'hrms_notifications',
        moods: 'hrms_moods',
        session: 'hrms_session',
        theme: 'hrms_theme',
        seeded: 'hrms_seeded'
    };

    function get(key) {
        try { return JSON.parse(localStorage.getItem(key)) || null; }
        catch { return null; }
    }

    function set(key, val) {
        localStorage.setItem(key, JSON.stringify(val));
    }

    // --- Users ---
    function getUsers() { return get(KEYS.users) || []; }
    function saveUsers(users) { set(KEYS.users, users); }

    function getUserById(id) {
        return getUsers().find(u => u.id === id);
    }

    function getUserByEmail(email) {
        return getUsers().find(u => u.email === email.toLowerCase());
    }

    function addUser(user) {
        const users = getUsers();
        users.push(user);
        saveUsers(users);
    }

    function updateUser(id, updates) {
        const users = getUsers();
        const idx = users.findIndex(u => u.id === id);
        if (idx === -1) return false;
        users[idx] = { ...users[idx], ...updates };
        saveUsers(users);
        return users[idx];
    }

    function getEmployees() {
        return getUsers().filter(u => u.role === 'employee');
    }

    function getAllStaff() {
        return getUsers().filter(u => u.status !== 'deleted');
    }

    // --- Attendance ---
    function getAttendance() { return get(KEYS.attendance) || []; }
    function saveAttendance(data) { set(KEYS.attendance, data); }

    function getAttendanceByUser(userId) {
        return getAttendance().filter(a => a.userId === userId);
    }

    function getAttendanceByDate(date) {
        return getAttendance().filter(a => a.date === date);
    }

    function getTodayAttendance(userId) {
        const today = Utils.getToday();
        return getAttendance().find(a => a.userId === userId && a.date === today);
    }

    function checkIn(userId) {
        const records = getAttendance();
        const today = Utils.getToday();
        const existing = records.find(a => a.userId === userId && a.date === today);
        if (existing && existing.checkIn) return null; // already checked in

        const now = new Date().toISOString();
        if (existing) {
            existing.checkIn = now;
            existing.status = 'present';
        } else {
            records.push({
                id: Utils.generateId(),
                userId, date: today,
                checkIn: now, checkOut: null,
                status: 'present', hours: 0
            });
        }
        saveAttendance(records);
        return getTodayAttendance(userId);
    }

    function checkOut(userId) {
        const records = getAttendance();
        const today = Utils.getToday();
        const rec = records.find(a => a.userId === userId && a.date === today);
        if (!rec || !rec.checkIn || rec.checkOut) return null;

        rec.checkOut = new Date().toISOString();
        const hrs = (new Date(rec.checkOut) - new Date(rec.checkIn)) / 3600000;
        rec.hours = Math.round(hrs * 100) / 100;
        rec.status = hrs < 4 ? 'half-day' : 'present';
        saveAttendance(records);
        return rec;
    }

    // --- Leaves ---
    function getLeaves() { return get(KEYS.leaves) || []; }
    function saveLeaves(data) { set(KEYS.leaves, data); }

    function getLeavesByUser(userId) {
        return getLeaves().filter(l => l.userId === userId);
    }

    function getPendingLeaves() {
        return getLeaves().filter(l => l.status === 'pending');
    }

    function addLeave(leave) {
        const leaves = getLeaves();
        leaves.push(leave);
        saveLeaves(leaves);
    }

    function updateLeave(id, updates) {
        const leaves = getLeaves();
        const idx = leaves.findIndex(l => l.id === id);
        if (idx === -1) return false;
        leaves[idx] = { ...leaves[idx], ...updates };
        saveLeaves(leaves);
        return leaves[idx];
    }

    function getLeaveBalance(userId) {
        const user = getUserById(userId);
        if (!user) return { paid: 12, sick: 6, unpaid: 10 };
        const bal = { paid: 12, sick: 6, unpaid: 10 };
        const approved = getLeavesByUser(userId).filter(l => l.status === 'approved');
        approved.forEach(l => {
            const days = countDays(l.startDate, l.endDate);
            if (bal[l.type] !== undefined) bal[l.type] = Math.max(0, bal[l.type] - days);
        });
        return bal;
    }

    function countDays(start, end) {
        const s = new Date(start), e = new Date(end);
        return Math.max(1, Math.ceil((e - s) / 86400000) + 1);
    }

    // --- Notifications ---
    function getNotifications(userId) {
        return (get(KEYS.notifications) || []).filter(n => n.userId === userId);
    }

    function addNotification(notif) {
        const all = get(KEYS.notifications) || [];
        all.unshift(notif);
        if (all.length > 100) all.length = 100;
        set(KEYS.notifications, all);
    }

    function markNotifRead(id) {
        const all = get(KEYS.notifications) || [];
        const n = all.find(x => x.id === id);
        if (n) n.read = true;
        set(KEYS.notifications, all);
    }

    function markAllRead(userId) {
        const all = get(KEYS.notifications) || [];
        all.forEach(n => { if (n.userId === userId) n.read = true; });
        set(KEYS.notifications, all);
    }

    // --- Moods ---
    function getMoods(userId) {
        return (get(KEYS.moods) || []).filter(m => m.userId === userId);
    }

    function setMood(userId, mood) {
        const all = get(KEYS.moods) || [];
        const today = Utils.getToday();
        const idx = all.findIndex(m => m.userId === userId && m.date === today);
        if (idx >= 0) all[idx].mood = mood;
        else all.push({ userId, date: today, mood });
        set(KEYS.moods, all);
    }

    function getTodayMood(userId) {
        const today = Utils.getToday();
        return (get(KEYS.moods) || []).find(m => m.userId === userId && m.date === today);
    }

    // --- Session ---
    function getSession() { return get(KEYS.session); }
    function setSession(s) { set(KEYS.session, s); }
    function clearSession() { localStorage.removeItem(KEYS.session); }

    function getCurrentUser() {
        const session = getSession();
        if (!session) return null;
        if (new Date(session.expiresAt) < new Date()) {
            clearSession();
            return null;
        }
        return getUserById(session.userId);
    }

    // --- Theme ---
    function getTheme() { return get(KEYS.theme) || 'dark'; }
    function setTheme(t) { set(KEYS.theme, t); }

    // --- Login Attempts ---
    function getLoginAttempts(email) {
        const data = get('hrms_login_attempts') || {};
        return data[email] || { count: 0, lockedUntil: null };
    }

    function recordFailedLogin(email) {
        const data = get('hrms_login_attempts') || {};
        const entry = data[email] || { count: 0, lockedUntil: null };
        entry.count++;
        if (entry.count >= 5) {
            entry.lockedUntil = new Date(Date.now() + 15 * 60000).toISOString();
        }
        data[email] = entry;
        set('hrms_login_attempts', data);
        return entry;
    }

    function clearLoginAttempts(email) {
        const data = get('hrms_login_attempts') || {};
        delete data[email];
        set('hrms_login_attempts', data);
    }

    function isAccountLocked(email) {
        const entry = getLoginAttempts(email);
        if (entry.lockedUntil && new Date(entry.lockedUntil) > new Date()) return true;
        if (entry.lockedUntil && new Date(entry.lockedUntil) <= new Date()) {
            clearLoginAttempts(email);
        }
        return false;
    }

    // --- Seed Data ---
    function seed() {
        if (get(KEYS.seeded)) return;

        const depts = ['Engineering', 'HR', 'Marketing', 'Finance', 'Design'];
        const designations = ['Software Engineer', 'HR Manager', 'Marketing Lead', 'Financial Analyst', 'UI Designer', 'Senior Developer', 'Team Lead', 'Junior Developer'];

        const seedUsers = [
            { id: 'EMP001', name: 'Aarav Sharma', email: 'admin@hrms.com', role: 'admin', dept: 'HR', designation: 'HR Manager', phone: '+91 98765 43210', address: '42 MG Road, Bangalore', dob: '1990-03-15', joinDate: '2022-01-10', salary: { basic: 75000, hra: 30000, da: 15000, ta: 5000, medical: 3000, pf: 9000, tax: 12000 }, status: 'active' },
            { id: 'EMP002', name: 'Priya Patel', email: 'priya@hrms.com', role: 'employee', dept: 'Engineering', designation: 'Senior Developer', phone: '+91 87654 32109', address: '15 Koramangala, Bangalore', dob: '1993-07-22', joinDate: '2022-06-15', salary: { basic: 65000, hra: 26000, da: 13000, ta: 4000, medical: 3000, pf: 7800, tax: 9500 }, status: 'active' },
            { id: 'EMP003', name: 'Rohan Gupta', email: 'rohan@hrms.com', role: 'employee', dept: 'Engineering', designation: 'Software Engineer', phone: '+91 76543 21098', address: '28 HSR Layout, Bangalore', dob: '1995-11-08', joinDate: '2023-02-01', salary: { basic: 55000, hra: 22000, da: 11000, ta: 3500, medical: 3000, pf: 6600, tax: 7000 }, status: 'active' },
            { id: 'EMP004', name: 'Ananya Singh', email: 'ananya@hrms.com', role: 'employee', dept: 'Marketing', designation: 'Marketing Lead', phone: '+91 65432 10987', address: '9 Indiranagar, Bangalore', dob: '1992-05-30', joinDate: '2022-09-20', salary: { basic: 60000, hra: 24000, da: 12000, ta: 4000, medical: 3000, pf: 7200, tax: 8500 }, status: 'active' },
            { id: 'EMP005', name: 'Vikram Reddy', email: 'vikram@hrms.com', role: 'employee', dept: 'Finance', designation: 'Financial Analyst', phone: '+91 54321 09876', address: '33 Whitefield, Bangalore', dob: '1991-09-12', joinDate: '2023-04-10', salary: { basic: 58000, hra: 23200, da: 11600, ta: 3800, medical: 3000, pf: 6960, tax: 8000 }, status: 'active' },
            { id: 'EMP006', name: 'Meera Nair', email: 'meera@hrms.com', role: 'employee', dept: 'Design', designation: 'UI Designer', phone: '+91 43210 98765', address: '17 JP Nagar, Bangalore', dob: '1996-01-25', joinDate: '2023-07-01', salary: { basic: 50000, hra: 20000, da: 10000, ta: 3000, medical: 3000, pf: 6000, tax: 6000 }, status: 'active' },
            { id: 'EMP007', name: 'Arjun Kumar', email: 'arjun@hrms.com', role: 'employee', dept: 'Engineering', designation: 'Team Lead', phone: '+91 32109 87654', address: '5 Electronic City, Bangalore', dob: '1989-12-05', joinDate: '2021-11-15', salary: { basic: 80000, hra: 32000, da: 16000, ta: 5000, medical: 3000, pf: 9600, tax: 14000 }, status: 'active' },
            { id: 'EMP008', name: 'Kavya Iyer', email: 'kavya@hrms.com', role: 'employee', dept: 'HR', designation: 'HR Coordinator', phone: '+91 21098 76543', address: '22 Marathahalli, Bangalore', dob: '1994-08-18', joinDate: '2023-01-05', salary: { basic: 45000, hra: 18000, da: 9000, ta: 3000, medical: 3000, pf: 5400, tax: 5000 }, status: 'active' },
            { id: 'EMP009', name: 'Rahul Verma', email: 'rahul@hrms.com', role: 'employee', dept: 'Engineering', designation: 'Junior Developer', phone: '+91 10987 65432', address: '11 BTM Layout, Bangalore', dob: '1998-04-02', joinDate: '2024-01-15', salary: { basic: 40000, hra: 16000, da: 8000, ta: 2500, medical: 3000, pf: 4800, tax: 3500 }, status: 'active' },
            { id: 'EMP010', name: 'Sneha Das', email: 'sneha@hrms.com', role: 'employee', dept: 'Marketing', designation: 'Content Specialist', phone: '+91 09876 54321', address: '7 Jayanagar, Bangalore', dob: '1997-06-14', joinDate: '2024-03-01', salary: { basic: 42000, hra: 16800, da: 8400, ta: 2800, medical: 3000, pf: 5040, tax: 4000 }, status: 'active' }
        ];

        // Hash passwords (all default to "Password1!")
        const salt = 'defaultsalt1234';
        seedUsers.forEach(u => {
            u.passwordSalt = salt;
            u.passwordHash = ''; // Will be set async
        });

        saveUsers(seedUsers);

        // Seed attendance for last 30 days
        const attendance = [];
        const today = new Date();
        seedUsers.forEach(u => {
            for (let i = 30; i >= 0; i--) {
                const d = new Date(today);
                d.setDate(d.getDate() - i);
                if (d.getDay() === 0 || d.getDay() === 6) continue; // skip weekends
                const dateStr = d.toISOString().split('T')[0];
                const rand = Math.random();
                let status = 'present', checkIn = null, checkOut = null;
                if (rand < 0.08) status = 'absent';
                else if (rand < 0.12) status = 'half-day';
                else if (rand < 0.18) status = 'leave';

                if (status !== 'absent' && status !== 'leave') {
                    const h = 8 + Math.floor(Math.random() * 2);
                    const m = Math.floor(Math.random() * 45);
                    checkIn = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).toISOString();
                    const outH = status === 'half-day' ? h + 4 : h + 8 + Math.floor(Math.random() * 2);
                    checkOut = new Date(d.getFullYear(), d.getMonth(), d.getDate(), outH, Math.floor(Math.random() * 50)).toISOString();
                }

                attendance.push({
                    id: Utils.generateId(),
                    userId: u.id, date: dateStr,
                    checkIn, checkOut,
                    status,
                    hours: checkIn && checkOut ? Math.round((new Date(checkOut) - new Date(checkIn)) / 3600000 * 100) / 100 : 0
                });
            }
        });
        saveAttendance(attendance);

        // Seed some leaves
        const leaveTypes = ['paid', 'sick', 'unpaid'];
        const leaveData = [
            { userId: 'EMP002', type: 'paid', startDate: '2026-06-20', endDate: '2026-06-22', reason: 'Family function', status: 'approved', adminComment: 'Approved. Enjoy!' },
            { userId: 'EMP003', type: 'sick', startDate: '2026-06-28', endDate: '2026-06-29', reason: 'Feeling unwell', status: 'approved', adminComment: 'Get well soon' },
            { userId: 'EMP004', type: 'paid', startDate: '2026-07-10', endDate: '2026-07-12', reason: 'Vacation trip', status: 'pending', adminComment: '' },
            { userId: 'EMP005', type: 'unpaid', startDate: '2026-07-05', endDate: '2026-07-05', reason: 'Personal work', status: 'pending', adminComment: '' },
            { userId: 'EMP006', type: 'sick', startDate: '2026-06-15', endDate: '2026-06-15', reason: 'Doctor appointment', status: 'approved', adminComment: 'Approved' },
            { userId: 'EMP009', type: 'paid', startDate: '2026-07-08', endDate: '2026-07-11', reason: 'Hometown visit', status: 'pending', adminComment: '' },
            { userId: 'EMP007', type: 'paid', startDate: '2026-06-10', endDate: '2026-06-12', reason: 'Wedding ceremony', status: 'rejected', adminComment: 'Critical deadline that week' },
        ];
        const leaves = leaveData.map(l => ({
            id: Utils.generateId(),
            ...l,
            appliedOn: new Date(Date.now() - Math.random() * 10 * 86400000).toISOString()
        }));
        saveLeaves(leaves);

        // Seed notifications
        const notifs = [
            { userId: 'EMP001', text: 'New leave request from Ananya Singh', type: 'leave', icon: '📋', read: false },
            { userId: 'EMP001', text: 'New leave request from Vikram Reddy', type: 'leave', icon: '📋', read: false },
            { userId: 'EMP001', text: 'Rahul Verma applied for 4 days leave', type: 'leave', icon: '📋', read: false },
            { userId: 'EMP002', text: 'Your leave has been approved', type: 'success', icon: '✅', read: true },
            { userId: 'EMP003', text: 'Your sick leave has been approved', type: 'success', icon: '✅', read: true },
            { userId: 'EMP007', text: 'Your leave request was rejected', type: 'alert', icon: '❌', read: false },
        ];
        notifs.forEach((n, i) => {
            addNotification({
                id: Utils.generateId(),
                ...n,
                createdAt: new Date(Date.now() - i * 3600000).toISOString()
            });
        });

        set(KEYS.seeded, true);

        // Hash the default password for all users
        hashDefaultPasswords();
    }

    async function hashDefaultPasswords() {
        const users = getUsers();
        const salt = 'defaultsalt1234';
        const hash = await Utils.hashPassword('Password1!', salt);
        users.forEach(u => { u.passwordHash = hash; u.passwordSalt = salt; });
        saveUsers(users);
    }

    // --- Export/Import ---
    function exportData() {
        const data = {};
        Object.entries(KEYS).forEach(([k, v]) => {
            if (k !== 'session') data[k] = get(v);
        });
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `hrms-backup-${Utils.getToday()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    return {
        seed,
        getUsers, saveUsers, getUserById, getUserByEmail, addUser, updateUser, getEmployees, getAllStaff,
        getAttendance, getAttendanceByUser, getAttendanceByDate, getTodayAttendance, checkIn, checkOut,
        getLeaves, getLeavesByUser, getPendingLeaves, addLeave, updateLeave, getLeaveBalance, countDays,
        getNotifications, addNotification, markNotifRead, markAllRead,
        getMoods, setMood, getTodayMood,
        getSession, setSession, clearSession, getCurrentUser,
        getTheme, setTheme,
        getLoginAttempts, recordFailedLogin, clearLoginAttempts, isAccountLocked,
        exportData, KEYS
    };
})();
