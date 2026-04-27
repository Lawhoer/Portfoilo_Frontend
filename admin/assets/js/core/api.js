/**
 * js/core/api.js
 * Strictly handles HTTP protocols, fetch wrappers, and endpoints.
 */
const API_BASE_URL = 'http://localhost:46473/api';

/**
 * Extracts the relative file path from an upload API response.
 * Returns a relative path like "files/images/abc.jpg" — stored in DB.
 * Upload returns: { filePath: "files/images/abc.jpg", storedFileName: "abc.jpg", ... }
 */
function resolveFileUrl(uploadRes) {
    if (!uploadRes) return null;
    if (typeof uploadRes === 'string') return uploadRes.trim();
    // Prefer filePath — this is what goes into the DB
    if (uploadRes.filePath) return uploadRes.filePath;
    // Fallback using storedFileName
    if (uploadRes.storedFileName) return `files/images/${uploadRes.storedFileName}`;
    // Other possible fields
    return uploadRes.url ?? uploadRes.fileUrl ?? uploadRes.imageUrl ?? uploadRes.Url ?? null;
}

/**
 * Converts a stored image path to a full display URL.
 * Stored: "files/images/abc.jpg"  →  Display: "http://localhost:46473/files/images/abc.jpg"
 * If already a full URL (starts with http), returns as-is.
 */
function getImageUrl(storedPath) {
    if (!storedPath) return '';
    if (storedPath.startsWith('http')) return storedPath;
    // Server root = API_BASE_URL without the trailing /api
    const serverRoot = API_BASE_URL.replace(/\/api\/?$/, '');
    return `${serverRoot}/${storedPath}`;
}

