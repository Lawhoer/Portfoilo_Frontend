/**
 * Dashboard Logic
 */
document.addEventListener('DOMContentLoaded', () => {
    bindTrafficToggles();
});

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
