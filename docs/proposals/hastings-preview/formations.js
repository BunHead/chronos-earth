(() => {
  // North is negative z. The missile blocks leave lanes for the infantry and
  // cavalry to approach independently. These are illustrative positions.
  const groups = [
    {role:'housecarl', n:320, columns:40, x:-59, z:0, spread:2.94, rows:-1.60, side:'english', lane:'english'},
    {role:'fyrd', n:320, columns:40, x:-62, z:-16, spread:3.10, rows:-2.20, side:'english', lane:'english'},
    {role:'archer', n:96, columns:16, x:-81, z:47, spread:1.88, rows:1.65, side:'norman', lane:'missile'},
    {role:'crossbow', n:36, columns:12, x:50, z:47, spread:1.90, rows:1.75, side:'norman', lane:'missile'},
    {role:'infantry', n:252, columns:28, x:-42, z:65, spread:1.50, rows:1.80, side:'norman', lane:'foot'},
    {role:'knight', n:172, columns:24, x:2, z:80, spread:1.90, rows:3.45, side:'norman', lane:'horse'},
  ];

  // One pose per stage. The Norman advance stops short of the English block,
  // including after its final-stage withdrawal. Missile troops remain at range.
  const poses = [
    {english:0, missile:0, foot:0, horse:0},
    {english:0, missile:-5, foot:-9, horse:-11},
    {english:0, missile:-5, foot:-57, horse:-71},
    {english:0, missile:-3, foot:-31, horse:-33},
    {english:-2, missile:-6, foot:-57, horse:-71},
    {english:-12, missile:-6, foot:-60, horse:-74},
  ];

  function offsetsAt(stage, fraction) {
    const from=poses[stage], to=poses[stage+1] ?? from;
    const t=fraction*fraction*(3-2*fraction);
    return {
      english:from.english+(to.english-from.english)*t,
      missile:from.missile+(to.missile-from.missile)*t,
      foot:from.foot+(to.foot-from.foot)*t,
      horse:from.horse+(to.horse-from.horse)*t,
    };
  }

  function includedInLite(index, row) {
    return (index+row)%4===0;
  }

  window.HastingsFormations={groups,offsetsAt,includedInLite};
})();
