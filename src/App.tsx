import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AirFlightHud } from './components/AirFlightHud';
import { AirTitleScreen, MenuStep } from './components/AirTitleScreen';
import { CardAlbumModal } from './components/CardAlbumModal';
import { GalacticAtlasModal } from './components/GalacticAtlasModal';
import { HangarDrawer } from './components/HangarDrawer';
import { MissionBriefingModal } from './components/MissionBriefingModal';
import { RaceResultModal } from './components/RaceResultModal';
import { AirAudioEngine } from './game/airAudio';
import {
  getMapById,
  getPlaneById,
  MapId,
  PlaneId,
} from './game/airCatalog';
import {
  buyMissilePack,
  buyPlaneWithFlys,
  canStartCoinFarm,
  computePlaneCombatStats,
  craftCollectibleCard,
  decryptAlienCard,
  equipAtlasCosmetic,
  evaluateRaceFinish,
  formatCoinFarmCooldown,
  getCoinFarmCooldownRemainingMs,
  getCrashRecommendation,
  grantDoubleRewardAndBonusCard,
  grantFreeMissileReloadAd,
  isMapUnlocked,
  isPlaneUnlockedByMissions,
  loadPilotSave,
  MAX_ARMOR_LEVEL,
  openAdBlueprintCapsule,
  PilotSave,
  purchaseFlysPack,
  RaceFinishInput,
  RacePayout,
  recordMissionBriefingSeen,
  rescueRiskRunHaulAd,
  savePilotSave,
  shouldShowMidgameAd,
  shouldShowMissionBriefing,
  toggleEquipModuleCard,
  upgradePlaneArmor,
} from './game/airEconomy';
import type { CardDropItem } from './game/cardSystem';
import type { GameMode } from './game/missionModes';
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
  subscribeCrazyGamesAudioMute,
} from './game/crazyGamesSdk';

type ModalKind = 'none' | 'paused' | 'result';

