import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import _ from 'lodash';
import { 
  Card as CardType, 
  createDeck, 
  getBestHand, 
  EvaluatedHand 
} from './pokerLogic';
import Player from './components/Player';
import Card from './components/Card';
import Chip from './components/Chip';
import { RotateCcw, Play, Info, X, Check, ChevronUp, Gift } from 'lucide-react';

type GameStage = 'PREFLOP' | 'FLOP' | 'TURN' | 'RIVER' | 'SHOWDOWN';

// Sound utility
const playSound = (type: 'deal' | 'chip' | 'win' | 'fold') => {
  const sounds = {
    deal: 'https://assets.mixkit.co/active_storage/sfx/2017/2017-preview.mp3',
    chip: 'https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3',
    win: 'https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3',
    fold: 'https://assets.mixkit.co/active_storage/sfx/2020/2020-preview.mp3',
  };
  const audio = new Audio(sounds[type]);
  audio.volume = 0.2;
  audio.play().catch(() => {});
};

interface GamePlayer {
  id: string;
  name: string;
  chips: number;
  cards: CardType[];
  isFolded: boolean;
  currentBet: number;
  isUser: boolean;
  lastAction: string;
  handDescription: string;
  hasActed: boolean;
}

const INITIAL_CHIPS = 1000;
const SMALL_BLIND = 10;
const BIG_BLIND = 20;

