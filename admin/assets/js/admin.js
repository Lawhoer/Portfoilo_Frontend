/**
 * Admin Panel Logic
 * Handles global navigation active states and interactions.
 */

const AdminApp = (function () {
    'use strict';

    // Elements
    const saveButtons = document.querySelectorAll('.btn-save');
    const toastContainer = document.getElementById('toast-container');

    /**
     * Initialize the application
     */
    function init() {
        setActiveSidebarLink();
        bindGlobalActions();
        bindStatusToggles();
        bindTrafficToggles();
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

            const linkHref = link.getAttribute('href');
            if (linkHref === filename) {
                link.classList.add('text-[#c5a57a]', 'bg-white/5');
                link.classList.remove('text-gray-400');
            }
        });
    }

    /**
     * Bind Status Dropdown Logic to Global Dropdown
     */
    function bindStatusToggles() {
        // Create Global Dropdown if not exists
        let dropdownMenu = document.getElementById('global-status-dropdown');
        if (!dropdownMenu) {
            dropdownMenu = document.createElement('div');
            dropdownMenu.id = 'global-status-dropdown';
            // Initially hidden, fixed positioning z-50
            dropdownMenu.className = 'status-menu hidden fixed bg-[#0c1419] border border-white/10 rounded-lg shadow-xl z-[9999] overflow-hidden w-48 transition-all duration-200';
            document.body.appendChild(dropdownMenu);
            renderGlobalDropdown(); // Populate initially
        }

        let currentActiveBtn = null;

        // Handle clicking a Status Button
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('.status-btn');

            // If clicking a status button
            if (btn) {
                e.stopPropagation();

                // If clicking the same button, toggle off
                if (currentActiveBtn === btn && !dropdownMenu.classList.contains('hidden')) {
                    dropdownMenu.classList.add('hidden');
                    currentActiveBtn = null;
                    return;
                }

                currentActiveBtn = btn;

                // Position the menu with collision detection
                const rect = btn.getBoundingClientRect();
                const menuWidth = 192; // w-48 is 12rem = 192px

                // Measure height accurately
                dropdownMenu.style.visibility = 'hidden';
                dropdownMenu.classList.remove('hidden');
                const menuHeight = dropdownMenu.offsetHeight;
                dropdownMenu.classList.add('hidden');
                dropdownMenu.style.visibility = '';

                let top = rect.bottom + window.scrollY + 8;
                let left = rect.left + window.scrollX;

                // Check Right Edge
                if (left + menuWidth > window.innerWidth - 20) {
                    left = (rect.right + window.scrollX) - menuWidth;
                }

                // Check Bottom Edge (if it would go off screen, flip to top)
                // Use a larger buffer (e.g. 150px) to decide when to flip
                if (window.innerHeight - rect.bottom < 150) {
                    // Position above: Top of button - height of menu - 8px gap
                    top = rect.top + window.scrollY - menuHeight - 8;
                }

                dropdownMenu.style.top = `${top}px`;
                dropdownMenu.style.left = `${left}px`;
                dropdownMenu.classList.remove('hidden');

                // Recalculate height after showing just in case and adjust if needed (optional refinement)
                // const finalHeight = dropdownMenu.offsetHeight;
                // if (window.innerHeight - rect.bottom < finalHeight + 20) { ... }
                return;
            }

            // If clicking inside the dropdown
            const menuClick = e.target.closest('#global-status-dropdown');
            if (menuClick) {
                // If it's an option
                const optionBtn = e.target.closest('[data-value]');
                if (optionBtn && currentActiveBtn) {
                    const value = optionBtn.dataset.value;
                    const color = optionBtn.dataset.color;
                    const label = optionBtn.textContent.trim();

                    // Update UI
                    updateStatusButton(currentActiveBtn, label, color, value);

                    dropdownMenu.classList.add('hidden');
                    currentActiveBtn = null;
                    showToast(`Status updated to ${label}`, 'success');
                }

                // If manage button
                const manageBtn = e.target.closest('.btn-manage-status');
                if (manageBtn) {
                    dropdownMenu.classList.add('hidden');
                    currentActiveBtn = null;
                    openManageStatusModal();
                }
                return;
            }

            // Click outside
            if (!dropdownMenu.classList.contains('hidden')) {
                dropdownMenu.classList.add('hidden');
                currentActiveBtn = null;
            }
        });
    }

    /**
     * Bind Traffic Period Toggles (Dashboard)
     */
    function bindTrafficToggles() {
        const container = document.getElementById('traffic-periods');
        if (!container) return;

        const buttons = container.querySelectorAll('.traffic-period-btn');

        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                // Reset all
                buttons.forEach(b => {
                    b.className = 'traffic-period-btn px-3 py-1.5 rounded-md hover:text-white text-gray-400 transition-colors';
                });

                // Set active
                btn.className = 'traffic-period-btn px-3 py-1.5 rounded-md bg-[#c5a57a] text-[#0c1419] shadow-sm';
            });
        });
    }

    /**
     * Helper to update button style
     */
    function updateStatusButton(btn, label, color, value) {
        let colorClasses = "";
        let dotColor = "";

        if (color === 'green') {
            colorClasses = "bg-green-900/30 text-green-300 border-green-800 hover:bg-green-900/50";
            dotColor = "bg-green-500";
        } else if (color === 'yellow') {
            colorClasses = "bg-yellow-900/30 text-yellow-300 border-yellow-800 hover:bg-yellow-900/50";
            dotColor = "bg-yellow-500";
        } else if (color === 'gray') {
            colorClasses = "bg-gray-800/30 text-gray-300 border-gray-700 hover:bg-gray-800/50";
            dotColor = "bg-gray-500";
        } else {
            // Fallback/Custom Color logic
            // We use dynamic styles for custom colors since Tailwind classes are fixed
            colorClasses = "border-white/10 text-white hover:bg-white/5";
            // Ideally we'd map hex to approximate classes or just use inline styles if valid
            // For simplicity in this demo, we'll try to stick to the requested colors or just use the inline style on the dot
            // But if it's a new status, it might pass a hex code.
            dotColor = ""; // handled via style
        }

        // If it's a recognised color, use classes. If custom hex, we need inline styles.
        // The previous logic used 'green', 'yellow' etc. 
        // New logic passes hex code as reference or ID? 
        // Let's refine updateStatusButton to handle arbitrary hex codes better.

        const isPreserved = ['green', 'yellow', 'gray'].includes(color);

        if (isPreserved) {
            // ... existing logic ...
        } else {
            // Custom color handling
            colorClasses = "bg-opacity-20 border-opacity-50 hover:bg-opacity-30 border text-white";
            // We need to apply the color roughly
            btn.style.backgroundColor = `${color}33`; // 20% opacity
            btn.style.borderColor = `${color}80`; // 50% opacity
        }

        // Reset classes
        // Note: We might be overwriting manual styles from above if we use className
        // Let's keep it simple: simpler className and assume standard colors for now or apply inline

        if (isPreserved) {
            btn.style = ""; // Reset inline
            btn.className = `status-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer w-full justify-between ${colorClasses}`;
            btn.innerHTML = `
                <div class="flex items-center gap-1.5">
                    <span class="h-1.5 w-1.5 rounded-full ${dotColor}"></span>
                    <span class="status-label">${label}</span>
                </div>
                <span class="material-symbols-outlined text-sm">expand_more</span>
            `;
        } else {
            btn.className = `status-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer w-full justify-between text-white border-white/20 hover:bg-white/10`;
            btn.innerHTML = `
                <div class="flex items-center gap-1.5">
                    <span class="h-1.5 w-1.5 rounded-full" style="background-color: ${color}"></span>
                    <span class="status-label">${label}</span>
                </div>
                <span class="material-symbols-outlined text-sm">expand_more</span>
            `;
        }

        // Update data attributes for persistence if needed
        btn.dataset.currentValue = value;
        btn.dataset.currentColor = color;
    }

    // -- Status Management Data Logic --

    /**
     * Get statuses from LocalStorage or default
     */
    function getStatuses() {
        const stored = localStorage.getItem('admin_statuses');
        if (stored) {
            return JSON.parse(stored);
        }
        // Defaults
        return [
            { id: 'published', label: 'Published', color: 'green', value: 'published' },
            { id: 'draft', label: 'Draft', color: 'yellow', value: 'draft' },
            { id: 'archived', label: 'Archived', color: 'gray', value: 'archived' }
        ];
    }

    /**
     * Save statuses to LocalStorage
     */
    function saveStatuses(statuses) {
        localStorage.setItem('admin_statuses', JSON.stringify(statuses));
        renderGlobalDropdown(); // Refresh UI
    }

    /**
     * Render the Global Dropdown options from current data
     */
    function renderGlobalDropdown() {
        const dropdown = document.getElementById('global-status-dropdown');
        if (!dropdown) return;

        const statuses = getStatuses();
        let html = '<div class="py-1">';

        statuses.forEach(status => {
            // For default colors, we map to tailwind classes if possible
            let dotStyle = `background-color: ${status.color}`;
            if (['green', 'yellow', 'gray'].includes(status.color)) {
                if (status.color === 'green') dotStyle = 'background-color: #22c55e'; // green-500
                if (status.color === 'yellow') dotStyle = 'background-color: #eab308'; // yellow-500
                if (status.color === 'gray') dotStyle = 'background-color: #6b7280'; // gray-500
            }

            html += `
                <button class="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-white/5 hover:text-white flex items-center gap-2" 
                    data-value="${status.value}" data-color="${status.color}" data-label="${status.label}">
                    <span class="w-2 h-2 rounded-full" style="${dotStyle}"></span> ${status.label}
                </button>
            `;
        });

        html += `</div>
                 <div class="border-t border-white/10 py-1 bg-white/5">
                    <button class="w-full text-left px-4 py-2 text-xs text-[#c5a57a] hover:text-white flex items-center gap-2 btn-manage-status">
                        <span class="material-symbols-outlined text-sm">settings</span> Manage Statuses
                    </button>
                 </div>`;

        dropdown.innerHTML = html;
    }

    /**
     * Open Manage Status Modal
     */
    function openManageStatusModal() {
        // Remove existing if any (clean slate)
        const existingModal = document.getElementById('manage-status-modal');
        if (existingModal) existingModal.remove();

        const statuses = getStatuses();

        const modal = document.createElement('div');
        modal.id = 'manage-status-modal';
        modal.className = 'fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4';

        // Build rows HTML
        let rowsHtml = '';
        statuses.forEach(status => {
            // Convert semantic names back to hex for picker if needed
            let pickerVal = status.color;
            if (pickerVal === 'green') pickerVal = '#22c55e';
            if (pickerVal === 'yellow') pickerVal = '#eab308';
            if (pickerVal === 'gray') pickerVal = '#6b7280';

            rowsHtml += `
                <div class="status-row flex items-center gap-2" data-id="${status.id || Date.now()}">
                     <input type="color" class="status-color w-8 h-8 rounded cursor-pointer border-none bg-transparent" value="${pickerVal}">
                     <input type="text" class="status-label flex-1 bg-white/5 border border-white/10 rounded px-3 py-1.5 text-sm text-white focus:border-[#c5a57a] outline-none" value="${status.label}">
                     <button class="text-red-400 hover:text-red-300 btn-delete-status"><span class="material-symbols-outlined text-lg">delete</span></button>
                </div>
            `;
        });

        modal.innerHTML = `
            <div class="bg-[#0c1419] border border-white/10 rounded-xl w-full max-w-sm shadow-2xl animate-fade-in">
                <div class="p-4 border-b border-white/10 flex justify-between items-center">
                    <h3 class="text-white font-bold">Manage Statuses</h3>
                    <button class="text-gray-400 hover:text-white btn-close-modal">
                        <span class="material-symbols-outlined">close</span>
                    </button>
                </div>
                <div class="p-4 space-y-3">
                    <div id="status-rows-container" class="space-y-3">
                        ${rowsHtml}
                    </div>
                    <div class="pt-2">
                        <button id="btn-add-status" class="btn-secondary w-full text-xs flex items-center justify-center gap-2 border-dashed">
                            <span class="material-symbols-outlined text-base">add</span> Add New Status
                        </button>
                    </div>
                </div>
                <div class="p-4 border-t border-white/10 flex justify-end gap-2 bg-[#080c10] rounded-b-xl">
                    <button class="btn-secondary text-xs btn-close-modal">Cancel</button>
                    <button class="btn-primary text-xs btn-save-statuses">Save Changes</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // -- Event Listeners --

        // Close
        const closeBtns = modal.querySelectorAll('.btn-close-modal');
        closeBtns.forEach(btn => btn.addEventListener('click', () => modal.remove()));

        // Add New
        const addBtn = modal.querySelector('#btn-add-status');
        const container = modal.querySelector('#status-rows-container');

        addBtn.addEventListener('click', () => {
            const div = document.createElement('div');
            div.className = 'status-row flex items-center gap-2 animate-fade-in';
            div.innerHTML = `
                 <input type="color" class="status-color w-8 h-8 rounded cursor-pointer border-none bg-transparent" value="#3b82f6">
                 <input type="text" class="status-label flex-1 bg-white/5 border border-white/10 rounded px-3 py-1.5 text-sm text-white focus:border-[#c5a57a] outline-none" value="New Status">
                 <button class="text-red-400 hover:text-red-300 btn-delete-status"><span class="material-symbols-outlined text-lg">delete</span></button>
             `;
            container.appendChild(div);

            div.querySelector('.btn-delete-status').addEventListener('click', () => div.remove());
        });

        // Delete Existing
        const deleteBtns = modal.querySelectorAll('.btn-delete-status');
        deleteBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.status-row').remove();
            });
        });

        // Save
        const saveBtn = modal.querySelector('.btn-save-statuses');
        saveBtn.addEventListener('click', () => {
            const newStatuses = [];
            const rows = container.querySelectorAll('.status-row');

            rows.forEach(row => {
                const color = row.querySelector('.status-color').value;
                const label = row.querySelector('.status-label').value;
                const value = label.toLowerCase().replace(/\s+/g, '-');

                newStatuses.push({
                    id: value,
                    label: label,
                    value: value,
                    color: color
                });
            });

            saveStatuses(newStatuses);

            modal.remove();
            AdminApp.showToast('Statuses updated successfully', 'success');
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

    return {
        init: init,
        showToast: showToast,
        openLightbox: openLightbox,
        handleImageUpload: handleImageUpload
    };

})();

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    AdminApp.init();
});
