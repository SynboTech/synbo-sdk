export type NotificationPriority = 'low' | 'normal' | 'high';
export type NotificationItem = {
    id: string;
    userId: string;
    category: string;
    eventType?: string;
    sourceService: string;
    title: string;
    body: string;
    actionUrl?: string;
    data: Record<string, unknown>;
    priority: NotificationPriority;
    createdAt: string;
    expiresAt?: string;
    readAt?: string;
};
export type NotificationInboxQuery = {
    page?: number;
    pageSize?: number;
    cursor?: string;
    category?: string;
    unread?: boolean;
};
export type NotificationInboxPage = {
    items: NotificationItem[];
    total: number;
    page: number;
    pageSize: number;
    nextCursor?: string;
};
export type NotificationPreference = {
    category: string;
    inApp: boolean;
    push: boolean;
    email: boolean;
    updatedAt?: string;
};
