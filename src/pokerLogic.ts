import _ from 'lodash';

export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  suit: Suit;
  rank: Rank;
}

export const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
export const RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

const RANK_VALUES: Record<Rank, number> = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
  'J': 11, 'Q': 12, 'K': 13, 'A': 14
};

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank });
    }
  }
  return _.shuffle(deck);
}

export type HandRank = 
  | 'High Card' 
  | 'Pair' 
  | 'Two Pair' 
  | 'Three of a Kind' 
  | 'Straight' 
  | 'Flush' 
  | 'Full House' 
  | 'Four of a Kind' 
  | 'Straight Flush' 
  | 'Royal Flush';

const HAND_RANK_VALUES: Record<HandRank, number> = {
  'High Card': 1,
  'Pair': 2,
  'Two Pair': 3,
  'Three of a Kind': 4,
  'Straight': 5,
  'Flush': 6,
  'Full House': 7,
  'Four of a Kind': 8,
  'Straight Flush': 9,
  'Royal Flush': 10
};

export interface EvaluatedHand {
  rank: HandRank;
  value: number;
  cards: Card[];
  description: string;
}

export function evaluateHand(cards: Card[]): EvaluatedHand {
  if (cards.length < 5) return { rank: 'High Card', value: 0, cards, description: 'Incomplete' };

  // Sort by rank value descending
  const sorted = [...cards].sort((a, b) => RANK_VALUES[b.rank] - RANK_VALUES[a.rank]);
  
  const isFlush = _.uniq(sorted.map(c => c.suit)).length === 1;
  const rankCounts = _.countBy(sorted, 'rank');
  const counts = Object.values(rankCounts).sort((a, b) => b - a);
  const uniqueRanks = Object.keys(rankCounts).sort((a, b) => RANK_VALUES[b as Rank] - RANK_VALUES[a as Rank]);
  
  // Check for straight
  let isStraight = false;
  let straightHighRank = 0;
  const values = _.uniq(sorted.map(c => RANK_VALUES[c.rank])).sort((a, b) => b - a);
  
  for (let i = 0; i <= values.length - 5; i++) {
    if (values[i] - values[i + 4] === 4) {
      isStraight = true;
      straightHighRank = values[i];
      break;
    }
  }
  
  // Special case: Wheel straight (A-2-3-4-5)
  if (!isStraight && _.isEqual(values.slice(-4), [5, 4, 3, 2]) && values.includes(14)) {
    isStraight = true;
    straightHighRank = 5;
  }

  if (isFlush && isStraight) {
    if (straightHighRank === 14) return { rank: 'Royal Flush', value: 1000, cards: sorted.slice(0, 5), description: 'Royal Flush' };
    return { rank: 'Straight Flush', value: 900 + straightHighRank, cards: sorted.slice(0, 5), description: `Straight Flush, ${RANKS[straightHighRank-2]} High` };
  }

  if (counts[0] === 4) return { rank: 'Four of a Kind', value: 800 + RANK_VALUES[uniqueRanks[0] as Rank], cards: sorted, description: `Four of a Kind, ${uniqueRanks[0]}s` };
  if (counts[0] === 3 && counts[1] === 2) return { rank: 'Full House', value: 700 + RANK_VALUES[uniqueRanks[0] as Rank], cards: sorted, description: `Full House, ${uniqueRanks[0]}s over ${uniqueRanks[1]}s` };
  if (isFlush) return { rank: 'Flush', value: 600 + RANK_VALUES[sorted[0].rank], cards: sorted.slice(0, 5), description: `Flush, ${sorted[0].rank} High` };
  if (isStraight) return { rank: 'Straight', value: 500 + straightHighRank, cards: sorted.slice(0, 5), description: `Straight, ${RANKS[straightHighRank-2]} High` };
  if (counts[0] === 3) return { rank: 'Three of a Kind', value: 400 + RANK_VALUES[uniqueRanks[0] as Rank], cards: sorted, description: `Three of a Kind, ${uniqueRanks[0]}s` };
  if (counts[0] === 2 && counts[1] === 2) return { rank: 'Two Pair', value: 300 + RANK_VALUES[uniqueRanks[0] as Rank], cards: sorted, description: `Two Pair, ${uniqueRanks[0]}s and ${uniqueRanks[1]}s` };
  if (counts[0] === 2) return { rank: 'Pair', value: 200 + RANK_VALUES[uniqueRanks[0] as Rank], cards: sorted, description: `Pair of ${uniqueRanks[0]}s` };

  return { rank: 'High Card', value: 100 + RANK_VALUES[sorted[0].rank], cards: sorted.slice(0, 5), description: `High Card, ${sorted[0].rank}` };
}

export function getBestHand(holeCards: Card[], communityCards: Card[]): EvaluatedHand {
  const allCards = [...holeCards, ...communityCards];
  if (allCards.length < 5) return evaluateHand(allCards);

  // Simple implementation: just evaluate all 7 cards for now (though standard is best 5 of 7)
  // For a more accurate evaluation, we should check all 21 combinations of 5 cards.
  // But for a simple game, evaluateHand on all 7 and picking the best rank works if evaluateHand is robust.
  
  // Let's do it properly:
  const combinations = getCombinations(allCards, 5);
  let best: EvaluatedHand | null = null;

  for (const combo of combinations) {
    const evaluated = evaluateHand(combo);
    if (!best || evaluated.value > best.value) {
      best = evaluated;
    }
  }

  return best!;
}

function getCombinations<T>(array: T[], size: number): T[][] {
  const result: T[][] = [];
  function helper(start: number, combo: T[]) {
    if (combo.length === size) {
      result.push([...combo]);
      return;
    }
    for (let i = start; i < array.length; i++) {
      combo.push(array[i]);
      helper(i + 1, combo);
      combo.pop();
    }
  }
  helper(0, []);
  return result;
}
