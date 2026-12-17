import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  FastForward,
  Pause,
  Play,
  SkipForward,
} from 'lucide-react';
import { LanguageToggleButton, useLanguage, type LanguageCode } from '../i18n';
import { soundFX } from '../game/sound';

export type CutsceneEffectType =
  | 'ken_burns_zoom'
  | 'entry_shake_purple_glow'
  | 'slow_pan'
  | 'upward_zoom'
  | 'fast_zoom_violet_slash'
  | 'purple_vignette'
  | 'crimson_flash_shake'
  | 'slow_fade_out';

export type CutsceneSpeakerId = 'narrator' | 'kaelth' | 'overlord' | 'lunaria';

export interface CutsceneBeatSpec {
  speakerId: CutsceneSpeakerId;
  speakerTh: string;
  speakerEn: string;
  textTh: string;
  textEn: string;
  /** Minimum display hold after typewriter completes at 1X speed (ms) */
  holdMs1x: number;
}

export interface OpeningSceneSpec {
  id: number;
  imageUrl: string;
  effect: CutsceneEffectType;
  beats: CutsceneBeatSpec[];
}

export const OPENING_STORY_SCENES: OpeningSceneSpec[] = [
  {
    id: 1,
    imageUrl:
      'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/1/file_0000000022f08207a5377e2d05c133d1.png',
    effect: 'ken_burns_zoom',
    beats: [
      {
        speakerId: 'narrator',
        speakerTh: 'ผู้บรรยาย',
        speakerEn: 'Narrator',
        textTh:
          'ปี 2076... โลกที่เคยเปี่ยมไปด้วยแสงสว่างและความสงบสุข ไม่มีใครเลยที่คาดคิดว่าวันพรุ่งนี้จะไม่มาถึง',
        textEn:
          'Year 2076... A world once filled with light and peace. No one ever imagined tomorrow would never come.',
        holdMs1x: 2400,
      },
    ],
  },
  {
    id: 2,
    imageUrl:
      'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/1/file_000000000640821188f2f930b53e7d54.png',
    effect: 'entry_shake_purple_glow',
    beats: [
      {
        speakerId: 'narrator',
        speakerTh: 'ผู้บรรยาย',
        speakerEn: 'Narrator',
        textTh:
          'ท้องฟ้าถูกฉีกขาดออกเป็นเสี่ยงๆ กองทัพนอกมิติร่วงหล่นลงมาพร้อมสงครามล้างเผ่าพันธุ์ ทุกอย่างเกิดขึ้นกะทันหัน... และเกินกว่าจะควบคุม',
        textEn:
          'The sky tore apart. An army from beyond dimensions descended in a war of annihilation. It was sudden... and utterly beyond control.',
        holdMs1x: 2700,
      },
    ],
  },
  {
    id: 3,
    imageUrl:
      'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/1/file_0000000041408207afb9454b431627c0.png',
    effect: 'slow_pan',
    beats: [
      {
        speakerId: 'narrator',
        speakerTh: 'ผู้บรรยาย',
        speakerEn: 'Narrator',
        textTh:
          'ฉันเติบโตมาท่ามกลางยุคสมัยนี้ เฝ้ามองผู้คนล้มตายและเสียงกรีดร้องที่ไม่มีวันจางหาย... วิกฤตครั้งนี้มันหนักหนาเกินกว่าจะแก้ไขได้อีกแล้ว',
        textEn:
          'I grew up in this era, watching people fall to endless screams... This catastrophe was already beyond saving.',
        holdMs1x: 2700,
      },
    ],
  },
  {
    id: 4,
    imageUrl:
      'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/1/file_0000000032348211973c5c501e43b0ac.png',
    effect: 'upward_zoom',
    beats: [
      {
        speakerId: 'narrator',
        speakerTh: 'ผู้บรรยาย',
        speakerEn: 'Narrator',
        textTh:
          'รัฐบาลโลกจัดตั้งกองกำลังต่อต้านครั้งสุดท้าย ซึ่งมีฉันเป็นหนึ่งในนั้น... แต่ความต่างของพลังมันห่างชั้นกันเกินไป สุดท้าย มนุษยชาติก็พ่ายแพ้',
        textEn:
          'The World Government raised a final resistance, and I stood among them... Yet the gap in power was absolute. In the end, humanity fell.',
        holdMs1x: 2800,
      },
    ],
  },
  {
    id: 5,
    imageUrl:
      'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/1/file_00000000d0048207b753fb9c9f53fcaf.png',
    effect: 'fast_zoom_violet_slash',
    beats: [
      {
        speakerId: 'kaelth',
        speakerTh: 'เคลธ์',
        speakerEn: 'Kaelth',
        textTh:
          'ไม่มีอะไรจะเสียอีกแล้ว... ต่อให้ต้องแลกด้วยชีวิต ก็จะลากพวกแกให้ลงนรกไปด้วยกัน!',
        textEn:
          "I have nothing left to lose... Even if it costs my life, I'm dragging you all to hell with me!",
        holdMs1x: 2400,
      },
    ],
  },
  {
    id: 6,
    imageUrl:
      'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/1/file_00000000a2c88211b7490ccf802f5463.png',
    effect: 'purple_vignette',
    beats: [
      {
        speakerId: 'overlord',
        speakerTh: 'ตัวตนปริศนา',
        speakerEn: 'Unknown Overlord',
        textTh:
          'หึ... เจ้าคือคนที่น่าสนใจ จงดิ้นรนกว่านี้ กระหายมากกว่านี้ ข้าจะเฝ้ามองเจ้า... อย่าทำให้ข้าผิดหวังล่ะ เจ้ามนุษย์',
        textEn:
          'Heh... What an intriguing specimen. Struggle harder. Hunger for more. I shall be watching you... Do not disappoint me, human.',
        holdMs1x: 2700,
      },
    ],
  },
  {
    id: 7,
    imageUrl:
      'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/1/file_00000000f8d8821199bfd828d1e94237.png',
    effect: 'crimson_flash_shake',
    beats: [
      {
        speakerId: 'kaelth',
        speakerTh: 'เคลธ์',
        speakerEn: 'Kaelth',
        textTh: 'อึก...!! ม...ไม่... ยังไม่จบ...',
        textEn: 'Ghhk...!! N-no... Not yet...',
        holdMs1x: 1900,
      },
    ],
  },
  {
    id: 8,
    imageUrl:
      'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/1/file_00000000d6f08211afb77f8f51412bd3.png',
    effect: 'slow_fade_out',
    beats: [
      {
        speakerId: 'narrator',
        speakerTh: 'ผู้บรรยาย',
        speakerEn: 'Narrator',
        textTh:
          'และนั่น... คือจุดจบของฉันในโลกใบนั้น... ก่อนที่ทุกอย่างจะเริ่มต้นใหม่อีกครั้ง',
        textEn:
          'And that... was my end in that world... before everything began all over again.',
        holdMs1x: 2500,
      },
    ],
  },
  {
    id: 9,
    imageUrl:
      'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/1/file_00000000e62c8211b9e85a72d5a18ec8.png',
    effect: 'purple_vignette',
    beats: [
      {
        speakerId: 'overlord',
        speakerTh: 'ตัวตนปริศนา',
        speakerEn: 'Unknown Overlord',
        textTh:
          'หึ... เป็นเพียงมนุษย์ธรรมดา แต่กลับดิ้นรนมาได้ไกลถึงเพียงนี้... น่าสนใจ ข้าจะมอบชีวิตที่สองให้เจ้า ส่งเจ้าไปยังดินแดนเหนือจินตนาการที่เจ้าไม่เคยรู้จัก... จงแข็งแกร่งขึ้นซะ แล้วสักวัน ข้าจะเป็นฝ่ายไปหาเจ้าเอง',
        textEn:
          'Heh... A mere mortal, yet you clawed your way this far... How amusing. I shall grant you a second chance—cast into a realm beyond your wildest imagination. Grow stronger... and one day, I will come for you myself.',
        holdMs1x: 3400,
      },
    ],
  },
  {
    id: 10,
    imageUrl:
      'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/1/file_00000000784082118f62ae06b3e1da80.png',
    effect: 'slow_pan',
    beats: [
      {
        speakerId: 'kaelth',
        speakerTh: 'เคลธ์',
        speakerEn: 'Kaelth',
        textTh:
          'อึก... แสงแดด? เสียงลม...? ฉันน่าจะตายไปแล้วนี่นา... หรือว่าตรงหน้าฉันคือ... นางฟ้า?',
        textEn:
          "Ugh... Sunlight? The wind...? I'm supposed to be dead... Wait—is she an angel?",
        holdMs1x: 2400,
      },
    ],
  },
  {
    id: 11,
    imageUrl:
      'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/1/file_0000000097c082119a6c54b5c7501f97.png',
    effect: 'ken_burns_zoom',
    beats: [
      {
        speakerId: 'kaelth',
        speakerTh: 'เคลธ์',
        speakerEn: 'Kaelth',
        textTh:
          'เฮ้ย!! ทำไมแผลที่อกหายไปแล้ว?! นี่ฉันยังไม่ตายเหรอ... มันเกิดบ้าอะไรขึ้นกันแน่?!',
        textEn:
          "W-what?! The wound in my chest is gone?! I'm still alive... What on earth is going on?!",
        holdMs1x: 2400,
      },
      {
        speakerId: 'lunaria',
        speakerTh: 'ลูนาเรีย',
        speakerEn: 'Lunaria',
        textTh:
          'เดี๋ยวก่อน... นายเป็นใครกัน? จู่ๆ ก็มานอนหมดสติอยู่กลางป่าแบบนี้',
        textEn:
          'Hold on... Who are you? Why were you lying unconscious in the middle of the forest?',
        holdMs1x: 2400,
      },
    ],
  },
  {
    id: 12,
    imageUrl:
      'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/1/file_000000006fa48207be679568a02ebe3b.png',
    effect: 'entry_shake_purple_glow',
    beats: [
      {
        speakerId: 'kaelth',
        speakerTh: 'เคลธ์',
        speakerEn: 'Kaelth',
        textTh:
          'เธอนั่นแหละเป็นใคร! เมื่อกี้โลกกำลังจะพินาศอยู่ไม่ใช่หรือไง—',
        textEn:
          "Who are YOU?! Wasn't the world literally being destroyed a second ago—",
        holdMs1x: 2100,
      },
      {
        speakerId: 'lunaria',
        speakerTh: 'ลูนาเรีย',
        speakerEn: 'Lunaria',
        textTh:
          'ชู่ว! ไว้ค่อยคุยกันทีหลัง... ข้างหลังพุ่มไม้นั่น! มีอสูรเงาซุ่มอยู่!',
        textEn:
          'Shh! Questions later... Behind those bushes! A shadow beast is watching us!',
        holdMs1x: 2400,
      },
    ],
  },
  {
    id: 13,
    imageUrl:
      'https://jnjtctxygxjjhcpklzaf.supabase.co/storage/v1/object/public/1/file_000000003a808211961dc4bf4c2173a4.png',
    effect: 'fast_zoom_violet_slash',
    beats: [
      {
        speakerId: 'lunaria',
        speakerTh: 'ลูนาเรีย',
        speakerEn: 'Lunaria',
        textTh:
          'ดูท่าจะหนีไม่พ้นแล้วล่ะ... นายถือดาบเป็นใช่ไหม? ถ้าไม่อยากตายก็ร่วมมือกันก่อน!',
        textEn:
          "Looks like we can't run... You know how to swing that sword, right? If you want to live, fight alongside me!",
        holdMs1x: 2500,
      },
      {
        speakerId: 'kaelth',
        speakerTh: 'เคลธ์',
        speakerEn: 'Kaelth',
        textTh:
          'ถึงจะยังไม่เข้าใจว่าที่นี่คือที่ไหน... แต่ถ้าเป็นการสู้ล่ะก็ ถนัดเลยล่ะ! ลุยกันเถอะ!',
        textEn:
          "I still have no idea where we are... but if it's a fight, I'm ready! Let's do this!",
        holdMs1x: 2500,
      },
    ],
  },
];

