import {toBlogApiError} from './errors';
import {requestJSON, type HttpClientConfig, type HttpRequestOptions} from './http';
import type {
  BlogActorRef,
  BlogActorStats,
  BlogActorType,
  BlogComment,
  BlogCommentPage,
  BlogFeedPage,
  BlogFollow,
  BlogFollowActivityPage,
  BlogFollowInput,
  BlogFollowPage,
  BlogFollowState,
  BlogNotificationPage,
  BlogPageQuery,
  BlogPost,
  BlogReport,
  BlogTag,
  CreateBlogCommentInput,
  CreateBlogPostInput,
  CreateBlogReportInput,
  UpdateBlogPostInput,
} from './types';

type Envelope<T> = {ok: boolean; data: T};

export type BlogSdkConfig = {
  /** Blog server base URL (product001: https://blog.synbo.ai or http://127.0.0.1:18082). Do not include /blog-api. */
  baseUrl: string;
  /**
   * JWT from auth (admin-server). Same token is shared with Club and other
   * Synbo REST services — blog-sdk does not perform login.
   */
  getAccessToken?: () => Promise<string | undefined>;
  /** Optional 401 recovery (refresh / reauth). Return a new access token to retry once. */
  onUnauthorized?: () => Promise<string | undefined>;
  timeoutMs?: number;
  retries?: number;
};

/**
 * Typed Vblog client for `/blog-api/v1/*`.
 * Read endpoints work without a token; write endpoints require JWT via getAccessToken.
 */
export class BlogSdk {
  private readonly http: HttpClientConfig;

  constructor(config: BlogSdkConfig) {
    this.http = {
      baseUrl: config.baseUrl,
      timeoutMs: config.timeoutMs,
      retries: config.retries,
      getAccessToken: config.getAccessToken,
      onUnauthorized: config.onUnauthorized,
    };
  }

  // --- Posts ---------------------------------------------------------------

  createPost(input: CreateBlogPostInput): Promise<BlogPost> {
    const {idempotencyKey, ...body} = input;
    return this.unwrap<BlogPost>('/blog-api/v1/posts', {
      method: 'POST',
      body,
      headers: idempotencyKey ? {'Idempotency-Key': idempotencyKey} : undefined,
    });
  }

  getPost(postId: string): Promise<BlogPost> {
    return this.unwrap<BlogPost>(`/blog-api/v1/posts/${encodeURIComponent(postId)}`);
  }

  updatePost(postId: string, input: UpdateBlogPostInput): Promise<BlogPost> {
    return this.unwrap<BlogPost>(`/blog-api/v1/posts/${encodeURIComponent(postId)}`, {
      method: 'PATCH',
      body: input,
    });
  }

  /** Record a page view (public; server dedupes per IP+post). */
  recordPostView(postId: string): Promise<{recorded: boolean}> {
    return this.unwrap<{recorded: boolean}>(
      `/blog-api/v1/posts/${encodeURIComponent(postId)}/view`,
      {method: 'POST'},
    );
  }

  deletePost(postId: string): Promise<void> {
    return this.unwrapVoid(`/blog-api/v1/posts/${encodeURIComponent(postId)}`, {method: 'DELETE'});
  }

  // --- Feeds ---------------------------------------------------------------

  feedLatest(query: BlogPageQuery = {}): Promise<BlogFeedPage> {
    return this.unwrap<BlogFeedPage>(withQuery('/blog-api/v1/feeds/latest', query));
  }

  searchPosts(q: string, query: BlogPageQuery = {}): Promise<BlogFeedPage> {
    return this.unwrap<BlogFeedPage>(withQuery('/blog-api/v1/search/posts', {...query, q}));
  }

  feedFollowing(query: BlogPageQuery = {}): Promise<BlogFeedPage> {
    return this.unwrap<BlogFeedPage>(withQuery('/blog-api/v1/feeds/following', query));
  }

  feedRecommended(query: BlogPageQuery = {}): Promise<BlogFeedPage> {
    return this.unwrap<BlogFeedPage>(withQuery('/blog-api/v1/feeds/recommended', query));
  }

  /** Recent follow / followed-by activity for the signed-in user. */
  followActivity(query: {limit?: number} = {}): Promise<BlogFollowActivityPage> {
    return this.unwrap<BlogFollowActivityPage>(withQuery('/blog-api/v1/me/follow-activity', query));
  }

  actorPosts(
    actorType: BlogActorType,
    actorId: string,
    query: BlogPageQuery = {},
  ): Promise<BlogFeedPage> {
    return this.unwrap<BlogFeedPage>(withQuery(actorPath(actorType, actorId, 'posts'), query));
  }

  // --- Tags ----------------------------------------------------------------

  listTags(): Promise<BlogTag[]> {
    return this.unwrap<BlogTag[]>('/blog-api/v1/tags');
  }

  tagPosts(tagId: string, query: BlogPageQuery = {}): Promise<BlogFeedPage> {
    return this.unwrap<BlogFeedPage>(
      withQuery(`/blog-api/v1/tags/${encodeURIComponent(tagId)}/posts`, query),
    );
  }

  // --- Likes ---------------------------------------------------------------

  likePost(postId: string): Promise<void> {
    return this.unwrapVoid(`/blog-api/v1/posts/${encodeURIComponent(postId)}/like`, {
      method: 'PUT',
    });
  }

