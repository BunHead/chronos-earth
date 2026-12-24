// Chronos Earth — the single date → stage table for additive-phase monuments.
//
// Some monuments are exported in dated phases (Giza rising course-by-course,
// the Tower of London's five reigns, the impact comet → flash → crater). This
// module is the ONE place that answers "at year Y, which exported stage glb of
// this model stands?" — returning a filename suffix ('' = the base/complete
// glb, '-b35' = that stage). Pure and framework-free, so it is unit-tested and
// the globe (src/lib/globeModels.ts) just calls stageFor().

/** One dated stage: from this (signed) year onward, show `suffix`. */
export interface DatedStage {
  from: number;
  suffix: string;
}

/** A stage measured as an offset from the model's own build year (for archetypes
 * placed at many different dates, like the impact crater). */
export interface RelStage {
  offset: number;
  suffix: string;
}

// Irregular, real-date phases listed by hand. Regular build-window models
// (giza, stonehenge, amphitheatre) are registered from their builtYear/buildYears
// at globe load via buildStages() below, so everything resolves through one path.
export const STAGE_TABLE: Record<string, DatedStage[]> = {
  // ERIDU — the longest build sequence in the fleet by a wide margin, and the
  // only one where what grows is mostly the GROUND. Eighteen superimposed
  // temple levels were excavated here; each generation levelled the last and
  // built on top, so the mound climbed with the centuries until Amar-Sin's
  // ziggurat stood on the accumulated ruins of every shrine before it. Dates
  // are the conventional period boundaries, not precise foundation years. Six
  // stages, not eighteen: only these levels left plans distinct enough to build.
  ziggurat: [
    { from: -5400, suffix: '-b15' }, // Levels XVIII–XVII: one room, a niche, a pedestal
    { from: -5100, suffix: '-b25' }, // Level XVI: the cella with its altar recess
    { from: -4700, suffix: '-b35' }, // Level XI: first platform, first buttresses
    { from: -4500, suffix: '-b48' }, // Levels VIII–VII: the tripartite temple
    { from: -4200, suffix: '-b62' }, // Level VI: the finest Ubaid temple
    { from: -3500, suffix: '-b78' }, // Uruk: the great terrace
    { from: -2050, suffix: '' },     // Amar-Sin's ziggurat — the base glb
  ],
  // Stonehenge as a whole site (stonehengeSite.ts) — English Heritage dates.
  // The Palace of Westminster over time (westminsterSite.ts) — UK Parliament dates.
  'westminster-site': [
    { from: 1097, suffix: '-b10' }, // William II's Westminster Hall; the medieval palace
    { from: 1393, suffix: '-b30' }, // Richard II's hammerbeam roof (1393-1401)
    { from: 1834, suffix: '-b45' }, // the fire of 16 October 1834
    { from: 1840, suffix: '-b60' }, // Barry & Pugin's new palace rising
    { from: 1847, suffix: '-b75' }, // Lords open 1847, Commons 1852
    { from: 1859, suffix: '-b90' }, // Elizabeth Tower (Big Ben) complete
    { from: 1860, suffix: '' },     // Victoria Tower complete; today
  ],
  // The Great Wall at Badaling (lib/landmarkMesh.ts). Earlier walls guarded
  // this pass long before the Ming brick one; the stages are dated by reign.
  'great-wall': [
    { from: 555, suffix: '-b30' },  // Northern Qi rammed-earth wall from the Juyong pass westward
    { from: 1368, suffix: '-b60' }, // early Ming: Xu Da fortifies Juyong Pass; rubble-faced wall, beacon towers
    { from: 1505, suffix: '' },     // the Badaling brick wall and watchtowers (Hongzhi 18)
    { from: 1800, suffix: '-ruin' }, // Qing: the wall no longer manned or kept up (approximate)
    { from: 1957, suffix: '' },     // restored, and opened to visitors
  ],
  // More Great Wall sections (components/greatWallSections.ts), west to
  // east. Dates are by reign and hedged in lib/monumentPhases.ts; a '-ruin'
  // date is when the wall was no longer kept up (approximate), and a later
  // '' is its restoration. Sections never restored stay '-ruin' to today.
  'great-wall-han': [
    { from: -101, suffix: '' },      // Han wall west of the Jade Gate, c. 101 BC (Emperor Wu's campaigns)
    { from: 400, suffix: '-ruin' },  // long abandoned (approximate); worn by the wind ever since
  ],
  'great-wall-yumenguan': [
    { from: -111, suffix: '' },      // the Jade Gate fort, Han (c. 111 BC; its date is debated)
    { from: 400, suffix: '-ruin' },  // abandoned (approximate)
  ],
  'great-wall-jiayuguan': [
    { from: 1372, suffix: '-b30' },  // Feng Sheng's earthen fort
    { from: 1539, suffix: '' },      // the full pass: outer walls, gate towers, walls north and south (by 1539-40)
  ],
  'great-wall-juyongguan': [
    { from: 1345, suffix: '-b40' },  // the Cloud Platform (1342-45), Yuan
    { from: 1368, suffix: '' },      // the Ming pass fort (from 1368, Xu Da)
    { from: 1800, suffix: '-ruin' }, // Qing: not kept up (approximate)
    { from: 1998, suffix: '' },      // rebuilt in the 1990s
  ],
  'great-wall-mutianyu': [
    { from: 555, suffix: '-b20' },   // Northern Qi earth wall (mid-6th century)
    { from: 1368, suffix: '-b50' },  // early Ming wall on the old line (approximate)
    { from: 1569, suffix: '' },      // rebuilt in brick, 1569
    { from: 1800, suffix: '-ruin' }, // Qing: not kept up (approximate)
    { from: 1986, suffix: '' },      // restored in the 1980s
  ],
  'great-wall-gubeikou': [
    { from: 555, suffix: '-b30' },   // Northern Qi earth wall (mid-6th century)
    { from: 1567, suffix: '' },      // Ming brick wall (Qi Jiguang, from 1567)
    { from: 1800, suffix: '-ruin' }, // not kept up; never restored (battle scars of 1933 too)
  ],
  'great-wall-jinshanling': [
    { from: 1368, suffix: '-b40' },  // early Ming wall (approximate)
    { from: 1570, suffix: '' },      // Qi Jiguang and Tan Lun's brick wall, 1567-70
    { from: 1800, suffix: '-ruin' }, // not kept up (approximate)
    { from: 1985, suffix: '' },      // the middle part restored from the 1980s
  ],
  'great-wall-simatai': [
    { from: 555, suffix: '-b20' },   // Northern Qi earth wall (mid-6th century)
    { from: 1368, suffix: '-b50' },  // early Ming (approximate)
    { from: 1569, suffix: '' },      // Qi Jiguang's brick wall
    { from: 1800, suffix: '-ruin' }, // the east ridge was never rebuilt: old and worn to this day
  ],
  'great-wall-huangyaguan': [
    { from: 557, suffix: '-b30' },   // Northern Qi earth wall (557)
    { from: 1567, suffix: '' },      // Ming brick wall (Qi Jiguang)
    { from: 1800, suffix: '-ruin' }, // not kept up (approximate)
    { from: 1985, suffix: '' },      // restored 1984-87
  ],
  'great-wall-laolongtou': [
    { from: 1579, suffix: '' },      // the stone head into the sea (c. 1579)
    { from: 1900, suffix: '-ruin' }, // wrecked by foreign troops in 1900
    { from: 1987, suffix: '' },      // rebuilt in the 1980s
  ],
  // The Colossus of Rhodes (components/colossus.ts), a representation. Dates
  // are the traditional ones and hedged: Pliny NH 34.41 (12 years' work, fell
  // 56 years after it was set up), Strabo 14.2.5 (lying broken at the knees).
  colossus: [
    { from: -292, suffix: '-b30' },  // c. 292 BCE: building (Pliny's 12 years before c. 280)
    { from: -280, suffix: '' },      // c. 280 BCE: standing
    { from: -226, suffix: '-b60' },  // c. 226 BCE (some say 227 or 224): thrown down by the earthquake
    { from: -200, suffix: '-ruin' }, // c. 200 BCE (a nominal date): the weathered remains, until c. 654 CE
  ],
  // The Lighthouse of Alexandria (components/pharos.ts), a representation.
  // Dates hedged: Britannica (finished c. 280 BCE under Ptolemy II);
  // Wikipedia after al-Balawi (956: the top 20 m fell); Ibn Battuta (1349:
  // too ruined to enter). The pin's own dates (-280, fade 1480) are unchanged.
  pharos: [
    { from: -297, suffix: '-b30' },  // c. 297 BCE: building (begun under Ptolemy I; hedged)
    { from: -280, suffix: '' },      // c. 280 BCE: finished
    { from: 956, suffix: '-b60' },   // 956: the top 20 m and the statue fall; a small domed oratory later
    { from: 1303, suffix: '-ruin' }, // 1303: the earthquake; a broken shell until Qaitbay's fort (1477-80)
  ],
  // Three world icons (lib/iconDims.ts). The building stages picture the work;
  // no record says how far it had got in a given year.
  parthenon: [
    { from: -447, suffix: '-b40' },  // work begins
    { from: -438, suffix: '' },      // dedicated (the sculpture went on to 432 BCE)
    { from: 1687, suffix: '-ruin' }, // the explosion; drawn as it stands today
  ],
  angkor: [
    { from: 1113, suffix: '-b40' },  // Suryavarman II's reign begins
    { from: 1150, suffix: '' },      // about the time of his death
  ],
  'taj-mahal': [
    { from: 1632, suffix: '-b40' },  // work begins
    { from: 1648, suffix: '' },      // the tomb itself complete (the whole site, 1653)
  ],
  // The Mausoleum at Halicarnassus (components/mausoleum.ts), a representation.
  // Dates hedged: Wikipedia (built 353-351 BCE; earthquakes from the 12th
  // century; in ruins when the Knights came in 1402; broken up 1494-1522).
  // The pin's own dates (-350, fade 1522) are unchanged.
  mausoleum: [
    { from: -355, suffix: '-b30' },  // c. 355 BCE: building (perhaps begun by Mausolus; hedged)
    { from: -350, suffix: '' },      // c. 350 BCE: finished
    { from: 1200, suffix: '-b60' },  // from the 1100s: broken by earthquakes (a nominal date)
    { from: 1402, suffix: '-ruin' }, // 1402: in ruins; quarried away by the Knights, 1494-1522
  ],
  // The Hanging Gardens of Babylon (components/hangingGardens.ts): a
  // REPRESENTATION; their existence and place are debated. Dates hedged:
  // Wikipedia (Nebuchadnezzar II, r. 605-562 BCE; perhaps destroyed about the
  // 1st century CE); Britannica / Univ. Münster (Babylon's people moved to
  // Seleucia c. 275 BCE). The pin's own date (-600) is unchanged.
  'hanging-gardens': [
    { from: -605, suffix: '-b30' },  // 605 BCE: Nebuchadnezzar's accession; building (a guess)
    { from: -600, suffix: '' },      // c. 600 BCE: the gardens (the pin's date)
    { from: -275, suffix: '-b60' },  // c. 275 BCE: neglected as Babylon empties (a guess)
    { from: 100, suffix: '-ruin' },  // c. 100 CE: a ruined mound, until Koldewey digs (1899)
  ],
  // Sennacherib's garden at Nineveh (components/ninevehGarden.ts): the second,
  // leading-theory variant of the Hanging Gardens, a REPRESENTATION, not a
  // proof and not a second Wonder. All dates hedged: Sennacherib reigned
  // 704-681 BCE and made Nineveh his capital c. 700 BCE (Archaeology magazine);
  // Ashurbanipal reigned 668-627 BCE; Nineveh fell in 612 BCE. The Babylon
  // variant's dates (above) are not touched.
  'nineveh-garden': [
    { from: -705, suffix: '-b30' },  // c. 705 BCE: Sennacherib's accession; building (a guess)
    { from: -700, suffix: '' },      // c. 700 BCE: the garden (the pin's date)
    { from: -645, suffix: '-b70' },  // c. 645 BCE: grown full, in Ashurbanipal's time (a guess)
    { from: -612, suffix: '-ruin' }, // 612 BCE: Nineveh falls; a worn mound
  ],
  // The Statue of Zeus at Olympia in its temple (zeus.ts), a representation.
  // Wikipedia ('Temple of Zeus, Olympia'; 'Statue of Zeus at Olympia').
  'zeus-statue': [
    { from: -472, suffix: '-b20' },  // c. 472 BCE: Libon's temple begun
    { from: -456, suffix: '-b50' },  // 456 BCE: the temple finished, its cella empty
    { from: -435, suffix: '' },      // c. 435 BCE: Phidias's statue (the pin's date)
    { from: 426, suffix: '-b80' },   // 426 CE: the sanctuary burned; the statue gone
    { from: 522, suffix: '-ruin' },  // 522 CE (and 551): earthquakes throw down the columns
  ],
  // Tower Bridge (towerBridgeSite.ts): only the paint changed. Opened 30 June 1894.
  'tower-bridge-site': [
    { from: 1894, suffix: '-b30' }, // chocolate-brown ironwork
    { from: 1977, suffix: '-b70' }, // red, white and blue for the Silver Jubilee
    { from: 2010, suffix: '' },     // blue and white (2008-12 repaint); today
  ],
  // Buckingham Palace over time (buckinghamSite.ts) — Royal Collection Trust dates.
  'buckingham-site': [
    { from: 1703, suffix: '-b10' }, // Buckingham House, built for the Duke of Buckingham
    { from: 1837, suffix: '-b35' }, // Nash's palace (1826-30, finished by Blore); Victoria moves in
    { from: 1850, suffix: '-b60' }, // Blore's East Front closes the quadrangle (1847-50)
    { from: 1911, suffix: '-b85' }, // the Victoria Memorial unveiled; Webb's railings and gates
    { from: 1913, suffix: '' },     // Webb refaces the East Front in Portland stone; today
  ],
  'stonehenge-site': [
    { from: -3000, suffix: '-b15' }, // the circular ditch & bank, 56 Aubrey holes (fresh white chalk)
    { from: -2950, suffix: '-b20' }, // the same, grassed over: chalk is white only for a few decades
    { from: -2900, suffix: '-b35' }, // bluestones standing in the Aubrey holes
    { from: -2500, suffix: '-b60' }, // sarsen circle, lintels, trilithons
    { from: -2300, suffix: '-b80' }, // the Avenue (draped) and the Heel Stone ditch
    { from: -1900, suffix: '' },     // bluestone horseshoe; round barrows around
  ],
  // The Tower of London on its OSM plan (towerOfLondonSite.ts): each part's own build year.
  // St Paul's (stPaulsSite.ts): Old St Paul's from the published plans, Wren's on its OSM plan.
  'st-pauls-site': [
    { from: 1087, suffix: '-b10' }, // the Norman cathedral begun
    { from: 1221, suffix: '-b25' }, // the spire, ~149 m
    { from: 1561, suffix: '-b40' }, // spire burned by lightning
    { from: 1634, suffix: '-b50' }, // Inigo Jones's west portico
    { from: 1666, suffix: '-b60' }, // the Great Fire: a roofless shell
    { from: 1675, suffix: '-b65' }, // Wren begins: the ruins cleared
    { from: 1697, suffix: '-b75' }, // Wren's choir in use, no dome yet
    { from: 1710, suffix: '' },     // the dome complete; today
  ],
  'tower-of-london-site': [
    { from: 1067, suffix: '-b10' }, // William's timber corner-fort
    { from: 1100, suffix: '-b20' }, // the White Tower (begun c. 1078) alone
    { from: 1240, suffix: '-b35' }, // Henry III's inner curtain; the keep whitewashed
    { from: 1285, suffix: '-b50' }, // Edward I's outer curtain and wet moat
    { from: 1532, suffix: '-b65' }, // Tudor: the White Tower's cupolas
    { from: 1700, suffix: '-b80' }, // Stuart storehouses and houses on the green
    { from: 1843, suffix: '-b90' }, // the moat drained; Waterloo Block (1845)
    { from: 1900, suffix: '-b95' },
    { from: 1990, suffix: '' },     // today
  ],
  'edinburgh-castle': [
    { from: -900, suffix: '-b10' }, // the hillfort: Late Bronze Age on, Din Eidyn of the Gododdin c. 600
    { from: 1130, suffix: '-b25' }, // David I: St Margaret's Chapel, St Mary's church, the stone curtain
    { from: 1370, suffix: '-b40' }, // David II: David's Tower and the Constable's Tower
    { from: 1511, suffix: '-b55' }, // James IV's Great Hall; the royal lodging
    { from: 1574, suffix: '-b70' }, // after the Lang Siege: the Half Moon Battery, the Portcullis Gate
    { from: 1800, suffix: '-b85' }, // the Georgian garrison: barracks, Governor's House, Esplanade
    { from: 1927, suffix: '' },     // today: the Gatehouse (1888) and the War Memorial (1927)
  ],
  // The Royal Mile, Castlehill to the Netherbow (components/royalMile.ts).
  // Dates: Wikidata, Historic Environment Scotland, Canmore (see the file).
  'royal-mile': [
    { from: 1130, suffix: '-b10' }, // David I's burgh: low thatched houses on long plots
    { from: 1513, suffix: '-b25' }, // the walled burgh: Flodden Wall and Netherbow Port, St Giles' crown
    { from: 1647, suffix: '-b45' }, // Gordon of Rothiemay's year: tall stone lands, the Tron, Parliament House
    { from: 1765, suffix: '-b65' }, // Edgar's plan: the Royal Exchange; Netherbow Port gone 1764
    { from: 1834, suffix: '-b85' }, // the cuts: Bank Street 1798, Tolbooth gone 1817, George IV Bridge 1829-34
    { from: 1893, suffix: '' },     // today: The Hub, Ramsay Garden (1893)
  ],
  // The Canongate, Netherbow to Holyrood (components/canongate.ts). Dates:
  // Wikipedia and Wikidata (see the file).
  canongate: [
    { from: 1128, suffix: '-b10' }, // Holyrood Abbey founded; the canons' burgh follows (c. 1143)
    { from: 1513, suffix: '-b25' }, // the Gothic abbey (1195-1230); James IV's palace (1501-05)
    { from: 1647, suffix: '-b40' }, // James V's tower (1528-36); nave only (1570); the Tolbooth (1591)
    { from: 1691, suffix: '-b55' }, // Bruce's palace (1671-79); the Canongate Kirk (1688-91)
    { from: 1834, suffix: '-b70' }, // the abbey a ruin (roof fell 1768); Whitefoord House (1769)
    { from: 1880, suffix: '-b85' }, // Victorian: breweries; the Tolbooth restored (1875)
    { from: 2004, suffix: '' },     // today: the Parliament (2004) and Dynamic Earth (1999)
  ],
  // Nottingham Castle on Castle Rock (components/nottinghamCastle.ts). Dates:
  // Wikipedia 'Nottingham Castle' and the Historic England list entries.
  'nottingham-castle': [
    { from: 1068, suffix: '-b10' }, // the Normans' timber castle
    { from: 1172, suffix: '-b20' }, // Henry II's stone castle: upper and middle baileys (wall 1171-72)
    { from: 1255, suffix: '-b30' }, // Henry III's outer bailey wall and gatehouse (1252-55)
    { from: 1476, suffix: '-b40' }, // at its height: Edward IV's tower and royal apartments
    { from: 1651, suffix: '-b50' }, // pulled down after the Civil War; walls and gatehouse left
    { from: 1679, suffix: '-b60' }, // the Duke of Newcastle's mansion (1674-79)
    { from: 1831, suffix: '-b70' }, // burnt in the Reform Bill riots: a roofless shell
    { from: 1878, suffix: '-b85' }, // the Castle Museum (T. C. Hine, 1876-78)
    { from: 2021, suffix: '' },     // today: the visitor centre by the gatehouse
  ],
  // Chesterfield's Crooked Spire (components/crookedSpire.ts). Dates: Wikipedia
  // 'Church of St Mary and All Saints, Chesterfield' and the Derbyshire HER.
  // Nobody recorded when the twist began: -b55 and -b70 are hedged.
  'crooked-spire': [
    { from: 1234, suffix: '-b10' }, // building begins: a building site
    { from: 1325, suffix: '-b25' }, // the great rebuilding (c. 1325-50): nave and tower rising
    { from: 1362, suffix: '-b40' }, // the spire is added (about 1362), straight
    { from: 1700, suffix: '-b55' }, // lead on the spire (17th century); the twist under way
    { from: 1817, suffix: '-b70' }, // surveyed: twisted, pushed southward, nearly taken down
    { from: 1961, suffix: '-b85' }, // the fire of 22 December 1961: the north transept roofless
    { from: 1963, suffix: '' },     // today (repaired; the new organ went in in 1963)
  ],
  // Chatsworth House (components/chatsworth.ts). Dates: Wikipedia 'Chatsworth
  // House' and the Historic England list entries.
  chatsworth: [
    { from: 1553, suffix: '-b10' }, // Bess of Hardwick's house going up (begun 1553)
    { from: 1569, suffix: '-b20' }, // the Elizabethan courtyard house (finished in the 1560s)
    { from: 1696, suffix: '-b35' }, // half rebuilt: Talman's south and east fronts (by 1696)
    { from: 1707, suffix: '-b50' }, // the 1st Duke's Baroque house complete (north front 1707); the Canal Pond (1702), the Cascade (1701-03)
    { from: 1765, suffix: '-b65' }, // the 4th Duke: Brown's lawns, a service wing (1760s)
    { from: 1840, suffix: '-b80' }, // the 6th Duke: Wyatville's north wing (completed 1840); the Emperor Fountain (1844)
    { from: 2018, suffix: '' },     // today: restored (2018), the window frames gilded
  ],
  // Bolsover Castle (components/bolsoverCastle.ts). Dates: Wikipedia 'Bolsover
  // Castle', Historic England 1108976 and the Derbyshire HER (as quoted). The
  // c. 1100 start and the 1770 ruin are hedged ("12th century"; "by the 1770s").
  'bolsover-castle': [
    { from: 1100, suffix: '-b10' }, // c. 1100: the Peverel castle, banks and timber
    { from: 1173, suffix: '-b20' }, // 1173-79: a stone keep and curtain wall
    { from: 1243, suffix: '-b30' }, // by 1243: four towers, a kitchen and a barn (from 1223)
    { from: 1553, suffix: '-b40' }, // left to decay (granted to Shrewsbury 1553; "the ruins" by the 1590 sale)
    { from: 1612, suffix: '-b50' }, // the Little Castle going up (1612)
    { from: 1621, suffix: '-b60' }, // the Little Castle finished (c. 1621)
    { from: 1634, suffix: '-b70' }, // the Terrace Range (c. 1627-42); the King's visit 1634
    { from: 1644, suffix: '-b75' }, // surrendered to Parliament and slighted
    { from: 1665, suffix: '-b85' }, // restored; the Riding House range (1660s)
    { from: 1770, suffix: '-b92' }, // the Terrace Range a roofless ruin (by the 1770s)
    { from: 1945, suffix: '' },     // given to the nation; English Heritage today
  ],
  // Hardwick Hall and the Old Hall (components/hardwickHall.ts). Dates:
  // Wikipedia 'Hardwick Hall' and the Historic England list entries. When the
  // Old Hall lost its roof is not recorded in those: -b50 (1750) is hedged.
  'hardwick-hall': [
    { from: 1587, suffix: '-b10' }, // Bess rebuilds the Old Hall (c. 1587)
    { from: 1590, suffix: '-b20' }, // the New Hall rising (begun 1590)
    { from: 1597, suffix: '-b35' }, // the New Hall finished (1597); both halls in use
    { from: 1750, suffix: '-b50' }, // the Old Hall left to fall into ruin (1700s, hedged)
    { from: 1860, suffix: '-b70' }, // the service wing at the rear (1860)
    { from: 1959, suffix: '' },     // today: the National Trust (1959); rain-shields in the Old Hall
  ],
  // Wollaton Hall (components/wollatonHall.ts). Dates: Wikipedia 'Wollaton
  // Hall' and Historic England list entry 1255269. The house's outside hardly
  // changed after 1588, so 1687 reuses the as-built file and 1926 the 1823 one.
  'wollaton-hall': [
    { from: 1580, suffix: '-b10' }, // building begins
    { from: 1588, suffix: '-b25' }, // Smythson's house finished
    { from: 1642, suffix: '-b40' }, // a fire; the house stood empty
    { from: 1687, suffix: '-b25' }, // lived in again
    { from: 1823, suffix: '' },     // Wyatville's steps (c. 1804) and service wing (1823)
    { from: 1926, suffix: '' },     // the Natural History Museum
  ],
  // Derby Cathedral (components/derbyCathedral.ts). Dates: Wikipedia 'Derby
  // Cathedral' and the Historic England list entry 1228277 (as quoted). The
  // tower is dated 1510-32 (the list entry says 1520-32): hedged.
  'derby-cathedral': [
    { from: 1510, suffix: '-b10' }, // the medieval church; the new tower going up
    { from: 1532, suffix: '-b30' }, // the tower finished (c. 1532)
    { from: 1723, suffix: '-b50' }, // the old church pulled down; Gibbs's walls rising
    { from: 1725, suffix: '-b70' }, // Gibbs's church opened (25 November 1725); a cathedral 1927
    { from: 1967, suffix: '-b85' }, // Sebastian Comper's retrochoir going up
    { from: 1972, suffix: '' },     // the retrochoir finished: today
  ],
  // Peveril Castle (components/peverilCastle.ts). Dates: Wikipedia 'Peveril
  // Castle' (citing Historic England and Eales's 2006 English Heritage guide).
  // Founded 1066-86 (Domesday, 1086); the keep 1175-77; complete by 1300; the
  // lead removal ordered 1374 (all roofs gone is our interpretation); "very
  // ruinous" 1609 (shown with today's remains as a stand-in). All hedged in the phase notes.
  'peveril-castle': [
    { from: 1086, suffix: '-b10' }, // the Norman castle in Domesday (founded after 1066)
    { from: 1176, suffix: '-b30' }, // Henry II's keep (£184 spent 1175-77)
    { from: 1300, suffix: '-b50' }, // complete by 1300
    { from: 1374, suffix: '-b70' }, // lead removal ordered; roofless is our interpretation
    { from: 1609, suffix: '' },     // "very ruinous": represented by today's remains
  ],
  // Haddon Hall (components/haddonHall.ts). Dates: Wikipedia 'Haddon Hall'
  // (the hall, kitchens and parlour c. 1370; the chapel finished 1427; the long
  // gallery 16th century) and Historic England 1334982 as quoted (the gate
  // tower late 15th century; the top terrace wall early 17th). Nothing before
  // c. 1370 is shown. All hedged in the phase notes.
  // Hadrian's Wall at Sewingshields (components/hadriansWall.ts), one stretch
  // through time. Dates: Wikipedia 'Hadrian's Wall', 'Turret (Hadrian's Wall)',
  // 'Antonine Wall', 'Milecastle 34', 'Milecastle 35'; Historic England 1045001
  // (the farmhouse), as quoted in search results. Approximate dates are hedged
  // in lib/monumentPhases.ts. Only '' and '-ruin' are files on disk; the globe
  // builds the others on its own terrain (lib/gwDrape.ts, lib/hwStages.ts).
  'hadrians-wall': [
    { from: 122, suffix: '-b20' },  // building begins under Hadrian (c. 122)
    { from: 128, suffix: '' },      // most of the Wall built in about six years (approximate)
    { from: 142, suffix: '-b40' },  // the Antonine Wall begun; turrets left, many robbed of stone
    { from: 162, suffix: '' },      // back on Hadrian's Wall (c. 162; some say 164): turrets rebuilt
    { from: 200, suffix: '-b55' },  // late 2nd or early 3rd century: the turrets here demolished (approximate)
    { from: 410, suffix: '-b70' },  // end of Roman rule in Britain (c. 410, approximate)
    { from: 1300, suffix: '-b85' }, // longhouses in Milecastle 35 (13th-16th c.); a tower here by 1415
    { from: 1800, suffix: '-b90' }, // Sewingshields farmhouse, early 1800s, partly of Roman stone
    { from: 1980, suffix: '-ruin' }, // after the 1978-80 digs: today's consolidated remains
  ],
  'haddon-hall': [
    { from: 1370, suffix: '-b20' }, // the medieval house (reconstructed)
    { from: 1480, suffix: '-b45' }, // the gate tower and the ranges round both courtyards
    { from: 1600, suffix: '' },     // the long gallery and the terraces: today's plan
  ],
  // The White House (components/whiteHouse.ts). Dates: Wikipedia 'White House'
  // and 'White House State Ballroom' (read 11 Dec 2026) and the reports they
  // cite; the whitewash (1798) from the White House Historical Association as
  // quoted in search results. Hedges are in the phase notes.
  // SEVEN files, one piece each, so the fleet stays under its 1,800-piece budget
  // (modelFiles.test.ts: main had 1,792 after Haddon Hall). The builder keeps all
  // eleven stages; the globe never shows a part before it was built, so a change
  // between two files appears at the next one (the phase notes say so).
  'white-house': [
    { from: 1792, suffix: '-b20' }, // the cornerstone, 13 October 1792 (Hoban's house, built 1792-1800)
    { from: 1814, suffix: '-b30' }, // burned by British forces, 24 August 1814
    { from: 1817, suffix: '-b20' }, // rebuilt 1815-17 (Monroe moves in, October 1817)
    { from: 1830, suffix: '-b50' }, // both porticoes: the South (1824) and the North (1829-30)
    { from: 1902, suffix: '-b60' }, // the West Wing, the East entrance, the colonnades
    { from: 1948, suffix: '-b90' }, // the Truman Balcony; with the 1927 roof, 1934 West Wing, 1942 East Wing
    { from: 2025, suffix: '-b95' }, // the East Wing pulled down from 20 October 2025
    { from: 2026, suffix: '' },     // the new wing's steel frame (topped out 4 Nov 2026)
  ],
  neuschwanstein: [
    { from: 1100, suffix: '-b15' }, // the twin castles of Vorder- and Hinterhohenschwangau
    { from: 1800, suffix: '-b30' }, // their ruins
    { from: 1869, suffix: '-b50' }, // foundation stone; the Gatehouse (1873), the Palas in scaffolding
    { from: 1884, suffix: '-b75' }, // the Palas finished; Ludwig moves in
    { from: 1892, suffix: '' },     // the Bower, Knights' House and Square Tower: today
  ],
  'pont-du-gard': [
    { from: 60, suffix: '-b50' }, // the Roman bridge alone, its channel covered
    { from: 1747, suffix: '' },   // Pitot's road bridge set against it (1743-47): today
  ],
  'tower-of-london': [
    { from: 1070, suffix: '-b15' }, // timber corner-fort
    { from: 1100, suffix: '-b35' }, // the White Tower alone
    { from: 1240, suffix: '-b55' }, // inner ward — Henry III
    { from: 1285, suffix: '-b80' }, // concentric castle + wet moat — Edward I
    { from: 1843, suffix: '' },     // modern, drained moat
  ],
};

