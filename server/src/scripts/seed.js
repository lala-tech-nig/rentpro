const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('../config/db');
const { User } = require('../models/User');
const Property = require('../models/Property');
const VerificationJob = require('../models/VerificationJob');
const Booking = require('../models/Booking');
const SpecialRequest = require('../models/SpecialRequest');
const ManagementMandate = require('../models/ManagementMandate');
const { AdCampaign, Survey } = require('../models/Marketing');
const { WalletTransaction, WithdrawalRequest } = require('../models/Wallet');
const { SupportTicket } = require('../models/Operations');

const PASS = 'RentPro123!';

async function seed() {
  await connectDB();
  console.log('[SEED] Clearing existing sample collections...');
  await Promise.all([
    User.deleteMany({}),
    Property.deleteMany({}),
    VerificationJob.deleteMany({}),
    Booking.deleteMany({}),
    SpecialRequest.deleteMany({}),
    ManagementMandate.deleteMany({}),
    AdCampaign.deleteMany({}),
    Survey.deleteMany({}),
    WalletTransaction.deleteMany({}),
    WithdrawalRequest.deleteMany({}),
    SupportTicket.deleteMany({}),
  ]);

  const hash = await bcrypt.hash(PASS, 10);

  const [admin, finStaff, mktStaff, opsStaff, pmStaff, landlordVerified, landlordNew, renter, buyer, agentLekki, agentAbuja] =
    await User.insertMany([
      {
        fullName: 'Adaeze Okafor',
        email: 'admin@rentpro.app',
        phone: '+2348010000001',
        passwordHash: hash,
        role: 'admin',
        department: 'executive',
        jobTitle: 'CEO & Super Admin',
        emailVerified: true,
        isVerifiedForAutoListing: true,
        location: { state: 'Lagos', city: 'Victoria Island', area: 'VI' },
      },
      {
        fullName: 'Chukwudi Eze',
        email: 'finance@rentpro.app',
        phone: '+2348010000002',
        passwordHash: hash,
        role: 'staff',
        department: 'finance',
        jobTitle: 'Head of Finance & Treasury',
        emailVerified: true,
        location: { state: 'Lagos', city: 'Ikoyi', area: 'Ikoyi' },
      },
      {
        fullName: 'Zainab Bello',
        email: 'marketing@rentpro.app',
        phone: '+2348010000003',
        passwordHash: hash,
        role: 'staff',
        department: 'marketing',
        jobTitle: 'Head of Growth & AdTech',
        emailVerified: true,
        location: { state: 'Lagos', city: 'Lekki', area: 'Lekki Phase 1' },
      },
      {
        fullName: 'Emeka Nwosu',
        email: 'ops@rentpro.app',
        phone: '+2348010000004',
        passwordHash: hash,
        role: 'staff',
        department: 'verification_ops',
        jobTitle: 'Verification Dispatch Lead',
        emailVerified: true,
        location: { state: 'Lagos', city: 'Ikeja', area: 'Ikeja GRA' },
      },
      {
        fullName: 'Funmi Adeyemi',
        email: 'pm@rentpro.app',
        phone: '+2348010000005',
        passwordHash: hash,
        role: 'staff',
        department: 'property_management',
        jobTitle: 'Head of Property Management',
        emailVerified: true,
        location: { state: 'Abuja', city: 'Wuse', area: 'Wuse II' },
      },
      {
        fullName: 'Babatunde Martins',
        email: 'landlord@rentpro.app',
        phone: '+2348021112233',
        passwordHash: hash,
        role: 'landlord',
        emailVerified: true,
        isVerifiedForAutoListing: true,
        location: { state: 'Lagos', city: 'Lekki', area: 'Ajah' },
        occupation: 'Real Estate Developer',
      },
      {
        fullName: 'Ibrahim Musa',
        email: 'newlandlord@rentpro.app',
        phone: '+2348029998877',
        passwordHash: hash,
        role: 'landlord',
        emailVerified: true,
        isVerifiedForAutoListing: false,
        location: { state: 'Lagos', city: 'Lekki', area: 'Chevron' },
      },
      {
        fullName: 'Tolu Adesina',
        email: 'renter@rentpro.app',
        phone: '+2348034445566',
        passwordHash: hash,
        role: 'renter',
        emailVerified: true,
        location: { state: 'Lagos', city: 'Lekki', area: 'Ikate' },
        preferredLocations: ['lekki', 'ajah', 'victoria island'],
      },
      {
        fullName: 'Ngozi Uche',
        email: 'buyer@rentpro.app',
        phone: '+2348037778899',
        passwordHash: hash,
        role: 'buyer',
        emailVerified: true,
        location: { state: 'Abuja', city: 'Maitama', area: 'Maitama' },
      },
      {
        fullName: 'Kolawole Balogun',
        email: 'agent@rentpro.app',
        phone: '+2348055551122',
        passwordHash: hash,
        role: 'agent',
        emailVerified: true,
        location: { state: 'Lagos', city: 'Lekki', area: 'Ajah' },
        agentCoverage: {
          states: ['lagos'],
          cities: ['lekki', 'victoria island', 'ikoyi', 'ikeja'],
          areas: ['ajah', 'lekki phase 1', 'chevron', 'ikate', 'sangotedo'],
          completedJobs: 14,
          rating: 4.9,
          isAvailable: true,
        },
        wallet: {
          balance: 75000,
          pendingWithdrawal: 25000,
          totalEarned: 150000,
          totalWithdrawn: 50000,
          currency: 'NGN',
        },
      },
      {
        fullName: 'Sadiq Abdullahi',
        email: 'agent.abuja@rentpro.app',
        phone: '+2348055553344',
        passwordHash: hash,
        role: 'agent',
        emailVerified: true,
        location: { state: 'Abuja', city: 'Wuse', area: 'Gwarinpa' },
        agentCoverage: {
          states: ['abuja', 'fct'],
          cities: ['wuse', 'maitama', 'gwarinpa', 'jabi'],
          areas: ['wuse ii', 'asokoro', 'katampe'],
          completedJobs: 6,
          rating: 4.8,
          isAvailable: true,
        },
        wallet: {
          balance: 30000,
          pendingWithdrawal: 0,
          totalEarned: 30000,
          totalWithdrawn: 0,
          currency: 'NGN',
        },
      },
    ]);

  const props = await Property.insertMany([
    {
      owner: landlordVerified._id,
      title: 'Ocean View 3 Bedroom Luxury Apartment',
      slug: 'ocean-view-3bed-lekki-ajah',
      description:
        'Breathtaking ocean view 3-bedroom apartment just minutes from Ajah Bus Stop in Lekki. Features an infinity swimming pool, 24/7 power, smart home access, fitted kitchen, private balcony overlooking the Atlantic breeze, and serene gated estate security.',
      intent: 'rent',
      propertyType: 'apartment',
      style: 'waterfront',
      price: 4500000,
      pricePeriod: 'yearly',
      cautionFee: 450000,
      serviceCharge: 600000,
      specs: { bedrooms: 3, bathrooms: 3, toilets: 4, parkingSpaces: 2, areaSqm: 185, furnishing: 'semi_furnished', yearBuilt: 2024 },
      amenities: ['ocean view', 'swimming pool', 'gym', '24/7 power', 'security', 'gated estate', 'balcony', 'fitted kitchen'],
      location: { state: 'Lagos', city: 'Lekki', area: 'Ajah', landmark: 'Near Ajah Bus Stop' },
      privateDetails: { exactAddress: 'Plot 14, Atlantic Crest Drive, Off Ajah Expressway', houseNumber: 'Suite 4B', gpsCoords: '6.4698,3.5852' },
      images: [
        { url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80' },
      ],
      status: 'live',
      isVerified: true,
      autoListed: true,
      isSponsored: true,
      isManagedByRentPro: true,
      managementPlan: 'full_management',
      publishedAt: new Date(),
    },
    {
      owner: landlordVerified._id,
      title: 'Modern 4 Bedroom Detached Duplex with Pool',
      slug: 'modern-4bed-duplex-chevron-lekki',
      description:
        'Contemporary 4-bedroom detached duplex with private swimming pool, BQ, cinema lounge, solar backup, and automated gate in a serene Lekki estate.',
      intent: 'sale',
      propertyType: 'duplex',
      style: 'luxury',
      price: 185000000,
      pricePeriod: 'one_time',
      specs: { bedrooms: 4, bathrooms: 5, toilets: 5, parkingSpaces: 4, areaSqm: 380, furnishing: 'unfurnished', yearBuilt: 2025 },
      amenities: ['swimming pool', 'bq', 'solar', 'cctv', 'security', 'gated estate', 'fitted kitchen', 'cinema'],
      location: { state: 'Lagos', city: 'Lekki', area: 'Chevron', landmark: 'Chevron Toll Axis' },
      privateDetails: { exactAddress: '8 Coral Heights Court, Chevron Drive', houseNumber: '8' },
      images: [
        { url: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80' },
        { url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80' },
      ],
      status: 'live',
      isVerified: true,
      autoListed: true,
      publishedAt: new Date(),
    },
    {
      owner: landlordVerified._id,
      title: 'Prime Corner-Piece Retail Shop Plaza Space',
      slug: 'prime-corner-shop-ikeja',
      description:
        'High-footfall corner shop ideal for pharmacy, boutique, café, or showroom. Dedicated customer parking, 24/7 security, and prepaid power meter.',
      intent: 'rent',
      propertyType: 'shop',
      style: 'modern',
      price: 2200000,
      pricePeriod: 'yearly',
      specs: { bedrooms: 0, bathrooms: 1, toilets: 1, parkingSpaces: 6, areaSqm: 72, furnishing: 'unfurnished' },
      amenities: ['parking', 'security', '24/7 power', 'cctv'],
      location: { state: 'Lagos', city: 'Ikeja', area: 'Allen Avenue', landmark: 'Allen Roundabout' },
      privateDetails: { exactAddress: '45 Allen Plaza Ground Floor', houseNumber: 'Shop G2' },
      images: [{ url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80' }],
      status: 'live',
      isVerified: true,
      autoListed: true,
      publishedAt: new Date(),
    },
    {
      owner: landlordVerified._id,
      title: '600sqm Dry Serviced Residential Land (C of O)',
      slug: '600sqm-land-sangotedo-lekki',
      description:
        'Completely dry, fenced, and gated 600sqm plot inside a fast-appreciating residential estate with C of O title, tarred roads, and drainage.',
      intent: 'sale',
      propertyType: 'land',
      style: 'standard',
      price: 38000000,
      pricePeriod: 'one_time',
      specs: { bedrooms: 0, bathrooms: 0, toilets: 0, parkingSpaces: 0, areaSqm: 600, furnishing: 'not_applicable' },
      amenities: ['gated estate', 'security'],
      location: { state: 'Lagos', city: 'Lekki', area: 'Sangotedo', landmark: 'Behind Novare Mall' },
      privateDetails: { exactAddress: 'Block C, Plot 22 Greenmeadow Estate', houseNumber: 'Plot 22' },
      images: [{ url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80' }],
      status: 'live',
      isVerified: true,
      autoListed: true,
      publishedAt: new Date(),
    },
    {
      owner: landlordVerified._id,
      title: 'Uncompleted 5 Bedroom Carcass Duplex — Investment Deal',
      slug: 'uncompleted-5bed-carcass-gwarinpa',
      description:
        'Structurally sound uncompleted 5-bedroom duplex at roofing/plastering stage in prime Gwarinpa. Ideal for investors or homeowners seeking custom finishing.',
      intent: 'sale',
      propertyType: 'uncompleted_house',
      style: 'classic',
      price: 62000000,
      pricePeriod: 'one_time',
      specs: { bedrooms: 5, bathrooms: 5, toilets: 6, parkingSpaces: 3, areaSqm: 450, completionStage: 'roofing' },
      amenities: ['gated estate', 'borehole'],
      location: { state: 'Abuja', city: 'Gwarinpa', area: 'Gwarinpa Estate', landmark: '3rd Avenue' },
      privateDetails: { exactAddress: 'Plot 91, 3rd Avenue Extension', houseNumber: '91' },
      images: [{ url: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80' }],
      status: 'live',
      isVerified: true,
      autoListed: true,
      publishedAt: new Date(),
    },
    {
      owner: landlordVerified._id,
      title: 'Executive Lagoon-View 2 Bedroom Penthouse',
      slug: 'lagoon-view-2bed-penthouse-vi',
      description:
        'Sun-drenched minimalist penthouse with panoramic water views, rooftop lounge, elevator access, concierge, and pool in Victoria Island.',
      intent: 'shortlet',
      propertyType: 'penthouse',
      style: 'minimalist',
      price: 165000,
      pricePeriod: 'nightly',
      specs: { bedrooms: 2, bathrooms: 2, toilets: 3, parkingSpaces: 2, areaSqm: 140, furnishing: 'furnished' },
      amenities: ['ocean view', 'swimming pool', 'elevator', 'wifi', 'ac', 'gym', '24/7 power', 'security'],
      location: { state: 'Lagos', city: 'Victoria Island', area: 'Oniru', landmark: 'Oniru Private Beach Road' },
      privateDetails: { exactAddress: 'Skyline Towers Floor 11, Oniru', houseNumber: 'PH-1102' },
      images: [{ url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80' }],
      status: 'live',
      isVerified: true,
      autoListed: true,
      publishedAt: new Date(),
    },
    {
      owner: landlordVerified._id,
      title: 'Cozy 2 Bedroom Garden Flat (Previously Rented)',
      slug: 'cozy-2bed-garden-flat-yaba',
      description:
        'Clean, serene 2-bedroom flat in central Yaba with easy access to Third Mainland Bridge. Previously tenanted and ready to re-open with one click!',
      intent: 'rent',
      propertyType: 'apartment',
      style: 'contemporary',
      price: 1950000,
      pricePeriod: 'yearly',
      specs: { bedrooms: 2, bathrooms: 2, toilets: 2, parkingSpaces: 1, areaSqm: 105, furnishing: 'unfurnished' },
      amenities: ['garden', 'security', 'water treatment', 'parking'],
      location: { state: 'Lagos', city: 'Yaba', area: 'Sabo', landmark: 'Near Herbert Macaulay Way' },
      privateDetails: { exactAddress: '12 Palm Lane, Sabo Yaba', houseNumber: 'Flat 2' },
      images: [{ url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80' }],
      status: 'rented_out',
      listingMode: 'existing',
      previouslyRentedOut: true,
      isVerified: true,
    },
    {
      owner: landlordNew._id,
      title: 'Newly Built 3 Bedroom Terrace at Ikate',
      slug: 'new-3bed-terrace-ikate',
      description:
        'Freshly completed 3-bedroom terrace home with POP ceilings, modern kitchen, and 2-car parking in Ikate Lekki. Awaiting field verification.',
      intent: 'rent',
      propertyType: 'terrace',
      style: 'modern',
      price: 5500000,
      pricePeriod: 'yearly',
      specs: { bedrooms: 3, bathrooms: 3, toilets: 4, parkingSpaces: 2, areaSqm: 200, furnishing: 'semi_furnished' },
      amenities: ['swimming pool', 'security', 'fitted kitchen', '24/7 power'],
      location: { state: 'Lagos', city: 'Lekki', area: 'Ikate', landmark: 'Ikate Elegushi Roundabout' },
      privateDetails: { exactAddress: '7B Sapphire Close, Ikate', houseNumber: '7B' },
      images: [{ url: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80' }],
      status: 'pending_admin_review',
      isVerified: false,
      autoListed: false,
    },
  ]);

  // One pending withdrawal request for Finance demo
  const wr = await WithdrawalRequest.create({
    agent: agentLekki._id,
    amount: 25000,
    currency: 'NGN',
    bankDetails: { bankName: 'GTBank', accountNumber: '0123456789', accountName: 'Kolawole Balogun' },
    status: 'pending',
  });

  await WalletTransaction.insertMany([
    {
      user: agentLekki._id,
      type: 'verification_credit',
      direction: 'credit',
      amount: 50000,
      currency: 'NGN',
      balanceAfter: 100000,
      description: 'Field verification approved: Victoria Island Duplex',
      reference: 'VRF-SEED-001',
      createdBy: admin._id,
    },
    {
      user: agentLekki._id,
      type: 'withdrawal_hold',
      direction: 'debit',
      amount: 25000,
      currency: 'NGN',
      balanceAfter: 75000,
      description: 'Withdrawal requested to GTBank (0123456789)',
      reference: 'WDR-SEED-001',
      relatedWithdrawal: wr._id,
    },
  ]);

  await Booking.create({
    property: props[0]._id,
    requester: renter._id,
    lister: landlordVerified._id,
    visitType: 'physical',
    scheduledDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    timeSlot: '10:00 AM - 11:00 AM',
    attendeesCount: 2,
    notes: 'Interested in moving in next month. Would love to see the ocean view and pool.',
    status: 'pending',
    history: [{ action: 'created', actorRole: 'renter', note: 'Initial booking request' }],
  });

  await SpecialRequest.create({
    user: renter._id,
    queryText: 'i need a ocean view 3 bedroom apartment around lekki ajah bustop with swimming pool in it',
    parsedCriteria: {
      intent: 'rent',
      propertyType: 'apartment',
      style: 'waterfront',
      bedrooms: 3,
      locations: ['lekki', 'ajah'],
      amenities: ['ocean view', 'swimming pool'],
    },
    matchedProperties: [{ property: props[0]._id, matchScore: 98, matchedTags: ['3 Bedrooms', 'Location: lekki', 'Location: ajah', 'Feature: ocean view', 'Feature: swimming pool'] }],
    matchCount: 1,
    status: 'options_shared',
    followUps: [
      { sender: renter._id, senderRole: 'renter', senderName: renter.fullName, message: 'Submitted smart request.' },
      { sender: admin._id, senderRole: 'admin', senderName: 'RENTPRO Admin', message: 'We found a 98% match right near Ajah Bus Stop! Would you like us to reserve an inspection slot?' },
    ],
  });

  await ManagementMandate.create({
    requester: landlordVerified._id,
    mandateType: 'landlord_property_management',
    property: props[0]._id,
    plan: 'full_management',
    feePercentage: 10,
    notes: 'Handle rent collection, tenant vetting, and quarterly inspection reports.',
    status: 'active',
    assignedManager: pmStaff._id,
  });

  await AdCampaign.insertMany([
    {
      title: 'Zero Stress Property Management',
      headline: 'Let RENTPRO Manage Your Property & Tenants End-to-End',
      bodyText: 'Automated rent collection, verified tenant screening, maintenance coordination, and neutral landlord-renter mediation.',
      ctaLabel: 'Assign RENTPRO',
      ctaUrl: '#management',
      placement: 'hero_banner',
      targeting: { roles: ['landlord', 'renter'], states: [] },
      budget: 500000,
      impressions: 1420,
      clicks: 168,
      status: 'active',
      createdBy: mktStaff._id,
    },
    {
      title: 'Become a Field Verifying Agent',
      headline: 'Earn Per Inspection in Your Neighborhood',
      bodyText: 'Accept location-matched verification jobs, upload evidence photos, and withdraw your earnings anytime.',
      ctaLabel: 'Explore Agent Jobs',
      ctaUrl: '#agent',
      placement: 'feed_inline',
      targeting: { roles: [], states: ['Lagos', 'Abuja'] },
      budget: 300000,
      impressions: 980,
      clicks: 94,
      status: 'active',
      createdBy: mktStaff._id,
    },
  ]);

  await Survey.create({
    title: 'Q1 Housing Preference Pulse',
    description: 'Help us source better verified apartments, shops, and lands around your preferred area.',
    questions: [
      {
        questionId: 'q1',
        text: 'What property type are you actively searching for?',
        type: 'single_choice',
        options: ['Apartment', 'Duplex / House', 'Shop / Commercial', 'Land', 'Uncompleted House'],
      },
      {
        questionId: 'q2',
        text: 'How important is physical agent verification before you inspect?',
        type: 'rating',
        options: ['1', '2', '3', '4', '5'],
      },
    ],
    targeting: { roles: ['renter', 'buyer'], states: [] },
    rewardNote: 'Priority access to newly verified off-market listings',
    status: 'active',
    responseCount: 18,
    createdBy: mktStaff._id,
  });

  await SupportTicket.insertMany([
    {
      user: renter._id,
      department: 'customer_support',
      subject: 'Virtual inspection link confirmation',
      description: 'Could you confirm whether Saturday morning slots support video walkthroughs?',
      priority: 'medium',
      status: 'open',
    },
    {
      user: landlordNew._id,
      department: 'trust_legal',
      subject: 'KYC upgrade for auto-listing verification',
      description: 'Submitted my C of O and NIN for verified trusted-lister status review.',
      priority: 'high',
      status: 'in_progress',
    },
  ]);

  console.log('\n[SEED] ✅ RENTPRO database seeded successfully!\n');
  console.log('Demo Accounts (password for all: RentPro123! — OTP is shown directly in dev mode):');
  console.log('  • Super Admin:   admin@rentpro.app');
  console.log('  • Finance Staff: finance@rentpro.app');
  console.log('  • Marketing:     marketing@rentpro.app');
  console.log('  • Ops Lead:      ops@rentpro.app');
  console.log('  • Property Mgmt: pm@rentpro.app');
  console.log('  • Landlord (Verified Auto-List): landlord@rentpro.app');
  console.log('  • Landlord (Needs Verification): newlandlord@rentpro.app');
  console.log('  • Renter:        renter@rentpro.app');
  console.log('  • Buyer:         buyer@rentpro.app');
  console.log('  • Verifying Agent (Lagos): agent@rentpro.app');
  console.log('  • Verifying Agent (Abuja): agent.abuja@rentpro.app\n');

  await disconnectDB();
}

seed().catch((err) => {
  console.error('[SEED] Failed:', err);
  process.exit(1);
});
