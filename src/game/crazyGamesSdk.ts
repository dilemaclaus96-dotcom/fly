export type AdResult = {
  rewarded: boolean;
  simulated: boolean;
  reason?: string;
};

export type MidgameAdResult = {
  shown: boolean;
  errored?: boolean;
};

interface CrazyAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error?: unknown, errorData?: unknown) => void;
}

export interface CrazyGameSettings {
  muteAudio?: boolean;
  disableChat?: boolean;
}

type SettingsListener = (settings: CrazyGameSettings) => void;

interface CrazyGamesSdkApi {
  environment?: 'crazygames' | 'local' | 'disabled';
  init?: () => Promise<void>;
  game?: {
    loadingStart?: () => void;
    loadingStop?: () => void;
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
    settings?: CrazyGameSettings;
    addSettingsChangeListener?: (listener: SettingsListener) => void;
    removeSettingsChangeListener?: (listener: SettingsListener) => void;
  };
  ad?: {
    requestAd?: (type: 'midgame' | 'rewarded', callbacks: CrazyAdCallbacks) => unknown;
  };
  banner?: {
    requestBanner?: (cfg: { id: string; width: number; height: number }) => Promise<void> | void;
    requestResponsiveBanner?: (id: string) => Promise<void> | void;
    clearBanner?: (id: string) => void;
    clearAllBanners?: () => void;
  };
  data?: {
    getItem?: (key: string) => string | null;
    setItem?: (key: string, value: string) => void;
    removeItem?: (key: string) => void;
  };
}

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: CrazyGamesSdkApi;
    };
  }
}

let initialized = false;
let sdkReady = false;
let initPromise: Promise<void> | null = null;
let gameplayActive = false;
let gameQueue: Promise<void> = Promise.resolve();
let platformAudioMuted = false;
let settingsListenerAttached = false;
const muteSubscribers = new Set<(muted: boolean) => void>();
const pendingDataItems = new Map<string, string>();

function flushPendingDataItems(sdk: CrazyGamesSdkApi): void {
  if (!sdkReady || sdk.environment === 'disabled') return;
  const setItem = sdk.data?.setItem;
  if (typeof setItem !== 'function' || pendingDataItems.size === 0) return;
  const entries = Array.from(pendingDataItems.entries());
  pendingDataItems.clear();
  for (const [k, v] of entries) {
    try {
      setItem.call(sdk.data, k, v);
    } catch {
      // ignore storage quota / platform errors
    }
  }
}

function getSdk(): CrazyGamesSdkApi | null {
  if (typeof window === 'undefined') return null;
  return window.CrazyGames?.SDK ?? null;
}

function readUrlMuteAudio(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('muteAudio') === 'true' || params.get('muteAudio') === '1';
  } catch {
    return false;
  }
}

function emitPlatformMute(muted: boolean): void {
  const effective = Boolean(muted || readUrlMuteAudio());
  if (platformAudioMuted === effective) return;
  platformAudioMuted = effective;
  for (const cb of muteSubscribers) {
    try {
      cb(effective);
    } catch {
      // ignore subscriber errors
    }
  }
}

function handleSdkSettingsChange(settings?: CrazyGameSettings): void {
  if (!settings) return;
  if (typeof settings.muteAudio === 'boolean') {
    emitPlatformMute(settings.muteAudio);
  }
}

/**
 * Subscribe to CrazyGames platform muteAudio setting changes (including ?muteAudio=true).
 * Immediately invokes the callback with the current platform mute state.
 */
export function subscribeCrazyGamesAudioMute(listener: (muted: boolean) => void): () => void {
  if (readUrlMuteAudio()) {
    platformAudioMuted = true;
  }
  muteSubscribers.add(listener);
  try {
    listener(platformAudioMuted);
  } catch {
    // ignore
  }
  return () => {
    muteSubscribers.delete(listener);
  };
}

export function isCrazyGamesPlatformMuted(): boolean {
  return platformAudioMuted || readUrlMuteAudio();
}

export function isCrazyGamesHosted(): boolean {
  const sdk = getSdk();
  return Boolean(sdk && sdkReady && sdk.environment !== 'disabled');
}

export function isCrazyGamesSdkInitialized(): boolean {
  return sdkReady;
}

/**
 * Safely mirrors key/value save data to CrazyGames SDK.data strictly after `sdk.init()` succeeds.
 * Writes made before initialization are queued (keeping only the latest value per key) and flushed
 * once `initCrazyGamesSdk()` completes, preventing "CrazySDK is not initialized yet" errors.
 */
export function setCrazyGamesDataItem(key: string, value: string): void {
  const sdk = getSdk();
  if (sdk && sdkReady && sdk.environment !== 'disabled' && typeof sdk.data?.setItem === 'function') {
    try {
      sdk.data.setItem(key, value);
    } catch {
      // ignore storage quota / platform errors
    }
    return;
  }
  pendingDataItems.set(key, value);
}

function canUseCrazyGamesAds(sdk: CrazyGamesSdkApi | null): sdk is CrazyGamesSdkApi {
  return Boolean(
    sdk &&
      sdkReady &&
      sdk.environment !== 'disabled' &&
      typeof sdk.ad?.requestAd === 'function'
  );
}

