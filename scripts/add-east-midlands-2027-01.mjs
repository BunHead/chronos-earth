/**
 * add-east-midlands-2027-01.mjs — facts from the video "Why The East Midlands
 * Is Sitting On The Most Valuable Land In Human History" (Lost With Steve
 * Europe, 23 Oct 2026), checked against other sources before adding.
 *
 * The video is a claim list, not a source. Each row below was checked on
 * 1 Jan 2027 against the source in `sourceUrl` (and the others named in its
 * note). Where the video was wrong or too strong, the note gives the checked
 * version. Left out on purpose: the "most valuable land" headline, broad
 * claims with no single place, and anything we could not back up. See
 * REPORT.md (claim by claim) in the pull request.
 *
 * Already on the globe, so NOT added or changed: Creswell Crags cave art,
 * Eyam plague village, Blue John Cavern, Major Oak, Cromford Mill, Richard
 * Arkwright, Southwell Minster, Derby Silk Mill, Rolls-Royce founded. Each was
 * looked up by name and by coordinates within 4 km before adding.
 *
 * Left off the globe: the Derby submarine-reactor site (sensitive; the brief
 * asks for public history only).
 *
 * WHEN. Discoveries and inventions use the year of the find or the work (as
 * the other fossil and invention rows do). Where sources disagree the note
 * says so.
 *
 * WHERE. Points are rounded to 3 decimals (about 100 m). Pins marked
 * "approximate" in `placeNote` are a town or site centre, not a surveyed spot.
 * No Wikidata Q-ids are set: none could be checked in the job's sandbox.
 * Rows carry `wikiTitle` only where the title is known to exist.
 *
 * Idempotent: merges by id.
 *
 *   node scripts/add-east-midlands-2027-01.mjs
 *   node scripts/add-east-midlands-2027-01.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

const W = (title) => `https://en.wikipedia.org/wiki/${title.replace(/ /g, '_')}`;

export const PLACES = [
  {
    id: 'cur-charnia',
    name: 'Charnia fossil, Charnwood Forest',
    category: 'discovery',
    startYear: 1957,
    lat: 52.7,
    lon: -1.25,
    wikiTitle: 'Charnia',
    notability: 90, // Hand-set weight: a famous British fossil find.
    placeNote: 'Pinned at the centre of Charnwood Forest, not the find spot. Fossil sites here are protected.',
    dateNote:
      'In 1957 schoolboy Roger Mason spotted a leaf-shaped fossil in Charnwood Forest rock. Trevor Ford named it Charnia masoni in 1958. ' +
      'Tina Negus had found one in 1956 but was not believed. The rock is Ediacaran, about 560 million years old, older than the ' +
      'Cambrian. Charnia is one of the oldest large, complex life forms known. Scientists still debate what kind of living thing it was. ' +
      'Sources: British Geological Survey; Wikipedia (Charnia).',
    sourceUrl: W('Charnia'),
  },
  {
    id: 'cur-rutland-dragon',
    name: 'Rutland Sea Dragon, Rutland Water',
    category: 'discovery',
    startYear: 2021,
    lat: 52.66,
    lon: -0.65,
    notability: 90, // Hand-set weight: Britain's largest ichthyosaur skeleton.
    placeNote: 'Pinned at the centre of Rutland Water, not the exact lagoon island.',
    dateNote:
      'Early in 2021 (sources say January or February) a Wildlife Trust worker saw bones on a lagoon island at Rutland Water ' +
      'while it was drained for work. It is an ichthyosaur, a sea reptile, about 10 m long and about 180 million years old ' +
      '(Early Jurassic). It is the largest and most complete ichthyosaur skeleton found in Britain. Dug out in August and ' +
      'September 2021 and announced in January 2022. Rutland Water is a reservoir made in the 1970s. ' +
      'Sources: University of Leicester; Natural History Museum.',
    sourceUrl: 'https://le.ac.uk/news/2022/january/rutland-sea-dragon',
  },
  {
    id: 'cur-stilton-cheese',
    name: 'Stilton cheese named and protected',
    category: 'event',
    // EU protected-name status was granted in 1996 (most sources; one says 1986).
    startYear: 1996,
    lat: 52.486,
    lon: -0.278,
    wikiTitle: 'Stilton cheese',
    notability: 80, // Hand-set weight: a famous British food name.
    dateNote:
      'Only cheese made in Derbyshire, Leicestershire and Nottinghamshire to a set recipe may be sold as Stilton. It has been ' +
      'a protected name since 1996. The village of Stilton (now Cambridgeshire) is outside that area, so it cannot use the name for its ' +
      'cheese, but it may make other cheese. The cheese took its name from the Bell Inn on the Great North Road, where Cooper ' +
      'Thornhill sold it to travellers in the 1700s. It was made elsewhere. In 2013 the villagers\' bid to make Stilton in Stilton failed. ' +
      'Sources: UK government product specification; Wikipedia (Stilton cheese); ITV News, 2013.',
    sourceUrl: 'https://assets.publishing.service.gov.uk/media/5fd3677c8fa8f54d564af06b/pfn-stilton-cheese.pdf',
  },
  {
    id: 'cur-bramley-apple',
    name: 'Original Bramley apple tree, Southwell',
    category: 'invention',
    // Planted from a pip about 1809 (sources say 1809-1815).
    startYear: 1809,
    lat: 53.076,
    lon: -0.953,
    wikiTitle: 'Bramley apple',
    notability: 80, // Hand-set weight: the world's best-known cooking apple.
    dateNote:
      'Every Bramley apple tree comes from one tree in a Southwell garden. Mary Ann Brailsford planted the pips about 1809 ' +
      '(sources say 1809 to 1815). Matthew Bramley, a butcher, bought the house in 1846, and the apple took his name. ' +
      'Local nurseryman Henry Merryweather took cuttings and sold the apple across the country. Sources differ on the date, ' +
      'from the 1850s to 1876. The tree is still alive but ill with honey fungus, and it is being cared for and cloned. ' +
      'Sources: Nottinghamshire Historic Environment Record; Nottingham Trent University.',
    sourceUrl: 'https://her.nottinghamshire.gov.uk/whats-new/the-story-of-the-bramley-apple',
  },
  {
    id: 'cur-lincoln-cathedral',
    name: 'Lincoln Cathedral',
    category: 'monument',
    // Begun in 1072 (Wikipedia); the central spire was finished in 1311.
    startYear: 1072,
    lat: 53.234,
    lon: -0.536,
    wikiTitle: 'Lincoln Cathedral',
    notability: 110, // Hand-set weight: one of England's great cathedrals.
    dateNote:
      'Work began in 1072. Many historians say the central spire, finished in 1311, made it the tallest building in the world, ' +
      'taller than the Great Pyramid, until the spire fell in a storm in 1548. Some sources say 1549. The spire is put at ' +
      'about 160 m (525 ft), but the exact height is debated and the claim is doubted by some. The central tower now stands ' +
      'about 83 m high. Lincoln sits on a limestone ridge. Sources: Wikipedia (Lincoln Cathedral).',
    sourceUrl: W('Lincoln Cathedral'),
  },
  {
    id: 'cur-ibuprofen',
    name: 'Ibuprofen developed at Boots, Nottingham',
    category: 'invention',
    startYear: 1961,
    lat: 52.95,
    lon: -1.18,
    wikiTitle: 'Ibuprofen',
    notability: 90, // Hand-set weight: one of the most used medicines.
    placeNote: 'Pinned at the centre of Nottingham. The sources give no lab address.',
    dateNote:
      'Stewart Adams and John Nicholson of Boots developed ibuprofen in 1961. Boots launched it on prescription as Brufen on 3 ' +
      'February 1969. It went on sale without prescription in the UK in 1983 as Nurofen. Adams said he tried it on his own ' +
      'hangover; the details of that story vary between tellings. He died in 2019. ' +
      'Sources: Boots UK; Pharmaceutical Journal.',
    sourceUrl: 'https://www.boots-uk.com/newsroom/features/boots-hidden-heroes-honouring-dr-stewart-adams/',
  },
  {
    id: 'cur-mri-nottingham',
    name: 'MRI body scanning, University of Nottingham',
    category: 'invention',
    // A whole-body scan was shown in 1978.
    startYear: 1978,
    lat: 52.939,
    lon: -1.196,
    wikiTitle: 'Magnetic resonance imaging',
    notability: 90, // Hand-set weight: a key medical tool.
    dateNote:
      'Peter Mansfield and his team at Nottingham worked out how to make fast magnetic resonance images of the body. ' +
      'Sources differ on their first image of a live body part, a finger (1974 to 1977). In 1978 they showed a whole-body scan. ' +
      'Mansfield shared the 2003 Nobel Prize in Medicine with Paul Lauterbur of the USA. The prize came in 2003, not the 1970s. ' +
      'Sources: Nobel Prize; University of Nottingham.',
    sourceUrl: 'https://www.nobelprize.org/nobel_prizes/medicine/laureates/2003/mansfield-cv.html',
  },
  {
    id: 'cur-radar-daventry',
    name: 'Daventry Experiment: birth of British radar',
    category: 'invention',
    startYear: 1935,
    lat: 52.196,
    lon: -1.05,
    notability: 90, // Hand-set weight: the start of British radar.
    placeNote: 'Pinned at the centre of the memorial near Upper Stowe and Litchborough, not the town of Daventry.',
    dateNote:
      'On 26 February 1935 Robert Watson-Watt and Arnold Wilkins showed that radio waves bounced off a plane could be seen. ' +
      'The signal came from the BBC short-wave transmitter at Daventry. The plane was a Handley Page Heyford bomber. ' +
      'The test site was in a field in Northamptonshire near Upper Stowe, not at Daventry. A roadside memorial, put up in 2001, ' +
      'stands west of the A5. The work led to the Chain Home radar used in 1940. ' +
      'Sources: Northamptonshire Historic Environment Record; Historical Marker Database.',
    sourceUrl: 'https://her.northamptonshire.gov.uk/Monument/MNN17359',
  },
  {
    id: 'cur-dna-fingerprint',
    name: 'DNA fingerprinting, University of Leicester',
    category: 'invention',
    startYear: 1984,
    lat: 52.621,
    lon: -1.124,
    wikiTitle: 'DNA profiling',
    notability: 100, // Hand-set weight: a tool used worldwide.
    dateNote:
      'In 1984 Alec Jeffreys at the University of Leicester found that repeating stretches of DNA differ from person to person, ' +
      'and built a way to read them. It was first used in a murder case in Leicestershire: Lynda Mann (Narborough, 1983) and Dawn ' +
      'Ashworth (Enderby, 1986). Richard Buckland, who had confessed, was cleared. He was the first person cleared of murder ' +
      'by DNA. A mass blood screening then led to Colin Pitchfork, who was sentenced in 1988. Modern DNA profiling builds on ' +
      'this work. Sources: US National Library of Medicine; ITV News.',
    sourceUrl: 'https://www.nlm.nih.gov/visibleproofs/galleries/cases/jeffreys.html',
  },
  {
    id: 'cur-high-cross',
    name: 'High Cross (Venonae), Roman roads crossing',
    category: 'monument',
    // First Roman fort here about AD 44-47.
    startYear: 47,
    lat: 52.499,
    lon: -1.248,
    wikiTitle: 'High Cross, Leicestershire',
    notability: 80, // Hand-set weight: a famous Roman crossroads.
    placeNote: 'Corrected: the video gave a point about 7 km too far north.',
    dateNote:
      'The crossing of two Roman roads, Watling Street (now the A5) and the Fosse Way, on the Leicestershire and Warwickshire ' +
      'border. The Romans built a fort here about AD 44 to 47 and a small town called Venonae grew up. Later, Watling Street ' +
      'was the border between the Viking-ruled Danelaw and Saxon land. Roman remains are a scheduled monument. The 1712 stone ' +
      'High Cross monument is listed. Sources: Historic England; Wikipedia (High Cross, Leicestershire).',
    sourceUrl: 'https://historicengland.org.uk/listing/the-list/list-entry/1295284',
  },
  {
    id: 'cur-thoresby-colliery',
    name: 'Thoresby Colliery',
    category: 'event',
    startYear: 1925,
    endYear: 2015,
    lat: 53.19,
    lon: -1.04,
    wikiTitle: 'Thoresby Colliery',
    notability: 70, // Hand-set weight: the last Nottinghamshire deep mine.
    placeNote: 'Approximate: Edwinstowe, north Nottinghamshire.',
    dateNote:
      'A deep coal mine near Edwinstowe, opened in 1925. It closed on 10 July 2015 after its owner, UK Coal, ran into money trouble. ' +
      'It was the last deep coal mine in Nottinghamshire and the East Midlands, with about 360 staff left. Kellingley in ' +
      'Yorkshire closed on 18 December 2015 and ended deep coal mining in the UK. Sources: Wikipedia (Thoresby Colliery); ' +
      'Northern Mine Research Society.',
    sourceUrl: W('Thoresby Colliery'),
  },
  {
    id: 'cur-ratcliffe-power',
    name: 'Ratcliffe-on-Soar Power Station',
    category: 'monument',
    // Sources give 1967 or 1968 for first power.
    startYear: 1968,
    endYear: 2024,
    lat: 52.865,
    lon: -1.254,
    wikiTitle: 'Ratcliffe-on-Soar Power Station',
    notability: 80, // Hand-set weight: the last coal power station in Britain.
    dateNote:
      'Britain\'s last coal-fired power station. It began about 1967 to 1968 and closed for the last time on 30 September 2024. ' +
      'That ended 142 years of coal-fired electricity in Britain, since Holborn Viaduct in London in 1882. It has eight cooling ' +
      'towers, each 114 m high. The first coal-fired power station was built in London by Thomas Edison, so Britain hosted it ' +
      'but did not invent it. Sources: Uniper; ABC News.',
    sourceUrl: 'https://www.uniper.energy/united-kingdom/power-plants-united-kingdom/ratcliffe-soar',
  },
  {
    id: 'cur-donna-nook',
    name: 'Donna Nook grey seal colony',
    category: 'event',
    // Latest count in the sources: 2,209 pups in 2022.
    startYear: 2022,
    lat: 53.47,
    lon: 0.15,
    wikiTitle: 'Donna Nook',
    notability: 70, // Hand-set weight: a well-known wildlife spectacle.
    dateNote:
      'Grey seals come ashore each winter, from late October to December, to give birth on the dunes. The Lincolnshire Wildlife ' +
      'Trust counted 2,209 pups in 2022 and 2,187 in 2019. Donna Nook is also an RAF air weapons range, so visitors must stay ' +
      'behind the fence and obey the red warning flags. The colony was smaller in earlier decades, but we found no reliable ' +
      'early count. Sources: Lincolnshire Wildlife Trust.',
    sourceUrl: 'https://www.lincstrust.org.uk/get-involved/top-reserves/donna-nook',
  },
  {
    id: 'cur-flood-1953-lincs',
    name: 'North Sea flood of 1953, Lincolnshire coast',
    category: 'disaster',
    startYear: 1953,
    lat: 53.325,
    lon: 0.27,
    wikiTitle: 'North Sea flood of 1953',
    notability: 90, // Hand-set weight: the worst coastal flood in modern Britain.
    placeNote: 'Approximate: between Mablethorpe and Sutton on Sea.',
    dateNote:
      'On the night of 31 January 1953 a storm surge broke sea defences along the east coast. Mablethorpe and Sutton on Sea ' +
      'had to be fully evacuated. The county record says about 41 people died in Lincolnshire; the county council says 43. ' +
      'The flood also hit Norfolk, Suffolk, Essex, Kent and the Netherlands. A memorial stands at Mablethorpe. ' +
      'Sources: Lincolnshire Historic Environment Record; Lincolnshire County Council.',
    sourceUrl: 'https://heritage-explorer.lincolnshire.gov.uk/Monument/MLI126076',
  },
  {
    id: 'cur-lincshore',
    name: 'Lincshore beach sand scheme',
    category: 'event',
    startYear: 1994,
    lat: 53.23,
    lon: 0.33,
    notability: 60, // Hand-set weight: the main defence of the Lincolnshire coast.
    placeNote: 'Approximate: the beaches between Mablethorpe and Skegness.',
    dateNote:
      'Since 1994 the Environment Agency has pumped dredged sea sand onto the beaches between Mablethorpe and Skegness each year. ' +
      'Recent years have used about 400,000 cubic metres. It keeps a 1-in-200-year flood defence for about 30,000 properties. ' +
      'The Agency says relying on sand alone may not last. Sources: Environment Agency, gov.uk.',
    sourceUrl: 'https://www.gov.uk/government/news/68m-lincshore-scheme-starts-soon-to-reduce-coastal-flood-risk',
  },
  {
    id: 'cur-boston-barrier',
    name: 'Boston Barrier',
    category: 'monument',
    startYear: 2020,
    lat: 52.976,
    lon: -0.022,
    notability: 60, // Hand-set weight: a new tidal flood defence.
    placeNote: 'Approximate: the River Witham in Boston.',
    dateNote:
      'A tidal flood gate across the River Witham in Boston. On 5 December 2013 a tidal surge flooded more than 800 properties ' +
      'in the town. The main gate was declared fully operational on 16 December 2020. It closes ahead of high tides and protects ' +
      'more than 13,000 homes and businesses. Sources: Environment Agency, gov.uk.',
    sourceUrl: 'https://www.gov.uk/government/news/boston-barrier-flood-gate-fully-operational',
  },
  {
    id: 'cur-step-west-burton',
    name: 'STEP fusion plant site, West Burton',
    category: 'event',
    // Government funding announcement of over GBP 2.5 bn for fusion over five years.
    startYear: 2025,
    lat: 53.36,
    lon: -0.81,
    wikiTitle: 'Spherical Tokamak for Energy Production',
    notability: 60, // Hand-set weight: a planned national project.
    dateNote:
      'The UK plans a prototype fusion power plant, STEP, on the former West Burton A coal power station site near Retford. ' +
      'Government says it is to start operating in 2040. It has promised over GBP 2.5 billion for fusion over five years. ' +
      'Plans can change. No fusion plant has yet sent electricity to a grid. Plant building is expected to start from 2030. ' +
      'Plans for other sites such as Cottam could not be checked. Sources: gov.uk; UK Industrial Fusion Solutions.',
    sourceUrl: 'https://www.gov.uk/government/news/25-billion-for-world-first-prototype-fusion-energy-plant',
  },
  {
    id: 'cur-holme-post',
    name: 'Holme Fen Post: the sinking fen',
    category: 'event',
    // The post was set in 1848-1852 (sources differ); 1851 is the most quoted.
    startYear: 1851,
    lat: 52.453,
    lon: -0.249,
    wikiTitle: 'Holme Fen',
    notability: 60, // Hand-set weight: the classic proof of peat shrinkage.
    placeNote: 'Corrected: the video gave a point about 16 km too far east. Just outside the East Midlands.',
    dateNote:
      'A cast-iron post, said to come from the Crystal Palace, was sunk into the peat here after Whittlesey Mere was drained. ' +
      'Sources date it to 1848, 1851 or 1852. Drained peat dries, shrinks and rots away. Over four metres of peat has been lost ' +
      'since 1851 and the fen still sinks about 9 mm a year. The top of the post now stands more than 4 m above the ground. ' +
      'The area may be the lowest land in Britain (about 2.75 m below sea level), though that is only "believed". ' +
      'Sources: Natural England; IUCN UK Peatland Programme.',
    sourceUrl: 'https://naturalengland.blog.gov.uk/2024/07/26/holme-fen-national-nature-reserve-peatland-restoration-project/',
  },
  {
    id: 'cur-derwent-drowned',
    name: 'Drowned villages of Derwent and Ashopton',
    category: 'event',
    // Flooded 1943-1945 for Ladybower Reservoir (sources differ); 1943 is the start.
    startYear: 1943,
    lat: 53.403,
    lon: -1.742,
    wikiTitle: 'Ladybower Reservoir',
    notability: 70, // Hand-set weight: a well-known drowned village.
    placeNote: 'Corrected: these are under Ladybower Reservoir. Approximate point.',
    dateNote:
      'The villages of Derwent and Ashopton were flooded to make Ladybower Reservoir. Sources give the year as 1943, 1944 or ' +
      '1945. Derwent Hall (built 1672) and the church were lost. In droughts, including 1976, 1995, 2018 and 2022, the ruins ' +
      'of Derwent have shown again. Ashopton is thought to lie buried in silt and is not expected to reappear. ' +
      'Sources: Wikipedia (Derwent, Derbyshire; Ladybower Reservoir).',
    sourceUrl: W('Derwent, Derbyshire'),
  },
  {
    id: 'cur-lead-pig-cromford',
    name: 'Roman lead pig of Hadrian, Cromford Moor',
    category: 'discovery',
    // Found April 1777 (Derbyshire HER); one society table says 1771.
    startYear: 1777,
    lat: 53.09,
    lon: -1.59,
    notability: 60, // Hand-set weight: proof of Roman lead mining in Derbyshire.
    placeNote: 'Pinned at the centre of Cromford Nether Moor, Wirksworth parish (approximate).',
    dateNote:
      'A Roman lead ingot, called a pig, was dug up about a foot down on Cromford Nether Moor in April 1777. One society gives 1771. ' +
      'Its stamp names the emperor Hadrian (AD 117 to 138) and Lutudarum, the Roman lead-mining district. ' +
      'It went to the British Museum in 1797. Other Roman lead pigs have been found in Derbyshire since, such as at Yeaveley in ' +
      '1975. Sources: Derbyshire Historic Environment Record; Roman Inscriptions of Britain.',
    sourceUrl: 'https://romaninscriptionsofbritain.org/inscriptions/2404.39',
  },
  {
    id: 'cur-corby-steelworks',
    name: 'Corby steelworks and "Little Scotland"',
    category: 'event',
    // Stewarts & Lloyds moved its tube works to Corby in 1932; closed 1980.
    startYear: 1932,
    endYear: 1980,
    lat: 52.49,
    lon: -0.69,
    wikiTitle: 'Corby Steelworks',
    notability: 70, // Hand-set weight: a famous company town.
    dateNote:
      'The firm Stewarts & Lloyds, based in Glasgow, moved to Corby in 1932 to work local ironstone and built a big steelworks. ' +
      'Many workers came from Glasgow and about 2,200 houses were built in the 1930s, so the town got the name "Little Scotland". ' +
      'The steelworks closed in 1979 to 1980. Estimates of jobs lost run from about 6,000 to over 11,000. ' +
      'Sources: Northamptonshire Historic Environment Record; Wikipedia (Corby).',
    sourceUrl: 'https://her.northamptonshire.gov.uk/Monument/MNN13446',
  },
  {
    id: 'cur-national-forest',
    name: 'The National Forest',
    category: 'event',
    startYear: 1991,
    lat: 52.75,
    lon: -1.55,
    wikiTitle: 'The National Forest',
    notability: 70, // Hand-set weight: England's big new forest.
    placeNote: 'Approximate: the forest spans Leicestershire, Derbyshire and Staffordshire.',
    dateNote:
      'A new forest of about 200 square miles across Leicestershire, Derbyshire and Staffordshire. Planting began in 1991, ' +
      'when tree cover was about 6%. A government notice of 26 May 2026 gives over 26% cover and 10 million trees. Earlier reports ' +
      'gave 22% and 9.5 million (2023). Sources: The National Forest Company; gov.uk.',
    sourceUrl: 'https://nationalforest.org/about/what-is-the-national-forest',
  },
  {
    id: 'cur-silverstone',
    name: 'RAF Silverstone and the first F1 race',
    category: 'event',
    startYear: 1943,
    lat: 52.078,
    lon: -1.017,
    wikiTitle: 'Silverstone Circuit',
    notability: 90, // Hand-set weight: the home of British motor racing.
    placeNote: 'The site is on the Northamptonshire and Buckinghamshire border.',
    dateNote:
      'RAF Silverstone opened on 20 March 1943. No. 17 Operational Training Unit trained Wellington bomber crews here. A group of ' +
      'friends raced on it in 1947, and it became a motor-racing circuit in 1948. In May 1950 it held the first race of the ' +
      'new Formula One World Championship, the British Grand Prix, won by Giuseppe Farina. ' +
      'Sources: Northamptonshire Historic Environment Record; Buckinghamshire Heritage Portal; Motor Sport magazine.',
    sourceUrl: 'https://her.northamptonshire.gov.uk/Monument/MNN17558',
  },
  {
    id: 'cur-slater-mill',
    name: 'Slater Mill, Pawtucket: Cromford ideas reach America',
    category: 'invention',
    startYear: 1790,
    lat: 41.879,
    lon: -71.382,
    wikiTitle: 'Slater Mill',
    notability: 80, // Hand-set weight: the start of American factory spinning.
    placeNote: 'Pinned at the centre of Slater Mill in Pawtucket. Corrected: the video\'s point was about 5 km too far north.',
    dateNote:
      'Samuel Slater of Belper, Derbyshire, trained with Jedediah Strutt, who worked with Richard Arkwright\'s spinning designs. ' +
      'Slater crossed to America. On 20 December 1790 a mill began working on the Blackstone River at Pawtucket, Rhode Island, ' +
      'the first successful water-powered cotton spinning mill in the USA. The building seen today dates from 1793. ' +
      'Slater was apprenticed at Belper, not at Cromford. Sources: US National Park Service; Library of Congress.',
    sourceUrl: 'https://www.nps.gov/blrv/learn/historyculture/samuel-slater.htm',
  },
  {
    id: 'cur-five-boroughs',
    name: 'Five Boroughs of the Danelaw retaken',
    category: 'event',
    // King Edmund I took the Five Boroughs in 942 (Old English poem and Stenton).
    startYear: 942,
    lat: 52.88,
    lon: -0.96,
    wikiTitle: 'Five Boroughs of the Danelaw',
    notability: 70, // Hand-set weight: the core of Viking-ruled Mercia.
    placeNote: 'Pinned at the centre of the five towns, not one site: Derby, Leicester, Lincoln, Nottingham and Stamford.',
    dateNote:
      'Derby, Leicester, Lincoln, Nottingham and Stamford were the five main towns of the Danish-ruled East Midlands. Danish armies ' +
      'had settled there and made them fortified towns. In 942 King Edmund I took them back from the Norse kings, as an Old ' +
      'English poem records. Lincoln may have submitted earlier, about 918. Derby, Leicester, Lincoln and Nottingham ' +
      'later became county towns. Stamford is a small town today, so the five are not all the main centres now. ' +
      'Sources: Wikipedia (Five Boroughs of the Danelaw); East Midlands Vikings project.',
    sourceUrl: W('Five Boroughs of the Danelaw'),
  },
  {
    id: 'cur-mountsorrel-quarry',
    name: 'Mountsorrel granite quarry and railway',
    category: 'monument',
    // The Mountsorrel Railway to the quarry was begun in 1859 and open by 1860.
    startYear: 1860,
    lat: 52.72,
    lon: -1.15,
    wikiTitle: 'Mountsorrel Railway',
    notability: 70, // Hand-set weight: a huge working quarry.
    placeNote: 'Approximate: the quarry area at Mountsorrel.',
    dateNote:
      'Stone has been quarried at Mountsorrel since the late 1700s. A railway to the quarry opened about 1860. It carried ' +
      'setts (paving blocks), kerbs and ballast for railways. The rock is pink granodiorite from the Ordovician, about ' +
      '450 million years old, not true granite. Tarmac runs the quarry and calls it the largest granite quarry in the UK. It says ' +
      'the stone meets about 70% of Network Rail ballast demand. Older sources say about 50%. ' +
      'Sources: Tarmac; Scottish Geology Trust; Wikipedia (Mountsorrel Railway).',
    sourceUrl: W('Mountsorrel Railway'),
  },
  {
    id: 'cur-nottingham-caves',
    name: 'Nottingham\'s hand-cut caves surveyed',
    category: 'event',
    // The Nottingham Caves Survey / Caves of Nottingham Regeneration Project ran 2010-2020.
    startYear: 2010,
    endYear: 2020,
    lat: 52.953,
    lon: -1.149,
    notability: 70, // Hand-set weight: a famous underground city.
    placeNote: 'Pinned at the centre of Nottingham. The caves lie under the whole city.',
    dateNote:
      'More than 700 man-made caves are known under Nottingham, cut by hand in soft sandstone. They were used as cellars, ' +
      'tanneries, malt kilns, homes, pubs and air-raid shelters. By February 1941 86 caves were public shelters. A register ' +
      'began in the 1980s. From 2010 to 2020 the Caves of Nottingham Regeneration Project and the Nottingham Caves Survey laser-' +
      'scanned many of them, including 56 cave systems in its archive report. Counts in sources vary from about 450 to over 800. ' +
      'Sources: Archaeology Data Service; British Geological Survey; Nottingham City Council.',
    sourceUrl: 'https://archaeologydataservice.ac.uk/archives/view/notcaves_he_2020',
  },
];

/** Add or refresh the places in `events` (in place). */
export function applyBatch(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  let added = 0, updated = 0;
  for (const c of PLACES) {
    const own = byId.get(c.id);
    if (own) { Object.assign(own, c); updated++; continue; }
    events.push({ ...c });
    added++;
    console.log(`  + ${c.name} (${c.startYear})`);
  }
  console.log(`east-midlands-2027-01: ${added} added, ${updated} refreshed`);
}

async function main() {
  const doc = JSON.parse(await readFile(FILE, 'utf8'));
  applyBatch(doc.events);
  if (CHECK_ONLY) { console.log('(--check: nothing written)'); return; }
  await writeFile(FILE, JSON.stringify(doc));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
