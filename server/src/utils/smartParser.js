/**
 * Smart Natural-Language Property Query Parser
 * Example: "i need a ocean view 3 bedroom apartment around lekki ajah bustop with swimming pool in it"
 */

const PROPERTY_TYPE_SYNONYMS = {
  apartment: ['apartment', 'flat', 'apt', 'self con', 'self-con', 'self contain', 'mini flat', 'miniflat'],
  duplex: ['duplex', 'semi detached', 'semi-detached', 'fully detached'],
  house: ['house', 'home', 'building', 'residence', 'detached'],
  bungalow: ['bungalow'],
  villa: ['villa', 'mansion'],
  studio: ['studio'],
  penthouse: ['penthouse'],
  terrace: ['terrace', 'townhouse'],
  shop: ['shop', 'store', 'retail', 'plaza', 'stall'],
  office: ['office', 'workspace', 'co-working', 'coworking', 'suite'],
  warehouse: ['warehouse', 'factory', 'storage'],
  land: ['land', 'plot', 'acre', 'hectare'],
  uncompleted_house: ['uncompleted', 'uncompleted house', 'uncompleted building', 'carcass', 'half built', 'ongoing project'],
  commercial: ['commercial', 'mall', 'hotel', 'event center', 'event centre'],
};

const STYLE_SYNONYMS = {
  waterfront: ['ocean view', 'sea view', 'waterfront', 'lagoon view', 'beachfront', 'beach view', 'oceanfront'],
  luxury: ['luxury', 'luxurious', 'executive', 'upscale', 'high end', 'high-end', 'premium'],
  modern: ['modern', 'new', 'newly built', 'brand new', 'sleek'],
  minimalist: ['minimalist', 'simple', 'compact'],
  contemporary: ['contemporary'],
  smart_home: ['smart home', 'smart', 'automated'],
  classic: ['classic', 'vintage'],
  colonial: ['colonial'],
  eco_friendly: ['eco', 'solar', 'green'],
  industrial: ['industrial', 'loft'],
};

const AMENITY_PHRASES = [
  'ocean view',
  'sea view',
  'lagoon view',
  'swimming pool',
  'pool',
  'gym',
  'fitness',
  '24/7 power',
  '24 hour power',
  'constant light',
  'solar',
  'inverter',
  'generator',
  'security',
  'gated estate',
  'cctv',
  'parking',
  'balcony',
  'garden',
  'elevator',
  'lift',
  'ac',
  'air conditioning',
  'wifi',
  'internet',
  'bq',
  'boys quarters',
  'pop ceiling',
  'fitted kitchen',
  'water treatment',
  'borehole',
  'cinema',
  'playground',
  'waterfront',
  'pet friendly',
  'serviced',
];

const KNOWN_LOCATIONS = [
  'lekki', 'ajah', 'ajah bustop', 'ajah bus stop', 'victoria island', 'vi', 'ikoyi', 'banana island',
  'chevron', 'ikate', 'osapa', 'agungi', 'sangotedo', 'ibeju', 'epe', 'yaba', 'surulere', 'ikeja',
  'gra', 'gbagada', 'magodo', 'maryland', 'ogudu', 'festac', 'abuja', 'maitama', 'wuse', 'gwarinpa',
  'asokoro', 'garki', 'katampe', 'jabi', 'life camp', 'lugbe', 'port harcourt', 'ph', 'ibadan',
  'enugu', 'kano', 'kaduna', 'uyo', 'calabar', 'benin', 'warri', 'asaba', 'owerri', 'abeokuta',
  'badore', 'ilaje', 'vgc', 'jakande', 'oniru', 'marina', 'lago', 'lagos', 'island', 'mainland',
];

const STOP_WORDS = new Set([
  'i', 'need', 'want', 'am', 'looking', 'for', 'a', 'an', 'the', 'around', 'near', 'in', 'at', 'on',
  'with', 'that', 'has', 'have', 'it', 'me', 'find', 'show', 'please', 'pls', 'good', 'nice', 'very',
  'budget', 'under', 'below', 'above', 'to', 'of', 'and', 'or', 'my', 'is', 'be', 'bed', 'bedroom',
  'bedrooms', 'room', 'rooms', 'bath', 'bathroom', 'bathrooms', 'busstop', 'bustop', 'stop', 'bus',
]);

function normalizeAmount(numStr, suffix = '') {
  const n = parseFloat(String(numStr).replace(/,/g, ''));
  if (Number.isNaN(n)) return null;
  const s = suffix.toLowerCase();
  if (s === 'b' || s === 'billion') return Math.round(n * 1_000_000_000);
  if (s === 'm' || s === 'mil' || s === 'million') return Math.round(n * 1_000_000);
  if (s === 'k' || s === 'thousand') return Math.round(n * 1_000);
  return Math.round(n);
}

