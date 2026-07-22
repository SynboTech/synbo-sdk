/** Points values are guaranteed by the API to stay within Number.MAX_SAFE_INTEGER. */
export type PointsAccount = {
    userId: string;
    balance: number;
    lifetimeEarned: number;
    lifetimeSpent: number;
    updatedAt: string;
};
export type PointsLedgerEntryType = 'behavior' | 'adjustment' | 'reversal';
export type PointsLedgerEntry = {
    id: string;
    userId: string;
    amount: number;
    balanceAfter: number;
    entryType: PointsLedgerEntryType;
    behaviorCode?: string;
    ruleVersion?: number;
    eventId?: string;
    clientId?: string;
    idempotencyKey: string;
    reason?: string;
    actorType: string;
    actorId: string;
    metadata: Record<string, unknown>;
    createdAt: string;
};
export type PointsLedgerPage = {
    items: PointsLedgerEntry[];
    nextCursor?: string;
};
export type PointsLedgerQuery = {
    cursor?: string;
    limit?: number;
};