async function waitForSdkGlobal(timeoutMs = 3000): Promise<CrazyGamesSdkApi | null> {
  const existing = getSdk();
  if (existing) return existing;
  if (typeof document === 'undefined') return null;

  const script = document.querySelector<HTMLScriptElement>(
    'script[src*="crazygames-sdk"]'
  );
  if (!script) return null;

  return new Promise<CrazyGamesSdkApi | null>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      resolve(getSdk());
    };
    const timer = window.setTimeout(finish, timeoutMs);
    script.addEventListener('load', finish, { once: true });
    script.addEventListener('error', finish, { once: true });
  });
}

/**
 * Initializes the CrazyGames HTML5 SDK v3.
 * CRITICAL: Always calls `await sdk.init()` BEFORE inspecting `sdk.environment` or `sdk.game.settings`
 * because in CrazyGames SDK v3 reading properties before init() can return 'disabled' or throw.
 */
export async function initCrazyGamesSdk(): Promise<void> {
  if (readUrlMuteAudio()) {
    emitPlatformMute(true);
  }
  if (initialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const sdk = await waitForSdkGlobal();
    if (!sdk || typeof sdk.init !== 'function') {
      initialized = true;
      sdkReady = false;
      return;
    }

    try {
      await sdk.init();
      const liveSdk = getSdk() ?? sdk;
      const env = liveSdk.environment;
      // Ready on CrazyGames production, QA preview wrapper, and local SDK mode (anything except 'disabled')
      sdkReady = env !== 'disabled';

      if (sdkReady) {
        flushPendingDataItems(liveSdk);
      }

      if (sdkReady && liveSdk.game) {
        try {
          if (liveSdk.game.settings) {
            handleSdkSettingsChange(liveSdk.game.settings);
          }
          if (!settingsListenerAttached && typeof liveSdk.game.addSettingsChangeListener === 'function') {
            liveSdk.game.addSettingsChangeListener(handleSdkSettingsChange);
            settingsListenerAttached = true;
          }
        } catch {
          // ignore if settings API is unavailable in older wrapper builds
        }
      }
    } catch {
      // Safe fallback when offline, adblocked, or on non-CrazyGames preview domains
      sdkReady = false;
    } finally {
      initialized = true;
    }
  })();

  return initPromise;
}

function enqueueGameLifecycle(call: (sdk: CrazyGamesSdkApi) => unknown): void {
  gameQueue = gameQueue.then(async () => {
    await initCrazyGamesSdk();
    const sdk = getSdk();
    if (!sdk || !sdkReady || sdk.environment === 'disabled') return;
    try {
      await Promise.resolve(call(sdk));
    } catch {
      // ignore outside CrazyGames
    }
  });
}

export function notifyLoadingStart(): void {
  enqueueGameLifecycle((sdk) => sdk.game?.loadingStart?.());
}

export function notifyLoadingStop(): void {
  enqueueGameLifecycle((sdk) => sdk.game?.loadingStop?.());
}

export function notifyGameplayStart(): void {
  if (gameplayActive) return;
  gameplayActive = true;
  enqueueGameLifecycle((sdk) => sdk.game?.gameplayStart?.());
}

export function notifyGameplayStop(): void {
  if (!gameplayActive) return;
  gameplayActive = false;
  enqueueGameLifecycle((sdk) => sdk.game?.gameplayStop?.());
}

export function notifyHappyTime(): void {
  enqueueGameLifecycle((sdk) => sdk.game?.happytime?.());
}

/**
 * Triggers a CrazyGames Rewarded Video Ad (with strict audio/game pause hooks).
 * Always stops active gameplay first and flushes lifecycle events before calling `sdk.ad.requestAd`.
 */
