import React from 'react';
import { motion } from 'motion/react';
import { Card as CardType } from '../pokerLogic';

interface CardProps {
  card?: CardType;
  hidden?: boolean;
  className?: string;
  index?: number;
}

const Card: React.FC<CardProps> = ({ card, hidden = false, className = '', index = 0 }) => {
  const suitSymbols: Record<string, string> = {
    hearts: '♥',
    diamonds: '♦',
    clubs: '♣',
    spades: '♠',
  };

  const suitColors: Record<string, string> = {
    hearts: 'text-red-600',
    diamonds: 'text-red-600',
    clubs: 'text-zinc-900',
    spades: 'text-zinc-900',
  };

  if (hidden || !card) {
    return (
      <motion.div
        initial={{ scale: 0.8, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05, type: 'spring', stiffness: 300, damping: 25 }}
        className={`w-8 h-12 sm:w-20 sm:h-28 bg-[#1a1a1a] border-2 border-gold/40 rounded-lg sm:rounded-xl flex items-center justify-center shadow-[0_10px_20px_rgba(0,0,0,0.6)] relative overflow-hidden ${className}`}
      >
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20" />
        <div className="absolute inset-2 border border-gold/20 rounded-lg bg-gradient-to-br from-gold/10 to-transparent" />
        <div className="w-6 h-6 sm:w-16 sm:h-16 border-2 border-gold/30 rounded-full flex items-center justify-center bg-zinc-900 shadow-inner relative z-10">
          <div className="w-3 h-3 sm:w-8 sm:h-8 border border-gold/20 rounded-full bg-gold/5" />
          <div className="absolute inset-0 flex items-center justify-center text-gold/20 font-serif italic font-black text-[6px] sm:text-xs">GC</div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ scale: 0.5, opacity: 0, y: 20, rotateY: 180 }}
      animate={{ scale: 1, opacity: 1, y: 0, rotateY: 0 }}
      whileHover={{ y: -10, scale: 1.05, zIndex: 50 }}
      transition={{ 
        delay: index * 0.05, 
        type: 'spring', 
        stiffness: 300, 
        damping: 25,
        rotateY: { duration: 0.4 }
      }}
      className={`w-8 h-12 sm:w-20 sm:h-28 bg-white border border-zinc-300 rounded-lg sm:rounded-xl flex flex-col justify-between p-1 sm:p-2 shadow-[0_10px_20px_rgba(0,0,0,0.4)] select-none relative overflow-hidden card-shadow ${className}`}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white via-white to-zinc-200 opacity-50 pointer-events-none" />
      
      {/* Glint effect */}
      <motion.div 
        animate={{ x: ['-100%', '200%'] }}
        transition={{ duration: 3, repeat: Infinity, ease: "linear", repeatDelay: 2 }}
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12 pointer-events-none"
      />
      
      <div className={`flex flex-col items-start leading-none z-10 ${suitColors[card.suit]}`}>
        <span className="text-[8px] sm:text-xl font-black tracking-tighter">{card.rank}</span>
        <span className="text-[6px] sm:text-base">{suitSymbols[card.suit]}</span>
      </div>
      
      <div className={`text-lg sm:text-5xl self-center leading-none z-10 drop-shadow-md ${suitColors[card.suit]}`}>
        {suitSymbols[card.suit]}
      </div>
      
      <div className={`flex flex-col items-start leading-none self-end rotate-180 z-10 ${suitColors[card.suit]}`}>
        <span className="text-[8px] sm:text-xl font-black tracking-tighter">{card.rank}</span>
        <span className="text-[6px] sm:text-base">{suitSymbols[card.suit]}</span>
      </div>
    </motion.div>
  );
};

export default Card;
