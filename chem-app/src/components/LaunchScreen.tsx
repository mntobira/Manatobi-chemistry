import { useCallback, useEffect, useRef, useState } from 'react';
import { AlphaCinematicClip, ALPHA_CINEMATIC_CLIPS, FULLFRAME_CINEMATIC_MOVIES, type AlphaClipSpec } from './AlphaCinematicClip';
import { TitleBgmMuteButton, TITLE_SCREEN_BGM_SRC, useLaunchTitleBgm } from './TitleBgmControl';
import { ArrowRight, BookHeart, FlaskConical, PenLine, Repeat2, Swords } from 'lucide-react';
import { PhilosophyPage } from './PhilosophyPage';
import { useGrowthProgress } from '../hooks/useGrowthProgress';
import { equippedAccessory, equippedPoseSrc } from '../battle/core/growth';
import { TobiraAccessories } from '../battle/ui/TobiraAccessories';
import { auth, FIREBASE_CONFIGURED } from '../firebase';
import './launch-screen.css';
import { fadeOutLaunchSfx, launchCueSchedule, playLaunchSfx, preloadLaunchSfx, type LaunchSfx } from '../battle/audio/launchSfx';
import { resumeSharedAudio } from '../battle/audio/sharedAudioContext';
import { readAudioPreferences } from '../battle/audio/audioPreferences';

const CHEM_DISCLAIMER = '大学入学共通テスト・国公立二次対策向けの独自制作問題・図版・暗記帳を収録しています（特定の試験実施団体の公式問題ではありません）。';

/**
 * タイトル画面（2026-11-15 英検版：モンスト風フル画面オープニングムービー ＋ ①高精度切り抜きとびら君登場演出）。
 *
 * 起動の流れ:
 *   1. gate = 'emblem' : マナトビ起動エンブレム（白→フェードイン→保持→フェードアウト）
 *   2. gate = 'op'     : エンブレムがフェードアウトした直後、画面向き・幅に応じて
 *                        ・横向き／PC（orientation: landscape かつ min-width: 768px）＝ ② title_op_landscape.mp4（15秒フル画面）
 *                        ・縦向き／スマホ（それ以外）＝ ③ title_op_portrait.mp4（15秒フル画面）
 *                        を切り抜かず星空・水面反射そのまま再生。画面タップまたは「スキップ」でいつでも即スキップ可能。
 *   3. gate = 'title'  : OP終了（またはスキップ）で既存のタイトル画面へ遷移し、
 *                        とびら君ステージの位置で高精度切り抜きした ①（battle_countdown）のジャンプ登場演出を再生 →
 *                        そのままタイトル画面のとびら君待機ポーズへシームレスに移行する。
 */
type Phase = 'intro' | 'crossfade' | 'done';
type Gate = 'emblem' | 'op' | 'title' | 'philosophy';

const LANDSCAPE_QUERY = '(orientation: landscape) and (min-width: 768px)';
const BASIC_POSE = '/mascots/basic.webp';
const TITLE_TOBIRA_CLIP: AlphaClipSpec = {
  ...ALPHA_CINEMATIC_CLIPS.battleCountdown,
  webm: '/cinematics/title_tobira.webm',
  sbsMp4: '/cinematics/title_tobira-sbs.mp4',
  poster: '/cinematics/title_tobira-poster.webp',
  endPlate: '/cinematics/title_tobira-landed.webp',
  width: 420,
  height: 736,
  durationSec: 5.16,
};

function useLandscapeTitle(): boolean {
  const [isLandscape, setIsLandscape] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia(LANDSCAPE_QUERY).matches;
  });
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(LANDSCAPE_QUERY);
    const onChange = () => setIsLandscape(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return isLandscape;
}

