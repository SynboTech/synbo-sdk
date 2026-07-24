export type AuthUser = {
  id: string;
  address: string;
  displayName?: string;
  avatarLabel?: string;
  createdAt?: string;
};

export type OfficialRootDomain = 'synbo.ai' | 'synbo.io' | 'synbo.xyz';

export type AuthClientSource = {
  /** Native/application identifier. Browser identity is derived by auth-server from Origin. */
  clientId?: string;
  /** Usually omitted in browsers because the user agent sends Origin. */
  origin?: string;
  rootDomain?: OfficialRootDomain;
  platform?: string;
  /** Optional random per-install identifier; auth-server hashes it before storage. */
  deviceId?: string;
  /** Optional native device model for passive login-security analytics. */
  deviceModel?: string;
  /** Optional host application version. */
  appVersion?: string;
};

export type AuthChallenge = {
  address: string;
  nonce: string;
  message: string;
  purpose?: 'login' | 'link' | string;
  expiresAt: string;
};

export type AuthSession = {
  user: AuthUser;
  address: string;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt?: string;
};

export type AuthProfile = {
  userId: string;
  displayName: string;
  avatarLabel: string;
  avatarUrl?: string;
  bio?: string;
  locale?: string;
  timezone?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type ProfilePatch = {
  displayName?: string;
  avatarLabel?: string;
  avatarUrl?: string;
  bio?: string;
  locale?: string;
  timezone?: string;
};

export type AuthDevice = {
  id: string;
  userId: string;
  deviceId: string;
  platform: string;
  appVersion?: string;
  pushToken?: string;
  lastSeenAt: string;
  createdAt: string;
  updatedAt: string;
};

export type DeviceUpsert = {
  deviceId: string;
  platform: string;
  appVersion?: string;
  pushToken?: string;
};

export type AuthMe = {
  user: AuthUser;
  profile: AuthProfile;
  defaultClubId?: string;
  openImReady?: boolean;
};

export type VerifyWalletSignatureInput = AuthClientSource & {
  address: string;
  message: string;
  nonce: string;
  signature: string;
};

export type AuthAddress = {
  id: string;
  userId: string;
  address: string;
  isPrimary: boolean;
  label?: string;
  linkedAt: string;
  lastLoginAt?: string;
};

export type LinkAddressInput = {
  address: string;
  message: string;
  nonce: string;
  signature: string;
  label?: string;
};

export type HomepageLink = {
  label: string;
  url: string;
};

export type AuthHomepage = {
  userId: string;
  handle?: string;
  displayName: string;
  avatarUrl?: string;
  coverUrl?: string;
  bio?: string;
  links?: HomepageLink[];
  location?: string;
  tags?: string[];
  visibility: 'public' | 'members_only' | 'private' | string;
  showAddress: boolean;
  address?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type HomepagePatch = {
  /** Use an empty string to clear the handle. */
  handle?: string;
  displayName?: string;
  avatarUrl?: string;
  coverUrl?: string;
  bio?: string;
  links?: HomepageLink[];
  location?: string;
  tags?: string[];
  visibility?: 'public' | 'members_only' | 'private';
  showAddress?: boolean;
};
