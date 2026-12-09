const DEFAULT_CATEGORIES = [
  { name: 'Backpacks & Bags', slug: 'backpacks-bags', icon: 'backpack', description: 'Backpacks, totes, laptop bags, luggage' },
  { name: 'Electronics', slug: 'electronics', icon: 'laptop', description: 'Phones, laptops, tablets, headphones, chargers' },
  { name: 'Wallets & IDs', slug: 'wallets-ids', icon: 'credit-card', description: 'Wallets, student ID cards, passports, badges' },
  { name: 'Keys & Access Cards', slug: 'keys-access', icon: 'key', description: 'Room keys, car keys, fobs, keychains' },
  { name: 'Books & Stationery', slug: 'books-stationery', icon: 'book', description: 'Textbooks, notebooks, planners, calculators' },
  { name: 'Accessories & Jewelry', slug: 'accessories-jewelry', icon: 'watch', description: 'Watches, glasses, sunglasses, rings, bottles' },
  { name: 'Clothing & Outerwear', slug: 'clothing', icon: 'shirt', description: 'Jackets, hoodies, caps, scarves' },
  { name: 'Other', slug: 'other', icon: 'package', description: 'Miscellaneous personal belongings' },
];

const DEFAULT_MATCH_WEIGHTS = {
  image: 0.35,
  description: 0.25,
  category: 0.15,
  location: 0.15,
  date: 0.10,
};

const CAMPUS_ZONES = [
  { name: 'Central University Library', zone: 'Academic Core', lat: 28.5450, lng: 77.1926 },
  { name: 'Library Study Commons', zone: 'Academic Core', lat: 28.5453, lng: 77.1929 },
  { name: 'Engineering & Innovation Block', zone: 'North Campus', lat: 28.5472, lng: 77.1910 },
  { name: 'Science Lecture Complex', zone: 'Academic Core', lat: 28.5442, lng: 77.1941 },
  { name: 'Student Union & Cafeteria', zone: 'Central Plaza', lat: 28.5435, lng: 77.1915 },
  { name: 'Main Auditorium & Events Hall', zone: 'Central Plaza', lat: 28.5430, lng: 77.1904 },
  { name: 'Sports & Athletics Complex', zone: 'West Campus', lat: 28.5418, lng: 77.1885 },
  { name: 'Residence Halls & Hostels', zone: 'South Campus', lat: 28.5405, lng: 77.1938 },
  { name: 'Campus Shuttle & Transit Hub', zone: 'Main Gate', lat: 28.5460, lng: 77.1890 },
];

const MATCH_CLASSIFICATIONS = {
  STRONG: 'Strong potential match',
  POSSIBLE: 'Possible match',
  WEAK: 'Weak match',
  LOW: 'Low priority',
};

const classifyMatchScore = (score) => {
  if (score >= 85) return MATCH_CLASSIFICATIONS.STRONG;
  if (score >= 65) return MATCH_CLASSIFICATIONS.POSSIBLE;
  if (score >= 40) return MATCH_CLASSIFICATIONS.WEAK;
  return MATCH_CLASSIFICATIONS.LOW;
};

module.exports = {
  DEFAULT_CATEGORIES,
  DEFAULT_MATCH_WEIGHTS,
  CAMPUS_ZONES,
  MATCH_CLASSIFICATIONS,
  classifyMatchScore,
};
