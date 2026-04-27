/**
 * js/pages/login.js
 */
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = loginForm.querySelector('button');
            const email = document.getElementById('email').value;
            const pass = document.getElementById('password').value;
            
            AdminUI.setLoading(btn, true);
            
            const success = await AdminAuth.login(email, pass);
            if (success) {
                AdminUI.showToast('Login successful', 'success');
                setTimeout(() => window.location.href = 'dashboard.html', 1000);
            } else {
                AdminUI.showToast('Invalid credentials', 'error');
                AdminUI.setLoading(btn, false, `<span class="flex items-center gap-2">Sign In <span class="material-symbols-outlined group-hover:translate-x-1 transition-transform">login</span></span>`);
            }
        });
    }
});
