/**
 * js/pages/events.js
 * Loads PageEvents from API and renders them in a filterable, paginated table.
 */

const EVENT_TYPE_NAMES = {
    0: 'PageView',
    1: 'Click',
    2: 'FormSubmit',
    3: 'PageInViewed',
    4: 'ProjectClick',
    5: 'PageClosed',
    6: 'Custom',
};

/* API may return eventType as integer (0) OR string name ("PageView") */
const EVENT_NAME_TO_INT = Object.fromEntries(
    Object.entries(EVENT_TYPE_NAMES).map(([k, v]) => [v, parseInt(k)])
);

function normalizeEventType(et) {
    if (et === null || et === undefined) return 6;
    if (typeof et === 'number') return et;
    const n = parseInt(et);
    if (!isNaN(n)) return n;
    return EVENT_NAME_TO_INT[et] ?? 6;
}

const PAGE_SIZE = 50;

document.addEventListener('DOMContentLoaded', async () => {
    const tbody      = document.getElementById('events-table-body');
    const countEl    = document.getElementById('events-count');
    const paginEl    = document.getElementById('pagination');
    const statTotal  = document.getElementById('stat-total');
    const statSess   = document.getElementById('stat-sessions');
    const statPClicks = document.getElementById('stat-pclicks');
    const searchEl   = document.getElementById('search-input');
    const typeFilter = document.getElementById('type-filter');
    const btnRefresh = document.getElementById('btn-refresh');

    let allEvents   = [];
    let filtered    = [];
    let currentPage = 1;

    /* ── Helpers ────────────────────────────────────────────── */
    function setText(el, val) {
        if (!el) return;
        while (el.firstChild) el.removeChild(el.firstChild);
        el.appendChild(document.createTextNode(String(val)));
    }

    function truncate(str, n) {
        if (!str) return '—';
        return str.length > n ? str.slice(0, n) + '…' : str;
    }

    /* Escape special chars so they don't break HTML title attributes */
    function escAttr(str) {
        if (!str) return '';
        return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function formatDate(raw) {
        if (!raw) return '—';
        const d = new Date(raw);
        if (isNaN(d)) return String(raw);
        return d.toLocaleString('tr-TR', {
            day: '2-digit', month: '2-digit', year: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
        });
    }

    /* ── Stats ──────────────────────────────────────────────── */
    function updateStats() {
        const total    = allEvents.length;
        const sessions = new Set(allEvents.map(e => e.sessionId).filter(Boolean)).size;
        const pclicks  = allEvents.filter(e => normalizeEventType(e.eventType) === 4).length;

        setText(statTotal,   total.toLocaleString());
        setText(statSess,    sessions.toLocaleString());
        setText(statPClicks, pclicks.toLocaleString());

        const showing = Math.min(PAGE_SIZE, filtered.length - PAGE_SIZE * (currentPage - 1));
        countEl.innerHTML = `Gösterilen <span class="font-medium text-white">${Math.max(0, showing)}</span> / <span class="font-medium text-white">${filtered.length}</span> kayıt`;
    }

    /* ── Build one row ──────────────────────────────────────── */
    function buildRow(e) {
        const typeNum   = normalizeEventType(e.eventType);
        const typeLabel = EVENT_TYPE_NAMES[typeNum] ?? String(e.eventType);
        const sessionShort = e.sessionId ? e.sessionId.slice(0, 8) + '…' : '—';

        const tr = document.createElement('tr');
        tr.className = 'border-b border-white/5 hover:bg-white/[0.03] transition-colors';

        tr.innerHTML = `
            <td class="px-4 py-3 text-center font-mono text-xs text-gray-500">${e.id}</td>
            <td class="px-4 py-3 text-center">
                <span class="event-badge event-badge-${typeNum}">${typeLabel}</span>
            </td>
            <td class="px-4 py-3 font-mono text-xs text-gray-400 max-w-[160px] truncate" title="${escAttr(e.pagePath)}">${e.pagePath ?? '—'}</td>
            <td class="px-4 py-3 text-center font-mono text-[11px] text-gray-500" title="${escAttr(e.sessionId)}">${sessionShort}</td>
            <td class="px-4 py-3 text-center text-xs text-gray-400">
                ${e.elementId
                    ? `<span class="font-mono">${truncate(e.elementId, 14)}</span>${e.elementTag ? `<span class="text-gray-600 ml-1">&lt;${e.elementTag}&gt;</span>` : ''}`
                    : '—'}
            </td>
            <td class="px-4 py-3 text-center text-xs font-mono text-gray-400">${e.projectId ?? '—'}</td>
            <td class="px-4 py-3 text-center text-xs font-mono text-gray-400">${e.socialId ?? '—'}</td>
            <td class="px-4 py-3 text-xs text-gray-300 truncate" title="${escAttr(e.extraData)}">${truncate(e.extraData, 45)}</td>
            <td class="px-4 py-3 text-center text-xs text-gray-500 whitespace-nowrap">${formatDate(e.createdAt ?? e.timestamp ?? e.occurredAt)}</td>`;

        return tr;
    }

    /* ── Render current page ────────────────────────────────── */
    function renderPage() {
        tbody.innerHTML = '';

        if (!filtered.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="9" class="px-6 py-12 text-center">
                        <div class="flex flex-col items-center gap-3">
                            <span class="material-symbols-outlined text-4xl text-gray-600">table_rows</span>
                            <p class="text-gray-500 text-sm">Eşleşen kayıt bulunamadı.</p>
                        </div>
                    </td>
                </tr>`;
            paginEl.innerHTML = '';
            updateStats();
            return;
        }

        const start = (currentPage - 1) * PAGE_SIZE;
        const slice = filtered.slice(start, start + PAGE_SIZE);
        slice.forEach(e => tbody.appendChild(buildRow(e)));

        renderPagination();
        updateStats();
    }

    /* ── Pagination ─────────────────────────────────────────── */
    function renderPagination() {
        const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
        paginEl.innerHTML = '';
        if (totalPages <= 1) return;

        const makeBtn = (label, page, disabled, active) => {
            const b = document.createElement('button');
            b.textContent = label;
            b.disabled = disabled;
            b.className = [
                'px-3 py-1 rounded text-xs font-medium transition-colors',
                active
                    ? 'bg-[#c5a57a] text-[#0c1419]'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed',
            ].join(' ');
            if (!disabled && !active) b.addEventListener('click', () => { currentPage = page; renderPage(); });
            return b;
        };

        paginEl.appendChild(makeBtn('‹', currentPage - 1, currentPage === 1, false));

        const pages = [];
        const total = totalPages;
        for (let i = 1; i <= total; i++) {
            if (i === 1 || i === total || (i >= currentPage - 2 && i <= currentPage + 2)) {
                pages.push(i);
            } else if (pages[pages.length - 1] !== '…') {
                pages.push('…');
            }
        }

        pages.forEach(p => {
            if (p === '…') {
                const span = document.createElement('span');
                span.textContent = '…';
                span.className = 'px-1 text-gray-600 text-xs';
                paginEl.appendChild(span);
            } else {
                paginEl.appendChild(makeBtn(p, p, false, p === currentPage));
            }
        });

        paginEl.appendChild(makeBtn('›', currentPage + 1, currentPage === total, false));
    }

    /* ── Filter ─────────────────────────────────────────────── */
    function applyFilter() {
        const q        = searchEl.value.trim().toLowerCase();
        const typeVal  = typeFilter.value; // "" or "0".."6"
        const typeNum  = typeVal !== '' ? parseInt(typeVal) : null;

        filtered = allEvents.filter(e => {
            const matchType = typeNum === null || normalizeEventType(e.eventType) === typeNum;
            const matchQ    = !q ||
                (e.pagePath  ?? '').toLowerCase().includes(q) ||
                (e.sessionId ?? '').toLowerCase().includes(q) ||
                (e.elementId ?? '').toLowerCase().includes(q);
            return matchType && matchQ;
        });

        currentPage = 1;
        renderPage();
    }

    /* ── Load ───────────────────────────────────────────────── */
    async function load() {
        tbody.innerHTML = `
            <tr><td colspan="9" class="px-6 py-10 text-center">
                <span class="material-symbols-outlined animate-spin text-[#c5a57a] text-2xl">progress_activity</span>
            </td></tr>`;
        setText(statTotal,   '…');
        setText(statSess,    '…');
        setText(statPClicks, '…');

        try {
            const raw = await AdminAPI.getPageEvents();
            allEvents = Array.isArray(raw) ? raw : (raw?.value ?? []);

            // Newest first — try common timestamp field names
            allEvents.sort((a, b) => {
                const ta = new Date(a.createdAt ?? a.timestamp ?? a.occurredAt ?? 0);
                const tb = new Date(b.createdAt ?? b.timestamp ?? b.occurredAt ?? 0);
                return tb - ta;
            });

            filtered = [...allEvents];
            renderPage();
        } catch (err) {
            console.error('Events load failed:', err);
            tbody.innerHTML = `<tr><td colspan="9" class="px-6 py-8 text-center text-red-500 text-sm">Yüklenemedi. Konsolu kontrol et.</td></tr>`;
            setText(statTotal,   '—');
            setText(statSess,    '—');
            setText(statPClicks, '—');
        }
    }

    /* ── Cleanup modal ──────────────────────────────────────── */
    const cleanupModal   = document.getElementById('cleanup-modal');
    const cleanupDateEl  = document.getElementById('cleanup-date');
    const cleanupConfirm = document.getElementById('cleanup-confirm');
    const cleanupCancel  = document.getElementById('cleanup-cancel');

    function openCleanup() {
        // Default: 30 days ago
        const d = new Date();
        d.setDate(d.getDate() - 30);
        cleanupDateEl.value = d.toISOString().slice(0, 10);
        cleanupModal.style.display = 'flex';
        requestAnimationFrame(() => cleanupModal.classList.add('visible'));
    }

    function closeCleanup() {
        cleanupModal.classList.remove('visible');
        cleanupModal.addEventListener('transitionend', () => {
            cleanupModal.style.display = 'none';
        }, { once: true });
    }

    document.getElementById('btn-cleanup').addEventListener('click', openCleanup);
    cleanupCancel.addEventListener('click', closeCleanup);
    cleanupModal.addEventListener('click', e => { if (e.target === cleanupModal) closeCleanup(); });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && cleanupModal.classList.contains('visible')) closeCleanup();
    });

    // Quick preset buttons
    document.querySelectorAll('.cleanup-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            const days = parseInt(btn.dataset.days);
            const d = new Date();
            d.setDate(d.getDate() - days);
            cleanupDateEl.value = d.toISOString().slice(0, 10);
        });
    });

    cleanupConfirm.addEventListener('click', async () => {
        const dateVal = cleanupDateEl.value;
        if (!dateVal) {
            AdminUI.showToast('Bir tarih seçmelisin.', 'error');
            return;
        }

        // beforeDate: seçilen günün sonu (23:59:59) — API o günü dahil etmez
        const beforeDate = `${dateVal}T23:59:59`;
        const readableDate = new Date(dateVal).toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });

        closeCleanup();

        const ok = await AdminUI.confirm({
            title: 'Emin misin?',
            message: `${readableDate} tarihinden önceki tüm eventler kalıcı silinecek. Bu işlem geri alınamaz.`,
            confirmText: 'Evet, Sil',
        });
        if (!ok) return;

        cleanupConfirm.disabled = true;
        try {
            await AdminAPI.cleanupPageEvents(beforeDate);
            AdminUI.showToast('Cleanup tamamlandı.', 'success');
            await load();
        } catch (err) {
            console.error('Cleanup failed:', err);
            AdminUI.showToast('Cleanup başarısız. Konsolu kontrol et.', 'error');
        } finally {
            cleanupConfirm.disabled = false;
        }
    });

    /* ── Wire ───────────────────────────────────────────────── */
    searchEl.addEventListener('input', applyFilter);
    typeFilter.addEventListener('change', applyFilter);
    btnRefresh.addEventListener('click', load);

    await load();
});
