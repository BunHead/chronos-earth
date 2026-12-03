// Chronos Earth — monuments that change through time.
//
// Some places aren't one building but several across the centuries — raised,
// slighted, rebuilt, burnt, restored. A monument with phases shows the form it
// wore at the timeline's current year, and the viewer offers a bar to step
// through its life. Nottingham Castle is the showcase: Norman castle → royal
// fortress → pulled down → ducal mansion → the 1831 fire → today's museum.

export interface MonumentPhase {
  /** The phase begins in this (signed) calendar year. */
  fromYear: number;
  /** Short date shown on the phase bar, e.g. "1674". */
  yearLabel: string;
  /** What it was, e.g. "Ducal mansion". */
  label: string;
  /** Which 3D archetype to build for this phase. */
  model: string;
  /** Visual state — 'burning' adds flames & smoke, 'ruin' a broken form. */
  state?: 'intact' | 'burning' | 'ruin';
  /** For a rising-sea model (Atlantis): the water-plane height this phase shows. */
  sea?: number;
  /** For a built-through-time model (Giza): construction completion, 0..1. */
  build?: number;
  /** A sentence for the viewer. */
  note?: string;
}

/** Chesterfield's parish church and its spire. Sources and hedges in
 * components/crookedSpire.ts. */
const CROOKED_SPIRE: MonumentPhase[] = [
  { fromYear: 1234, yearLabel: '1234', label: 'Building begins', model: 'crooked-spire', build: 0.1,
    note: 'Work on a new church began in 1234, on a site that already had an older church. Nobody recorded what it looked like then, so this is shown as a building site.' },
  { fromYear: 1325, yearLabel: 'c. 1325', label: 'The great rebuilding', model: 'crooked-spire', build: 0.25,
    note: 'Most of the church you see today was built between about 1325 and 1350. Here the east end and the transepts are up, and the nave and the tower are still rising. The Black Death struck while it was being built.' },
  { fromYear: 1362, yearLabel: 'c. 1362', label: 'The spire goes up', model: 'crooked-spire', build: 0.4,
    note: 'The spire was added in about 1362: a timber frame, eight-sided, and straight. Its top is 228 feet (69 m) above the ground. What covered it at first is not recorded; it is shown as wood.' },
  { fromYear: 1700, yearLabel: 'c. 1700', label: 'Lead on the spire', model: 'crooked-spire', build: 0.55,
    note: 'In the 1600s the spire was covered with about 33 tons of lead, laid in a herringbone pattern. Nobody wrote down when the twist began. It is shown here part-way, as a guess.' },
  { fromYear: 1817, yearLabel: '1817', label: 'Twisted, and nearly lost', model: 'crooked-spire', build: 0.7,
    note: 'A survey in 1817 found rotten timber and the spire pushed to the south. It said the spire should be taken down. It was mended instead. Gilbert Scott restored the church in 1843.' },
  { fromYear: 1961, yearLabel: '1961', label: 'The 1961 fire', model: 'crooked-spire', build: 0.85, state: 'burning',
    note: 'On 22 December 1961 fire took hold in the north of the church. It burnt off the north transept roof and most of a rare 1756 organ. The spire was saved.' },
  { fromYear: 1963, yearLabel: 'today', label: 'Today', model: 'crooked-spire', build: 1,
    note: 'The spire twists 45 degrees and its tip leans 9 ft 6 in (2.9 m) to the south-west. When it was checked in 2000 it was still moving. Chesterfield’s football team are called the Spireites after it.' },
];

