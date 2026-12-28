/**
 * Complete RENTPRO Organizational Blueprint
 * Defines every department required to run a 1M+ user real estate platform,
 * why each department is needed, core KPIs, and job roles.
 */

const DEPARTMENT_BLUEPRINTS = [
  {
    key: 'executive',
    name: 'Executive & Super Admin',
    shortName: 'Executive',
    icon: 'shield',
    color: '#F97316',
    whyNeeded:
      'Provides strategic governance, cross-department coordination, platform policies, emergency overrides, and accountability across all revenue, safety, and operations teams.',
    coreKPIs: ['Monthly Active Users', 'GMV / Transaction Volume', 'Net Revenue', 'Listing Trust Score', 'SLA Compliance'],
    roles: [
      { title: 'Chief Executive Officer (CEO)', responsibility: 'Platform vision, partnerships, investor relations, and strategic OKRs.' },
      { title: 'Chief Operating Officer (COO)', responsibility: 'Daily execution across verification ops, property management, and support.' },
      { title: 'Super Admin / Platform Controller', responsibility: 'Staff permissions, account suspensions, policy overrides, and audit reviews.' },
    ],
  },
  {
    key: 'finance',
    name: 'Finance & Treasury',
    shortName: 'Finance',
    icon: 'wallet',
    color: '#10B981',
    whyNeeded:
      'Safeguards platform cashflow, manages agent verification wallets & payout approvals, reconciles management fees, handles rent escrow, refunds, taxes, and prevents financial leakage or fraud.',
    coreKPIs: ['Agent Payout Turnaround', 'Gross Revenue vs Verification Spend', 'Escrow Balance', 'Reconciliation Accuracy'],
    roles: [
      { title: 'Head of Finance / CFO', responsibility: 'Financial planning, unit economics, treasury reserves, and audit governance.' },
      { title: 'Payouts & Treasury Specialist', responsibility: 'Reviews and approves/declines agent withdrawal requests with bank references.' },
      { title: 'Revenue & Billing Accountant', responsibility: 'Tracks management fees, sponsored ads revenue, refunds, and statutory taxes.' },
    ],
  },
  {
    key: 'marketing',
    name: 'Marketing, Growth & AdTech',
    shortName: 'Marketing',
    icon: 'megaphone',
    color: '#EC4899',
    whyNeeded:
      'Drives renter, buyer, and landlord acquisition and retention via targeted platform ads, independent email ads, bulk promotional campaigns, and data-backed user surveys.',
    coreKPIs: ['Ad CTR & Conversion', 'Email Delivery & Open Rate', 'Survey Completion Rate', 'CAC & Retention'],
    roles: [
      { title: 'Head of Growth & Marketing', responsibility: 'Acquisition strategy, brand consistency, campaign ROI, and ad inventory pricing.' },
      { title: 'CRM & Email Campaign Manager', responsibility: 'Segments users by role/location/activity and executes targeted bulk promotions.' },
      { title: 'Research & Survey Analyst', responsibility: 'Runs targeted surveys and translates user feedback into product & listing supply wins.' },
    ],
  },
  {
    key: 'verification_ops',
    name: 'Field Verification & Inspection Ops',
    shortName: 'Verification Ops',
    icon: 'check-circle',
    color: '#F59E0B',
    whyNeeded:
      'The backbone of trust on RENTPRO. Dispatches location-matched field agents to physically confirm listings exist, match photos/specs, and submits evidence reports before unverified properties go live.',
    coreKPIs: ['Average Time-to-Verify', 'Agent Acceptance Rate', 'First-Pass Approval Rate', 'Fraud Catch Rate'],
    roles: [
      { title: 'Head of Verification Operations', responsibility: 'Regional agent coverage, SLA targets, pricing policy, and quality audits.' },
      { title: 'Dispatch Coordinator', responsibility: 'Assigns verification jobs to nearby agents, sets job fee, and handles re-dispatches.' },
      { title: 'Field Verification Agent', responsibility: 'Accepts nearby jobs, inspects property in person, uploads photo evidence, earns wallet credits.' },
    ],
  },
  {
    key: 'property_management',
    name: 'Property & Relationship Management',
    shortName: 'Property Mgmt',
    icon: 'building',
    color: '#3B82F6',
    whyNeeded:
      'Delivers recurring revenue and retention by managing properties directly for landlords and acting as the trusted neutral intermediary managing the landlord-renter relationship.',
    coreKPIs: ['Active Managed Units', 'On-Time Rent Collection %', 'Maintenance Resolution SLA', 'Tenant Renewal Rate'],
    roles: [
      { title: 'Head of Property Management', responsibility: 'Portfolio growth, service tiers, fee structures, and vendor SLAs.' },
      { title: 'Landlord Account Manager', responsibility: 'Oversees rent collection, tenant vetting, inspections, and quarterly statements.' },
      { title: 'Tenant Relations Mediator', responsibility: 'Handles renter-assigned landlord relationship mandates, renewals, and escalations.' },
    ],
  },
  {
    key: 'customer_support',
    name: 'Customer Support & Dispute Resolution',
    shortName: 'Support',
    icon: 'headphones',
    color: '#6366F1',
    whyNeeded:
      'Resolves booking issues, inspection reschedules, special request follow-ups, account access/OTP challenges, and landlord-tenant disputes quickly to maintain high NPS at 1M+ user scale.',
    coreKPIs: ['First Response Time', 'Resolution Time', 'CSAT Score', 'Escalation Rate'],
    roles: [
      { title: 'Customer Support Manager', responsibility: 'Staffing shifts, ticket routing, knowledge base, and quality assurance.' },
      { title: 'Support & Booking Specialist', responsibility: 'Assists renters/buyers with inspections, OTP logins, and special property requests.' },
      { title: 'Dispute Resolution Officer', responsibility: 'Mediates complex booking, listing accuracy, or payment disagreements.' },
    ],
  },
  {
    key: 'trust_legal',
    name: 'Trust, Safety, Legal & Compliance',
    shortName: 'Trust & Legal',
    icon: 'scale',
    color: '#EF4444',
    whyNeeded:
      'Protects users and the platform from scams, title fraud, privacy leaks (contact/location protection), regulatory penalties, and tenancy contract disputes.',
    coreKPIs: ['Fraud Incidents / 10k Listings', 'Contact-Leak Prevention %', 'Compliance Audit Score', 'Suspension Review Time'],
    roles: [
      { title: 'Legal & Compliance Counsel', responsibility: 'Tenancy agreements, privacy laws (NDPA/GDPR), agency mandates, and risk mitigation.' },
      { title: 'Trust & Safety Analyst', responsibility: 'Audits suspicious listings, enforces auto-listing eligibility, reviews suspensions.' },
      { title: 'KYC & Title Verification Officer', responsibility: 'Verifies landlord ownership docs and trusted-lister upgrades.' },
    ],
  },
  {
    key: 'sales_partnerships',
    name: 'Sales, Key Accounts & Partnerships',
    shortName: 'Sales & Partners',
    icon: 'handshake',
    color: '#14B8A6',
    whyNeeded:
      'Onboards high-volume developers, estate agencies, mortgage banks, insurance partners, and corporate relocation accounts to supply premium verified inventory and B2B revenue.',
    coreKPIs: ['Verified Landlords Onboarded', 'Enterprise Inventory Added', 'B2B Pipeline Value', 'Partner Retention'],
    roles: [
      { title: 'VP of Business Development', responsibility: 'Developer alliances, mortgage/insurance integrations, and enterprise deals.' },
      { title: 'Supply Acquisition Manager', responsibility: 'Recruits quality landlords & agencies for bulk verified listings and management plans.' },
    ],
  },
  {
    key: 'product_engineering',
    name: 'Product, Engineering & Data Analytics',
    shortName: 'Engineering',
    icon: 'cpu',
    color: '#0EA5E9',
    whyNeeded:
      'Builds, scales, secures, and monitors the web, mobile, and backend infrastructure required to serve 1M+ concurrent users with sub-second search, smart matching, and 99.95% uptime.',
    coreKPIs: ['API P95 Latency', 'Uptime % (Target 99.95%)', 'Search Match Relevance', 'Mobile Crash-Free Rate'],
    roles: [
      { title: 'Engineering Manager / CTO', responsibility: 'Architecture scaling (sharding, Redis, CDN, queues), security, and reliability.' },
      { title: 'Full-Stack & Mobile Engineers', responsibility: 'Maintains Node/Express API, web client, and React Native Expo mobile app.' },
      { title: 'Data & AI Search Engineer', responsibility: 'Improves natural-language property matching, fraud signals, and analytics.' },
    ],
  },
];

module.exports = { DEPARTMENT_BLUEPRINTS };
