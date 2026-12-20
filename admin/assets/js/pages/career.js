/**
 * js/pages/career.js
 * DOM-based accordion — renders once, toggles 'is-open' class for smooth CSS animations.
 * POST/PUT/DELETE işlemleri AdminAPI.createCareer / updateCareer / deleteCareer ile yapılır.
 * Drag & Drop ile displayOrder güncellenir (0 = en üst, artan sıra).
 */
document.addEventListener('DOMContentLoaded', async () => {
    let careersData = [];

    const container      = document.getElementById('career-container');
    const totalEl        = document.getElementById('stat-total-entries');
    const daysEl         = document.getElementById('stat-days-active');
    const addBtn         = document.getElementById('btn-new-entry');
    const savingIndicator = document.getElementById('reorder-saving-indicator');

    // ─── Helpers ──────────────────────────────────────────────────────────────
    const toMonthInput = iso => {
        if (!iso) return '';
        const d = new Date(iso);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    };

    const toDisplayYear = iso => iso ? new Date(iso).getFullYear() : 'Present';

    const toISO = monthStr => monthStr ? new Date(monthStr + '-01').toISOString() : null;

    // ─── Stats ────────────────────────────────────────────────────────────────
    const updateStats = () => {
        const realData = careersData.filter(c => !String(c.id).startsWith('new-'));
        if (totalEl) totalEl.textContent = realData.length;

        const lastUpdEl = document.getElementById('stat-last-updated');

        if (realData.length > 0) {
            const mostRecent = realData.reduce((latest, c) => {
                const d = new Date(c.startDate);
                return (!latest || d > new Date(latest.startDate)) ? c : latest;
            }, null);

            if (daysEl && mostRecent) {
                if (!mostRecent.endDate) {
                    daysEl.textContent = '0';
                } else {
                    const end  = new Date(mostRecent.endDate);
                    const days = Math.ceil((Date.now() - end) / 86400000);
                    daysEl.textContent = days > 0 ? days : '0';
                }
            }

            // Last Updated — most recently modified entry
            if (lastUpdEl) {
                const latestDate = realData
                    .map(c => new Date(c.startDate))
                    .sort((a, b) => b - a)[0];
                const now = new Date();
                const diffDays = Math.floor((now - latestDate) / 86400000);
                lastUpdEl.textContent = diffDays === 0 ? 'Today' : diffDays === 1 ? '1d ago' : `${diffDays}d ago`;
            }
        } else {
            if (daysEl) daysEl.textContent = '0';
            if (lastUpdEl) lastUpdEl.textContent = '—';
        }
    };

    // ─── Render ───────────────────────────────────────────────────────────────
    const renderAll = (openId = null) => {
        if (!container) return;

        if (careersData.length === 0) {
            container.innerHTML = '<div class="text-center text-gray-400 py-10">No career entries yet. Click <strong>New Entry</strong> to add one.</div>';
            return;
        }

        container.innerHTML = careersData.map((c) => {
            const isOpen    = openId !== null ? (c.id === openId) : false;
            const sYear     = toDisplayYear(c.startDate);
            const eYear     = c.endDate ? toDisplayYear(c.endDate) : 'Present';
            const isPresent = !c.endDate;
            const isNew     = String(c.id).startsWith('new-');

            return `
            <div class="career-item relative pl-12 md:pl-20 ${isOpen ? 'is-open' : ''}"
                 data-id="${safeId(c.id)}">
                <!-- Timeline dot -->
                <div class="career-dot absolute left-2 md:left-6 top-6 w-4 h-4 rounded-full bg-gray-600 border-4 border-[#0c1419]"></div>

                <!-- Card wrapper -->
                <div class="admin-card relative overflow-hidden transition-all duration-300">

                    <!-- EDITING / NEW badge (only visible when open) -->
                    <div class="career-editing-badge absolute top-0 right-0 px-3 py-1 ${isNew ? 'bg-green-500' : 'bg-[#c5a57a]'} text-black text-xs font-bold rounded-bl-lg rounded-tr-lg z-10">
                        ${isNew ? 'NEW' : 'EDITING'}
                    </div>

                    <!-- ── COLLAPSED SUMMARY (click to expand) ── -->
                    <div class="career-summary p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 cursor-pointer group"
                         onclick="AdminCareer.toggle('${safeId(c.id)}')">

                        <!-- Drag handle (left of content, not dragging new entries) -->
                        ${!isNew ? `
                        <div class="career-drag-handle shrink-0 cursor-grab active:cursor-grabbing text-gray-600 hover:text-gray-300 transition-colors flex flex-col gap-[3px] px-1 py-1 rounded pointer-events-auto mr-1 -ml-2"
                             title="Drag to reorder"
                             onmousedown="event.stopPropagation(); this.closest('.career-item').setAttribute('draggable', 'true')"
                             onmouseup="this.closest('.career-item').removeAttribute('draggable')"
                             onmouseleave="this.closest('.career-item').removeAttribute('draggable')"
                             onclick="event.stopPropagation()">
                            <span class="block w-4 h-[2px] bg-current rounded"></span>
                            <span class="block w-4 h-[2px] bg-current rounded"></span>
                            <span class="block w-4 h-[2px] bg-current rounded"></span>
                            <span class="block w-4 h-[2px] bg-current rounded"></span>
                            <span class="block w-4 h-[2px] bg-current rounded"></span>
                            <span class="block w-4 h-[2px] bg-current rounded"></span>
                        </div>` : `<div class="w-5 shrink-0"></div>`}

                        <div class="flex-1 pointer-events-none">
                            <h4 class="text-xl font-bold text-white group-hover:text-[#c5a57a] transition-colors">${escapeHtml(c.jobTitle || (isNew ? '— New Entry —' : 'Untitled'))}</h4>
                            <div class="flex items-center gap-2 mt-1 mb-2">
                                <span class="text-[#c5a57a] font-medium text-sm">${escapeHtml(c.companyName || (isNew ? 'Fill in the form below' : ''))}</span>
                                ${c.startDate ? `<span class="w-1 h-1 bg-gray-500 rounded-full"></span>
                                <span class="text-gray-500 text-xs">${sYear} – ${eYear}</span>` : ''}
                            </div>
                            <p class="text-gray-400 text-sm line-clamp-2">${escapeHtml(c.description || '')}</p>
                        </div>

                        <div class="flex items-center gap-2 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                            <button type="button" onclick="event.stopPropagation(); AdminCareer.toggle('${safeId(c.id)}')"
                                class="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors" title="Edit">
                                <span class="material-symbols-outlined text-xl">edit</span>
                            </button>
                            <button type="button" onclick="event.stopPropagation(); AdminCareer.delete('${safeId(c.id)}')"
                                class="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors" title="Delete">
                                <span class="material-symbols-outlined text-xl">delete</span>
                            </button>
                        </div>
                    </div>

                    <!-- ── EXPANDED FORM ── -->
                    <div class="career-form-body">
                        <div class="px-6 pb-6 pt-2">
                            <h4 class="text-xs font-bold text-gray-500 uppercase mb-4 tracking-wider">${isNew ? 'New Career Entry' : 'Edit Role'}</h4>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div class="space-y-1">
                                    <label class="admin-label">Job Title <span class="text-red-400">*</span></label>
                                    <input type="text" id="c-title-${safeId(c.id)}" class="admin-input" value="${escapeHtml(c.jobTitle || '')}" placeholder="e.g. Software Engineer">
                                </div>
                                <div class="space-y-1">
                                    <label class="admin-label">Company <span class="text-red-400">*</span></label>
                                    <input type="text" id="c-company-${safeId(c.id)}" class="admin-input" value="${escapeHtml(c.companyName || '')}" placeholder="e.g. Google">
                                </div>
                            </div>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                <div class="space-y-1">
                                    <label class="admin-label">Start Date <span class="text-red-400">*</span></label>
                                    <input type="month" id="c-start-${safeId(c.id)}" class="admin-input" value="${toMonthInput(c.startDate)}">
                                </div>
                                <div class="space-y-1">
                                    <label class="admin-label">End Date</label>
                                    <div class="flex gap-2 items-center">
                                        <input type="month" id="c-end-${safeId(c.id)}" class="admin-input transition-opacity"
                                            value="${toMonthInput(c.endDate)}" ${isPresent ? 'disabled' : ''} style="${isPresent ? 'opacity:0.4;cursor:not-allowed' : ''}">
                                        <div class="flex items-center gap-2 shrink-0">
                                            <input type="checkbox" id="c-present-${safeId(c.id)}" ${isPresent ? 'checked' : ''}
                                                class="rounded border-white/20 bg-white/5 text-[#c5a57a] focus:ring-[#c5a57a]"
                                                onchange="
                                                    const ei=document.getElementById('c-end-${safeId(c.id)}');
                                                    if(this.checked){ei.disabled=true;ei.style.opacity='0.4';ei.style.cursor='not-allowed';ei.value='';}
                                                    else{ei.disabled=false;ei.style.opacity='1';ei.style.cursor='default';}
                                                ">
                                            <label for="c-present-${safeId(c.id)}" class="text-sm text-gray-300 cursor-pointer">Present</label>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div class="space-y-1 mt-4">
                                <label class="admin-label">Description</label>
                                <textarea rows="3" id="c-desc-${safeId(c.id)}" class="admin-input" placeholder="Brief description of your role and responsibilities...">${escapeHtml(c.description || '')}</textarea>
                            </div>
                            <div class="flex justify-end gap-3 pt-4">
                                <button type="button" class="btn-secondary text-xs" onclick="AdminCareer.cancel('${safeId(c.id)}')">Cancel</button>
                                <button type="button" class="btn-primary btn-save-career text-xs flex items-center gap-2" onclick="AdminCareer.save('${safeId(c.id)}')">
                                    <span class="material-symbols-outlined text-base">save</span> ${isNew ? 'Create Entry' : 'Save Changes'}
                                </button>
                            </div>
                        </div>
                    </div>

                </div>
            </div>`;
        }).join('');

        // Attach drag & drop listeners after DOM is built
        attachDragListeners();
    };

    // ─── Toggle helper ────────────────────────────────────────────────────────
    const closeAllInstant = () => {
        container.querySelectorAll('.career-item.is-open').forEach(item => {
            item.classList.add('closing');
            item.classList.remove('is-open');
            requestAnimationFrame(() => item.classList.remove('closing'));
        });
    };

    // ─── Drag & Drop (same pattern as settings/playlist) ─────────────────────
    let dragEl      = null;
    let dragOverEl  = null;
    let reorderTimer = null;
    let dragClone   = null;

    const attachDragListeners = () => {
        container.querySelectorAll('.career-item').forEach(item => {

            item.addEventListener('dragstart', e => {
                if (item.getAttribute('draggable') !== 'true') {
                    e.preventDefault();
                    return;
                }
                dragEl = item;
                e.dataTransfer.effectAllowed = 'move';
                
                // Chrome Fix: Creating a completely isolated clone on the body 
                // prevents Chrome's snapshot algorithm from capturing following siblings
                const card = item.querySelector('.admin-card');
                if (card) {
                    if (dragClone) dragClone.remove();
                    dragClone = card.cloneNode(true);
                    dragClone.style.width = card.offsetWidth + 'px';
                    dragClone.style.height = card.offsetHeight + 'px';
                    dragClone.style.position = 'absolute';
                    dragClone.style.top = '-9999px';
                    dragClone.style.left = '-9999px';
                    dragClone.style.zIndex = '999999';
                    document.body.appendChild(dragClone);
                    
                    e.dataTransfer.setDragImage(dragClone, 40, 40);
                }

                setTimeout(() => item.classList.add('opacity-40', 'scale-[0.99]'), 0);
            });

            item.addEventListener('dragend', () => {
                if (dragClone) {
                    dragClone.remove();
                    dragClone = null;
                }
                item.removeAttribute('draggable');
                dragEl?.classList.remove('opacity-40', 'scale-[0.99]');
                container.querySelectorAll('.career-item').forEach(i =>
                    i.classList.remove('!border-[#c5a57a]')
                );
                dragEl     = null;
                dragOverEl = null;
                syncAndSave();
            });

            item.addEventListener('dragover', e => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (!dragEl || dragEl === item) return;

                if (dragOverEl && dragOverEl !== item)
                    dragOverEl.classList.remove('!border-[#c5a57a]');
                dragOverEl = item;
                item.classList.add('!border-[#c5a57a]');

                const rect = item.getBoundingClientRect();
                const midY = rect.top + rect.height / 2;
                if (e.clientY < midY) {
                    container.insertBefore(dragEl, item);
                } else {
                    container.insertBefore(dragEl, item.nextSibling);
                }
            });

            item.addEventListener('dragleave', () => {
                item.classList.remove('!border-[#c5a57a]');
            });

            item.addEventListener('drop', e => {
                e.preventDefault();
                item.classList.remove('!border-[#c5a57a]');
            });
        });
    };

    // Sync careersData order from DOM then debounce-save
    const syncAndSave = () => {
        const items = container.querySelectorAll('.career-item');
        const ordered = [];
        items.forEach((el, idx) => {
            const id  = el.dataset.id;
            const rec = careersData.find(c => String(c.id) === id);
            if (rec) {
                rec.displayOrder = idx + 1;
                ordered.push(rec);
            }
        });
        // Also keep any in-memory items not in DOM (shouldn't happen, but safe)
        careersData = ordered;
        updateStats();

        if (reorderTimer) clearTimeout(reorderTimer);
        reorderTimer = setTimeout(() => saveReorder(), 600);
    };

    // ─── Save Display Order via PUT calls ─────────────────────────────────────
    const saveReorder = async () => {
        const realItems = careersData.filter(c => !String(c.id).startsWith('new-'));
        if (realItems.length === 0) return;

        if (savingIndicator) savingIndicator.classList.add('visible');

        try {
            await Promise.all(realItems.map(c =>
                AdminAPI.updateCareer(c.id, {
                    profileID:    AdminAPI.CURRENT_PROFILE_ID,
                    jobTitle:     c.jobTitle     || '',
                    companyName:  c.companyName  || '',
                    startDate:    c.startDate,
                    endDate:      c.endDate   || null,
                    description:  c.description  || '',
                    displayOrder: c.displayOrder
                })
            ));
            AdminUI.showToast('Order saved!', 'success');
        } catch (e) {
            console.error('Reorder save failed:', e);
            AdminUI.showToast('Failed to save new order.', 'error');
        } finally {
            if (savingIndicator) savingIndicator.classList.remove('visible');
        }
    };

    // ─── Public API (used by inline onclick) ──────────────────────────────────
    window.AdminCareer = {

        toggle(id) {
            const el = container.querySelector(`[data-id="${id}"]`);
            if (!el) return;
            const wasOpen = el.classList.contains('is-open');

            closeAllInstant();

            if (!wasOpen) {
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        el.classList.add('is-open');
                        setTimeout(() => {
                            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        }, 60);
                    });
                });
            }
        },

        cancel(id) {
            const isNew = String(id).startsWith('new-');
            if (isNew) {
                careersData = careersData.filter(c => c.id !== id);
                renderAll();
                updateStats();
            } else {
                this.toggle(id);
            }
        },

        async save(id) {
            const isNew    = String(id).startsWith('new-');
            const title    = document.getElementById(`c-title-${id}`)?.value?.trim();
            const company  = document.getElementById(`c-company-${id}`)?.value?.trim();
            const start    = document.getElementById(`c-start-${id}`)?.value;
            const present  = document.getElementById(`c-present-${id}`)?.checked;
            const end      = present ? null : document.getElementById(`c-end-${id}`)?.value;
            const desc     = document.getElementById(`c-desc-${id}`)?.value?.trim();

            if (!title)   { AdminUI.showToast('Job Title is required.',    'warning'); return; }
            if (!company) { AdminUI.showToast('Company name is required.', 'warning'); return; }
            if (!start)   { AdminUI.showToast('Start Date is required.',   'warning'); return; }

            // displayOrder for new entry = number of existing real items (0-indexed next slot)
            const realCount = careersData.filter(c => !String(c.id).startsWith('new-')).length;
            const payload = {
                profileID:    AdminAPI.CURRENT_PROFILE_ID,
                jobTitle:     title,
                companyName:  company,
                startDate:    toISO(start),
                endDate:      toISO(end),
                description:  desc || '',
                displayOrder: isNew
                    ? realCount          // will be 0-indexed from top after reorder
                    : (careersData.find(c => c.id === id)?.displayOrder ?? 0)
            };

            const saveBtn  = document.querySelector(`[data-id="${id}"] .btn-save-career`);
            const origHtml = saveBtn?.innerHTML;
            if (saveBtn) { saveBtn.innerHTML = '<span class="material-symbols-outlined text-base animate-spin">progress_activity</span> Saving...'; saveBtn.disabled = true; }

            try {
                if (isNew) {
                    const created = await AdminAPI.createCareer(payload);
                    AdminUI.showToast('Career entry created!', 'success');
                    await loadCareers(created?.id ?? null);
                } else {
                    await AdminAPI.updateCareer(id, payload);
                    AdminUI.showToast('Career updated successfully.', 'success');
                    await loadCareers(id);
                }
            } catch (e) {
                console.error('Career save error:', e);
                AdminUI.showToast('Failed to save changes. Please try again.', 'error');
                if (saveBtn && origHtml) { saveBtn.innerHTML = origHtml; saveBtn.disabled = false; }
            }
        },

        async delete(id) {
            const ok = await AdminUI.confirm({
                title: 'Kariyer Kaydını Sil',
                message: 'Bu kariyer kaydı kalıcı olarak silinecek.',
            });
            if (!ok) return;

            if (String(id).startsWith('new-')) {
                careersData = careersData.filter(c => c.id !== id);
                renderAll();
                updateStats();
                return;
            }

            try {
                await AdminAPI.deleteCareer(id);
                AdminUI.showToast('Entry deleted.', 'success');
                await loadCareers();
            } catch (e) {
                console.error('Career delete error:', e);
                AdminUI.showToast('Failed to delete entry.', 'error');
            }
        }
    };

    // ─── New Entry Button ─────────────────────────────────────────────────────
    if (addBtn) {
        addBtn.addEventListener('click', () => {
            careersData = careersData.filter(c => !String(c.id).startsWith('new-'));
            closeAllInstant();

            const tempId = `new-${Date.now()}`;
            careersData.unshift({
                id:           tempId,
                jobTitle:     '',
                companyName:  '',
                startDate:    null,
                endDate:      null,
                description:  '',
                displayOrder: careersData.length
            });

            renderAll(tempId);
            updateStats();

            setTimeout(() => {
                container.firstElementChild?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 80);
        });
    }

    // ─── Load ─────────────────────────────────────────────────────────────────
    const loadCareers = async (keepOpenId = null) => {
        try {
            const result = await AdminAPI.getCareers();
            careersData  = Array.isArray(result) ? result : (result?.value ?? []);
            updateStats();
            renderAll(keepOpenId ?? null);

            if (!keepOpenId) {
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        const h = container.scrollHeight;
                        if (h > 0) container.style.minHeight = h + 'px';
                    });
                });
            }
        } catch (e) {
            console.error('Failed to load careers:', e);
            if (container) container.innerHTML = '<div class="text-red-500 text-center py-10">Failed to load career entries. Please check the API connection.</div>';
        }
    };

    loadCareers();
});
