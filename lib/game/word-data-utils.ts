
import {
  WORD_DATA,
  type WordDifficulty,
  type WordEntry,
} from "./word-data";

// Get all words belonging to a difficulty level.
export function getWordsByDifficulty(
  difficulty: WordDifficulty
): WordEntry[] {
  return WORD_DATA.filter(
    (entry) => entry.difficulty === difficulty
  );
}

// Get one random word from a difficulty pool.
export function getRandomPracticeWord(
  difficulty: WordDifficulty
): WordEntry {
  const words = getWordsByDifficulty(difficulty);

  if (words.length === 0) {
    throw new Error(
      `No words available for difficulty: ${difficulty}`
    );
  }

  const randomIndex = Math.floor(Math.random() * words.length);

  return words[randomIndex];
}

// Find a word's complete learning information.
export function getWordEntry(
  word: string
): WordEntry | undefined {
  const normalizedWord = word.trim().toUpperCase();

  return WORD_DATA.find(
    (entry) => entry.word === normalizedWord
  );
}

// Get the number of words available at each difficulty.
export function getPracticeWordCounts() {
  return {
    easy: getWordsByDifficulty("easy").length,
    medium: getWordsByDifficulty("medium").length,
    hard: getWordsByDifficulty("hard").length,
    total: WORD_DATA.length,
  };
}
