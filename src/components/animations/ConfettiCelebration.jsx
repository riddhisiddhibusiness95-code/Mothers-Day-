import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export default function ConfettiCelebration() {
  const [confetti, setConfetti] = useState([]);

  useEffect(() => {
    const newConfetti = Array.from({ length: 50 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: -10,
      delay: Math.random() * 0.5,
      duration: Math.random() * 2 + 2,
      rotation: Math.random() * 360,
    }));
    setConfetti(newConfetti);
  }, []);

  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
      {confetti.map((conf) => (
        <motion.div
          key={conf.id}
          initial={{ x: `${conf.x}%`, y: `${conf.y}%`, rotate: conf.rotation, opacity: 1 }}
          animate={{
            y: '120%',
            rotate: conf.rotation + 360,
            opacity: 0,
          }}
          transition={{
            duration: conf.duration,
            delay: conf.delay,
            ease: 'easeIn',
          }}
          className="absolute text-2xl"
        >
          {['🎉', '💖', '✨', '🌸', '💝'][Math.floor(Math.random() * 5)]}
        </motion.div>
      ))}
    </div>
  );
}
