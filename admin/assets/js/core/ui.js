/**
 * Güvenli HTML yardımcıları (XSS koruması)
 * innerHTML ile basılan şablonlarda API'den ya da kullanıcıdan gelen her değer bunlardan geçmelidir.
 */
// Metin ve tırnak içindeki öznitelik değerleri için
function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"'`]/g, c => `&#${c.charCodeAt(0)};`);
}

// Bağlantılar için: javascript:, data: gibi adresler '#' olur
function safeUrl(value) {
    const text = String(value ?? '').trim();
    if (!text) return '#';
    try {
        const { protocol } = new URL(text, window.location.href);
        const allowed = ['http:', 'https:', 'mailto:', 'tel:', window.location.protocol];
        return escapeHtml(allowed.includes(protocol) ? text : '#');
    } catch {
        return '#';
    }
}

// Satır içi onclick, id ve data-id içinde kullanılan kimlikler için: yalnızca harf, rakam, _ ve -
function safeId(value) {
    return String(value ?? '').replace(/[^\w-]/g, '');
}

// style="background-image:url('...')" içindeki adresler için
function safeCssUrl(value) {
    return escapeHtml(String(value ?? '').replace(/["'()\\\s<>]/g, c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')));
}

/**
 * js/core/ui.js
 * Strictly handles global DOM components, toasts, and helpers.
 */
window.AdminUI = {
    showToast(message, type = 'success') {
        const toastContainer = document.getElementById('toast-container');
        if (!toastContainer) return;
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = type === 'error' ? 'error' : (type === 'info' ? 'info' : 'check_circle');
        toast.innerHTML = `<span class="material-symbols-outlined text-xl">${icon}</span><span class="font-medium text-sm">${escapeHtml(message)}</span>`;
        toastContainer.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('hiding');
            toast.addEventListener('animationend', () => toast.remove());
        }, 3000);
    },

    setLoading(btnElement, isLoading, originalHtml = '') {
        if (!btnElement) return;
        if (isLoading) {
            btnElement.disabled = true;
            btnElement.dataset.originalHtml = btnElement.innerHTML;
            btnElement.innerHTML = `<span class="material-symbols-outlined animate-spin text-lg">progress_activity</span> <span>Loading...</span>`;
        } else {
            btnElement.disabled = false;
            btnElement.innerHTML = btnElement.dataset.originalHtml || originalHtml;
        }
    },

    initSidebar() {
        const currentPath = window.location.pathname;
        const filename = currentPath.split('/').pop() || 'dashboard.html';
        const navLinks = document.querySelectorAll('.sidebar-link');
        
        navLinks.forEach(link => {
            link.classList.remove('text-[#c5a57a]', 'bg-white/5');
            link.classList.add('text-gray-400');
            if (link.getAttribute('href') === filename) {
                link.classList.add('text-[#c5a57a]', 'bg-white/5');
                link.classList.remove('text-gray-400');
            }
        });
    },

    openLightbox(src) {
        const existing = document.getElementById('admin-lightbox');
        if (existing) existing.remove();
        const lb = document.createElement('div');
        lb.id = 'admin-lightbox';
        lb.className = 'fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out';
        lb.innerHTML = `<img src="${escapeHtml(src)}" class="max-w-full max-h-screen object-contain rounded-lg shadow-2xl"><button class="absolute top-4 right-4 text-white/50 hover:text-white transition-colors"><span class="material-symbols-outlined text-4xl">close</span></button>`;
        document.body.appendChild(lb);
        document.body.style.overflow = 'hidden';
        lb.addEventListener('click', () => { document.body.style.overflow = ''; lb.remove(); });
    },

    confirm({ title = 'Emin misin?', message = '', confirmText = 'Sil', cancelText = 'İptal' } = {}) {
        return new Promise(resolve => {
            document.getElementById('admin-confirm-modal')?.remove();

            const overlay = document.createElement('div');
            overlay.id = 'admin-confirm-modal';
            overlay.className = 'admin-confirm-overlay';
            overlay.innerHTML = `
                <div class="admin-confirm-box">
                    <div class="admin-confirm-icon">
                        <span class="material-symbols-outlined">delete_forever</span>
                    </div>
                    <p class="admin-confirm-title">${escapeHtml(title)}</p>
                    <p class="admin-confirm-message">${escapeHtml(message)}</p>
                    <div class="admin-confirm-actions">
                        <button class="admin-confirm-cancel">${escapeHtml(cancelText)}</button>
                        <button class="admin-confirm-ok">${escapeHtml(confirmText)}</button>
                    </div>
                </div>`;
            document.body.appendChild(overlay);
            requestAnimationFrame(() => overlay.classList.add('visible'));

            const close = (result) => {
                document.removeEventListener('keydown', onKey);
                overlay.classList.remove('visible');
                overlay.addEventListener('transitionend', () => overlay.remove(), { once: true });
                resolve(result);
            };

            overlay.querySelector('.admin-confirm-cancel').addEventListener('click', () => close(false));
            overlay.querySelector('.admin-confirm-ok').addEventListener('click',     () => close(true));
            overlay.addEventListener('click', e => { if (e.target === overlay) close(false); });

            const onKey = e => {
                if (e.key === 'Escape') close(false);
                if (e.key === 'Enter')  close(true);
            };
            document.addEventListener('keydown', onKey);
        });
    },

    handleImageUpload(input) {
        if (!input.files || input.files.length === 0) return;
        const grid = document.getElementById('project-images-grid');
        const addBtnContainer = input.closest('label');
        Array.from(input.files).forEach(file => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const src = e.target.result;
                const div = document.createElement('div');
                div.className = 'relative group rounded-xl overflow-hidden aspect-video bg-[#1a1a1a] border border-white/5 animate-fade-in';
                div.innerHTML = `<img src="${escapeHtml(src)}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"><div class="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-3 transition-opacity duration-200 backdrop-blur-[2px]"><button onclick="window.AdminUI.openLightbox(this.closest('.group').querySelector('img').src)" type="button" class="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white hover:text-[#c5a57a] transition-colors"><span class="material-symbols-outlined text-xl">visibility</span></button><button onclick="this.closest('.group').remove()" type="button" class="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-red-500/20 text-white hover:text-red-400 transition-colors"><span class="material-symbols-outlined text-xl">delete</span></button></div>`;
                grid.insertBefore(div, addBtnContainer);
            };
            reader.readAsDataURL(file);
        });
        input.value = '';
    }
};

// Global Bootstrapper for UI that applies to ALL pages
document.addEventListener('DOMContentLoaded', () => {
    AdminUI.initSidebar();
});