const INITIAL_HUD: AirHudSnapshot = {
  mode: 'hangar',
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
  missionCurrent: 0,
  missionTarget: 8,
  missionCompleted: false,
  stuntsPassed: 0,
  nearMisses: 0,
  barrelRolls: 0,
  boostTimeSec: 0,
  obstacleHits: 0,
  missilesCollected: 0,
  eventBanner: null,
  eventTone: 'gold',
  upcomingHint: null,
  cargoGrabPrompt: 'none',
  cargoGrabDistM: 0,
  takedownSeq: 0,
  takedownBadgeActive: false,
  gameMode: 'missions',
  missionContractId: 'breakthrough',
  missionBadge: '',
  missionObjectiveText: '',
  cardsCollectedInFlight: 0,
  energyShieldActive: false,
  bossName: null,
  bossHpPct: 0,
  reactorTimerSec: 0,
  eliminationTimerSec: 0,
  riskRunWave: 1,
  riskRunMultiplier: 1,
  riskRunBankFlys: 0,
  riskRunBankCards: 0,
  riskRunForkActive: false,
  coinFarmRemainingSec: 60,
  coinFarmDurationSec: 60,
  coinFarmEarnedFlys: 0,
  coinFarmMaxFlys: 500,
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
  const [cardAlbumOpen, setCardAlbumOpen] = useState(false);
  const [cardAlbumTab, setCardAlbumTab] = useState<'blueprints' | 'modules'>('blueprints');
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [briefingMapId, setBriefingMapId] = useState<MapId | null>(null);
  const [modalKind, setModalKind] = useState<ModalKind>('none');
  const [lastFinish, setLastFinish] = useState<RaceFinishInput | null>(null);
  const [lastPayout, setLastPayout] = useState<RacePayout | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [adPendingId, setAdPendingId] = useState<string | null>(null);
  const [adRewardPending, setAdRewardPending] = useState(false);
  const [adMissilePending, setAdMissilePending] = useState(false);
  const [adCapsulePending, setAdCapsulePending] = useState(false);
  const [adTestDrivePending, setAdTestDrivePending] = useState(false);
  const [testDrivePlaneId, setTestDrivePlaneId] = useState<PlaneId | null>(null);
  const testDrivePlaneRef = useRef<PlaneId | null>(null);
  testDrivePlaneRef.current = testDrivePlaneId;
  const [lastCapsuleDrops, setLastCapsuleDrops] = useState<CardDropItem[] | null>(null);
  const [extraBonusCard, setExtraBonusCard] = useState<CardDropItem | null>(null);
  const [riskRescued, setRiskRescued] = useState(false);
  const [midgamePending, setMidgamePending] = useState(false);
  const [rewardDoubled, setRewardDoubled] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const adBusyRef = useRef(false);
  const hasFinishedRaceRef = useRef(false);
  const lastMidgameAtMsRef = useRef(0);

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
      const isTestDriveRun = Boolean(
        testDrivePlaneRef.current &&
          result.planeId === testDrivePlaneRef.current &&
          !saveRef.current.ownedPlanes.includes(result.planeId)
      );
      const effectiveResult: RaceFinishInput = isTestDriveRun
        ? { ...result, isTestDrive: true }
        : result;
      const evaluated = evaluateRaceFinish(saveRef.current, effectiveResult);
      commitSave(evaluated.save);
      setLastFinish(effectiveResult);
      setLastPayout(evaluated.payout);
      setRewardDoubled(false);
      setExtraBonusCard(null);
      setRiskRescued(false);
      setModalKind('result');
      const curLang = saveRef.current.lang;
      const strings = getUiStrings(curLang);
      if (evaluated.payout.newlyUnlockedPlaneIds.length > 0) {
        const pn = getLocalizedPlane(getPlaneById(evaluated.payout.newlyUnlockedPlaneIds[0]), curLang).name;
        showToast(strings.unlockedPlaneBanner(pn));
      } else if (evaluated.payout.newlyUnlockedMapId) {
        const mn = getLocalizedMap(getMapById(evaluated.payout.newlyUnlockedMapId), curLang).name;
        showToast(strings.unlockedTrackBanner(mn));
      }
      if (result.survived && result.reachedFinish && result.placement <= 3) {
        notifyHappyTime();
      }
    },
    [commitSave, showToast]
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

    void initCrazyGamesSdk();
    notifyLoadingStart();

    const audio = new AirAudioEngine();
    audio.setMuted(saveRef.current.muted);
    audio.setMusicMuted(saveRef.current.musicMuted);
    audioRef.current = audio;
    const unsubPlatformMute = subscribeCrazyGamesAudioMute((muted) => {
      audio.setPlatformMuted(muted);
    });

    const initSave = saveRef.current;
    const params = new URLSearchParams(window.location.search);
    const previewPlaneParam = params.get('previewPlane') as PlaneId | null;
    const previewMapParam = params.get('previewMap') as MapId | null;
    const initPlaneId = previewPlaneParam ? getPlaneById(previewPlaneParam).id : initSave.selectedPlaneId;
    const initMapId = previewMapParam ? getMapById(previewMapParam).id : initSave.selectedMapId;
    if (previewPlaneParam && initPlaneId !== previewPlaneId) {
      setPreviewPlaneId(initPlaneId);
    }
    if (previewMapParam && initMapId !== previewMapId) {
      setPreviewMapId(initMapId);
    }
    const initMap = getMapById(initMapId);
    const initPlane = getPlaneById(initPlaneId);
    const initStats = computePlaneCombatStats(initPlaneId, initSave);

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

      const previewPodiumRank = Number(params.get('previewPodium'));
      if (params.get('autostart') === '1') {
        engine.startRace(initSave.ammo, initSave.missileStock);
        notifyGameplayStart();
      } else if (previewPodiumRank === 1 || previewPodiumRank === 2 || previewPodiumRank === 3) {
        const podiumPrize = initMap.podiumFlys[previewPodiumRank - 1];
        const podiumPhase = params.get('podiumPhase');
        const initialElapsedSec = podiumPhase === 'reveal' ? 4.6 : podiumPhase === 'burst' ? 8.8 : 0.0;
        engine.showPodiumPreview(previewPodiumRank, initialElapsedSec);
        setLastFinish({
          mapId: initMap.id,
          planeId: initPlane.id,
          placement: previewPodiumRank,
          finishTimeSec: 46.4 + previewPodiumRank * 0.9,
          survived: true,
          reachedFinish: true,
          kills: 2,
          ringsPassed: 18,
          coinsCollected: 18,
          ammoUsed: 0,
          missilesUsed: 2,
        });
        setLastPayout({
          podiumFlys: podiumPrize,
          finishFlys: 0,
          killFlys: 80,
          coinFlys: 180,
          ringFlys: 180,
          missionBonusFlys: initMap.mission.bonusFlys,
          starBonusFlys: 110,
          moduleBonusFlys: 0,
          missionCompleted: true,
          missionNewlyCompleted: true,
          missionCurrent: initMap.mission.target,
          missionTarget: initMap.mission.target,
          stars: previewPodiumRank === 1 ? 3 : previewPodiumRank === 2 ? 2 : 1,
          prevBestStars: 0,
          newlyUnlockedMapId: null,
          newlyUnlockedPlaneIds: [],
          cardDrops: [],
          shardsGained: 0,
          totalFlys: podiumPrize + 260 + initMap.mission.bonusFlys,
          isNewRecord: previewPodiumRank === 1,
          gameMode: 'missions',
        });
        hasFinishedRaceRef.current = true;
        setModalKind('result');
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
          finishFlys: 45,
          killFlys: 0,
          coinFlys: 140,
          ringFlys: 140,
          missionBonusFlys: 0,
          starBonusFlys: 0,
          moduleBonusFlys: 0,
          missionCompleted: false,
          missionNewlyCompleted: false,
          missionCurrent: 4,
          missionTarget: initMap.mission.target,
          stars: 0,
          prevBestStars: 0,
          newlyUnlockedMapId: null,
          newlyUnlockedPlaneIds: [],
          cardDrops: [],
          shardsGained: 0,
          totalFlys: 185,
          isNewRecord: false,
          gameMode: 'missions',
        });
        hasFinishedRaceRef.current = true;
        setModalKind('result');
      } else if (params.get('previewCrash') === '1') {
        setLastFinish({
          mapId: initMap.id,
          planeId: initPlane.id,
          placement: 6,
          finishTimeSec: 34.2,
          survived: false,
          reachedFinish: false,
          progressPct: 84,
          kills: 0,
          ringsPassed: 8,
          coinsCollected: 8,
          ammoUsed: 0,
          missilesUsed: 0,
        });
        setLastPayout({
          podiumFlys: 0,
          finishFlys: 0,
          killFlys: 0,
          coinFlys: 80,
          ringFlys: 80,
          missionBonusFlys: 0,
          starBonusFlys: 0,
          moduleBonusFlys: 0,
          missionCompleted: false,
          missionNewlyCompleted: false,
          missionCurrent: 3,
          missionTarget: initMap.mission.target,
          stars: 0,
          prevBestStars: 0,
          newlyUnlockedMapId: null,
          newlyUnlockedPlaneIds: [],
          cardDrops: [],
          shardsGained: 0,
          totalFlys: 80,
          isNewRecord: false,
          gameMode: 'missions',
          canEmergencyRevive: true,
        });
        hasFinishedRaceRef.current = true;
        setModalKind('result');
      }
    } catch (err) {
      notifyLoadingStop();
      setEngineError(
        err instanceof Error ? err.message : getUiStrings(initSave.lang).webglUnavailableFallback
      );
    }

    return () => {
      unsubPlatformMute();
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
    audioRef.current?.setMusicMuted(save.musicMuted);
  }, [save.muted, save.musicMuted]);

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
      const res = buyPlaneWithFlys(saveRef.current, id, curLang);
      if (!res.ok) {
        if (res.reason) showToast(res.reason);
        setHangarStep('maps');
        return;
      }
      commitSave(res.save);
      setPreviewPlaneId(id);
      audioRef.current?.playPurchaseFanfare();
      const locName = getLocalizedPlane(getPlaneById(id), curLang).name;
      showToast(getUiStrings(curLang).planeUnlockedToast(locName));
    },
    [commitSave, showToast]
  );

  const handleSelectMap = useCallback(
    (id: MapId) => {
      const cur = saveRef.current;
      if (!isMapUnlocked(cur, id)) {
        if ((cur.selectedMode ?? 'missions') !== 'free_flight') {
          const prevIdx = Math.max(1, getMapById(id).index - 1);
          showToast(getUiStrings(cur.lang).missionLockedTrack(prevIdx));
        }
        return;
      }
      setPreviewMapId(id);
      const nextOwnedMaps = cur.ownedMaps.includes(id) ? cur.ownedMaps : [...cur.ownedMaps, id];
      commitSave({ ...cur, ownedMaps: nextOwnedMaps, selectedMapId: id });
    },
    [commitSave, showToast]
  );

  const handleBuyMissiles = useCallback(() => {
    const curLang = saveRef.current.lang;
    const strings = getUiStrings(curLang);
    const res = buyMissilePack(saveRef.current, previewPlaneId, curLang);
    if (!res.ok) {
      if (res.reason?.includes('Flys')) {
        setStoreOpen(true);
      } else if (res.reason) {
        showToast(`${res.reason ?? strings.notEnoughFlys}`);
      }
      return;
    }
    commitSave(res.save);
  }, [commitSave, previewPlaneId, showToast]);

  const handleUpgradeArmor = useCallback(() => {
    const curLang = saveRef.current.lang;
    const strings = getUiStrings(curLang);
    const res = upgradePlaneArmor(saveRef.current, previewPlaneId, curLang);
    if (!res.ok) {
      if (res.reason?.includes('Flys')) {
        setStoreOpen(true);
      } else if (res.reason) {
        showToast(`${res.reason ?? strings.notEnoughFlys}`);
      }
      return;
    }
    commitSave(res.save);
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
          () => audioRef.current?.setAdMuted(true),
          () => audioRef.current?.setAdMuted(false),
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
        const locale = getNumberLocale(saveRef.current.lang);
        if (res.completed) {
          showToast(
            res.flysGranted > 0
              ? strings.adPackCreditedToast(res.flysGranted.toLocaleString(locale))
              : strings.bonusCreditedToast
          );
        } else {
          showToast(strings.adPackProgressToast(res.watched, res.required));
        }
      } finally {
        adBusyRef.current = false;
        setAdPendingId(null);
      }
    },
    [commitSave, showToast]
  );

  const handleSelectMode = useCallback(
    (mode: GameMode) => {
      commitSave({ ...saveRef.current, selectedMode: mode });
    },
    [commitSave]
  );

  const handleToggleModule = useCallback(
    (cardId: string) => {
      const res = toggleEquipModuleCard(saveRef.current, cardId, saveRef.current.lang);
      if (!res.ok) {
        if (res.reason) showToast(res.reason);
        return;
      }
      commitSave(res.save);
    },
    [commitSave, showToast]
  );

  const handleCraftCard = useCallback(
    (cardId: string) => {
      const curLang = saveRef.current.lang;
      const res = craftCollectibleCard(saveRef.current, cardId, curLang);
      if (!res.ok) {
        if (res.reason) showToast(res.reason);
        return;
      }
      commitSave(res.save);
      if (res.unlockedPlaneId) {
        const pn = getLocalizedPlane(getPlaneById(res.unlockedPlaneId), curLang).name;
        showToast(getUiStrings(curLang).unlockedPlaneBanner(pn));
      }
    },
    [commitSave, showToast]
  );

  const handleTestDrivePlane = useCallback(
    async (planeId: PlaneId) => {
      if (adBusyRef.current) return;
      adBusyRef.current = true;
      setAdTestDrivePending(true);
      const curLang = saveRef.current.lang;
      const strings = getUiStrings(curLang);
      try {
        const adRes = await requestRewardedAd(
          () => audioRef.current?.setAdMuted(true),
          () => audioRef.current?.setAdMuted(false),
          curLang
        );
        if (!adRes.rewarded) {
          showToast(adRes.reason ?? strings.adInterrupted);
          return;
        }
        const cur = saveRef.current;
        const nextSave = { ...cur, lastRewardedAdAtMs: Date.now() };
        commitSave(nextSave);

        const launchMapId = isMapUnlocked(nextSave, previewMapId)
          ? previewMapId
          : nextSave.selectedMapId;
        const tdPlane = getPlaneById(planeId);
        const map = getMapById(launchMapId);
        const tdStats = computePlaneCombatStats(planeId, nextSave);
        const tdMissiles = Math.max(nextSave.missileStock, tdPlane.baseMissileCapacity);

        setTestDrivePlaneId(planeId);
        testDrivePlaneRef.current = planeId;
        setPreviewPlaneId(planeId);
        setRewardDoubled(false);
        setExtraBonusCard(null);
        setRiskRescued(false);
        setStoreOpen(false);
        setCardAlbumOpen(false);
        setAtlasOpen(false);
        setModalKind('none');
        engineRef.current?.configurePreview(map, tdPlane, tdStats, nextSave.ammo, tdMissiles);
        engineRef.current?.startRace(nextSave.ammo, tdMissiles, nextSave.selectedMode ?? 'missions');
        notifyGameplayStart();
        showToast(
          curLang === 'en'
            ? `Test Drive: ${getLocalizedPlane(tdPlane, curLang).name}!`
            : `Тест-драйв: «${getLocalizedPlane(tdPlane, curLang).name}»!`
        );
      } finally {
        adBusyRef.current = false;
        setAdTestDrivePending(false);
      }
    },
    [commitSave, previewMapId, showToast]
  );

  const handleFreeMissileReloadAd = useCallback(async () => {
    if (adBusyRef.current) return;
    adBusyRef.current = true;
    setAdMissilePending(true);
    const curLang = saveRef.current.lang;
    const strings = getUiStrings(curLang);
    try {
      const adRes = await requestRewardedAd(
        () => audioRef.current?.setAdMuted(true),
        () => audioRef.current?.setAdMuted(false),
        curLang
      );
      if (!adRes.rewarded) {
        showToast(adRes.reason ?? strings.adInterrupted);
        return;
      }
      const res = grantFreeMissileReloadAd(saveRef.current, previewPlaneId, Date.now());
      commitSave(res.save);
      audioRef.current?.playPurchaseFanfare();
      showToast(
        curLang === 'en'
          ? 'Full missile rack loaded for free!'
          : 'Боекомплект ракет полностью заряжен!'
      );
    } finally {
      adBusyRef.current = false;
      setAdMissilePending(false);
    }
  }, [commitSave, previewPlaneId, showToast]);

  const handleOpenAdCapsule = useCallback(async () => {
    if (adBusyRef.current) return;
    adBusyRef.current = true;
    setAdCapsulePending(true);
    const curLang = saveRef.current.lang;
    const strings = getUiStrings(curLang);
    try {
      const adRes = await requestRewardedAd(
        () => audioRef.current?.setAdMuted(true),
        () => audioRef.current?.setAdMuted(false),
        curLang
      );
      if (!adRes.rewarded) {
        showToast(adRes.reason ?? strings.adInterrupted);
        return;
      }
      const res = openAdBlueprintCapsule(saveRef.current, Date.now());
      if (!res.ok) return;
      commitSave(res.save);
      setLastCapsuleDrops(res.drops);
      audioRef.current?.playPurchaseFanfare();
      if (res.newlyUnlockedPlaneIds.length > 0) {
        const pn = getLocalizedPlane(getPlaneById(res.newlyUnlockedPlaneIds[0]), curLang).name;
        showToast(strings.unlockedPlaneBanner(pn));
      } else {
        showToast(
          curLang === 'en' ? 'Blueprint Capsule opened (+2 cards)!' : 'Капсула открыта (+2 карты)!'
        );
      }
    } finally {
      adBusyRef.current = false;
      setAdCapsulePending(false);
    }
  }, [commitSave, showToast]);

  const handleEmergencyReviveAd = useCallback(async () => {
    if (adBusyRef.current) return;
    const armorCost = 300;
    const cur = saveRef.current;
    if (cur.flys < armorCost) {
      showToast(
        cur.lang === 'en'
          ? `Need ${armorCost} Flys for armor`
          : `Нужно ${armorCost} Flys для покупки брони`
      );
      return;
    }
    const targetPlaneId =
      testDrivePlaneRef.current && !isPlaneUnlockedByMissions(cur, testDrivePlaneRef.current)
        ? cur.selectedPlaneId
        : previewPlaneId;
    const alreadyMax = (cur.armorLevels[targetPlaneId] ?? 0) >= MAX_ARMOR_LEVEL;
    const nextSave: PilotSave = alreadyMax
      ? cur
      : {
          ...cur,
          flys: cur.flys - armorCost,
          armorLevels: {
            ...cur.armorLevels,
            [targetPlaneId]: MAX_ARMOR_LEVEL,
          },
        };
    if (!alreadyMax) {
      commitSave(nextSave);
      audioRef.current?.playPurchaseFanfare();
      showToast(
        cur.lang === 'en' ? 'Armor upgraded to MAX!' : 'Броня прокачана до максимума!'
      );
    }
    notifyGameplayStop();
    hasFinishedRaceRef.current = false;
    setPreviewPlaneId(targetPlaneId);
    setTestDrivePlaneId(null);
    testDrivePlaneRef.current = null;
    setStoreOpen(false);
    setModalKind('none');
    setHangarStep('tuning');
    engineRef.current?.setMode('hangar');
  }, [commitSave, previewPlaneId, showToast]);

  const handleRescueRiskHaulAd = useCallback(async () => {
    if (adBusyRef.current || riskRescued || !lastPayout) return;
    adBusyRef.current = true;
    setAdRewardPending(true);
    const curLang = saveRef.current.lang;
    const strings = getUiStrings(curLang);
    try {
      const adRes = await requestRewardedAd(
        () => audioRef.current?.setAdMuted(true),
        () => audioRef.current?.setAdMuted(false),
        curLang
      );
      if (!adRes.rewarded) {
        showToast(adRes.reason ?? strings.adInterrupted);
        return;
      }
      const res = rescueRiskRunHaulAd(
        saveRef.current,
        lastPayout.riskRunLostFlys ?? 0,
        lastPayout.riskRunLostCards ?? 0,
        activeMap.index,
        Date.now()
      );
      commitSave(res.save);
      setRiskRescued(true);
      audioRef.current?.playPurchaseFanfare();
      showToast(
        curLang === 'en'
          ? `Haul rescued: +${res.restoredFlys} Flys & ${res.restoredDrops.length} cards!`
          : `Куш спасён: +${res.restoredFlys} Flys и ${res.restoredDrops.length} карт!`
      );
    } finally {
      adBusyRef.current = false;
      setAdRewardPending(false);
    }
  }, [activeMap.index, commitSave, lastPayout, riskRescued, showToast]);

  const handleDoubleRewardAd = useCallback(async () => {
    if (
      adBusyRef.current ||
      rewardDoubled ||
      !lastPayout ||
      lastPayout.gameMode === 'free_flight' ||
      lastPayout.totalFlys <= 0
    ) {
      return;
    }
    adBusyRef.current = true;
    setAdRewardPending(true);
    const curLang = saveRef.current.lang;
    const strings = getUiStrings(curLang);
    try {
      const adRes = await requestRewardedAd(
        () => audioRef.current?.setAdMuted(true),
        () => audioRef.current?.setAdMuted(false),
        curLang
      );
      if (!adRes.rewarded) {
        showToast(adRes.reason ?? strings.adInterrupted);
        return;
      }
      const res = grantDoubleRewardAndBonusCard(
        saveRef.current,
        lastPayout.totalFlys,
        activeMap.index,
        Date.now()
      );
      commitSave(res.save);
      setRewardDoubled(true);
      if (res.bonusCard) setExtraBonusCard(res.bonusCard);
      audioRef.current?.playPurchaseFanfare();
      showToast(
        curLang === 'en'
          ? `Reward doubled: +${res.flysGranted} Flys + 1 Bonus Card!`
          : `Удвоено: +${res.flysGranted} Flys + 1 Бонус-карта!`
      );
    } finally {
      adBusyRef.current = false;
      setAdRewardPending(false);
    }
  }, [activeMap.index, commitSave, lastPayout, rewardDoubled, showToast]);

  const runMidgameBreakIfNeeded = useCallback(async (shouldTrigger: boolean) => {
    if (!shouldTrigger) return;
    const nowMs = Date.now();
    const mapIdx = getMapById(previewMapId).index;
    if (!shouldShowMidgameAd(saveRef.current, mapIdx, nowMs, lastMidgameAtMsRef.current)) {
      return;
    }
    adBusyRef.current = true;
    setMidgamePending(true);
    try {
      const res = await requestMidgameAd(
        () => audioRef.current?.setAdMuted(true),
        () => audioRef.current?.setAdMuted(false)
      );
      if (res.shown) {
        lastMidgameAtMsRef.current = Date.now();
      }
    } finally {
      adBusyRef.current = false;
      setMidgamePending(false);
    }
  }, [previewMapId]);

  const launchRaceDirect = useCallback(async () => {
    if (adBusyRef.current) return;
    const preCur = saveRef.current;
    if ((preCur.selectedMode ?? 'missions') === 'free_flight' && !canStartCoinFarm(preCur)) {
      const rem = getCoinFarmCooldownRemainingMs(preCur);
      const waitStr = formatCoinFarmCooldown(rem, preCur.lang);
      showToast(
        preCur.lang === 'en'
          ? `Coin Farm is once per 24h · ready in ${waitStr}`
          : `Фарм монет доступен 1 раз в сутки · через ${waitStr}`
      );
      return;
    }
    const shouldShowMidgame = modalKind !== 'none' || hasFinishedRaceRef.current;
    await runMidgameBreakIfNeeded(shouldShowMidgame);
    hasFinishedRaceRef.current = false;

    const cur = saveRef.current;
    setTestDrivePlaneId(null);
    testDrivePlaneRef.current = null;
    const launchPlaneId = isPlaneUnlockedByMissions(cur, previewPlaneId)
      ? previewPlaneId
      : cur.selectedPlaneId;
    if (launchPlaneId !== previewPlaneId) setPreviewPlaneId(launchPlaneId);
    const launchMapId = isMapUnlocked(cur, previewMapId) ? previewMapId : cur.selectedMapId;
    if (launchMapId !== previewMapId) setPreviewMapId(launchMapId);

    const plane = getPlaneById(launchPlaneId);
    const map = getMapById(launchMapId);
    const stats = computePlaneCombatStats(launchPlaneId, cur);

    setRewardDoubled(false);
    setExtraBonusCard(null);
    setRiskRescued(false);
    setBriefingMapId(null);
    engineRef.current?.configurePreview(map, plane, stats, cur.ammo, cur.missileStock);
    setStoreOpen(false);
    setCardAlbumOpen(false);
    setAtlasOpen(false);
    setModalKind('none');
    engineRef.current?.startRace(cur.ammo, cur.missileStock, cur.selectedMode ?? 'missions');
    notifyGameplayStart();
  }, [modalKind, previewMapId, previewPlaneId, runMidgameBreakIfNeeded, showToast]);

  const handleStartRace = useCallback(async () => {
    if (adBusyRef.current) return;
    const cur = saveRef.current;
    const launchMapId = isMapUnlocked(cur, previewMapId) ? previewMapId : cur.selectedMapId;
    const curMode = cur.selectedMode ?? 'missions';
    if (modalKind === 'none' && shouldShowMissionBriefing(cur, launchMapId, curMode)) {
      setBriefingMapId(launchMapId);
      return;
    }
    await launchRaceDirect();
  }, [launchRaceDirect, modalKind, previewMapId]);

  const handleConfirmBriefingLaunch = useCallback(async () => {
    if (!briefingMapId) return;
    const updated = recordMissionBriefingSeen(saveRef.current, briefingMapId);
    commitSave(updated);
    setBriefingMapId(null);
    await launchRaceDirect();
  }, [briefingMapId, commitSave, launchRaceDirect]);

  const handlePause = useCallback(() => {
    if (hud.mode === 'playing' || hud.mode === 'countdown') {
      notifyGameplayStop();
      engineRef.current?.setMode('paused');
      setModalKind('paused');
    }
  }, [hud.mode]);

  const handleResume = useCallback(() => {
    if (adBusyRef.current) return;
    setModalKind('none');
    engineRef.current?.setMode('playing');
    notifyGameplayStart();
  }, []);

  const handleReturnHangar = useCallback(async () => {
    if (adBusyRef.current) return;
    notifyGameplayStop();
    if (modalKind === 'result') {
      await runMidgameBreakIfNeeded(true);
      hasFinishedRaceRef.current = false;
    }
    setModalKind('none');
    setStoreOpen(false);
    if (testDrivePlaneRef.current && !isPlaneUnlockedByMissions(saveRef.current, testDrivePlaneRef.current)) {
      setPreviewPlaneId(saveRef.current.selectedPlaneId);
    }
    setTestDrivePlaneId(null);
    testDrivePlaneRef.current = null;
    engineRef.current?.setMode('hangar');
  }, [modalKind, runMidgameBreakIfNeeded]);

  const handleOpenHangarStep = useCallback(
    async (step: 'planes' | 'tuning') => {
      if (adBusyRef.current) return;
      notifyGameplayStop();
      if (modalKind === 'result') {
        await runMidgameBreakIfNeeded(true);
        hasFinishedRaceRef.current = false;
      }
      if (testDrivePlaneRef.current && !isPlaneUnlockedByMissions(saveRef.current, testDrivePlaneRef.current)) {
        setPreviewPlaneId(saveRef.current.selectedPlaneId);
      }
      setTestDrivePlaneId(null);
      testDrivePlaneRef.current = null;
      setHangarStep(step);
      setModalKind('none');
      setStoreOpen(false);
      engineRef.current?.setMode('hangar');
    },
    [modalKind, runMidgameBreakIfNeeded]
  );

  const handleChangeLang = useCallback(
    (nextLang: AppLang) => {
      if (saveRef.current.lang === nextLang) return;
      commitSave({ ...saveRef.current, lang: nextLang });
    },
    [commitSave]
  );

  const handleToggleSound = useCallback(
    (enabled: boolean) => {
      const nextMuted = !enabled;
      if (saveRef.current.muted === nextMuted) return;
      audioRef.current?.setMuted(nextMuted);
      commitSave({ ...saveRef.current, muted: nextMuted });
    },
    [commitSave]
  );

  const handleToggleMusic = useCallback(
    (enabled: boolean) => {
      const nextMusicMuted = !enabled;
      if (saveRef.current.musicMuted === nextMusicMuted) return;
      audioRef.current?.setMusicMuted(nextMusicMuted);
      commitSave({ ...saveRef.current, musicMuted: nextMusicMuted });
    },
    [commitSave]
  );

  const handleDecryptAlien = useCallback(
    (creatureId: string) => {
      const res = decryptAlienCard(saveRef.current, creatureId, saveRef.current.lang);
      if (!res.ok) {
        if (res.reason) showToast(res.reason);
        return;
      }
      commitSave(res.save);
      audioRef.current?.playPurchaseFanfare();
      showToast(saveRef.current.lang === 'en' ? 'Card unlocked!' : 'Карта открыта!');
    },
    [commitSave, showToast]
  );

  const handleEquipCosmetic = useCallback(
    (milestoneId: string, kind: 'livery' | 'trail' | 'emblem') => {
      const cur = saveRef.current;
      const alreadyEquipped =
        (kind === 'livery' && cur.equippedLivery === milestoneId) ||
        (kind === 'trail' && cur.equippedTrail === milestoneId) ||
        (kind === 'emblem' && cur.equippedEmblem === milestoneId);
      const res = equipAtlasCosmetic(cur, alreadyEquipped ? null : milestoneId, kind);
      if (!res.ok) return;
      commitSave(res.save);
      audioRef.current?.playPurchaseFanfare();
    },
    [commitSave]
  );

  // Global keyboard shortcuts (Space / Escape / Tab toggles pause cleanly during flight)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'Escape' || e.code === 'Tab') {
        if (
          briefingMapId ||
          cardAlbumOpen ||
          atlasOpen ||
          storeOpen ||
          modalKind === 'paused' ||
          hud.mode === 'playing' ||
          hud.mode === 'countdown'
        ) {
          e.preventDefault();
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
          if (briefingMapId) setBriefingMapId(null);
          else if (cardAlbumOpen) setCardAlbumOpen(false);
          else if (atlasOpen) setAtlasOpen(false);
          else if (storeOpen) setStoreOpen(false);
          else if (modalKind === 'paused') handleResume();
          else if (hud.mode === 'playing' || hud.mode === 'countdown') handlePause();
        }
        return;
      }
      if (
        e.code === 'Enter' &&
        hud.mode === 'hangar' &&
        !briefingMapId &&
        !storeOpen &&
        !cardAlbumOpen &&
        !atlasOpen &&
        modalKind === 'none'
      ) {
        if (saveRef.current.ownedPlanes.includes(previewPlaneId)) {
          e.preventDefault();
          handleStartRace();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    atlasOpen,
    briefingMapId,
    cardAlbumOpen,
    handlePause,
    handleResume,
    handleStartRace,
    hud.mode,
    modalKind,
    previewPlaneId,
    storeOpen,
  ]);

  const showFlightHud =
    modalKind === 'none' && (hud.mode === 'playing' || hud.mode === 'countdown') && !storeOpen;

  const activePlaneLocName = useMemo(
    () => getLocalizedPlane(activePlane, lang).name,
    [activePlane, lang]
  );

  const crashRecommendation = useMemo(() => {
    if (!lastFinish || lastFinish.survived) return undefined;
    return getCrashRecommendation(save, lastFinish.planeId, lastFinish.mapId, lang);
  }, [lang, lastFinish, save]);

  const hideGameCursor =
    (hud.mode === 'playing' || hud.mode === 'countdown') && modalKind === 'none' && !storeOpen;

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden bg-[#15141a] ${
        hideGameCursor ? 'cursor-none' : ''
      }`}
    >
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={mountRef}
        className={`fixed inset-0 z-0 h-full w-full ${hideGameCursor ? 'cursor-none' : ''}`}
      />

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
          onTestDrivePlane={handleTestDrivePlane}
          adTestDrivePending={adTestDrivePending}
          onSelectMap={handleSelectMap}
          onSelectMode={handleSelectMode}
          onBuyMissiles={handleBuyMissiles}
          onFreeMissileReloadAd={handleFreeMissileReloadAd}
          adMissilePending={adMissilePending}
          onUpgradeArmor={handleUpgradeArmor}
          onOpenStore={() => setStoreOpen(true)}
          onOpenAtlas={(tab = 'blueprints') => {
            setCardAlbumTab(tab);
            setLastCapsuleDrops(null);
            setCardAlbumOpen(true);
          }}
          onStartRace={handleStartRace}
          onChangeLang={handleChangeLang}
          soundEnabled={!save.muted}
          musicEnabled={!save.musicMuted}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
        />
      )}

      {/* Active Flight & Combat HUD */}
      {showFlightHud && (
        <AirFlightHud
          hud={hud}
          plane={activePlane}
          map={activeMap}
          lang={lang}
          onPause={handlePause}
          onTouchSteer={(x, y) => engineRef.current?.setTouchSteer(x, y)}
          onTriggerBoost={() => engineRef.current?.triggerBoostAction()}
          onFireMissile={() => engineRef.current?.fireMissileAction()}
          onGrabCargo={() => engineRef.current?.triggerCargoGrabAction()}
          onRiskDecision={(choice) => engineRef.current?.chooseRiskRunDecision(choice)}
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

      {/* 50-Card Ship Parts & Tactical Module Album Modal (No Creature Atlas!) */}
      {cardAlbumOpen && (
        <CardAlbumModal
          save={save}
          lang={lang}
          initialTab={cardAlbumTab}
          adPending={adCapsulePending}
          lastCapsuleDrops={lastCapsuleDrops}
          onClose={() => setCardAlbumOpen(false)}
          onToggleModule={handleToggleModule}
          onCraftCard={handleCraftCard}
          onOpenAdCapsule={handleOpenAdCapsule}
        />
      )}

      {/* Legacy Galactic Creature Atlas Modal */}
      {atlasOpen && (
        <GalacticAtlasModal
          save={save}
          lang={lang}
          onClose={() => setAtlasOpen(false)}
          onDecryptAlien={handleDecryptAlien}
          onEquipCosmetic={handleEquipCosmetic}
        />
      )}

      {/* Pre-Flight Mission Briefing Modal (shown first 3 plays per map in Missions) */}
      {briefingMapId && (
        <MissionBriefingModal
          map={getMapById(briefingMapId)}
          lang={lang}
          seenCount={save.missionBriefingSeen?.[briefingMapId] ?? 0}
          onConfirmLaunch={handleConfirmBriefingLaunch}
          onCancel={() => setBriefingMapId(null)}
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
          save={save}
          wasTestDrivePlaneId={testDrivePlaneId}
          finishInput={lastFinish ?? undefined}
          payout={lastPayout ?? undefined}
          recommendation={crashRecommendation}
          adRewardPending={adRewardPending}
          adActionBusy={adRewardPending || midgamePending}
          rewardDoubled={rewardDoubled}
          extraBonusCard={extraBonusCard}
          riskRescued={riskRescued}
          soundEnabled={!save.muted}
          musicEnabled={!save.musicMuted}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onDoubleRewardAd={handleDoubleRewardAd}
          onEmergencyReviveAd={handleEmergencyReviveAd}
          onRescueRiskHaulAd={handleRescueRiskHaulAd}
          onTestDrivePlane={handleTestDrivePlane}
          onOpenStore={() => setStoreOpen(true)}
          onOpenCardAlbum={() => {
            setModalKind('none');
            setCardAlbumTab('blueprints');
            setCardAlbumOpen(true);
          }}
          onOpenHangarStep={handleOpenHangarStep}
          onResume={handleResume}
          onRetry={launchRaceDirect}
          onReturnHangar={handleReturnHangar}
        />
      )}
    </div>
  );
}

export default App;
