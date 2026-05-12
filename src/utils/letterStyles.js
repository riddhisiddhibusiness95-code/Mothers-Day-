export const DEFAULT_LETTER_STYLE = 'elegant-calligraphy';

export const LETTER_STYLES = [
  {
    id: 'elegant-calligraphy',
    label: 'Elegant Calligraphy',
    description: 'Luxury feminine handwriting',
    fontFamily: "'Great Vibes', 'Dancing Script', cursive",
    googleFamily: 'Great+Vibes',
    fontWeight: 400,
    letterSpacing: '0',
    lineHeight: 1.85,
  },
  {
    id: 'classic-serif',
    label: 'Classic Serif',
    description: 'Timeless book-style emotion',
    fontFamily: "'Playfair Display', Georgia, serif",
    googleFamily: 'Playfair+Display:wght@500;600;700',
    fontWeight: 600,
    letterSpacing: '0',
    lineHeight: 1.8,
  },
  {
    id: 'modern-minimal',
    label: 'Modern Minimal',
    description: 'Clean premium simplicity',
    fontFamily: "'Inter', 'Outfit', sans-serif",
    googleFamily: 'Inter:wght@400;500;600',
    fontWeight: 500,
    letterSpacing: '0',
    lineHeight: 1.9,
  },
  {
    id: 'handwritten-personal',
    label: 'Handwritten Personal',
    description: 'Diary-like and intimate',
    fontFamily: "'Caveat', 'Dancing Script', cursive",
    googleFamily: 'Caveat:wght@500;600;700',
    fontWeight: 600,
    letterSpacing: '0',
    lineHeight: 1.65,
  },
  {
    id: 'cute-soft-style',
    label: 'Cute Soft Style',
    description: 'Warm rounded sweetness',
    fontFamily: "'Nunito', 'Outfit', sans-serif",
    googleFamily: 'Nunito:wght@500;600;700',
    fontWeight: 600,
    letterSpacing: '0',
    lineHeight: 1.85,
  },
  {
    id: 'luxury-editorial',
    label: 'Luxury Editorial',
    description: 'Magazine-inspired romance',
    fontFamily: "'Cormorant Garamond', 'Playfair Display', serif",
    googleFamily: 'Cormorant+Garamond:wght@500;600;700',
    fontWeight: 600,
    letterSpacing: '0.01em',
    lineHeight: 1.75,
  },
  {
    id: 'vintage-love-letter',
    label: 'Vintage Love Letter',
    description: 'Old handwritten tenderness',
    fontFamily: "'Homemade Apple', 'Dancing Script', cursive",
    googleFamily: 'Homemade+Apple',
    fontWeight: 400,
    letterSpacing: '0',
    lineHeight: 1.95,
  },
];

export const getLetterStyle = (styleId) =>
  LETTER_STYLES.find((style) => style.id === styleId) || LETTER_STYLES[0];

const loadedFontIds = new Set();

export const loadLetterStyleFont = (styleId) => {
  if (typeof document === 'undefined') return;

  const style = getLetterStyle(styleId);
  if (loadedFontIds.has(style.id) || document.getElementById(`letter-font-${style.id}`)) {
    loadedFontIds.add(style.id);
    return;
  }

  const link = document.createElement('link');
  link.id = `letter-font-${style.id}`;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${style.googleFamily}&display=swap`;
  document.head.appendChild(link);
  loadedFontIds.add(style.id);
};

export const loadAllLetterStyleFonts = () => {
  const loadAll = () => LETTER_STYLES.forEach((style) => loadLetterStyleFont(style.id));

  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    window.requestIdleCallback(loadAll, { timeout: 1800 });
    return;
  }

  window.setTimeout(loadAll, 250);
};
