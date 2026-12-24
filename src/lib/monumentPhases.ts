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

// Hardwick Hall, Derbyshire (components/hardwickHall.ts). Short notes, plain words.
const HARDWICK: MonumentPhase[] = [
  { fromYear: 1587, yearLabel: 'c. 1587', label: 'Bess rebuilds the Old Hall', model: 'hardwick-hall', build: 0.1,
    note: 'Bess of Hardwick was born here. From about 1587 she rebuilt her father’s house, the Old Hall, with big windows and fine plasterwork. Which parts were old and which new is not shown: this stage is a picture of the work.' },
  { fromYear: 1590, yearLabel: '1590', label: 'The New Hall rising', model: 'hardwick-hall', build: 0.2,
    note: 'Her husband the Earl of Shrewsbury died in 1590. Bess, now very rich, began a new house 130 m from the old one, designed by Robert Smythson. The height of the walls here is a picture, not a record.' },
  { fromYear: 1597, yearLabel: '1597', label: 'Both halls', model: 'hardwick-hall', build: 0.35,
    note: 'Finished in 1597: “more glass than wall”. Six towers carry Bess’s initials ES (Elizabeth Shrewsbury). Each floor is taller than the one below. The Old Hall was kept for guests and servants. Bess died in 1608; Thomas Hobbes died here in 1679.' },
  { fromYear: 1750, yearLabel: '1700s', label: 'The Old Hall falls to ruin', model: 'hardwick-hall', build: 0.5,
    note: 'The family lived mostly at Chatsworth, so Hardwick was hardly changed. The Old Hall lost its roof and became a ruin. The sources we could reach do not give the year, so “the 1700s” is a guess. The New Hall was altered a little in 1788.' },
  { fromYear: 1860, yearLabel: '1860', label: 'The service wing', model: 'hardwick-hall', build: 0.7,
    note: 'A low service wing was added at the back (north-east) in 1860. By then the family kept the old house as it was, on purpose.' },
  { fromYear: 1959, yearLabel: 'today', label: 'Today', model: 'hardwick-hall', build: 1,
    note: 'Given to the nation in lieu of tax (1956) and passed to the National Trust in 1959, near to ruin, and restored. The Old Hall is a roofless ruin cared for by English Heritage; shields keep the rain off its plasterwork.' },
];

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
    // The Canongate, the lower Royal Mile, Netherbow to Holyrood
    // (components/canongate.ts). A representation: the plots and storeys are
    // a pattern, not a record.
    match: 'canongate',
    phases: [
      { fromYear: 1128, yearLabel: '1128', label: 'The abbey is founded', model: 'canongate', build: 0.1,
        note: 'King David I founded Holyrood Abbey in 1128. About 1143 he let the canons start a burgh on the road up to Edinburgh: the "canons\u2019 gait". A few low houses of timber and thatch. The first church is known only from digging, so it is drawn small and plain.' },
      { fromYear: 1513, yearLabel: '1513', label: 'Abbey and palace', model: 'canongate', build: 0.25,
        note: 'The great Gothic abbey (rebuilt 1195-1230) had twin west towers, a central tower and a long choir. James IV built a palace beside it (1501-05), with a gatehouse on Abbey Strand. Its exact shape is not known. Houses had timber fronts.' },
      { fromYear: 1647, yearLabel: '1647', label: 'Tower, Tolbooth and nave', model: 'canongate', build: 0.4,
        note: 'James V\u2019s tower (1528-36) is the oldest part of the palace. The choir and transepts were pulled down in 1570; the nave was kept as a church. New: the Tolbooth (1591), Huntly House (1570), Moray House (after 1618).' },
      { fromYear: 1691, yearLabel: '1691', label: 'Bruce\u2019s palace', model: 'canongate', build: 0.55,
        note: 'After a fire in 1650, Sir William Bruce rebuilt the palace (1671-79) round a square court, with a second tower to match James V\u2019s. The Canongate Kirk (1688-91) and Queensberry House (1667-70) are new.' },
      { fromYear: 1834, yearLabel: '1834', label: 'The abbey in ruins', model: 'canongate', build: 0.7,
        note: 'The abbey\u2019s new stone roof fell in on 2 December 1768. It has been a roofless ruin since. Whitefoord House (1769) is new. The palace\u2019s outbuildings were cleared (1824-34). North Bridge (1772) took the traffic away, and the street declined.' },
      { fromYear: 1880, yearLabel: '1880', label: 'Victorian Canongate', model: 'canongate', build: 0.85,
        note: 'The Canongate joined Edinburgh in 1856. Breweries filled ground at the foot of the street (their buildings here are a pattern, not a record). The Tolbooth was restored in 1875. Smoke blackened the stone.' },
      { fromYear: 2004, yearLabel: 'today', label: 'Today', model: 'canongate', build: 1,
        note: 'Many houses were rebuilt in the 1950s and 60s. Dynamic Earth opened in 1999 and the Scottish Parliament in 2004, on old brewery ground. Queensberry House is part of the Parliament. The Tolbooth\u2019s clock (1884) hangs over the street.' },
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
      { fromYear: 1553, yearLabel: '1553', label: 'Left to decay, then granted to Shrewsbury', model: 'bolsover-castle', build: 0.4,
        note: 'From 1290 the castle was let to farmers and fell into disrepair. In 1553 Edward VI granted it to the Earl of Shrewsbury (the grant, not a ruin date); by the 1590 sale to Sir Charles Cavendish it was “the ruins”. Shown run down.' },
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
        note: 'The 4th Earl (made 1st Duke of Devonshire in 1694) began rebuilding in 1687, one side at a time. By 1696 William Talman’s new south and east fronts stood against the old west and north sides. A first, smaller Cascade was made in 1696; its size is not known, so it is not shown.' },
      { fromYear: 1707, yearLabel: '1707', label: 'The Baroque house', model: 'chatsworth', build: 0.5,
        note: 'The west front came in 1699–1702 and the curved north front in 1707, the year the 1st Duke died. He kept Bess’s courtyard plan. South of the house lay a great formal garden round the Seahorse Fountain (its pattern here is a best guess). Beyond it the Canal Pond was dug in 1702. Up the hill the Cascade was rebuilt larger in 1701, with Thomas Archer’s Cascade House at its head.' },
      { fromYear: 1765, yearLabel: '1760s', label: 'Capability Brown’s lawns', model: 'chatsworth', build: 0.65,
        note: 'The 4th Duke had Capability Brown turn the formal gardens into lawns and open park, and moved the way in to the north. He added a kitchen wing (its shape here is a best guess). James Paine built the stables and the bridge. Brown spared the Cascade and the Canal Pond.' },
      { fromYear: 1840, yearLabel: '1840', label: 'The north wing', model: 'chatsworth', build: 0.8,
        note: 'The 6th Duke had Sir Jeffry Wyatville build the long north wing, about 120 m, ending in the Belvedere Tower. Its dining room was in use by 1832. An inscription in the house says the work was completed in 1840. In 1844 Joseph Paxton’s Emperor Fountain was added to the Canal Pond for a visit by the Tsar that never came. Its jet once reached 90 m; it usually runs at about half that.' },
      { fromYear: 2018, yearLabel: 'today', label: 'Today', model: 'chatsworth', build: 1,
        note: 'Home of the Duke of Devonshire and open to visitors. Ten years of repairs finished in 2018; the west front’s window frames shine with gold leaf. The Cascade’s water was turned off in 2024 and repairs began in 2026. The river, the bridge and the stables are in the real photo round the model.' },
    ],
  },
  {
    // Hardwick Hall and the Old Hall beside it (components/hardwickHall.ts); the
    // globe swaps the same stages by date (lib/stageTable.ts). Two entries
    // share the phases: the house and the Old Hall's own name.
    match: 'hardwick hall',
    phases: HARDWICK,
  },
  { match: 'hardwick old hall', phases: HARDWICK },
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
    // Derby Cathedral (components/derbyCathedral.ts); the globe swaps the same
    // stages by date (lib/stageTable.ts). Sources and hedges in the component.
    match: 'derby cathedral',
    phases: [
      { fromYear: 1510, yearLabel: 'c. 1510', label: 'A new tower', model: 'derby-cathedral', build: 0.1,
        note: 'All Saints was founded in about 943, but nothing of that church is left. The church here was built in the 1300s. In about 1510 work began on a new west tower (some sources say 1520). The old church’s look is a best guess.' },
      { fromYear: 1532, yearLabel: 'c. 1532', label: 'The tower finished', model: 'derby-cathedral', build: 0.3,
        note: 'The tower was finished in about 1532: three stages, a tall window for the bells on each side, battlements and tall pinnacles. It is 212 feet (about 65 m) to the pinnacle tops, one of the tallest church towers in England.' },
      { fromYear: 1723, yearLabel: '1723', label: 'The old church pulled down', model: 'derby-cathedral', build: 0.5,
        note: 'By 1700 the old church was falling down. In February 1723 the vicar, Dr Michael Hutchinson, had workmen pull it down overnight. Only the tower was kept. New walls to James Gibbs’s design went up behind it.' },
      { fromYear: 1725, yearLabel: '1725', label: 'James Gibbs’s church', model: 'derby-cathedral', build: 0.7,
        note: 'The new church opened in November 1725. It is plain and classical: five tall round-topped windows a side, paired pilasters and a balustrade on top. Inside, one big room with no galleries. A three-part “Venetian” window lit the east end.' },
      { fromYear: 1927, yearLabel: '1927', label: 'A cathedral', model: 'derby-cathedral', build: 0.7,
        note: 'On 1 July 1927 All Saints became Derby Cathedral, the seat of the new Bishop of Derby. The outside did not change. The clock dials (west and south) are shown from the next stage on; when they first went up is not known here.' },
      { fromYear: 1967, yearLabel: '1967', label: 'The east end going up', model: 'derby-cathedral', build: 0.85,
        note: 'From 1967 Sebastian Comper built a new east end (a retrochoir) behind the altar, in a style to match Gibbs. The ground falls away to the east here, toward Full Street and the river.' },
      { fromYear: 1972, yearLabel: 'today', label: 'Today', model: 'derby-cathedral', build: 1,
        note: 'The east end was finished in 1972, lower than Gibbs’s church and with a three-sided bay in the middle. Peregrine falcons have nested on the tower since 2006. The heights and window details here are a best guess from photos.' },
    ],
  },
  {
    // Peveril Castle (components/peverilCastle.ts); the globe swaps the same
    // stages by date (lib/stageTable.ts). Sources and hedges in the component.
    match: 'peveril castle',
    phases: [
      { fromYear: 1086, yearLabel: 'by 1086', label: 'The Norman castle', model: 'peveril-castle', build: 0.1,
        note: 'A reconstruction. William Peverel built a castle on this crag some time between 1066 and 1086, when the Domesday Book names it. It seems to have been built in stone from the start: the north wall has Norman herringbone stonework. What stood inside is not known. Only an old hall is shown, on its footings.' },
      { fromYear: 1176, yearLabel: '1176', label: 'A stone keep', model: 'peveril-castle', build: 0.3,
        note: 'King Henry II paid £184 for a square stone keep in 1175–77. It is under 12 m across and 15 m tall on its low side. A small tower on the north wall and the gatehouse are also of the 1100s. The keep’s roof and windows here are a best guess.' },
      { fromYear: 1300, yearLabel: 'by 1300', label: 'The castle complete', model: 'peveril-castle', build: 0.5,
        note: 'Building went on through the 1200s. By 1300 the castle was complete: a new hall by the north wall, a chapel (first named in 1246), rooms on the west wall and two round towers on the south wall. Their outlines here are a best guess.' },
      { fromYear: 1374, yearLabel: '1374', label: 'Lead removal ordered', model: 'peveril-castle', build: 0.7,
        note: 'In 1374 John of Gaunt ordered the lead stripped from the buildings, to reuse at Pontefract Castle. That order is recorded. Showing every roof gone from this year is our interpretation. A survey in 1561 found the castle decayed; local courts still met here until 1600.' },
      { fromYear: 1609, yearLabel: '1609', label: 'Recorded ruinous', model: 'peveril-castle', build: 1,
        note: 'A survey of 1609 called the castle “very ruinous and serveth for no use”. What stood then is not recorded, so this is a representation of that ruin, using today’s remains as a stand-in. Later, the keep’s smooth facing stones were taken from three sides.' },
      { fromYear: 1932, yearLabel: 'today', label: 'Today', model: 'peveril-castle', build: 1,
        note: 'A representation of the ruin today. The Office of Works took the castle into care in 1932; English Heritage looks after it now. The keep stands roofless; its south-east face keeps its smooth stone. The north wall stands. The south wall is a modern rebuild on the old line.' },
    ],
  },
  {
    // Hadrian's Wall at Sewingshields (components/hadriansWall.ts); the globe
    // swaps the same stages by date (lib/stageTable.ts). Sources and hedges in
    // the component. Only the Wall's own name matches (not its forts).
    match: "hadrian's wall",
    phases: [
      { fromYear: 122, yearLabel: 'c. 122', label: 'Building the Wall', model: 'hadrians-wall', build: 0.2,
        note: 'Before this, the frontier was the Stanegate road and its forts, a few km to the south. Building began in about 122 under the Emperor Hadrian, by soldiers of three legions. Turrets and milecastles went up first, then the wall between them. Here it was stone from the start (further west it was first built of turf). Turret 34A is shown only marked out: it seems to have been built late. Which stretches were finished first is a picture, not a record.' },
      { fromYear: 128, yearLabel: 'c. 128', label: 'The Wall in use', model: 'hadrians-wall', build: 1,
        note: 'Most of the Wall took about six years. A stone wall about 4.5 m high, a turret every third of a Roman mile and a small fort (milecastle) with a gate every mile. From Milecastle 34 eastwards a ditch lies in front; on Sewingshields Crags none was needed. Whether the top had a walkway or battlements is not known. The Vallum earthwork to the south is not drawn: its line here could not be read from open data.' },
      { fromYear: 142, yearLabel: 'c. 142', label: 'The frontier moves north', model: 'hadrians-wall', build: 0.4,
        note: 'The Emperor Antoninus Pius began a new turf wall in Scotland, the Antonine Wall, in about 142. Hadrian’s Wall was left with few men. Many turrets were robbed of stone at this time. How much each turret here lost is a guess.' },
      { fromYear: 162, yearLabel: 'c. 162', label: 'Back to Hadrian’s Wall', model: 'hadrians-wall', build: 1,
        note: 'The Antonine Wall was given up in about 162 (some sources say 164) and the army came back. The turrets were rebuilt and manned again. The Military Way, a road behind the Wall, was probably built soon after; it is not drawn.' },
      { fromYear: 200, yearLabel: 'c. 200', label: 'Turrets taken down', model: 'hadrians-wall', build: 0.55,
        note: 'In the late 2nd or early 3rd century the turrets in this part of the Wall (from 33B to 41B) were given up and taken down, and the gap in the wall behind each was filled. Milecastle 35 got new buildings on its east and west sides. Where they stood inside is a guess.' },
      { fromYear: 410, yearLabel: 'c. 410', label: 'After Rome', model: 'hadrians-wall', build: 0.7,
        note: 'Roman rule in Britain ended in about 410; when the last soldiers left this stretch is not known. With nobody to mend it, roofs fell in. The Wall still stood tall: Bede, who died in 735, gave it as 12 feet (about 3.7 m) high where he knew it.' },
      { fromYear: 1300, yearLabel: 'c. 1300', label: 'Medieval farms and a tower', model: 'hadrians-wall', build: 0.85,
        note: 'The Wall became a quarry. Between the 1200s and 1500s two longhouses were built inside Milecastle 35, of its stone (their size and thatch are a guess). Sewingshields had a tower, called a castle in a list of 1415. Nothing of it shows today and its exact place is not known: it is drawn at Wikidata’s point, and its look is a guess.' },
      { fromYear: 1800, yearLabel: 'early 1800s', label: 'A farm of Roman stone', model: 'hadrians-wall', build: 0.9,
        note: 'Sewingshields farmhouse was built in the early 1800s; its back wall is squared stone taken from the Wall (Historic England). It stands on the site of Turret 34B. The farm buildings drawn are today’s, from OpenStreetMap; which stood then is not known. When the tower fell is not known either.' },
      { fromYear: 1980, yearLabel: 'today', label: 'Today', model: 'hadrians-wall', build: 1, state: 'ruin',
        note: 'Turret 34A was consolidated in 1912 and 1971 and Milecastle 35 after digs in 1978-80 (its medieval houses were removed then). Milecastle 34 has no remains: a walled clump of trees marks it. The Wall became a World Heritage Site in 1987 and the Hadrian’s Wall Path opened in 2003. Heights of what shows today are judged.' },
    ],
  },
  {
    // Haddon Hall (components/haddonHall.ts); the globe swaps the same stages
    // by date (lib/stageTable.ts). Sources and hedges in the component.
    match: 'haddon hall',
    phases: [
      { fromYear: 1370, yearLabel: 'c. 1370', label: 'The medieval house', model: 'haddon-hall', build: 0.2,
        note: 'A reconstruction. The manor is in the Domesday survey (1086–87), held by William Peverel, and the Vernons had it from about 1170. What stood here before about 1370 is not known, so nothing is shown before then. The great hall, kitchens and parlour date from about 1370. The Peveril Tower is older. A wall is shown round the rest. The chapel is shown whole, but it was finished in 1427.' },
      { fromYear: 1480, yearLabel: 'late 1400s', label: 'The gate tower and courtyards', model: 'haddon-hall', build: 0.45,
        note: 'The house was enlarged in the 1400s, mostly by the Vernons. The four-storey gate tower on the north-west front is late 1400s. Ranges of rooms now ring both courtyards. Which range was built when is our best reading of a 1909 plan, not a record. Heights and windows are a best guess.' },
      { fromYear: 1600, yearLabel: 'c. 1600', label: 'The long gallery and terraces', model: 'haddon-hall', build: 1,
        note: 'The long gallery (about 33 m) was built on the south-east side around 1600; sources differ on whether it is late 1500s or early 1600s. Below it the garden was laid out in terraces; the top terrace wall, with its balustrade and ball finials, is early 1600s. Dorothy Vernon married John Manners in 1563 and the hall passed to the Manners family.' },
      { fromYear: 1920, yearLabel: 'today', label: 'Restored', model: 'haddon-hall', build: 1,
        note: 'The Manners family (Dukes of Rutland from 1703) lived mostly elsewhere, so the hall was left almost as it was. From the 1920s the 9th Duke restored it. It is shown as it stands today, from OpenStreetMap’s plan. This stage and the one before share one model.' },
    ],
  },
  {
    // The White House (components/whiteHouse.ts); the globe swaps the same
    // stages by date (lib/stageTable.ts). Sources and hedges in the component.
    // Neutral, plain words; every new-wing fact is "reported" with its date.
    match: 'the white house',
    phases: [
      { fromYear: 1792, yearLabel: '1792–1800', label: 'Hoban’s house', model: 'white-house', build: 0.2,
        note: 'The cornerstone was laid on 13 October 1792. James Hoban, an Irish-born architect, designed the house; its sandstone walls, most likely from Aquia Creek in Virginia, rose until 1800 (shown finished). Enslaved African Americans quarried stone; Scottish masons built the walls. The stone was whitewashed in 1798, and John Adams moved in on 1 November 1800. The roof’s shape is a best guess.' },
      { fromYear: 1814, yearLabel: '1814', label: 'Burned', model: 'white-house', build: 0.3,
        note: 'On 24 August 1814, in the War of 1812, British forces set the house on fire. Only the outer walls were left, and most of them later had to be taken down and rebuilt (parts of the south wall were kept). The story that it was first painted white to hide the burns is a myth.' },
      { fromYear: 1817, yearLabel: '1817', label: 'Rebuilt', model: 'white-house', build: 0.2,
        note: 'Hoban and Benjamin Latrobe oversaw the rebuilding, from 1815 to 1817. President James Monroe moved in in October 1817. The house looked much as before, so this stage shows the 1800 house again.' },
      { fromYear: 1830, yearLabel: '1824–30', label: 'The porticoes', model: 'white-house', build: 0.5,
        note: 'The curved South Portico was built in 1824 and the North Portico, over the main door, in 1829–30 (sources give either year); both to Hoban’s design. On the globe both appear from 1830. The number of columns is a best guess.' },
      { fromYear: 1902, yearLabel: '1902', label: 'New wings', model: 'white-house', build: 0.6,
        note: 'In 1902 Theodore Roosevelt had the architects McKim, Mead & White move the offices out into a new West Wing and build an entrance on the east. The low colonnades on each side were rebuilt. The first Oval Office followed in 1909. The sizes of the 1902 wings here are a best guess.' },
      { fromYear: 1948, yearLabel: '1927–1952', label: 'The house as rebuilt', model: 'white-house', build: 0.9,
        note: 'The third floor in the roof came in 1927, the larger West Wing with today’s Oval Office in 1934, the East Wing’s second storey in 1942 and the Truman Balcony in 1948 (one source says 1946); on the globe they all appear from 1948. From 1949 to 1952 the whole inside was taken out and rebuilt on a new steel frame, inside the old outer walls; from outside it looked much the same, so that work is not drawn. The East Wing’s outline is judged from photographs.' },
      { fromYear: 2025, yearLabel: '2025', label: 'The East Wing pulled down', model: 'white-house', build: 0.95,
        note: 'The White House announced a new ballroom on 31 July 2025. Ground work began in September 2025. From 20 October 2025 the East Wing and the East Colonnade were pulled down, for a new and larger East Wing. The bunker under it was taken out too. The dug-out site is drawn simply.' },
      { fromYear: 2026, yearLabel: 'today', label: 'The new East Wing rising', model: 'white-house', build: 1,
        note: 'Under construction as of 11 December 2026. The last steel beam went in on 4 November 2026 (reported); the first stone columns went up in early December. Shown as a simple massing of the frame on its mapped outline, as tall as the house (as the plans say): not the finished design.' },
    ],
  },
  {
    match: 'parthenon',
    phases: [
      { fromYear: -447, yearLabel: '447 BCE', label: 'Being built', model: 'parthenon', build: 0.4,
        note: 'Work began in 447 BCE, at the height of Athens. This is a picture of the work; how far it had got in any one year is not known.' },
      { fromYear: -438, yearLabel: '438 BCE', label: 'Temple of Athena', model: 'parthenon', build: 1,
        note: 'A Doric temple to the goddess Athena on the Acropolis, dedicated in 438 BCE. The carving went on until 432 BCE. The paint colours are a best guess.' },
      { fromYear: 1687, yearLabel: '1687', label: 'The explosion', model: 'parthenon', state: 'ruin',
        note: 'A Venetian mortar struck the Ottoman gunpowder stored inside; the blast tore the temple apart. It has stood a ruin ever since. Shown as it is today, with the restorers’ new marble.' },
    ],
  },
  {
    match: 'angkor wat',
    phases: [
      { fromYear: 1113, yearLabel: 'from 1113', label: 'Being built', model: 'angkor', build: 0.4,
        note: 'King Suryavarman II began the temple early in his reign. This is a picture of the work; how far it had got in any one year is not known.' },
      { fromYear: 1150, yearLabel: 'c. 1150', label: 'The temple-mountain', model: 'angkor', build: 1,
        note: 'Built for the god Vishnu, and later a Buddhist temple. Its five towers stand for the peaks of Mount Meru, home of the gods. Unusually, it faces west.' },
    ],
  },
  {
    match: 'taj mahal',
    phases: [
      { fromYear: 1632, yearLabel: '1632', label: 'Being built', model: 'taj-mahal', build: 0.4,
        note: 'The emperor Shah Jahan began the tomb for his wife Mumtaz Mahal, who had died in 1631. This is a picture of the work: brick inside, white marble outside, and a long earth ramp.' },
      { fromYear: 1648, yearLabel: '1648', label: 'The tomb complete', model: 'taj-mahal', build: 1,
        note: 'The tomb was finished in 1648 and the buildings and garden round it about five years later. The mosque is on the west; its twin on the east is there for balance.' },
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
    // The Han wall west of the Jade Gate (components/greatWallSections.ts).
    match: 'han great wall near yumen',
    phases: [
      { fromYear: -101, yearLabel: 'c. 101 BC', label: 'The Han wall', model: 'great-wall-han',
        note: 'Emperor Wu of Han pushed the wall far into the west, about 100 BC. Here it was built of layers of gravel and reeds or tamarisk branches, packed hard, about 3 to 4 m high (a typical figure). A line of beacon towers ran with it. The line is from OpenStreetMap.' },
      { fromYear: 400, yearLabel: 'later', label: 'Worn by the wind', model: 'great-wall-han', state: 'ruin',
        note: 'Long abandoned (the date is approximate). Two thousand years of desert wind have worn it low, but stretches still stand two or three metres high, the reed layers still showing.' },
    ],
  },
  {
    // Xiaofangpan, the Jade Gate (components/greatWallSections.ts).
    match: 'yumen pass',
    phases: [
      { fromYear: -111, yearLabel: 'c. 111 BC', label: 'The Jade Gate', model: 'great-wall-yumenguan',
        note: 'A small square fort of rammed earth, about 24 m a side and 9.7 m high, with gates on the west and north. Jade from Khotan came into China through here, on the Silk Road. Its date is debated: some think the Han gate stood a little way off. The parapet on top is a guess. Placed on its OpenStreetMap footprint.' },
      { fromYear: 400, yearLabel: 'later', label: 'The ruined fort', model: 'great-wall-yumenguan', state: 'ruin',
        note: 'Abandoned long ago (the date is approximate). The walls still stand almost to their full height, worn at the top and corners.' },
    ],
  },
  {
    // Jiayuguan, the western end of the Ming wall (components/greatWallSections.ts).
    match: 'jiayu pass',
    phases: [
      { fromYear: 1372, yearLabel: '1372', label: 'The first fort', model: 'great-wall-jiayuguan', build: 0.3,
        note: 'General Feng Sheng built an earthen fort here in 1372, at the narrowest point of the Hexi Corridor. Shown as its inner city only, its corners at the corner towers. A picture, not a record.' },
      { fromYear: 1539, yearLabel: '1539', label: 'The pass complete', model: 'great-wall-jiayuguan', build: 1,
        note: 'By about 1539-40 the fort had its outer walls, its three great gate towers (Guanghua, Rouyuan and the Jiayu Pass tower, three storeys each) and walls running north and south to the hills. Walls, towers and gates are laid out from OpenStreetMap. It was restored in modern times.' },
    ],
  },
  {
    // Juyongguan, the pass below Badaling (components/greatWallSections.ts).
    match: 'juyong pass',
    phases: [
      { fromYear: 1345, yearLabel: '1345', label: 'The Cloud Platform', model: 'great-wall-juyongguan', build: 0.4,
        note: 'Built 1342-45 under the Yuan: a white marble platform with an arched way through it, carved with Buddhist pictures and texts in six scripts. Three white stupas stood on top. Their exact form is not known.' },
      { fromYear: 1368, yearLabel: '1368', label: 'The Ming pass fort', model: 'great-wall-juyongguan', build: 1,
        note: 'From 1368 the Ming built a fort right round the valley, its walls climbing both hills, with gates north and south. The stupas were gone.' },
      { fromYear: 1800, yearLabel: 'c. 1800', label: 'Not kept up', model: 'great-wall-juyongguan', state: 'ruin',
        note: 'In Qing times the wall was no longer needed and fell into ruin (the date is approximate).' },
      { fromYear: 1998, yearLabel: '1990s', label: 'Rebuilt', model: 'great-wall-juyongguan', build: 1,
        note: 'The fort walls and towers were rebuilt in the 1990s. The Cloud Platform is the original.' },
    ],
  },
  {
    // Mutianyu (components/greatWallSections.ts).
    match: 'mutianyu',
    phases: [
      { fromYear: 555, yearLabel: 'c. 555', label: 'Northern Qi wall', model: 'great-wall-mutianyu', build: 0.2,
        note: 'The first wall here was built under the Northern Qi in the mid-500s, of rammed earth. Shown on the Ming line, which is a simplification.' },
      { fromYear: 1368, yearLabel: 'c. 1368', label: 'Early Ming wall', model: 'great-wall-mutianyu', build: 0.5,
        note: 'Under the first Ming emperor a stone wall went up on the old line (the date is approximate).' },
      { fromYear: 1569, yearLabel: '1569', label: 'The brick wall', model: 'great-wall-mutianyu', build: 1,
        note: 'Rebuilt in brick in 1569. Mutianyu has battlements on BOTH sides, and Zhengguantai: three watchtowers side by side on one platform. Towers from OpenStreetMap.' },
      { fromYear: 1800, yearLabel: 'c. 1800', label: 'Not kept up', model: 'great-wall-mutianyu', state: 'ruin',
        note: 'In Qing times the wall was left to decay: battlements fell and trees grew on it (the date is approximate).' },
      { fromYear: 1986, yearLabel: '1980s', label: 'Restored', model: 'great-wall-mutianyu', build: 1,
        note: 'Restored in the 1980s and opened to visitors.' },
    ],
  },
  {
    // Gubeikou (components/greatWallSections.ts).
    match: 'gubeikou great wall',
    phases: [
      { fromYear: 555, yearLabel: 'c. 555', label: 'Northern Qi wall', model: 'great-wall-gubeikou', build: 0.3,
        note: 'Gubeikou guards the gap where the Chao River runs through the hills. The Northern Qi walled it in the mid-500s.' },
      { fromYear: 1567, yearLabel: '1567', label: 'The Ming wall', model: 'great-wall-gubeikou', build: 1,
        note: 'Qi Jiguang rebuilt the wall in brick from 1567, on the hills either side of the pass. Wall lines and towers from OpenStreetMap.' },
      { fromYear: 1800, yearLabel: 'c. 1800', label: 'Wild wall', model: 'great-wall-gubeikou', state: 'ruin',
        note: 'Never restored. It decayed from Qing times (the date is approximate), and was damaged in fighting in 1933. Much of it is still a ruin.' },
    ],
  },
  {
    // Jinshanling (components/greatWallSections.ts).
    match: 'jinshanling',
    phases: [
      { fromYear: 1368, yearLabel: 'c. 1368', label: 'Early Ming wall', model: 'great-wall-jinshanling', build: 0.4,
        note: 'An early Ming wall on this ridge (the date is approximate).' },
      { fromYear: 1570, yearLabel: '1570', label: 'Qi Jiguang’s wall', model: 'great-wall-jinshanling', build: 1,
        note: 'Rebuilt 1567-70 by Qi Jiguang and Tan Lun, with watchtowers very close together: about 18 in this 2 km, from OpenStreetMap. The Big and Little Jinshan towers are in the west.' },
      { fromYear: 1800, yearLabel: 'c. 1800', label: 'Not kept up', model: 'great-wall-jinshanling', state: 'ruin',
        note: 'Left to decay in Qing times (the date is approximate).' },
      { fromYear: 1985, yearLabel: '1980s', label: 'Partly restored', model: 'great-wall-jinshanling', build: 1,
        note: 'The middle part was restored from the 1980s. Parts at the ends are still old and worn.' },
    ],
  },
  {
    // Simatai, the steep east ridge (components/greatWallSections.ts).
    match: 'simatai',
    phases: [
      { fromYear: 555, yearLabel: 'c. 555', label: 'Northern Qi wall', model: 'great-wall-simatai', build: 0.2,
        note: 'First walled under the Northern Qi (mid-500s).' },
      { fromYear: 1368, yearLabel: 'c. 1368', label: 'Early Ming wall', model: 'great-wall-simatai', build: 0.5,
        note: 'An early Ming wall (the date is approximate).' },
      { fromYear: 1569, yearLabel: '1569', label: 'Qi Jiguang’s wall', model: 'great-wall-simatai', build: 1,
        note: 'Rebuilt in brick by Qi Jiguang. On the east ridge it climbs very steeply to Wangjing Tower ("looking at Beijing tower"), near 1,000 m up. The ridge line is from OpenStreetMap; the ground model smooths the knife-edge a little.' },
      { fromYear: 1800, yearLabel: 'c. 1800', label: 'Old and worn', model: 'great-wall-simatai', state: 'ruin',
        note: 'The east ridge was never rebuilt, so it is shown worn to this day (from about 1800, approximate). It is one of the most original parts of the wall.' },
    ],
  },
  {
    // Huangyaguan (components/greatWallSections.ts).
    match: 'huangya pass',
    phases: [
      { fromYear: 557, yearLabel: '557', label: 'Northern Qi wall', model: 'great-wall-huangyaguan', build: 0.3,
        note: 'First built under the Northern Qi in 557.' },
      { fromYear: 1567, yearLabel: '1567', label: 'The Ming wall', model: 'great-wall-huangyaguan', build: 1,
        note: 'Rebuilt in brick by Qi Jiguang from 1567. Wall lines from OpenStreetMap.' },
      { fromYear: 1800, yearLabel: 'c. 1800', label: 'Not kept up', model: 'great-wall-huangyaguan', state: 'ruin',
        note: 'Left to decay in Qing times (the date is approximate).' },
      { fromYear: 1985, yearLabel: '1980s', label: 'Restored', model: 'great-wall-huangyaguan', build: 1,
        note: 'Restored 1984-87.' },
    ],
  },
  {
    // Laolongtou, where the wall meets the sea (components/greatWallSections.ts).
    match: 'old dragon\'s head',
    phases: [
      { fromYear: 1579, yearLabel: 'c. 1579', label: 'Into the sea', model: 'great-wall-laolongtou', build: 1,
        note: 'Old Dragon’s Head: the eastern end of the wall, built out into the Bohai Sea in stone (about 1579). Chenghai Tower stands on the wall above it. Walls and buildings from OpenStreetMap.' },
      { fromYear: 1900, yearLabel: '1900', label: 'Wrecked', model: 'great-wall-laolongtou', state: 'ruin',
        note: 'Foreign troops wrecked it in 1900. Chenghai Tower was destroyed.' },
      { fromYear: 1987, yearLabel: '1980s', label: 'Rebuilt', model: 'great-wall-laolongtou', build: 1,
        note: 'Rebuilt in the 1980s, with Chenghai Tower.' },
    ],
  },
  {
    // The Statue of Zeus at Olympia in its temple (components/zeus.ts), a
    // REPRESENTATION after Pausanias, the excavated temple and Wikipedia. The
    // build fractions pick its stages; the globe swaps the same ones by date.
    match: 'statue of zeus',
    phases: [
      { fromYear: -472, yearLabel: 'c. 472 BCE', label: 'The temple being built', model: 'zeus-statue', build: 0.2,
        note: 'The people of Elis began a great Doric temple to Zeus, designed by Libon of Elis: 6 by 13 columns, each about 10.5 m high, of local stone coated in white stucco. How it looked while being built is a guess.' },
      { fromYear: -456, yearLabel: '456 BCE', label: 'The temple finished', model: 'zeus-statue', build: 0.5,
        note: 'About 64 by 28 m and 20.7 m to the top of its gables, roofed in marble tiles, with a gilt Victory and gilt cauldrons on the roof. Its inner hall stood empty for some twenty years.' },
      { fromYear: -435, yearLabel: 'c. 435 BCE', label: 'The Statue of Zeus (a representation)', model: 'zeus-statue', build: 1,
        note: 'Phidias made Zeus enthroned, about 12.4 m high, of ivory and gold on a wooden frame, holding a Victory and a sceptre with an eagle. Writers said that if he stood up he would unroof the temple. Here the roof is cut away so you can see him.' },
      { fromYear: 426, yearLabel: '426 CE', label: 'Burned', model: 'zeus-statue', build: 0.8,
        note: 'The sanctuary burned in 426. The statue was gone: either taken to Constantinople and lost in a palace fire in 475, or burned here. The stone temple stood without its roof.' },
      { fromYear: 522, yearLabel: '522 and 551 CE', label: 'Thrown down', model: 'zeus-statue', state: 'ruin',
        note: 'Earthquakes in 522 and 551 threw down the columns, whose drums still lie in rows where they fell. Floods then buried the site under up to 8 m of silt until German archaeologists dug it out from 1875.' },
    ],
  },
  {
    // The Lighthouse of Alexandria (components/pharos.ts), a REPRESENTATION
    // after Thiersch (1909) from al-Balawi's measurements (1166). The build
    // fractions pick its stages; the globe swaps the same ones by date.
    match: 'lighthouse of alexandria',
    phases: [
      { fromYear: -297, yearLabel: 'c. 297 BCE', label: 'Being built', model: 'pharos', build: 0.3,
        note: 'Sostratus of Cnidus built it on the tip of Pharos island, begun under Ptolemy I. Shown half built, in scaffolding. How it was built is a guess.' },
      { fromYear: -280, yearLabel: 'c. 280 BCE', label: 'The lighthouse finished', model: 'pharos', build: 1,
        note: 'Finished under Ptolemy II. About 100 m or more of light stone in three stages: square, eight-sided and round, with a fire at the top. A long ramp led to an Egyptian-style door. The statue on top and the corner Tritons are known only from coins.' },
      { fromYear: 956, yearLabel: '956 CE', label: 'The top falls', model: 'pharos', build: 0.6,
        note: 'Earthquakes cracked it in 796 and 951. In 956 the top 20 m and the statue fell. A small domed prayer room was later built on the top; a visitor measured it in 1166.' },
      { fromYear: 1303, yearLabel: '1303–1480', label: 'A broken shell', model: 'pharos', state: 'ruin',
        note: 'The great earthquake of 1303 broke it. In 1349 Ibn Battuta found it too ruined to enter: only the square tower and its ramp were left. From 1477 Sultan Qaitbay built his fort on the site, partly from its stone. Its blocks still lie on the sea bed.' },
    ],
  },
  {
    // The Hanging Gardens of Babylon (components/hangingGardens.ts): a
    // REPRESENTATION of what Greek and Roman writers describe. Whether they
    // existed, and whether at Babylon, is debated; every label says so.
    match: 'hanging gardens',
    phases: [
      { fromYear: -605, yearLabel: 'c. 605 BCE', label: 'Being built (a representation)', model: 'hanging-gardens', build: 0.3,
        note: 'A picture, not a record. Nobody is sure the gardens were real, or that they stood at Babylon. A later writer, Berossus, says King Nebuchadnezzar II built a garden for his queen, who missed the hills of her home. No Babylonian text mentions it. Shown with its brick vaults going up.' },
      { fromYear: -600, yearLabel: 'c. 600 BCE', label: 'The Hanging Gardens (a representation)', model: 'hanging-gardens', build: 1,
        note: 'Not proven. An artist\'s picture of what Greek writers describe, within about 120 m: a horseshoe of green tiers rising to about 25 m round a big pool, arched galleries, a roofed colonnade with trees on top, stairs to the water, bronze screws, a river wall with towers, the palace on one side and an aqueduct on the other. Many scholars now think the real garden was Sennacherib\'s at Nineveh, shown on British Museum reliefs (see that pin). Others think it never existed.' },
      { fromYear: -275, yearLabel: 'c. 275 BCE', label: 'Neglected (a representation)', model: 'hanging-gardens', build: 0.6,
        note: 'In about 275 BCE many people of Babylon were moved to the new city of Seleucia. No writer says when the gardens were neglected: this stage is a guess.' },
      { fromYear: 100, yearLabel: 'c. 100 CE', label: 'A ruined mound (a representation)', model: 'hanging-gardens', state: 'ruin',
        note: 'One view is that they were destroyed about the 1st century CE. Shown as a worn mound of mud brick. Koldewey dug Babylon (1899–1917) and found no certain trace. His vaulted building, once thought to be the gardens, is now generally read as storerooms.' },
    ],
  },
  {
    // Sennacherib's garden at Nineveh (components/ninevehGarden.ts): the second
    // variant, a REPRESENTATION of the leading theory (Dalley, 2013). Not proven,
    // and not a second Wonder of the list; every label says so.
    match: 'sennacherib',
    phases: [
      { fromYear: -705, yearLabel: 'c. 705 BCE', label: 'Being built (a representation)', model: 'nineveh-garden', build: 0.3,
        note: 'A picture, not a record. King Sennacherib made Nineveh his capital about 700 BCE and built a great palace on the Kuyunjik mound. His own texts boast of a garden made like a mountain, with canals, an aqueduct and bronze water-lifters. Shown with its terraces going up. The real size and place are not known.' },
      { fromYear: -700, yearLabel: 'c. 700 BCE', label: 'Sennacherib\'s garden (a representation)', model: 'nineveh-garden', build: 1,
        note: 'Many scholars, following Stephanie Dalley (2013), think this palace garden lies behind the Hanging Gardens of the Seven Wonders. It is the leading theory, not proven, and not a second Wonder. Drawn from his inscriptions, a lost relief drawing of a pillared walkway with trees on its roof, and a later British Museum relief (BM 124939). All sizes are estimates.' },
      { fromYear: -645, yearLabel: 'c. 645 BCE', label: 'Grown full, in Ashurbanipal\'s time (a representation)', model: 'nineveh-garden', build: 0.7,
        note: 'Sennacherib\'s grandson Ashurbanipal ruled from 668 BCE. A relief from his North Palace (BM 124939) shows a garden watered by an aqueduct, with a pavilion, a royal stela, pines, palms and vines. This stage shows the trees grown tall. The date is a guess.' },
      { fromYear: -612, yearLabel: '612 BCE', label: 'A worn mound (a representation)', model: 'nineveh-garden', state: 'ruin',
        note: 'Nineveh fell in 612 BCE and its palaces were burned. Shown as a worn mound of mud brick, left to weather for centuries. The Jerwan aqueduct, built for Sennacherib\'s canals, still stands.' },
    ],
  },
  {
    // The Mausoleum at Halicarnassus (components/mausoleum.ts), a
    // REPRESENTATION after Pliny and the Danish excavation. The build
    // fractions pick its stages; the globe swaps the same ones by date.
    match: 'mausoleum',
    phases: [
      { fromYear: -355, yearLabel: 'c. 355 BCE', label: 'Being built', model: 'mausoleum', build: 0.3,
        note: 'The tomb of Mausolus, ruler of Caria. It may have been begun in his lifetime; he died in 353 BCE and his wife Artemisia carried it on. Shown with the podium up and the first columns standing. How it was built is a guess.' },
      { fromYear: -350, yearLabel: 'c. 350 BCE', label: 'The tomb of Mausolus', model: 'mausoleum', build: 1,
        note: 'About 45 m high: a tall podium lined with statues, 36 Ionic columns, a pyramid of 24 steps and a marble four-horse chariot on top. Four great sculptors carved its sides. So famous it gave us the word “mausoleum”.' },
      { fromYear: 1200, yearLabel: 'from the 1100s', label: 'Broken by earthquakes', model: 'mausoleum', build: 0.6,
        note: 'Earthquakes from the 12th century brought down the chariot, much of the pyramid and many columns. The date shown is only a rough one.' },
      { fromYear: 1402, yearLabel: '1402–1522', label: 'In ruins', model: 'mausoleum', state: 'ruin',
        note: 'When the Knights of St John came in 1402 it lay in ruins. From 1494 they broke it up to build their castle at Bodrum; by 1522 little was left. Its sculptures, found in the castle and the ground, are now in the British Museum.' },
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
