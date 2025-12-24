/**
 * Admin Panel Logic
 * Handles global navigation active states and interactions.
 */

window.AdminApp = (function () {
    'use strict';

    /**
     * Initialize the application
     */
    function init() {
        setActiveSidebarLink();
        bindGlobalActions();
    }

    /**
     * Set active class on sidebar based on current URL
     */
    function setActiveSidebarLink() {
        const currentPath = window.location.pathname;
        const filename = currentPath.split('/').pop() || 'dashboard.html';

        const navLinks = document.querySelectorAll('.sidebar-link');
        navLinks.forEach(link => {
            // Remove hardcoded colors/bg first
            link.classList.remove('text-[#c5a57a]', 'bg-white/5');
            link.classList.add('text-gray-400');

            // Handle potential query params or relative paths cleanup
            const linkHref = link.getAttribute('href');
            if (linkHref === filename) {
                link.classList.add('text-[#c5a57a]', 'bg-white/5');
                link.classList.remove('text-gray-400');
            }
        });
    }

    /**
     * Bind global actions (Save, etc.)
     */
    function bindGlobalActions() {
        const saveButtons = document.querySelectorAll('.btn-save');
        saveButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const btnContent = btn.innerHTML;

                btn.innerHTML = `<span class="material-symbols-outlined animate-spin text-lg">progress_activity</span> <span>Saving...</span>`;
                btn.disabled = true;

                setTimeout(() => {
                    btn.innerHTML = `<span class="material-symbols-outlined text-lg">check</span> <span>Saved</span>`;

                    setTimeout(() => {
                        btn.innerHTML = btnContent;
                        btn.disabled = false;
                    }, 2000);

                    showToast('Changes saved successfully!', 'success');
                }, 800);
            });
        });
    }

    // Expose showToast for internal use
    function showToast(message, type = 'success') {
        const toastContainer = document.getElementById('toast-container');
        if (!toastContainer) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        let icon = 'check_circle';
        if (type === 'error') icon = 'error';
        if (type === 'info') icon = 'info';

        toast.innerHTML = `
            <span class="material-symbols-outlined text-xl">${icon}</span>
            <span class="font-medium text-sm">${message}</span>
        `;

        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('hiding');
            toast.addEventListener('animationend', () => {
                toast.remove();
            });
        }, 3000);
    }

    return {
        init: init,
        showToast: showToast
    };

})();

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    AdminApp.init();
});