export function LaunchScreen({ onStart, bgmEnabled, onBgmToggle, finishingBgm, onBgmFinished }: {
  /** 2026-10-19 ゲスト入口は廃止（ログイン必須）。未ログインなら次にログイン画面が出る */
  onStart: (finishBgm: boolean) => void;
  bgmEnabled: boolean;
  onBgmToggle: (enabled: boolean) => void;
  finishingBgm: boolean;
  onBgmFinished: () => void;
}) {
  const { progress } = useGrowthProgress();
  const isLandscape = useLandscapeTitle();
  const opMovie = isLandscape ? FULLFRAME_CINEMATIC_MOVIES.titleOpLandscape : FULLFRAME_CINEMATIC_MOVIES.titleOpPortrait;

  const [phase, setPhase] = useState<Phase>('intro');
  const [gate, setGate] = useState<Gate>('emblem');
  const [emblemPhase, setEmblemPhase] = useState<'in' | 'hold' | 'out'>('in');
  const [opFadingOut, setOpFadingOut] = useState(false);

  const {
    audioRef: titleBgmRef,
    needsSoundGesture,
    startBgmFromBeginning,
    toggleMute: toggleTitleBgm,
    stopTitleBgm,
  } = useLaunchTitleBgm(gate === 'op' || gate === 'title', gate === 'op', !bgmEnabled);
  const toggleBgm = () => {
    toggleTitleBgm(bgmEnabled);
    onBgmToggle(!bgmEnabled);
    if (!bgmEnabled && needsSoundGesture && opVideoRef.current?.paused) {
      try { opVideoRef.current.currentTime = 0; } catch { /* ignore */ }
      void opVideoRef.current.play().catch(() => finishOpToTitle());
    }
  };

  const sfxTimers = useRef<number[]>([]);
  const opDoneRef = useRef(false);
  const opVideoRef = useRef<HTMLVideoElement>(null);

  const cue = (name: LaunchSfx) => {
    const settings = readAudioPreferences();
    if (settings.bgm) playLaunchSfx(name, settings.volume);
  };
  const clearSfxTimers = () => { sfxTimers.current.forEach(t => window.clearTimeout(t)); sfxTimers.current = []; };

  const advancePastEmblem = () => {
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setGate(g => (g === 'emblem' ? (reduce || saveData ? 'title' : 'op') : g));
  };

  useEffect(() => {
    if (gate !== 'emblem') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const at = reduced ? { hold: 0, out: 900, next: 1100 } : { hold: 700, out: 2500, next: 3400 };
    let alive = true;
    const visualTimers: number[] = [];
    void preloadLaunchSfx().then(() => {
      if (!alive) return;
      resumeSharedAudio();
      const t0 = performance.now();
      visualTimers.push(
        window.setTimeout(() => setEmblemPhase(p => (p === 'in' ? 'hold' : p)), at.hold),
        window.setTimeout(() => setEmblemPhase('out'), at.out),
        window.setTimeout(advancePastEmblem, at.next),
      );
      for (const c of launchCueSchedule(at.next)) {
        if (c.name === 'title_bloom') continue;
        const wait = c.at - (performance.now() - t0);
        if (wait < -500) continue;
        sfxTimers.current.push(window.setTimeout(() => cue(c.name), Math.max(0, wait)));
      }
    });
    return () => { alive = false; visualTimers.forEach(t => window.clearTimeout(t)); clearSfxTimers(); };
  }, [gate]);

  const finishOpToTitle = useCallback(() => {
    if (opDoneRef.current) return;
    opDoneRef.current = true;
    opVideoRef.current?.pause();
    setOpFadingOut(true);
    window.setTimeout(() => {
      setGate(g => (g === 'op' ? 'title' : g));
    }, 320);
  }, []);

  const startSyncedOpFromGesture = useCallback(() => {
    resumeSharedAudio();
    const video = opVideoRef.current;
    if (video) { try { video.currentTime = 0; } catch { /* ignore */ } }
    void startBgmFromBeginning();
    if (video) video.play().catch(() => finishOpToTitle());
  }, [finishOpToTitle, startBgmFromBeginning]);

  useEffect(() => {
    if (gate !== 'op' || opDoneRef.current) return;
    setOpFadingOut(false);
    const el = opVideoRef.current;
    if (!el) { finishOpToTitle(); return; }
    let disposed = false;
    let started = false;
    let loadWatchdog = 0;
    let maxWatchdog = 0;
    const clearWatchdogs = () => {
      if (loadWatchdog) window.clearTimeout(loadWatchdog);
      if (maxWatchdog) window.clearTimeout(maxWatchdog);
      loadWatchdog = 0; maxWatchdog = 0;
    };
    const onPlay = () => {
      started = true;
      if (loadWatchdog) { window.clearTimeout(loadWatchdog); loadWatchdog = 0; }
      if (!maxWatchdog) maxWatchdog = window.setTimeout(() => { if (!disposed) finishOpToTitle(); }, Math.ceil(opMovie.durationSec * 1000) + 2500);
    };
    el.addEventListener('playing', onPlay);
    try { el.currentTime = 0; } catch { /* ignore */ }
    void startBgmFromBeginning().then(status => {
      if (disposed) return;
      const headless = typeof navigator !== 'undefined' && navigator.webdriver === true;
      if (status === 'blocked' && !headless) {
        el.pause();
        try { el.currentTime = 0; } catch { /* ignore */ }
        return;
      }
      try { el.currentTime = 0; } catch { /* ignore */ }
      loadWatchdog = window.setTimeout(() => { if (!disposed && !started) finishOpToTitle(); }, 4500);
      maxWatchdog = window.setTimeout(() => { if (!disposed) finishOpToTitle(); }, Math.ceil(opMovie.durationSec * 1000) + 2500);
      el.play().catch(() => { if (!disposed) finishOpToTitle(); });
    });
    return () => { disposed = true; el.removeEventListener('playing', onPlay); clearWatchdogs(); el.pause(); };
  }, [finishOpToTitle, gate, opMovie.mp4, opMovie.durationSec, startBgmFromBeginning]);

  useEffect(() => {
    if (gate === 'philosophy') {
      fadeOutLaunchSfx();
      stopTitleBgm();
    }
  }, [gate]);
  useEffect(() => () => {
    fadeOutLaunchSfx();
    stopTitleBgm();
  }, []);

  const played = useRef(false);
  const [landedReady, setLandedReady] = useState(false);
  const [clipPlayed, setClipPlayed] = useState<boolean | null>(null);
  const poseSrc = progress ? equippedPoseSrc(progress) : BASIC_POSE;
  const hasAccessories = Boolean(
    progress && (['hat', 'glasses', 'cheek', 'aura'] as const).some(slot => equippedAccessory(progress, slot)),
  );
  const defaultPose = poseSrc === BASIC_POSE && !hasAccessories;
  const videoStays = defaultPose && clipPlayed !== false;
  const useCinematicIdle = defaultPose && clipPlayed === false && landedReady;

  useEffect(() => {
    if (phase !== 'crossfade') return;
    const t = setTimeout(() => setPhase('done'), 380);
    return () => clearTimeout(t);
  }, [phase]);

  const finishIntro = () => {
    const next = !useCinematicIdle && played.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'crossfade' : 'done';
    setPhase(p => (p === 'intro' ? next : p));
  };

  useEffect(() => {
    if (gate !== 'title' || finishingBgm) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      const t = e.target as HTMLElement | null;
      if (t && t.closest('button, a, input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      enter();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const enter = () => {
    fadeOutLaunchSfx();
    const audio = titleBgmRef.current;
    // すでに鳴っている一周の残りだけを引き継ぐ。新しい周回や自動再生は始めない。
    const finishBgm = Boolean(bgmEnabled && audio && !audio.paused && audio.currentTime > 0 && Number.isFinite(audio.duration));
    if (!finishBgm) stopTitleBgm();
    onStart(finishBgm);
  };

  useEffect(() => {
    if (!finishingBgm) return;
    // バックグラウンドや音源読み込みの中断で、ホームBGMの開始を待ち続けない。
    const releaseWhenHidden = () => { if (document.hidden) onBgmFinished(); };
    document.addEventListener('visibilitychange', releaseWhenHidden);
    const timer = window.setTimeout(onBgmFinished, 15_000);
    return () => {
      document.removeEventListener('visibilitychange', releaseWhenHidden);
      window.clearTimeout(timer);
    };
  }, [finishingBgm, onBgmFinished]);

  return (
    <>
      <audio ref={titleBgmRef} src={TITLE_SCREEN_BGM_SRC} loop={!finishingBgm} preload="auto" playsInline data-title-screen-bgm="" onEnded={finishingBgm ? onBgmFinished : undefined} onError={finishingBgm ? onBgmFinished : undefined} />
      {finishingBgm ? null : gate === 'emblem' ? (
        <main className="launch-emblem" data-phase={emblemPhase} aria-label={`マナトビ 起動エンブレム。${CHEM_DISCLAIMER}`}><div className="launch-emblem-inner"><img className="launch-emblem-applogo" src="/brand/app-icon-logo.webp" alt="マナトビ" width={640} height={640}/><h1>実験も、計算も、<br/>競って、<em>これ1本</em>で。</h1></div><p className="launch-emblem-disclaimer">{CHEM_DISCLAIMER}</p></main>
      ) : gate === 'op' ? (
        <main
          className={`launch-op-stage ${opFadingOut ? 'is-fading-out' : ''}`}
          data-launch-op
          data-orientation={isLandscape ? 'landscape' : 'portrait'}
          aria-label={needsSoundGesture ? "マナトビ オープニングムービー（タップして最初から再生）" : "マナトビ オープニングムービー（タップでスキップ）"}
          onClick={needsSoundGesture ? startSyncedOpFromGesture : finishOpToTitle}
        >
          <video
            key={opMovie.mp4}
            ref={opVideoRef}
            className="launch-op-video"
            src={opMovie.mp4}
            poster={opMovie.poster}
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            onEnded={finishOpToTitle}
            onError={finishOpToTitle}
          />
          <div className="launch-op-hud" onClick={e => e.stopPropagation()}>
            <TitleBgmMuteButton muted={!bgmEnabled} onToggle={toggleBgm} />
          </div>
          {needsSoundGesture && (
            <button type="button" className="launch-op-sound-start" onClick={e => { e.stopPropagation(); startSyncedOpFromGesture(); }}>
              <span aria-hidden="true">▶</span><span>タップして音ありで再生</span>
            </button>
          )}
          <div className="launch-op-bottom">
            <img className="launch-op-brand" src="/brand/manatobi-logo.webp" width={1008} height={321} alt="マナトビ" draggable={false} />
            <button
              type="button"
              className="launch-op-skip"
              onClick={e => { e.stopPropagation(); finishOpToTitle(); }}
            >
              タップしてスキップ
            </button>
          </div>
        </main>
      ) : gate === 'philosophy' ? (
        <PhilosophyPage onBack={() => setGate('title')} />
      ) : (
        <main className="launch-screen" aria-label="マナトビ タイトル画面" data-launch-screen data-orientation={isLandscape ? 'landscape' : 'portrait'}>
          <div className="launch-atmos" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /></div>
          <TitleBgmMuteButton muted={!bgmEnabled} onToggle={toggleBgm} />
          <div className="launch-content">
            <h1 className="launch-brand"><img src="/brand/manatobi-logo.webp" width={1008} height={321} alt="マナトビ" fetchPriority="high" /></h1>
            <div className="launch-stage" data-phase={phase} aria-label="とびら君の登場演出">
              <div className="launch-box">
                <div className="launch-scene" aria-hidden="true">
                  <img className="launch-plate" src="/cinematics/title-plate.webp" alt="" width={720} height={720} draggable={false} />
                  <div className="launch-ground" />
                  <div className="launch-sparkles"><i /><i /><i /><i /><i /><i /></div>
                  {!videoStays && !useCinematicIdle && (
                    <div className="launch-arrival is-idle">
                      <div className="launch-gait">
                        <img className="launch-equipped-pose" src={poseSrc} alt="" draggable={false} />
                        {progress && <TobiraAccessories progress={progress} align="bottom" />}
                      </div>
                    </div>
                  )}
                </div>
                {defaultPose && clipPlayed === false && (
                  <div className="launch-tobira-framing launch-cinematic-idle" data-visible={phase === 'done' && useCinematicIdle} aria-hidden="true">
                    <div className="launch-idle-actor">
                      <img src={TITLE_TOBIRA_CLIP.endPlate} alt="" draggable={false} onLoad={() => setLandedReady(true)} onError={() => setLandedReady(false)} />
                      <img className="launch-idle-blink" src="/cinematics/title_tobira-blink.webp" alt="" draggable={false} />
                    </div>
                  </div>
                )}
                {(phase !== 'done' || videoStays) && (
                  <div className="launch-tobira-cutout-wrap" inert={phase === 'crossfade'}>
                    <AlphaCinematicClip
                      clip={TITLE_TOBIRA_CLIP}
                      className="launch-tobira-framing launch-tobira-cutout"
                      keepLastFrame
                      eager
                      skippable
                      fadeInMs={280}
                      label="とびら君の登場動画"
                      onActiveChange={active => { if (active) played.current = true; }}
                      onComplete={didPlay => { setClipPlayed(didPlay); finishIntro(); }}
                    />
                  </div>
                )}
              </div>
              <ul className="launch-floaters" aria-label="できること">
                <li data-float="practice"><span className="launch-fl-ico"><PenLine size={18} aria-hidden="true" /></span><span className="launch-fl-txt"><b>共通テスト演習</b><small>図表・計算・実験問題を本番形式で</small></span></li>
                <li data-float="courses"><span className="launch-fl-ico"><FlaskConical size={18} aria-hidden="true" /></span><span className="launch-fl-txt"><b>化学基礎・化学</b><small>正誤・モル計算・構造決定まで</small></span></li>
                <li data-float="review"><span className="launch-fl-ico"><Repeat2 size={18} aria-hidden="true" /></span><span className="launch-fl-txt"><b>弱点復習</b><small>誤答の根拠と反応式を定着</small></span></li>
                <li data-float="battle"><span className="launch-fl-ico"><Swords size={18} aria-hidden="true" /></span><span className="launch-fl-txt"><b>オンライン対戦</b><small>友だち・全国・AI と4択勝負</small></span></li>
              </ul>
            </div>
            <p className="launch-eyebrow">共通テスト 化学基礎・化学</p>
            <p className="launch-copy">実験も、計算も、<br className="launch-copy-break" />競って、<em>これ1本</em>で。</p>
            <p className="launch-lead">共通テスト『化学基礎』『化学』の正誤・モル計算・実験グラフ・構造決定を徹底演習。<br />通し模試・反応式暗記帳・復習ノートも、ひとつのアプリで。</p>
            <div className="launch-actions">
              <p className="launch-countdown-mini"><FlaskConical size={16} aria-hidden="true" />共通テスト対応 <strong>化学基礎・化学</strong></p>
              <button type="button" className="launch-start mt-btn mt-btn-accent" onClick={() => { fadeOutLaunchSfx(); enter(); }}><FlaskConical size={20} aria-hidden="true" />はじめる<ArrowRight size={20} aria-hidden="true" /></button>
              <p className="launch-note">{auth.currentUser ? '学習のつづきから始まります' : FIREBASE_CONFIGURED ? 'ログインして記録を同期、または端末で練習できます' : 'この端末に記録を保存して練習できます'}</p>
              <button type="button" className="launch-philosophy" data-open-philosophy onClick={() => setGate('philosophy')}><BookHeart size={16} aria-hidden="true" />学びの扉 ～私達に出来ることを～</button>
              <p className="launch-kbd" aria-hidden="true"><kbd>Enter</kbd> ではじめる</p>
            </div>
          </div>
        </main>
      )}
    </>
  );
}
