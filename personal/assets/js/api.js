/**
 * api.js - Centralized API Service for Portfolio Data
 * Handles all backend HTTP requests to the .NET Core API.
 */
const API_BASE_URL = 'http://localhost:46473/api';

const ApiService = {
    /**
     * Helper for fetching data
     */
    async get(endpoint) {
        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`);
            if (!response.ok) {
                throw new Error(`Error fetching ${endpoint}: ${response.statusText}`);
            }
            return await response.json();
        } catch (error) {
            console.error('API GET Error:', error);
            return null; // Return null on failure to allow graceful degradation
        }
    },

    /**
     * Constructs a full URL for an image path returned from the API
     */
    getImageUrl(path) {
        if (!path) return '';
        if (path.startsWith('http')) return path;
        const base = API_BASE_URL.replace('/api', '');
        return `${base}/${path.replace(/^\/+/, '')}`;
    },

    /**
     * Helper for posting data
     */
    async post(endpoint, data) {
        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
            if (!response.ok) {
                throw new Error(`Error posting ${endpoint}: ${response.statusText}`);
            }
            // Some endpoints might return empty response
            const text = await response.text();
            return text ? JSON.parse(text) : true; 
        } catch (error) {
            console.error('API POST Error:', error);
            return null;
        }
    },

    // --- Profile ---
    async getProfile(profileId) {
        return await this.get(`/Profiles/${profileId}`);
    },

    // --- Stats ---
    async getStats(profileId) {
        return await this.get(`/Stats/ByProfile/${profileId}/Ordered`);
    },

    // --- Careers ---
    async getCareers(profileId) {
        return await this.get(`/Careers/ByProfile/${profileId}/Ordered`);
    },

    // --- Projects ---
    async getProjects(profileId) {
        // WithImages endpoint is usually needed for slider representations
        const response = await this.get(`/Projects/ByProfile/${profileId}/Published/Ordered`);
        if (!response) return null;
        
        // Unpack if backend wraps in { value: [...], Count: X }
        const projects = Array.isArray(response) ? response : (response.value || []);
        if (!projects || projects.length === 0) return [];
        
        // Fetch images for each project if they are not already included
        const projectsWithImages = await Promise.all(projects.map(async (p) => {
            if (!p.projectImages || p.projectImages.length === 0) {
               try {
                   const imgRes = await this.get(`/ProjectImages/ByProject/${p.id}/Ordered`);
                   // Unpack { value: [...] } wrapper if present
                   p.projectImages = Array.isArray(imgRes) ? imgRes : (imgRes?.value || []);
               } catch(ex){
                   p.projectImages = [];
               }
            }
            return p;
        }));
        
        return projectsWithImages;
    },

    // --- Socials ---
    async getSocials(profileId) {
        return await this.get(`/Socials/ByProfile/${profileId}`);
    },

    // --- Contact Message ---
    async sendContactMessage(profileId, name, email, subject, message) {
        return await this.post(`/ContactMessages`, {
            profileID: profileId,
            senderName: name,
            senderEmail: email,
            subject: subject,
            messageBody: message
        });
    }
};

// Export to global scope
window.ApiService = ApiService;
