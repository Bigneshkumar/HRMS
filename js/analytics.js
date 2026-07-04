/* analytics.js — Team analytics with Canvas charts (admin only) */

const Analytics = (() => {
    const COLORS = {
        emerald: '#10b981',
        emeraldLight: 'rgba(16,185,129,0.15)',
        violet: '#8b5cf6',
        cyan: '#06b6d4',
        amber: '#f59e0b',
        rose: '#f43f5e',
        blue: '#3b82f6',
        slate: 'rgba(148,163,184,0.3)',
        grid: 'rgba(148,163,184,0.1)',
        text: 'rgba(148,163,184,0.8)',
        textBright: 'rgba(226,232,240,0.9)'
    };

    function setupCanvas(canvas) {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        return { ctx, w: rect.width, h: rect.height };
    }

    function drawAttendanceTrend(canvas) {
        const { ctx, w, h } = setupCanvas(canvas);
        const employees = Data.getAllStaff();
        const total = employees.length;
        const days = [];
        const today = new Date();

        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            const dayAttendance = Data.getAttendanceByDate(dateStr);
            const present = dayAttendance.filter(a => a.status === 'present' || a.status === 'half-day').length;
            days.push({
                label: Utils.formatDate(d, 'day'),
                rate: total > 0 ? (present / total) * 100 : 0
            });
        }

        const pad = { top: 30, right: 20, bottom: 40, left: 45 };
        const chartW = w - pad.left - pad.right;
        const chartH = h - pad.top - pad.bottom;

        // Grid lines
        ctx.strokeStyle = COLORS.grid;
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = pad.top + (chartH / 4) * i;
            ctx.beginPath();
            ctx.moveTo(pad.left, y);
            ctx.lineTo(w - pad.right, y);
            ctx.stroke();

            ctx.fillStyle = COLORS.text;
            ctx.font = '11px Inter, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(Math.round(100 - i * 25) + '%', pad.left - 8, y + 4);
        }

        // Data points
        const points = days.map((d, i) => ({
            x: pad.left + (chartW / (days.length - 1)) * i,
            y: pad.top + chartH - (d.rate / 100) * chartH
        }));

        // Fill area
        ctx.beginPath();
        ctx.moveTo(points[0].x, pad.top + chartH);
        points.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.lineTo(points[points.length - 1].x, pad.top + chartH);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + chartH);
        grad.addColorStop(0, 'rgba(16,185,129,0.25)');
        grad.addColorStop(1, 'rgba(16,185,129,0.02)');
        ctx.fillStyle = grad;
        ctx.fill();

        // Line
        ctx.beginPath();
        ctx.strokeStyle = COLORS.emerald;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
        ctx.stroke();

        // Dots
        points.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = COLORS.emerald;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
        });

        // X labels
        ctx.fillStyle = COLORS.text;
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'center';
        days.forEach((d, i) => {
            ctx.fillText(d.label, points[i].x, h - pad.bottom + 20);
        });
    }

    function drawDepartmentBreakdown(canvas) {
        const { ctx, w, h } = setupCanvas(canvas);
        const employees = Data.getAllStaff();
        const deptMap = {};
        employees.forEach(e => {
            deptMap[e.dept] = (deptMap[e.dept] || 0) + 1;
        });

        const depts = Object.entries(deptMap).sort((a, b) => b[1] - a[1]);
        const maxVal = Math.max(...depts.map(d => d[1]), 1);
        const barColors = [COLORS.violet, COLORS.cyan, COLORS.emerald, COLORS.amber, COLORS.rose, COLORS.blue];
        const pad = { top: 20, right: 30, bottom: 20, left: 100 };
        const barH = Math.min(32, (h - pad.top - pad.bottom) / depts.length - 10);
        const chartW = w - pad.left - pad.right;

        depts.forEach(([dept, count], i) => {
            const y = pad.top + i * (barH + 12);
            const barW = (count / maxVal) * chartW;
            const color = barColors[i % barColors.length];

            // Label
            ctx.fillStyle = COLORS.textBright;
            ctx.font = '12px Inter, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(dept, pad.left - 12, y + barH / 2 + 4);

            // Bar background
            ctx.fillStyle = COLORS.grid;
            ctx.beginPath();
            ctx.roundRect(pad.left, y, chartW, barH, 4);
            ctx.fill();

            // Bar
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.roundRect(pad.left, y, barW, barH, 4);
            ctx.fill();

            // Count
            ctx.fillStyle = COLORS.textBright;
            ctx.font = 'bold 12px Inter, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(count, pad.left + barW + 8, y + barH / 2 + 4);
        });
    }

    function drawLeaveUsage(canvas) {
        const { ctx, w, h } = setupCanvas(canvas);
        const leaves = Data.getLeaves().filter(l => l.status === 'approved');
        const typeCounts = { paid: 0, sick: 0, unpaid: 0 };

        leaves.forEach(l => {
            const days = Data.countDays(l.startDate, l.endDate);
            if (typeCounts[l.type] !== undefined) typeCounts[l.type] += days;
        });

        const data = [
            { label: 'Paid', value: typeCounts.paid, color: COLORS.emerald },
            { label: 'Sick', value: typeCounts.sick, color: COLORS.amber },
            { label: 'Unpaid', value: typeCounts.unpaid, color: COLORS.rose }
        ];

        const total = data.reduce((s, d) => s + d.value, 0) || 1;
        const cx = w / 2;
        const cy = h / 2 - 10;
        const radius = Math.min(cx, cy) - 30;
        const innerRadius = radius * 0.6;
        let startAngle = -Math.PI / 2;

        data.forEach(d => {
            const angle = (d.value / total) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(cx, cy, radius, startAngle, startAngle + angle);
            ctx.arc(cx, cy, innerRadius, startAngle + angle, startAngle, true);
            ctx.closePath();
            ctx.fillStyle = d.color;
            ctx.fill();
            startAngle += angle;
        });

        // Center text
        ctx.fillStyle = COLORS.textBright;
        ctx.font = 'bold 22px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(total, cx, cy + 2);
        ctx.font = '11px Inter, sans-serif';
        ctx.fillStyle = COLORS.text;
        ctx.fillText('Total Days', cx, cy + 18);

        // Legend
        const legendY = h - 25;
        let legendX = cx - (data.length * 70) / 2;
        data.forEach(d => {
            ctx.fillStyle = d.color;
            ctx.beginPath();
            ctx.arc(legendX + 6, legendY, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = COLORS.text;
            ctx.font = '11px Inter, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`${d.label} (${d.value})`, legendX + 15, legendY + 4);
            legendX += 80;
        });
    }

    function drawMonthlyAttendance(canvas) {
        const { ctx, w, h } = setupCanvas(canvas);
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();
        const employees = Data.getAllStaff();
        const totalEmp = employees.length;
        const daysInMonth = Utils.getDaysInMonth(year, month);

        const weekData = [];
        for (let week = 0; week < 4; week++) {
            let present = 0, absent = 0, daysCounted = 0;
            for (let d = week * 7 + 1; d <= Math.min((week + 1) * 7, daysInMonth); d++) {
                const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                const dayOfWeek = new Date(year, month, d).getDay();
                if (dayOfWeek === 0 || dayOfWeek === 6) continue;
                daysCounted++;
                const records = Data.getAttendanceByDate(date);
                const pCount = records.filter(r => r.status === 'present' || r.status === 'half-day').length;
                present += pCount;
                absent += totalEmp - pCount;
            }
            weekData.push({
                label: `Week ${week + 1}`,
                present: daysCounted > 0 ? Math.round(present / daysCounted) : 0,
                absent: daysCounted > 0 ? Math.round(absent / daysCounted) : 0
            });
        }

        const pad = { top: 30, right: 20, bottom: 50, left: 45 };
        const chartW = w - pad.left - pad.right;
        const chartH = h - pad.top - pad.bottom;
        const maxVal = Math.max(...weekData.map(d => Math.max(d.present, d.absent)), 1);
        const groupW = chartW / weekData.length;
        const barW = groupW * 0.28;

        // Grid
        ctx.strokeStyle = COLORS.grid;
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = pad.top + (chartH / 4) * i;
            ctx.beginPath();
            ctx.moveTo(pad.left, y);
            ctx.lineTo(w - pad.right, y);
            ctx.stroke();

            ctx.fillStyle = COLORS.text;
            ctx.font = '11px Inter, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(Math.round(maxVal - (maxVal / 4) * i), pad.left - 8, y + 4);
        }

        // Bars
        weekData.forEach((d, i) => {
            const gx = pad.left + groupW * i + groupW / 2;

            // Present bar
            const pH = (d.present / maxVal) * chartH;
            ctx.fillStyle = COLORS.emerald;
            ctx.beginPath();
            ctx.roundRect(gx - barW - 2, pad.top + chartH - pH, barW, pH, [4, 4, 0, 0]);
            ctx.fill();

            // Absent bar
            const aH = (d.absent / maxVal) * chartH;
            ctx.fillStyle = COLORS.rose;
            ctx.beginPath();
            ctx.roundRect(gx + 2, pad.top + chartH - aH, barW, aH, [4, 4, 0, 0]);
            ctx.fill();

            // Label
            ctx.fillStyle = COLORS.text;
            ctx.font = '11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(d.label, gx, h - pad.bottom + 20);
        });

        // Legend
        const ly = h - 12;
        ctx.fillStyle = COLORS.emerald;
        ctx.fillRect(w / 2 - 80, ly - 5, 10, 10);
        ctx.fillStyle = COLORS.text;
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('Present', w / 2 - 66, ly + 4);

        ctx.fillStyle = COLORS.rose;
        ctx.fillRect(w / 2 + 10, ly - 5, 10, 10);
        ctx.fillStyle = COLORS.text;
        ctx.fillText('Absent', w / 2 + 24, ly + 4);
    }

    function render() {
        const user = Data.getCurrentUser();
        if (!user || user.role !== 'admin') {
            Utils.setContent('#main-content', `
                <div class="empty-state">
                    <h3>Access Denied</h3>
                    <p>Analytics is only available for administrators.</p>
                </div>
            `);
            return;
        }

        const html = `
            <div class="page-header">
                <div>
                    <h1 class="page-title">Team Analytics</h1>
                    <p class="page-subtitle">Visual insights into team performance and trends</p>
                </div>
            </div>
            <div class="dashboard-grid">
                <div class="dashboard-card">
                    <h3 style="margin-bottom:1rem">Attendance Trend (7 Days)</h3>
                    <canvas id="chart-attendance-trend" style="width:100%;height:240px"></canvas>
                </div>
                <div class="dashboard-card">
                    <h3 style="margin-bottom:1rem">Department Breakdown</h3>
                    <canvas id="chart-dept-breakdown" style="width:100%;height:240px"></canvas>
                </div>
                <div class="dashboard-card">
                    <h3 style="margin-bottom:1rem">Leave Usage</h3>
                    <canvas id="chart-leave-usage" style="width:100%;height:240px"></canvas>
                </div>
                <div class="dashboard-card">
                    <h3 style="margin-bottom:1rem">Monthly Attendance</h3>
                    <canvas id="chart-monthly-attendance" style="width:100%;height:240px"></canvas>
                </div>
            </div>
        `;

        Utils.setContent('#main-content', html);

        setTimeout(() => {
            const trend = Utils.$('#chart-attendance-trend');
            const dept = Utils.$('#chart-dept-breakdown');
            const leave = Utils.$('#chart-leave-usage');
            const monthly = Utils.$('#chart-monthly-attendance');

            if (trend) drawAttendanceTrend(trend);
            if (dept) drawDepartmentBreakdown(dept);
            if (leave) drawLeaveUsage(leave);
            if (monthly) drawMonthlyAttendance(monthly);
        }, 200);
    }

    return { render };
})();
