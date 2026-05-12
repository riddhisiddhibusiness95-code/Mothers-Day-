import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Heart, ArrowRight } from 'lucide-react';
import FloatingParticles from './animations/FloatingParticles';
import FallingPetals from './animations/FallingPetals';

export default function Home({ onStart }) {
  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center overflow-hidden bg-[#1a051d]">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-900/40 via-[#1a051d] to-[#110216]" />
      
      <FloatingParticles />
      <FallingPetals />
      
      <div className="relative z-10 max-w-5xl mx-auto px-6 text-center flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="mb-8"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-300 font-medium tracking-widest uppercase text-xs md:text-sm shadow-[0_0_20px_rgba(244,63,94,0.1)]">
            <Sparkles className="w-4 h-4" />
            <span>The Perfect Mother's Day Gift</span>
            <Sparkles className="w-4 h-4" />
          </div>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2, ease: 'easeOut' }}
          className="text-5xl md:text-7xl lg:text-8xl font-extrabold text-transparent bg-clip-text bg-gradient-to-br from-white via-rose-100 to-rose-300 tracking-tight leading-tight drop-shadow-[0_0_40px_rgba(244,63,94,0.3)] mb-8"
        >
          Make Her Feel <br /> Truly Special.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.4, ease: 'easeOut' }}
          className="text-lg md:text-2xl text-rose-100/70 max-w-2xl font-light leading-relaxed mb-12"
        >
          Create a magical, interactive cinematic story personalized just for your mother. Share memories, voice notes, and beautiful animations in seconds.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.6, ease: 'easeOut', type: 'spring', damping: 20 }}
        >
          <button
            onClick={onStart}
            className="group relative inline-flex items-center gap-4 px-10 py-5 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 text-white text-xl font-bold shadow-[0_0_60px_rgba(244,63,94,0.4)] hover:shadow-[0_0_80px_rgba(244,63,94,0.6)] hover:scale-105 transition-all duration-300 overflow-hidden"
          >
            <div className="absolute inset-0 bg-white/20 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-in-out" />
            <span className="relative z-10 flex items-center gap-3">
              Create Your Surprise <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
            </span>
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1 }}
          className="mt-20 flex gap-8 items-center justify-center opacity-60 grayscale hover:grayscale-0 transition-all duration-500"
        >
          <div className="flex flex-col items-center gap-2">
            <Heart className="w-8 h-8 text-rose-400" />
            <span className="text-xs text-rose-200 uppercase tracking-widest">100% Free</span>
          </div>
          <div className="w-px h-8 bg-white/20" />
          <div className="flex flex-col items-center gap-2">
            <Sparkles className="w-8 h-8 text-pink-400" />
            <span className="text-xs text-rose-200 uppercase tracking-widest">Magical</span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
