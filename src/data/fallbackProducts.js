const img = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=80`

const SIZES = ['40', '41', '42', '43', '44']

function shoeVariants(colors, soldOut = {}) {
  return colors.flatMap((color) =>
    SIZES.map((size) => ({
      size,
      color: color.name,
      stock_quantity: soldOut[color.name]?.includes(size) ? 0 : 6,
    })),
  )
}

function watchVariants(colors, soldOut = []) {
  return colors.map((color) => ({
    size: 'Standard',
    color: color.name,
    stock_quantity: soldOut.includes(color.name) ? 0 : 5,
  }))
}

const cloud = (image, hover) => ({ name: 'Cloud White', hex: '#E7E7E7', image, hover })
const carbon = (image, hover) => ({ name: 'Carbon', hex: '#1C1C1C', image, hover })
const sand = (image, hover) => ({ name: 'Sand', hex: '#C2A98A', image, hover })
const navy = (image, hover) => ({ name: 'Navy', hex: '#1E2A44', image, hover })
const silver = (image, hover) => ({ name: 'Silver', hex: '#D5D5D5', image, hover })
const gold = (image, hover) => ({ name: 'Gold', hex: '#C59B27', image, hover })
const black = (image, hover) => ({ name: 'Black', hex: '#111111', image, hover })

const aeroCloud = img('photo-1542291026-7eec264c27ff')
const aeroCloudHover = img('photo-1608231387042-66d1773070a5')
const aeroCarbon = img('photo-1606107557195-0e29a4b5b4aa')
const aeroCarbonHover = img('photo-1600185365483-26d7a4cc7519')
const courtWhite = img('photo-1549298916-b41d501d3772')
const courtWhiteHover = img('photo-1595950653106-6c9ebd614d3a')
const courtNavy = img('photo-1600185365483-26d7a4cc7519')
const loaferSand = img('photo-1533867617858-e7b97e060509')
const loaferSandHover = img('photo-1614252235316-8c857d38b5f4')
const loaferBlack = img('photo-1449505278894-297fdb3edbc1')
const oxfordBlack = img('photo-1614252235316-8c857d38b5f4')
const oxfordSand = img('photo-1515347619252-60a4bf4fff4f')
const chronoSilver = img('photo-1523275335684-37898b6baf30')
const chronoSilverHover = img('photo-1524805444758-089113d48a6d')
const chronoGold = img('photo-1524592094714-0f0654e20314')
const chronoGoldHover = img('photo-1522312346375-d1a52e2b99b3')
const noirBlack = img('photo-1522312346375-d1a52e2b99b3')
const noirBlackHover = img('photo-1524805444758-089113d48a6d')
const noirSilver = img('photo-1508685096489-7aacd43bd3b1')
const noirSilverHover = img('photo-1523275335684-37898b6baf30')

export const fallbackProducts = [
  {
    id: 'fp-aero-knit-runner',
    slug: 'aero-knit-runner',
    name: 'Aero Knit Runner',
    category: 'shoes',
    style: 'sneakers',
    price: 5590,
    compareAt: 6990,
    badge: 'Best Seller',
    description:
      'A breathable knit runner built for humid Dhaka commutes. Light cushioning, a clean studio profile, and a sole that stays quiet on tile.',
    colors: [cloud(aeroCloud, aeroCloudHover), carbon(aeroCarbon, aeroCarbonHover)],
    images: [aeroCloud, aeroCloudHover],
    variants: shoeVariants(
      [cloud(aeroCloud, aeroCloudHover), carbon(aeroCarbon, aeroCarbonHover)],
      { 'Cloud White': ['41'], Carbon: ['44'] },
    ),
  },
  {
    id: 'fp-courtline-low',
    slug: 'courtline-low',
    name: 'Courtline Low',
    category: 'shoes',
    style: 'sneakers',
    price: 4290,
    compareAt: null,
    badge: null,
    description:
      'A low court shoe in smooth leather for everyday wear. Padded collar, slim foxing, and a cupsole that dresses up a shirt just as easily as denim.',
    colors: [cloud(courtWhite, courtWhiteHover), navy(courtNavy, courtWhite)],
    images: [courtWhite, courtWhiteHover],
    variants: shoeVariants(
      [cloud(courtWhite, courtWhiteHover), navy(courtNavy, courtWhite)],
      { Navy: ['40'] },
    ),
  },
  {
    id: 'fp-heritage-loafer',
    slug: 'heritage-loafer',
    name: 'Heritage Loafer',
    category: 'shoes',
    style: 'formal',
    price: 4890,
    compareAt: 5900,
    badge: null,
    description:
      'An unlined-looking loafer with a soft leather sock. Made for office days and late dinners, with a sole thin enough for tailored trousers.',
    colors: [sand(loaferSand, loaferSandHover), black(loaferBlack, loaferSand)],
    images: [loaferSand, loaferSandHover],
    variants: shoeVariants(
      [sand(loaferSand, loaferSandHover), black(loaferBlack, loaferSand)],
      { Sand: ['44'], Black: ['40'] },
    ),
  },
  {
    id: 'fp-atelier-oxford',
    slug: 'atelier-oxford',
    name: 'Atelier Oxford',
    category: 'shoes',
    style: 'formal',
    price: 6290,
    compareAt: null,
    badge: null,
    description:
      'A cap-toe oxford in polished leather. Closed lacing, a leather lining, and enough structure for weddings without feeling like a costume.',
    colors: [black(oxfordBlack, loaferBlack), sand(oxfordSand, oxfordBlack)],
    images: [oxfordBlack, loaferBlack],
    variants: shoeVariants(
      [black(oxfordBlack, loaferBlack), sand(oxfordSand, oxfordBlack)],
      { Black: ['43'] },
    ),
  },
  {
    id: 'fp-meridian-chronograph',
    slug: 'meridian-chronograph',
    name: 'Meridian Chronograph',
    category: 'watches',
    style: 'chronograph',
    price: 7990,
    compareAt: 9990,
    badge: 'Best Seller',
    description:
      'A 40mm chronograph with a sunray dial and a slim tachymeter. Stainless case, mineral crystal, and a strap that sits clean under a cuff.',
    colors: [silver(chronoSilver, chronoSilverHover), gold(chronoGold, chronoGoldHover)],
    images: [chronoSilver, chronoSilverHover],
    variants: watchVariants(
      [silver(chronoSilver, chronoSilverHover), gold(chronoGold, chronoGoldHover)],
      ['Gold'],
    ),
  },
  {
    id: 'fp-noir-steel-40',
    slug: 'noir-steel-40',
    name: 'Noir Steel 40',
    category: 'watches',
    style: 'dress',
    price: 6490,
    compareAt: null,
    badge: null,
    description:
      'A slim steel watch with a matte black dial and applied indices. Light on the wrist, quiet clasp, and easy to read in office light.',
    colors: [black(noirBlack, noirBlackHover), silver(noirSilver, noirSilverHover)],
    images: [noirBlack, noirBlackHover],
    variants: watchVariants([black(noirBlack, noirBlackHover), silver(noirSilver, noirSilverHover)]),
  },
  {
    id: 'fp-stride-set',
    slug: 'stride-set',
    name: 'Stride Set',
    category: 'combos',
    style: 'combo',
    price: 11990,
    compareAt: 14990,
    badge: 'Best Seller',
    description:
      'The Aero Knit Runner paired with the Meridian Chronograph. One delivery, one receipt, and a set that already works together.',
    colors: [cloud(aeroCloud, chronoSilver), carbon(aeroCarbon, chronoSilverHover)],
    images: [aeroCloud, chronoSilver],
    variants: shoeVariants(
      [cloud(aeroCloud, chronoSilver), carbon(aeroCarbon, chronoSilverHover)],
      { 'Cloud White': ['40'], Carbon: ['42'] },
    ),
  },
  {
    id: 'fp-after-hours-set',
    slug: 'after-hours-set',
    name: 'After Hours Set',
    category: 'combos',
    style: 'combo',
    price: 9990,
    compareAt: null,
    badge: null,
    description:
      'The Heritage Loafer with Noir Steel 40. Packed as one set for evenings when the shoes and the watch should agree.',
    colors: [sand(loaferSand, noirSilver), black(loaferBlack, noirBlack)],
    images: [loaferSand, noirBlack],
    variants: shoeVariants(
      [sand(loaferSand, noirSilver), black(loaferBlack, noirBlack)],
      { Black: ['41'] },
    ),
  },
]