export default function App() {
  const [deck, setDeck] = useState<CardType[]>([]);
  const [communityCards, setCommunityCards] = useState<CardType[]>([]);
  const [players, setPlayers] = useState<GamePlayer[]>([
    { id: 'user', name: 'You', chips: INITIAL_CHIPS, cards: [], isFolded: false, currentBet: 0, isUser: true, lastAction: '', handDescription: '', hasActed: false },
    { id: 'bot1', name: 'Alexey', chips: INITIAL_CHIPS, cards: [], isFolded: false, currentBet: 0, isUser: false, lastAction: '', handDescription: '', hasActed: false },
    { id: 'bot2', name: 'Ada', chips: INITIAL_CHIPS, cards: [], isFolded: false, currentBet: 0, isUser: false, lastAction: '', handDescription: '', hasActed: false },
    { id: 'bot3', name: 'Vitalik', chips: INITIAL_CHIPS, cards: [], isFolded: false, currentBet: 0, isUser: false, lastAction: '', handDescription: '', hasActed: false },
  ]);
  const [pot, setPot] = useState(0);
  const [stage, setStage] = useState<GameStage>('PREFLOP');
  const [dealerIndex, setDealerIndex] = useState(0);
  const [turnIndex, setTurnIndex] = useState(0);
  const [currentCallAmount, setCurrentCallAmount] = useState(BIG_BLIND);
  const [gameActive, setGameActive] = useState(false);
  const [winners, setWinners] = useState<string[]>([]);
  const [message, setMessage] = useState('Welcome to Survivor Poker');
  const [isThinking, setIsThinking] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [isDealing, setIsDealing] = useState(false);

  // Hand strength for the meter (0-100)
  const handStrength = useMemo(() => {
    if (players.length === 0) return 0;
    const user = players[0];
    if (user.cards.length < 2) return 0;
    
    const best = getBestHand(user.cards, communityCards);
    
    const ranks: Record<string, number> = {
      'High Card': 10,
      'Pair': 30,
      'Two Pair': 50,
      'Three of a Kind': 65,
      'Straight': 75,
      'Flush': 85,
      'Full House': 92,
      'Four of a Kind': 97,
      'Straight Flush': 99,
      'Royal Flush': 100
    };
    return ranks[best.rank] || 0;
  }, [players, communityCards]);

  // Start a new round
  const startRound = useCallback(() => {
    setIsDealing(true);
    setTimeout(() => setIsDealing(false), 2000);
    playSound('deal');
    const newDeck = createDeck();
    
    // Blinds indices
    const sbIndex = (dealerIndex + 1) % players.length;
    const bbIndex = (dealerIndex + 2) % players.length;

    const newPlayers = players.map((p, i) => {
      const cards = [newDeck.pop()!, newDeck.pop()!];
      let chips = p.chips;
      let currentBet = 0;
      
      if (i === sbIndex) {
        const bet = Math.min(chips, SMALL_BLIND);
        chips -= bet;
        currentBet = bet;
      } else if (i === bbIndex) {
        const bet = Math.min(chips, BIG_BLIND);
        chips -= bet;
        currentBet = bet;
      }

      return { 
        ...p, 
        cards, 
        chips,
        currentBet,
        isFolded: false, 
        lastAction: i === sbIndex ? 'SB' : i === bbIndex ? 'BB' : '', 
        handDescription: '',
        hasActed: false
      };
    });

    setDeck(newDeck);
    setCommunityCards([]);
    setPlayers(newPlayers);
    setPot(SMALL_BLIND + BIG_BLIND);
    setStage('PREFLOP');
    setWinners([]);
    setCurrentCallAmount(BIG_BLIND);
    setGameActive(true);
    setMessage('New Round Started');
    
    setTurnIndex((dealerIndex + 3) % players.length);
  }, [dealerIndex, players]);

  const handleBet = (playerIdx: number, amount: number) => {
    setPlayers(prev => prev.map((p, i) => {
      if (i === playerIdx) {
        const actualBet = Math.min(p.chips, amount);
        return { ...p, chips: p.chips - actualBet, currentBet: p.currentBet + actualBet };
      }
      return p;
    }));
    setPot(prev => prev + amount);
  };

  const nextStage = useCallback(() => {
    // Collect bets into pot
    setPlayers(prev => prev.map(p => ({ ...p, currentBet: 0, hasActed: false, lastAction: '' })));
    setCurrentCallAmount(0);

    if (stage === 'PREFLOP') {
      const flop = [deck.pop()!, deck.pop()!, deck.pop()!];
      setCommunityCards(flop);
      setStage('FLOP');
      setMessage('The Flop');
    } else if (stage === 'FLOP') {
      setCommunityCards(prev => [...prev, deck.pop()!]);
      setStage('TURN');
      setMessage('The Turn');
    } else if (stage === 'TURN') {
      setCommunityCards(prev => [...prev, deck.pop()!]);
      setStage('RIVER');
      setMessage('The River');
    } else if (stage === 'RIVER') {
      setStage('SHOWDOWN');
      resolveWinners();
    }
    
    setTurnIndex((dealerIndex + 1) % players.length);
  }, [stage, deck, dealerIndex, players.length]);

  const resolveWinners = useCallback(() => {
    const activePlayers = players.filter(p => !p.isFolded);
    const results = activePlayers.map(p => ({
      id: p.id,
      hand: getBestHand(p.cards, communityCards)
    }));

    const sortedResults = _.orderBy(results, [r => r.hand.value], ['desc']);
    const bestValue = sortedResults[0].hand.value;
    const winningPlayers = sortedResults.filter(r => r.hand.value === bestValue);
    const winnerIds = winningPlayers.map(w => w.id);

    setWinners(winnerIds);
    setMessage(`${winningPlayers.length > 1 ? 'Split Pot!' : players.find(p => p.id === winnerIds[0])?.name + ' wins!'} - ${winningPlayers[0].hand.description}`);
    
    // Distribute pot and set hand descriptions for everyone in showdown
    const winAmount = Math.floor(pot / winningPlayers.length);
    setPlayers(prev => prev.map(p => {
      const playerResult = results.find(r => r.id === p.id);
      const isWinner = winnerIds.includes(p.id);
      return { 
        ...p, 
        chips: isWinner ? p.chips + winAmount : p.chips,
        handDescription: playerResult ? playerResult.hand.description : p.handDescription
      };
    }));

    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#d4af37', '#ffffff', '#0a3d24']
    });

    setGameActive(false);
    setDealerIndex(prev => (prev + 1) % players.length);
  }, [players, communityCards, pot]);

  const handleAction = useCallback((action: 'fold' | 'call' | 'raise') => {
    const currentPlayer = players[turnIndex];
    if (stage === 'SHOWDOWN' || !gameActive) return;

    if (action === 'fold') playSound('fold');
    else if (action === 'call') playSound('chip');
    else if (action === 'raise') playSound('chip');

    let nextPlayers = [...players];
    let nextPot = pot;
    let nextCallAmount = currentCallAmount;

    if (action === 'fold') {
      nextPlayers[turnIndex].isFolded = true;
      nextPlayers[turnIndex].lastAction = 'Fold';
    } else if (action === 'call') {
      const callDiff = currentCallAmount - currentPlayer.currentBet;
      const actualCall = Math.min(currentPlayer.chips, callDiff);
      nextPlayers[turnIndex].chips -= actualCall;
      nextPlayers[turnIndex].currentBet += actualCall;
      nextPot += actualCall;
      nextPlayers[turnIndex].lastAction = callDiff === 0 ? 'Check' : 'Call';
    } else if (action === 'raise') {
      playSound('chip');
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      const raiseAmount = BIG_BLIND * 2;
      const totalBet = currentCallAmount + raiseAmount;
      const betDiff = totalBet - currentPlayer.currentBet;
      const actualBet = Math.min(currentPlayer.chips, betDiff);
      nextPlayers[turnIndex].chips -= actualBet;
      nextPlayers[turnIndex].currentBet += actualBet;
      nextPot += actualBet;
      nextCallAmount = totalBet;
      nextPlayers[turnIndex].lastAction = 'Raise';
      // When someone raises, everyone else must act again
      nextPlayers = nextPlayers.map((p, i) => i === turnIndex ? p : { ...p, hasActed: false });
    }

    nextPlayers[turnIndex].hasActed = true;
    setPlayers(nextPlayers);
    setPot(nextPot);
    setCurrentCallAmount(nextCallAmount);

    // Move to next player
    let nextIdx = (turnIndex + 1) % players.length;
    while (nextPlayers[nextIdx].isFolded && nextIdx !== turnIndex) {
      nextIdx = (nextIdx + 1) % players.length;
    }

    setIsThinking(false);

    // Check if round is over
    const activePlayers = nextPlayers.filter(p => !p.isFolded);
    if (activePlayers.length === 1) {
      setWinners([activePlayers[0].id]);
      setMessage(`${activePlayers[0].name} wins by fold!`);
      setPlayers(prev => prev.map(p => p.id === activePlayers[0].id ? { ...p, chips: p.chips + nextPot } : p));
      
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#d4af37', '#ffffff']
      });

      setGameActive(false);
      setDealerIndex(prev => (prev + 1) % players.length);
      return;
    }

    // Round is over if everyone has acted and bets are equal
    const allActed = nextPlayers.every(p => p.isFolded || p.hasActed);
    const allCalled = nextPlayers.every(p => p.isFolded || p.currentBet === nextCallAmount);
    
    if (allActed && allCalled) {
      setTimeout(nextStage, 1000);
    } else {
      setTurnIndex(nextIdx);
    }
  }, [players, turnIndex, pot, currentCallAmount, stage, gameActive, nextStage]);

  // Bot AI Logic
  useEffect(() => {
    if (gameActive && !players[turnIndex].isUser && stage !== 'SHOWDOWN' && !isThinking) {
      setIsThinking(true);
      const timer = setTimeout(() => {
        const bot = players[turnIndex];
        const callDiff = currentCallAmount - bot.currentBet;
        
        // Evaluate hand strength
        const hand = getBestHand(bot.cards, communityCards);
        const strength = hand.value; // 100-1000+

        // AI Decision Making
        if (strength < 150 && callDiff > 100) {
          handleAction('fold');
        } else if (strength > 600 || (strength > 350 && Math.random() > 0.8)) {
          handleAction('raise');
        } else {
          handleAction('call');
        }
      }, 1500 + Math.random() * 1500);
      return () => clearTimeout(timer);
    }
  }, [turnIndex, gameActive, players, currentCallAmount, stage, communityCards, handleAction, isThinking]);

  const resetGame = () => {
    setPlayers(prev => prev.map(p => ({ ...p, chips: INITIAL_CHIPS, cards: [], isFolded: false, currentBet: 0, lastAction: '', handDescription: '', hasActed: false })));
    setPot(0);
    setGameActive(false);
    setMessage('Game Reset. Welcome back!');
  };

  const isUserBust = players[0].chips <= 0 && !gameActive;

  const userHand = useMemo(() => {
    if (communityCards.length === 0) return '';
    return getBestHand(players[0].cards, communityCards).description;
  }, [players[0].cards, communityCards]);

  return (
    <motion.div 
      animate={isShaking ? { x: [-10, 10, -10, 10, 0] } : {}}
      className="relative min-h-screen casino-bg flex flex-col items-center justify-center p-4 overflow-x-hidden"
    >
      {/* Start Game Splash Overlay */}
      <AnimatePresence>
        {!gameActive && winners.length === 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/80 backdrop-blur-2xl p-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="flex flex-col items-center text-center max-w-md"
            >
              <div className="w-24 h-24 sm:w-32 sm:h-32 bg-gold rounded-full flex items-center justify-center shadow-[0_0_80px_rgba(212,175,55,0.6)] mb-8 relative">
                <div className="absolute inset-0 rounded-full animate-ping bg-gold/20" />
                <Play size={48} fill="black" className="ml-2 relative z-10" />
              </div>
              <h2 className="text-5xl sm:text-7xl font-serif italic font-black text-white mb-4 uppercase tracking-tighter drop-shadow-2xl">
                Grand <span className="text-gold">Casino</span>
              </h2>
              <p className="text-gold/60 font-medium mb-12 tracking-[0.4em] uppercase text-xs">High Stakes Poker</p>
              
              <motion.button
                whileHover={{ scale: 1.05, boxShadow: '0 0 40px rgba(212,175,55,0.4)' }}
                whileTap={{ scale: 0.95 }}
                onClick={startRound}
                className="group relative px-16 py-8 bg-gold text-black font-black text-2xl uppercase tracking-[0.4em] rounded-full shadow-[0_20px_50px_rgba(212,175,55,0.3)] overflow-hidden transition-all"
              >
                <span className="relative z-10">Enter Table</span>
                <div className="absolute inset-0 bg-white/30 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="absolute top-0 left-0 right-0 p-3 sm:p-4 flex justify-between items-center z-40 bg-gradient-to-b from-black/60 to-transparent">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gold/10 backdrop-blur-xl rounded-lg sm:rounded-xl flex items-center justify-center border border-gold/20 shadow-2xl">
            <Info className="w-4 h-4 sm:w-5 sm:h-5 text-gold" />
          </div>
          <h1 className="text-lg sm:text-2xl font-serif italic font-black text-white drop-shadow-2xl uppercase tracking-widest">
            Grand <span className="text-gold">Casino</span>
          </h1>
        </div>
        
        <button 
          onClick={() => window.location.reload()}
          className="w-8 h-8 sm:w-10 sm:h-10 bg-white/5 backdrop-blur-xl rounded-lg sm:rounded-xl flex items-center justify-center border border-white/10 shadow-2xl hover:bg-white/10 transition-all active:scale-90"
        >
          <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
        </button>
      </div>

      {/* Winner Banner */}
      <AnimatePresence>
        {winners.length > 0 && !gameActive && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl"
          >
            <motion.div 
              initial={{ scale: 0.5, y: 100, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              className="relative flex flex-col items-center max-w-lg w-full"
            >
              {/* Decorative elements */}
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="absolute -z-10 w-[600px] h-[600px] bg-[conic-gradient(from_0deg,transparent,rgba(212,175,55,0.2),transparent)] rounded-full blur-3xl"
              />
              
              <div className="text-gold uppercase tracking-[0.6em] font-black text-xs sm:text-sm mb-6 drop-shadow-[0_0_10px_rgba(212,175,55,0.5)]">Winner</div>
              
              <div className="relative mb-8">
                <div className="absolute inset-0 blur-2xl bg-gold/20 rounded-full" />
                <div className="relative w-32 h-32 sm:w-48 sm:h-48 rounded-full border-8 border-gold shadow-[0_0_50px_rgba(212,175,55,0.5)] overflow-hidden bg-zinc-800">
                  <img 
                    src={winners.length > 1 ? '' : `https://api.dicebear.com/7.x/avataaars/svg?seed=${players.find(p => p.id === winners[0])?.isUser ? 'user' : 'bot'}${players.find(p => p.id === winners[0])?.name}`}
                    alt="Winner"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="text-4xl sm:text-7xl font-serif italic font-black text-white mb-4 text-center leading-tight drop-shadow-2xl">
                {winners.length > 1 ? 'Split Pot' : players.find(p => p.id === winners[0])?.name}
              </div>
              
              <div className="text-emerald-400 font-mono text-lg sm:text-2xl font-black uppercase tracking-[0.3em] text-center mb-12 drop-shadow-[0_0_10px_rgba(52,211,153,0.5)]">
                {players.find(p => p.id === winners[0])?.handDescription}
              </div>

              <button
                onClick={startRound}
                className="btn-premium bg-gold text-zinc-950 px-16 py-5 rounded-2xl font-black text-lg tracking-[0.2em] uppercase border-b-8 border-yellow-700 hover:brightness-110 transition-all"
              >
                Collect Winnings
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Table */}
      <div className="relative w-full max-w-5xl aspect-[4/3] sm:aspect-[16/9] felt-table rounded-[60px] sm:rounded-[400px] flex items-center justify-center overflow-visible mt-2 sm:mt-8">
        {/* Table Logo & Decorations */}
        <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
          <div className="text-4xl sm:text-7xl font-serif italic font-black uppercase tracking-tighter border-4 border-gold/20 p-8 rounded-full text-gold/20">Grand Casino</div>
        </div>
        
        <div className="inner-border" />
        
        {/* Community Cards Area */}
        <div className="relative z-20 flex flex-col items-center gap-4">
          {/* Pot Display */}
          <AnimatePresence>
            {pot > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-black/60 backdrop-blur-xl border border-gold/30 px-6 py-2 rounded-full shadow-2xl flex items-center gap-3"
              >
                <span className="text-[10px] font-black text-gold uppercase tracking-[0.2em]">Pot</span>
                <span className="text-xl sm:text-3xl font-mono font-black text-white">${pot.toLocaleString()}</span>
              </motion.div>
            )}
          </AnimatePresence>

            <div className="flex gap-1 sm:gap-3 h-20 sm:h-32 items-center justify-center">
              <AnimatePresence>
                {communityCards.map((card, i) => (
                  <Card 
                    key={`community-${i}`} 
                    card={card} 
                    index={i} 
                    className="w-8 h-12 sm:w-20 sm:h-28 shadow-2xl border-white/10" 
                  />
                ))}
                {/* Placeholders */}
                {Array.from({ length: 5 - communityCards.length }).map((_, i) => (
                  <div 
                    key={`placeholder-${i}`} 
                    className="w-8 h-12 sm:w-20 sm:h-28 border-2 border-white/5 rounded-lg sm:rounded-xl bg-black/20 backdrop-blur-sm shadow-inner flex items-center justify-center"
                  >
                    <div className="w-4 h-4 sm:w-12 sm:h-12 border border-white/5 rounded-full opacity-10" />
                  </div>
                ))}
              </AnimatePresence>
            </div>
        </div>

        {/* Players */}
        <Player 
          {...players[0]} 
          isDealer={dealerIndex === 0} 
          isActive={true} 
          isTurn={turnIndex === 0 && gameActive} 
          isWinner={winners.includes(players[0].id)}
          position="bottom" 
          handDescription={userHand}
          handStrength={handStrength}
        />
        <Player 
          {...players[1]} 
          isDealer={dealerIndex === 1} 
          isActive={players[1].chips > 0 || gameActive} 
          isTurn={turnIndex === 1 && gameActive} 
          isWinner={winners.includes(players[1].id)}
          isThinking={turnIndex === 1 && isThinking}
          position="left" 
          showCards={stage === 'SHOWDOWN'}
          handDescription={stage === 'SHOWDOWN' ? players[1].handDescription : ''}
        />
        <Player 
          {...players[2]} 
          isDealer={dealerIndex === 2} 
          isActive={players[2].chips > 0 || gameActive} 
          isTurn={turnIndex === 2 && gameActive} 
          isWinner={winners.includes(players[2].id)}
          isThinking={turnIndex === 2 && isThinking}
          position="top" 
          showCards={stage === 'SHOWDOWN'}
          handDescription={stage === 'SHOWDOWN' ? players[2].handDescription : ''}
        />
        <Player 
          {...players[3]} 
          isDealer={dealerIndex === 3} 
          isActive={players[3].chips > 0 || gameActive} 
          isTurn={turnIndex === 3 && gameActive} 
          isWinner={winners.includes(players[3].id)}
          isThinking={turnIndex === 3 && isThinking}
          position="right" 
          showCards={stage === 'SHOWDOWN'}
          handDescription={stage === 'SHOWDOWN' ? players[3].handDescription : ''}
        />
      </div>

      {/* Game Message */}
      <div className="mt-8 sm:mt-12 h-12 flex items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.div 
            key={message}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="px-8 py-2 bg-black/40 backdrop-blur-xl border border-white/5 rounded-full shadow-2xl"
          >
            <p className="text-xs sm:text-sm font-black text-white/80 uppercase tracking-[0.3em] gold-text-glow">
              {message}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Controls */}
      <div className="mt-4 mb-8 flex flex-wrap justify-center items-center gap-6 sm:gap-12 z-30">
        {isUserBust ? (
          <button
            onClick={() => window.location.reload()}
            className="btn-premium bg-red-600 text-white px-8 py-3 rounded-full font-black text-xs sm:text-sm uppercase tracking-widest border-b-4 border-red-800 shadow-2xl hover:brightness-110 transition-all"
          >
            Out of Chips - Restart
          </button>
        ) : !gameActive ? (
          null // Handled by splash overlay
        ) : players[turnIndex].isUser ? (
          <div className="flex items-center gap-4 sm:gap-6 bg-black/40 backdrop-blur-3xl p-4 sm:p-6 rounded-[30px] sm:rounded-full border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
            <div className="flex flex-col items-center gap-2 sm:gap-3">
              <button
                onClick={() => handleAction('fold')}
                className="btn-action btn-fold w-12 h-12 sm:w-16 sm:h-16"
              >
                <X className="w-6 h-6 sm:w-8 sm:h-8" strokeWidth={3} />
              </button>
              <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-red-500/80">Fold</span>
            </div>

            <div className="flex flex-col items-center gap-2 sm:gap-3">
              <button
                onClick={() => handleAction('call')}
                className="btn-action btn-check w-12 h-12 sm:w-16 sm:h-16"
              >
                <Check className="w-6 h-6 sm:w-8 sm:h-8" strokeWidth={3} />
              </button>
              <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-cyan-500/80">Check</span>
            </div>

            <div className="flex flex-col items-center gap-2 sm:gap-3">
              <button
                onClick={() => handleAction('raise')}
                disabled={players[0].chips < (currentCallAmount + BIG_BLIND * 2)}
                className="btn-action btn-bet w-12 h-12 sm:w-16 sm:h-16"
              >
                <ChevronUp className="w-6 h-6 sm:w-8 sm:h-8" strokeWidth={3} />
              </button>
              <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-orange-500/80">Raise</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 bg-gold/10 px-6 py-3 rounded-full border border-gold/20 text-gold font-black text-[10px] sm:text-xs tracking-[0.2em] uppercase shadow-2xl backdrop-blur-2xl active-turn-ring">
            <RotateCcw size={16} className="animate-spin" />
            {players[turnIndex].name} is thinking...
          </div>
        )}
      </div>

      {/* Footer Stats */}
      <div className="absolute bottom-6 left-8 z-20 hidden sm:flex items-center gap-8 text-zinc-500 text-[10px] font-bold tracking-widest uppercase">
        <div className="flex flex-col">
          <span className="text-zinc-600 mb-1">Blinds</span>
          <span className="text-zinc-300 font-mono text-sm">${SMALL_BLIND} / ${BIG_BLIND}</span>
        </div>
        <div className="w-px h-10 bg-white/10" />
        <div className="flex flex-col">
          <span className="text-zinc-600 mb-1">Current Stage</span>
          <motion.span 
            key={stage}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-gold font-mono text-sm"
          >
            {stage}
          </motion.span>
        </div>
      </div>
    </motion.div>
  );
}
