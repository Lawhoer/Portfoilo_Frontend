/**
 * js/auth/auth.js
 * Handles login sequences, session verification, and logout routes.
 */
window.AdminAuth = {
    getToken() { return localStorage.getItem('admin_jwt'); },
    setToken(token) { localStorage.setItem('admin_jwt', token); },
    
    logout() { 
        localStorage.removeItem('admin_jwt'); 
        window.location.href = 'login.html'; 
    },

    async login(email, password) {
        try {
            // Note: relies on AdminAPI which should be loaded before this script.
            const data = await window.AdminAPI.request('/Admins/login', 'POST', { email, password, username: email });
            
            if (typeof data === 'string' && data.length > 20 && !data.includes('<!DOCTYPE') && !data.includes('<html')) {
                const cleanToken = data.replace(/['"]+/g, '');
                this.setToken(cleanToken); 
                return true;
            } else if (data && data.token) {
                const cleanToken = data.token.replace(/['"]+/g, '');
                this.setToken(cleanToken); 
                return true;
            }
            return false;
        } catch (e) {
            return false;
        }
    },

    // Token var mı ve süresi dolmamış mı? (İmzayı API doğrular)
    hasValidToken() {
        const token = this.getToken();
        if (!token) return false;
        try {
            const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
            const { exp } = JSON.parse(atob(payload));
            return typeof exp === 'number' && exp * 1000 > Date.now();
        } catch (e) {
            return false;
        }
    },

    isLoginPage() { return /\/login(\.html)?$/.test(window.location.pathname); },

    checkAuth() {
        if (!this.isLoginPage() && !this.hasValidToken()) this.logout();
    }
};

AdminAuth.checkAuth();

// Listen to Global 401s from AdminAPI (sayfadaki paralel isteklerde tek sefer çalışır)
window.addEventListener('admin:unauthorized', () => {
    AdminUI.showToast("Yetkisiz erişim veya oturum süresi doldu. Tekrar giriş yapın.", "error");
    setTimeout(() => { AdminAuth.logout(); }, 2000);
}, { once: true });

// Bind Logout Navigation
document.addEventListener('DOMContentLoaded', () => {
    const logoutTarget = document.querySelector('aside .btn-secondary');
    if (logoutTarget && logoutTarget.textContent.includes('Logout')) {
        logoutTarget.addEventListener('click', () => AdminAuth.logout());
    }
});
