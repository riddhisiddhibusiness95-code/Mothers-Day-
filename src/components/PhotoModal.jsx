import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Heart, Smile, Star } from 'lucide-react';
import HeartParticles from './animations/HeartParticles';
import FallingPetals from './animations/FallingPetals';

export default function PhotoModal({ photo, caption, onClose }) {
  const [reactions, setReactions] = useState({ love: false, emotional: false, favorite: false });
  const [floatingEmojis, setFloatingEmojis] = useState([]);

  if (!photo) return null;

  const handleReaction = (type, emoji) => {
    setReactions(prev => ({ ...prev, [type]: true }));
    const id = Date.now();
    setFloatingEmojis(prev => [...prev, { id, emoji }]);
    setTimeout(() => {
      setFloatingEmojis(prev => prev.filter(e => e.id !== id));
      setReactions(prev => ({ ...prev, [type]: false }));
    }, 2000);
  };

  return (
    <AnimatePresence>
      <motion.div
        key="photo-modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/82 px-4 py-6 overflow-hidden"
        onClick={onClose}
      >
        <HeartParticles />
        <FallingPetals />
        
        {/* Floating Reaction Emojis */}
        <AnimatePresence>
          {floatingEmojis.map(({ id, emoji }) => (
            <motion.div
              key={id}
              initial={{ opacity: 0, y: 0, scale: 0.5 }}
              animate={{ opacity: 1, y: -300, scale: 2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.5, ease: 'easeOut' }}
              className="pointer-events-none absolute z-[110] text-6xl drop-shadow-2xl"
              style={{
                left: `calc(50% + ${Math.random() * 200 - 100}px)`,
                top: '60%',
              }}
            >
              {emoji}
            </motion.div>
          ))}
        </AnimatePresence>

        <motion.div
          key="photo-modal-content"
          initial={{ y: 50, scale: 0.9, opacity: 0, rotate: -2 }}
          animate={{ y: 0, scale: 1, opacity: 1, rotate: 0 }}
          exit={{ y: 30, scale: 0.9, opacity: 0, rotate: 2 }}
          transition={{ type: 'spring', damping: 25, stiffness: 120 }}
          className="relative w-full max-w-5xl max-h-[95vh] overflow-y-auto rounded-[3rem] border border-white/20 bg-white/12 shadow-[0_0_100px_rgba(251,113,133,0.3)] p-6 md:p-12 flex flex-col md:flex-row gap-8 lg:gap-16 scrollbar-hide"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-6 right-6 z-20 rounded-full bg-white/20 p-4 text-white transition-all hover:bg-white hover:text-rose-600 hover:scale-110 shadow-xl"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Left Column: Photo */}
          <div className="flex-1 flex flex-col items-center justify-center mt-6 md:mt-0">
            <motion.div
              animate={{ y: [-5, 5, -5] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="relative w-full max-w-sm bg-[#faf9f6] p-5 pb-20 rounded-xl shadow-[0_40px_80px_rgba(0,0,0,0.5)] rotate-[-3deg] hover:rotate-0 transition-all duration-700 group"
            >
              {/* Decorative tape */}
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 w-40 h-10 bg-white/65 rotate-3 shadow-sm border border-white/50" />
              
              <div className="overflow-hidden rounded-lg relative aspect-[4/5] border border-gray-200">
                <motion.img
                  src={photo}
                  alt={caption}
                  whileHover={{ scale: 1.15 }}
                  transition={{ duration: 1.5, ease: 'easeOut' }}
                  className="w-full h-full object-cover"
                />
                {/* Cinematic glow inside photo frame */}
                <div className="absolute inset-0 bg-gradient-to-t from-rose-900/40 via-transparent to-transparent mix-blend-overlay pointer-events-none" />
              </div>
              
              <p className="absolute bottom-5 left-0 right-0 text-center font-['Dancing_Script'] text-3xl md:text-4xl text-gray-800 drop-shadow-sm px-4">
                {caption}
              </p>

              {/* Scrapbook stickers */}
              <motion.div 
                whileHover={{ rotate: 15, scale: 1.2 }}
                className="absolute -bottom-8 -right-8 text-6xl rotate-12 drop-shadow-2xl cursor-pointer"
              >
                🌸
              </motion.div>
              <motion.div 
                whileHover={{ rotate: -15, scale: 1.2 }}
                className="absolute -top-6 -left-6 text-5xl -rotate-12 drop-shadow-2xl cursor-pointer"
              >
                ✨
              </motion.div>
            </motion.div>
          </div>

          {/* Right Column: Content */}
          <div className="flex-1 flex flex-col text-white justify-center py-4">
            <div className="mb-8">
              <h2 className="text-4xl md:text-6xl font-extrabold font-['Outfit'] bg-clip-text text-transparent bg-gradient-to-r from-pink-100 to-rose-200 leading-tight drop-shadow-2xl mb-4">
                {caption || 'A Beautiful Memory'} ❤️
              </h2>
            </div>

            <div className="relative bg-white/8 border border-white/10 rounded-3xl p-8 mb-8 shadow-[inset_0_2px_20px_rgba(255,255,255,0.1)]">
              <h3 className="text-xs md:text-sm uppercase tracking-[0.2em] text-rose-200/80 mb-4 font-semibold flex items-center gap-2">
                <span className="w-6 h-[1px] bg-rose-200/50"></span>
                Saved Forever
                <span className="w-6 h-[1px] bg-rose-200/50"></span>
              </h3>
              <p className="text-2xl md:text-3xl leading-relaxed text-rose-50 font-['Dancing_Script']">
                Every photograph holds a little piece of love. This one is here to remind you how deeply you are cherished.
              </p>
            </div>

            {/* Reactions */}
            <div className="flex flex-col sm:flex-row items-center gap-4 mt-auto">
              <div className="flex w-full gap-3 justify-center">
                {[
                  { type: 'love', icon: <Heart className="w-6 h-6" />, emoji: '❤️' },
                  { type: 'emotional', icon: <Smile className="w-6 h-6" />, emoji: '🥹' },
                  { type: 'favorite', icon: <Star className="w-6 h-6" />, emoji: '🌸' },
                ].map(({ type, icon, emoji }) => (
                  <button
                    key={type}
                    onClick={() => handleReaction(type, emoji)}
                    className={`relative p-4 rounded-2xl transition-all duration-300 ${
                      reactions[type]
                        ? 'bg-rose-500/40 border-rose-400 scale-110 shadow-[0_0_20px_rgba(251,113,133,0.5)]'
                        : 'bg-white/5 border-white/10 hover:bg-white/15 shadow-lg'
                    } border text-rose-200`}
                  >
                    <motion.div whileTap={{ scale: 0.7 }}>{icon}</motion.div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