const PHASES: Array<{ match: string; phases: MonumentPhase[] }> = [
  {
    // Edinburgh Castle on Castle Rock (components/edinburghCastle.ts). The
    // build fractions pick its periods; the globe swaps the same stages by date
    // (lib/stageTable.ts).
    match: 'edinburgh castle',
    phases: [
      { fromYear: -900, yearLabel: 'c. 900 BCE', label: 'The hillfort', model: 'edinburgh-castle', build: 0.1,
        note: 'People lived on Castle Rock from the Late Bronze Age. By about 600 CE it was Din Eidyn, a stronghold of the Gododdin: a palisade and roundhouses on the bare summit.' },
      { fromYear: 1130, yearLabel: '1130', label: 'David I’s castle', model: 'edinburgh-castle', build: 0.25,
        note: 'King David I made it a royal castle. St Margaret’s Chapel, built for him in memory of his mother, still stands: the oldest building in Edinburgh.' },
      { fromYear: 1370, yearLabel: '1370', label: 'David’s Tower', model: 'edinburgh-castle', build: 0.4,
        note: 'Robert the Bruce had the castle slighted in 1314. David II rebuilt it from 1356 around a great L-plan tower house, David’s Tower, facing the town.' },
      { fromYear: 1511, yearLabel: '1511', label: 'The Great Hall', model: 'edinburgh-castle', build: 0.55,
        note: 'James IV finished the Great Hall on the south side of Crown Square, its hammerbeam roof one of the finest in Scotland, beside the royal lodging.' },
      { fromYear: 1574, yearLabel: '1574', label: 'After the Lang Siege', model: 'edinburgh-castle', build: 0.7,
        note: 'English guns battered David’s Tower down in the Lang Siege of 1573. The Half Moon Battery was built over its ruins, and the palace was remodelled for James VI in 1617.' },
      { fromYear: 1800, yearLabel: '1800', label: 'The garrison', model: 'edinburgh-castle', build: 0.85,
        note: 'A fortress for the army: the Queen Anne Building (1708), the Governor’s House (1742), the North Barracks (1755) and the towering New Barracks (1799); the Esplanade became a parade ground in 1753.' },
      { fromYear: 1927, yearLabel: 'today', label: 'Today', model: 'edinburgh-castle', build: 1,
        note: 'The Gatehouse (1888) and the Scottish National War Memorial (1927), made from the old barracks, complete the castle seen from Princes Street.' },
    ],
  },
  {
    // The Royal Mile, Castlehill to the Netherbow (components/royalMile.ts).
    // A representation: the plots and storeys are a pattern, not a record.
    match: 'royal mile',
    phases: [
      { fromYear: 1130, yearLabel: 'c. 1130', label: 'David I’s burgh', model: 'royal-mile', build: 0.1,
        note: 'King David I made Edinburgh a burgh. Houses of one or two storeys, of timber and thatch, stood on long thin plots running down the ridge from the street. A small stone kirk, St Giles’, stood on the south side. A picture, not a record.' },
      { fromYear: 1513, yearLabel: '1513', label: 'The walled burgh', model: 'royal-mile', build: 0.25,
        note: 'After Flodden (1513) the town was walled, with the Netherbow Port as its east gate. St Giles’ had its crown steeple (about 1495). The Tolbooth and the Luckenbooths stood in the street. Houses had stone ground floors and timber galleries above.' },
      { fromYear: 1647, yearLabel: '1647', label: 'Tall stone lands', model: 'royal-mile', build: 0.45,
        note: 'The year Gordon of Rothiemay drew the town. With no room to spread, it grew up: stone lands of six storeys and more, like Gladstone’s Land (1617-20). Parliament House (1639) and the Tron Kirk (1636-47) are new. The council had banned thatch and timber fronts after fires.' },
      { fromYear: 1765, yearLabel: '1765', label: 'The highest town', model: 'royal-mile', build: 0.65,
        note: 'The year of Edgar’s plan. Some lands reach ten storeys or more. The Royal Exchange (1753-61, now the City Chambers) is new. The Netherbow Port came down in 1764 and the Mercat Cross in 1756.' },
      { fromYear: 1834, yearLabel: '1834', label: 'The new roads cut through', model: 'royal-mile', build: 0.85,
        note: 'North Bridge (1772), Bank Street (1798) and George IV Bridge (1829-34) cut across the ridge. The Tolbooth and the Luckenbooths were pulled down by 1817. St Giles’ was re-cased in the 1830s, and the Tron got a stone spire (1828) after the fire of 1824.' },
      { fromYear: 1893, yearLabel: 'today', label: 'Today', model: 'royal-mile', build: 1,
        note: 'The Hub’s spire (1842-45) is the highest point of the Old Town. Ramsay Garden (1893) stands by the castle. The Mercat Cross was put back in 1885. Many old lands still stand, with closes running down between them.' },
    ],
  },
  {
    // Neuschwanstein on its ridge (components/neuschwanstein.ts); the globe
    // swaps the same stages by date (lib/stageTable.ts).
    match: 'neuschwanstein',
    phases: [
      { fromYear: 1100, yearLabel: 'c. 1100', label: 'Two medieval castles', model: 'neuschwanstein', build: 0.15,
        note: 'The ridge above the Pöllat gorge carried two small castles, Vorderhohenschwangau and Hinterhohenschwangau, guarding the road through the Alps.' },
      { fromYear: 1800, yearLabel: 'by 1800', label: 'The ruins', model: 'neuschwanstein', build: 0.3,
        note: 'Both castles had fallen into ruin. As a boy Ludwig II knew them from his father’s castle of Hohenschwangau across the valley.' },
      { fromYear: 1869, yearLabel: '1869', label: 'Building begins', model: 'neuschwanstein', build: 0.5,
        note: 'The ruins were cleared and the ridge blasted down about 8 m (1868); the foundation stone was laid on 5 September 1869. The Gatehouse was finished first, in 1873, and Ludwig lived in it while the Palas rose.' },
      { fromYear: 1884, yearLabel: '1884', label: 'The Palas', model: 'neuschwanstein', build: 0.75,
        note: 'Ludwig moved into the Palas in 1884. He lived there only 172 days in all: in June 1886 he was declared unfit to rule and died days later.' },
      { fromYear: 1892, yearLabel: '1892', label: 'Completed without him', model: 'neuschwanstein', build: 1,
        note: 'The Bower, the Knights’ House and the Square Tower were finished in a simpler form by 1892. The great keep and the chapel were never built; the castle opened to visitors weeks after Ludwig’s death.' },
    ],
  },
  {
    // Chesterfield's Crooked Spire (components/crookedSpire.ts); the globe swaps
    // the same stages by date (lib/stageTable.ts). Two entries share the phases:
    // the pin's name and the church's own name.
    match: 'crooked spire',
    phases: CROOKED_SPIRE,
  },
  { match: 'st mary and all saints, chesterfield', phases: CROOKED_SPIRE },
  { match: 'chesterfield parish church', phases: CROOKED_SPIRE },
  {
    // Nottingham Castle on Castle Rock (components/nottinghamCastle.ts); the
    // globe swaps the same stages by date (lib/stageTable.ts). What stands
    // today is the ducal mansion turned museum, not a battlemented castle.
    match: 'nottingham castle',
    phases: [
      { fromYear: 1068, yearLabel: '1068', label: 'Norman castle', model: 'nottingham-castle', build: 0.1,
        note: 'William the Conqueror had a timber castle built on the rock in 1068: a wooden tower and palisades above the cliffs.' },
      { fromYear: 1172, yearLabel: 'c. 1172', label: 'Henry II’s stone castle', model: 'nottingham-castle', build: 0.2,
        note: 'King Henry II rebuilt it in stone: an upper bailey with the great tower on top of the rock, and a middle bailey below. The middle bridge of about 1170 still stands.' },
      { fromYear: 1255, yearLabel: '1255', label: 'The outer bailey', model: 'nottingham-castle', build: 0.3,
        note: 'Henry III walled the big outer bailey in stone and built the gatehouse (1252–55). The gatehouse and long runs of that wall still stand.' },
      { fromYear: 1476, yearLabel: '1476', label: 'Royal castle at its height', model: 'nottingham-castle', build: 0.4,
        note: 'Edward IV ordered a new tower and royal rooms in 1476: “the most beautifulest part”, wrote John Leland. Richard III rode from here to Bosworth.' },
      { fromYear: 1651, yearLabel: '1651', label: 'Pulled down', model: 'nottingham-castle', build: 0.5,
        note: 'Parliament’s men held the castle through the Civil War. In 1651 it was pulled down so it could never be used again. Only the outer walls and the gatehouse were left.' },
      { fromYear: 1679, yearLabel: '1679', label: 'Ducal mansion', model: 'nottingham-castle', build: 0.6,
        note: 'The Duke of Newcastle cleared the top of the rock and built a grand Italian-style mansion there (1674–79). His son finished it.' },
      { fromYear: 1831, yearLabel: '1831', label: 'The fire', model: 'nottingham-castle', build: 0.7, state: 'burning',
        note: 'Gutted by fire during the Reform Bill riots of 1831. It stood as a roofless, blackened shell for more than forty years.' },
      { fromYear: 1878, yearLabel: '1878', label: 'Castle Museum', model: 'nottingham-castle', build: 0.85,
        note: 'T. C. Hine rebuilt the shell with a glass-roofed picture gallery. It opened in 1878 as the first town-owned art gallery in Britain outside London.' },
      { fromYear: 2021, yearLabel: 'today', label: 'Today', model: 'nottingham-castle', build: 1,
        note: 'Reopened in 2021 after a big restoration, with a new visitor centre by the medieval gatehouse. Caves run through the rock below, among them Mortimer’s Hole.' },
    ],
  },
  {
    match: 'notre-dame de paris',
    phases: [
      { fromYear: 1163, yearLabel: '1163', label: 'The Gothic cathedral', model: 'cathedral',
        note: 'Begun in 1163, completed around 1345 — a masterpiece of French Gothic, with its great spire and flying buttresses.' },
      { fromYear: 2019, yearLabel: '2019', label: 'The fire', model: 'cathedral', state: 'burning',
        note: 'On 15 April 2019 a blaze destroyed the spire and most of the roof, watched by the world.' },
      { fromYear: 2024, yearLabel: '2024', label: 'Restored', model: 'cathedral',
        note: 'Painstakingly rebuilt and reopened in December 2024, spire and all.' },
    ],
  },
  {
    // Bolsover Castle (components/bolsoverCastle.ts); the globe swaps the same
    // stages by date (lib/stageTable.ts). Sources and hedges in the component.
    match: 'bolsover castle',
    phases: [
      { fromYear: 1100, yearLabel: 'c. 1100', label: 'The Peverel castle', model: 'bolsover-castle', build: 0.1,
        note: 'The Peverel family built the first castle here in the 1100s (some say earlier). No plan of it survives. It is shown as earth banks and a timber fence round the top of the hill.' },
      { fromYear: 1173, yearLabel: '1173', label: 'A stone keep', model: 'bolsover-castle', build: 0.2,
        note: 'A stone keep and a stone wall round the inner yard were built in about 1173-79, when Henry II’s sons rose against him. The keep stood where the Little Castle’s forecourt is now. Its look is a best guess.' },
      { fromYear: 1243, yearLabel: '1220s-40s', label: 'Towers, a kitchen and a barn', model: 'bolsover-castle', build: 0.3,
        note: 'The castle was taken after a siege in 1217. From 1223 the Crown mended it and added four towers, a kitchen and a barn. Where the towers stood is not known; they are spaced round the wall here.' },
      { fromYear: 1553, yearLabel: '1553', label: 'The old castle in ruins', model: 'bolsover-castle', build: 0.4,
        note: 'From 1290 the castle was let to local farmers and slowly fell down. In 1553 it went to the Earl of Shrewsbury. When Sir Charles Cavendish bought it after 1590, it was a ruin.' },
      { fromYear: 1612, yearLabel: '1612', label: 'The Little Castle goes up', model: 'bolsover-castle', build: 0.5,
        note: 'Sir Charles Cavendish began a new “castle” in 1612, designed with Robert Smythson. It was built for fine living and parties, not for war, but made to look like an old Norman keep.' },
      { fromYear: 1621, yearLabel: 'c. 1621', label: 'The Little Castle', model: 'bolsover-castle', build: 0.6,
        note: 'Finished in about 1621 by his son William: a square tower with corner turrets, a taller stair tower and a lantern on the roof. The old inner yard became the walled Fountain Garden, with a walk along the wall top.' },
      { fromYear: 1634, yearLabel: '1634', label: 'The Terrace Range', model: 'bolsover-castle', build: 0.7,
        note: 'From about 1627 a long range of grand rooms went up along the edge of the hill. On 30 July 1634 King Charles I came here and saw Ben Jonson’s masque, Love’s Welcome at Bolsover.' },
      { fromYear: 1644, yearLabel: '1644', label: 'The Civil War', model: 'bolsover-castle', build: 0.75,
        note: 'William Cavendish fought for the King. In 1644 the castle gave in to Parliament and was “slighted”: damaged so it could not be used. How much was broken is not fully known; it is shown roofless and gapped.' },
      { fromYear: 1665, yearLabel: '1660s', label: 'Mended, and the Riding House', model: 'bolsover-castle', build: 0.85,
        note: 'After 1660 William, now a Duke, mended the castle and built the Riding House range, where horses were trained. It is one of the oldest riding houses in England to survive whole. New state rooms he added are not shown.' },
      { fromYear: 1770, yearLabel: 'by the 1770s', label: 'The Terrace Range a ruin', model: 'bolsover-castle', build: 0.92,
        note: 'Later owners lived elsewhere. By the 1770s the Terrace Range had lost its roofs and stood as an empty shell. The Little Castle and the Riding House kept theirs. Nobody lived here after 1883.' },
      { fromYear: 1945, yearLabel: 'today', label: 'Today', model: 'bolsover-castle', build: 1,
        note: 'In 1945 the Duke of Portland gave the castle to the nation. English Heritage looks after it now. The visitor centre and car park are in the real photo, not in the model.' },
    ],
  },
  {
    // Chatsworth House (components/chatsworth.ts); the globe swaps the same
    // stages by date (lib/stageTable.ts). One courtyard plan, rebuilt a side
    // at a time, then doubled in length by the north wing.
    match: 'chatsworth house',
    phases: [
      { fromYear: 1553, yearLabel: '1553', label: 'Building begins', model: 'chatsworth', build: 0.1,
        note: 'Bess of Hardwick and her husband Sir William Cavendish began a new house by the river in 1553. The wet ground was drained with ponds first. This stage is a picture of the work, not a record.' },
      { fromYear: 1569, yearLabel: '1560s', label: 'Bess of Hardwick’s house', model: 'chatsworth', build: 0.2,
        note: 'Finished in the 1560s: four sides round a courtyard, the way in on the west between four turrets. Mary, Queen of Scots was held here several times from 1570. Its size and plan are known; its looks here are a best guess.' },
      { fromYear: 1696, yearLabel: '1696', label: 'Half old, half new', model: 'chatsworth', build: 0.35,
        note: 'The 4th Earl (made 1st Duke of Devonshire in 1694) began rebuilding in 1687, one side at a time. By 1696 William Talman’s new south and east fronts stood against the old west and north sides.' },
      { fromYear: 1707, yearLabel: '1707', label: 'The Baroque house', model: 'chatsworth', build: 0.5,
        note: 'The west front came in 1699–1702 and the curved north front in 1707, the year the 1st Duke died. He kept Bess’s courtyard plan. South of the house lay a great formal garden round the Seahorse Fountain (its pattern here is a best guess).' },
      { fromYear: 1765, yearLabel: '1760s', label: 'Capability Brown’s lawns', model: 'chatsworth', build: 0.65,
        note: 'The 4th Duke had Capability Brown turn the formal gardens into lawns and open park, and moved the way in to the north. He added a kitchen wing (its shape here is a best guess). James Paine built the stables and the bridge.' },
      { fromYear: 1840, yearLabel: '1840', label: 'The north wing', model: 'chatsworth', build: 0.8,
        note: 'The 6th Duke had Sir Jeffry Wyatville build the long north wing, about 120 m, ending in the Belvedere Tower. Its dining room was in use by 1832. An inscription in the house says the work was completed in 1840.' },
      { fromYear: 2018, yearLabel: 'today', label: 'Today', model: 'chatsworth', build: 1,
        note: 'Home of the Duke of Devonshire and open to visitors. Ten years of repairs finished in 2018; the west front’s window frames shine with gold leaf. The river, the bridge, the stables and the Cascade are in the real photo round the model.' },
    ],
  },
  {
    // Wollaton Hall (components/wollatonHall.ts); the globe swaps the same
    // stages by date (lib/stageTable.ts).
    match: 'wollaton hall',
    phases: [
      { fromYear: 1580, yearLabel: '1580', label: 'Building begins', model: 'wollaton-hall', build: 0.1,
        note: 'Sir Francis Willoughby began a new house on the hill in 1580. Robert Smythson is believed to be the designer. The stone came from Ancaster in Lincolnshire. This stage is a picture of the work, not a record.' },
      { fromYear: 1588, yearLabel: '1588', label: 'Smythson’s house', model: 'wollaton-hall', build: 0.25,
        note: 'Finished in 1588: a square house with a tall Prospect Room rising from the middle and a three-storey tower at each corner. The size and shape come from the satellite photo; the heights and carving here are a best guess.' },
      { fromYear: 1642, yearLabel: '1642', label: 'Fire, then empty', model: 'wollaton-hall', build: 0.4,
        note: 'A fire in 1642, and the house stood unused for about forty years. The outside survived. Shown weathered and dark, not wrecked: how it really looked then is not recorded here.' },
      { fromYear: 1687, yearLabel: '1687', label: 'Lived in again', model: 'wollaton-hall', build: 0.25,
        note: 'The family moved back in 1687 and began re-doing the rooms inside. The ceilings of the two main stairs were painted around 1700. The outside stayed much as built.' },
      { fromYear: 1823, yearLabel: '1823', label: 'Wyatville’s changes', model: 'wollaton-hall', build: 1,
        note: 'Jeffry Wyatville re-modelled the house from 1801 into the 1830s. He gave the north front its straight flight of steps (about 1804) and, in 1823, built the low nine-bay service wing on the west side, with a yard at each end.' },
      { fromYear: 1926, yearLabel: '1926', label: 'Natural History Museum', model: 'wollaton-hall', build: 1,
        note: 'Nottingham bought the hall in 1925 and opened it as a museum in 1926. It reopened in 2007 after repairs. In 2011 it was filmed as Wayne Manor for The Dark Knight Rises. The park, lake and stables are in the real photo round the model.' },
    ],
  },
  {
    match: 'parthenon',
    phases: [
      { fromYear: -447, yearLabel: '447 BCE', label: 'Temple of Athena', model: 'greek-temple',
        note: 'Raised on the Acropolis at the height of Athens — a Doric temple to the goddess Athena.' },
      { fromYear: 1687, yearLabel: '1687', label: 'The explosion', model: 'greek-temple', state: 'ruin',
        note: 'A Venetian mortar struck the Ottoman gunpowder stored inside; the blast tore the temple apart. It has stood a ruin ever since.' },
    ],
  },
  {
    match: 'colosseum',
    phases: [
      { fromYear: 80, yearLabel: '80 CE', label: 'The arena', model: 'colosseum',
        note: 'Opened in 80 CE with 100 days of games — gladiators, wild beasts and even mock sea-battles before some 50,000 spectators.' },
      { fromYear: 1349, yearLabel: '1349', label: 'Ruin', model: 'colosseum', state: 'ruin',
        note: 'A great earthquake toppled the south outer wall in 1349, and for centuries its stone was quarried for Rome’s churches and palaces — leaving the ruin we know.' },
    ],
  },
  {
    // The Giza plateau, raised across three reigns — the phase bar steps through
    // the CONSTRUCTION: bare cores rise, then white casing (and perhaps gold caps) go on,
    // and the Sphinx is carved from the bedrock.
    match: 'giza',
    phases: [
      { fromYear: -2600, yearLabel: 'c. 2600 BCE', label: 'Khufu’s pyramid rises', model: 'giza', build: 0.35,
        note: 'The Great Pyramid’s core goes up first — some 2.3 million limestone blocks, hauled up mud-brick ramps under Pharaoh Khufu.' },
      { fromYear: -2560, yearLabel: 'c. 2560 BCE', label: 'Cased in white', model: 'giza', build: 0.6,
        note: 'The finished pyramid is sheathed in smooth white Tura limestone, dazzling in the sun. It may have been crowned with a gilded capstone, but none survives. Khafre begins his own.' },
      { fromYear: -2530, yearLabel: 'c. 2530 BCE', label: 'The Sphinx is carved', model: 'giza', build: 0.88,
        note: 'Khafre’s pyramid is complete, and the Great Sphinx is carved from a knoll of bedrock nearby, guarding the plateau. Menkaure’s smaller pyramid rises last.' },
      { fromYear: -2500, yearLabel: 'c. 2500 BCE', label: 'The plateau complete', model: 'giza', build: 1,
        note: 'All three pyramids stand cased in white (perhaps gold-capped, though no capstone survives), the Sphinx before them, the Nile and its harbours close to the east — the plateau at its height.' },
    ],
  },
  {
    // The Colossus of Rhodes (components/colossus.ts), a REPRESENTATION: no
    // source gives its pose or exact place. The build fractions pick its
    // stages; the globe swaps the same ones by date (lib/stageTable.ts).
    match: 'colossus',
    phases: [
      { fromYear: -292, yearLabel: 'c. 292 BCE', label: 'Being built', model: 'colossus', build: 0.3,
        note: 'Chares of Lindos took about 12 years to make it (Pliny). The bronze went up from the feet, round a frame of iron and stone, with a mound of earth heaped round it to work from (Philo). A picture of that account, not a record.' },
      { fromYear: -280, yearLabel: 'c. 280 BCE', label: 'The Colossus raised', model: 'colossus', build: 1,
        note: 'A bronze Helios about 33 m tall (70 cubits) on a white marble base. Bronze plates over a frame of iron and stone (Philo). Where it stood is disputed: shown here in the harbour area of Rhodes town. The pose is a guess. He did NOT stand across the harbour mouth: that is a later legend.' },
      { fromYear: -226, yearLabel: 'c. 226 BCE', label: 'The earthquake', model: 'colossus', build: 0.6,
        note: 'An earthquake threw it down, about 226 BCE (some say 227 or 224). It broke at the knees (Strabo). Which way it fell is not known; here it lies face up.' },
      { fromYear: -200, yearLabel: 'c. 200 BCE', label: 'The fallen remains', model: 'colossus', state: 'ruin',
        note: 'An oracle said not to raise it again, so it lay on the ground for about 800 years. Pliny saw huge hollows in the broken limbs, with rocks inside. It was sold for scrap in about 654 CE (a later, traditional account).' },
    ],
  },
  {
    match: 'lighthouse of alexandria',
    phases: [
      { fromYear: -280, yearLabel: 'c. 280 BCE', label: 'The Pharos', model: 'pharos',
        note: 'The great lighthouse on Pharos island — over 100 m tall, its fire and mirror guiding ships into Alexandria for more than 1,500 years.' },
      { fromYear: 1303, yearLabel: '1303–1480', label: 'Earthquakes topple it', model: 'pharos', state: 'ruin',
        note: 'A series of earthquakes felled the last surviving ancient Wonder. Its stone was reused for a harbour fort; blocks still lie on the seabed today.' },
    ],
  },
  {
    match: 'mausoleum',
    phases: [
      { fromYear: -350, yearLabel: 'c. 350 BCE', label: 'The tomb of Mausolus', model: 'mausoleum',
        note: 'The towering tomb at Halicarnassus, crowned by a marble chariot — so renowned it gave us the word “mausoleum”.' },
      { fromYear: 1404, yearLabel: 'by 1404', label: 'Fallen to earthquakes', model: 'mausoleum', state: 'ruin',
        note: 'Earthquakes toppled the tomb over the centuries, and crusader knights later quarried its stone for a castle. Only foundations remain.' },
    ],
  },
  {
    match: 'temple of artemis',
    phases: [
      { fromYear: -550, yearLabel: 'c. 550 BCE', label: 'The great temple', model: 'artemis-temple',
        note: 'The colossal Ionic temple at Ephesus, a forest of ~127 columns, funded in part by King Croesus of Lydia.' },
      { fromYear: -356, yearLabel: '356 BCE', label: 'Burned by Herostratus', model: 'artemis-temple', state: 'burning',
        note: 'A man named Herostratus set the temple ablaze to make his name live forever — on, it was said, the very night Alexander the Great was born.' },
      { fromYear: -323, yearLabel: 'rebuilt', label: 'Raised again, grander', model: 'artemis-temple',
        note: 'The Ephesians rebuilt it larger and more splendid than before — the version counted among the Seven Wonders.' },
      { fromYear: 268, yearLabel: '268 CE', label: 'Destroyed', model: 'artemis-temple', state: 'ruin',
        note: 'Sacked by the Goths and later dismantled for its stone. Today a single reassembled column marks the site.' },
    ],
  },
  {
    // Atlantis, drowned "in a single day and night" — the phase bar steps through
    // it. (A flagged hypothesis: the real Richat is a dry natural rock dome.)
    match: 'eye of the sahara',
    phases: [
      { fromYear: -9600, yearLabel: 'her height', label: 'Atlantis', model: 'rings', sea: 0.16,
        note: 'The ringed city at her height — Poseidon’s temple at the heart, the harbour open to the sea, the mountains and their springs to the north.' },
      { fromYear: -9599, yearLabel: 'the deluge', label: 'The deluge', model: 'rings', sea: 1.7,
        note: '“In a single day and night of misfortune…” — the sea climbs, the streets flood, the outer rings vanish beneath the swell.' },
      { fromYear: -9598, yearLabel: 'lost', label: 'Beneath the waves', model: 'rings', sea: 3.1,
        note: '“…Atlantis disappeared into the depths of the sea.” Only the temple’s gilded finial still breaks the surface.' },
    ],
  },
];

/** The phases for a monument, or null if it has none (renders normally). */
export function phasesFor(title: string): MonumentPhase[] | null {
  const t = String(title).toLowerCase();
  for (const p of PHASES) if (t.includes(p.match)) return p.phases;
  return null;
}

/** Index of the phase in force at a given year (the last one that has begun;
 * clamped to the first for years before it was built). */
export function phaseIndexAt(phases: MonumentPhase[], year: number): number {
  let idx = 0;
  for (let i = 0; i < phases.length; i++) if (year >= phases[i].fromYear) idx = i;
  return idx;
}