interface OpeningStoryCutsceneProps {
  open: boolean;
  onComplete: () => void;
  onLanguagePersist?: (lang: LanguageCode) => void;
}

function getCameraAnimationClass(effect: CutsceneEffectType): string {
  switch (effect) {
    case 'ken_burns_zoom':
      return 'cutscene-ken-burns';
    case 'slow_pan':
      return 'cutscene-slow-pan';
    case 'upward_zoom':
      return 'cutscene-upward-zoom';
    case 'fast_zoom_violet_slash':
      return 'cutscene-fast-zoom';
    case 'entry_shake_purple_glow':
    case 'purple_vignette':
    case 'crimson_flash_shake':
    case 'slow_fade_out':
    default:
      return 'cutscene-gentle-drift';
  }
}

function getSpeakerAccentStyle(speakerId: CutsceneSpeakerId): {
  nameClass: string;
  barClass: string;
} {
  switch (speakerId) {
    case 'kaelth':
      return {
        nameClass: 'text-violet-200',
        barClass: 'from-violet-400 via-indigo-400 to-transparent',
      };
    case 'lunaria':
      return {
        nameClass: 'text-fuchsia-200',
        barClass: 'from-fuchsia-400 via-purple-400 to-transparent',
      };
    case 'overlord':
      return {
        nameClass: 'text-rose-300',
        barClass: 'from-purple-500 via-rose-500 to-transparent',
      };
    case 'narrator':
    default:
      return {
        nameClass: 'text-amber-200',
        barClass: 'from-amber-300 via-amber-400/50 to-transparent',
      };
  }
}

