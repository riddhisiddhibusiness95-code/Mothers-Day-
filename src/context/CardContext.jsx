import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { saveGiftToFirebase, getGiftFromFirebase, uploadBase64ToStorage } from '../utils/firebase';
import { DEFAULT_LETTER_STYLE } from '../utils/letterStyles';
import { stableStringify, withTimeout } from '../utils/async';

const CardContext = createContext();
const PRIMARY_MUSIC_SRC = '/music/meri-pyari-maa.mp3';

export const useCard = () => useContext(CardContext);

const memoryImage = (title, from, to) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="900" height="1100" viewBox="0 0 900 1100">
      <defs>
        <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
          <stop stop-color="${from}" />
          <stop offset="1" stop-color="${to}" />
        </linearGradient>
        <radialGradient id="r" cx="50%" cy="28%" r="60%">
          <stop stop-color="rgba(255,255,255,0.8)" />
          <stop offset="1" stop-color="rgba(255,255,255,0)" />
        </radialGradient>
      </defs>
      <rect width="900" height="1100" fill="url(#g)" />
      <rect width="900" height="1100" fill="url(#r)" />
      <circle cx="198" cy="220" r="92" fill="rgba(255,255,255,0.28)" />
      <circle cx="702" cy="780" r="160" fill="rgba(255,255,255,0.18)" />
      <path d="M450 726c-118-83-196-151-196-251 0-75 56-128 126-128 39 0 70 18 70 18s31-18 70-18c70 0 126 53 126 128 0 100-78 168-196 251z" fill="rgba(255,255,255,0.82)" />
      <text x="450" y="910" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="54" font-weight="800" fill="rgba(68,18,42,0.86)">${title}</text>
    </svg>
  `)}`;

const createDefaultState = () => ({
  motherName: '',
  senderName: '',
  bouquetNotes: ['', '', '', ''],
  gallery: [
    { src: null, caption: '' },
    { src: null, caption: '' },
    { src: null, caption: '' },
    { src: null, caption: '' },
  ],
  letterText: '',
  letterStyle: DEFAULT_LETTER_STYLE,
  musicSrc: PRIMARY_MUSIC_SRC,
  voiceNoteSrc: null,
  theme: 'Romantic Pink'
});

const defaultState = createDefaultState();
const GENERATION_TIMEOUT_MS = 45000;
const UPLOAD_TIMEOUT_MS = 30000;
const FIRESTORE_TIMEOUT_MS = 15000;

