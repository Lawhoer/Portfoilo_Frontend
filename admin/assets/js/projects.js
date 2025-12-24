/**
 * Projects Logic
 * Handles status dropdowns.
 */

document.addEventListener('DOMContentLoaded', () => {
    bindStatusToggles();
});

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
                if (window.AdminApp && window.AdminApp.showToast) {
                    window.AdminApp.showToast(`Status updated to ${label}`, 'success');
                }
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
 * Helper to update button style
 */
function updateStatusButton(btn, label, color, value) {
    let colorClasses = "";
    let dotColor = "";

    const isPreserved = ['green', 'yellow', 'gray'].includes(color);

    if (isPreserved) {
        if (color === 'green') {
            colorClasses = "bg-green-900/30 text-green-300 border-green-800 hover:bg-green-900/50";
            dotColor = "bg-green-500";
        } else if (color === 'yellow') {
            colorClasses = "bg-yellow-900/30 text-yellow-300 border-yellow-800 hover:bg-yellow-900/50";
            dotColor = "bg-yellow-500";
        } else if (color === 'gray') {
            colorClasses = "bg-gray-800/30 text-gray-300 border-gray-700 hover:bg-gray-800/50";
            dotColor = "bg-gray-500";
        }
    } else {
        // Custom color handling
        colorClasses = "bg-opacity-20 border-opacity-50 hover:bg-opacity-30 border text-white";
        // We need to apply the color roughly
        btn.style.backgroundColor = `${color}33`; // 20% opacity
        btn.style.borderColor = `${color}80`; // 50% opacity
    }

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

function saveStatuses(statuses) {
    localStorage.setItem('admin_statuses', JSON.stringify(statuses));
    renderGlobalDropdown(); // Refresh UI
}

function renderGlobalDropdown() {
    const dropdown = document.getElementById('global-status-dropdown');
    if (!dropdown) return;

    const statuses = getStatuses();
    let html = '<div class="py-1">';

    statuses.forEach(status => {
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

function openManageStatusModal() {
    const existingModal = document.getElementById('manage-status-modal');
    if (existingModal) existingModal.remove();

    const statuses = getStatuses();

    const modal = document.createElement('div');
    modal.id = 'manage-status-modal';
    modal.className = 'fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4';

    let rowsHtml = '';
    statuses.forEach(status => {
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
    const closeBtns = modal.querySelectorAll('.btn-close-modal');
    closeBtns.forEach(btn => btn.addEventListener('click', () => modal.remove()));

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

    const deleteBtns = modal.querySelectorAll('.btn-delete-status');
    deleteBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.target.closest('.status-row').remove();
        });
    });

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
        if (window.AdminApp && window.AdminApp.showToast) {
            window.AdminApp.showToast('Statuses updated successfully', 'success');
        }
    });
}