window.AdminAPI = {
    // Current Global Profile Context - updated upon login decoded JWT or API fetch
    CURRENT_PROFILE_ID: 67,

    // --- Fetch Wrapper ---
    async request(endpoint, method = 'GET', data = null) {
        const headers = {};
        
        if (!(data instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
        }

        // Authorization Inject
        let token = localStorage.getItem('admin_jwt');
        if (token) {
            token = token.replace(/^Bearer\s+/i, '').replace(/['\"]+/g, '').trim();
            headers['Authorization'] = `Bearer ${token}`;
        }

        const options = { method, headers };
        if (data && method !== 'GET') {
             options.body = data instanceof FormData ? data : JSON.stringify(data);
        }

        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, options);

            // Hand over auth failures to global listener (Deactivated for testing)
            // if (response.status === 401 && !endpoint.includes('/Admins/login')) {
            //     window.dispatchEvent(new Event('admin:unauthorized'));
            //     throw new Error("Unauthorized");
            // }
            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`API Error ${response.status}: ${errText || response.statusText}`);
            }

            const text = await response.text();
            if (!text) return true;
            try { return JSON.parse(text); }
            catch (e) { return text; }
        } catch (error) {
            console.error(`Admin API Error (${method} ${endpoint}):`, error);
            throw error;
        }
    },

    // --- Endpoints ---
    async getProjects() { return this.request('/Projects'); },
    async getProject(id) { return this.request(`/Projects/${id}`); },
    async getProjectWithImages(id) { return this.request(`/Projects/${id}/WithImages`); },
    async getProjectsByProfile(profileId) { return this.request(`/Projects/ByProfile/${profileId || this.CURRENT_PROFILE_ID}`); },
    async createProject(data) { return this.request('/Projects', 'POST', data); },
    async updateProject(id, data) { return this.request(`/Projects/${id}`, 'PUT', data); },
    async deleteProject(id) { return this.request(`/Projects/${id}`, 'DELETE'); },

    async getProjectImages(projectId) { return this.request(`/ProjectImages/ByProject/${projectId}`); },
    async addProjectImage(data) { return this.request('/ProjectImages', 'POST', data); },
    async updateProjectImage(id, data) { return this.request(`/ProjectImages/${id}`, 'PUT', data); },
    async deleteProjectImage(id) { return this.request(`/ProjectImages/${id}`, 'DELETE'); },
    async deleteAllProjectImages(projectId) { return this.request(`/ProjectImages/ByProject/${projectId}`, 'DELETE'); },

    async getSocials(profileId) { return this.request(`/Socials/ByProfile/${profileId || this.CURRENT_PROFILE_ID}`); },

    async getProfile(profileId) { return this.request(`/Profiles/${profileId || this.CURRENT_PROFILE_ID}`); },
    async updateProfile(profileId, data) { return this.request(`/Profiles/${profileId || this.CURRENT_PROFILE_ID}`, 'PUT', data); },
    async getStats(profileId) { return this.request(`/Stats/ByProfile/${profileId || this.CURRENT_PROFILE_ID}/Ordered`); },
    async createStat(data) { return this.request('/Stats', 'POST', data); },
    async updateStat(id, data) { return this.request(`/Stats/${id}`, 'PUT', data); },
    async deleteStat(id) { return this.request(`/Stats/${id}`, 'DELETE'); },

    async getMessages()                        { return this.request('/ContactMessages'); },
    async getMessagesByProfile(profileId)        { return this.request(`/ContactMessages/ByProfile/${profileId || this.CURRENT_PROFILE_ID}`); },
    async getUnreadMessages(profileId)           { return this.request(`/ContactMessages/ByProfile/${profileId || this.CURRENT_PROFILE_ID}/Unread`); },
    async getUnreadCount(profileId)              { return this.request(`/ContactMessages/ByProfile/${profileId || this.CURRENT_PROFILE_ID}/UnreadCount`); },
    async getRecentMessages(profileId, count)    { return this.request(`/ContactMessages/ByProfile/${profileId || this.CURRENT_PROFILE_ID}/Recent/${count}`); },
    async getMessage(id)                         { return this.request(`/ContactMessages/${id}`); },
    async markMessageAsRead(id)                  { return this.request(`/ContactMessages/${id}/MarkAsRead`, 'PUT'); },
    async deleteMessage(id)                      { return this.request(`/ContactMessages/${id}`, 'DELETE'); },
    async getCareers(profileId) { return this.request(`/Careers/ByProfile/${profileId || this.CURRENT_PROFILE_ID}/Ordered`); },
    async createCareer(data) { return this.request('/Careers', 'POST', data); },
    async updateCareer(id, data) { return this.request(`/Careers/${id}`, 'PUT', data); },
    async deleteCareer(id) { return this.request(`/Careers/${id}`, 'DELETE'); },

    async uploadFile(file, profileId = null) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('profileId', profileId || this.CURRENT_PROFILE_ID);
        return this.request('/Files/upload', 'POST', formData);
    },
    async getFiles(profileId) { return this.request(`/Files/ByProfile/${profileId || this.CURRENT_PROFILE_ID}`); },
    async deleteFile(id) { return this.request(`/Files/${id}`, 'DELETE'); },

    // ── PageEvents (raw table) ─────────────────────────────────────────────
    async getPageEvents()                        { return this.request('/PageEvents'); },
    async getPageEventsByType(type)              { return this.request(`/PageEvents/ByType/${type}`); },
    async getPageEventsBySession(sessionId)      { return this.request(`/PageEvents/BySession/${sessionId}`); },
    async getPageEventsByPath(path)              { return this.request(`/PageEvents/ByPath?path=${encodeURIComponent(path)}`); },
    async getPageEventsByDateRange(from, to)     { return this.request(`/PageEvents/ByDateRange?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`); },
    async deletePageEvent(id)                    { return this.request(`/PageEvents/${id}`, 'DELETE'); },
    async cleanupPageEvents(beforeDate)          { return this.request(`/PageEvents/cleanup?before=${encodeURIComponent(beforeDate)}`, 'DELETE'); },

    // ── Analytics ──────────────────────────────────────────────────────────
    // Response: { pageViews: { totals, last30Days }, projectClicks: [...] }
    async getAnalyticsSummary() { return this.request('/PageEvents/stats/summary'); },
    // Response: { totals: { today, thisWeek, thisMonth, thisYear, allTime }, last30Days: [{date,count}] }
    async getPageViews() { return this.request('/PageEvents/stats/visits'); },
    // Response: [{ projectId, uniqueClicks: { today, thisWeek, thisMonth, thisYear, allTime } }]
    async getProjectClicks() { return this.request('/PageEvents/stats/projectclicks'); },
};
