import re

def rewrite_landing_page():
    with open('src/components/LandingPage.jsx', 'r') as f:
        content = f.read()

    # The file has all scenes in the renderScene switch statement.
    # We will extract them and convert to a single scrolling structure.

    # Instead of parsing with regex, since we know the exact structure, let's build the new file directly.

    new_content = """import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Download, Gift, Heart, Pause, Play, Sparkles } from 'lucide-react';
import { gsap } from 'gsap';
import FallingPetals from './animations/FallingPetals';
import FloatingParticles from './animations/FloatingParticles';
import HeartParticles from './animations/HeartParticles';
import ConfettiCelebration from './animations/ConfettiCelebration';
import PhotoModal from './PhotoModal';

import { useCard } from '../context/CardContext';
import { createShareUrl, createWhatsAppUrl } from '../utils/share';

const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));

export default function LandingPage({ isPreviewMode, isViewMode, onOpenBuilder }) {
  const { state, createGiftId } = useCard();
  const [activePhoto, setActivePhoto] = useState(null);
  const [typedText, setTypedText] = useState('');
  const [surpriseNote, setSurpriseNote] = useState('');
  const [giftOpened, setGiftOpened] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimeoutRef = useRef(null);
  
  const bouquetRef = useRef(null);
  const ribbonRef = useRef(null);
  const notesRef = useRef([]);
  
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const audioRef = useRef(null);
  
  const flowersRef = useRef(null);
  const memoryRef = useRef(null);
  const letterRef = useRef(null);
  const finalRef = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  const handlePlayMusic = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isMusicPlaying) {
      audio.pause();
      setIsMusicPlaying(false);
    } else {
      try {
        await audio.play();
        setIsMusicPlaying(true);
      } catch (error) {
        showToast('Unable to play music', 'error');
      }
    }
  };

  const revealNote = (message) => {
    setSurpriseNote(message);
    setTimeout(() => setSurpriseNote(''), 2400);
  };

  const scrollToSection = (ref) => {
    if (ref && ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    return () => {
      window.clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = 0.3;
      audio.loop = true;
      audio.preload = 'auto';
    }
  }, []);

  useEffect(() => {
    const letter = state.letterText || '';
    if (!letter) return;
    let index = 0;
    
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && typedText.length === 0) {
          const interval = setInterval(() => {
            setTypedText((prev) => prev + letter[index]);
            index += 1;
            if (index >= letter.length) {
              clearInterval(interval);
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
    };
  }, [state.letterText, typedText.length]);

  const shareWithMom = async () => {
    const currentGiftUrl = window.location.pathname.startsWith('/gift/') ? window.location.href : '';
    let giftLink = currentGiftUrl;
    if (!giftLink) {
      showToast('Generating link...', 'success');
      const id = await createGiftId();
      giftLink = createShareUrl(id);
    }
    window.open(createWhatsAppUrl(giftLink), '_blank');
  };

  const downloadMemory = () => {
    const memories = (state.gallery || []).filter((item) => item?.src).slice(0, 4);
    const memoryCards = memories.map((item) => `
      <article class="memory-card">
        <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.caption || 'Mother’s Day memory')}" />
        <p>${escapeHtml(item.caption || 'A beautiful memory')}</p>
      </article>
    `).join('');
    const voiceNote = state.voiceNoteSrc
      ? `<section class="voice"><h2>My child recorded this for me 💖</h2><audio controls src="${escapeHtml(state.voiceNoteSrc)}"></audio></section>`
      : '';
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>For ${escapeHtml(state.motherName || 'Mom')}</title>
  <style>
    *{box-sizing:border-box}body{margin:0;font-family:Inter,Arial,sans-serif;color:#fff;background:linear-gradient(145deg,#160015,#5d0b38 48%,#ffedf3);min-height:100vh;overflow-x:hidden}.petal{position:fixed;top:-10vh;color:#ffd7e4;animation:fall 12s linear infinite;text-shadow:0 0 18px rgba(255,255,255,.55)}.petal:nth-child(2){left:18%;animation-delay:2s}.petal:nth-child(3){left:38%;animation-delay:4s}.petal:nth-child(4){left:62%;animation-delay:1s}.petal:nth-child(5){left:82%;animation-delay:5s}@keyframes fall{to{transform:translateY(115vh) rotate(360deg)}}main{position:relative;z-index:1;width:min(1060px,100%);margin:0 auto;padding:64px 20px;text-align:center}.hero{padding:48px 20px}.badge{letter-spacing:.28em;text-transform:uppercase;color:#ffd3df;font-size:12px;font-weight:800}h1{font-size:clamp(40px,9vw,86px);line-height:1;margin:18px 0;text-shadow:0 26px 80px rgba(0,0,0,.36)}.sub{max-width:760px;margin:0 auto;font-size:clamp(17px,3vw,23px);line-height:1.7;color:#fff5f8}.collage{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:18px;margin:48px 0}.memory-card{padding:10px;border:1px solid rgba(255,255,255,.22);border-radius:28px;background:rgba(255,255,255,.14);box-shadow:0 28px 90px rgba(29,0,23,.25);backdrop-filter:blur(18px);transform:rotate(-1deg)}.memory-card:nth-child(even){transform:rotate(1deg) translateY(18px)}.memory-card img{width:100%;aspect-ratio:4/5;display:block;border-radius:20px;object-fit:cover;image-rendering:auto}.memory-card p{margin:14px 6px 8px;font-weight:800;color:#fff}.letter{margin:48px auto 0;max-width:820px;border-radius:34px;background:#fff8fa;color:#4d1828;padding:32px;text-align:left;box-shadow:0 30px 100px rgba(20,0,16,.28);line-height:1.9;white-space:pre-wrap}.letter h2,.voice h2{margin-top:0;color:#be123c}.voice{margin:28px auto 0;max-width:720px;border-radius:28px;background:rgba(255,255,255,.14);padding:24px;backdrop-filter:blur(16px)}audio{width:100%;margin-top:12px}.ending{margin:42px auto 0;max-width:760px;font-size:22px;line-height:1.7;color:#fff3f7}@media(max-width:640px){main{padding:38px 14px}.memory-card:nth-child(even){transform:none}.letter{padding:24px;border-radius:26px}}
  </style>
</head>
<body>
  <div class="petal">🌸</div><div class="petal">💖</div><div class="petal">✨</div><div class="petal">🌸</div><div class="petal">💖</div>
  <main>
    <section class="hero">
      <p class="badge">Mother’s Day Surprise</p>
      <h1>To the best mother in the world 💖</h1>
      <p class="sub">Made with love by ${escapeHtml(state.senderName || 'your child')} for ${escapeHtml(state.motherName || 'Mom')}.</p>
    </section>
    <section class="collage">${memoryCards}</section>
    <section class="letter"><h2>A Letter From My Heart</h2>${escapeHtml(state.letterText || '')}</section>
    ${voiceNote}
    <p class="ending">“A mother’s love is the first home the heart ever knows.”</p>
  </main>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `for-${(state.motherName || 'mom').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-mothers-day.html`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Download Complete 💝');
  };

  const sceneButton = (label, action, extra = null) => (
    <button
      type="button"
      onClick={action}
      className="click-safe inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 px-8 py-4 text-base font-bold text-white shadow-[0_18px_60px_rgba(244,63,94,0.28)] transition-transform hover:scale-[1.03] active:scale-95 sm:px-10 sm:text-lg z-50 relative"
    >
      <span>{label}</span>
      {extra}
    </button>
  );

  const finalMemories = (state.gallery || []).filter((item) => item?.src).slice(0, 4);

  return (
    <div className="bg-[#110216] overflow-x-hidden selection:bg-pink-500/30 selection:text-white">
      <audio ref={audioRef} src="/music/meri-pyari-maa.mp3" />
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className={`fixed left-1/2 top-5 z-[90] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-2xl border px-4 py-3 text-sm font-bold shadow-2xl ${
              toast.type === 'error'
                ? 'border-amber-200 bg-amber-50/95 text-amber-800'
                : 'border-rose-200 bg-white/95 text-rose-700'
            }`}
          >
            {toast.message}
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
            Let’s create something magical for {state.motherName}.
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

            {state.bouquetNotes.map((message, index) => {
              const angle = 60 + index * 60;
              const x = Math.cos((angle * Math.PI) / 180) * 220;
              const y = Math.sin((angle * Math.PI) / 180) * 120;
              return (
                <motion.div
                  key={message}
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
                revealNote('Mom will love this surprise.');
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
              <div className="relative rounded-[2rem] border border-white/30 bg-black/50 p-5 shadow-2xl glass-dark backdrop-blur-xl">
                <div className="flex items-center gap-3 mb-5 px-2">
                  <div className="flex items-end gap-1 h-5">
                    <span className={`w-1 bg-rose-400 rounded-full ${isMusicPlaying ? 'animate-[music-bar_1.1s_ease-in-out_infinite]' : ''}`} style={{animationDelay: '0s', height: '100%'}}></span>
                    <span className={`w-1 bg-rose-400 rounded-full ${isMusicPlaying ? 'animate-[music-bar_1.1s_ease-in-out_infinite]' : ''}`} style={{animationDelay: '0.2s', height: '60%'}}></span>
                    <span className={`w-1 bg-rose-400 rounded-full ${isMusicPlaying ? 'animate-[music-bar_1.1s_ease-in-out_infinite]' : ''}`} style={{animationDelay: '0.4s', height: '80%'}}></span>
                    <span className={`w-1 bg-rose-400 rounded-full ${isMusicPlaying ? 'animate-[music-bar_1.1s_ease-in-out_infinite]' : ''}`} style={{animationDelay: '0.6s', height: '40%'}}></span>
                  </div>
                  <span className="text-sm font-bold text-rose-100 tracking-widest uppercase shadow-sm">Play Maa Song 🎵</span>
                </div>
                <div className="rounded-2xl overflow-hidden border border-white/10 shadow-inner">
                  <button
                    onClick={handlePlayMusic}
                    className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-pink-600/40 to-rose-600/40 hover:from-pink-600/60 hover:to-rose-600/60 px-6 py-4 text-white font-semibold transition-all click-safe"
                  >
                    {isMusicPlaying ? (
                      <>
                        <Pause className="w-5 h-5" />
                        <span>Pause Maa</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-5 h-5" />
                        <span>Play Maa</span>
                      </>
                    )}
                  </button>
                </div>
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
            {state.gallery.map((item, index) => (
              <motion.button
                key={item.caption}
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
                <img loading="lazy" src={item.src} alt={item.caption || 'Personalized memory'} className="image-sharp h-72 w-full rounded-[1.5rem] object-cover shadow-lg" />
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
            ))}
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
            <pre
              className="ink-writing whitespace-pre-wrap break-words text-base leading-8 text-[#4d1828]"
              style={{ fontFamily: "'Brush Script MT', 'Lucida Handwriting', cursive" }}
            >
              {typedText || 'Loading your love note...'}
            </pre>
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
              For every quiet sacrifice, every warm hug, every prayer, every laugh, and every moment you made feel like home. This little world was made with love by {state.senderName}.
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
                  <img loading="lazy" src={item.src} alt={item.caption || 'Personalized memory'} className="image-sharp aspect-[4/5] w-full rounded-[1.25rem] object-cover shadow-2xl transition-transform duration-700 group-hover:scale-105" />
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
                  <audio controls src={state.voiceNoteSrc} className="w-full" />
                </div>
              )}
            </div>
          </div>

          <div className="w-full max-w-3xl rounded-[2rem] border border-white/20 bg-white/10 px-5 py-7 shadow-[0_28px_100px_rgba(20,0,16,0.24)] sm:px-8 z-50 relative click-safe">
            <p className="text-lg font-semibold text-white md:text-2xl">💖 Your love made this memory magical.</p>
            <div className="mt-6 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <button
                onClick={shareWithMom}
                className="inline-flex w-full items-center justify-center gap-3 rounded-full bg-white px-7 py-4 text-base font-bold text-rose-700 shadow-[0_18px_60px_rgba(255,255,255,0.18)] hover:scale-[1.02] sm:w-auto md:text-lg"
              >
                Share With Mom
                <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />
              </button>
              {!isPreviewMode && (
                <button
                  onClick={onOpenBuilder}
                  className="inline-flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-7 py-4 text-base font-bold text-white shadow-[0_18px_60px_rgba(244,63,94,0.36)] hover:scale-[1.02] sm:w-auto md:text-lg"
                >
                  ✨ Create Another
                  <Sparkles className="h-5 w-5" />
                </button>
              )}
              <button
                onClick={downloadMemory}
                className="inline-flex w-full items-center justify-center gap-3 rounded-full border border-white/30 bg-white/10 px-7 py-4 text-base font-semibold text-white shadow-lg shadow-pink-500/20 hover:bg-white/20 sm:w-auto md:text-lg"
              >
                Download
                <Download className="h-5 w-5" />
              </button>
            </div>
          </div>
        </motion.div>
        <PhotoModal photo={activePhoto?.src} caption={activePhoto?.caption} onClose={() => setActivePhoto(null)} />
      </section>
    </div>
  );
}
"""
    with open('src/components/LandingPage.jsx', 'w') as f:
        f.write(new_content)

if __name__ == "__main__":
    rewrite_landing_page()
