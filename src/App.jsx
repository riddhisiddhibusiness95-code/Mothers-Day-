import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Routes, Route, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Builder from './components/Builder';
import ErrorBoundary from './components/ErrorBoundary';
import LandingPage from './components/LandingPage';
import Home from './components/Home';
import { Eye, Menu, Palette, Share2, X } from 'lucide-react';
import { useCard } from './context/CardContext';

const resetBrowserGiftState = () => {
  console.log('[CreateAnother] Clearing browser gift state...');
  localStorage.clear();
  sessionStorage.clear();
  window.dispatchEvent(new CustomEvent('mothers-day-reset'));
  if (window.location.search) {
    window.history.replaceState({}, '', window.location.pathname);
    console.log('[CreateAnother] Query params cleared');
  }
};

function App() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setIsReady(true);
  }, []);

  if (!isReady) {
    return (
      <div className="flex min-h-screen w-screen items-center justify-center bg-[#fff7f8] px-6 text-center">
        <div className="w-full max-w-md rounded-[2rem] border border-rose-100 bg-white p-8 shadow-[0_24px_80px_rgba(190,18,60,0.14)]">
          <div className="mx-auto mb-5 h-14 w-14 animate-pulse rounded-2xl bg-rose-500 text-2xl flex items-center justify-center text-white">💖</div>
          <h1 className="text-3xl font-extrabold text-[#381227]">Start creating your surprise 💖</h1>
          <p className="mt-3 text-sm leading-6 text-gray-600">Preparing your Mother’s Day experience...</p>
          <div className="mt-6 space-y-3">
            <div className="h-3 rounded-full bg-rose-100" />
            <div className="h-3 w-2/3 rounded-full bg-rose-100" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen min-h-screen overflow-x-hidden bg-[#110216]">
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/create" element={<EditorRoute />} />
          <Route path="/preview" element={<PreviewRoute />} />
          <Route path="/gift/:id" element={<GiftRoute />} />
          <Route path="*" element={<NotFoundRoute />} />
        </Routes>
      </ErrorBoundary>
    </div>
  );
}

// Components for routes
function HomeRoute() {
  const navigate = useNavigate();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Home onStart={() => navigate('/create')} />
    </motion.div>
  );
}

