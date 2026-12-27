// Fixed by person ID so reordering or adding people does not change existing trails.
// All colours have at least 4.5:1 contrast against the dark panel and map outline.
const assigned: Record<string, [string, string, number]> = {
  "q517": ["#4cb8ff", "Sky blue", 0], // Napoleon Bonaparte
  "q36456": ["#f9f91f", "Yellow", 1], // Hannibal Barca
  "q635": ["#fa502e", "Orange red", 2], // Cleopatra VII
  "q7333": ["#e71ff9", "Bright magenta", 3], // Zheng He
  "q762": ["#fdc3c3", "Pale pink", 0], // Leonardo da Vinci
  "q7324": ["#42d780", "Green", 1], // James Cook
  "cur-person-harriettubman": ["#88fcfc", "Cyan", 2], // Harriet Tubman
  "q7186": ["#9974e2", "Violet", 3], // Marie Curie
  "q3355": ["#fc79c5", "Pink", 0], // Amelia Earhart
  "q42838": ["#d7a542", "Gold", 1], // Leif Erikson
  "cur-genghis": ["#7af91f", "Lime", 2], // Genghis Khan
  "cur-person-mansamusa": ["#fdf9c3", "Pale yellow", 3], // Mansa Musa
  "q9036": ["#c3a5fd", "Violet", 0], // Nikola Tesla
  "q926": ["#1f8cf9", "Blue", 1], // Roald Amundsen
  "q957543": ["#bae78d", "Lime", 2], // Ernest Shackleton
  "cur-ada-lovelace": ["#42d7d7", "Cyan", 3], // Ada Lovelace
  "q238960": ["#fc9188", "Salmon", 0], // Sacagawea
  "q5588": ["#b4d3fd", "Pale blue", 1], // Frida Kahlo
  "q7327": ["#fa2ea5", "Pink", 2], // Yuri Gagarin
  "q7207": ["#fac72e", "Gold", 3], // Elizabeth I
  "q7322": ["#df6885", "Red", 0], // Christopher Columbus
  "q6101": ["#1ff9c3", "Mint", 1], // Marco Polo
  "q1035": ["#d079fc", "Lavender", 2], // Charles Darwin
  "q8409": ["#fdb4fd", "Pale magenta", 3], // Alexander the Great
  "q1496": ["#d78042", "Orange", 0], // Ferdinand Magellan
  "q7331": ["#fb5bed", "Magenta", 1], // Ibn Battuta
  "q1618": ["#8d9ce7", "Blue", 2], // Charles Lindbergh
  "q1615": ["#f4d89f", "Cream", 3], // Neil Armstrong
  "q102527": ["#e7b38d", "Orange", 0], // Robert Falcon Scott
  "q230299": ["#a5d742", "Lime", 1], // Nellie Bly
  "q7226": ["#eca7c4", "Pink", 2], // Joan of Arc
  "q1048": ["#da4ece", "Magenta", 3], // Julius Caesar
  "q8027": ["#fc88fc", "Magenta", 0], // Martin Luther King Jr.
  "cur-florence-nightingale": ["#b85bfb", "Purple", 1], // Florence Nightingale
  "q307": ["#cdeaf4", "Pale sky blue", 2], // Galileo Galilei
  "q692": ["#fa3d6c", "Red", 3], // William Shakespeare
  "q937": ["#b3fb6a", "Lime", 0], // Albert Einstein
  "q4604": ["#8de7c9", "Mint", 1], // Confucius
  "q935": ["#b4fdc7", "Pale green", 2], // Isaac Newton
  "q535": ["#9abbea", "Blue", 3], // Victor Hugo
};

const patterns = [
  { name: 'Long dashes', dash: '12 6', segments: [[-.38, .38]], shape: 'M6 5Q14 15 26 26M5 25Q16 17 25 6', marker: 'crosses' },
  { name: 'Short dashes', dash: '6 6', segments: [[-.22, .22]], shape: 'M16 5A11 11 0 1 0 16 27A11 11 0 1 0 16 5', marker: 'circles' },
  { name: 'Dash and dot', dash: '14 5 2 5', segments: [[-.4, .05], [.27, .37]], shape: 'M16 4L28 16L16 28L4 16Z', marker: 'diamonds' },
  { name: 'Dotted', dash: '2 6', segments: [[-.3, -.2], [.2, .3]], shape: 'M6 6H26V26H6Z', marker: 'squares' },
] as const;

export function trailStyle(id?: string) {
  let entry = id && Object.prototype.hasOwnProperty.call(assigned, id) ? assigned[id] : undefined;
  if (!entry && id) {
    let hash = 2166136261;
    for (const ch of id) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0;
    const hue = (hash % 360) / 60;
    const x = .65 * (1 - Math.abs(hue % 2 - 1));
    const rgb = [[.65, x, 0], [x, .65, 0], [0, .65, x], [0, x, .65], [x, 0, .65], [.65, 0, x]][Math.floor(hue)];
    entry = ['#' + rgb.map(c => Math.round((c + .35) * 255).toString(16).padStart(2, '0')).join(''), 'Custom colour', hash % 4];
  }
  const [color, name, pattern] = entry ?? ['#ffffff', 'White', 0];
  return { color, name, pattern: patterns[pattern] };
}
