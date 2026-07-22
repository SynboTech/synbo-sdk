import type {PlatformRuntimeConfig} from './types';

export const DEFAULT_PLATFORM_RUNTIME_CONFIG: PlatformRuntimeConfig = {
  maps: {
    provider: 'none',
    clientEnabled: false,
    poiSearchEnabled: false,
    reverseGeocodeEnabled: false,
    publicClientConfig: {},
  },
  stt: {
    enabled: false,
    provider: 'openai',
    mode: 'async',
    maxDurationSec: 120,
    serverConfigured: false,
  },
  rtc: {
    enabled: true,
    provider: 'sfu',
    audioOnlyDefault: true,
    maxVideoPublishers: 6,
    tokenTTLSeconds: 900,
    serverConfigured: false,
  },
  openim: {
    mode: 'backend_proxy',
    realtimeTransport: 'sse',
    sdkEnabled: false,
    tokenExposed: false,
    platformID: 5,
  },
  features: {
    chatFavorites: true,
    chatLocation: true,
    chatMapSDK: false,
    voiceTranscription: false,
    rtcMeetings: true,
    openIMSDKDirect: false,
    platformConfigAdmin: true,
  },
};

export function mergePlatformRuntimeConfig(
  input?: Partial<PlatformRuntimeConfig>,
): PlatformRuntimeConfig {
  return {
    ...DEFAULT_PLATFORM_RUNTIME_CONFIG,
    ...input,
    maps: {
      ...DEFAULT_PLATFORM_RUNTIME_CONFIG.maps,
      ...(input?.maps ?? {}),
      publicClientConfig: {
        ...DEFAULT_PLATFORM_RUNTIME_CONFIG.maps.publicClientConfig,
        ...(input?.maps?.publicClientConfig ?? {}),
      },
    },
    stt: {
      ...DEFAULT_PLATFORM_RUNTIME_CONFIG.stt,
      ...(input?.stt ?? {}),
    },
    rtc: {
      ...DEFAULT_PLATFORM_RUNTIME_CONFIG.rtc,
      ...(input?.rtc ?? {}),
    },
    openim: {
      ...DEFAULT_PLATFORM_RUNTIME_CONFIG.openim,
      ...(input?.openim ?? {}),
    },
    features: {
      ...DEFAULT_PLATFORM_RUNTIME_CONFIG.features,
      ...(input?.features ?? {}),
    },
  };
}
