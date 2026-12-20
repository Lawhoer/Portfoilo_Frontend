/**
 * js/pages/dashboard.js
 * Analytics: getPageViews() → { totals:{today,thisWeek,thisMonth,thisYear,allTime}, last30Days:[{date,count}] }
 * Confirmed API response shape via Swagger.
 */

// ── Helpers ──────────────────────────────────────────────────────────────
function setEl(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    // Replace all children with a single text node (handles nested skeleton spans)
    while (el.firstChild) el.removeChild(el.firstChild);
    el.appendChild(document.createTextNode(String(val)));
}

// ── Traffic chart state ────────────────────────────────────────────────────
let _pvTotals = { today: 0, thisWeek: 0, thisMonth: 0, thisYear: 0, allTime: 0 };
let _last30Days = [];
let _activePeriod = 'daily';

// ── Main ───────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
    try {
        const [projects, messages, careers, pageViewsRaw, projectClicks, summary, socials] = await Promise.all([
            AdminAPI.getProjects(),
            AdminAPI.getMessages(),
            AdminAPI.getCareers().catch(() => []),
            AdminAPI.getPageViews().catch((e) => { console.warn('pageViews fetch failed:', e); return null; }),
            AdminAPI.getProjectClicks().catch(() => []),
            AdminAPI.getAnalyticsSummary().catch(() => null),
            AdminAPI.getSocials().catch(() => []),
        ]);

        const projList = Array.isArray(projects) ? projects : (projects?.value ?? []);
        const msgList = Array.isArray(messages) ? messages : (messages?.value ?? []);
        const carList = Array.isArray(careers) ? careers : (careers?.value ?? []);
        const clicksList = Array.isArray(projectClicks) ? projectClicks : [];
        const unread = msgList.filter(m => !m.isRead).length;

        // Parse pageViews — API confirmed: { totals:{...}, last30Days:[...] }
        if (pageViewsRaw && typeof pageViewsRaw === 'object') {
            _pvTotals = pageViewsRaw.totals ?? _pvTotals;
            _last30Days = pageViewsRaw.last30Days ?? [];
            console.log('📊 PageViews loaded:', _pvTotals, 'last30Days entries:', _last30Days.length);
        } else {
            console.warn('📊 PageViews null or unexpected:', pageViewsRaw);
        }

        // ── Stat cards ──────────────────────────────────────────────────────
        setEl('dash-total-views', _pvTotals.allTime ?? 0);
        setEl('dash-unread-msgs', unread);
        setEl('dash-total-projects', projList.length);
        setEl('dash-career-count', carList.length);

        // ── Traffic chart ────────────────────────────────────────────────────
        _renderChart(_activePeriod);
        _initPeriodButtons();

        // ── Popular Projects table (sorted by views) ─────────────────────────
        const tbody = document.getElementById('dash-projects-tbody');
        if (tbody) {
            if (!projList.length) {
                tbody.innerHTML = `<tr><td colspan="4" class="py-6 text-center text-gray-500 text-sm">No projects yet.</td></tr>`;
            } else {
                const clickMap = Object.fromEntries(
                    clicksList.map(c => [c.projectId, c.uniqueClicks?.allTime ?? 0])
                );

                const sorted = [...projList].sort((a, b) => (clickMap[b.id] ?? 0) - (clickMap[a.id] ?? 0));
                const top3 = sorted.slice(0, 3);

                for (const p of top3) {
                    if (!p.projectImages || p.projectImages.length === 0) {
                        try {
                            const imgs = await AdminAPI.getProjectImages(p.id);
                            p.projectImages = Array.isArray(imgs) ? imgs : (imgs?.value ?? []);
                        } catch { p.projectImages = []; }
                    }
                }

                tbody.innerHTML = top3.map(p => {
                    let img = null;
                    if (p.projectImages?.length) {
                        const sortedImgs = [...p.projectImages].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
                        const rawUrl = sortedImgs[0].imageUrl;
                        img = typeof getImageUrl === 'function' ? getImageUrl(rawUrl) : rawUrl;
                    }
                    const status = p.isPublished ? 'Published' : 'Draft';
                    const col = p.isPublished ? 'green' : 'yellow';
                    const views = (clickMap[p.id] ?? 0).toLocaleString();
                    return `
                    <tr class="group hover:bg-white/5 transition-colors">
                        <td class="py-4 pl-2">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 rounded-lg bg-white/10 flex-shrink-0 bg-cover bg-center overflow-hidden"
                                    ${img ? `style="background-image:url('${safeCssUrl(img)}')"` : ''}></div>
                                <span class="font-medium text-white">${escapeHtml(p.title ?? 'Untitled')}</span>
                            </div>
                        </td>
                        <td class="py-4 text-center text-gray-400 text-xs">${escapeHtml((p.description ?? '').substring(0, 20))}${(p.description?.length ?? 0) > 20 ? '…' : ''}</td>
                        <td class="py-4 text-center text-white text-sm font-semibold">${views}</td>
                        <td class="py-4 pr-2 text-center">
                            <span class="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-${col}-500/10 text-${col}-500 border border-${col}-500/10">
                                <span class="w-1.5 h-1.5 rounded-full bg-${col}-500"></span>${status}
                            </span>
                        </td>
                    </tr>`;
                }).join('');
            }
        }

        // ── Social Clicks ────────────────────────────────────────────────────
        const socialContainer = document.getElementById('dash-social-list');
        if (socialContainer) {
            const socialClicksList = Array.isArray(summary?.socialClicks) ? summary.socialClicks : [];
            const socialsList      = Array.isArray(socials) ? socials : (socials?.value ?? []);

            // id → platformName map
            const socialNameMap = Object.fromEntries(socialsList.map(s => [s.id, s.platformName ?? `Social #${s.id}`]));

            if (!socialClicksList.length) {
                socialContainer.innerHTML = `<p class="text-xs text-gray-500 text-center py-4">Henüz social click verisi yok.</p>`;
            } else {
                const total = socialClicksList.reduce((sum, s) => sum + (s.uniqueClicks?.allTime ?? s.totalClicks ?? 0), 0);

                socialContainer.innerHTML = socialClicksList
                    .sort((a, b) => (b.uniqueClicks?.allTime ?? b.totalClicks ?? 0) - (a.uniqueClicks?.allTime ?? a.totalClicks ?? 0))
                    .map(s => {
                        const count   = s.uniqueClicks?.allTime ?? s.totalClicks ?? 0;
                        const name    = socialNameMap[s.socialId] ?? `Social #${s.socialId}`;
                        const pct     = total > 0 ? Math.round((count / total) * 100) : 0;
                        return `
                        <div class="space-y-1.5">
                            <div class="flex justify-between text-sm">
                                <span class="flex items-center gap-2 text-white">
                                    <span class="material-symbols-outlined text-[16px] text-[#c5a57a]">link</span>
                                    ${escapeHtml(name)}
                                </span>
                                <span class="text-gray-400">${count.toLocaleString()} <span class="text-gray-600 text-xs">(${pct}%)</span></span>
                            </div>
                            <div class="w-full bg-white/5 rounded-full h-1.5">
                                <div class="bg-[#c5a57a] h-1.5 rounded-full transition-all" style="width:${pct}%"></div>
                            </div>
                        </div>`;
                    }).join('');
            }
        }

        // ── Recent Messages ──────────────────────────────────────────────────
        const msgContainer = document.getElementById('dash-messages-list');
        if (msgContainer) {
            const recent = msgList.filter(m => !m.isRead).slice(0, 3);
            if (!recent.length) {
                msgContainer.innerHTML = `<p class="text-xs text-gray-500 text-center py-4">No unread messages.</p>`;
            } else {
                msgContainer.innerHTML = recent.map(msg => {
                    const init = (msg.senderName || msg.name || 'U').charAt(0).toUpperCase();
                    return `
                    <div class="p-3 rounded-lg border border-white/5 hover:border-[#c5a57a] transition-colors cursor-pointer bg-black/20" onclick="window.location.href='messages.html'">
                        <div class="flex justify-between items-start mb-2">
                            <div class="flex items-center gap-2">
                                <div class="w-6 h-6 rounded-full bg-blue-900/50 text-blue-200 text-xs flex items-center justify-center">${escapeHtml(init)}</div>
                                <span class="text-sm font-medium text-white">${escapeHtml(msg.senderName || msg.name || 'Unknown')}</span>
                            </div>
                        </div>
                        <p class="text-xs text-gray-400 line-clamp-2">${escapeHtml(msg.message ?? '')}</p>
                    </div>`;
                }).join('');
            }
        }

    } catch (e) {
        console.error('Dashboard load failed', e);
        ['dash-total-views', 'dash-unread-msgs', 'dash-total-projects', 'dash-career-count'].forEach(id => setEl(id, '—'));
        const sc = document.getElementById('dash-social-list');
        if (sc) sc.innerHTML = `<p class="text-xs text-red-500 text-center py-4">Yüklenemedi.</p>`;
    }
});