// Phase stages RELATIVE to a model's build year, for archetypes dropped at many
// dates. The impact crater plays comet → flash → crater around its event year.
const REL_STAGE_TABLE: Record<string, RelStage[]> = {
  impact: [
    { offset: -3, suffix: '-b15' }, // the comet, far
    { offset: -2, suffix: '-b30' }, // the comet, near
    { offset: -1, suffix: '-b50' }, // the impact flash
    { offset: 0, suffix: '-b72' },  // the fresh raw crater
    { offset: 1, suffix: '' },      // the settled crater, ever after
  ],
};

/** Build a regular model's dated stages from its build window, using the same
 * 0.45 / 0.75 fraction thresholds the globe gate bucketed on before this table —
 * so giza/stonehenge/amphitheatre behave exactly as they did. */
export function buildStages(builtYear: number, buildYears: number): DatedStage[] {
  const start = builtYear - buildYears;
  return [
    { from: start, suffix: '-b30' },
    { from: start + buildYears * 0.45, suffix: '-b60' },
    { from: start + buildYears * 0.75, suffix: '-b90' },
    { from: builtYear, suffix: '' },
  ];
}

/**
 * The stage suffix in force for `curYear`, and the year the model first appears
 * (its earliest phase). Absolute table wins; then the relative table; otherwise
 * no phases — the model simply appears at builtYear as its base glb.
 */
export function stageFor(
  model: string,
  builtYear: number,
  curYear: number,
): { suffix: string; bornYear: number } {
  const abs = STAGE_TABLE[model];
  if (abs && abs.length) {
    let suffix = abs[0].suffix;
    for (const st of abs) if (curYear >= st.from) suffix = st.suffix;
    return { suffix, bornYear: abs[0].from };
  }
  const rel = REL_STAGE_TABLE[model];
  if (rel && rel.length) {
    let suffix = rel[0].suffix;
    for (const st of rel) if (curYear >= builtYear + st.offset) suffix = st.suffix;
    return { suffix, bornYear: builtYear + rel[0].offset };
  }
  return { suffix: '', bornYear: builtYear };
}
