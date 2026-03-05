import React from 'react';
import { motion } from 'motion/react';

interface ChipProps {
  amount: number;
  className?: string;
}

const Chip: React.FC<ChipProps> = ({ amount, className = '' }) => {
  // Determine chip color based on amount
  const getColor = (val: number) => {
    if (val >= 1000) return 'bg-gold border-yellow-200 text-black';
    if (val >= 500) return 'bg-purple-700 border-purple-400 text-white';
    if (val >= 100) return 'bg-zinc-900 border-zinc-600 text-white';
    if (val >= 25) return 'bg-emerald-700 border-emerald-400 text-white';
    if (val >= 5) return 'bg-rose-700 border-rose-400 text-white';
    return 'bg-blue-700 border-blue-400 text-white';
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="relative w-8 h-8 sm:w-12 sm:h-12">
        {/* Visual stack of chips */}
        {[...Array(Math.min(5, Math.ceil(amount / 20)))].map((_, i) => (
          <motion.div
            key={i}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: -i * 3, opacity: 1 }}
            className={`absolute inset-0 rounded-full border-2 sm:border-4 ${getColor(amount)} shadow-[0_4px_10px_rgba(0,0,0,0.5)] flex items-center justify-center`}
            style={{ zIndex: 10 + i }}
          >
            {/* Chip pattern */}
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-white/30" />
            <div className="w-4 h-4 sm:w-6 sm:h-6 rounded-full border border-white/20 bg-white/10 flex items-center justify-center">
              <div className="text-[6px] sm:text-[8px] font-black opacity-40">$</div>
            </div>
          </motion.div>
        ))}
      </div>
      <span className="bg-black/80 backdrop-blur-xl px-3 py-1 rounded-full text-[10px] sm:text-sm font-mono font-black text-white border border-white/10 shadow-2xl">
        ${amount.toLocaleString()}
      </span>
    </div>
  );
};

export default Chip;
