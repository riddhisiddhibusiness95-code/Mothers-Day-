import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { QRCodeCanvas } from 'qrcode.react';
import { useCard } from '../context/CardContext';
import { Type, Heart, Link2, Copy, CheckCircle, Image as ImageIcon, Upload, Mail, MessageCircle, Send, Check, Eye, Mic, Square, Trash2, Play, ExternalLink, X } from 'lucide-react';
import { createShareUrl } from '../utils/share';
import { DEFAULT_LETTER_STYLE, LETTER_STYLES, loadAllLetterStyleFonts, loadLetterStyleFont } from '../utils/letterStyles';
import { withTimeout } from '../utils/async';

const ASYNC_TIMEOUT_MS = 45000;

export default function Builder({ onJumpToPreview }) {
  const { state, updateField, updateGalleryItem, updateBouquetNote, createGiftId } = useCard();
  const [copied, setCopied] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [toast, setToast] = useState(null);
  const [savedPulse, setSavedPulse] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationMessage, setGenerationMessage] = useState('');
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [activeStep, setActiveStep] = useState('names');
  const toastTimeoutRef = useRef(null);
  const copiedTimeoutRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const voiceChunksRef = useRef([]);
  const generatingPromiseRef = useRef(null);

  const fileInputRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  const copyGiftUrl = async (giftUrl) => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(giftUrl);
      return;
    }

    const textarea = document.createElement('textarea');
    textarea.value = giftUrl;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const copiedFallback = document.execCommand('copy');
    document.body.removeChild(textarea);
    if (!copiedFallback) throw new Error('Clipboard copy failed');
  };

  useEffect(() => {
    setSavedPulse(true);
    const timeout = window.setTimeout(() => setSavedPulse(false), 900);
    return () => window.clearTimeout(timeout);
  }, [state]);

  useEffect(() => {
    return () => {
      window.clearTimeout(toastTimeoutRef.current);
      window.clearTimeout(copiedTimeoutRef.current);
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    };
  }, []);

  const steps = [
    { id: 'names', label: 'Customize' },
    { id: 'memories', label: 'Memories' },
    { id: 'letter', label: 'Letter' },
    { id: 'share', label: 'Share' },
  ];

  useEffect(() => {
    // Clear any cached share links when component mounts
    setShareLink('');
    setCopied(false);
    setActiveStep('names');
    loadAllLetterStyleFonts();
  }, []);

  useEffect(() => {
    loadLetterStyleFont(state.letterStyle || DEFAULT_LETTER_STYLE);
  }, [state.letterStyle]);

  useEffect(() => {
    const handleFullReset = () => {
      console.log('[Builder] Reset event received; clearing generated link, file refs, and recording cache.');
      setShareLink('');
      setCopied(false);
      setShareModalOpen(false);
      setIsGenerating(false);
      setIsRecording(false);
      setGenerationMessage('');
      setActiveStep('names');
      generatingPromiseRef.current = null;
      voiceChunksRef.current = [];
      mediaRecorderRef.current = null;
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      fileInputRefs.forEach((inputRef) => {
        if (inputRef.current) inputRef.current.value = '';
      });
    };

    window.addEventListener('mothers-day-reset', handleFullReset);
    return () => window.removeEventListener('mothers-day-reset', handleFullReset);
  }, []);

  useEffect(() => {
    const openShare = async () => {
      try {
        console.log('[Builder] Share section requested from nav');
        const link = await ensureShareLink();
        if (!link) return;
        setShareModalOpen(true);
        setActiveStep('share');
        requestAnimationFrame(() => {
          document.getElementById('share')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      } catch (error) {
        console.error('[Builder] Failed to open share flow:', error);
        showToast('Could not generate the link. Check your internet or Firebase config.', 'error');
      }
    };

    window.addEventListener('mothers-day-open-share', openShare);
    return () => window.removeEventListener('mothers-day-open-share', openShare);
  }, [shareLink, createGiftId]);

  const compressImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          
          const MAX_SIZE = 1400;
          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          
          const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
          resolve(dataUrl);
        };
        img.onerror = (error) => reject(error);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const startVoiceRecording = async () => {
    // 1. Immediately clear old errors and stale storage states
    setToast(null);
    try {
      localStorage.removeItem('mic_permission');
      sessionStorage.removeItem('mic_permission');
    } catch (e) {}

    try {
      console.log('Requesting microphone access directly...');
      
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('MediaDevices API not available. Ensure you are on HTTPS.');
      }

      // 2. Directly call getUserMedia
      const stream = await withTimeout(
        navigator.mediaDevices.getUserMedia({ audio: true }),
        15000,
        'Microphone permission'
      );
      console.log('Microphone access granted. Starting recorder instantly...');
      
      const recorder = new MediaRecorder(stream);
      mediaStreamRef.current = stream;
      voiceChunksRef.current = [];
      mediaRecorderRef.current = recorder;
      showToast('Recording started. Speak from the heart.');

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) voiceChunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(voiceChunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onloadend = () => {
          updateField('voiceNoteSrc', reader.result);
          showToast('Audio uploaded. Mom will hear your message.');
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        console.log('Recording stopped and saved.');
      };

      // 3. Start immediately
      recorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Microphone error:', error);
      
      // 4. Do NOT show blocked unless error.name === 'NotAllowedError'
      if (error.name === 'NotAllowedError') {
        showToast('Microphone access blocked. Please allow it in your browser settings.', 'error');
      } else if (error.name === 'NotFoundError') {
        showToast('No microphone found on this device.', 'error');
      } else if (error.name === 'NotReadableError') {
        showToast('Microphone is already in use by another application.', 'error');
      } else {
        showToast(`Recording failed: ${error.message || error.name || 'Unknown error'}`, 'error');
      }
      setIsRecording(false);
    }
  };

  const stopVoiceRecording = () => {
    try {
      console.log('[VoiceNote] Stopping voice recording...');
      mediaRecorderRef.current?.stop();
    } catch (error) {
      console.error('[VoiceNote] Failed to stop recording:', error);
      showToast('Recording could not be stopped cleanly.', 'error');
    } finally {
      setIsRecording(false);
    }
  };

  const deleteVoiceNote = () => {
    try {
      console.log('[VoiceNote] Deleting voice note');
      updateField('voiceNoteSrc', null);
      voiceChunksRef.current = [];
      mediaRecorderRef.current = null;
      showToast('Voice note removed.');
    } catch (error) {
      console.error('[VoiceNote] Failed to delete voice note:', error);
      showToast('Voice note could not be removed.', 'error');
    }
  };

  const handleFileUpload = async (index, event) => {
    const file = event.target.files[0];
    try {
      await processImageFile(index, file);
    } finally {
      event.target.value = '';
    }
  };

  const processImageFile = async (index, file) => {
    if (file) {
      try {
        console.log(`[Builder] Processing image ${index}: ${file.name}`);
        const compressedDataUrl = await withTimeout(compressImage(file), 15000, `Image ${index} processing`);
        updateGalleryItem(index, compressedDataUrl, undefined);
        console.log(`[Builder] Image ${index} processed and attached`);
        showToast('Beautiful memory added ✨');
      } catch (error) {
        console.error(`[Builder] Image ${index} processing failed:`, error);
        showToast('That image could not be processed. Try a smaller photo.', 'error');
      }
    }
  };

  const generateLink = async () => {
    if (generatingPromiseRef.current) {
      console.warn('[Builder] Duplicate generate click ignored while pipeline is active.');
      return;
    }

    setIsGenerating(true);
    setGenerationMessage('Creating your magical memory...✨');
    console.log('[Builder] Starting gift link generation...');
    try {
      generatingPromiseRef.current = withTimeout(createGiftId(), ASYNC_TIMEOUT_MS, 'Generate gift link');
      const giftId = await generatingPromiseRef.current;
      console.log(`[Builder] Gift ID created: ${giftId}`);
      
      const shareUrl = createShareUrl(giftId);
      console.log(`[Builder] Share URL generated: ${shareUrl}`);
      
      setShareLink(shareUrl);
      
      try {
        await copyGiftUrl(shareUrl);
        setCopied(true);
        window.clearTimeout(copiedTimeoutRef.current);
        copiedTimeoutRef.current = window.setTimeout(() => setCopied(false), 2000);
        console.log('[Builder] URL copied to clipboard');
      } catch (copyErr) {
        console.warn('[Builder] Failed to copy to clipboard:', copyErr);
      }
      
      setShareModalOpen(true);
      setActiveStep('share');
      console.log('[Builder] Share modal opened');
      showToast('Gift created successfully. Link copied 💖');
    } catch (err) {
      console.error('[Builder] Error generating link:', err);
      showToast('Could not generate the link. Check your internet or Firebase config.', 'error');
    } finally {
      generatingPromiseRef.current = null;
      setIsGenerating(false);
      setGenerationMessage('');
      console.log('[Builder] Gift link generation complete');
    }
  };

  const ensureShareLink = async () => {
    try {
      if (shareLink) {
        console.log(`[Builder] Reusing existing share link: ${shareLink}`);
        return shareLink;
      }

      if (generatingPromiseRef.current) {
        console.log('[Builder] Waiting for active generation pipeline...');
        const activeShareLink = createShareUrl(await generatingPromiseRef.current);
        setShareLink(activeShareLink);
        return activeShareLink;
      }

      console.log('[Builder] Generating share link on demand...');
      setIsGenerating(true);
      setGenerationMessage('Creating your magical memory...✨');
      generatingPromiseRef.current = withTimeout(createGiftId(), ASYNC_TIMEOUT_MS, 'Generate share link');
      const giftId = await generatingPromiseRef.current;
      const nextShareLink = createShareUrl(giftId);
      console.log(`[Builder] On-demand share URL generated: ${nextShareLink}`);
      setShareLink(nextShareLink);
      return nextShareLink;
    } catch (error) {
      console.error('[Builder] ensureShareLink failed:', error);
      throw error;
    } finally {
      generatingPromiseRef.current = null;
      setIsGenerating(false);
      setGenerationMessage('');
    }
  };

  const copyLink = async () => {
    try {
      const link = await ensureShareLink();
      await copyGiftUrl(link);
      setCopied(true);
      showToast('Link copied successfully 💖');
      window.clearTimeout(copiedTimeoutRef.current);
      copiedTimeoutRef.current = window.setTimeout(() => setCopied(false), 2000);
      console.log(`[Builder] Copied link: ${link}`);
    } catch (error) {
      console.error('[Builder] Copy link failed:', error);
      showToast('Unable to share link', 'error');
    }
  };

  const shareWhatsApp = async () => {
    try {
      const giftUrl = await ensureShareLink();
      const message =
`💖 Mom, I made a special Mother’s Day surprise for you!\n\nOpen here: ${giftUrl}`;

      const whatsappUrl =
`https://wa.me/?text=${encodeURIComponent(message)}`;

      console.log(`[Builder] Opening WhatsApp share: ${giftUrl}`);
      window.open(whatsappUrl, "_blank");
      showToast('💌 Ready to send to Mom!');
    } catch (error) {
      console.error('[Builder] WhatsApp share failed:', error);
      showToast('Unable to share link', 'error');
    }
  };

  const shareEmail = async () => {
    try {
      const giftUrl = await ensureShareLink();
      const subject =
        encodeURIComponent("A Special Mother’s Day Surprise 💖");

      const body =
        encodeURIComponent(
`Mom,\n\nI made something special for you 🌸\n\nOpen here:\n${giftUrl}`
        );

      console.log(`[Builder] Opening email share: ${giftUrl}`);
      window.location.href =
        `mailto:?subject=${subject}&body=${body}`;
      showToast('🌸 Email ready to send!');
    } catch (error) {
      console.error('[Builder] Email share failed:', error);
      showToast('Unable to share link', 'error');
    }
  };

  const sendLink = async () => {
    try {
      const giftUrl = await ensureShareLink();
      await copyGiftUrl(giftUrl);
      setCopied(true);
      showToast('Link copied successfully 💖');
      window.clearTimeout(copiedTimeoutRef.current);
      copiedTimeoutRef.current = window.setTimeout(() => setCopied(false), 2000);
      console.log(`[Builder] Sending link: ${giftUrl}`);

      if (navigator.share) {
        try {
          await navigator.share({
            title: "Mother's Day Surprise 💖",
            text: "I made something special for you Mom 🌸",
            url: giftUrl,
          });
          console.log('[Builder] Native share succeeded');
        } catch (shareError) {
          if (shareError.name !== 'AbortError') {
            console.error('[Builder] Native share failed:', shareError);
            showToast('✨ Link copied successfully!');
          }
        }
      }
    } catch (error) {
      console.error('[Builder] Send link failed:', error);
      showToast('Unable to share link', 'error');
    }
  };

  const openPreview = () => {
    if (!shareLink) return;
    window.open(shareLink, '_blank', 'noopener,noreferrer');
  };

  const shareCard = (isModal = false) => (
    <div className={`${isModal ? '' : 'animate-pulse-soft'} space-y-4 rounded-[1.75rem] border border-rose-200 bg-gradient-to-br from-rose-50 via-white to-pink-50 p-4 shadow-lg shadow-rose-100/70`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-base font-bold text-rose-900">✨ Your magical surprise is ready!</p>
          <p className="mt-1 text-sm text-rose-700">💖 Share it with Mom</p>
        </div>
        {isModal && (
          <button
            type="button"
            onClick={() => setShareModalOpen(false)}
            className="click-safe flex h-10 w-10 items-center justify-center rounded-full bg-white text-rose-700 shadow-sm"
            aria-label="Close share modal"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={sendLink}
        disabled={!shareLink}
        className="premium-button click-safe flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 py-3 text-sm font-bold text-white shadow-[0_14px_30px_rgba(244,63,94,0.25)] transition hover:from-rose-600 hover:to-pink-600 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Send size={16} /> Send Link
      </button>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={shareWhatsApp}
          disabled={!shareLink}
          className="premium-button click-safe flex items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#20bd5a] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <MessageCircle size={16} /> WhatsApp
        </button>
        <button
          type="button"
          onClick={shareEmail}
          disabled={!shareLink}
          className="premium-button click-safe flex items-center justify-center gap-2 rounded-xl bg-blue-500 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Mail size={16} /> Email
        </button>
      </div>

      <div className="relative flex gap-2">
        <input
          type="text"
          readOnly
          value={shareLink}
          className="min-w-0 flex-1 rounded-xl border border-rose-200 bg-white p-3 text-xs text-gray-500 shadow-inner outline-none"
        />
        <button
          type="button"
          onClick={copyLink}
          disabled={!shareLink}
          className="premium-button click-safe flex shrink-0 items-center gap-2 rounded-xl bg-rose-500 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {copied ? <CheckCircle size={18} /> : <Copy size={18} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      <div className="flex items-center gap-4 rounded-3xl border border-rose-100 bg-white p-3">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-inner">
          <QRCodeCanvas value={shareLink || ' '} size={96} level="M" includeMargin={false} fgColor="#3f1728" bgColor="#ffffff" />
        </div>
        <div>
          <p className="text-sm font-bold text-gray-900">QR Code</p>
          <p className="mt-1 text-xs leading-5 text-gray-500">Scan to open the personalized surprise instantly.</p>
        </div>
      </div>

      <button
        type="button"
        onClick={openPreview}
        disabled={!shareLink}
        className="premium-button click-safe flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-100 bg-white px-5 py-3 text-sm font-extrabold text-rose-700 shadow-sm transition hover:border-rose-200 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ExternalLink className="h-4 w-4" />
        Open Preview
      </button>
    </div>
  );

  return (
    <div className="relative min-h-full bg-white">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            className={`premium-toast fixed left-1/2 top-5 z-[120] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-3xl px-4 py-3 text-sm font-bold ${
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
      <div className="sticky top-0 z-20 border-b border-rose-100 bg-white/96 px-5 py-5 md:px-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-gray-900 md:text-3xl">
              <Heart className="h-7 w-7 fill-rose-500 text-rose-500" />
              Customize Your Gift
            </h1>
            <p className="mt-1 text-sm text-gray-500">Personalize every detail. Your preview updates instantly.</p>
          </div>
          <div className={`hidden items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold md:flex ${savedPulse ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-rose-100 bg-rose-50 text-rose-700'}`}>
            <Check className="h-4 w-4" />
            Changes auto-saved
          </div>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-2">
          {steps.map((step, index) => (
            <button
              key={step.id}
              onClick={() => {
                setActiveStep(step.id);
                document.getElementById(step.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className={`click-safe rounded-2xl border px-2 py-3 text-center shadow-sm transition hover:border-rose-300 hover:shadow-md ${
                activeStep === step.id ? 'border-rose-300 bg-rose-50 shadow-md' : 'border-rose-100 bg-white'
              }`}
            >
              <span className="mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 text-xs font-bold text-white">{index + 1}</span>
              <span className="block text-[11px] font-bold text-gray-700 md:text-xs">{step.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-6 px-5 py-6 pb-28 md:px-7">
        
        {/* Names */}
        <section id="names" className="builder-card scroll-mt-32">
          <h2 className="text-sm font-bold text-rose-500 uppercase tracking-widest flex items-center gap-2">
            <Type size={16} /> 1. Names
          </h2>
          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-2 block text-sm font-bold text-gray-700">Mother's Name</label>
              <input 
                type="text" 
                value={state.motherName}
                onChange={(e) => updateField('motherName', e.target.value)}
                className="builder-input"
                placeholder="e.g., Mom, Mummy"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-bold text-gray-700">Your Name</label>
              <input 
                type="text" 
                value={state.senderName}
                onChange={(e) => updateField('senderName', e.target.value)}
                className="builder-input"
                placeholder="Your name"
              />
            </div>
          </div>
        </section>

        {/* Bouquet Notes */}
        <section className="builder-card">
          <h2 className="text-sm font-bold text-rose-500 uppercase tracking-widest flex items-center gap-2">
            <Heart size={16} /> 2. Bouquet Notes
          </h2>
          <p className="text-xs text-gray-500">Four short notes that will float around the flowers.</p>
          <div className="mt-4 space-y-3">
            {[0, 1, 2, 3].map((index) => (
              <input 
                key={index}
                type="text" 
                value={state.bouquetNotes[index] || ''}
                onChange={(e) => updateBouquetNote(index, e.target.value)}
                className="builder-input text-sm"
                placeholder={`Note ${index + 1}`}
              />
            ))}
          </div>
        </section>

        {/* Gallery */}
        <section id="memories" className="builder-card scroll-mt-32">
          <h2 className="text-sm font-bold text-rose-500 uppercase tracking-widest flex items-center gap-2">
            <ImageIcon size={16} /> 3. Memory Gallery
          </h2>
          <p className="text-xs text-gray-500">Upload 4 photos directly from your device. Images are auto-compressed for sharing.</p>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="space-y-2">
                <div 
                  className="group relative aspect-square cursor-pointer overflow-hidden rounded-3xl border-2 border-dashed border-rose-100 bg-rose-50/60 transition hover:border-rose-300 hover:bg-rose-50"
                  onClick={() => fileInputRefs[index].current?.click()}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    processImageFile(index, event.dataTransfer.files?.[0]);
                  }}
                >
                  {state.gallery[index]?.src ? (
                    <>
                      <img
                        loading="lazy"
                        src={state.gallery[index].src}
                        alt={`Photo ${index+1}`}
                        className="image-sharp h-full w-full object-cover"
                        onError={(event) => {
                          console.error(`[Builder] Preview image ${index} failed to load`);
                          event.currentTarget.classList.add('hidden');
                        }}
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-2">
                        <Upload size={20} />
                        <span className="text-xs font-medium">Replace</span>
                      </div>
                    </>
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 group-hover:bg-rose-50 group-hover:text-rose-500 transition-colors gap-2">
                      <Upload size={24} />
                      <span className="text-xs font-bold">Upload or drop photo</span>
                    </div>
                  )}
                  <input 
                    type="file" 
                    accept="image/*"
                    ref={fileInputRefs[index]}
                    className="hidden"
                    onChange={(e) => handleFileUpload(index, e)}
                  />
                </div>
                <input 
                  type="text" 
                  value={state.gallery[index]?.caption || ''}
                  onChange={(e) => updateGalleryItem(index, undefined, e.target.value)}
                  className="w-full rounded-2xl border border-gray-200 p-3 text-sm outline-none focus:ring-2 focus:ring-rose-400"
                  placeholder="Caption..."
                />
              </div>
            ))}
          </div>
        </section>

        {/* Letter */}
        <section id="letter" className="builder-card scroll-mt-32">
          <h2 className="text-sm font-bold text-rose-500 uppercase tracking-widest flex items-center gap-2">
            <Type size={16} /> 4. Heartfelt Letter
          </h2>
          <p className="text-xs text-gray-500">This will be typed out gracefully on the notebook page.</p>

          <div className="mt-6 rounded-[1.5rem] border border-rose-100 bg-white/72 p-4 shadow-inner">
            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="text-sm font-extrabold uppercase tracking-widest text-rose-500">Choose Letter Style ✨</h3>
                <p className="mt-1 text-xs leading-5 text-gray-500">Pick the typography mood for the final emotional letter.</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {LETTER_STYLES.map((style) => {
                const isSelected = (state.letterStyle || DEFAULT_LETTER_STYLE) === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onMouseEnter={() => loadLetterStyleFont(style.id)}
                    onFocus={() => loadLetterStyleFont(style.id)}
                    onClick={() => {
                      console.log(`[LetterStyle] Selected style: ${style.id}`);
                      loadLetterStyleFont(style.id);
                      updateField('letterStyle', style.id);
                      showToast(`${style.label} selected`);
                    }}
                    className={`letter-style-card premium-button click-safe p-4 text-left ${isSelected ? 'letter-style-card-selected' : ''}`}
                    aria-pressed={isSelected}
                  >
                    <div className="relative z-10">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-black text-[#3f1728]">{style.label}</p>
                          <p className="mt-1 text-[11px] font-bold uppercase tracking-wide text-rose-500/80">{style.description}</p>
                        </div>
                        <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${isSelected ? 'border-rose-500 bg-rose-500 text-white' : 'border-rose-200 bg-white text-transparent'}`}>
                          <Check className="h-3 w-3" />
                        </span>
                      </div>
                      <p
                        className="letter-preview-text mt-4 min-h-16 rounded-2xl bg-white/70 p-3 text-[1.35rem] leading-snug text-[#4d1828] shadow-inner"
                        style={{
                          fontFamily: style.fontFamily,
                          fontWeight: style.fontWeight,
                          letterSpacing: style.letterSpacing,
                        }}
                      >
                        Dear Mom, you are my forever home 💖
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <textarea 
              rows="8"
              value={state.letterText}
              onChange={(e) => updateField('letterText', e.target.value)}
              className="builder-input min-h-52 resize-none leading-relaxed text-gray-700"
              placeholder="Dear Mom..."
            />
          </div>
        </section>

        <section className="builder-card">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-rose-500">
            <Mic size={16} /> Voice Message
          </h2>
          <p className="mt-2 text-xs leading-5 text-gray-500">Record a short message that appears in the final reveal. It makes the gift feel deeply personal.</p>
          <div className="mt-5 space-y-3">
            {state.voiceNoteSrc ? (
              <div className="rounded-3xl border border-rose-100 bg-white p-4 shadow-sm">
                <audio controls src={state.voiceNoteSrc} className="premium-audio w-full" preload="metadata" />
                <button
                  type="button"
                  onClick={deleteVoiceNote}
                  className="premium-button mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete voice note
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                className={`premium-button flex w-full items-center justify-center gap-3 rounded-3xl px-5 py-4 font-bold text-white shadow-lg ${isRecording ? 'animate-pulse bg-red-500' : 'bg-gradient-to-r from-rose-500 to-pink-500'}`}
              >
                {isRecording ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                {isRecording ? 'Stop Recording' : 'Record Voice Note'}
              </button>
            )}
            {state.voiceNoteSrc && (
              <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
                <Play className="h-4 w-4" />
                Voice note ready for Mom
              </p>
            )}
          </div>
        </section>

        <button
          type="button"
          onClick={onJumpToPreview}
          className="premium-button flex w-full items-center justify-center gap-2 rounded-3xl border border-rose-100 bg-white px-5 py-4 font-bold text-rose-700 shadow-sm transition hover:border-rose-200 hover:shadow-lg md:hidden"
        >
          <Eye className="h-5 w-5" />
          View Live Preview
        </button>
      </div>

      {/* Share / Generate Link Actions */}
      <div id="share" className="sticky bottom-0 z-30 space-y-4 border-t border-rose-100 bg-white/96 p-5 shadow-[0_-16px_50px_rgba(190,18,60,0.08)] md:p-7">
        {shareLink ? shareCard(false) : (
          <button 
            onClick={generateLink}
            disabled={isGenerating}
            className="premium-button w-full rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 py-4 font-bold text-white shadow-[0_14px_34px_rgba(244,63,94,0.28)] hover:from-rose-600 hover:to-pink-600 hover:shadow-[0_18px_44px_rgba(244,63,94,0.38)] disabled:from-rose-300 disabled:to-pink-300 disabled:cursor-wait"
          >
            {isGenerating ? (
              <span className="flex w-full flex-col items-center gap-2 px-4">
                <span className="flex items-center gap-2">
                  <span className="premium-spinner" />
                  {generationMessage || 'Creating your magical memory...✨'}
                </span>
                <span className="premium-progress w-full max-w-sm" />
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <Link2 size={20} /> Generate Gift Link
              </span>
            )}
          </button>
        )}
      </div>
      <AnimatePresence>
        {shareModalOpen && (
          <motion.div
            key="share-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4"
            onClick={() => setShareModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="click-safe w-full max-w-lg"
              onClick={(event) => event.stopPropagation()}
            >
              {shareCard(true)}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
