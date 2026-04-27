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

    checkAuth() {
        // TEMPORARILY DISABLED FOR TESTING
    }
};

// AdminAuth.checkAuth(); // Deactivated

// Listen to Global 401s from AdminAPI (Deactivated for testing)
// window.addEventListener('admin:unauthorized', () => {
//    AdminUI.showToast("Yetkisiz erişim veya oturum süresi doldu. Tekrar giriş yapın.", "error");
//    setTimeout(() => { AdminAuth.logout(); }, 2000);
// });

// Bind Logout Navigation
document.addEventListener('DOMContentLoaded', () => {
    const logoutTarget = document.querySelector('aside .btn-secondary');
    if (logoutTarget && logoutTarget.textContent.includes('Logout')) {
        logoutTarget.addEventListener('click', () => AdminAuth.logout());
    }
});
