/**
 * js/pages/messages.js
 * Admin Messages - supports All / Unread / Read filtering via API + client-side.
 */
document.addEventListener('DOMContentLoaded', async () => {

    /* ── State ──────────────────────────────────────────── */
    let allMessages  = [];   // full list (all messages from API)
    let activeId     = null;
    let activeFilter = 'all';

    /* ── DOM refs ───────────────────────────────────────── */
    const msgList    = document.getElementById('msg-list');
    const emptyPanel = document.getElementById('msg-empty');
    const viewPanel  = document.getElementById('msg-view');
    const badge      = document.getElementById('unread-badge');
    const searchEl   = document.getElementById('msg-search');

    const elAvatar   = document.getElementById('msg-view-avatar');
    const elSubject  = document.getElementById('msg-view-subject');
    const elName     = document.getElementById('msg-view-name');
    const elEmail    = document.getElementById('msg-view-email');
    const elDate     = document.getElementById('msg-view-date');
    const elBody     = document.getElementById('msg-view-body');
    const btnRead    = document.getElementById('btn-read-msg');
    const btnDel     = document.getElementById('btn-del-msg');

    const filterBtns = {
        all:    document.getElementById('filter-all'),
        unread: document.getElementById('filter-unread'),
        read:   document.getElementById('filter-read'),
    };

    /* ── Helpers ────────────────────────────────────────── */
    const initials = n =>
        (n ?? '?').trim().split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2);

    const fmtDate = iso => {
        if (!iso || iso.startsWith('0001')) return '';
        const d = new Date(iso), now = new Date();
        const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        if (d.toDateString() === now.toDateString()) return `Today · ${time}`;
        const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
        if (d.toDateString() === yesterday.toDateString()) return `Yesterday · ${time}`;
        return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) + ` · ${time}`;
    };

    const normalise = m => ({
        ...m,
        isRead: m.isRead === true || m.is_read === true ||
                String(m.isRead) === 'true' || String(m.is_read) === 'true',
    });

    const showView = show => {
        emptyPanel.style.display = show ? 'none' : '';
        viewPanel.style.display  = show ? 'flex' : 'none';
    };

    /* ── Filter button highlight ────────────────────────── */
    const ACTIVE_CLS   = 'flex-1 py-1.5 text-xs font-medium rounded bg-white/10 text-white border border-white/10';
    const INACTIVE_CLS = 'flex-1 py-1.5 text-xs font-medium rounded text-gray-400 hover:bg-white/5 border border-transparent';

    function setActiveFilterBtn(key) {
        Object.keys(filterBtns).forEach(k => {
            if (filterBtns[k]) filterBtns[k].className = (k === key) ? ACTIVE_CLS : INACTIVE_CLS;
        });
    }

    /* ── Load messages from API ─────────────────────────── */
    async function load() {
        // Skeleton placeholders are already in the HTML — no need to overwrite
        try {
            const res = await AdminAPI.getMessagesByProfile();
            const raw = Array.isArray(res) ? res : (res?.value ?? []);

            allMessages = raw.map(m => ({
                ...m,
                isRead: Boolean(m.isRead)
            }));

            // Sort: unread first, then newest first
            allMessages.sort((a, b) => {
                if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
                const da = new Date(a.sentAt || a.createdAt || 0);
                const db = new Date(b.sentAt || b.createdAt || 0);
                return db - da;
            });

            console.log(`[Messages] Loaded ${allMessages.length} total, ${allMessages.filter(m => !m.isRead).length} unread.`);
        } catch (e) {
            console.error('Messages load failed:', e);
            msgList.innerHTML = '<p class="p-6 text-center text-red-500 text-sm">Failed to load messages. Check console.</p>';
            return;
        }
        updateBadge();
        renderList();
    }

    /* ── Unread badge ───────────────────────────────────── */
    function updateBadge() {
        const n = allMessages.filter(m => !m.isRead).length;
        badge.textContent   = n;
        badge.style.display = n > 0 ? '' : 'none';
    }

    /* ── Get visible list based on active filter + search ─ */
    function getFilteredList() {
        const q = (searchEl?.value ?? '').toLowerCase().trim();
        let list = [...allMessages];

        // Tab filter
        if (activeFilter === 'unread') list = list.filter(m => !m.isRead);
        else if (activeFilter === 'read') list = list.filter(m => m.isRead);

        // Search
        if (q) {
            list = list.filter(m =>
                (m.senderName  ?? '').toLowerCase().includes(q) ||
                (m.subject     ?? '').toLowerCase().includes(q) ||
                (m.messageBody || m.message || '').toLowerCase().includes(q)
            );
        }
        return list;
    }

    /* ── Render list panel ──────────────────────────────── */
    function renderList() {
        const list = getFilteredList();
        const q    = (searchEl?.value ?? '').trim();

        if (list.length === 0) {
            const txt = q
                ? 'No results found.'
                : activeFilter === 'unread'
                    ? 'All messages are read ✓'
                    : activeFilter === 'read'
                        ? 'No read messages.'
                        : 'No messages yet.';
            msgList.innerHTML = `<p class="p-6 text-center text-gray-600 text-sm">${txt}</p>`;
            updateNavButtons();
            return;
        }

        msgList.innerHTML = list.map(m => {
            const cls = [
                'msg-item p-4 border-b border-white/5 cursor-pointer',
                m.isRead ? 'is-read' : 'is-unread',
                m.id === activeId ? 'is-active' : ''
            ].join(' ');
            const dateStr = fmtDate(m.sentAt || m.createdAt);
            const preview = (m.messageBody || m.message || '').slice(0, 70);

            return `
            <div class="${cls}" onclick="MsgPage.open(${Number(m.id)})">
                <div class="flex justify-between items-center mb-1">
                    <span class="msg-name text-sm truncate max-w-[200px] ${m.isRead ? 'text-gray-300' : 'text-white font-bold'}">
                        ${escapeHtml(m.senderName ?? 'Unknown')}
                    </span>
                    <span class="text-xs text-gray-500 shrink-0 ml-2">${escapeHtml(dateStr)}</span>
                </div>
                <p class="text-xs font-medium truncate mb-0.5 ${m.isRead ? 'text-gray-400' : 'text-white/80'}">
                    ${escapeHtml(m.subject ?? '(no subject)')}
                </p>
                <p class="text-xs text-gray-600 truncate">${escapeHtml(preview)}</p>
                ${!m.isRead ? '<div class="unread-dot"></div>' : ''}
            </div>`;
        }).join('');

        updateNavButtons();
    }

    /* ── Open / view message ────────────────────────────── */
    window.MsgPage = {
        async open(id) {
            activeId = id;
            const msg = allMessages.find(m => m.id === id);
            if (!msg) return;

            elAvatar.textContent  = initials(msg.senderName);
            elSubject.textContent = msg.subject ?? '(no subject)';
            elName.textContent    = msg.senderName ?? '';
            elEmail.textContent   = msg.senderEmail ?? '';
            elDate.textContent    = fmtDate(msg.sentAt || msg.createdAt);
            elBody.textContent    = msg.messageBody || msg.message || '(empty)';
            btnRead.style.display = msg.isRead ? 'none' : '';

            showView(true);
            renderList();
            updateNavButtons();

            /* Auto mark-as-read */
            if (!msg.isRead) {
                try {
                    await AdminAPI.markMessageAsRead(id);
                    msg.isRead = true;
                    btnRead.style.display = 'none';
                    updateBadge();
                    renderList();
                } catch (e) { console.warn('MarkAsRead failed:', e); }
            }
        }
    };

    /* ── Toolbar: Mark as read button ───────────────────── */
    btnRead?.addEventListener('click', async () => {
        if (!activeId) return;
        try {
            await AdminAPI.markMessageAsRead(activeId);
            const m = allMessages.find(m => m.id === activeId);
            if (m) m.isRead = true;
            btnRead.style.display = 'none';
            updateBadge();
            renderList();
            AdminUI.showToast('Marked as read.', 'success');
        } catch { AdminUI.showToast('Failed to mark as read.', 'error'); }
    });

    /* ── Toolbar: Delete button ─────────────────────────── */
    btnDel?.addEventListener('click', async () => {
        if (!activeId) return;
        const ok = await AdminUI.confirm({
            title: 'Mesajı Sil',
            message: 'Bu mesaj kalıcı olarak silinecek.',
        });
        if (!ok) return;
        try {
            await AdminAPI.deleteMessage(activeId);
            allMessages = allMessages.filter(m => m.id !== activeId);
            activeId = null;
            showView(false);
            updateBadge();
            renderList();
            AdminUI.showToast('Message deleted.', 'success');
        } catch { AdminUI.showToast('Failed to delete.', 'error'); }
    });

    /* ── Prev / Next navigation ─────────────────────────── */
    const navLabel = document.getElementById('msg-nav-label');
    const btnPrev  = document.getElementById('btn-prev-msg');
    const btnNext  = document.getElementById('btn-next-msg');

    function updateNavButtons() {
        const list = getFilteredList();
        const idx  = list.findIndex(m => m.id === activeId);
        if (idx === -1 || !activeId) {
            if (navLabel) navLabel.textContent = '';
            if (btnPrev)  btnPrev.disabled = true;
            if (btnNext)  btnNext.disabled = true;
            return;
        }
        if (navLabel) navLabel.textContent = `${idx + 1} / ${list.length}`;
        if (btnPrev)  btnPrev.disabled = idx <= 0;
        if (btnNext)  btnNext.disabled = idx >= list.length - 1;
    }

    btnPrev?.addEventListener('click', () => {
        const list = getFilteredList();
        const idx  = list.findIndex(m => m.id === activeId);
        if (idx > 0) MsgPage.open(list[idx - 1].id);
    });

    btnNext?.addEventListener('click', () => {
        const list = getFilteredList();
        const idx  = list.findIndex(m => m.id === activeId);
        if (idx < list.length - 1) MsgPage.open(list[idx + 1].id);
    });

    /* ── Filter tab buttons ─────────────────────────────── */
    filterBtns.all?.addEventListener('click', () => {
        activeFilter = 'all';
        setActiveFilterBtn('all');
        renderList();
    });

    filterBtns.unread?.addEventListener('click', () => {
        activeFilter = 'unread';
        setActiveFilterBtn('unread');
        renderList();
    });

    filterBtns.read?.addEventListener('click', () => {
        activeFilter = 'read';
        setActiveFilterBtn('read');
        renderList();
    });

    /* ── Search ─────────────────────────────────────────── */
    searchEl?.addEventListener('input', renderList);

    /* ── Init ───────────────────────────────────────────── */
    load();
});
