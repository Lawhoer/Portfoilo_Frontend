/**
 * js/pages/projects.js
 * Loads projects from API, renders draggable rows.
 * Drag-drop reorders displayOrder -> debounce-saves via PUT.
 * stat-draft kutusunda toplam proje views (allTime) gösterilir.
 */

document.addEventListener('DOMContentLoaded', async () => {
    const tbody     = document.getElementById('projects-table-body');
    const countEl   = document.getElementById('projects-count');
    const statTotal = document.getElementById('stat-total');
    const statPubl  = document.getElementById('stat-published');
    const statDraft = document.getElementById('stat-draft');   // Toplam view sayısı buraya

    let projectsData = [];
    let clicksMap    = {};   // projectId -> allTime clicks
    let dragEl       = null;
    let dragOverEl   = null;
    let reorderTimer = null;

    /* ── Stats ──────────────────────────────────────────────── */
    function updateStats() {
        const rows      = tbody.querySelectorAll('tr[data-project-id]');
        const total     = rows.length;
        const published = [...rows].filter(r => r.dataset.isPublished === 'true').length;

        // Helper: clear skeleton and set text
        function setText(el, val) {
            if (!el) return;
            while (el.firstChild) el.removeChild(el.firstChild);
            el.appendChild(document.createTextNode(String(val)));
        }

        setText(statTotal, total);
        // Purple "Published" card: "published / total" format
        setText(statPubl, `${published} / ${total}`);
        // Orange "Total Views" card: sum of all project clicks
        const totalViews = Object.values(clicksMap).reduce((s, v) => s + v, 0);
        setText(statDraft, totalViews.toLocaleString());

        if (countEl) countEl.innerHTML = `Showing <span class="font-medium text-white">${total}</span> project${total !== 1 ? 's' : ''}`;
    }

    /* ── Delete ─────────────────────────────────────────────── */
    window.deleteProject = async function (id) {
        const ok = await AdminUI.confirm({
            title: 'Projeyi Sil',
            message: 'Bu proje ve tüm resimleri kalıcı olarak silinecek.',
        });
        if (!ok) return;
        try {
            // 1. Collect project images from already-loaded data (no extra API call)
            const project = projectsData.find(p => String(p.id) === String(id));
            const images  = project?.projectImages ?? [];

            // 2. Soft-delete each image's file record before removing the project
            if (images.length > 0) {
                // Build a path→fileId map from the profile's files list
                let filePathMap = {};
                try {
                    const filesRaw  = await AdminAPI.getFiles(AdminAPI.CURRENT_PROFILE_ID);
                    const filesList = Array.isArray(filesRaw) ? filesRaw : (filesRaw?.value ?? []);
                    filesList.forEach(f => {
                        // Try common path field names; fall back to storedFileName
                        const path = f.filePath ?? f.storedFileName ?? f.fileUrl ?? f.url ?? null;
                        if (path && f.id) {
                            filePathMap[path] = f.id;
                            // Also index by filename alone as a fallback
                            const filename = path.split('/').pop();
                            if (filename && !(filename in filePathMap)) filePathMap[filename] = f.id;
                        }
                    });
                } catch (e) {
                    console.warn('Could not fetch files list for soft-delete:', e);
                }

                for (const img of images) {
                    const imgPath = img.imageUrl;
                    if (!imgPath) continue;
                    const filename = imgPath.split('/').pop();
                    const fileId   = filePathMap[imgPath] ?? filePathMap[filename];
                    if (fileId) {
                        try {
                            await AdminAPI.deleteFile(fileId);
                        } catch (e) {
                            console.warn(`Soft-delete failed for file ${fileId}:`, e);
                        }
                    }
                }
            }

            // 3. Delete the project (cascades ProjectImage records on the server)
            await AdminAPI.deleteProject(id);
            AdminUI.showToast('Project deleted', 'success');
            document.querySelector(`tr[data-project-id="${id}"]`)?.remove();
            updateStats();
        } catch (e) {
            console.error(e);
            AdminUI.showToast('Failed to delete project', 'error');
        }
    };

    /* ── Build one table row ────────────────────────────────── */
    function buildRow(p) {
        let img = null;
        if (p.projectImages?.length) {
            const sortedImgs = [...p.projectImages].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
            img = getImageUrl(sortedImgs[0].imageUrl);
        }
        const status = p.isPublished ? 'Published' : 'Draft';
        const colCls = p.isPublished
            ? 'bg-green-900/30 text-green-300 border-green-800'
            : 'bg-yellow-900/30 text-yellow-300 border-yellow-800';
        const dot  = p.isPublished ? 'bg-green-500' : 'bg-yellow-500';
        const date = p.created_at ? new Date(p.created_at).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }) : '—';
        const views = (clicksMap[p.id] ?? 0).toLocaleString();

        const tr = document.createElement('tr');
        tr.className = 'hover:bg-white/10 transition-colors group cursor-grab active:cursor-grabbing border-b border-white/5';
        tr.dataset.projectId = p.id;
        tr.dataset.isPublished  = p.isPublished;
        tr.draggable = true;

        tr.innerHTML = `
            <!-- Name (includes drag handle) -->
            <td class="px-6 py-4">
                <div class="flex items-center gap-4">
                    <!-- Drag handle -->
                    <div class="drag-handle shrink-0 flex flex-col gap-[3px] text-gray-600
                                group-hover:text-gray-400 transition-colors cursor-grab
                                active:cursor-grabbing select-none" title="Drag to reorder">
                        <span class="block w-4 h-[2px] bg-current rounded"></span>
                        <span class="block w-4 h-[2px] bg-current rounded"></span>
                        <span class="block w-4 h-[2px] bg-current rounded"></span>
                        <span class="block w-4 h-[2px] bg-current rounded"></span>
                        <span class="block w-3 h-[2px] bg-current rounded"></span>
                    </div>
                    <!-- Thumbnail + text -->
                    <div class="flex items-center gap-4">
                        <div class="h-12 w-16 flex-shrink-0 overflow-hidden rounded-md border border-white/10 bg-white/5">
                            ${img
                                ? `<img src="${escapeHtml(img)}" class="h-full w-full object-cover" loading="lazy">`
                                : `<div class="h-full w-full flex items-center justify-center"><span class="material-symbols-outlined text-gray-600 text-xl">image</span></div>`
                            }
                        </div>
                        <div>
                            <div class="font-bold text-white text-base leading-tight">${escapeHtml(p.title ?? 'Untitled')}</div>
                            <div class="text-xs text-gray-500 mt-0.5">${escapeHtml((p.description ?? '').substring(0, 45))}${(p.description?.length ?? 0) > 45 ? '…' : ''}</div>
                        </div>
                    </div>
                </div>
            </td>
            <!-- Status -->
            <td class="px-6 py-4 text-center">
                <span class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${colCls}">
                    <span class="h-1.5 w-1.5 rounded-full ${dot}"></span>
                    ${status}
                </span>
            </td>
            <!-- Views -->
            <td class="px-6 py-4 text-center text-sm text-white font-medium">
                <div class="flex items-center justify-center gap-1.5">
                    <span class="material-symbols-outlined text-[14px] text-gray-500">visibility</span>
                    ${views}
                </div>
            </td>
            <!-- Date -->
            <td class="px-6 py-4 text-center text-xs text-gray-400">${date}</td>
            <!-- Actions -->
            <td class="px-6 py-4 text-center">
                <div class="flex items-center justify-center gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <a href="project-edit.html?id=${safeId(p.id)}" class="text-gray-400 hover:text-[#c5a57a] transition-colors p-1" title="Edit">
                        <span class="material-symbols-outlined text-[20px]">edit</span>
                    </a>
                    <button class="text-gray-400 hover:text-red-500 transition-colors p-1" onclick="deleteProject(${Number(p.id)})" title="Delete">
                        <span class="material-symbols-outlined text-[20px]">delete</span>
                    </button>
                    ${p.projectUrl ? `
                    <a href="${safeUrl(p.projectUrl)}" target="_blank" rel="noopener noreferrer" class="text-gray-400 hover:text-white transition-colors p-1" title="Open">
                        <span class="material-symbols-outlined text-[20px]">open_in_new</span>
                    </a>` : ''}
                </div>
            </td>`;

        return tr;
    }

    /* ── Attach drag listeners to a row ─────────────────────── */
    function attachDrag(tr) {
        tr.addEventListener('dragstart', e => {
            dragEl = tr;
            e.dataTransfer.effectAllowed = 'move';
            setTimeout(() => tr.classList.add('opacity-0'), 0);
        });

        tr.addEventListener('dragend', () => {
            dragEl?.classList.remove('opacity-0');
            dragEl     = null;
            dragOverEl = null;
            syncAndSave();
        });

        tr.addEventListener('dragover', e => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (!dragEl || dragEl === tr) return;

            dragOverEl = tr;

            const rect = tr.getBoundingClientRect();
            const midY = rect.top + rect.height / 2;
            if (e.clientY < midY) {
                tbody.insertBefore(dragEl, tr);
            } else {
                tbody.insertBefore(dragEl, tr.nextSibling);
            }
        });

        tr.addEventListener('dragleave', () => {});
        tr.addEventListener('drop', e => { e.preventDefault(); });
    }

    /* ── Sync DOM order -> save to API ───────────────────────── */
    function syncAndSave() {
        const rows = [...tbody.querySelectorAll('tr[data-project-id]')];

        const reordered = rows.map((row, idx) => {
            const p = projectsData.find(p => String(p.id) === row.dataset.projectId);
            if (p) p.displayOrder = idx + 1;
            return p;
        }).filter(Boolean);

        projectsData = reordered;

        if (reorderTimer) clearTimeout(reorderTimer);
        reorderTimer = setTimeout(() => saveReorder(), 700);
    }

    async function saveReorder() {
        if (!projectsData.length) return;

        try {
            await Promise.all(projectsData.map(p =>
                AdminAPI.updateProject(p.id, {
                    profileID:    AdminAPI.CURRENT_PROFILE_ID,
                    title:        p.title        ?? '',
                    description:  p.description  ?? null,
                    projectUrl:   p.projectUrl   ?? null,
                    displayOrder: p.displayOrder,
                    isPublished:  p.isPublished,
                })
            ));
            AdminUI.showToast('Order saved!', 'success');
        } catch (e) {
            console.error('Reorder save failed:', e);
            AdminUI.showToast('Failed to save order.', 'error');
        }
    }

    /* ── Render all rows ────────────────────────────────────── */
    function renderRows(list) {
        tbody.innerHTML = '';

        if (!list.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="px-6 py-12 text-center">
                        <div class="flex flex-col items-center gap-3">
                            <span class="material-symbols-outlined text-4xl text-gray-600">folder_open</span>
                            <p class="text-gray-500 text-sm">No projects yet. <a href="project-edit.html" class="text-[#c5a57a] hover:underline">Add your first project</a></p>
                        </div>
                    </td>
                </tr>`;
            return;
        }

        list.forEach(p => {
            const row = buildRow(p);
            attachDrag(row);
            tbody.appendChild(row);
        });
    }

    /* ── Load ───────────────────────────────────────────────── */
    try {
        const [projects, clicks] = await Promise.all([
            AdminAPI.getProjects(),
            AdminAPI.getProjectClicks().catch(() => []),
        ]);

        projectsData = Array.isArray(projects) ? projects : (projects?.value ?? []);

        // Fetch images if missing
        await Promise.all(projectsData.map(async (p) => {
            if (!p.projectImages || p.projectImages.length === 0) {
                try {
                    const imgs = await AdminAPI.getProjectImages(p.id);
                    p.projectImages = Array.isArray(imgs) ? imgs : (imgs?.value ?? []);
                } catch { p.projectImages = []; }
            }
        }));

        // Build clicks map: projectId -> allTime
        const clicksList = Array.isArray(clicks) ? clicks : [];
        clicksMap = Object.fromEntries(
            clicksList.map(c => [c.projectId, c.uniqueClicks?.allTime ?? 0])
        );

        // Sort by displayOrder
        projectsData.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

        renderRows(projectsData);
        updateStats();

    } catch (e) {
        console.error('Projects load failed:', e);
        if (tbody) tbody.innerHTML = `<tr><td colspan="5" class="px-6 py-8 text-center text-red-500 text-sm">Failed to load projects. Check console.</td></tr>`;
        if (statTotal) statTotal.textContent = '—';
        if (statPubl)  statPubl.textContent  = '—';
        if (statDraft) statDraft.textContent  = '—';
        if (countEl)   countEl.textContent   = 'Failed to load';
    }
});
