import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export default function HeartParticles() {
  const [hearts, setHearts] = useState([]);

  useEffect(() => {
    const newHearts = Array.from({ length: 18 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 3,
      duration: Math.random() * 10 + 8,
      size: Math.random() * 16 + 12,
    }));
    setHearts(newHearts);
  }, []);

  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
      {hearts.map((heart) => (
        <motion.div
          key={heart.id}
          className="absolute"
          style={{ left: `${heart.left}%`, bottom: '-20px' }}
          animate={{
            y: ['0vh', '110vh'],
            opacity: [0, 0.8, 0],
            x: [0, Math.random() * 40 - 20, 0],
          }}
          transition={{
            duration: heart.duration,
            delay: heart.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <div
            style={{ width: heart.size, height: heart.size }}
            className="rounded-full bg-pink-300/80 flex items-center justify-center text-white shadow-[0_0_20px_rgba(244,63,94,0.3)]"
          >
            ❤️
          </div>
        </motion.div>
      ))}
    </div>
  );
}
