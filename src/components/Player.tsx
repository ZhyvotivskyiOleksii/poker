import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Card as CardType } from '../pokerLogic';
import Card from './Card';
import Chip from './Chip';

interface PlayerProps {
  name: string;
  chips: number;
  cards: CardType[];
  isDealer: boolean;
  isActive: boolean;
  isTurn: boolean;
  isFolded: boolean;
  isWinner: boolean;
  isUser?: boolean;
  currentBet: number;
  position: 'bottom' | 'top' | 'left' | 'right';
  showCards?: boolean;
  handDescription?: string;
  handStrength?: number;
  isThinking?: boolean;
}

const Player: React.FC<PlayerProps> = ({
  name,
  chips,
  cards,
  isDealer,
  isActive,
  isTurn,
  isFolded,
  isWinner,
  isUser = false,
  currentBet,
  position,
  showCards = false,
  handDescription,
  handStrength = 0,
  isThinking = false,
}) => {
  const positionClasses = {
    bottom: 'bottom-[-10%] left-1/2 -translate-x-1/2 flex-col-reverse',
    top: 'top-[-10%] left-1/2 -translate-x-1/2 flex-col',
    left: 'left-[-8%] top-1/2 -translate-y-1/2 flex-row items-center',
    right: 'right-[-8%] top-1/2 -translate-y-1/2 flex-row-reverse items-center',
  };

  const avatarUrl = isUser 
    ? `https://api.dicebear.com/7.x/avataaars/svg?seed=user${name}`
    : `https://api.dicebear.com/7.x/avataaars/svg?seed=bot${name}`;

  return (
    <div className={`absolute ${positionClasses[position]} flex items-center gap-2 sm:gap-4 z-10`}>
      {/* Cards */}
      <div className={`flex -space-x-5 sm:-space-x-8 h-10 sm:h-20 items-center z-20`}>
        <AnimatePresence>
          {!isFolded && cards.map((card, i) => (
            <Card 
              key={`${name}-card-${i}`} 
              card={card} 
              hidden={!showCards && !isUser && !isWinner} 
              index={i} 
              className="shadow-xl scale-65 sm:scale-75 origin-bottom"
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Player Info Box */}
      <div className="relative flex flex-col items-center">
        <motion.div
          animate={{
            scale: isTurn ? 1.05 : 1,
            borderColor: isTurn ? '#d4af37' : isWinner ? '#00ff88' : 'rgba(255,255,255,0.1)',
          }}
          className={`relative flex flex-col items-center transition-all duration-500 ${
            isFolded ? 'opacity-40 grayscale' : ''
          }`}
        >
          {/* Avatar Circle - Smaller and cleaner */}
          <div className={`relative w-10 h-10 sm:w-16 sm:h-16 rounded-full overflow-hidden border-2 shadow-xl bg-zinc-900 transition-all duration-500 ${
            isTurn ? 'border-gold ring-4 ring-gold/20 active-turn-ring' : 'border-zinc-800'
          }`}>
            <img 
              src={avatarUrl} 
              alt={name} 
              className="w-full h-full object-cover bg-zinc-800"
            />
            {isFolded && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <span className="text-[6px] font-black text-white/60 uppercase tracking-widest">Fold</span>
              </div>
            )}
            {isThinking && (
              <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center">
                <div className="text-gold font-black text-[8px] thinking-dots">...</div>
              </div>
            )}
          </div>

          {/* Name & Chips Plate - Rectangular like reference */}
          <div className="mt-[-8px] bg-zinc-950/90 border border-white/10 px-2 py-0.5 sm:px-3 sm:py-1 rounded-lg flex flex-col items-center min-w-[60px] sm:min-w-[100px] shadow-2xl z-10">
            <span className="text-[6px] sm:text-[8px] font-bold text-white/60 truncate max-w-full uppercase tracking-wider">{name}</span>
            <div className="text-[10px] sm:text-base font-mono font-bold text-white tracking-tight">{chips.toLocaleString()}</div>
          </div>
        </motion.div>

        {isDealer && (
          <div className="absolute -top-2 -right-2 w-6 h-6 bg-white text-black rounded-full flex items-center justify-center text-[10px] font-black border-2 border-zinc-800 shadow-lg z-30">
            D
          </div>
        )}

        {/* Bet Amount as Chips */}
        <AnimatePresence>
          {currentBet > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.5 }}
              className={`absolute z-30 ${
                position === 'bottom' ? '-top-12 left-1/2 -translate-x-1/2' :
                position === 'top' ? '-bottom-12 left-1/2 -translate-x-1/2' :
                position === 'left' ? 'top-1/2 -translate-y-1/2 -right-16' :
                'top-1/2 -translate-y-1/2 -left-16'
              }`}
            >
              <div className="bg-black/60 backdrop-blur-md border border-white/20 px-2 py-1 rounded text-[10px] font-bold text-white shadow-xl">
                {currentBet}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hand Description */}
        <AnimatePresence>
          {handDescription && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute -bottom-12 sm:-bottom-16 left-1/2 -translate-x-1/2 px-3 py-1 bg-emerald-600 text-white text-[8px] sm:text-[10px] font-black rounded-lg shadow-2xl whitespace-nowrap z-30 uppercase tracking-[0.2em] border border-emerald-400/50"
            >
              {handDescription}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hand Strength Meter (User Only) */}
        {isUser && !isFolded && cards.length === 2 && (
          <div className="absolute -bottom-6 sm:-bottom-8 left-1/2 -translate-x-1/2 w-24 sm:w-32 z-30">
            <div className="hand-strength-meter">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${handStrength}%` }}
                className="hand-strength-fill"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Player;