const base64UrlEncode = (value) =>
  btoa(unescape(encodeURIComponent(value)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const base64UrlDecode = (value) => {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
  return decodeURIComponent(escape(atob(padded)));
};

const encodeGiftSnapshot = (snapshot) => `v2_${compressToEncodedURIComponent(JSON.stringify(snapshot))}`;

const decodeGiftSnapshot = (giftId) => {
  if (giftId.startsWith('v2_')) {
    const decompressed = decompressFromEncodedURIComponent(giftId.slice(3));
    if (!decompressed) throw new Error('Gift data could not be decompressed');
    return JSON.parse(decompressed);
  }

  return JSON.parse(base64UrlDecode(giftId));
};

const createGiftSnapshot = (state) => ({
  ...createDefaultState(),
  ...state,
  childName: state.senderName || state.childName || '',
  photos: state.gallery || createDefaultState().gallery,
  notes: state.bouquetNotes || createDefaultState().bouquetNotes,
  memories: state.gallery || createDefaultState().gallery,
  letter: state.letterText || '',
  letterStyle: state.letterStyle || DEFAULT_LETTER_STYLE,
  voiceNote: state.voiceNoteSrc || null,
  createdAt: state.createdAt || Date.now(),
  musicSrc: state.musicSrc || PRIMARY_MUSIC_SRC,
  gallery: Array.from({ length: 4 }, (_, index) => {
    const fallback = createDefaultState().gallery[index % createDefaultState().gallery.length];
    const item = state.gallery?.[index] || fallback;
    return {
      src: item?.src || fallback.src,
      caption: item?.caption || fallback.caption,
    };
  }),
  bouquetNotes: state.bouquetNotes || createDefaultState().bouquetNotes,
  voiceNoteSrc: state.voiceNoteSrc || null,
});

export const CardProvider = ({ children }) => {
  const [state, setState] = useState(createDefaultState);
  const generationPromiseRef = useRef(null);
  const generatedGiftRef = useRef(null);

  const updateField = useCallback((field, value) => {
    setState((prev) => ({ ...prev, [field]: value }));
  }, []);

  const updateGalleryItem = useCallback((index, newSrc, newCaption) => {
    setState((prev) => {
      const newGallery = [...prev.gallery];
      newGallery[index] = { 
        ...newGallery[index], 
        src: newSrc !== undefined ? newSrc : newGallery[index].src, 
        caption: newCaption !== undefined ? newCaption : newGallery[index].caption 
      };
      return { ...prev, gallery: newGallery };
    });
  }, []);

  const updateBouquetNote = useCallback((index, value) => {
    setState((prev) => {
      const newNotes = [...prev.bouquetNotes];
      newNotes[index] = value;
      return { ...prev, bouquetNotes: newNotes };
    });
  }, []);

  const loadFromUrlData = useCallback((base64Data) => {
    try {
      console.log('[GiftLoader] Loading gift data from URL payload');
      const parsed = decodeGiftSnapshot(base64Data);
      setState(createGiftSnapshot(parsed));
      return true;
    } catch (error) {
      console.error('[GiftLoader] Failed to load URL payload:', error);
      return false;
    }
  }, []);

  const createGiftId = useCallback(async () => {
    if (generationPromiseRef.current) {
      console.warn('[GiftPipeline] Duplicate generation blocked; returning active pipeline promise.');
      return generationPromiseRef.current;
    }

    const runPipeline = async () => {
      const snapshot = createGiftSnapshot(state);
      const snapshotKey = stableStringify(snapshot);
      if (generatedGiftRef.current?.snapshotKey === snapshotKey) {
        console.log(`[GiftPipeline] Reusing existing generated gift ID: ${generatedGiftRef.current.giftId}`);
        return generatedGiftRef.current.giftId;
      }

      const giftId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);

      console.log(`[GiftPipeline] Starting centralized gift creation pipeline with ID: ${giftId}`);

      try {
        const uploadImage = async (item, idx) => {
          console.log(`[GiftPipeline] Uploading image ${idx}...`);
          const ext = item.src.split(';')[0].split('/')[1]?.split('+')[0] || 'jpeg';
          const url = await withTimeout(
            uploadBase64ToStorage(giftId, item.src, `memory-${idx}-${Date.now()}.${ext}`),
            UPLOAD_TIMEOUT_MS,
            `Image ${idx} upload`
          );
          if (!url) throw new Error(`Image ${idx} upload did not return a URL`);
          snapshot.gallery[idx].src = url;
          console.log(`[GiftPipeline] Image ${idx} uploaded: ${url}`);
          return url;
        };

        const imageUploadPromises = (snapshot.gallery || [])
          .map((item, idx) => ({ item, idx }))
          .filter(({ item }) => item?.src?.startsWith('data:') && !item.src.includes('svg'))
          .map(({ item, idx }) => uploadImage(item, idx));

        console.log(`[GiftPipeline] Phase 1: uploading ${imageUploadPromises.length} image(s).`);
        await withTimeout(Promise.all(imageUploadPromises), UPLOAD_TIMEOUT_MS, 'Image uploads');
        console.log('[GiftPipeline] Phase 1 complete: all image uploads finished.');

        const audioUploadPromises = [];
        if (snapshot.voiceNoteSrc?.startsWith('data:')) {
          console.log('[GiftPipeline] Phase 2: uploading voice note...');
          const ext = snapshot.voiceNoteSrc.split(';')[0].split('/')[1]?.split(';')[0] || 'webm';
          audioUploadPromises.push(
            withTimeout(
              uploadBase64ToStorage(giftId, snapshot.voiceNoteSrc, `voice-note-${Date.now()}.${ext}`),
              UPLOAD_TIMEOUT_MS,
              'Voice note upload'
            ).then((voiceUrl) => {
              if (!voiceUrl) throw new Error('Voice note upload did not return a URL');
              snapshot.voiceNoteSrc = voiceUrl;
              snapshot.voiceNote = voiceUrl;
              console.log(`[GiftPipeline] Voice note uploaded: ${voiceUrl}`);
              return voiceUrl;
            })
          );
          await withTimeout(Promise.all(audioUploadPromises), UPLOAD_TIMEOUT_MS, 'Audio uploads');
          console.log('[GiftPipeline] Phase 2 complete: all audio uploads finished.');
        } else {
          console.log('[GiftPipeline] Phase 2 skipped: no local voice note to upload.');
        }

        snapshot.photos = snapshot.gallery;
        snapshot.memories = snapshot.gallery;
        snapshot.voiceNote = snapshot.voiceNoteSrc || null;

        console.log('[GiftPipeline] Phase 3: saving Firestore document...');
        const saved = await withTimeout(saveGiftToFirebase(giftId, snapshot), FIRESTORE_TIMEOUT_MS, 'Firestore write');
        if (!saved) throw new Error('Firestore save failed');

        console.log(`[GiftPipeline] Pipeline complete. Generated giftId: ${giftId}`);
        generatedGiftRef.current = { giftId, snapshotKey };
        return giftId;
      } catch (err) {
        console.error('[GiftPipeline] Pipeline failed:', err);
        throw new Error(`Gift creation failed: ${err.message}`);
      } finally {
        generationPromiseRef.current = null;
        console.log('[GiftPipeline] Pipeline finalized; generation lock cleared.');
      }
    };

    generationPromiseRef.current = withTimeout(runPipeline(), GENERATION_TIMEOUT_MS, 'Gift generation');
    return generationPromiseRef.current;
  }, [state]);

  const createGiftPayload = useCallback(() => {
    const snapshot = createGiftSnapshot(state);
    return encodeGiftSnapshot(snapshot);
  }, [state]);

  const loadFromGiftId = useCallback(async (giftId) => {
    try {
      console.log(`[GiftLoader] Loading gift by ID: ${giftId}`);
      const firebaseData = await withTimeout(getGiftFromFirebase(giftId), 15000, 'Gift load');
      if (firebaseData) {
        setState(createGiftSnapshot(firebaseData));
        return true;
      }
    } catch (e) {
      console.error('[GiftLoader] Error loading from Firebase:', e);
    }
    return false;
  }, []);

  const resetCard = useCallback(() => {
    console.log('[Reset] Resetting React card state');
    generationPromiseRef.current = null;
    generatedGiftRef.current = null;
    setState(createDefaultState());
  }, []);

  return (
    <CardContext.Provider value={{ state, updateField, updateGalleryItem, updateBouquetNote, loadFromUrlData, createGiftId, createGiftPayload, loadFromGiftId, resetCard }}>
      {children}
    </CardContext.Provider>
  );
};
