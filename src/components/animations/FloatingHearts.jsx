import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';

export default function FloatingHearts({ color = '#fb7185' }) {
  const [hearts, setHearts] = useState([]);

  useEffect(() => {
    // Generate initial hearts
    const newHearts = Array.from({ length: 15 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100, // percentage
      size: Math.random() * 20 + 10, // 10-30px
      delay: Math.random() * 5,
      duration: Math.random() * 10 + 15, // 15-25s
    }));
    setHearts(newHearts);
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {hearts.map((heart) => (
        <motion.div
          key={heart.id}
          className="absolute bottom-[-50px]"
          style={{ left: `${heart.x}%` }}
          animate={{
            y: ['0vh', '-120vh'],
            x: [0, Math.random() * 50 - 25, Math.random() * 50 - 25, 0],
            rotate: [0, 90, 180, 270, 360],
            opacity: [0, 0.6, 0.6, 0],
          }}
          transition={{
            duration: heart.duration,
            delay: heart.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          <Heart 
            size={heart.size} 
            color={color} 
            fill={color} 
            className="opacity-40 blur-[1px]" 
          />
        </motion.div>
      ))}
    </div>
  );
}
