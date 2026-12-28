// Verifies core modules, routes, and smart NLP parser load with zero errors
const { parseSmartQuery, scorePropertyMatch } = require('../utils/smartParser');
const { maskContactInfo } = require('../utils/helpers');
const { DEPARTMENT_BLUEPRINTS } = require('../utils/departments');
const app = require('../index');

const sampleQuery = 'i need a ocean view 3 bedroom apartment around lekki ajah bustop with swimming pool in it';
const parsed = parseSmartQuery(sampleQuery);
const sampleProp = {
  title: 'Ocean View 3 Bedroom Luxury Apartment',
  description: 'Near Ajah bus stop with infinity swimming pool',
  intent: 'rent',
  propertyType: 'apartment',
  style: 'waterfront',
  price: 4500000,
  specs: { bedrooms: 3, bathrooms: 3 },
  location: { state: 'Lagos', city: 'Lekki', area: 'Ajah', landmark: 'Ajah Bus Stop' },
  amenities: ['ocean view', 'swimming pool', 'security'],
};
const match = scorePropertyMatch(sampleProp, parsed);
const masked = maskContactInfo('Call me on 08031234567 or email test@example.com');

console.log('Express App Loaded:', typeof app === 'function');
console.log('Departments Defined:', DEPARTMENT_BLUEPRINTS.length);
console.log('Parsed Criteria:', JSON.stringify(parsed));
console.log('Match Score:', match.matchScore, '| Tags:', match.matchedTags);
console.log('Contact Mask Applied:', masked.applied, '| Output:', masked.text);

if (!parsed.bedrooms || parsed.bedrooms !== 3) throw new Error('Expected bedrooms === 3');
if (!parsed.amenities.includes('ocean view') || !parsed.amenities.includes('swimming pool')) {
  throw new Error('Expected ocean view and swimming pool amenities');
}
if (!masked.applied) throw new Error('Expected contact mask to apply');
if (match.matchScore < 80) throw new Error('Expected high match score >= 80');

console.log('\n[SMOKE CHECK] ✅ All backend modules & algorithms passed!');
process.exit(0);
