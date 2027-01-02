
/*onst fs = require("fs");

const source = fs.readFileSync("lib/game/word-data.ts", "utf8");

for (const difficulty of ["easy", "medium", "hard"]) {
  const start = source.indexOf(`const ${difficulty.toUpperCase()}_WORDS`);
  
  if (start === -1) {
    console.log(`${difficulty.toUpperCase()}: Array not found`);
    continue;
  }

  const next = source.indexOf("const ", start + 1);
  const section = source.slice(start, next === -1 ? undefined : next);

  const words = [...section.matchAll(/\["([A-Z]{5})",/g)]
    .map(match => match[1]);

  console.log(`${difficulty.toUpperCase()}: ${words.length}`);
}*/
const fs = require("fs");

const source = fs.readFileSync("lib/game/word-data.ts", "utf8");

const words = [...source.matchAll(/\["([A-Z]{5})",/g)]
  .map(match => match[1]);

const duplicates = [...new Set(
  words.filter((word, index) => words.indexOf(word) !== index)
)];

console.log("Total entries:", words.length);
console.log("Unique words:", new Set(words).size);
console.log("Duplicate words:", duplicates);