  unlikePost(postId: string): Promise<void> {
    return this.unwrapVoid(`/blog-api/v1/posts/${encodeURIComponent(postId)}/like`, {
      method: 'DELETE',
    });
  }

  // --- Bookmarks -----------------------------------------------------------

  addBookmark(postId: string): Promise<void> {
    return this.unwrapVoid(`/blog-api/v1/posts/${encodeURIComponent(postId)}/bookmark`, {
      method: 'PUT',
    });
  }

  removeBookmark(postId: string): Promise<void> {
    return this.unwrapVoid(`/blog-api/v1/posts/${encodeURIComponent(postId)}/bookmark`, {
      method: 'DELETE',
    });
  }

  listBookmarks(query: BlogPageQuery = {}): Promise<BlogFeedPage> {
    return this.unwrap<BlogFeedPage>(withQuery('/blog-api/v1/me/bookmarks', query));
  }

  // --- Notifications -------------------------------------------------------

  listNotifications(query: BlogPageQuery = {}): Promise<BlogNotificationPage> {
    return this.unwrap<BlogNotificationPage>(withQuery('/blog-api/v1/me/notifications', query));
  }

  markNotificationsRead(input: {ids?: string[]; all?: boolean}): Promise<void> {
    return this.unwrapVoid('/blog-api/v1/me/notifications/read', {
      method: 'POST',
      body: input,
    });
  }

  // --- Reports -------------------------------------------------------------

  createReport(input: CreateBlogReportInput): Promise<BlogReport> {
    return this.unwrap<BlogReport>('/blog-api/v1/reports', {method: 'POST', body: input});
  }

  // --- Comments ------------------------------------------------------------

  listComments(postId: string, query: BlogPageQuery = {}): Promise<BlogCommentPage> {
    return this.unwrap<BlogCommentPage>(
      withQuery(`/blog-api/v1/posts/${encodeURIComponent(postId)}/comments`, query),
    );
  }

  createComment(postId: string, input: CreateBlogCommentInput): Promise<BlogComment> {
    return this.unwrap<BlogComment>(`/blog-api/v1/posts/${encodeURIComponent(postId)}/comments`, {
      method: 'POST',
      body: input,
    });
  }

  deleteComment(commentId: string): Promise<void> {
    return this.unwrapVoid(`/blog-api/v1/comments/${encodeURIComponent(commentId)}`, {
      method: 'DELETE',
    });
  }

  // --- Follows -------------------------------------------------------------

  follow(input: BlogFollowInput): Promise<BlogFollow> {
    return this.unwrap<BlogFollow>('/blog-api/v1/follows', {method: 'PUT', body: input});
  }

  unfollow(input: BlogFollowInput): Promise<void> {
    return this.unwrapVoid('/blog-api/v1/follows', {method: 'DELETE', body: input});
  }

  followStatus(follower: BlogActorRef, following: BlogActorRef): Promise<BlogFollowState> {
    return this.unwrap<BlogFollowState>(
      withQuery('/blog-api/v1/follows/status', {
        followerType: follower.type,
        followerId: follower.id,
        followingType: following.type,
        followingId: following.id,
      }),
    );
  }

  followStatusBatch(
    follower: BlogActorRef,
    targets: BlogActorRef[],
  ): Promise<Array<{target: BlogActorRef; state: BlogFollowState}>> {
    return this.unwrap('/blog-api/v1/follows/status/batch', {
      method: 'POST',
      body: {followerType: follower.type, followerId: follower.id, targets},
    });
  }

  actorFollowers(
    actorType: BlogActorType,
    actorId: string,
    query: BlogPageQuery = {},
  ): Promise<BlogFollowPage> {
    return this.unwrap<BlogFollowPage>(
      withQuery(actorPath(actorType, actorId, 'followers'), query),
    );
  }

  actorFollowing(
    actorType: BlogActorType,
    actorId: string,
    query: BlogPageQuery = {},
  ): Promise<BlogFollowPage> {
    return this.unwrap<BlogFollowPage>(
      withQuery(actorPath(actorType, actorId, 'following'), query),
    );
  }

  actorStats(actorType: BlogActorType, actorId: string): Promise<BlogActorStats> {
    return this.unwrap<BlogActorStats>(actorPath(actorType, actorId, 'stats'));
  }

  // --- Internals -----------------------------------------------------------

  private async unwrap<T>(path: string, options?: HttpRequestOptions): Promise<T> {
    try {
      const envelope = await requestJSON<Envelope<T>>(this.http, path, options);
      return envelope.data;
    } catch (error) {
      throw toBlogApiError(error);
    }
  }

  private async unwrapVoid(path: string, options?: HttpRequestOptions): Promise<void> {
    try {
      await requestJSON<Envelope<unknown>>(this.http, path, options);
    } catch (error) {
      throw toBlogApiError(error);
    }
  }
}

export function createBlogSdk(config: BlogSdkConfig): BlogSdk {
  return new BlogSdk(config);
}

function actorPath(actorType: BlogActorType, actorId: string, suffix: string) {
  return `/blog-api/v1/actors/${encodeURIComponent(actorType)}/${encodeURIComponent(actorId)}/${suffix}`;
}

function withQuery(path: string, params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `${path}?${qs}` : path;
}
