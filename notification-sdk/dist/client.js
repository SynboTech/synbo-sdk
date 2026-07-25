import { requestJSON } from './http.js';
/** User-only notification client. Admin, campaign and internal event APIs are intentionally excluded. */
export class NotificationSdk {
    config;
    constructor(config) {
        this.config = config;
    }
    getInbox(query = {}, accessToken) { const p = new URLSearchParams(); if (query.page)
        p.set('page', String(Math.max(1, query.page))); if (query.pageSize)
        p.set('pageSize', String(Math.min(100, Math.max(1, query.pageSize)))); if (query.cursor)
        p.set('cursor', query.cursor); if (query.category)
        p.set('category', query.category); if (query.unread !== undefined)
        p.set('unread', String(query.unread)); return this.request(`/notification-api/v1/inbox${p.size ? `?${p}` : ''}`, 'GET', undefined, accessToken); }
    getUnreadCount(accessToken) { return this.request('/notification-api/v1/unread-count', 'GET', undefined, accessToken); }
    markRead(id, accessToken) { return this.request(`/notification-api/v1/notifications/${encodeURIComponent(id)}/read`, 'PUT', undefined, accessToken); }
    markAllRead(accessToken) { return this.request('/notification-api/v1/read-all', 'PUT', undefined, accessToken); }
    getPreferences(accessToken) { return this.request('/notification-api/v1/preferences', 'GET', undefined, accessToken); }
    savePreferences(items, accessToken) { return this.request('/notification-api/v1/preferences', 'PUT', { items }, accessToken); }
    request(path, method, body, accessToken) { return requestJSON(this.config, path, method, body, accessToken); }
}
export const createNotificationSdk = (config) => new NotificationSdk(config);
