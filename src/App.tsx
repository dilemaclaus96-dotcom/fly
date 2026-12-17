import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AirFlightHud } from './components/AirFlightHud';
import { AirTitleScreen, MenuStep } from './components/AirTitleScreen';
import { HangarDrawer } from './components/HangarDrawer';
import { RaceResultModal } from './components/RaceResultModal';
import { AirAudioEngine } from './game/airAudio';
import {
  FLYS_STORE_PACKS,
  getMapById,
  getPlaneById,
  MapId,
  PlaneId,
} from './game/airCatalog';
import {
  buyMissilePack,
  buyPlaneWithFlys,
  computePlaneCombatStats,
  evaluateRaceFinish,
  getCrashRecommendation,
  grantAdBonusFlys,
  loadPilotSave,
  PilotSave,
  purchaseFlysPack,
  RaceFinishInput,
  RacePayout,
  savePilotSave,
  upgradePlaneArmor,
} from './game/airEconomy';
import {
  AppLang,
  getLocalizedMap,
  getLocalizedPlane,
  getNumberLocale,
  getUiStrings,
} from './game/airI18n';
import { AirHudSnapshot, AirRaceEngine } from './game/airRaceEngine';
import {
  initCrazyGamesSdk,
  notifyGameplayStart,
  notifyGameplayStop,
  notifyHappyTime,
  notifyLoadingStart,
  notifyLoadingStop,
  requestMidgameAd,
  requestRewardedAd,
} from './game/crazyGamesSdk';

type ModalKind = 'none' | 'paused' | 'result';