function parseSmartQuery(rawText = '') {
  const original = String(rawText || '').trim();
  const text = original.toLowerCase().replace(/[^\w\s.,/-]/g, ' ').replace(/\s+/g, ' ');

  // Intent
  let intent = '';
  if (/\b(buy|sale|purchase|for sale|own)\b/.test(text)) intent = 'sale';
  else if (/\b(shortlet|short let|nightly|weekend|vacation|airbnb)\b/.test(text)) intent = 'shortlet';
  else if (/\b(lease|long lease)\b/.test(text)) intent = 'lease';
  else if (/\b(rent|rental|to let|for rent|yearly|monthly)\b/.test(text)) intent = 'rent';

  // Property type
  let propertyType = '';
  for (const [type, terms] of Object.entries(PROPERTY_TYPE_SYNONYMS)) {
    if (terms.some((t) => new RegExp(`\\b${t.replace(/[-/]/g, '[- ]')}\\b`).test(text))) {
      propertyType = type;
      break;
    }
  }

  // Style
  let style = '';
  for (const [st, terms] of Object.entries(STYLE_SYNONYMS)) {
    if (terms.some((t) => text.includes(t))) {
      style = st;
      break;
    }
  }

  // Bedrooms / bathrooms
  let bedrooms = null;
  const bedMatch = text.match(/\b(\d+)\s*(?:-\s*)?(?:bed|beds|bedroom|bedrooms|br|bdr)\b/);
  if (bedMatch) bedrooms = Number(bedMatch[1]);

  let bathrooms = null;
  const bathMatch = text.match(/\b(\d+)\s*(?:-\s*)?(?:bath|baths|bathroom|bathrooms|toilet|toilets)\b/);
  if (bathMatch) bathrooms = Number(bathMatch[1]);

  // Amenities
  const amenities = [];
  for (const phrase of AMENITY_PHRASES) {
    if (text.includes(phrase)) {
      if (phrase === 'pool' && amenities.includes('swimming pool')) continue;
      if (phrase === 'fitness' && amenities.includes('gym')) continue;
      amenities.push(phrase === 'pool' ? 'swimming pool' : phrase === 'sea view' ? 'ocean view' : phrase);
    }
  }

  // Locations: known locations + phrase right after "around|near|in|at"
  const locationSet = new Set();
  for (const loc of KNOWN_LOCATIONS) {
    if (new RegExp(`\\b${loc}\\b`).test(text)) {
      if (loc === 'ajah bustop' || loc === 'ajah bus stop') {
        locationSet.add('ajah');
      } else if (loc === 'vi') {
        locationSet.add('victoria island');
      } else if (loc === 'ph') {
        locationSet.add('port harcourt');
      } else {
        locationSet.add(loc);
      }
    }
  }
  const aroundMatch = text.match(/\b(?:around|near|in|at)\s+([a-z\s]{3,35}?)(?:\s+(?:with|for|under|below|above|that|budget|and)\b|$)/);
  if (aroundMatch && aroundMatch[1]) {
    const tokens = aroundMatch[1]
      .trim()
      .split(/\s+/)
      .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
    tokens.forEach((t) => locationSet.add(t));
  }

  // Price extraction
  let minPrice = null;
  let maxPrice = null;
  const rangeMatch = text.match(/(?:₦|ngn|\$|usd)?\s*(\d+(?:\.\d+)?)\s*(k|m|b|million|thousand|billion)?\s*(?:to|-)\s*(?:₦|ngn|\$|usd)?\s*(\d+(?:\.\d+)?)\s*(k|m|b|million|thousand|billion)/i);
  if (rangeMatch) {
    minPrice = normalizeAmount(rangeMatch[1], rangeMatch[2] || rangeMatch[4]);
    maxPrice = normalizeAmount(rangeMatch[3], rangeMatch[4]);
  } else {
    const maxMatch = text.match(/(?:under|below|max|maximum|budget(?:\s+of)?|at most|less than)\s*(?:₦|ngn|\$|usd)?\s*(\d+(?:[.,]\d+)?)\s*(k|m|b|million|thousand|billion)?/i);
    if (maxMatch) maxPrice = normalizeAmount(maxMatch[1], maxMatch[2] || '');
    const minMatch = text.match(/(?:above|over|min|minimum|from|at least)\s*(?:₦|ngn|\$|usd)?\s*(\d+(?:[.,]\d+)?)\s*(k|m|b|million|thousand|billion)?/i);
    if (minMatch) minPrice = normalizeAmount(minMatch[1], minMatch[2] || '');
  }

  // Residual keywords
  const keywords = text
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w))
    .slice(0, 12);

  return {
    intent,
    propertyType,
    style,
    bedrooms,
    bathrooms,
    locations: Array.from(locationSet),
    amenities: Array.from(new Set(amenities)),
    minPrice,
    maxPrice,
    keywords,
  };
}

