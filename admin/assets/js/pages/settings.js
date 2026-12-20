/**
 * js/pages/settings.js
 * Loads Contact Info (Profile), Social Links, and Playlist from API.
 */
document.addEventListener('DOMContentLoaded', async () => {

    // ── helpers ──────────────────────────────────────────────────────────────
    const $  = id => document.getElementById(id);
    const val = id => $(id)?.value?.trim() ?? '';

    // ── 1. Load Profile (Contact Details) ────────────────────────────────────
    let currentProfile = null;
    try {
        currentProfile = await AdminAPI.getProfile();
        if (currentProfile) {
            $('s-email').value    = currentProfile.email    ?? '';
            $('s-phone').value    = currentProfile.phone    ?? '';
            $('s-location').value = currentProfile.location ?? '';
        }
    } catch(e) {
        console.error('Failed to load profile', e);
        AdminUI.showToast('Could not load contact info.', 'error');
    }

    // ── 2. Load Socials ───────────────────────────────────────────────────────
    let socialsData = [];
    try {
        const result = await AdminAPI.request(`/Socials/ByProfile/${AdminAPI.CURRENT_PROFILE_ID}`);
        socialsData  = Array.isArray(result) ? result : (result?.value ?? []);
        renderSocials(socialsData);
    } catch(e) {
        console.error('Failed to load socials', e);
    }

    // ── 3. Load Playlist ──────────────────────────────────────────────────────
    let playlistData = [];
    try {
        const result = await AdminAPI.request(`/Playlists/ByProfile/${AdminAPI.CURRENT_PROFILE_ID}`);
        playlistData  = Array.isArray(result) ? result : (result?.value ?? []);
        renderPlaylist(playlistData);
    } catch(e) {
        console.error('Failed to load playlist', e);
    }

    // ── Render Socials ────────────────────────────────────────────────────────
    function renderSocials(data) {
        const grid = $('socials-grid');
        if (!grid) return;

        if (data.length === 0) {
            grid.innerHTML = '<p class="text-gray-500 text-sm col-span-2">No social links found.</p>';
            return;
        }

        const icons = {
            github:   `<svg fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" viewBox="0 0 24 24" width="18"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>`,
            linkedin: `<svg fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" viewBox="0 0 24 24" width="18"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect height="12" width="4" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>`,
            twitter:  `<span class="material-symbols-outlined text-lg">tag</span>`,
            default:  `<span class="material-symbols-outlined text-lg">link</span>`,
        };

        grid.innerHTML = data.map(s => {
            const key  = s.platformName?.toLowerCase() ?? 'default';
            const icon = icons[key] ?? icons.default;
            return `
            <div>
                <label class="admin-label">${escapeHtml(s.platformName)}</label>
                <div class="relative">
                    <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">${icon}</span>
                    <input type="text" id="social-${safeId(s.id)}" class="admin-input pl-10" value="${escapeHtml(s.url ?? '')}">
                </div>
            </div>`;
        }).join('');
    }

    // ── Handle Add Song ───────────────────────────────────────────────────────
    const btnAddSong = $('btn-add-song');
    const songUploadInput = $('song-upload-input');

    if (btnAddSong && songUploadInput) {
        btnAddSong.addEventListener('click', () => songUploadInput.click());

        songUploadInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            // Show loading state
            const origHtml = btnAddSong.innerHTML;
            btnAddSong.innerHTML = '<span class="material-symbols-outlined text-sm animate-spin">progress_activity</span> Uploading...';
            btnAddSong.disabled = true;

            try {
                // Upload via API
                const uploadRes = await AdminAPI.uploadFile(file, AdminAPI.CURRENT_PROFILE_ID);
                const storedPath = resolveFileUrl(uploadRes);

                if (!storedPath) throw new Error("Could not resolve file path");

                const tempId = `new-${Date.now()}`;
                const newSong = {
                    id: tempId,
                    songTitle: file.name.replace(/\.[^.]+$/, ''), // remove extension
                    fileUrl: storedPath,
                    isActive: true,
                    displayOrder: playlistData.length + 1
                };

                playlistData.push(newSong);
                renderPlaylist(playlistData);
                AdminUI.showToast('Song uploaded! Save changes to keep it.', 'success');

            } catch (err) {
                console.error('Upload error', err);
                AdminUI.showToast('Failed to upload song.', 'error');
            } finally {
                btnAddSong.innerHTML = origHtml;
                btnAddSong.disabled = false;
                e.target.value = '';
            }
        });
    }

    // ── Render Playlist (with Drag & Drop) ───────────────────────────────────
    function renderPlaylist(data) {
        const container = $('playlist-container');
        if (!container) return;

        if (data.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-sm">No songs found.</p>';
            return;
        }

        container.innerHTML = data.map((song, idx) => `
        <div class="playlist-item bg-white/5 rounded-lg p-4 flex items-center gap-4 group hover:bg-white/10 transition-colors border border-transparent hover:border-white/10"
             data-song-id="${safeId(song.id)}">

            <!-- Drag Handle -->
            <div class="drag-handle shrink-0 cursor-grab active:cursor-grabbing text-gray-600 hover:text-gray-300 transition-colors flex flex-col gap-[3px] px-1 py-1 rounded"
                 title="Drag to reorder"
                 onmousedown="this.closest('.playlist-item').setAttribute('draggable', 'true')"
                 onmouseup="this.closest('.playlist-item').removeAttribute('draggable')"
                 onmouseleave="this.closest('.playlist-item').removeAttribute('draggable')">
                <span class="block w-4 h-[2px] bg-current rounded"></span>
                <span class="block w-4 h-[2px] bg-current rounded"></span>
                <span class="block w-4 h-[2px] bg-current rounded"></span>
                <span class="block w-4 h-[2px] bg-current rounded"></span>
                <span class="block w-4 h-[2px] bg-current rounded"></span>
                <span class="block w-4 h-[2px] bg-current rounded"></span>
            </div>

            <div class="w-10 h-10 rounded bg-[#c5a57a]/20 flex items-center justify-center text-[#c5a57a] shrink-0">
                <span class="material-symbols-outlined">music_note</span>
            </div>

            <div class="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="text-xs text-gray-500 mb-1 block">Title</label>
                    <input type="text" id="song-title-${safeId(song.id)}" class="admin-input py-1.5 px-3 text-sm" value="${escapeHtml(song.songTitle ?? '')}">
                </div>
                <div>
                    <label class="text-xs text-gray-500 mb-1 block">File URL</label>
                    <input type="text" id="song-file-${safeId(song.id)}" class="admin-input py-1.5 px-3 text-sm" value="${escapeHtml(song.fileUrl ?? '')}">
                </div>
            </div>

            <!-- is_active checkbox -->
            <div class="flex flex-col items-center gap-1 shrink-0">
                <label class="text-xs text-gray-500">Active</label>
                <input type="checkbox" id="song-active-${safeId(song.id)}" ${song.isActive ? 'checked' : ''}
                    class="w-4 h-4 rounded border-white/20 text-[#c5a57a] focus:ring-[#c5a57a] cursor-pointer">
            </div>

            <button onclick="SettingsPage.deleteSong('${safeId(song.id)}')"
                class="p-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all shrink-0">
                <span class="material-symbols-outlined">delete</span>
            </button>
        </div>`).join('');

        initDragDrop(container);
    }

    // ── Drag & Drop Logic ─────────────────────────────────────────────────────
    function initDragDrop(container) {
        let dragEl = null;
        let dragOverEl = null;

        container.querySelectorAll('.playlist-item').forEach(item => {
            item.addEventListener('dragstart', e => {
                if (item.getAttribute('draggable') !== 'true') {
                    e.preventDefault();
                    return;
                }
                dragEl = item;
                e.dataTransfer.effectAllowed = 'move';
                // slight delay so browser renders the ghost first
                setTimeout(() => item.classList.add('opacity-40', 'scale-[0.98]'), 0);
            });

            item.addEventListener('dragend', () => {
                item.removeAttribute('draggable');
                item.classList.remove('opacity-40', 'scale-[0.98]');
                container.querySelectorAll('.playlist-item').forEach(i =>
                    i.classList.remove('border-[#c5a57a]', 'border-opacity-60')
                );
                dragEl = null;
                dragOverEl = null;
                syncDisplayOrder();
            });

            item.addEventListener('dragover', e => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (!dragEl || dragEl === item) return;

                // highlight drop target
                if (dragOverEl && dragOverEl !== item) {
                    dragOverEl.classList.remove('border-[#c5a57a]', 'border-opacity-60');
                }
                dragOverEl = item;
                item.classList.add('border-[#c5a57a]', 'border-opacity-60');

                // determine position
                const rect = item.getBoundingClientRect();
                const midY = rect.top + rect.height / 2;
                if (e.clientY < midY) {
                    container.insertBefore(dragEl, item);
                } else {
                    container.insertBefore(dragEl, item.nextSibling);
                }
            });

            item.addEventListener('dragleave', () => {
                item.classList.remove('border-[#c5a57a]', 'border-opacity-60');
            });

            item.addEventListener('drop', e => {
                e.preventDefault();
                item.classList.remove('border-[#c5a57a]', 'border-opacity-60');
            });
        });
    }

    // ── Sync displayOrder in playlistData after drag ──────────────────────────
    function syncDisplayOrder() {
        const container = $('playlist-container');
        if (!container) return;
        const items = container.querySelectorAll('.playlist-item');
        items.forEach((item, idx) => {
            const id = parseInt(item.dataset.songId, 10);
            const song = playlistData.find(s => s.id === id);
            if (song) song.displayOrder = idx + 1;
        });
    }

    // ── Save Handler ──────────────────────────────────────────────────────────
    const saveBtn = document.querySelector('.btn-save');
    if (saveBtn) {
        saveBtn.addEventListener('click', async () => {
            AdminUI.setLoading(saveBtn, true);
            const errors = [];

            // 1. Save Contact Details (Profile PUT)
            try {
                const profilePayload = {
                    ...currentProfile,
                    email:    val('s-email'),
                    phone:    val('s-phone'),
                    location: val('s-location'),
                };
                await AdminAPI.updateProfile(AdminAPI.CURRENT_PROFILE_ID, profilePayload);
            } catch(e) {
                errors.push('Contact info');
            }

            // 2. Save Socials
            for (const s of socialsData) {
                try {
                    const newUrl = $(`social-${s.id}`)?.value?.trim();
                    if (newUrl !== undefined) {
                        await AdminAPI.request(`/Socials/${s.id}`, 'PUT', {
                            profileID:    AdminAPI.CURRENT_PROFILE_ID,
                            platformName: s.platformName,
                            url:          newUrl,
                            icon:         s.icon ?? '',
                        });
                    }
                } catch(e) {
                    errors.push(`Social: ${s.platformName}`);
                }
            }

            // 3. Save Playlist songs
            for (const song of playlistData) {
                try {
                    const title    = $(`song-title-${song.id}`)?.value?.trim();
                    const fileUrl  = $(`song-file-${song.id}`)?.value?.trim();
                    const isActive = $(`song-active-${song.id}`)?.checked ?? false;
                    
                    const payload = {
                        profileID:    AdminAPI.CURRENT_PROFILE_ID,
                        songTitle:    title || 'Untitled',
                        fileUrl:      fileUrl,
                        icon:         song.icon ?? '',
                        isActive:     isActive,
                        displayOrder: song.displayOrder,
                    };

                    if (String(song.id).startsWith('new-')) {
                        await AdminAPI.request('/Playlists', 'POST', payload);
                    } else {
                        await AdminAPI.request(`/Playlists/${song.id}`, 'PUT', payload);
                    }
                } catch(e) {
                    errors.push(`Song: ${song.songTitle || 'Untitled'}`);
                }
            }

            // Reload playlist to update new- IDs to real DB IDs
            if (playlistData.some(s => String(s.id).startsWith('new-'))) {
                 try {
                     const result = await AdminAPI.request(`/Playlists/ByProfile/${AdminAPI.CURRENT_PROFILE_ID}`);
                     playlistData = Array.isArray(result) ? result : (result?.value ?? []);
                     renderPlaylist(playlistData);
                 } catch(e) {
                     console.error('Failed to reload playlist after save', e);
                 }
            }

            AdminUI.setLoading(saveBtn, false);
            if (errors.length === 0) {
                AdminUI.showToast('All settings saved successfully!', 'success');
            } else {
                AdminUI.showToast(`Saved with errors: ${errors.join(', ')}`, 'warning');
            }
        });
    }

    // ── Public (for delete buttons) ───────────────────────────────────────────
    window.SettingsPage = {
        async deleteSong(id) {
            const ok = await AdminUI.confirm({
                title: 'Şarkıyı Kaldır',
                message: 'Bu şarkı playlistten kalıcı olarak kaldırılacak.',
            });
            if (!ok) return;
            
            if (String(id).startsWith('new-')) {
                playlistData = playlistData.filter(s => s.id !== id);
                renderPlaylist(playlistData);
                return;
            }

            try {
                // Find the song's fileUrl to delete the underlying file record
                const song = playlistData.find(s => String(s.id) === String(id));
                const fileUrl = song?.fileUrl;

                await AdminAPI.request(`/Playlists/${id}`, 'DELETE');

                // Try to soft-delete the file from the Files DB
                if (fileUrl) {
                    try {
                        const filesRes = await AdminAPI.getFiles(AdminAPI.CURRENT_PROFILE_ID);
                        const files = Array.isArray(filesRes) ? filesRes : (filesRes?.value ?? []);
                        // Match fileUrl exactly
                        const targetFile = files.find(f => f.filePath === fileUrl || (f.url && f.url === fileUrl));
                        if (targetFile && targetFile.id) {
                            await AdminAPI.deleteFile(targetFile.id);
                        }
                    } catch (fileErr) {
                        console.warn('Could not soft-delete associated file:', fileErr);
                    }
                }

                AdminUI.showToast('Song removed.', 'success');
                playlistData = playlistData.filter(s => String(s.id) !== String(id));
                renderPlaylist(playlistData);
            } catch(e) {
                console.error(e);
                AdminUI.showToast('Failed to delete song.', 'error');
            }
        }
    };

});
