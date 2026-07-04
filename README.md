# 🏢 Human Resource Management System (HRMS)

A premium, secure, and fully-featured Human Resource Management System built as a modern Single Page Application (SPA). This system manages employee records, attendance, leave requests, and payroll with an intuitive, glassmorphism-inspired dark mode UI.

## ✨ Features

- **Authentication**: Secure login/signup with password strength validation and account lockout protection.
- **Role-Based Access**: Distinct views and capabilities for `Admin` and `Employee` roles.
- **Dashboard**: Quick-access cards, real-time activity feed, and a unique daily **Mood Tracker**.
- **Employee Directory**: Manage profiles, job details, and salary structures.
- **Attendance**: 
  - One-click check-in/out
  - Daily, Weekly, and Monthly calendar views
  - GitHub-style 6-month contribution **Heatmap**
- **Leave Management**: Apply for leaves using an interactive calendar date picker, view balances, and approve/reject workflows.
- **Payroll**: Generate and view detailed salary slips.
- **Team Analytics**: Visual charts for attendance trends, department breakdowns, and leave usage (Admin only).
- **Notification Center**: Real-time in-app alerts for approvals and updates.

## 🚀 Run Locally

This application is built with vanilla HTML, CSS, and JS. It uses `localStorage` for data persistence, making it fully self-contained without needing a backend database.

You can run it using any static file server. For example, using Python:

```bash
# Start a local web server
python3 -m http.server 8000
```

Then open your browser and navigate to `http://localhost:8000`.

### 🔑 Demo Accounts

The system comes pre-seeded with sample data. You can log in using:

**Admin Account:**
- Email: `admin@hrms.com`
- Password: `Password1!`

**Employee Account:**
- Email: `priya@hrms.com`
- Password: `Password1!`

*(All seeded users have the password `Password1!`)*

## 🔒 Security

- **XSS Prevention**: Strict HTML escaping on all dynamic content rendering.
- **Password Hashing**: Client-side hashing using Web Crypto API (SHA-256 + salt).
- **Session Management**: Expiring session tokens.
- **Brute Force Protection**: Account locks out after 5 failed login attempts.
