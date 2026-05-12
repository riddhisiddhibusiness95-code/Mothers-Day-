import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Download, Gift, Heart, Sparkles, Image as ImageIcon } from 'lucide-react';
import FallingPetals from './animations/FallingPetals';
import FloatingParticles from './animations/FloatingParticles';
import HeartParticles from './animations/HeartParticles';
import ConfettiCelebration from './animations/ConfettiCelebration';
import PhotoModal from './PhotoModal';

import { useCard } from '../context/CardContext';
import { createShareUrl } from '../utils/share';
import { DEFAULT_LETTER_STYLE, getLetterStyle, loadLetterStyleFont } from '../utils/letterStyles';
import { withTimeout } from '../utils/async';
import { cleanupExportMarkers, exportGiftPageAsPng } from '../utils/giftExport';

const ASYNC_TIMEOUT_MS = 45000;

const imageFallbackSrc =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="900" height="1100" viewBox="0 0 900 1100">
      <defs>
        <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
          <stop stop-color="#ffe4e6"/>
          <stop offset="1" stop-color="#fb7185"/>
        </linearGradient>
        <radialGradient id="r" cx="35%" cy="25%" r="65%">
          <stop stop-color="rgba(255,255,255,0.78)"/>
          <stop offset="1" stop-color="rgba(255,255,255,0)"/>
        </radialGradient>
      </defs>
      <rect width="900" height="1100" fill="url(#g)"/>
      <rect width="900" height="1100" fill="url(#r)"/>
      <path d="M450 705c-116-82-194-150-194-249 0-75 56-128 126-128 38 0 68 18 68 18s30-18 68-18c70 0 126 53 126 128 0 99-78 167-194 249z" fill="rgba(255,255,255,0.78)"/>
      <text x="450" y="890" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="42" font-weight="800" fill="rgba(63,23,40,0.78)">Beautiful memory</text>
    </svg>
  `);

const handleImageError = (event) => {
  console.error('[Image] Failed to load image, using fallback placeholder:', event.currentTarget.src);
  event.currentTarget.src = imageFallbackSrc;
};

export default function LandingPage({ isPreviewMode, isViewMode, onOpenBuilder }) {
  const { state, createGiftId } = useCard();
  const [activePhoto, setActivePhoto] = useState(null);
  const [typedText, setTypedText] = useState('');
  const [surpriseNote, setSurpriseNote] = useState('');
  const [giftOpened, setGiftOpened] = useState(false);
  const [toast, setToast] = useState(null);
  const [isSharing, setIsSharing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const toastTimeoutRef = useRef(null);
  const surpriseTimeoutRef = useRef(null);
  const shareInFlightRef = useRef(false);
  const downloadInFlightRef = useRef(false);
  
  const bouquetRef = useRef(null);
  const ribbonRef = useRef(null);
  const [showSurprise, setShowSurprise] = useState(false);
  
  const flowersRef = useRef(null);
  const memoryRef = useRef(null);
  const letterRef = useRef(null);
  const finalRef = useRef(null);
  const selectedLetterStyle = getLetterStyle(state.letterStyle || DEFAULT_LETTER_STYLE);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  const revealNote = (message) => {
    setSurpriseNote(message);
    window.clearTimeout(surpriseTimeoutRef.current);
    surpriseTimeoutRef.current = window.setTimeout(() => setSurpriseNote(''), 2400);
  };

  const scrollToSection = (ref) => {
    if (ref && ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    return () => {
      window.clearTimeout(toastTimeoutRef.current);
      window.clearTimeout(surpriseTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    loadLetterStyleFont(state.letterStyle || DEFAULT_LETTER_STYLE);
  }, [state.letterStyle]);

  useEffect(() => {
    const letter = state.letterText || '';
    if (!letter) return;
    let index = 0;
    let intervalId = null;
    
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && typedText.length === 0) {
          intervalId = window.setInterval(() => {
            setTypedText((prev) => prev + letter[index]);
            index += 1;
            if (index >= letter.length) {
              window.clearInterval(intervalId);
            }
          }, 35);
        }
      },
      { threshold: 0.5 }
    );
    
    if (letterRef.current) {
      observer.observe(letterRef.current);
    }
    
    return () => {
      observer.disconnect();
      window.clearInterval(intervalId);
    };
  }, [state.letterText, typedText.length]);

  const shareWithMom = async () => {
    if (shareInFlightRef.current) {
      console.warn('[ShareWithMom] Duplicate share click ignored while flow is active.');
      return;
    }

    shareInFlightRef.current = true;
    setIsSharing(true);
    try {
      console.log('[ShareWithMom] Starting share flow...');
      const currentGiftUrl = window.location.pathname.startsWith('/gift/') ? window.location.href : '';
      let giftLink = currentGiftUrl;
      
      if (!giftLink) {
        console.log('[ShareWithMom] No current gift URL, generating new link...');
        showToast('Generating link...', 'success');
        const id = await withTimeout(createGiftId(), ASYNC_TIMEOUT_MS, 'Share link generation');
        giftLink = createShareUrl(id);
        console.log(`[ShareWithMom] Generated gift link: ${giftLink}`);
      }

      // Try native share API first
      if (navigator.share) {
        console.log('[ShareWithMom] Using navigator.share API');
        try {
          await navigator.share({
            title: 'Mother\'s Day Surprise 💖',
            text: 'I made a special Mother\'s Day surprise for you!',
            url: giftLink
          });
          console.log('[ShareWithMom] Share via native API succeeded');
          showToast('💝 Shared successfully!');
          return;
        } catch (shareErr) {
          if (shareErr.name !== 'AbortError') {
            console.error('[ShareWithMom] Native share failed:', shareErr);
          }
        }
      }

      console.log('[ShareWithMom] Falling back to clipboard copy');
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(giftLink);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = giftLink;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.top = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        const copiedFallback = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (!copiedFallback) throw new Error('Clipboard fallback failed');
      }
      console.log(`[ShareWithMom] Link copied to clipboard: ${giftLink}`);
      showToast('Link copied successfully 💖');
    } catch (err) {
      console.error('[ShareWithMom] Error during share:', err);
      showToast('Failed to share gift', 'error');
    } finally {
      shareInFlightRef.current = false;
      setIsSharing(false);
      console.log('[ShareWithMom] Share flow finalized');
    }
  };

  const downloadMemory = async () => {
    let exportHide = null;
    if (downloadInFlightRef.current) {
      console.warn('[Download] Duplicate download click ignored while export is active.');
      return;
    }

    downloadInFlightRef.current = true;
    setIsDownloading(true);
    try {
      console.log('[Download] Starting gift card export...');
      showToast('Download started. Preparing your beautiful memory...', 'success');
      
      const element = document.getElementById('capture-area');
      if (!element) throw new Error('Capture area not found');

      exportHide = document.getElementById('export-hide-section');
      if (exportHide) exportHide.style.display = 'none';

      await exportGiftPageAsPng(element);
      
      console.log('[Download] Download complete');
      showToast('Download completed successfully 💝', 'success');
    } catch (err) {
      console.error('[Download] Failed to generate image:', err);
      showToast('Failed to download image', 'error');
    } finally {
      if (exportHide) exportHide.style.display = '';
      cleanupExportMarkers();
      downloadInFlightRef.current = false;
      setIsDownloading(false);
      console.log('[Download] Download flow finalized');
    }
  };

  const sceneButton = (label, action, extra = null) => (
    <button
      type="button"
      onClick={action}
      className="premium-button click-safe inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 px-8 py-4 text-base font-bold text-white shadow-[0_18px_60px_rgba(244,63,94,0.28)] transition-transform hover:scale-[1.03] active:scale-95 sm:px-10 sm:text-lg z-50 relative"
    >
      <span>{label}</span>
      {extra}
    </button>
  );

  const finalMemories = (state.gallery || []).filter((item) => item?.src).slice(0, 4);

  return (
    <div id="capture-area" className="bg-[#110216] overflow-x-hidden selection:bg-pink-500/30 selection:text-white">
      <AnimatePresence>
        {toast && (
          <motion.div
            data-export-ignore="true"
            initial={{ opacity: 0, y: -18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            className={`premium-toast fixed left-1/2 top-5 z-[90] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-3xl px-4 py-3 text-sm font-bold ${
              toast.type === 'error' ? 'premium-toast-error text-amber-800' : 'text-rose-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${toast.type === 'error' ? 'bg-amber-500' : 'bg-rose-500'}`} />
              <span>{toast.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isDownloading && (
          <motion.div
            data-export-ignore="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="premium-loading-overlay fixed inset-0 z-[95] flex items-center justify-center px-6 text-center"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              className="premium-toast w-full max-w-sm rounded-[2rem] p-6 text-rose-800"
            >
              <div className="mx-auto mb-4 premium-spinner premium-spinner-rose" />
              <p className="text-base font-extrabold">Preparing your beautiful memory...</p>
              <p className="mt-2 text-sm font-semibold text-rose-700/80">Capturing the full gift as a high-quality PNG.</p>
              <div className="premium-progress mx-auto mt-5 w-full" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSurprise && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md overflow-hidden"
          >
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(225,29,72,0.3),_transparent_60%)] pointer-events-none"
            />
            
            {Array.from({ length: 25 }).map((_, i) => {
              const size = Math.random() * 20 + 10;
              const left = Math.random() * 100;
              const duration = Math.random() * 4 + 4;
              const delay = Math.random() * 3;
              return (
                <motion.div
                  key={`heart-${i}`}
                  initial={{ y: '100vh', x: 0, opacity: 0, scale: 0 }}
                  animate={{ y: '-20vh', x: Math.random() * 100 - 50, opacity: [0, 0.8, 0], scale: 1 }}
                  transition={{ duration, delay, repeat: Infinity, ease: "linear" }}
                  className="absolute text-rose-500/80 drop-shadow-[0_0_15px_rgba(225,29,72,0.6)] pointer-events-none"
                  style={{ left: `${left}%`, fontSize: `${size}px`, zIndex: 1 }}
                >
                  ❤️
                </motion.div>
              );
            })}

            {Array.from({ length: 15 }).map((_, i) => {
              const left = Math.random() * 90 + 5;
              const top = Math.random() * 90 + 5;
              const delay = Math.random() * 2;
              const duration = Math.random() * 2 + 2;
              return (
                <motion.div
                  key={`ily-${i}`}
                  initial={{ opacity: 0, scale: 0.5, y: 20 }}
                  animate={{ opacity: [0, 0.7, 0], scale: [0.5, 1.2, 1], y: -20 }}
                  transition={{ duration, delay, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute text-rose-200/60 font-bold tracking-widest text-sm sm:text-base whitespace-nowrap drop-shadow-[0_0_10px_rgba(255,255,255,0.4)] pointer-events-none"
                  style={{ left: `${left}%`, top: `${top}%`, zIndex: 2 }}
                >
                  I LOVE YOU ❤️
                </motion.div>
              );
            })}

            <motion.div
              initial={{ scale: 0.8, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: -30 }}
              transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
              className="relative z-10 max-w-2xl px-6 text-center pointer-events-none"
            >
              <h2 className="text-4xl md:text-6xl lg:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-rose-200 via-white to-pink-200 drop-shadow-[0_0_30px_rgba(255,255,255,0.4)] leading-tight">
                Every heartbeat of mine says I love you ❤️
              </h2>
            </motion.div>

            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5, duration: 0.5 }}
              onClick={() => setShowSurprise(false)}
              className="absolute top-8 right-8 z-20 flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-bold text-white shadow-xl backdrop-blur-md transition-all hover:bg-white/20 hover:scale-105 click-safe"
            >
              ✖ Close Surprise
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="fixed inset-0 pointer-events-none z-10 mix-blend-screen">
         <FloatingParticles />
         <FallingPetals />
      </div>

      {/* Intro Section */}
      <section className="relative min-h-screen flex items-center justify-center px-5 py-16 text-center">
        <div className="absolute inset-0 bg-[#110216]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,192,203,0.18),_transparent_40%),radial-gradient(circle_at_bottom,_rgba(255,255,255,0.12),_transparent_30%)]" />
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative z-20 max-w-5xl"
        >
          <p className="mb-6 text-sm uppercase tracking-[0.35em] text-rose-300/80">A magical surprise story</p>
          <h1 className="text-5xl md:text-7xl font-extrabold text-white leading-tight drop-shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
            Every mother deserves a beautiful memory... 💖
          </h1>
          <p className="mt-6 text-base md:text-xl text-rose-100/90 max-w-2xl mx-auto">
            A special gift made with love, just for you 💖
          </p>
          <div className="mt-12">
            {sceneButton('✨ Begin Journey', () => scrollToSection(flowersRef), <ArrowRight className="w-5 h-5" />)}
          </div>
        </motion.div>
      </section>

      {/* Flowers Section */}
      <section ref={flowersRef} className="relative min-h-screen flex flex-col items-center justify-center px-4 py-16 text-center border-t border-white/5 bg-gradient-to-br from-[#1a0321] via-[#520d3b] to-[#fff1f2]">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="relative z-20 max-w-6xl w-full"
        >
          <div className="mb-10">
            <h2 className="text-5xl md:text-6xl font-bold text-white">Flowers For You 🌸</h2>
          </div>

          <div className="relative mx-auto mb-10 min-h-[620px] w-full max-w-5xl rounded-[2rem] border border-white/15 bg-white/8 shadow-[0_30px_80px_rgba(0,0,0,0.25)] sm:min-h-[560px] md:rounded-[3rem]">
            <div className="absolute inset-0 flex items-center justify-center">
              <div ref={bouquetRef} className="relative w-72 h-80 rounded-[3rem] bg-pink-100/40 border border-white/30 shadow-2xl overflow-hidden hover:scale-105 transition-transform duration-500">
                <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-40 h-40 rounded-full bg-gradient-to-br from-pink-300 to-rose-500 opacity-45" />
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#7f1734] via-[#f9a1c3] to-transparent rounded-t-[3rem]" />
                <div className="absolute inset-x-0 top-6 flex justify-center gap-3">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className={`w-16 h-16 rounded-full bg-gradient-to-br ${['from-pink-300 via-white to-rose-300','from-[#fde4ef] via-[#fbcfe8] to-[#fb7185]','from-rose-200 via-white to-pink-300'][index % 3]} shadow-2xl`} />
                  ))}
                </div>
                <div ref={ribbonRef} className="absolute bottom-16 left-1/2 -translate-x-1/2 w-44 h-12 rounded-full bg-rose-500 shadow-2xl" />
                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-56 h-8 bg-white/70 rounded-full" />
              </div>
            </div>

            {state.bouquetNotes.filter(msg => msg && msg.trim() !== '').map((message, index) => {
              const angle = 60 + index * 60;
              const x = Math.cos((angle * Math.PI) / 180) * 220;
              const y = Math.sin((angle * Math.PI) / 180) * 120;
              return (
                <motion.div
                  key={message || index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.15 }}
                  onClick={() => revealNote(['You are her greatest gift.', 'Mom will feel this forever.', 'A little love note unlocked.', 'This memory is glowing.'][index % 4])}
                  className="note-card cursor-pointer absolute w-56 rounded-3xl border border-white/30 bg-white/92 p-4 text-sm font-medium text-[#3b0a27] shadow-[0_20px_70px_rgba(13,14,35,0.16)] sm:w-64 sm:p-5 hover:-translate-y-2 transition-transform"
                  style={{ left: `calc(50% + ${x}px)`, top: `calc(50% + ${y}px)` }}
                >
                  <p>{message}</p>
                </motion.div>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setGiftOpened(true);
                revealNote('I hope you love this surprise.');
              }}
              className="absolute bottom-6 right-6 z-20 flex items-center gap-2 rounded-full border border-white/30 bg-white/18 px-5 py-3 font-bold text-white shadow-xl hover:bg-white/25 click-safe"
            >
              <Gift className="h-5 w-5" />
              {giftOpened ? 'Surprise opened!' : 'Open gift'}
            </button>
          </div>
          {surpriseNote && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              className="mx-auto mb-6 max-w-sm rounded-full border border-white/25 bg-white/18 px-5 py-3 text-sm font-bold text-white shadow-2xl"
            >
              ✨ {surpriseNote}
            </motion.div>
          )}

          <div className="mt-8 flex flex-col items-center gap-6">
            <div className="relative mt-2 w-full max-w-md mx-auto z-40 click-safe">
              <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-500 opacity-40 blur-xl animate-pulse-slow"></div>
              <div className="relative flex flex-col items-center rounded-[2rem] border border-white/30 bg-black/50 p-6 shadow-2xl glass-dark backdrop-blur-xl">
                <span className="mb-4 text-sm font-bold tracking-widest text-rose-100 uppercase drop-shadow-sm">✨ Surprise Moment</span>
                <button
                  onClick={() => setShowSurprise(true)}
                  className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 px-6 py-4 text-white font-bold shadow-[0_0_40px_rgba(225,29,72,0.4)] transition-all hover:scale-[1.02] hover:shadow-[0_0_60px_rgba(225,29,72,0.6)] click-safe"
                >
                  <div className="absolute inset-0 bg-white/20 opacity-0 transition-opacity group-hover:opacity-100"></div>
                  <div className="relative flex items-center justify-center gap-2">
                    <span className="text-xl">💖</span>
                    <span className="text-lg">Open Surprise</span>
                  </div>
                </button>
              </div>
            </div>
            <div className="mt-4">
              {sceneButton('Memory Timeline ↓', () => scrollToSection(memoryRef), <ArrowRight className="w-5 h-5 rotate-90" />)}
            </div>
          </div>
        </motion.div>
      </section>

      {/* Memory Timeline Section */}
      <section ref={memoryRef} className="relative min-h-screen flex flex-col items-center justify-center px-4 py-16 overflow-hidden border-t border-white/5 bg-gradient-to-br from-[#2d051e] via-[#7b1f45] to-[#ffd4df]">
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="relative z-20 max-w-7xl w-full"
        >
          <div className="text-center mb-12">
            <h2 className="text-5xl md:text-6xl font-bold text-white">Memory Timeline</h2>
            <p className="mt-4 text-base md:text-lg text-rose-100/80 max-w-2xl mx-auto">Hover or tap each polaroid to reveal the little feeling hidden inside.</p>
          </div>

          <div className="memory-timeline grid gap-6 lg:grid-cols-2">
            {finalMemories.length > 0 ? (
              finalMemories.map((item, index) => (
                <motion.button
                  key={item.caption || index}
                  onClick={() => setActivePhoto(item)}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -10 }}
                className="click-safe memory-flip-card group relative overflow-hidden rounded-[2rem] border border-white/20 bg-white/90 p-5 text-left shadow-[0_30px_80px_rgba(0,0,0,0.18)] transition-transform"
              >
                <span className="absolute left-5 top-5 z-10 rounded-full bg-white/90 px-3 py-1 text-xs font-black text-rose-600 shadow">Memory {index + 1}</span>
                <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-pink-200/60 to-transparent" />
                <img loading="lazy" crossOrigin="anonymous" src={item.src} alt={item.caption || 'Personalized memory'} onError={handleImageError} className="image-sharp h-72 w-full rounded-[1.5rem] object-cover shadow-lg" />
                <div className="mt-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-[#3c0820]">{item.caption}</p>
                    <p className="mt-2 text-sm text-[#7f3a4f]">Hidden message: You made ordinary days unforgettable.</p>
                  </div>
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-500 transition group-hover:bg-rose-500/20">
                    <Heart className="w-5 h-5" />
                  </span>
                </div>
              </motion.button>
              ))
            ) : (
              <div className="col-span-full py-12 text-center text-rose-200">
                <ImageIcon className="mx-auto h-12 w-12 opacity-50 mb-4" />
                <p>Add some beautiful memories in the builder to see them here.</p>
              </div>
            )}
          </div>

          <div className="mt-12 flex flex-col items-center justify-center">
            {sceneButton('Read My Letter ↓', () => scrollToSection(letterRef), <ArrowRight className="w-5 h-5 rotate-90" />)}
          </div>
        </motion.div>
      </section>

      {/* Letter Section */}
      <section ref={letterRef} className="relative min-h-screen flex items-center justify-center px-4 py-16 overflow-hidden border-t border-white/5 bg-gradient-to-br from-[#4a001e] via-[#9d2a50] to-[#ffebf0]">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="relative z-20 w-full max-w-5xl rounded-[2rem] border border-white/20 bg-white/92 p-5 shadow-[0_40px_120px_rgba(0,0,0,0.18)] sm:p-8 md:rounded-[3rem] md:p-10"
        >
          <div className="mb-8 flex items-center gap-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-100 text-rose-500 shadow-md">✍️</span>
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-[#381227]">A Letter From My Heart</h2>
            </div>
          </div>
          <div className="paper-panel max-h-[68vh] overflow-y-auto rounded-[2rem] border border-rose-100/80 bg-[#fff1f2] p-5 shadow-[0_20px_80px_rgba(194,82,121,0.18)] sm:p-8">
            <div className="mb-6 flex items-center gap-2 text-sm text-rose-600">
              <div className="h-2 w-2 rounded-full bg-rose-600 animate-pulse" />
              <span>Notebook paper aesthetic</span>
            </div>
            <motion.pre
              key={state.letterStyle || DEFAULT_LETTER_STYLE}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="ink-writing letter-style-transition whitespace-pre-wrap break-words text-base leading-8 text-[#4d1828]"
              style={{
                fontFamily: selectedLetterStyle.fontFamily,
                fontWeight: selectedLetterStyle.fontWeight,
                letterSpacing: selectedLetterStyle.letterSpacing,
                lineHeight: selectedLetterStyle.lineHeight,
              }}
            >
              {typedText || 'Loading your love note...'}
            </motion.pre>
            <span className="typing-cursor" />
          </div>

          <div className="mt-10 flex justify-center">
            {sceneButton('One Last Surprise ↓', () => scrollToSection(finalRef), <ArrowRight className="w-5 h-5 rotate-90" />)}
          </div>
        </motion.div>
      </section>

      {/* Final Section */}
      <section ref={finalRef} className="relative min-h-screen overflow-hidden px-4 py-16 text-center border-t border-white/5 bg-[linear-gradient(145deg,#130011_0%,#4b082c_42%,#b83262_74%,#ffe6ee_100%)]">
        <HeartParticles />
        <ConfettiCelebration />
        <div className="pointer-events-none absolute left-1/2 top-24 h-72 w-72 -translate-x-1/2 rounded-full bg-rose-200/18 final-glow md:h-[30rem] md:w-[30rem]" />

        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 1 }}
          className="relative z-20 mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-7xl flex-col items-center justify-center gap-10"
        >
          <div className="max-w-4xl">
            <h2 className="mt-5 text-4xl font-extrabold leading-tight text-white drop-shadow-[0_24px_80px_rgba(0,0,0,0.35)] sm:text-5xl md:text-7xl">
              To the most amazing mother in the world 💖
            </h2>
            <p className="mx-auto mt-6 max-w-3xl text-base leading-8 text-rose-50/90 sm:text-lg md:text-xl">
              For every quiet sacrifice, every warm hug, every prayer, every laugh, and every moment you made feel like home. This little world was made with love by {state.senderName || 'your child'}.
            </p>
          </div>

          <div className="grid w-full items-center gap-8 lg:grid-cols-[1fr_0.95fr]">
            <div className="relative mx-auto grid w-full max-w-3xl grid-cols-2 gap-3 sm:gap-4">
              {finalMemories.map((item, index) => (
                <motion.button
                  key={`${item.src}-${index}`}
                  type="button"
                  onClick={() => setActivePhoto(item)}
                  initial={{ opacity: 0, y: 24, rotate: index % 2 === 0 ? -2 : 2 }}
                  whileInView={{ opacity: 1, y: 0, rotate: index % 2 === 0 ? -1 : 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.12 * index, duration: 0.7, ease: 'easeOut' }}
                  className={`group click-safe relative overflow-hidden rounded-3xl border border-white/25 bg-white/12 p-2 shadow-[0_28px_90px_rgba(24,0,18,0.35)] ${index === 0 || index === 3 ? 'sm:translate-y-6' : ''}`}
                >
                  <img loading="lazy" crossOrigin="anonymous" src={item.src} alt={item.caption || 'Personalized memory'} onError={handleImageError} className="image-sharp aspect-[4/5] w-full rounded-[1.25rem] object-cover shadow-2xl transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-x-2 bottom-2 rounded-b-[1.25rem] bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-12 text-left">
                    <p className="line-clamp-2 text-sm font-semibold text-white sm:text-base">{item.caption || 'A beautiful memory'}</p>
                  </div>
                </motion.button>
              ))}
            </div>

            <div className="mx-auto w-full max-w-xl rounded-[2rem] border border-white/20 bg-white/12 p-6 text-left shadow-[0_32px_110px_rgba(18,0,15,0.28)] sm:p-8">
              <div className="mb-6 flex items-center justify-between gap-4">
                <div>
                  <h3 className="mt-2 text-2xl font-bold text-white md:text-3xl">Always your child, always grateful.</h3>
                </div>
              </div>

              <blockquote className="border-l-2 border-pink-200/70 pl-5 text-lg leading-9 text-rose-50/95 md:text-xl">
                “A mother’s love is the first home the heart ever knows.”
              </blockquote>
              <p className="mt-6 text-sm leading-7 text-pink-50/80 md:text-base">
                May this surprise stay with you like a soft song, a saved photograph, and a hug that never really ends.
              </p>

              {state.voiceNoteSrc && (
                <div className="mt-5 rounded-2xl border border-white/15 bg-white/10 p-4 text-pink-50">
                  <p className="mb-3 text-sm font-bold">My child recorded this for me 💖</p>
                  <audio controls preload="metadata" src={state.voiceNoteSrc} className="premium-audio w-full" />
                  <div className="export-audio-visual mt-2 rounded-2xl border border-white/15 bg-white/10 p-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-500 text-white">▶</span>
                      <div className="flex-1">
                        <div className="h-2 rounded-full bg-white/25">
                          <div className="h-2 w-2/3 rounded-full bg-rose-200" />
                        </div>
                        <p className="mt-2 text-xs font-bold text-pink-50/80">Voice note attached</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div id="export-hide-section" className="w-full max-w-3xl rounded-[2rem] border border-white/20 bg-white/10 px-5 py-7 shadow-[0_28px_100px_rgba(20,0,16,0.24)] sm:px-8 z-50 relative click-safe">
            <p className="text-lg font-semibold text-white md:text-2xl">💖 Your love made this memory magical.</p>
            <div className="mt-6 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <button
                onClick={shareWithMom}
                disabled={isSharing}
                className="premium-button inline-flex w-full items-center justify-center gap-3 rounded-full bg-white px-7 py-4 text-base font-bold text-rose-700 shadow-[0_18px_60px_rgba(255,255,255,0.18)] hover:scale-[1.02] disabled:cursor-wait sm:w-auto md:text-lg"
              >
                {isSharing ? <span className="premium-spinner premium-spinner-rose" /> : <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />}
                {isSharing ? 'Preparing link...' : 'Share With Mom'}
              </button>
              {!isPreviewMode && (
                <button
                  onClick={onOpenBuilder}
                  className="premium-button inline-flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-7 py-4 text-base font-bold text-white shadow-[0_18px_60px_rgba(244,63,94,0.36)] hover:scale-[1.02] sm:w-auto md:text-lg"
                >
                  ✨ Create Another
                  <Sparkles className="h-5 w-5" />
                </button>
              )}
              <button
                onClick={downloadMemory}
                disabled={isDownloading}
                className="premium-button inline-flex w-full items-center justify-center gap-3 rounded-full border border-white/30 bg-white/10 px-7 py-4 text-base font-semibold text-white shadow-lg shadow-pink-500/20 hover:bg-white/20 disabled:cursor-wait sm:w-auto md:text-lg"
              >
                {isDownloading ? <span className="premium-spinner" /> : <Download className="h-5 w-5" />}
                {isDownloading ? 'Preparing...' : 'Download'}
              </button>
            </div>
          </div>
        </motion.div>
        <PhotoModal photo={activePhoto?.src} caption={activePhoto?.caption} onClose={() => setActivePhoto(null)} />
      </section>
    </div>
  );
}
