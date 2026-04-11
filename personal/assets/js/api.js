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
        const projects = await this.get(`/Projects/ByProfile/${profileId}/Ordered`);
        if (!projects) return null;
        
        // Fetch images for each project if they are not already included
        const projectsWithImages = await Promise.all(projects.map(async (p) => {
            if (!p.projectImages || p.projectImages.length === 0) {
               try {
                   // Or call specific withImages endpoint if supported, else fallback
                   p.projectImages = await this.get(`/ProjectImages/ByProject/${p.id}/Ordered`) || [];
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
            profileId,
            senderName: name,      // Mapped to assumed DTO property
            senderEmail: email,    // Mapped to assumed DTO property
            subject: subject,
            message: message
        });
    }
};

// Export to global scope
window.ApiService = ApiService;
