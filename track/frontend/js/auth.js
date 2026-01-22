// Authentication module

let currentUser = null;

// Initialize auth
function initAuth() {
    // Check if user is logged in
    const token = getToken();
    if (token) {
        checkAuth();
    } else {
        showAuthSection();
    }
    
    // Setup event listeners
    setupAuthListeners();
}

// Setup auth event listeners
function setupAuthListeners() {
    // Tab switching
    document.querySelectorAll('.auth-tabs .tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tab = e.target.dataset.tab;
            switchAuthTab(tab);
        });
    });
    
    // Login form
    const loginForm = document.getElementById('login-form-element');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Register form
    const registerForm = document.getElementById('register-form-element');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
}

// Switch auth tab
function switchAuthTab(tab) {
    document.querySelectorAll('.auth-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelectorAll('.auth-form').forEach(form => {
        form.classList.remove('active');
    });
    
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    document.getElementById(`${tab}-form`).classList.add('active');
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    const errorDiv = document.getElementById('login-error');
    errorDiv.textContent = '';
    errorDiv.classList.remove('show');
    
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
        
        setToken(data.token);
        currentUser = data.user;
        showDashboard();
    } catch (error) {
        showError('login-error', error.message);
    }
}

// Handle register
async function handleRegister(e) {
    e.preventDefault();
    const errorDiv = document.getElementById('register-error');
    errorDiv.textContent = '';
    errorDiv.classList.remove('show');
    
    const username = document.getElementById('register-username').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    
    try {
        const data = await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ username, email, password })
        });
        
        setToken(data.token);
        currentUser = data.user;
        showDashboard();
    } catch (error) {
        showError('register-error', error.message);
    }
}

// Handle logout
function handleLogout() {
    removeToken();
    currentUser = null;
    showAuthSection();
}

// Check authentication
async function checkAuth() {
    try {
        const data = await apiRequest('/auth/me');
        currentUser = data.user;
        showDashboard();
    } catch (error) {
        removeToken();
        showAuthSection();
    }
}

// Show auth section
function showAuthSection() {
    document.getElementById('auth-section').style.display = 'block';
    document.getElementById('dashboard-section').style.display = 'none';
}

// Show dashboard
function showDashboard() {
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('dashboard-section').style.display = 'block';
    
    // Update user info
    const userInfo = document.getElementById('user-info');
    const logoutBtn = document.getElementById('logout-btn');
    if (currentUser) {
        userInfo.textContent = `Welcome, ${currentUser.username}`;
        logoutBtn.style.display = 'block';
    }
    
    // Load dashboard data
    if (typeof loadTransactions === 'function') loadTransactions();
    if (typeof loadCategories === 'function') loadCategories();
    if (typeof loadReports === 'function') loadReports();
}

// Get current user
function getCurrentUser() {
    return currentUser;
}
