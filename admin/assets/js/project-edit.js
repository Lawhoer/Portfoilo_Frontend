/**
 * Project Edit Logic
 * Handles image upload and lightbox.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Attach these methods to AdminApp so the HTML onclick handlers work
    if (window.AdminApp) {
        window.AdminApp.openLightbox = openLightbox;
        window.AdminApp.handleImageUpload = handleImageUpload;
    }
});

/**
 * Preview Image in Lightbox
 */
function openLightbox(src) {
    const existing = document.getElementById('admin-lightbox');
    if (existing) existing.remove();

    const lightbox = document.createElement('div');
    lightbox.id = 'admin-lightbox';
    lightbox.className = 'fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in cursor-zoom-out';

    lightbox.innerHTML = `
        <img src="${src}" class="max-w-full max-h-screen object-contain rounded-lg shadow-2xl">
        <button class="absolute top-4 right-4 text-white/50 hover:text-white transition-colors">
            <span class="material-symbols-outlined text-4xl">close</span>
        </button>
    `;

    document.body.appendChild(lightbox);
    document.body.style.overflow = 'hidden';

    // Close logic
    const close = () => {
        document.body.style.overflow = '';
        lightbox.remove();
    };

    lightbox.addEventListener('click', close);
}

/**
 * Handle Image Upload for Project Gallery
 */
function handleImageUpload(input) {
    if (!input.files || input.files.length === 0) return;

    const grid = document.getElementById('project-images-grid');
    const addBtnContainer = input.closest('label'); // The Add Button element

    Array.from(input.files).forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const src = e.target.result;

            const div = document.createElement('div');
            div.className = 'relative group rounded-xl overflow-hidden aspect-video bg-[#1a1a1a] border border-white/5 animate-fade-in';
            div.innerHTML = `
                <img src="${src}" 
                        class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105">
                
                <div class="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-3 transition-opacity duration-200 backdrop-blur-[2px]">
                    <button onclick="AdminApp.openLightbox(this.closest('.group').querySelector('img').src)" 
                            class="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white hover:text-[#c5a57a] transition-colors backdrop-blur-md" 
                            title="View Fullscreen">
                        <span class="material-symbols-outlined text-xl">visibility</span>
                    </button>
                    <button onclick="this.closest('.group').remove()" 
                            class="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-red-500/20 text-white hover:text-red-400 transition-colors backdrop-blur-md" 
                            title="Delete Image">
                        <span class="material-symbols-outlined text-xl">delete</span>
                    </button>
                </div>
            `;

            // Insert before the add button
            grid.insertBefore(div, addBtnContainer);
        };
        reader.readAsDataURL(file);
    });

    // Reset input
    input.value = '';
}
