/**
 * js/pages/about.js
 */
document.addEventListener('DOMContentLoaded', async () => {
    const saveBtn = document.querySelector('.btn-save');
    const nameInput = document.getElementById('about_firstName');
    const titleInput = document.getElementById('about_title');
    const descInput = document.getElementById('about_description');
    
    const imageInput = document.getElementById('about_image_upload');
    const imagePreview = document.getElementById('about_image_preview');
    let selectedImageFile = null;

    if (imageInput && imagePreview) {
        imageInput.addEventListener('change', function(e) {
            if (e.target.files && e.target.files[0]) {
                selectedImageFile = e.target.files[0];
                imagePreview.src = URL.createObjectURL(selectedImageFile);
                imagePreview.classList.remove('hidden');
                const skeleton = document.getElementById('about_image_skeleton');
                if (skeleton) skeleton.style.display = 'none';
            }
        });
    }

    let activeProfile = null;

    // 1. Fetch Existing Data
    try {
        const profile = await AdminAPI.getProfile();
        if (profile) {
            activeProfile = profile;
            
            if (nameInput) nameInput.value = profile.fullname || profile.firstName || '';
            if (titleInput) titleInput.value = profile.bioShort || profile.title || ''; 
            if (descInput) descInput.value = profile.bioLong || profile.description || '';
            
            if (profile.profileImage && imagePreview) {
                const src = profile.profileImage.startsWith('http')
                    ? profile.profileImage
                    : `http://localhost:46473/${profile.profileImage}`;
                imagePreview.src = src;
                imagePreview.classList.remove('hidden');
                const skeleton = document.getElementById('about_image_skeleton');
                if (skeleton) skeleton.style.display = 'none';
            }
        }
    } catch(e) {
        console.error('Failed to load profile details:', e);
        if (e.message && e.message.includes('404')) {
            AdminUI.showToast('Profile not found. You can create a new one by saving.', 'warning');
        } else {
            AdminUI.showToast('Failed to load About Me data.', 'error');
        }
    }

    // --- Stats ---
    let statsArray = [];

    function renderStats() {
        const statsGrid = document.getElementById('stats-grid');
        if (!statsGrid) return;
        statsGrid.innerHTML = '';

        statsArray.forEach((stat, i) => {
            const card = document.createElement('div');
            card.className = 'relative group/stat';
            card.dataset.statId = stat.id || '';
            card.dataset.statIndex = i;
            card.innerHTML = `
                <button class="btn-delete-stat absolute -top-2 -right-2 w-5 h-5 bg-red-500/80 hover:bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover/stat:opacity-100 transition-all z-10" title="Delete">
                    <span class="material-symbols-outlined text-white" style="font-size:12px">close</span>
                </button>
                <input type="text" class="stat-title w-full bg-transparent border border-transparent hover:border-white/10 focus:border-[#c5a57a] focus:ring-0 text-center text-gray-400 text-sm mb-2 rounded outline-none transition-all" value="${escapeHtml(stat.title || '')}" placeholder="Label">
                <input type="text" class="stat-value admin-input text-center font-mono text-[#c5a57a] text-xl font-bold" value="${escapeHtml(stat.value || '')}" placeholder="Value">
            `;

            card.querySelector('.btn-delete-stat').addEventListener('click', async () => {
                const ok = await AdminUI.confirm({
                    title: 'İstatistiği Sil',
                    message: `"${stat.title}" istatistiği kalıcı olarak silinecek.`,
                });
                if (!ok) return;
                if (stat.id) {
                    try {
                        await AdminAPI.deleteStat(stat.id);
                    } catch(e) {
                        AdminUI.showToast('Stat silinemedi.', 'error');
                        return;
                    }
                }
                statsArray.splice(i, 1);
                renderStats();
                AdminUI.showToast('Stat silindi.', 'success');
            });

            statsGrid.appendChild(card);
        });

        // Add new stat card
        const addCard = document.createElement('div');
        addCard.className = 'border border-dashed border-white/20 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-[#c5a57a] hover:text-[#c5a57a] transition-all group min-h-[90px] gap-1';
        addCard.id = 'add-stat-card';
        addCard.innerHTML = `
            <span class="material-symbols-outlined text-gray-400 group-hover:text-[#c5a57a] transition-colors">add</span>
            <span class="text-xs text-gray-500 group-hover:text-[#c5a57a] transition-colors">New Stat</span>
        `;
        addCard.addEventListener('click', () => {
            // Add locally — only saved when "Save Stats" is clicked
            statsArray.push({ id: null, title: 'New Stat', value: '0', profileID: AdminAPI.CURRENT_PROFILE_ID, displayOrder: statsArray.length + 1 });
            renderStats();
            // Focus the newly added title input
            const cards = document.querySelectorAll('#stats-grid [data-stat-index]');
            const lastCard = cards[cards.length - 1];
            if (lastCard) lastCard.querySelector('.stat-title')?.focus();
        });
        statsGrid.appendChild(addCard);
    }

    try {
        const stats = await AdminAPI.getStats();
        statsArray = Array.isArray(stats) ? stats : (stats?.value || []);
        renderStats();
    } catch(e) {
        console.error('Failed to load stats:', e);
        const statsGrid = document.getElementById('stats-grid');
        if (statsGrid) statsGrid.innerHTML = '<p class="text-xs text-red-500">Error loading stats.</p>';
    }

    // Save Stats button
    const saveStatsBtn = document.getElementById('btn-save-stats');
    if (saveStatsBtn) {
        saveStatsBtn.addEventListener('click', async () => {
            AdminUI.setLoading(saveStatsBtn, true, `<span class="material-symbols-outlined text-base">save</span> <span>Save Stats</span>`);
            const cards = document.querySelectorAll('#stats-grid [data-stat-index]');
            const updates = [];
            cards.forEach(card => {
                const idx = parseInt(card.dataset.statIndex);
                const stat = statsArray[idx];
                if (!stat) return;
                const title = card.querySelector('.stat-title')?.value?.trim() || stat.title;
                const value = card.querySelector('.stat-value')?.value?.trim() || stat.value;
                updates.push({ stat, title, value });
            });
            try {
                for (const u of updates) {
                    const dto = {
                        profileID: AdminAPI.CURRENT_PROFILE_ID,
                        title: u.title,
                        value: u.value,
                        displayOrder: u.stat.displayOrder || 0
                    };
                    if (u.stat.id) {
                        await AdminAPI.updateStat(u.stat.id, dto);
                    } else {
                        // New stat — create it and store the returned ID
                        const created = await AdminAPI.createStat(dto);
                        if (created?.id) u.stat.id = created.id;
                    }
                }
                AdminUI.showToast('Stats saved!', 'success');
            } catch(e) {
                console.error(e);
                AdminUI.showToast('Failed to save stats.', 'error');
            } finally {
                AdminUI.setLoading(saveStatsBtn, false, `<span class="material-symbols-outlined text-base">save</span> <span>Save Stats</span>`);
            }
        });
    }

    // 2. Save Changes
    if (saveBtn) {
        saveBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            AdminUI.setLoading(saveBtn, true, `<span class="material-symbols-outlined text-lg">save</span> <span>Save Changes</span>`);
            
            try {
                let currentProfileImage = activeProfile?.profileImage || '';
                const oldProfileImage = activeProfile?.profileImage || '';
                
                if (selectedImageFile) {
                    try {
                        const uploadRes = await AdminAPI.uploadFile(selectedImageFile);
                        const newPath = resolveFileUrl(uploadRes);
                        if (newPath) {
                            currentProfileImage = newPath;
                        } else {
                            console.warn('Upload response had no URL:', uploadRes);
                        }
                    } catch(uploadErr) {
                        AdminUI.showToast('Görsel yüklenirken hata oluştu.', 'error');
                        AdminUI.setLoading(saveBtn, false, `<span class="material-symbols-outlined text-lg">save</span> <span>Save Changes</span>`);
                        return;
                    }
                }

                // Merge with existing profile data to preserve email, phone, location etc
                const payload = {
                    ...activeProfile,
                    id: AdminAPI.CURRENT_PROFILE_ID, 
                    fullname: (nameInput.value || '').trim(),
                    bioShort: titleInput.value || '',
                    bioLong: descInput.value || '',
                    profileImage: currentProfileImage
                };

                await AdminAPI.updateProfile(null, payload);
                
                // Soft delete the old profile image if it was replaced
                if (selectedImageFile && oldProfileImage && oldProfileImage !== currentProfileImage) {
                    try {
                        const files = await AdminAPI.getFiles();
                        const fileArray = Array.isArray(files) ? files : (files?.value || []);
                        const oldFileRecord = fileArray.find(f => f.filePath === oldProfileImage || (f.storedFileName && oldProfileImage.includes(f.storedFileName)));
                        
                        if (oldFileRecord) {
                            await AdminAPI.deleteFile(oldFileRecord.id);
                        }
                    } catch (delErr) {
                        console.warn("Eski görsel soft-delete yapılamadı:", delErr);
                    }
                }

                activeProfile = payload; // local state update
                selectedImageFile = null;
                AdminUI.showToast('Profile updated successfully!', 'success');
            } catch(e) {
                console.error(e);
                AdminUI.showToast('Failed to update Profile', 'error');
            } finally {
                AdminUI.setLoading(saveBtn, false, `<span class="material-symbols-outlined text-lg">save</span> <span>Save Changes</span>`);
            }
        });
    }
});
