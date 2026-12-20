/**
 * js/pages/project-edit.js
 * Handles create / edit of a single project + its images.
 *
 * Flow:
 *  ?id=N  → load project (PUT on save)
 *  no id  → blank form   (POST on save)
 *
 * Image management (all deferred until Save Changes):
 *  pendingFiles[]    → Files selected, shown as PENDING  → uploaded on save
 *  deletedImageIds[] → Existing images marked DELETED    → deleted on save
 *  reorderedMap{}    → {imgId: newDisplayOrder}          → PUT on save
 *
 * Drag & Drop (same pattern as career.js):
 *  - Drag img-card to reorder
 *  - Cards get "DRAGGED" badge while pending reorder
 *  - On Save Changes: PATCH/PUT each reordered image's displayOrder
 */
document.addEventListener('DOMContentLoaded', async () => {

    /* ── State ─────────────────────────────────────────────── */
    const params    = new URLSearchParams(location.search);
    const projectId = params.get('id') ? parseInt(params.get('id')) : null;
    let   isActive  = true;

    let pendingFiles    = [];  // { tempId, file, previewUrl }
    let deletedImageIds = new Set(); // imgId values marked for deletion
    let reorderedIds    = new Set(); // imgId values whose displayOrder changed

    /* ── DOM refs ───────────────────────────────────────────── */
    const titleEl     = document.getElementById('project-title');
    const descEl      = document.getElementById('project-description');
    const urlEl       = document.getElementById('project-url');
    const orderEl     = document.getElementById('project-display-order');
    const toggleEl    = document.getElementById('toggle-active');
    const pageTitleEl = document.getElementById('page-title');
    const grid        = document.getElementById('project-images-grid');
    const imgCountEl  = document.getElementById('img-count');
    const reorderIndicator = document.getElementById('reorder-saving-indicator');

    /* ── Toggle ─────────────────────────────────────────────── */
    window.toggleActive = () => {
        isActive = !isActive;
        toggleEl.classList.toggle('on', isActive);
    };

    /* ── Lightbox ───────────────────────────────────────────── */
    window.openLightbox = (src) => {
        document.getElementById('lightbox-img').src = src;
        document.getElementById('lightbox').classList.add('open');
    };

    /* ── Image count label ──────────────────────────────────── */
    const updateImgCount = () => {
        const saved   = grid.querySelectorAll('.img-card[data-img-id]').length;
        const pending = pendingFiles.length;
        const deleted = deletedImageIds.size;
        const reordered = reorderedIds.size;
        const total   = saved + pending;

        let parts = [];
        if (total > 0)     parts.push(`${total} image${total !== 1 ? 's' : ''}`);
        if (pending > 0)   parts.push(`<span style="color:#c5a57a">${pending} pending</span>`);
        if (deleted > 0)   parts.push(`<span style="color:#f87171">${deleted} to delete</span>`);
        if (reordered > 0) parts.push(`<span style="color:#60a5fa">${reordered} reordered</span>`);
        imgCountEl.innerHTML = parts.join(' · ');
    };

    /* ══ Card renderers ════════════════════════════════════════ */

    /* Existing image (saved in DB) */
    function renderImgCard(img) {
        const displayUrl = getImageUrl(img.imageUrl);
        const card = document.createElement('div');
        card.className = 'img-card';
        card.dataset.imgId       = img.id;
        card.dataset.displayOrder = img.displayOrder ?? 0;
        // Store full fields so PUT reorder payload is complete
        card.dataset.imageUrl    = img.imageUrl    ?? '';
        card.dataset.imageAlt    = img.imageAltText ?? '';
        card.draggable = true; // enable drag

        card.innerHTML = `
            <img src="${escapeHtml(displayUrl)}" alt="${escapeHtml(img.imageAltText)}" loading="lazy">
            <div class="img-overlay">
                <button class="img-action-btn view-btn" title="View">
                    <span class="material-symbols-outlined text-xl">visibility</span>
                </button>
                <button class="img-action-btn del delete-btn" title="Mark for deletion">
                    <span class="material-symbols-outlined text-xl">delete</span>
                </button>
            </div>
            <!-- Drag handle indicator -->
            <div class="img-drag-handle" title="Drag to reorder">
                <span class="material-symbols-outlined" style="font-size:18px">drag_indicator</span>
            </div>`;

        card.querySelector('.view-btn').addEventListener('click', () => window.openLightbox(displayUrl));
        card.querySelector('.delete-btn').addEventListener('click', () => markForDeletion(img.id, card));

        attachCardDragListeners(card);
        return card;
    }

    /* Pending image (local preview, not yet uploaded) */
    function renderPendingCard(tempId, previewUrl, fileName) {
        const card = document.createElement('div');
        card.className = 'img-card';
        card.dataset.tempId = tempId;
        // Pending cards are NOT draggable (no DB id yet)
        card.draggable = false;

        card.innerHTML = `
            <img src="${previewUrl}" alt="${escapeHtml(fileName)}">
            <div class="img-badge"
                style="position:absolute;top:8px;left:8px;background:rgba(197,165,122,0.92);
                color:#0c1419;font-size:10px;font-weight:700;padding:2px 10px;
                border-radius:999px;letter-spacing:0.06em;pointer-events:none;">PENDING</div>
            <div class="img-overlay">
                <button class="img-action-btn view-btn" title="View">
                    <span class="material-symbols-outlined text-xl">visibility</span>
                </button>
                <button class="img-action-btn del cancel-btn" title="Cancel upload">
                    <span class="material-symbols-outlined text-xl">close</span>
                </button>
            </div>`;

        card.querySelector('.view-btn').addEventListener('click',   () => window.openLightbox(previewUrl));
        card.querySelector('.cancel-btn').addEventListener('click', () => removePending(tempId, card));
        return card;
    }

    /* Upload add-button */
    function createUploadButton() {
        const label = document.createElement('label');
        label.id = 'upload-btn-label';
        label.className = 'relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/10 hover:border-[#c5a57a] hover:bg-white/5 transition-all cursor-pointer aspect-video group';
        label.innerHTML = `
            <div class="flex flex-col items-center text-gray-400 group-hover:text-[#c5a57a] transition-colors pointer-events-none">
                <span class="material-symbols-outlined text-3xl mb-2">add_circle</span>
                <span class="text-sm font-medium">Add Images</span>
                <span class="text-xs text-gray-600 mt-1">Saved on Save Changes</span>
            </div>
            <input type="file" multiple accept="image/*" class="hidden">`;
        label.querySelector('input').addEventListener('change', handleFileSelect);
        return label;
    }

    /* ── Build / reload grid ────────────────────────────────── */
    function buildGrid(images = []) {
        grid.innerHTML = '';
        images.forEach(img => grid.appendChild(renderImgCard(img)));
        grid.appendChild(createUploadButton());
        updateImgCount();
    }

    async function reloadImages(pid) {
        try {
            const raw  = await AdminAPI.getProjectImages(pid);
            const list = Array.isArray(raw) ? raw : (raw?.value ?? []);

            // Remove existing saved cards only
            grid.querySelectorAll('[data-img-id]').forEach(c => c.remove());

            // Re-insert at top (before pending cards / upload button)
            const first = grid.firstChild;
            // Sort by displayOrder before re-inserting
            const sorted = [...list].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
            sorted.reverse().forEach(img => grid.insertBefore(renderImgCard(img), first));

            // Clear reorder state after successful save+reload
            reorderedIds.clear();
            updateImgCount();
        } catch (e) {
            console.warn('Could not reload images:', e);
        }
    }

    /* ── File select → local preview (NO upload yet) ───────── */
    function handleFileSelect(e) {
        const files = Array.from(e.target.files);
        if (!files.length) return;

        const uploadBtn = document.getElementById('upload-btn-label');
        files.forEach(file => {
            const tempId     = `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
            const previewUrl = URL.createObjectURL(file);
            pendingFiles.push({ tempId, file, previewUrl });
            grid.insertBefore(renderPendingCard(tempId, previewUrl, file.name), uploadBtn);
        });

        updateImgCount();
        e.target.value = '';
    }

    /* ── Cancel pending ─────────────────────────────────────── */
    function removePending(tempId, card) {
        const entry = pendingFiles.find(p => p.tempId === tempId);
        if (entry) URL.revokeObjectURL(entry.previewUrl);
        pendingFiles = pendingFiles.filter(p => p.tempId !== tempId);
        card?.remove();
        updateImgCount();
    }

    /* ── Mark existing image for deletion (deferred) ────────── */
    async function markForDeletion(imgId, card) {
        if (deletedImageIds.has(imgId)) {
            // Toggle off (undo mark)
            deletedImageIds.delete(imgId);
            card.style.opacity = '1';
            card.style.outline = '';
            card.querySelector('.img-badge-del')?.remove();
            card.querySelector('.delete-btn span').textContent = 'delete';
            updateImgCount();
            return;
        }

        const ok = await AdminUI.confirm({
            title: 'Resmi Sil',
            message: 'Bu resim Save Changes\'e basılınca silinecek.',
            confirmText: 'İşaretle',
        });
        if (!ok) return;

        deletedImageIds.add(imgId);

        // Visual feedback
        card.style.opacity = '0.45';
        card.style.outline = '2px solid rgba(239,68,68,0.6)';
        card.style.borderRadius = '0.75rem';

        // DELETED badge
        const badge = document.createElement('div');
        badge.className = 'img-badge-del';
        badge.style.cssText = 'position:absolute;top:8px;left:8px;background:rgba(239,68,68,0.9);color:white;font-size:10px;font-weight:700;padding:2px 10px;border-radius:999px;letter-spacing:0.06em;pointer-events:none;z-index:5;';
        badge.textContent = 'DELETED';
        card.appendChild(badge);

        // Change icon to undo
        card.querySelector('.delete-btn span').textContent = 'undo';
        card.querySelector('.delete-btn').title = 'Undo deletion';

        updateImgCount();
    }

    /* ══ Drag & Drop ════════════════════════════════════════════
     * Placeholder approach — solves grid oscillation:
     *  1. dragstart  → hide dragged card, insert ghost placeholder
     *  2. dragover   → move placeholder to nearest-card position
     *                  (works across both grid columns)
     *  3. drop       → insert real card where placeholder is
     *  4. dragend    → cleanup; if no drop, restore card
     * ═══════════════════════════════════════════════════════════ */

    let dragCard    = null;
    let placeholder = null;
    let dropDone    = false;

    function makePlaceholder() {
        const el = document.createElement('div');
        el.id = 'img-drag-placeholder';
        el.style.cssText = [
            'aspect-ratio:16/9',
            'border-radius:0.75rem',
            'background:rgba(197,165,122,0.07)',
            'border:2px dashed rgba(197,165,122,0.35)',
            'pointer-events:none',
            'transition:none',
        ].join(';');
        return el;
    }

    /* Find nearest saved card (excluding dragged card & placeholder) */
    function nearestCard(cx, cy) {
        const cards = [...grid.querySelectorAll('.img-card[data-img-id]')]
            .filter(c => c !== dragCard);
        let best = null, bestDist = Infinity;
        cards.forEach(c => {
            const r = c.getBoundingClientRect();
            const d = Math.hypot(cx - (r.left + r.width / 2),
                                 cy - (r.top  + r.height / 2));
            if (d < bestDist) { bestDist = d; best = c; }
        });
        return best;
    }

    /* Move placeholder before/after target based on cursor X (2-col aware) */
    function movePlaceholder(target, cx) {
        if (!placeholder || !target) return;
        const r   = target.getBoundingClientRect();
        const mid = r.left + r.width / 2;
        if (cx < mid) {
            grid.insertBefore(placeholder, target);
        } else {
            grid.insertBefore(placeholder, target.nextSibling);
        }
    }

    /* ── Grid-Container listeners ─────────────────────────── */
    grid.addEventListener('dragover', e => {
        e.preventDefault();
        if (!dragCard || !placeholder) return;
        e.dataTransfer.dropEffect = 'move';
        const target = nearestCard(e.clientX, e.clientY);
        if (target) movePlaceholder(target, e.clientX);
    });

    grid.addEventListener('drop', e => {
        e.preventDefault();
        if (!dragCard || !placeholder) return;
        grid.insertBefore(dragCard, placeholder);
        dragCard.style.display = '';       // restore to grid flow
        placeholder.remove();
        placeholder = null;
        dropDone = true;
    });

    /* ── Per-card listeners ───────────────────────────────── */
    function attachCardDragListeners(card) {
        card.addEventListener('dragstart', e => {
            dragCard = card;
            dropDone = false;
            e.dataTransfer.effectAllowed = 'move';

            placeholder = makePlaceholder();

            // After the browser has captured the drag ghost, hide card & show placeholder
            setTimeout(() => {
                card.style.display = 'none';        // remove from grid flow (not just hidden)
                grid.insertBefore(placeholder, card);
            }, 0);
        });

        card.addEventListener('dragend', () => {
            card.style.display = '';             // restore to grid flow
            card.classList.remove('img-card-dragging');

            if (!dropDone && placeholder?.parentNode === grid) {
                // Dropped outside valid zone — restore to placeholder slot
                grid.insertBefore(card, placeholder);
                placeholder.remove();
            }

            placeholder = null;
            dragCard    = null;
            dropDone    = false;
            syncImgOrder();
        });
    }

    /* Sync display orders from DOM position → mark changed ones */
    function syncImgOrder() {
        const savedCards = grid.querySelectorAll('.img-card[data-img-id]');
        savedCards.forEach((card, idx) => {
            const newOrder = idx;
            const oldOrder = parseInt(card.dataset.displayOrder ?? '0');
            card.dataset.displayOrder = newOrder;

            if (newOrder !== oldOrder) {
                const imgId = parseInt(card.dataset.imgId);
                reorderedIds.add(imgId);
                showDraggedBadge(card);
            }
        });
        updateImgCount();
    }

    /* Show a "REORDERED" badge on a card that has been reordered */
    function showDraggedBadge(card) {
        // Don't add duplicate badge
        if (card.querySelector('.img-badge-dragged')) return;

        const badge = document.createElement('div');
        badge.className = 'img-badge-dragged';
        badge.style.cssText = [
            'position:absolute',
            'bottom:8px',
            'right:8px',
            'background:rgba(96,165,250,0.92)',
            'color:#0c1419',
            'font-size:10px',
            'font-weight:700',
            'padding:2px 10px',
            'border-radius:999px',
            'letter-spacing:0.06em',
            'pointer-events:none',
            'z-index:5',
            'transition:opacity 0.2s',
        ].join(';');
        badge.textContent = 'REORDERED';
        card.appendChild(badge);
    }

    /* ── Load project ───────────────────────────────────────── */
    async function loadProject() {
        if (!projectId) {
            pageTitleEl.textContent = 'New Project';
            titleEl.value  = '';
            descEl.value   = '';
            urlEl.value    = '';
            if (orderEl) orderEl.value  = '0';
            isActive       = true;
            toggleEl.classList.add('on');
            document.getElementById('project-id').value = '';
            buildGrid([]);
            return;
        }

        try {
            const p = await AdminAPI.getProjectWithImages(projectId);
            pageTitleEl.textContent = `Edit: ${p.title ?? 'Project'}`;
            document.getElementById('project-id').value = p.id;
            titleEl.value  = p.title        ?? '';
            descEl.value   = p.description  ?? '';
            urlEl.value    = p.projectUrl   ?? '';
            isActive       = p.isPublished !== false;
            toggleEl.classList.toggle('on', isActive);

            // Sort by displayOrder before building
            const sorted = (p.projectImages ?? []).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
            buildGrid(sorted);
        } catch (err) {
            console.error('Load project failed:', err);
            AdminUI.showToast('Failed to load project.', 'error');
            pageTitleEl.textContent = 'Error';
            buildGrid([]);
        }
    }

    /* ── Save ───────────────────────────────────────────────── */
    async function save() {
        const title = titleEl.value.trim();
        if (!title) {
            AdminUI.showToast('Title is required.', 'error');
            titleEl.focus();
            return;
        }

        const payload = {
            profileID:    AdminAPI.CURRENT_PROFILE_ID,
            title,
            description:  descEl.value.trim() || '',
            projectUrl:   urlEl.value.trim()   || '',
            isPublished:  isActive,
            isActive:     true // Keep original boolean fallback if required by schema validation
        };

        const saveBtn = document.getElementById('btn-save');
        if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Saving…'; }

        try {
            /* 1. Save project */
            let currentId = parseInt(document.getElementById('project-id').value);
            if (currentId) {
                await AdminAPI.updateProject(currentId, payload);
            } else {
                const res = await AdminAPI.createProject(payload);
                currentId = res?.id ?? res;
                document.getElementById('project-id').value = currentId;
                history.replaceState(null, '', `?id=${currentId}`);
                pageTitleEl.textContent = `Edit: ${title}`;
            }

            /* 2. Upload pending images */
            let uploadedCount = 0;
            const snapshot = [...pendingFiles];
            for (const pending of snapshot) {
                try {
                    const uploadRes   = await AdminAPI.uploadFile(pending.file, AdminAPI.CURRENT_PROFILE_ID);
                    const storedPath  = resolveFileUrl(uploadRes);

                    if (!storedPath) {
                        AdminUI.showToast(`Upload failed: ${pending.file.name}`, 'error');
                        continue;
                    }

                    await AdminAPI.addProjectImage({
                        projectID:    currentId,
                        imageUrl:     storedPath,
                        imageAltText: pending.file.name.replace(/\.[^.]+$/, ''),
                        displayOrder: grid.querySelectorAll('.img-card[data-img-id]').length + uploadedCount,
                    });

                    grid.querySelector(`[data-temp-id="${pending.tempId}"]`)?.remove();
                    URL.revokeObjectURL(pending.previewUrl);
                    uploadedCount++;
                } catch (uploadErr) {
                    console.error('Image upload failed:', uploadErr);
                    AdminUI.showToast(`Failed to upload: ${pending.file.name}`, 'error');
                }
            }
            pendingFiles = [];

            /* 3. Delete marked images */
            let deletedCount = 0;
            for (const imgId of [...deletedImageIds]) {
                try {
                    await AdminAPI.deleteProjectImage(imgId);
                    grid.querySelector(`[data-img-id="${imgId}"]`)?.remove();
                    deletedCount++;
                } catch (delErr) {
                    console.error('Delete image failed:', delErr);
                    AdminUI.showToast(`Failed to delete image #${imgId}`, 'error');
                }
            }
            deletedImageIds.clear();

            /* 4. Apply drag-drop reorders */
            let reorderedCount = 0;
            if (reorderedIds.size > 0) {
                if (reorderIndicator) reorderIndicator.classList.add('visible');
                try {
                    const savedCards = [...grid.querySelectorAll('.img-card[data-img-id]')];
                    // Filter to only those that were actually reordered
                    const toUpdate = savedCards.filter(c => reorderedIds.has(parseInt(c.dataset.imgId)));

                    await Promise.all(toUpdate.map(c => {
                        const imgId    = parseInt(c.dataset.imgId);
                        const newOrder = parseInt(c.dataset.displayOrder ?? '0');
                        // Full payload required — partial PUT causes 400
                        return AdminAPI.updateProjectImage(imgId, {
                            projectID:    currentId,
                            imageUrl:     c.dataset.imageUrl ?? '',
                            imageAltText: c.dataset.imageAlt  ?? '',
                            displayOrder: newOrder,
                        });
                    }));
                    reorderedCount = toUpdate.length;
                } catch (reorderErr) {
                    console.error('Reorder save failed:', reorderErr);
                    AdminUI.showToast('Failed to save image order.', 'error');
                } finally {
                    if (reorderIndicator) reorderIndicator.classList.remove('visible');
                }
            }

            /* 5. Reload grid only when uploads/deletions changed the set of cards.
             *    For reorder-only saves we keep the DOM as-is (server may not have
             *    flushed yet; re-fetching would revert the visual order). */
            if (uploadedCount > 0 || deletedCount > 0) {
                await reloadImages(currentId);
            } else {
                // Just clean up badges & state — DOM is already in correct order
                grid.querySelectorAll('.img-badge-dragged').forEach(b => b.remove());
                reorderedIds.clear();
                updateImgCount();
            }

            let msg = 'Project saved!';
            if (uploadedCount  > 0) msg += ` ${uploadedCount} image(s) uploaded.`;
            if (deletedCount   > 0) msg += ` ${deletedCount} image(s) deleted.`;
            if (reorderedCount > 0) msg += ` Image order updated.`;
            AdminUI.showToast(msg, 'success');

        } catch (err) {
            console.error('Save failed:', err);
            AdminUI.showToast('Save failed. Check console.', 'error');
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = '<span class="material-symbols-outlined text-lg">save</span><span>Save Changes</span>';
            }
        }
    }

    /* ── Wire buttons ───────────────────────────────────────── */
    document.getElementById('btn-save')?.addEventListener('click', save);

    /* ── Init ───────────────────────────────────────────────── */
    await loadProject();
});
