import { type HttpClientConfig } from './http.js';
import type { NotificationInboxPage, NotificationInboxQuery, NotificationPreference } from './types.js';
export type NotificationSdkConfig = HttpClientConfig;
/** User-only notification client. Admin, campaign and internal event APIs are intentionally excluded. */
export declare class NotificationSdk {
    private readonly config;
    constructor(config: NotificationSdkConfig);
    getInbox(query?: NotificationInboxQuery, accessToken?: string): Promise<NotificationInboxPage>;
    getUnreadCount(accessToken?: string): Promise<{
        count: number;
    }>;
    markRead(id: string, accessToken?: string): Promise<{
        read: boolean;
    }>;
    markAllRead(accessToken?: string): Promise<{
        updated: number;
    }>;
    getPreferences(accessToken?: string): Promise<{
        items: NotificationPreference[];
    }>;
    savePreferences(items: NotificationPreference[], accessToken?: string): Promise<{
        items: NotificationPreference[];
    }>;
    private request;
}
export declare const createNotificationSdk: (config: NotificationSdkConfig) => NotificationSdk;
