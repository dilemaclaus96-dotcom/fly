export type AdResult = {
  rewarded: boolean;
  simulated: boolean;
  reason?: string;
};

interface CrazyAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error?: unknown) => void;
}

interface CrazyGamesSdkApi {
  environment?: 'crazygames' | 'local' | 'disabled';
  init?: () => Promise<void>;
  game?: {
    loadingStart?: () => void;
    loadingStop?: () => void;
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
  };
  ad?: {
    requestAd?: (type: 'midgame' | 'rewarded', callbacks: CrazyAdCallbacks) => void;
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

function getSdk(): CrazyGamesSdkApi | null {
  if (typeof window === 'undefined') return null;
  return window.CrazyGames?.SDK ?? null;
}

export function isCrazyGamesHosted(): boolean {
  const sdk = getSdk();
  return Boolean(sdk && sdkReady && sdk.environment !== 'disabled');
}

function canUseCrazyGamesAds(sdk: CrazyGamesSdkApi | null): sdk is CrazyGamesSdkApi {
  return Boolean(sdk && sdkReady && typeof sdk.ad?.requestAd === 'function');
}

async function waitForSdkGlobal(timeoutMs = 2500): Promise<CrazyGamesSdkApi | null> {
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

export async function initCrazyGamesSdk(): Promise<void> {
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
      sdkReady = true;
    } catch {
      // Safe fallback when offline, adblocked, or outside CrazyGames wrapper
      sdkReady = false;
    } finally {
      initialized = true;
    }
  })();

  return initPromise;
}

function enqueueGameLifecycle(call: (sdk: CrazyGamesSdkApi) => void): void {
  gameQueue = gameQueue.then(async () => {
    await initCrazyGamesSdk();
    const sdk = getSdk();
    if (!sdk || !sdkReady) return;
    try {
      call(sdk);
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
 * Triggers a CrazyGames Rewarded Video Ad (with audio pause hooks).
 * Always invokes window.CrazyGames.SDK.ad.requestAd whenever the SDK is initialized;
 * only falls back to a simulated reward preview when running on an external/disabled host.
 */
export async function requestRewardedAd(
  onAdPauseAudio?: () => void,
  onAdResumeAudio?: () => void,
  lang: 'ru' | 'en' = 'ru'
): Promise<AdResult> {
  await initCrazyGamesSdk();
  const sdk = getSdk();

  if (canUseCrazyGamesAds(sdk)) {
    const isExternalDisabled = sdk.environment === 'disabled';
    return new Promise<AdResult>((resolve) => {
      let settled = false;
      const finish = (res: AdResult) => {
        if (settled) return;
        settled = true;
        try {
          onAdResumeAudio?.();
        } catch {
          // ignore
        }
        resolve(res);
      };

      try {
        sdk.ad!.requestAd!('rewarded', {
          adStarted: () => {
            try {
              onAdPauseAudio?.();
            } catch {
              // ignore
            }
          },
          adFinished: () => finish({ rewarded: true, simulated: false }),
          adError: () => {
            if (isExternalDisabled) {
              finish({ rewarded: true, simulated: true });
              return;
            }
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
      } catch {
        if (isExternalDisabled) {
          finish({ rewarded: true, simulated: true });
          return;
        }
        finish({
          rewarded: false,
          simulated: false,
          reason: lang === 'en' ? 'Ads temporarily unavailable' : 'Реклама временно недоступна',
        });
      }
    });
  }

  // Offline / no-SDK preview fallback so UI & rewards remain testable
  try {
    onAdPauseAudio?.();
  } catch {
    // ignore
  }
  await new Promise((r) => window.setTimeout(r, 750));
  try {
    onAdResumeAudio?.();
  } catch {
    // ignore
  }
  return { rewarded: true, simulated: true };
}

/**
 * Safely triggers a CrazyGames Midgame break when restarting/transitioning between races.
 * CrazyGames internally throttles frequency; outside CrazyGames it is an instant no-op.
 */
export async function requestMidgameAd(
  onAdPauseAudio?: () => void,
  onAdResumeAudio?: () => void
): Promise<void> {
  await initCrazyGamesSdk();
  const sdk = getSdk();
  if (!canUseCrazyGamesAds(sdk)) {
    return;
  }

  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      try {
        onAdResumeAudio?.();
      } catch {
        // ignore
      }
      resolve();
    };
    try {
      sdk.ad!.requestAd!('midgame', {
        adStarted: () => {
          try {
            onAdPauseAudio?.();
          } catch {
            // ignore
          }
        },
        adFinished: done,
        adError: done,
      });
    } catch {
      done();
    }
  });
}