export async function requestRewardedAd(
  onAdPauseAudio?: () => void,
  onAdResumeAudio?: () => void,
  lang: 'ru' | 'en' = 'ru'
): Promise<AdResult> {
  if (gameplayActive) {
    notifyGameplayStop();
  }
  await initCrazyGamesSdk();
  await gameQueue;
  const sdk = getSdk();

  if (canUseCrazyGamesAds(sdk)) {
    return new Promise<AdResult>((resolve) => {
      let settled = false;
      let started = false;
      const startTimeoutMs = 12000;

      const finish = (res: AdResult) => {
        if (settled) return;
        settled = true;
        if (startTimer !== null) {
          clearTimeout(startTimer);
          startTimer = null;
        }
        try {
          onAdResumeAudio?.();
        } catch {
          // ignore
        }
        resolve(res);
      };

      // Guard only against an auction hang where adStarted never fires;
      // once an ad starts playing, never cut it short before adFinished/adError!
      let startTimer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
        if (!started) {
          finish({
            rewarded: false,
            simulated: false,
            reason:
              lang === 'en'
                ? 'Ad request timed out — please try again'
                : 'Реклама не ответила — попробуйте ещё раз',
          });
        }
      }, startTimeoutMs);

      try {
        const ret = sdk.ad!.requestAd!('rewarded', {
          adStarted: () => {
            started = true;
            if (startTimer !== null) {
              clearTimeout(startTimer);
              startTimer = null;
            }
            try {
              onAdPauseAudio?.();
            } catch {
              // ignore
            }
          },
          adFinished: () => finish({ rewarded: true, simulated: false }),
          adError: () => {
            finish({
              rewarded: false,
              simulated: false,
              reason:
                lang === 'en'
                  ? 'Ads are currently unavailable — try again later or disable ad blocker'
                  : 'Реклама сейчас недоступна — попробуйте чуть позже или отключите блокировщик',
            });
          },
        });
        if (ret && typeof (ret as Promise<unknown>).catch === 'function') {
          (ret as Promise<unknown>).catch(() => {
            finish({
              rewarded: false,
              simulated: false,
              reason: lang === 'en' ? 'Ads temporarily unavailable' : 'Реклама временно недоступна',
            });
          });
        }
      } catch {
        finish({
          rewarded: false,
          simulated: false,
          reason: lang === 'en' ? 'Ads temporarily unavailable' : 'Реклама временно недоступна',
        });
      }
    });
  }

  // Offline / no-SDK preview fallback so standalone builds remain testable
  try {
    onAdPauseAudio?.();
  } catch {
    // ignore
  }
  await new Promise((r) => setTimeout(r, 750));
  try {
    onAdResumeAudio?.();
  } catch {
    // ignore
  }
  return { rewarded: true, simulated: true };
}

/**
 * Safely triggers a CrazyGames Midgame break at natural transitions (post-race rematch/hangar).
 * Always stops active gameplay first and flushes queued lifecycle events before calling `sdk.ad.requestAd`.
 */
export async function requestMidgameAd(
  onAdPauseAudio?: () => void,
  onAdResumeAudio?: () => void
): Promise<MidgameAdResult> {
  if (gameplayActive) {
    notifyGameplayStop();
  }
  await initCrazyGamesSdk();
  await gameQueue;
  const sdk = getSdk();
  if (!canUseCrazyGamesAds(sdk)) {
    return { shown: false };
  }

  return new Promise<MidgameAdResult>((resolve) => {
    let settled = false;
    let started = false;
    const startTimeoutMs = 10000;

    const done = (result: MidgameAdResult) => {
      if (settled) return;
      settled = true;
      if (startTimer !== null) {
        clearTimeout(startTimer);
        startTimer = null;
      }
      try {
        onAdResumeAudio?.();
      } catch {
        // ignore
      }
      resolve(result);
    };

    let startTimer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
      if (!started) {
        done({ shown: false, errored: true });
      }
    }, startTimeoutMs);

    try {
      const ret = sdk.ad!.requestAd!('midgame', {
        adStarted: () => {
          started = true;
          if (startTimer !== null) {
            clearTimeout(startTimer);
            startTimer = null;
          }
          try {
            onAdPauseAudio?.();
          } catch {
            // ignore
          }
        },
        adFinished: () => done({ shown: true }),
        adError: () => done({ shown: false, errored: true }),
      });
      if (ret && typeof (ret as Promise<unknown>).catch === 'function') {
        (ret as Promise<unknown>).catch(() => done({ shown: false, errored: true }));
      }
    } catch {
      done({ shown: false, errored: true });
    }
  });
}

/**
 * Requests a responsive CrazyGames banner ad inside the given DOM container ID.
 * Silently no-ops when the SDK is disabled, unavailable, or ad-blocked.
 */
export async function requestResponsiveBannerAd(containerId: string): Promise<boolean> {
  if (typeof document === 'undefined' || !containerId) return false;
  await initCrazyGamesSdk();
  const sdk = getSdk();
  if (!sdk || !sdkReady || sdk.environment === 'disabled') return false;
  if (!document.getElementById(containerId)) return false;

  try {
    if (typeof sdk.banner?.requestResponsiveBanner === 'function') {
      await Promise.resolve(sdk.banner.requestResponsiveBanner(containerId));
      return true;
    }
    if (typeof sdk.banner?.requestBanner === 'function') {
      await Promise.resolve(
        sdk.banner.requestBanner({ id: containerId, width: 320, height: 50 })
      );
      return true;
    }
  } catch {
    // ignore outside CrazyGames production or when banner slot is empty
  }
  return false;
}

/**
 * Clears a previously requested CrazyGames banner ad cleanly on unmount.
 */
export function clearBannerAd(containerId: string): void {
  const sdk = getSdk();
  if (!sdk || !sdkReady || sdk.environment === 'disabled') return;
  try {
    sdk.banner?.clearBanner?.(containerId);
  } catch {
    // ignore
  }
}

/**
 * Resets internal module state for isolated unit testing.
 */
export function resetCrazyGamesSdkForTests(): void {
  initialized = false;
  sdkReady = false;
  initPromise = null;
  gameplayActive = false;
  gameQueue = Promise.resolve();
  platformAudioMuted = false;
  settingsListenerAttached = false;
  muteSubscribers.clear();
  pendingDataItems.clear();
}