/**
 * Computes a match score (0–100) and matched criteria tags for a property document.
 */
function scorePropertyMatch(property, criteria) {
  let score = 0;
  let possible = 0;
  const matchedTags = [];

  const haystack = [
    property.title,
    property.description,
    property.style,
    property.propertyType,
    property.location?.state,
    property.location?.city,
    property.location?.area,
    property.location?.landmark,
    ...(property.amenities || []),
    ...(property.tags || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (criteria.intent) {
    possible += 15;
    if (property.intent === criteria.intent) {
      score += 15;
      matchedTags.push(`Intent: ${criteria.intent}`);
    }
  }

  if (criteria.propertyType) {
    possible += 20;
    if (property.propertyType === criteria.propertyType) {
      score += 20;
      matchedTags.push(`Type: ${criteria.propertyType.replace('_', ' ')}`);
    } else if (criteria.propertyType === 'apartment' && ['flat', 'duplex', 'penthouse', 'studio'].includes(property.propertyType)) {
      score += 10;
      matchedTags.push(`Similar type: ${property.propertyType}`);
    }
  }

  if (criteria.style) {
    possible += 12;
    if (property.style === criteria.style || haystack.includes(criteria.style)) {
      score += 12;
      matchedTags.push(`Style: ${criteria.style.replace('_', ' ')}`);
    }
  }

  if (criteria.bedrooms !== null) {
    possible += 18;
    const pBeds = property.specs?.bedrooms || 0;
    if (pBeds === criteria.bedrooms) {
      score += 18;
      matchedTags.push(`${pBeds} Bedrooms`);
    } else if (Math.abs(pBeds - criteria.bedrooms) === 1) {
      score += 9;
      matchedTags.push(`${pBeds} Bedrooms (near match)`);
    }
  }

  if (criteria.bathrooms !== null) {
    possible += 8;
    if ((property.specs?.bathrooms || 0) >= criteria.bathrooms) {
      score += 8;
      matchedTags.push(`${property.specs.bathrooms}+ Baths`);
    }
  }

  if (criteria.locations?.length) {
    possible += 25;
    const locText = `${property.location?.state || ''} ${property.location?.city || ''} ${property.location?.area || ''} ${property.location?.landmark || ''} ${property.title || ''}`.toLowerCase();
    const hitLocs = criteria.locations.filter((l) => locText.includes(l));
    if (hitLocs.length) {
      score += Math.min(25, Math.round((hitLocs.length / criteria.locations.length) * 25));
      hitLocs.forEach((l) => matchedTags.push(`Location: ${l}`));
    }
  }

  if (criteria.amenities?.length) {
    possible += 20;
    const hitAm = criteria.amenities.filter((a) => haystack.includes(a));
    if (hitAm.length) {
      score += Math.min(20, Math.round((hitAm.length / criteria.amenities.length) * 20));
      hitAm.forEach((a) => matchedTags.push(`Feature: ${a}`));
    }
  }

  if (criteria.maxPrice !== null || criteria.minPrice !== null) {
    possible += 15;
    const minOk = criteria.minPrice === null || property.price >= criteria.minPrice;
    const maxOk = criteria.maxPrice === null || property.price <= criteria.maxPrice * 1.1;
    if (minOk && maxOk) {
      score += 15;
      matchedTags.push('Within budget');
    }
  }

  // Soft keyword bonus
  if (possible === 0 && criteria.keywords?.length) {
    possible = criteria.keywords.length * 10;
    criteria.keywords.forEach((kw) => {
      if (haystack.includes(kw)) {
        score += 10;
        matchedTags.push(kw);
      }
    });
  } else if (criteria.keywords?.length) {
    const kwHits = criteria.keywords.filter((kw) => haystack.includes(kw)).length;
    if (kwHits > 0) {
      score += Math.min(10, kwHits * 2);
    }
  }

  const normalized = possible > 0 ? Math.min(100, Math.round((score / possible) * 100)) : 0;
  return { matchScore: normalized, matchedTags: Array.from(new Set(matchedTags)) };
}

module.exports = { parseSmartQuery, scorePropertyMatch };