export const OpeningStoryCutscene: React.FC<OpeningStoryCutsceneProps> = ({
  open,
  onComplete,
  onLanguagePersist,
}) => {
  const { lang, setLang, L } = useLanguage();
  const [sceneIndex, setSceneIndex] = useState(0);
  const [beatIndex, setBeatIndex] = useState(0);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [autoPlay, setAutoPlay] = useState(true);
  const [revealedChars, setRevealedChars] = useState(0);
  const [imageErrorMap, setImageErrorMap] = useState<Record<number, boolean>>({});
  const [closingFade, setClosingFade] = useState(false);

  const autoAdvanceTimerRef = useRef<number | null>(null);
  const finishingRef = useRef(false);

  const currentScene = OPENING_STORY_SCENES[sceneIndex] ?? OPENING_STORY_SCENES[0];
  const currentBeat =
    currentScene.beats[beatIndex] ?? currentScene.beats[0];
  const currentText = lang === 'th' ? currentBeat.textTh : currentBeat.textEn;
  const currentSpeaker =
    lang === 'th' ? currentBeat.speakerTh : currentBeat.speakerEn;
  const typingDone = revealedChars >= currentText.length;
  const hasMoreBeatsInScene = beatIndex + 1 < currentScene.beats.length;
  const isFinalBeatOverall =
    sceneIndex + 1 >= OPENING_STORY_SCENES.length && !hasMoreBeatsInScene;

  const clearAutoTimer = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  const finishCutscene = useCallback(() => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    clearAutoTimer();
    setClosingFade(true);
    window.setTimeout(() => {
      onComplete();
    }, 260);
  }, [clearAutoTimer, onComplete]);

  // Reset state whenever opened freshly & preload all 13 Supabase Storage images
  useEffect(() => {
    if (!open) {
      clearAutoTimer();
      return;
    }
    finishingRef.current = false;
    setClosingFade(false);
    setSceneIndex(0);
    setBeatIndex(0);
    setRevealedChars(0);
    setImageErrorMap({});

    const preloaded: HTMLImageElement[] = [];
    for (const scene of OPENING_STORY_SCENES) {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = scene.imageUrl;
      preloaded.push(img);
    }

    return () => {
      clearAutoTimer();
    };
  }, [open, clearAutoTimer]);

  // Advance to next dialogue beat within scene or next scene
  const goToNextBeatOrScene = useCallback(() => {
    if (finishingRef.current) return;
    clearAutoTimer();
    if (beatIndex + 1 < currentScene.beats.length) {
      setBeatIndex((prev) => prev + 1);
      setRevealedChars(0);
      return;
    }
    if (sceneIndex + 1 < OPENING_STORY_SCENES.length) {
      setSceneIndex((prev) => prev + 1);
      setBeatIndex(0);
      setRevealedChars(0);
    } else {
      finishCutscene();
    }
  }, [
    beatIndex,
    clearAutoTimer,
    currentScene.beats.length,
    finishCutscene,
    sceneIndex,
  ]);

  const handlePrimaryTap = useCallback(() => {
    if (!open || finishingRef.current) return;
    if (!typingDone) {
      setRevealedChars(currentText.length);
      return;
    }
    soundFX.playUiClick();
    goToNextBeatOrScene();
  }, [currentText.length, goToNextBeatOrScene, open, typingDone]);

  // Typewriter reveal synced to 1X / 2X speed
  useEffect(() => {
    if (!open) return;
    setRevealedChars(0);
    const charStepMs = speed === 2 ? 14 : 28;
    const intervalId = window.setInterval(() => {
      setRevealedChars((prev) => {
        if (prev >= currentText.length) {
          window.clearInterval(intervalId);
          return prev;
        }
        return prev + 1;
      });
    }, charStepMs);

    return () => window.clearInterval(intervalId);
  }, [open, sceneIndex, beatIndex, lang, speed, currentText]);

  // Pure visual AUTO advance timer after typewriter finishes (no voice narration)
  useEffect(() => {
    clearAutoTimer();
    if (!open || !autoPlay || !typingDone || finishingRef.current) return;

    const scaledHoldMs = Math.max(
      900,
      Math.round(currentBeat.holdMs1x * (speed === 2 ? 0.55 : 1))
    );
    autoAdvanceTimerRef.current = window.setTimeout(() => {
      goToNextBeatOrScene();
    }, scaledHoldMs);

    return () => clearAutoTimer();
  }, [
    autoPlay,
    clearAutoTimer,
    currentBeat.holdMs1x,
    goToNextBeatOrScene,
    open,
    speed,
    typingDone,
  ]);

  // Keyboard support (Space / Enter / ArrowRight -> Advance, Escape -> Skip)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        finishCutscene();
        return;
      }
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        handlePrimaryTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishCutscene, handlePrimaryTap, open]);

  if (!open) return null;

  const speakerStyle = getSpeakerAccentStyle(currentBeat.speakerId);
  const shakeClass =
    currentScene.effect === 'entry_shake_purple_glow'
      ? 'cutscene-shake-subtle'
      : currentScene.effect === 'crimson_flash_shake'
        ? 'cutscene-shake-intense'
        : '';
  const cameraClass = getCameraAnimationClass(currentScene.effect);
  const imageBroken = Boolean(imageErrorMap[currentScene.id]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={L('เนื้อเรื่องเปิดเกม PIXEL SHOWDOWN', 'PIXEL SHOWDOWN Opening Story')}
      className={`fixed inset-0 z-[120] flex h-dvh w-screen flex-col justify-between overflow-hidden bg-[#05040a] select-none transition-opacity duration-300 ${
        closingFade ? 'opacity-0' : 'opacity-100'
      }`}
      onClick={handlePrimaryTap}
    >
      {/* ==================== FULLSCREEN SCENE STAGE WITH CAMERA & SHAKE ==================== */}
      <div
        key={`stage-${currentScene.id}`}
        className={`cutscene-scene-enter pointer-events-none absolute inset-0 overflow-hidden ${shakeClass}`}
      >
        {/* Styled fallback backdrop behind artwork */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#120b24] via-[#1c1033] to-[#07050f]"
        />

        {!imageBroken && (
          <img
            src={currentScene.imageUrl}
            alt={`${currentSpeaker} — ${L('ฉากที่', 'Scene')} ${currentScene.id}`}
            referrerPolicy="no-referrer"
            onError={() => {
              setImageErrorMap((prev) => ({ ...prev, [currentScene.id]: true }));
            }}
            className={`h-full w-full object-cover ${cameraClass}`}
          />
        )}

        {/* Scene 2 & 12: Dark-purple sky / ambush glow */}
        {currentScene.effect === 'entry_shake_purple_glow' && (
          <div
            aria-hidden="true"
            className="cutscene-purple-vignette absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 90% 55% at 50% 8%, rgba(147, 51, 234, 0.42) 0%, rgba(88, 28, 135, 0.24) 45%, rgba(0, 0, 0, 0) 80%)',
            }}
          />
        )}

        {/* Scene 5 & 13: Violet slash flash */}
        {currentScene.effect === 'fast_zoom_violet_slash' && (
          <>
            <div
              aria-hidden="true"
              className="cutscene-violet-slash absolute top-1/2 -left-[15%] h-14 w-[130%] -translate-y-1/2 bg-gradient-to-r from-transparent via-violet-300/90 to-transparent blur-[2px]"
              style={{
                boxShadow:
                  '0 0 38px rgba(167, 139, 250, 0.95), 0 0 80px rgba(139, 92, 246, 0.75)',
              }}
            />
            <div
              aria-hidden="true"
              className="cutscene-violet-slash absolute top-1/2 -left-[15%] h-3 w-[130%] -translate-y-1/2 bg-gradient-to-r from-transparent via-white to-transparent"
            />
          </>
        )}

        {/* Scene 6 & 9: Dark purple vignette glow around screen edges */}
        {currentScene.effect === 'purple_vignette' && (
          <div
            aria-hidden="true"
            className="cutscene-purple-vignette absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, rgba(0, 0, 0, 0) 36%, rgba(88, 28, 135, 0.48) 76%, rgba(28, 7, 51, 0.88) 100%)',
              boxShadow: 'inset 0 0 90px rgba(147, 51, 234, 0.55)',
            }}
          />
        )}

        {/* Scene 7: Heavy crimson screen flash on entry */}
        {currentScene.effect === 'crimson_flash_shake' && (
          <div
            aria-hidden="true"
            className="cutscene-crimson-flash absolute inset-0 bg-gradient-to-b from-rose-600/80 via-red-700/65 to-black/60"
          />
        )}

        {/* Scene 8: Slow fade-out toward scene end */}
        {currentScene.effect === 'slow_fade_out' && (
          <div
            aria-hidden="true"
            className="cutscene-fade-out-black absolute inset-0 bg-[#040308]"
          />
        )}

        {/* Measured top & bottom scrims for WCAG AA subtitle & control contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/78 via-black/32 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-black/94 via-black/62 to-transparent"
        />
      </div>

      {/* ==================== TOP CONTROL BAR: SCENE COUNTER + LANG / SPEED / AUTO / SKIP ==================== */}
      <header
        onClick={(e) => e.stopPropagation()}
        className="safe-landscape-pad relative z-20 flex w-full items-center justify-between gap-2 px-3 pt-2.5 sm:px-6 sm:pt-4"
      >
        {/* Left: Scene Index + Segmented Progress Line */}
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="font-mono text-xs font-bold tracking-wider text-amber-100/95 tabular-nums whitespace-nowrap drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
            {String(currentScene.id).padStart(2, '0')} / {String(OPENING_STORY_SCENES.length).padStart(2, '0')}
          </span>
          <div
            aria-label={L('ความคืบหน้าเนื้อเรื่อง', 'Story progress')}
            className="hidden items-center gap-1 md:flex"
          >
            {OPENING_STORY_SCENES.map((s, idx) => (
              <span
                key={s.id}
                className={`h-1 rounded-full transition-all duration-300 ${
                  idx < sceneIndex
                    ? 'w-3 bg-amber-300/90'
                    : idx === sceneIndex
                      ? 'w-5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)]'
                      : 'w-2 bg-white/25'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Right: Single-line Interactive Controls (No Voice Toggle) */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          <LanguageToggleButton
            size="sm"
            onChange={(nextLang) => {
              setLang(nextLang);
              onLanguagePersist?.(nextLang);
            }}
          />

          {/* 1X / 2X Speed Toggle */}
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setSpeed((prev) => (prev === 1 ? 2 : 1));
            }}
            aria-label={L('สลับความเร็วเนื้อเรื่อง 1X / 2X', 'Toggle cutscene speed 1X / 2X')}
            className={`flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-xs font-black tabular-nums whitespace-nowrap shrink-0 transition sm:min-h-[40px] ${
              speed === 2
                ? 'border-amber-300/80 bg-amber-500/25 text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                : 'border-white/20 bg-black/55 text-slate-100 hover:border-white/40 hover:bg-black/75'
            } backdrop-blur-md`}
          >
            <FastForward className="h-3.5 w-3.5 shrink-0" />
            <span>{speed}X</span>
          </button>

          {/* AUTO Mode Toggle */}
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setAutoPlay((prev) => !prev);
            }}
            aria-pressed={autoPlay}
            aria-label={L('เปิดหรือปิดเล่นเนื้อเรื่องอัตโนมัติ', 'Toggle Auto advance')}
            className={`flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-xs font-extrabold whitespace-nowrap shrink-0 transition sm:min-h-[40px] ${
              autoPlay
                ? 'border-emerald-400/75 bg-emerald-500/25 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.28)]'
                : 'border-white/20 bg-black/55 text-slate-300 hover:border-white/40 hover:text-white'
            } backdrop-blur-md`}
          >
            {autoPlay ? (
              <Pause className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Play className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>AUTO</span>
          </button>

          {/* SKIP Button */}
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              finishCutscene();
            }}
            aria-label={L('ข้ามเนื้อเรื่องเปิดเกม', 'Skip opening story')}
            className="flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-amber-300/55 bg-black/65 px-3 py-1.5 text-xs font-extrabold tracking-wide text-amber-100 whitespace-nowrap shrink-0 backdrop-blur-md transition hover:border-amber-200 hover:bg-amber-500/20 sm:min-h-[40px]"
          >
            <span>{L('ข้าม', 'SKIP')}</span>
            <SkipForward className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
      </header>

      {/* ==================== BOTTOM CINEMATIC SUBTITLE & DIALOGUE BOX ==================== */}
      <footer className="safe-landscape-pad relative z-20 mx-auto w-full max-w-4xl px-3 pb-3 sm:px-6 sm:pb-6">
        <div className="rounded-xl border border-white/15 bg-[#0a0814]/84 px-4 py-3 shadow-[0_18px_48px_rgba(0,0,0,0.85)] backdrop-blur-md sm:px-6 sm:py-4">
          {/* Speaker Header + Hairline */}
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`font-display text-sm font-black tracking-wide whitespace-nowrap sm:text-base ${speakerStyle.nameClass}`}
              >
                {currentSpeaker}
              </span>
              <span
                aria-hidden="true"
                className={`h-px w-12 bg-gradient-to-r sm:w-20 ${speakerStyle.barClass}`}
              />
            </div>
            <span className="font-mono text-[10.5px] font-semibold text-slate-400 tabular-nums whitespace-nowrap">
              {L(`บทนำ · ฉาก ${currentScene.id}`, `Prologue · Scene ${currentScene.id}`)}
              {currentScene.beats.length > 1
                ? ` (${beatIndex + 1}/${currentScene.beats.length})`
                : ''}
            </span>
          </div>

          {/* Typewriter Dialogue Text */}
          <p className="min-h-[3.1rem] text-[14.5px] leading-relaxed font-medium text-slate-100 sm:min-h-[3.6rem] sm:text-[17px]">
            {currentText.slice(0, revealedChars)}
            {!typingDone && (
              <span
                aria-hidden="true"
                className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-amber-300 align-middle"
              />
            )}
          </p>

          {/* Bottom Interactive Continue Prompt */}
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-2 text-[11px] font-semibold">
            <span className="text-slate-400">
              {typingDone
                ? autoPlay
                  ? L('กำลังดำเนินเนื้อเรื่องอัตโนมัติ... (แตะเพื่อไปต่อทันที)', 'Auto-playing... (Tap to advance)')
                  : L('แตะหน้าจอเพื่อดำเนินเรื่องต่อ', 'Tap anywhere to continue')
                : L('แตะหน้าจอเพื่อแสดงข้อความทั้งหมด', 'Tap anywhere to reveal full text')}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-200 whitespace-nowrap shrink-0">
              <span>
                {isFinalBeatOverall
                  ? L('เข้าสู่สนามรบ', 'Enter Battlefield')
                  : L('ถัดไป', 'Next')}
              </span>
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
