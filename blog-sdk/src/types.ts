// Domain types mirroring Backend Web/contracts/blog.openapi.json response
// shapes. All blog endpoints wrap payloads in { ok, data }.

export type BlogActorType = 'USER' | 'CLUB';

export type BlogImage = {
  url: string;
  width?: number;
  height?: number;
  mimeType?: string;
};

export type BlogTag = {
  id: string;
  slug: string;
  name: string;
  status: 'ACTIVE' | 'DISABLED' | string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type BlogPost = {
  id: string;
  actorType: BlogActorType;
  actorId: string;
  operatorUserId: string;
  operatorWalletAddress: string;
  /** Club role of the publisher at publish time (OWNER/ADMIN); empty for USER posts. */
  operatorRoleSnapshot?: 'OWNER' | 'ADMIN' | '';
  actorNameSnapshot: string;
  actorAvatarSnapshot: string;
  content: string;
  images: BlogImage[];
  status: 'DRAFT' | 'PUBLISHED' | 'DELETED' | 'REMOVED' | 'HIDDEN' | string;
  visibility: 'PUBLIC' | 'FOLLOWERS' | 'PRIVATE' | string;
  likeCount: number;
  commentCount: number;
  viewCount: number;
  tags: BlogTag[];
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
  editedAt?: string;
  /** Present when the request carries a JWT. */
  likedByMe?: boolean;
  bookmarkedByMe?: boolean;
  /** Viewer follows this post's actor. */
  followedByMe?: boolean;
  /** Locale-scoped feed language key ("und" = universal / no-text). */
  contentLang?: string;
  /** Raw publish-time UI locale. */
  envLocale?: string;
  /** Statistical detector guess + confidence (metadata; not the display key). */
  detectedLang?: string;
  detectedConfidence?: number;
};

export type BlogFeedPage = {
  items: BlogPost[];
  nextCursor?: string;
};

export type BlogComment = {
  id: string;
  postId: string;
  userId: string;
  walletAddress: string;
  rootId: string;
  parentId?: string;
  replyToCommentId?: string;
  replyToUserId?: string;
  replyToNameSnapshot?: string;
  content: string;
  status: 'PUBLISHED' | 'DELETED' | 'HIDDEN' | 'REMOVED' | string;
  replies?: BlogComment[];
  createdAt: string;
  updatedAt: string;
};

export type BlogCommentPage = {
  items: BlogComment[];
  nextCursor?: string;
};

export type BlogFollow = {
  id: string;
  followerType: BlogActorType;
  followerId: string;
  followingType: BlogActorType;
  followingId: string;
  operatorUserId: string;
  status: 'ACTIVE' | 'CANCELLED' | string;
  createdAt: string;
  updatedAt: string;
};

export type BlogFollowPage = {
  items: BlogFollow[];
  nextCursor?: string;
};

/** Recent follow-graph events for the current user (inbound + outbound). */
export type BlogFollowActivityItem = {
  direction: 'INBOUND' | 'OUTBOUND' | string;
  peerType: BlogActorType;
  peerId: string;
  followId: string;
  createdAt: string;
  peerName?: string;
  peerHandle?: string;
  peerAvatarUrl?: string;
  peerPrimaryAddress?: string;
  peerBio?: string;
};

export type BlogFollowActivityPage = {
  items: BlogFollowActivityItem[];
};

export type BlogFollowState = {
  following: boolean;
  followedBy: boolean;
  mutual: boolean;
};

export type BlogActorRef = {
  type: BlogActorType;
  id: string;
};

export type BlogActorStats = {
  actorType: BlogActorType;
  actorId: string;
  postCount: number;
  followerCount: number;
  followingCount: number;
};

export type CreateBlogPostInput = {
  actorType: BlogActorType;
  /** Optional for USER (inferred from JWT); required for CLUB. */
  actorId?: string;
  content: string;
  images?: BlogImage[];
  tagIds?: string[];
  actorNameSnapshot?: string;
  actorAvatarSnapshot?: string;
  /** Defaults to PUBLISHED. DRAFT skips feed visibility until published via update. */
  status?: 'DRAFT' | 'PUBLISHED';
  /** Defaults to PUBLIC. */
  visibility?: 'PUBLIC' | 'FOLLOWERS' | 'PRIVATE';
  /** Replaying the same key returns the original post instead of a duplicate. */
  idempotencyKey?: string;
  /**
   * Publisher's current UI locale. Used server-side to language-scope the post
   * and gate obvious cross-script mismatches. Omit to skip the gate.
   */
  envLocale?: string;
};

export type UpdateBlogPostInput = {
  content?: string;
  images?: BlogImage[];
  tagIds?: string[];
  status?: 'DRAFT' | 'PUBLISHED';
  visibility?: 'PUBLIC' | 'FOLLOWERS' | 'PRIVATE';
  actorNameSnapshot?: string;
  actorAvatarSnapshot?: string;
  envLocale?: string;
};

export type BlogNotificationType =
  | 'LIKE'
  | 'COMMENT'
  | 'FOLLOW'
  | 'MENTION'
  | 'REPORT_RESOLVED'
  | string;

export type BlogNotification = {
  id: string;
  recipientUserId: string;
  actorUserId?: string;
  actorType?: BlogActorType;
  actorId?: string;
  type: BlogNotificationType;
  postId?: string;
  commentId?: string;
  payload?: Record<string, unknown>;
  readAt?: string;
  createdAt: string;
};

export type BlogNotificationPage = {
  items: BlogNotification[];
  nextCursor?: string;
  unreadCount: number;
};

export type CreateBlogReportInput = {
  targetType: 'POST' | 'COMMENT' | 'ACTOR';
  targetId: string;
  reason: string;
  detail?: string;
};

export type BlogReport = {
  id: string;
  reporterUserId: string;
  targetType: string;
  targetId: string;
  reason: string;
  detail?: string;
  status: 'OPEN' | 'REVIEWING' | 'RESOLVED' | 'REJECTED' | string;
  resolverOpsUserId?: string;
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateBlogCommentInput = {
  content: string;
  /** Set to reply to an existing comment; empty for a root comment. */
  replyToCommentId?: string;
  replyToNameSnapshot?: string;
  /** Commenter's current UI locale (see CreateBlogPostInput.envLocale). */
  envLocale?: string;
};

export type BlogFollowInput = {
  followerType: BlogActorType;
  /** Optional for USER (inferred from JWT); required for CLUB. */
  followerId?: string;
  followingType: BlogActorType;
  followingId: string;
};

export type BlogPageQuery = {
  cursor?: string;
  limit?: number;
  /**
   * Restrict the feed to a single content language (the viewer's UI locale).
   * Omit or use "all" to show every language. Universal / no-text posts ("und")
   * are always included.
   */
  lang?: string;
  /** Comma-separated multi-language scope; takes precedence over `lang`. */
  langs?: string;
};