const INITIAL_HUD: AirHudSnapshot = {
  mode: 'hangar',
  cameraView: 'chase',
  mouseCursorX: 0,
  mouseCursorY: 0,
  mouseSteerActive: false,
  countdownVal: 0,
  speedKmh: 0,
  maxSpeedKmh: 535,
  nitroPct: 70,
  boosting: false,
  armor: 60,
  maxArmor: 60,
  hp: 100,
  maxHp: 100,
  missiles: 0,
  maxMissiles: 0,
  hasMissiles: false,
  salvoSize: 0,
  lockedTargetName: null,
  lockedTargetDistM: 0,
  placement: 1,
  totalRacers: 6,
  kills: 0,
  ringsPassed: 0,
  coinsCollected: 0,
  coinFlys: 0,
  elapsedSec: 0,
  progressPct: 0,
  distToFinishKm: 15.5,
  slowMoActive: false,
  hitFlash: 'none',
  incomingAlert: false,
  sunGlare: 0,
  underwaterMode: false,
  eventBanner: null,
  eventTone: 'gold',
};

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AirRaceEngine | null>(null);
  const audioRef = useRef<AirAudioEngine | null>(null);

  const [save, setSave] = useState<PilotSave>(() => loadPilotSave());
  const [previewPlaneId, setPreviewPlaneId] = useState<PlaneId>(() => loadPilotSave().selectedPlaneId);
  const [previewMapId, setPreviewMapId] = useState<MapId>(() => loadPilotSave().selectedMapId);
  const [hud, setHud] = useState<AirHudSnapshot>(INITIAL_HUD);
  const [hangarStep, setHangarStep] = useState<MenuStep>('planes');
  const [storeOpen, setStoreOpen] = useState(false);
  const [modalKind, setModalKind] = useState<ModalKind>('none');
  const [lastFinish, setLastFinish] = useState<RaceFinishInput | null>(null);
  const [lastPayout, setLastPayout] = useState<RacePayout | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [adPendingId, setAdPendingId] = useState<string | null>(null);
  const [adRewardPending, setAdRewardPending] = useState(false);
  const [rewardDoubled, setRewardDoubled] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const adBusyRef = useRef(false);
  const hasFinishedRaceRef = useRef(false);

  const saveRef = useRef(save);
  saveRef.current = save;

  const lang = save.lang;
  const ui = useMemo(() => getUiStrings(lang), [lang]);

  const activePlane = useMemo(() => getPlaneById(previewPlaneId), [previewPlaneId]);
  const activeMap = useMemo(() => getMapById(previewMapId), [previewMapId]);
  const activeStats = useMemo(
    () => computePlaneCombatStats(previewPlaneId, save),
    [previewPlaneId, save]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const commitSave = useCallback((next: PilotSave) => {
    saveRef.current = next;
    setSave(next);
    savePilotSave(next);
  }, []);

  const handleRaceFinished = useCallback(
    (result: RaceFinishInput) => {
      hasFinishedRaceRef.current = true;
      notifyGameplayStop();
      const evaluated = evaluateRaceFinish(saveRef.current, result);
      commitSave(evaluated.save);
      setLastFinish(result);
      setLastPayout(evaluated.payout);
      setRewardDoubled(false);
      setModalKind('result');
      if (result.survived && result.reachedFinish && result.placement <= 3) {
        notifyHappyTime();
      }
    },
    [commitSave]
  );

  const raceFinishedRef = useRef(handleRaceFinished);
  raceFinishedRef.current = handleRaceFinished;

  // Sync HTML lang, document title, and 3D engine language dynamically
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = getUiStrings(lang).pageTitle;
    engineRef.current?.setLang(lang);
  }, [lang]);

  // Mount Three.js Engine ONCE (isolated from React HUD re-renders!)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    notifyLoadingStart();
    void initCrazyGamesSdk();

    const audio = new AirAudioEngine();
    audio.setMuted(saveRef.current.muted);
    audioRef.current = audio;

    const initSave = saveRef.current;
    const initMap = getMapById(initSave.selectedMapId);
    const initPlane = getPlaneById(initSave.selectedPlaneId);
    const initStats = computePlaneCombatStats(initSave.selectedPlaneId, initSave);

    let engine: AirRaceEngine | null = null;
    try {
      engine = new AirRaceEngine(
        container,
        initMap,
        initPlane,
        initStats,
        initSave.ammo,
        initSave.missileStock,
        audio,
        {
          onHudUpdate: (snapshot) => setHud(snapshot),
          onRaceFinished: (result) => raceFinishedRef.current(result),
        },
        initSave.lang
      );
      engineRef.current = engine;
      setEngineError(null);
      notifyLoadingStop();

      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        engine.startRace(initSave.ammo, initSave.missileStock);
        notifyGameplayStart();
      } else if (params.get('previewResult') === '1') {
        setLastFinish({
          mapId: initMap.id,
          planeId: initPlane.id,
          placement: 4,
          finishTimeSec: 48.6,
          survived: true,
          reachedFinish: true,
          kills: 0,
          ringsPassed: 14,
          coinsCollected: 14,
          ammoUsed: 0,
          missilesUsed: 0,
        });
        setLastPayout({
          podiumFlys: 0,
          killFlys: 0,
          coinFlys: 140,
          ringFlys: 140,
          totalFlys: 140,
          isNewRecord: false,
        });
        setModalKind('result');
      } else if (params.get('previewCrash') === '1') {
        setLastFinish({
          mapId: initMap.id,
          planeId: initPlane.id,
          placement: 6,
          finishTimeSec: 34.2,
          survived: false,
          reachedFinish: false,
          kills: 0,
          ringsPassed: 8,
          coinsCollected: 8,
          ammoUsed: 0,
          missilesUsed: 0,
        });
        setLastPayout({
          podiumFlys: 0,
          killFlys: 0,
          coinFlys: 80,
          ringFlys: 80,
          totalFlys: 80,
          isNewRecord: false,
        });
        setModalKind('result');
      }
    } catch (err) {
      notifyLoadingStop();
      setEngineError(
        err instanceof Error ? err.message : getUiStrings(initSave.lang).webglUnavailableFallback
      );
    }

    return () => {
      notifyGameplayStop();
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      engine?.dispose();
      audio.dispose();
      engineRef.current = null;
      audioRef.current = null;
    };
  }, []);

  // Sync live 3D Hangar aircraft & map preview whenever user switches plane, map, or upgrades!
  useEffect(() => {
    engineRef.current?.configurePreview(
      activeMap,
      activePlane,
      activeStats,
      save.ammo,
      save.missileStock
    );
  }, [activeMap, activePlane, activeStats, save.ammo, save.missileStock]);

  useEffect(() => {
    audioRef.current?.setMuted(save.muted);
  }, [save.muted]);

  // Mirror state to document.body.dataset.state
  useEffect(() => {
    let st = 'title';
    if (modalKind === 'paused') st = 'paused';
    else if (modalKind === 'result') st = 'gameover';
    else if (hud.mode === 'playing' || hud.mode === 'countdown') st = 'playing';
    document.body.dataset.state = st;
  }, [hud.mode, modalKind]);

  // HANDLERS
  const handleSelectPlane = useCallback(
    (id: PlaneId) => {
      setPreviewPlaneId(id);
      if (saveRef.current.ownedPlanes.includes(id)) {
        commitSave({ ...saveRef.current, selectedPlaneId: id });
      }
    },
    [commitSave]
  );

  const handleBuyPlane = useCallback(
    (id: PlaneId) => {
      const curLang = saveRef.current.lang;
      const strings = getUiStrings(curLang);
      const res = buyPlaneWithFlys(saveRef.current, id, curLang);
      if (!res.ok) {
        showToast(`${res.reason ?? strings.notEnoughFlys} — ${strings.getFlysInBonuses}`);
        setStoreOpen(true);
        return;
      }
      commitSave(res.save);
      setPreviewPlaneId(id);
      audioRef.current?.playPurchaseFanfare();
      const locName = getLocalizedPlane(getPlaneById(id), curLang).name;
      showToast(strings.planeUnlockedToast(locName));
    },
    [commitSave, showToast]
  );

  const handleSelectMap = useCallback(
    (id: MapId) => {
      setPreviewMapId(id);
      const cur = saveRef.current;
      const nextOwnedMaps = cur.ownedMaps.includes(id) ? cur.ownedMaps : [...cur.ownedMaps, id];
      commitSave({ ...cur, ownedMaps: nextOwnedMaps, selectedMapId: id });
    },
    [commitSave]
  );

  const handleBuyMissiles = useCallback(() => {
    const curLang = saveRef.current.lang;
    const strings = getUiStrings(curLang);
    const res = buyMissilePack(saveRef.current, previewPlaneId, curLang);
    if (!res.ok) {
      showToast(`${res.reason ?? strings.notEnoughFlys}`);
      if (res.reason?.includes('Flys')) setStoreOpen(true);
      return;
    }
    commitSave(res.save);
    audioRef.current?.playPurchaseFanfare();
    showToast(strings.missilesBoughtToast);
  }, [commitSave, previewPlaneId, showToast]);

  const handleUpgradeArmor = useCallback(() => {
    const curLang = saveRef.current.lang;
    const strings = getUiStrings(curLang);
    const res = upgradePlaneArmor(saveRef.current, previewPlaneId, curLang);
    if (!res.ok) {
      showToast(`${res.reason ?? strings.notEnoughFlys}`);
      if (res.reason?.includes('Flys')) setStoreOpen(true);
      return;
    }
    commitSave(res.save);
    audioRef.current?.playPurchaseFanfare();
    showToast(strings.armorUpgradedToast);
  }, [commitSave, previewPlaneId, showToast]);

  const handleBuyFlysPack = useCallback(
    async (packId: string) => {
      if (adBusyRef.current) return;
      adBusyRef.current = true;
      setAdPendingId(packId);
      const curLang = saveRef.current.lang;
      const strings = getUiStrings(curLang);
      try {
        const adRes = await requestRewardedAd(
          () => audioRef.current?.setMuted(true),
          () => audioRef.current?.setMuted(saveRef.current.muted),
          curLang
        );
        if (!adRes.rewarded) {
          showToast(adRes.reason ?? strings.adInterrupted);
          return;
        }
        const res = purchaseFlysPack(saveRef.current, packId);
        if (!res.ok) return;
        commitSave(res.save);
        audioRef.current?.playPurchaseFanfare();
        const pack = FLYS_STORE_PACKS.find((p) => p.id === packId);
        const locale = getNumberLocale(saveRef.current.lang);
        showToast(
          pack
            ? strings.adPackCreditedToast(pack.flysGrant.toLocaleString(locale))
            : strings.bonusCreditedToast
        );
      } finally {
        adBusyRef.current = false;
        setAdPendingId(null);
      }
    },
    [commitSave, showToast]
  );

  const handleDoubleRewardAd = useCallback(async () => {
    if (adBusyRef.current || rewardDoubled || !lastPayout || lastPayout.totalFlys <= 0) return;
    adBusyRef.current = true;
    setAdRewardPending(true);
    const curLang = saveRef.current.lang;
    const strings = getUiStrings(curLang);
    try {
      const adRes = await requestRewardedAd(
        () => audioRef.current?.setMuted(true),
        () => audioRef.current?.setMuted(saveRef.current.muted),
        curLang
      );
      if (!adRes.rewarded) {
        showToast(adRes.reason ?? strings.adInterrupted);
        return;
      }
      const next = grantAdBonusFlys(saveRef.current, lastPayout.totalFlys);
      commitSave(next);
      setRewardDoubled(true);
      audioRef.current?.playPurchaseFanfare();
      showToast(
        strings.rewardDoubledToast(lastPayout.totalFlys.toLocaleString(getNumberLocale(curLang)))
      );
    } finally {
      adBusyRef.current = false;
      setAdRewardPending(false);
    }
  }, [commitSave, lastPayout, rewardDoubled, showToast]);

  const handleStartRace = useCallback(async () => {
    if (adBusyRef.current) return;
    if (modalKind !== 'none' || hasFinishedRaceRef.current) {
      await requestMidgameAd(
        () => audioRef.current?.setMuted(true),
        () => audioRef.current?.setMuted(saveRef.current.muted)
      );
    }

    const cur = saveRef.current;
    const launchPlaneId = cur.ownedPlanes.includes(previewPlaneId)
      ? previewPlaneId
      : cur.selectedPlaneId;
    if (launchPlaneId !== previewPlaneId) setPreviewPlaneId(launchPlaneId);

    const plane = getPlaneById(launchPlaneId);
    const map = getMapById(previewMapId);
    const stats = computePlaneCombatStats(launchPlaneId, cur);

    setRewardDoubled(false);
    engineRef.current?.configurePreview(map, plane, stats, cur.ammo, cur.missileStock);
    setStoreOpen(false);
    setModalKind('none');
    engineRef.current?.startRace(cur.ammo, cur.missileStock);
    notifyGameplayStart();
  }, [modalKind, previewMapId, previewPlaneId]);

  const handlePause = useCallback(() => {
    if (hud.mode === 'playing' || hud.mode === 'countdown') {
      notifyGameplayStop();
      engineRef.current?.setMode('paused');
      setModalKind('paused');
    }
  }, [hud.mode]);

  const handleResume = useCallback(() => {
    setModalKind('none');
    engineRef.current?.setMode('playing');
    notifyGameplayStart();
  }, []);

  const handleReturnHangar = useCallback(() => {
    notifyGameplayStop();
    setModalKind('none');
    setStoreOpen(false);
    engineRef.current?.setMode('hangar');
  }, []);

  const handleOpenHangarStep = useCallback((step: 'planes' | 'tuning') => {
    notifyGameplayStop();
    setHangarStep(step);
    setModalKind('none');
    setStoreOpen(false);
    engineRef.current?.setMode('hangar');
  }, []);

  const handleToggleMute = useCallback(() => {
    commitSave({ ...saveRef.current, muted: !saveRef.current.muted });
  }, [commitSave]);

  const handleChangeLang = useCallback(
    (nextLang: AppLang) => {
      if (saveRef.current.lang === nextLang) return;
      commitSave({ ...saveRef.current, lang: nextLang });
    },
    [commitSave]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'KeyM') {
        handleToggleMute();
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (storeOpen) setStoreOpen(false);
        else if (modalKind === 'paused') handleResume();
        else if (hud.mode === 'playing' || hud.mode === 'countdown') handlePause();
        return;
      }
      if (e.code === 'Enter' && hud.mode === 'hangar' && !storeOpen && modalKind === 'none') {
        if (saveRef.current.ownedPlanes.includes(previewPlaneId)) {
          e.preventDefault();
          handleStartRace();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handlePause,
    handleResume,
    handleStartRace,
    handleToggleMute,
    hud.mode,
    modalKind,
    previewPlaneId,
    storeOpen,
  ]);

  const showFlightHud =
    (hud.mode === 'playing' || hud.mode === 'countdown' || hud.mode === 'paused') && !storeOpen;

  const activePlaneLocName = useMemo(
    () => getLocalizedPlane(activePlane, lang).name,
    [activePlane, lang]
  );

  const crashRecommendation = useMemo(() => {
    if (!lastFinish || lastFinish.survived) return undefined;
    return getCrashRecommendation(save, lastFinish.planeId, lastFinish.mapId, lang);
  }, [lang, lastFinish, save]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#15141a]">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="fixed inset-0 z-0 h-full w-full" />

      {engineError && (
        <div className="fixed inset-x-0 top-16 z-30 mx-auto max-w-md rounded-sm border border-[#f05a28]/50 bg-[#1d1b24]/95 px-4 py-3 text-center text-xs text-[#f6f3ee] shadow-xl">
          <div className="font-racing font-bold uppercase text-[#f05a28]">
            {ui.webglUnavailableTitle}
          </div>
          <p className="mt-1 text-[#a9a4b3]">{engineError}</p>
        </div>
      )}

      {/* Main Hangar Menu over Live 3D Aircraft Showcase */}
      {hud.mode === 'hangar' && modalKind === 'none' && (
        <AirTitleScreen
          save={save}
          lang={lang}
          selectedPlane={activePlane}
          selectedMap={activeMap}
          stats={activeStats}
          toast={toast}
          activeStep={hangarStep}
          onStepChange={setHangarStep}
          onSelectPlane={handleSelectPlane}
          onBuyPlane={handleBuyPlane}
          onSelectMap={handleSelectMap}
          onBuyMissiles={handleBuyMissiles}
          onUpgradeArmor={handleUpgradeArmor}
          onOpenStore={() => setStoreOpen(true)}
          onStartRace={handleStartRace}
          onToggleMute={handleToggleMute}
          onChangeLang={handleChangeLang}
        />
      )}

      {/* Active Flight & Combat HUD */}
      {showFlightHud && (
        <AirFlightHud
          hud={hud}
          plane={activePlane}
          lang={lang}
          onPause={handlePause}
          onToggleCamera={() => engineRef.current?.toggleCameraView()}
          onTouchSteer={(x, y) => engineRef.current?.setTouchSteer(x, y)}
          onTriggerBoost={() => engineRef.current?.triggerBoostAction()}
          onFireMissile={() => engineRef.current?.fireMissileAction()}
        />
      )}

      {/* Flys Rewarded Ad Crates Modal */}
      {storeOpen && (
        <HangarDrawer
          save={save}
          lang={lang}
          feedbackToast={toast}
          adPendingId={adPendingId}
          onClose={() => setStoreOpen(false)}
          onBuyFlysPack={handleBuyFlysPack}
        />
      )}

      {/* Pause & Post-Race Finish/Destroyed Modal */}
      {modalKind !== 'none' && !storeOpen && (
        <RaceResultModal
          kind={modalKind}
          lang={lang}
          map={activeMap}
          planeName={activePlaneLocName}
          flysBalance={save.flys}
          finishInput={lastFinish ?? undefined}
          payout={lastPayout ?? undefined}
          recommendation={crashRecommendation}
          adRewardPending={adRewardPending}
          rewardDoubled={rewardDoubled}
          onDoubleRewardAd={handleDoubleRewardAd}
          onOpenHangarStep={handleOpenHangarStep}
          onResume={handleResume}
          onRetry={handleStartRace}
          onReturnHangar={handleReturnHangar}
        />
      )}
    </div>
  );
}

export default App;
