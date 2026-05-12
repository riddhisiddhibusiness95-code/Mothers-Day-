import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export default function FallingPetals() {
  const [petals, setPetals] = useState([]);

  useEffect(() => {
    const newPetals = Array.from({ length: 20 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      size: Math.random() * 15 + 8,
      delay: Math.random() * 3,
      duration: Math.random() * 8 + 12,
      opacity: Math.random() * 0.5 + 0.3,
      rotation: Math.random() * 360,
    }));
    setPetals(newPetals);
  }, []);

  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
      {petals.map((petal) => (
        <motion.div
          key={petal.id}
          className="absolute"
          style={{
            left: `${petal.x}%`,
            top: '-20px',
            width: `${petal.size}px`,
            height: `${petal.size}px`,
          }}
          animate={{
            y: ['0vh', '110vh'],
            x: [0, Math.random() * 100 - 50, Math.random() * 100 - 50, 0],
            rotate: [0, Math.random() * 720, Math.random() * 1080],
            opacity: [0, petal.opacity, petal.opacity, 0],
          }}
          transition={{
            duration: petal.duration,
            delay: petal.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <circle cx="50" cy="20" r="15" fill="#f472b6" opacity="0.7" />
            <circle cx="20" cy="50" r="15" fill="#ec4899" opacity="0.7" />
            <circle cx="80" cy="50" r="15" fill="#f472b6" opacity="0.7" />
            <circle cx="35" cy="80" r="15" fill="#ec4899" opacity="0.7" />
            <circle cx="65" cy="80" r="15" fill="#f472b6" opacity="0.7" />
            <circle cx="50" cy="50" r="12" fill="#fbcfe8" opacity="0.9" />
          </svg>
        </motion.div>
      ))}
    </div>
  );
}
