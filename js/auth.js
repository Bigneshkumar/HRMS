/* auth.js — Authentication module */

const Auth = (() => {
    const { $, escapeHTML, sanitize, setContent, showToast, validateEmail, validatePassword, validateEmployeeId, generateSalt, hashPassword, generateToken, emit, Icons } = Utils;

    let currentView = 'login';

    function renderLogin() {
        currentView = 'login';
        const card = $('#auth-card');
        if (!card) return;

        card.innerHTML = `
            <div class="auth-header">
                <h1>Welcome Back</h1>
                <p>Sign in to your HRMS account</p>
            </div>
            <div class="auth-tabs">
                <button class="auth-tab active" data-tab="login">Sign In</button>
                <button class="auth-tab" data-tab="signup">Sign Up</button>
            </div>
            <form id="login-form" autocomplete="off">
                <div class="form-group">
                    <label class="form-label">Email</label>
                    <div class="form-input-wrapper">
                        <span class="input-icon">${Icons.mail}</span>
                        <input type="email" id="login-email" class="form-input" placeholder="you@company.com" required>
                    </div>
                    <span class="form-error" id="login-email-error"></span>
                </div>
                <div class="form-group">
                    <label class="form-label">Password</label>
                    <div class="form-input-wrapper">
                        <span class="input-icon">${Icons.lock}</span>
                        <input type="password" id="login-password" class="form-input" placeholder="Enter your password" required>
                        <button type="button" class="toggle-password" data-target="login-password">${Icons.eye}</button>
                    </div>
                    <span class="form-error" id="login-password-error"></span>
                </div>
                <button type="submit" class="btn btn-primary btn-block btn-lg">Sign In</button>
            </form>
            <div style="text-align:center; margin: var(--space-4) 0;">
                <span style="color:var(--text-tertiary); font-size:var(--fs-sm);">OR</span>
            </div>
            <div style="display:flex; gap:var(--space-3); margin-bottom:var(--space-4);">
                <button type="button" class="btn btn-ghost" id="btn-google-login" style="flex:1; border:1px solid var(--border-color-light);">${Icons.google} Google</button>
                <button type="button" class="btn btn-ghost" id="btn-phone-login" style="flex:1; border:1px solid var(--border-color-light);">${Icons.smartphone} Phone</button>
            </div>
            <p class="auth-footer">Don't have an account? <a href="#" id="goto-signup">Create one</a></p>
        `;

        bindAuthTabs();
        bindTogglePassword();

        $('#login-form').addEventListener('submit', handleLogin);
        $('#goto-signup').addEventListener('click', (e) => {
            e.preventDefault();
            renderSignup();
        });
        $('#btn-google-login')?.addEventListener('click', handleGoogleAuth);
        $('#btn-phone-login')?.addEventListener('click', renderPhoneAuth);
    }

    function renderSignup() {
        currentView = 'signup';
        const card = $('#auth-card');
        if (!card) return;

        card.innerHTML = `
            <div class="auth-header">
                <h1>Create Account</h1>
                <p>Join HRMS as a new member</p>
            </div>
            <div class="auth-tabs">
                <button class="auth-tab" data-tab="login">Sign In</button>
                <button class="auth-tab active" data-tab="signup">Sign Up</button>
            </div>
            <form id="signup-form" autocomplete="off">
                <div class="form-group">
                    <label class="form-label">Employee ID</label>
                    <div class="form-input-wrapper">
                        <span class="input-icon">${Icons.hash}</span>
                        <input type="text" id="signup-empid" class="form-input" placeholder="EMP011" required>
                    </div>
                    <span class="form-error" id="signup-empid-error"></span>
                </div>
                <div class="form-group">
                    <label class="form-label">Full Name</label>
                    <div class="form-input-wrapper">
                        <span class="input-icon">${Icons.user}</span>
                        <input type="text" id="signup-name" class="form-input" placeholder="Your full name" required>
                    </div>
                    <span class="form-error" id="signup-name-error"></span>
                </div>
                <div class="form-group">
                    <label class="form-label">Email</label>
                    <div class="form-input-wrapper">
                        <span class="input-icon">${Icons.mail}</span>
                        <input type="email" id="signup-email" class="form-input" placeholder="you@company.com" required>
                    </div>
                    <span class="form-error" id="signup-email-error"></span>
                </div>
                <div class="form-group">
                    <label class="form-label">Password</label>
                    <div class="form-input-wrapper">
                        <span class="input-icon">${Icons.lock}</span>
                        <input type="password" id="signup-password" class="form-input" placeholder="Create a strong password" required>
                        <button type="button" class="toggle-password" data-target="signup-password">${Icons.eye}</button>
                    </div>
                    <div class="password-strength" id="password-strength">
                        <div class="password-strength-bar"></div>
                        <div class="password-strength-bar"></div>
                        <div class="password-strength-bar"></div>
                        <div class="password-strength-bar"></div>
                    </div>
                    <span class="form-error" id="signup-password-error"></span>
                </div>
                <div class="form-group">
                    <label class="form-label">Confirm Password</label>
                    <div class="form-input-wrapper">
                        <span class="input-icon">${Icons.lock}</span>
                        <input type="password" id="signup-confirm" class="form-input" placeholder="Confirm your password" required>
                        <button type="button" class="toggle-password" data-target="signup-confirm">${Icons.eye}</button>
                    </div>
                    <span class="form-error" id="signup-confirm-error"></span>
                </div>
                <div class="form-group">
                    <label class="form-label">Role</label>
                    <select id="signup-role" class="form-select">
                        <option value="employee">Employee</option>
                        <option value="admin">HR</option>
                    </select>
                </div>
                <button type="submit" class="btn btn-primary btn-block btn-lg">Create Account</button>
            </form>
            <div style="text-align:center; margin: var(--space-4) 0;">
                <span style="color:var(--text-tertiary); font-size:var(--fs-sm);">OR</span>
            </div>
            <div style="display:flex; gap:var(--space-3); margin-bottom:var(--space-4);">
                <button type="button" class="btn btn-ghost" id="btn-google-signup" style="flex:1; border:1px solid var(--border-color-light);">${Icons.google} Google</button>
                <button type="button" class="btn btn-ghost" id="btn-phone-signup" style="flex:1; border:1px solid var(--border-color-light);">${Icons.smartphone} Phone</button>
            </div>
            <p class="auth-footer">Already have an account? <a href="#" id="goto-login">Sign in</a></p>
        `;

        bindAuthTabs();
        bindTogglePassword();

        $('#signup-password').addEventListener('input', updatePasswordStrength);
        $('#signup-form').addEventListener('submit', handleSignup);
        $('#goto-login').addEventListener('click', (e) => {
            e.preventDefault();
            renderLogin();
        });
        $('#btn-google-signup')?.addEventListener('click', handleGoogleAuth);
        $('#btn-phone-signup')?.addEventListener('click', renderPhoneAuth);
    }

    function bindAuthTabs() {
        document.querySelectorAll('.auth-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                if (tab.dataset.tab === 'login') renderLogin();
                else renderSignup();
            });
        });
    }

    function bindTogglePassword() {
        document.querySelectorAll('.toggle-password').forEach(btn => {
            btn.addEventListener('click', () => {
                const input = $(`#${btn.dataset.target}`);
                const isHidden = input.type === 'password';
                input.type = isHidden ? 'text' : 'password';
                btn.innerHTML = isHidden ? Icons.eyeOff : Icons.eye;
            });
        });
    }

    function updatePasswordStrength() {
        const password = $('#signup-password').value;
        const result = validatePassword(password);
        const bars = document.querySelectorAll('#password-strength .password-strength-bar');
        const colors = { weak: 'var(--danger)', medium: 'var(--warning)', strong: 'var(--success)' };
        const color = colors[result.strength];

        bars.forEach((bar, i) => {
            if (i < result.score) {
                bar.style.backgroundColor = color;
                bar.style.opacity = '1';
            } else {
                bar.style.backgroundColor = '';
                bar.style.opacity = '0.2';
            }
        });
    }

    function showFieldError(id, message) {
        const el = $(`#${id}`);
        if (!el) return;
        el.textContent = message;
        el.classList.add('visible');
    }

    function clearErrors() {
        document.querySelectorAll('.form-error').forEach(el => {
            el.textContent = '';
            el.classList.remove('visible');
        });
    }

    async function handleLogin(e) {
        e.preventDefault();
        clearErrors();

        const email = sanitize($('#login-email').value.toLowerCase());
        const password = $('#login-password').value;
        let hasError = false;

        if (!email || !validateEmail(email)) {
            showFieldError('login-email-error', 'Enter a valid email address');
            hasError = true;
        }
        if (!password) {
            showFieldError('login-password-error', 'Password is required');
            hasError = true;
        }
        if (hasError) return;

        if (Data.isAccountLocked(email)) {
            showFieldError('login-email-error', 'Account locked due to too many failed attempts. Try again in 15 minutes.');
            return;
        }

        const user = Data.getUserByEmail(email);
        if (!user) {
            Data.recordFailedLogin(email);
            showFieldError('login-email-error', 'Invalid email or password');
            return;
        }

        const hash = await hashPassword(password, user.passwordSalt);
        if (hash !== user.passwordHash) {
            const attempt = Data.recordFailedLogin(email);
            const remaining = 5 - attempt.count;
            if (remaining > 0) {
                showFieldError('login-password-error', `Invalid credentials. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`);
            } else {
                showFieldError('login-password-error', 'Account locked. Try again in 15 minutes.');
            }
            return;
        }

        Data.clearLoginAttempts(email);
        Data.setSession({
            userId: user.id,
            token: generateToken(),
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        });

        showToast(`Welcome back, ${escapeHTML(user.name)}!`, 'success');
        emit('auth:login', user);
    }

    async function handleSignup(e) {
        e.preventDefault();
        clearErrors();

        const empId = sanitize($('#signup-empid').value.trim());
        const name = sanitize($('#signup-name').value.trim());
        const email = sanitize($('#signup-email').value.toLowerCase().trim());
        const password = $('#signup-password').value;
        const confirm = $('#signup-confirm').value;
        const role = $('#signup-role').value;
        let hasError = false;

        if (!validateEmployeeId(empId)) {
            showFieldError('signup-empid-error', 'Employee ID must be 2-20 alphanumeric characters');
            hasError = true;
        }
        if (!name || name.length < 2) {
            showFieldError('signup-name-error', 'Full name is required');
            hasError = true;
        }
        if (!validateEmail(email)) {
            showFieldError('signup-email-error', 'Enter a valid email address');
            hasError = true;
        }
        if (Data.getUserByEmail(email)) {
            showFieldError('signup-email-error', 'An account with this email already exists');
            hasError = true;
        }

        const strength = validatePassword(password);
        if (!strength.valid) {
            showFieldError('signup-password-error', 'Password needs 8+ chars with uppercase, lowercase, number & special character');
            hasError = true;
        }
        if (password !== confirm) {
            showFieldError('signup-confirm-error', 'Passwords do not match');
            hasError = true;
        }
        if (hasError) return;

        const salt = generateSalt();
        const hash = await hashPassword(password, salt);

        Data.addUser({
            id: empId,
            name,
            email,
            role,
            passwordHash: hash,
            passwordSalt: salt,
            dept: '',
            designation: '',
            phone: '',
            address: '',
            dob: '',
            joinDate: new Date().toISOString().split('T')[0],
            salary: { basic: 0, hra: 0, da: 0, ta: 0, medical: 0, pf: 0, tax: 0 },
            status: 'active'
        });

        showToast('Account created successfully! Please sign in.', 'success');
        renderLogin();
    }

    function renderPhoneAuth() {
        currentView = 'phone';
        const card = $('#auth-card');
        if (!card) return;

        card.innerHTML = `
            <div class="auth-header">
                <h1>Phone Login</h1>
                <p>We'll send you a verification code</p>
            </div>
            <form id="phone-form" autocomplete="off">
                <div class="form-group">
                    <label class="form-label">Phone Number</label>
                    <div class="form-input-wrapper">
                        <span class="input-icon">${Icons.smartphone}</span>
                        <input type="tel" id="phone-input" class="form-input" placeholder="+1 234 567 8900" required>
                    </div>
                    <span class="form-error" id="phone-error"></span>
                </div>
                <button type="submit" class="btn btn-primary btn-block btn-lg">Send OTP</button>
            </form>
            <p class="auth-footer"><a href="#" id="goto-login">Back to Sign In</a></p>
        `;

        $('#phone-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const phone = sanitize($('#phone-input').value.trim());
            if (!validatePhone(phone)) {
                showFieldError('phone-error', 'Enter a valid phone number');
                return;
            }
            showToast('OTP sent to ' + escapeHTML(phone), 'success');
            renderOTPVerify(phone);
        });

        $('#goto-login').addEventListener('click', (e) => {
            e.preventDefault();
            renderLogin();
        });
    }

    function renderOTPVerify(phone) {
        const card = $('#auth-card');
        if (!card) return;

        card.innerHTML = `
            <div class="auth-header">
                <h1>Verify Code</h1>
                <p>Enter the code sent to ${escapeHTML(phone)}</p>
            </div>
            <form id="otp-form" autocomplete="off">
                <div class="form-group">
                    <label class="form-label">One-Time Password</label>
                    <div class="form-input-wrapper">
                        <span class="input-icon">${Icons.lock}</span>
                        <input type="text" id="otp-input" class="form-input" placeholder="123456" maxlength="6" required>
                    </div>
                    <span class="form-error" id="otp-error"></span>
                </div>
                <button type="submit" class="btn btn-primary btn-block btn-lg">Verify & Login</button>
            </form>
            <p class="auth-footer"><a href="#" id="goto-phone">Change Phone Number</a></p>
        `;

        $('#otp-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const otp = $('#otp-input').value.trim();
            if (otp !== '123456') {
                showFieldError('otp-error', 'Invalid OTP. Hint: 123456');
                return;
            }
            mockSocialLogin();
        });

        $('#goto-phone').addEventListener('click', (e) => {
            e.preventDefault();
            renderPhoneAuth();
        });
    }

    function handleGoogleAuth() {
        showToast('Redirecting to Google...', 'info');
        setTimeout(() => mockSocialLogin(), 800);
    }

    function mockSocialLogin() {
        // Mock login as a predefined employee for demo purposes
        const user = Data.getUserByEmail('priya@hrms.com') || Data.getUsers()[0];
        if (!user) return;
        Data.setSession({
            userId: user.id,
            token: generateToken(),
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        });
        showToast(\`Welcome back, \${escapeHTML(user.name)}!\`, 'success');
        emit('auth:login', user);
    }

    function init() {
        renderLogin();
    }

    return { renderLogin, renderSignup, init };
})();
