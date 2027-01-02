
/**
 * GUESS THIS WORD — Word Bank
 *
 * Answers are kept separate from accepted guesses.
 * All entries must be five-letter English words.
 * Supports American and British English.
 */

export const DAILY_ANSWERS: string[] = [
  "ABOUT", "ABOVE", "ABUSE", "ACTOR", "ACUTE",
  "ADMIT", "ADOPT", "ADULT", "AFTER", "AGAIN",
  "AGENT", "AGREE", "AHEAD", "ALARM", "ALBUM",
  "ALERT", "ALIEN", "ALIGN", "ALIKE", "ALIVE",
  "ALLOW", "ALONE", "ALONG", "ALTER", "AMAZE",
  "AMBER", "AMEND", "AMONG", "ANGEL", "ANGER",
  "ANGLE", "ANGRY", "APART", "APPLE", "APPLY",
  "ARENA", "ARGUE", "ARISE", "ARMED", "ARRAY",
  "ASIDE", "ASSET", "AUDIO", "AUDIT", "AVOID",
  "AWARD", "AWARE", "BADGE", "BASIC", "BEACH",
  "BEGAN", "BEGIN", "BEING", "BELOW", "BENCH",
  "BIRTH", "BLACK", "BLADE", "BLAME", "BLANK",
  "BLAST", "BLEND", "BLIND", "BLOCK", "BLOOD",
  "BOARD", "BOOST", "BOUND", "BRAIN", "BRAND",
  "BRAVE", "BREAD", "BREAK", "BRICK", "BRIDE",
  "BRIEF", "BRING", "BROAD", "BROKE", "BROWN",
  "BUILD", "BUILT", "BUYER", "CABIN", "CABLE",
  "CARRY", "CATCH", "CAUSE", "CHAIN", "CHAIR",
  "CHAOS", "CHARM", "CHART", "CHASE", "CHEAP",
  "CHECK", "CHEST", "CHIEF", "CHILD", "CHINA",
  "CHOSE", "CIVIL", "CLAIM", "CLASS", "CLEAN",
  "CLEAR", "CLICK", "CLIMB", "CLOCK", "CLOSE",
  "CLOUD", "COACH", "COAST", "COLOR", "COULD",
  "COUNT", "COURT", "COVER", "CRAFT", "CRANE",
  "CRASH", "CRAZY", "CREAM", "CRIME", "CROSS",
  "CROWD", "CROWN", "CURVE", "CYCLE", "DAILY",
  "DANCE", "DEALT", "DEATH", "DEBUT", "DELAY",
  "DEPTH", "DOING", "DOUBT", "DOZEN", "DRAFT",
  "DRAMA", "DREAM", "DRESS", "DRINK", "DRIVE",
  "EARLY", "EARTH", "EIGHT", "ELDER", "ELECT",
  "ELITE", "EMPTY", "ENEMY", "ENJOY", "ENTER",
  "ENTRY", "EQUAL", "ERROR", "EVENT", "EVERY",
  "EXACT", "EXIST", "EXTRA", "FAITH", "FALSE",
  "FAULT", "FIBRE", "FIELD", "FIFTH", "FIFTY",
  "FIGHT", "FINAL", "FIRST", "FLAME", "FLASH",
  "FLEET", "FLOOR", "FOCUS", "FORCE", "FORTH",
  "FORTY", "FORUM", "FOUND", "FRAME", "FRAUD",
  "FRESH", "FRONT", "FRUIT", "FULLY", "FUNNY",
  "GIANT", "GIVEN", "GLASS", "GLOBE", "GOING",
  "GRACE", "GRADE", "GRAIN", "GRAND", "GRANT",
  "GRAPE", "GRAPH", "GRASS", "GREAT", "GREEN",
  "GROUP", "GROWN", "GUARD", "GUESS", "GUEST",
  "GUIDE", "HAPPY", "HEART", "HEAVY", "HENCE",
  "HORSE", "HOTEL", "HOUSE", "HUMAN", "IDEAL",
  "IMAGE", "INDEX", "INNER", "INPUT", "ISSUE",
  "JOINT", "JUDGE", "KNOWN", "LABEL", "LARGE",
  "LASER", "LATER", "LAUGH", "LAYER", "LEARN",
  "LEASE", "LEAST", "LEAVE", "LEGAL", "LEVEL",
  "LIGHT", "LIMIT", "LOCAL", "LOGIC", "LOOSE",
  "LOWER", "LUCKY", "LUNCH", "MAJOR", "MAKER",
  "MARCH", "MATCH", "MAYBE", "MAYOR", "MEANT",
  "MEDIA", "METAL", "MIGHT", "MINOR", "MINUS",
  "MODEL", "MONEY", "MONTH", "MORAL", "MOTOR",
  "MOUNT", "MOUSE", "MOUTH", "MOVIE", "MUSIC",
  "NEVER", "NEWLY", "NIGHT", "NOISE", "NORTH",
  "NOTED", "NOVEL", "NURSE", "OCCUR", "OCEAN",
  "OFFER", "OFTEN", "ORDER", "OTHER", "OUGHT",
  "PAINT", "PANEL", "PAPER", "PARTY", "PEACE",
  "PHASE", "PHONE", "PHOTO", "PIANO", "PIECE",
  "PILOT", "PITCH", "PLACE", "PLAIN", "PLANE",
  "PLANT", "PLATE", "POINT", "POUND", "POWER",
  "PRESS", "PRICE", "PRIDE", "PRIME", "PRINT",
  "PRIOR", "PRIZE", "PROOF", "PROUD", "PROVE",
  "QUEEN", "QUICK", "QUIET", "QUITE", "RADIO",
  "RAISE", "RANGE", "RAPID", "RATIO", "REACH",
  "READY", "REFER", "RELAX", "REPLY", "RIGHT",
  "RIVAL", "RIVER", "ROBOT", "ROUGH", "ROUND",
  "ROUTE", "ROYAL", "RURAL", "SCALE", "SCENE",
  "SCOPE", "SCORE", "SENSE", "SERVE", "SEVEN",
  "SHALL", "SHAPE", "SHARE", "SHARP", "SHEET",
  "SHELF", "SHELL", "SHIFT", "SHINE", "SHIRT",
  "SHOCK", "SHOOT", "SHORT", "SHOWN", "SIGHT",
  "SINCE", "SKILL", "SLEEP", "SLIDE", "SMALL",
  "SMART", "SMILE", "SMITH", "SOLID", "SOLVE",
  "SORRY", "SOUND", "SOUTH", "SPACE", "SPARE",
  "SPEAK", "SPEED", "SPEND", "SPENT", "SPLIT",
  "SPOKE", "SPORT", "STAFF", "STAGE", "STAKE",
  "STAND", "START", "STATE", "STEAM", "STEEL",
  "STICK", "STILL", "STOCK", "STONE", "STOOD",
  "STORE", "STORM", "STORY", "STRIP", "STUCK",
  "STUDY", "STUFF", "STYLE", "SUGAR", "SUPER",
  "SWEET", "TABLE", "TAKEN", "TASTE", "TAXES",
  "TEACH", "TEAMS", "TEETH", "TERRY", "THANK",
  "THEIR", "THEME", "THERE", "THESE", "THICK",
  "THING", "THINK", "THIRD", "THOSE", "THREE",
  "THROW", "TIGHT", "TIMES", "TIRED", "TITLE",
  "TODAY", "TOPIC", "TOTAL", "TOUCH", "TOUGH",
  "TOWER", "TRACK", "TRADE", "TRAIN", "TREAT",
  "TREND", "TRIAL", "TRIBE", "TRICK", "TRIED",
  "TRIES", "TRUCK", "TRULY", "TRUST", "TRUTH",
  "TWICE", "UNDER", "UNION", "UNITY", "UNTIL",
  "UPPER", "UPSET", "URBAN", "USAGE", "USUAL",
  "VALID", "VALUE", "VIDEO", "VISIT", "VITAL",
  "VOICE", "WASTE", "WATCH", "WATER", "WEIGH",
  "WHERE", "WHICH", "WHILE", "WHITE", "WHOLE",
  "WHOSE", "WOMAN", "WOMEN", "WORLD", "WORRY",
  "WORSE", "WORST", "WORTH", "WOULD", "WRITE",
  "WRONG", "WROTE", "YIELD", "YOUNG", "YOUTH",
];

export const PRACTICE_ANSWERS: string[] = [
  ...DAILY_ANSWERS,
];

export function getRandomPracticeAnswer(): string {
  const index = Math.floor(Math.random() * PRACTICE_ANSWERS.length);
  return PRACTICE_ANSWERS[index];
}

export function getDailyAnswer(dayNumber: number): string {
  if (!Number.isInteger(dayNumber) || dayNumber < 0) {
    throw new Error("Invalid daily puzzle number.");
  }

  return DAILY_ANSWERS[dayNumber % DAILY_ANSWERS.length];
}
