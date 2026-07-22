export {AuthSdk, createAuthSdk} from './client.js';
export type {AuthSdkConfig} from './client.js';

export {
  AUTH_ERROR_CODES,
  AuthApiError,
  isAuthErrorCode,
  mapHttpStatusToAuthError,
  toAuthApiError,
} from './errors.js';
export type {AuthErrorCode} from './errors.js';

export type {
  AuthAddress,
  AuthChallenge,
  AuthClientSource,
  AuthDevice,
  AuthHomepage,
  AuthMe,
  AuthProfile,
  AuthSession,
  AuthUser,
  DeviceUpsert,
  HomepageLink,
  HomepagePatch,
  LinkAddressInput,
  OfficialRootDomain,
  ProfilePatch,
  VerifyWalletSignatureInput,
} from './types.js';