// ── Period buttons ──────────────────────────────────────────────────────────
function _initPeriodButtons() {
    const PERIOD_MAP = { 'Daily': 'daily', 'Weekly': 'weekly', 'Monthly': 'monthly', 'Yearly': 'yearly' };
    document.querySelectorAll('.traffic-period-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const period = PERIOD_MAP[btn.textContent.trim()];
            if (!period || period === _activePeriod) return;
            _activePeriod = period;
            document.querySelectorAll('.traffic-period-btn').forEach(b => {
                b.className = 'traffic-period-btn px-3 py-1.5 rounded-md text-gray-400 hover:text-white transition-colors';
            });
            btn.className = 'traffic-period-btn px-3 py-1.5 rounded-md bg-[#c5a57a] text-white shadow-sm transition-colors';
            _renderChart(period);
        });
    });
}

// ── Chart renderer ──────────────────────────────────────────────────────────
/**
 * Periods:
 *   daily   → 7 bars  (last 7 days from last30Days)
 *   weekly  → 4 bars  (4 weekly buckets from last30Days)
 *   monthly → 12 bars (12 monthly buckets — recent months from last30Days, rest 0)
 *   yearly  → 5 bars  (last 5 years — current year uses thisYear total, rest 0)
 */
function _renderChart(period) {
    const container = document.getElementById('traffic-chart-bars');
    const totalEl = document.getElementById('traffic-chart-total');
    if (!container) return;

    let buckets = [];   // [{ label, value }]
    let headerVal = 0;
    const BAR_H = 180; // fixed bar column height in px

    // ── Build buckets per period (isCurrent = today/this week/month/year) ──
    const _now = new Date();

    if (period === 'daily') {
        const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const todayLabel = DAY[_now.getDay()];
        const slice = _last30Days.slice(-7);
        buckets = slice.map(d => ({
            label: DAY[new Date(d.date + 'T00:00:00').getDay()],
            value: d.count
        }));
        while (buckets.length < 7) buckets.unshift({ label: '—', value: 0 });
        // Mark today — last bucket is always today (most recent)
        buckets = buckets.map((b, i) => ({ ...b, isCurrent: b.label === todayLabel && i === buckets.length - 1 }));
        headerVal = _pvTotals.thisWeek ?? 0;

    } else if (period === 'weekly') {
        const weeks = [
            { label: 'W1', value: 0 }, { label: 'W2', value: 0 },
            { label: 'W3', value: 0 }, { label: 'W4', value: 0 },
        ];
        _last30Days.forEach((d, i) => { weeks[Math.min(Math.floor(i / 7), 3)].value += d.count; });
        // W4 = most recent / current week
        buckets = weeks.map((w, i) => ({ ...w, isCurrent: i === 3 }));
        headerVal = _pvTotals.thisMonth ?? 0;

    } else if (period === 'monthly') {
        const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const cM = _now.getMonth();
        const cY = _now.getFullYear();
        const monthBuckets = [];
        for (let i = 11; i >= 0; i--) {
            let m = cM - i, y = cY;
            if (m < 0) { m += 12; y--; }
            monthBuckets.push({ label: MONTHS[m], month: m, year: y, value: 0 });
        }
        _last30Days.forEach(d => {
            const dt = new Date(d.date + 'T00:00:00');
            const b = monthBuckets.find(b => b.month === dt.getMonth() && b.year === dt.getFullYear());
            if (b) b.value += d.count;
        });
        buckets = monthBuckets.map(b => ({ label: b.label, value: b.value, isCurrent: b.month === cM && b.year === cY }));
        headerVal = _pvTotals.thisYear ?? 0;

    } else if (period === 'yearly') {
        const cY = _now.getFullYear();
        for (let i = 4; i >= 0; i--) {
            buckets.push({ label: String(cY - i), value: i === 0 ? (_pvTotals.thisYear ?? 0) : 0, isCurrent: i === 0 });
        }
        headerVal = _pvTotals.allTime ?? 0;
    }

    // ── Header total ────────────────────────────────────────────────────────
    if (totalEl) {
        while (totalEl.firstChild) totalEl.removeChild(totalEl.firstChild);
        totalEl.appendChild(document.createTextNode(headerVal.toLocaleString()));
    }

    // ── Scale: pixel heights ─────────────────────────────────────────────────
    // Non-zero bars always render at least MIN_PX tall (so even a single view
    // is clearly visible). Max bar fills the full BAR_H.
    const MIN_PX = 40;   // minimum visible bar height in pixels
    const maxVal = Math.max(...buckets.map(b => b.value), 1);

    function calcPx(val) {
        if (val <= 0) return 0;
        // Scale: min MIN_PX → BAR_H
        return Math.round(MIN_PX + ((val / maxVal) * (BAR_H - MIN_PX)));
    }

    // ── Animate out → render → animate in ───────────────────────────────────
    container.style.opacity = '0';
    container.style.transform = 'translateY(8px)';
    container.style.transition = 'opacity 0.25s ease, transform 0.25s ease';

    setTimeout(() => {
        container.innerHTML = buckets.map(b => {
            const targetPx = calcPx(b.value);
            const showVal = b.value > 0;
            return `
            <div class="flex flex-col items-end justify-end w-full group cursor-default"
                 style="height:${BAR_H}px"
                 title="${escapeHtml(b.label)}: ${b.value} views">
                <!-- Bar column (original design: bg-white/5 container, solid fill from bottom) -->
                <div class="relative w-full rounded-t-sm overflow-hidden bg-white/5 flex-shrink-0"
                     style="height:0px; transition: height 0.65s cubic-bezier(.22,.68,0,.99);"
                     data-target="${targetPx}">
                    <!-- Solid fill — matches original static design -->
                    <div class="absolute bottom-0 left-0 right-0 top-0
                                bg-[#c5a57a]
                                group-hover:shadow-[0_0_15px_rgba(197,165,122,0.5)]
                                transition-all duration-300"></div>
                    <!-- Value label — centered inside bar -->
                    ${showVal ? `
                    <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <span class="text-[10px] font-bold text-white/90
                                     group-hover:text-white transition-colors
                                     leading-none select-none">
                            ${b.value.toLocaleString()}
                        </span>
                    </div>` : ''}
                </div>
                <!-- X label — highlighted if current period -->
                <span class="text-[10px] transition-colors mt-1.5 truncate w-full text-center leading-none flex-shrink-0
                             ${b.isCurrent ? 'text-[#c5a57a] font-bold' : 'text-gray-500 group-hover:text-[#c5a57a]'}">
                    ${escapeHtml(b.label)}
                </span>
            </div>`;
        }).join('');

        // Two rAF to guarantee layout is computed before we start animation
        requestAnimationFrame(() => requestAnimationFrame(() => {
            container.style.opacity = '1';
            container.style.transform = 'translateY(0)';

            container.querySelectorAll('[data-target]').forEach((col, i) => {
                setTimeout(() => {
                    col.style.height = col.dataset.target + 'px';
                }, i * 55);
            });
        }));
    }, 200);
}