function EditorRoute() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeEditorSection, setActiveEditorSection] = useState('customize');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const { resetCard } = useCard();
  const navigate = useNavigate();
  const resetTimeoutRef = useRef(null);

  useEffect(() => () => window.clearTimeout(resetTimeoutRef.current), []);

  const jumpTo = (sectionId) => {
    setMenuOpen(false);
    setActiveEditorSection(sectionId);
    if (sectionId === 'preview') {
      setPreviewOpen(true);
      return;
    }

    if (sectionId === 'share') {
      window.dispatchEvent(new CustomEvent('mothers-day-open-share'));
    }
    requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const closeBuilder = () => {
    navigate('/');
  };

  const handleCreateAnother = () => {
    console.log('[CreateAnother] Starting full reset from editor route...');
    try {
      setIsResetting(true);
      window.clearTimeout(resetTimeoutRef.current);
      resetTimeoutRef.current = window.setTimeout(() => {
        resetCard();
        resetBrowserGiftState();
        setPreviewOpen(false);
        setMenuOpen(false);
        setActiveEditorSection('customize');
        navigate('/create', { replace: true });
        setIsResetting(false);
        console.log('[CreateAnother] Reset successful. Editor reset complete; navigated to /create');
      }, 320);
    } catch (error) {
      setIsResetting(false);
      console.error('[CreateAnother] Editor reset failed:', error);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className={`fixed inset-0 z-50 overflow-y-auto bg-[#fff7f8] font-sans scroll-smooth ${isResetting ? 'reset-fade' : ''}`}
    >
      <nav className="sticky top-0 z-[80] border-b border-rose-100/80 bg-white/95 px-4 py-3 shadow-[0_14px_40px_rgba(190,18,60,0.08)] md:px-6">
        <div className="mx-auto flex max-w-[1680px] items-center justify-between gap-4">
          <button
            onClick={() => jumpTo('customize')}
            className="flex items-center gap-2 text-base font-extrabold text-[#381227] md:text-xl"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-500 text-white shadow-lg shadow-rose-500/25">💖</span>
            <span>Mother’s Day Creator</span>
          </button>

          <div className="hidden items-center gap-2 md:flex">
            <button onClick={() => jumpTo('preview')} className={`editor-nav-button ${activeEditorSection === 'preview' ? 'editor-nav-button-active' : ''}`}><Eye className="h-4 w-4" />Preview</button>
            <button onClick={() => jumpTo('customize')} className={`editor-nav-button ${activeEditorSection === 'customize' ? 'editor-nav-button-active' : ''}`}><Palette className="h-4 w-4" />Customize</button>
            <button onClick={() => jumpTo('share')} className={`editor-nav-button ${activeEditorSection === 'share' ? 'editor-nav-button-active' : ''}`}><Share2 className="h-4 w-4" />Share</button>
            <button onClick={closeBuilder} className="editor-close-button"><X className="h-4 w-4" />Close</button>
          </div>

          <button
            onClick={() => setMenuOpen((value) => !value)}
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-100 bg-white text-rose-700 shadow-sm md:hidden"
            aria-label="Open menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="mx-auto mt-3 grid max-w-[1680px] gap-2 rounded-3xl border border-rose-100 bg-white p-3 shadow-xl md:hidden">
            <button onClick={() => jumpTo('customize')} className="mobile-nav-button">Customize</button>
            <button onClick={() => jumpTo('preview')} className="mobile-nav-button">Preview</button>
            <button onClick={() => jumpTo('share')} className="mobile-nav-button">Share</button>
            <button onClick={closeBuilder} className="mobile-nav-button text-rose-700">Close</button>
          </div>
        )}
      </nav>

      <div className="mx-auto grid w-full max-w-[1680px] gap-5 p-4 md:grid-cols-[minmax(390px,520px)_minmax(0,1fr)] md:p-6">
        <section id="customize" className="app-builder-panel">
          <Builder onJumpToPreview={() => jumpTo('preview')} />
        </section>

        <section id="preview" className="app-preview-shell">
          <div className="preview-phone-frame">
            <LandingPage isPreviewMode={true} onOpenBuilder={handleCreateAnother} />
          </div>
        </section>
      </div>
      <AnimatePresence>
        {previewOpen && (
          <motion.div
            key="fullscreen-preview"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="fixed inset-0 z-[95] bg-[#110216]"
          >
            <button
              type="button"
              onClick={() => {
                setPreviewOpen(false);
                setActiveEditorSection('customize');
              }}
              className="click-safe fixed right-4 top-4 z-[110] flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-rose-700 shadow-[0_18px_60px_rgba(255,255,255,0.2)]"
            >
              <X className="h-4 w-4" />
              Exit Preview
            </button>
            <LandingPage isPreviewMode={true} onOpenBuilder={handleCreateAnother} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function PreviewRoute() {
  const { resetCard } = useCard();
  const navigate = useNavigate();
  const [isResetting, setIsResetting] = useState(false);
  const resetTimeoutRef = useRef(null);

  useEffect(() => () => window.clearTimeout(resetTimeoutRef.current), []);
  
  const handleCreateAnother = () => {
    console.log('[CreateAnother] Starting full reset...');
    
    try {
      setIsResetting(true);
      window.clearTimeout(resetTimeoutRef.current);
      resetTimeoutRef.current = window.setTimeout(() => {
        resetCard();
        resetBrowserGiftState();
        navigate('/create', { replace: true });
        setIsResetting(false);
        console.log('[CreateAnother] Reset successful. Navigation to /create complete');
      }, 320);
    } catch (err) {
      setIsResetting(false);
      console.error('[CreateAnother] Error during reset:', err);
    }
  };
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className={isResetting ? 'reset-fade' : ''}
    >
      <LandingPage isPreviewMode={true} onOpenBuilder={handleCreateAnother} />
    </motion.div>
  );
}

function GiftRoute() {
  const { id } = useParams();
  const { loadFromGiftId, resetCard } = useCard();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading');
  const [isResetting, setIsResetting] = useState(false);
  const resetTimeoutRef = useRef(null);

  useEffect(() => {
    let isActive = true;
    setStatus('loading');
    const init = async () => {
      try {
        const success = await loadFromGiftId(id);
        if (!isActive) return;
        setStatus(success ? 'success' : 'error');
      } catch (error) {
        console.error('[GiftRoute] Failed to load gift:', error);
        if (isActive) setStatus('error');
      }
    };

    init();
    return () => {
      isActive = false;
    };
  }, [id, loadFromGiftId]);

  useEffect(() => () => window.clearTimeout(resetTimeoutRef.current), []);

  const handleCreateAnother = useCallback(() => {
    console.log('[CreateAnother] Starting full reset from gift route...');
    setIsResetting(true);
    window.clearTimeout(resetTimeoutRef.current);
    resetTimeoutRef.current = window.setTimeout(() => {
      resetCard();
      resetBrowserGiftState();
      navigate('/create', { replace: true });
      setIsResetting(false);
      console.log('[CreateAnother] Reset successful. Gift route reset complete; navigated to /create');
    }, 320);
  }, [navigate, resetCard]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen w-screen items-center justify-center bg-[#fff7f8]">
        <div className="h-14 w-14 animate-pulse rounded-2xl bg-rose-500 text-2xl flex items-center justify-center text-white">💖</div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
        className="flex min-h-screen items-center justify-center bg-[linear-gradient(145deg,#160015,#5d0b38_52%,#ffedf3)] px-6 text-center"
      >
        <div className="max-w-lg rounded-[2rem] border border-white/20 bg-white/14 p-8 text-white shadow-[0_32px_100px_rgba(18,0,15,0.32)]">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-white/18 text-3xl shadow-xl">💝</div>
          <p className="text-xs font-bold uppercase tracking-[0.35em] text-pink-100/80">Gift not found</p>
          <h1 className="mt-4 text-4xl font-extrabold">This surprise could not be opened</h1>
          <p className="mt-4 text-sm leading-7 text-rose-50/85">
            The link is missing its saved gift data or was created in another browser.
          </p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className={isResetting ? 'reset-fade' : ''}
    >
      <LandingPage isViewMode={true} onOpenBuilder={handleCreateAnother} />
    </motion.div>
  );
}

function NotFoundRoute() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen items-center justify-center bg-[linear-gradient(145deg,#160015,#5d0b38_52%,#ffedf3)] px-6 text-center">
      <div className="max-w-lg rounded-[2rem] border border-white/20 bg-white/14 p-8 text-white shadow-[0_32px_100px_rgba(18,0,15,0.32)]">
        <h1 className="text-4xl font-extrabold">Page Not Found</h1>
        <button onClick={() => navigate('/')} className="mt-7 rounded-full bg-white px-7 py-4 font-extrabold text-rose-700 shadow-[0_18px_60px_rgba(255,255,255,0.18)]">Go Home</button>
      </div>
    </div>
  );
}

export default App;
