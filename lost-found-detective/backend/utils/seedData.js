const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');
const Match = require('../models/Match');
const Verification = require('../models/Verification');
const Notification = require('../models/Notification');
const Recovery = require('../models/Recovery');
const AgentActivity = require('../models/AgentActivity');
const { Category, MatchingConfig } = require('../models/Category');
const { DEFAULT_CATEGORIES, DEFAULT_MATCH_WEIGHTS } = require('../config/constants');
const { runOrchestratorForLostItem } = require('../services/agents/orchestrator');

const createDemoSvgAssets = () => {
  const demoDir = path.join(__dirname, '..', 'uploads', 'demo');
  if (!fs.existsSync(demoDir)) {
    fs.mkdirSync(demoDir, { recursive: true });
  }

  const assets = {
    'backpack.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="320" height="240" rx="16" fill="url(#bg)"/><rect x="102" y="42" width="116" height="150" rx="28" fill="#18181b" stroke="#38bdf8" stroke-width="3"/><path d="M132 42 C132 22, 188 22, 188 42" fill="none" stroke="#64748b" stroke-width="6"/><rect x="118" y="108" width="84" height="58" rx="12" fill="#27272a" stroke="#475569" stroke-width="2"/><circle cx="192" cy="82" r="8" fill="#38bdf8"/><text x="160" y="218" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="13">DEMO: Black Laptop Backpack</text></svg>`,
    'headphones.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><defs><linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e1b4b"/></linearGradient></defs><rect width="320" height="240" rx="16" fill="url(#bg2)"/><path d="M90 135 A70 70 0 0 1 230 135" fill="none" stroke="#cbd5e1" stroke-width="12" stroke-linecap="round"/><rect x="74" y="122" width="32" height="56" rx="14" fill="#94a3b8" stroke="#38bdf8" stroke-width="2"/><rect x="214" y="122" width="32" height="56" rx="14" fill="#94a3b8" stroke="#38bdf8" stroke-width="2"/><text x="160" y="218" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="13">DEMO: Silver Wireless Headphones</text></svg>`,
    'wallet.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><defs><linearGradient id="bg3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#172554"/></linearGradient></defs><rect width="320" height="240" rx="16" fill="url(#bg3)"/><rect x="76" y="72" width="168" height="102" rx="14" fill="#1e3a8a" stroke="#60a5fa" stroke-width="3"/><rect x="176" y="106" width="76" height="34" rx="8" fill="#1e293b" stroke="#fbbf24" stroke-width="2"/><circle cx="195" cy="123" r="5" fill="#fbbf24"/><text x="160" y="218" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="13">DEMO: Navy Leather Wallet</text></svg>`,
    'bottle.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><defs><linearGradient id="bg4" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#064e3b"/></linearGradient></defs><rect width="320" height="240" rx="16" fill="url(#bg4)"/><rect x="138" y="34" width="44" height="20" rx="4" fill="#475569"/><rect x="128" y="54" width="64" height="134" rx="14" fill="#0f172a" stroke="#34d399" stroke-width="3"/><polygon points="160,96 174,124 146,124" fill="#34d399" opacity="0.8"/><text x="160" y="218" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="13">DEMO: Matte Black Insulated Flask</text></svg>`,
  };

  for (const [filename, content] of Object.entries(assets)) {
    fs.writeFileSync(path.join(demoDir, filename), content, 'utf8');
  }
};

const seedDatabase = async () => {
  createDemoSvgAssets();

  // Seed Categories
  for (const cat of DEFAULT_CATEGORIES) {
    await Category.findOneAndUpdate({ slug: cat.slug }, cat, { upsert: true, new: true });
  }

  // Seed Default Matching Config
  await MatchingConfig.findOneAndUpdate(
    { key: 'default' },
    { key: 'default', weights: DEFAULT_MATCH_WEIGHTS, minimumCandidateThreshold: 35, strongMatchThreshold: 85 },
    { upsert: true, new: true }
  );

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    console.log('Database already populated; skipping demo seed.');
    return { seeded: false };
  }

  console.log('Seeding hackathon demo accounts, reports, AI matches & agent traces...');

  const student = await User.create({
    name: 'Alex Rivera (Demo Student)',
    email: 'alex.student@campus.edu',
    password: 'Student@123',
    role: 'student',
    registrationNumber: '252U1R8001',
    department: 'Computer Science & Engineering',
    yearOfStudy: '2nd Year',
    isDemo: true,
    contactInfo: {
      phone: '+1-555-0142',
      campusId: '252U1R8001',
      department: 'Computer Science & Engineering',
      preferredContact: 'in-app',
    },
  });

  const finder = await User.create({
    name: 'Maya Lin (Demo Finder)',
    email: 'maya.finder@campus.edu',
    password: 'Student@123',
    role: 'student',
    registrationNumber: '252U1R8002',
    department: 'Artificial Intelligence & Data Science',
    yearOfStudy: '2nd Year',
    isDemo: true,
    contactInfo: {
      phone: '+1-555-0198',
      campusId: '252U1R8002',
      department: 'Artificial Intelligence & Data Science',
      preferredContact: 'in-app',
    },
  });

  const adminEmail = (process.env.ADMIN_EMAIL || 'detective.admin@campus.edu').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
  const adminName = (process.env.ADMIN_NAME || 'Dr. Jordan Vance (Admin)').trim();

  const admin = await User.create({
    name: adminName,
    email: adminEmail,
    password: adminPassword,
    role: 'admin',
    registrationNumber: 'ADM-AURORA-01',
    department: 'Campus Security & Lost-Found Office',
    yearOfStudy: 'Staff',
    isDemo: !process.env.ADMIN_EMAIL,
    contactInfo: {
      phone: '+1-555-0100',
      campusId: 'ADM-AURORA-01',
      department: 'Campus Security & Lost-Found Office',
      preferredContact: 'email',
    },
  });

  const now = Date.now();
  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);

  // 1. Flagship Hackathon Demo Case: Black Backpack (Lost & Found Match Ready for Verification)
  const lostBackpack = await LostItem.create({
    userId: student._id,
    itemName: 'Black Nylon Tech Backpack',
    category: 'Backpacks & Bags',
    description:
      'Black water-resistant nylon backpack with padded 15-inch laptop sleeve, front vertical zipper pocket, and silver zipper pulls. Left near the second-floor quiet study tables.',
    imageUrl: '/uploads/demo/backpack.svg',
    lastSeenLocation: 'Central University Library',
    lostDate: daysAgo(2),
    lostTime: '15:30',
    distinctiveFeatures: ['cyan enamel rocket pin', 'frayed top handle', 'silver zipper pulls'],
    optionalIdentifyingDetails: 'Contains blue spiral notebook and USB-C hub inside front pocket.',
    status: 'REPORTED',
    isDemo: true,
  });

  const foundBackpack = await FoundItem.create({
    userId: finder._id,
    itemName: 'Black Laptop Backpack',
    category: 'Backpacks & Bags',
    description:
      'Found a black nylon laptop backpack tucked under a desk in the study commons. Has a front vertical zipper pocket and silver zipper pulls.',
    imageUrl: '/uploads/demo/backpack.svg',
    foundLocation: 'Library Study Commons',
    foundDate: daysAgo(2),
    foundTime: '17:15',
    distinctiveFeatures: ['cyan rocket pin', 'silver zipper pulls', 'black nylon'],
    privateVerificationNotes: 'Cyan enamel rocket pin on upper strap; blue spiral notebook and silver USB-C hub inside front pocket.',
    custodyStatus: 'LIBRARY_DESK',
    status: 'REPORTED',
    isDemo: true,
  });

  // 2. Electronics Match Case: Silver Headphones
  const lostHeadphones = await LostItem.create({
    userId: student._id,
    itemName: 'Silver Wireless Over-Ear Headphones',
    category: 'Electronics',
    description:
      'Silver noise-cancelling wireless over-ear headphones in a dark gray fabric carrying case. Left after the robotics seminar.',
    imageUrl: '/uploads/demo/headphones.svg',
    lastSeenLocation: 'Engineering & Innovation Block',
    lostDate: daysAgo(4),
    lostTime: '14:00',
    distinctiveFeatures: ['silver finish', 'tiny scratch on left earcup', 'gray fabric case'],
    optionalIdentifyingDetails: 'Device Bluetooth name is "Alex-XM5"; braided aux cable inside case.',
    status: 'REPORTED',
    isDemo: true,
  });

  const foundHeadphones = await FoundItem.create({
    userId: finder._id,
    itemName: 'Silver Over-Ear Noise Cancelling Headphones',
    category: 'Electronics',
    description:
      'Silver wireless over-ear headphones inside a dark gray zip case found on row 3 of Lecture Hall B.',
    imageUrl: '/uploads/demo/headphones.svg',
    foundLocation: 'Engineering & Innovation Block',
    foundDate: daysAgo(3),
    foundTime: '09:20',
    distinctiveFeatures: ['silver earcups', 'scratch on left earcup', 'gray fabric case'],
    privateVerificationNotes: 'Braided aux cable inside the mesh pouch; Bluetooth pairing name Alex-XM5.',
    custodyStatus: 'SECURITY_DESK',
    status: 'REPORTED',
    isDemo: true,
  });

  // 3. Admin Review Case: Navy Leather Wallet
  const lostWallet = await LostItem.create({
    userId: student._id,
    itemName: 'Navy Leather Cardholder Wallet',
    category: 'Wallets & IDs',
    description:
      'Slim navy blue leather wallet with brass zipper coin pocket. Lost near the cafeteria coffee counter.',
    imageUrl: '/uploads/demo/wallet.svg',
    lastSeenLocation: 'Student Union & Cafeteria',
    lostDate: daysAgo(6),
    lostTime: '12:45',
    distinctiveFeatures: ['navy leather', 'brass zipper', 'embossed initials A.R.'],
    optionalIdentifyingDetails: 'Contains campus transit pass and library card.',
    status: 'REPORTED',
    isDemo: true,
  });

  const foundWallet = await FoundItem.create({
    userId: finder._id,
    itemName: 'Navy Blue Leather Wallet with Brass Zip',
    category: 'Wallets & IDs',
    description:
      'Found a slim navy leather wallet near the Student Union espresso bar. Turned in to Student Center desk.',
    imageUrl: '/uploads/demo/wallet.svg',
    foundLocation: 'Student Union & Cafeteria',
    foundDate: daysAgo(6),
    foundTime: '13:10',
    distinctiveFeatures: ['navy leather', 'brass zipper', 'initials A.R.'],
    privateVerificationNotes: 'Embossed initials A.R. inside flap; campus transit pass inside.',
    custodyStatus: 'STUDENT_CENTER',
    status: 'REPORTED',
    isDemo: true,
  });

  // 4. Completed Recovery Case: Matte Black Water Bottle
  const lostBottle = await LostItem.create({
    userId: student._id,
    itemName: 'Matte Black 32oz Insulated Flask',
    category: 'Accessories & Jewelry',
    description: 'Matte black stainless steel water bottle with green geometric mountain sticker.',
    imageUrl: '/uploads/demo/bottle.svg',
    lastSeenLocation: 'Sports & Athletics Complex',
    lostDate: daysAgo(12),
    lostTime: '18:30',
    distinctiveFeatures: ['green geometric sticker', 'matte black', 'loop cap'],
    optionalIdentifyingDetails: 'Name initials written under rubber base boot.',
    status: 'REPORTED',
    isDemo: true,
  });

  const foundBottle = await FoundItem.create({
    userId: finder._id,
    itemName: 'Matte Black Insulated Steel Water Bottle',
    category: 'Accessories & Jewelry',
    description: 'Matte black 32oz stainless flask left by the indoor track bleachers.',
    imageUrl: '/uploads/demo/bottle.svg',
    foundLocation: 'Sports & Athletics Complex',
    foundDate: daysAgo(11),
    foundTime: '08:00',
    distinctiveFeatures: ['green geometric sticker', 'matte black', 'stainless steel'],
    privateVerificationNotes: 'Green mountain sticker on front; initials on base.',
    custodyStatus: 'ADMIN_OFFICE',
    status: 'REPORTED',
    isDemo: true,
  });

  // Run the real AI Orchestrator on all 4 demo lost items to populate real Match, Verification, and AgentActivity logs!
  await runOrchestratorForLostItem(lostBackpack._id, 'DEMO_SEED');
  await runOrchestratorForLostItem(lostHeadphones._id, 'DEMO_SEED');
  const walletRun = await runOrchestratorForLostItem(lostWallet._id, 'DEMO_SEED');
  const bottleRun = await runOrchestratorForLostItem(lostBottle._id, 'DEMO_SEED');

  // Advance the wallet case into ADMIN_REVIEW so judges immediately see an Admin Review queue item
  if (walletRun.matches[0]) {
    const wMatch = walletRun.matches[0];
    await Verification.findOneAndUpdate(
      { matchId: wMatch._id },
      {
        privateAnswers: [
          { questionId: 'q_distinctive_mark', answer: 'Embossed initials A.R. inside the flap and brass zipper' },
          { questionId: 'q_contents_or_detail', answer: 'Campus transit pass and university library card inside' },
          { questionId: 'q_brand_or_purchase', answer: 'Navy leather slim wallet with gold/brass coin zipper' },
        ],
        consistencyScore: 92,
        verificationResult: 'CONSISTENT',
        aiRecommendation: 'Claimant answers align strongly with hidden finder details. Ready for Admin approval.',
        status: 'SUBMITTED',
        submittedAt: daysAgo(5),
      }
    );
    wMatch.verificationStatus = 'ANSWERS_SUBMITTED';
    await wMatch.save();
    lostWallet.status = 'ADMIN_REVIEW';
    await lostWallet.save();
    foundWallet.status = 'ADMIN_REVIEW';
    await foundWallet.save();

    await Recovery.create({
      matchId: wMatch._id,
      lostItemId: lostWallet._id,
      foundItemId: foundWallet._id,
      requestedBy: student._id,
      recoveryStatus: 'ADMIN_REVIEW',
      handoverLocation: 'Student Center Lost & Found Desk',
      notes: 'Demo case ready for Administrator approval.',
      timeline: [
        { stage: 'REPORTED', timestamp: daysAgo(6), actor: 'Alex Rivera', note: 'Lost wallet reported' },
        { stage: 'MATCH_FOUND', timestamp: daysAgo(6), actor: 'Matching Detective', note: 'Strong candidate match detected' },
        { stage: 'VERIFICATION_PENDING', timestamp: daysAgo(5), actor: 'Verification Agent', note: 'Private answers submitted (92% consistency)' },
        { stage: 'ADMIN_REVIEW', timestamp: daysAgo(5), actor: 'Verification Agent', note: 'Queued for Administrator approval' },
      ],
      isDemo: true,
    });
  }

  // Advance the bottle case into RECOVERED so Analytics & Recovery Tracking show completed history
  if (bottleRun.matches[0]) {
    const bMatch = bottleRun.matches[0];
    await Verification.findOneAndUpdate(
      { matchId: bMatch._id },
      {
        privateAnswers: [
          { questionId: 'q_distinctive_mark', answer: 'Green geometric mountain sticker on the front' },
          { questionId: 'q_contents_or_detail', answer: 'Initials written under the black rubber base' },
        ],
        consistencyScore: 96,
        verificationResult: 'APPROVED',
        aiRecommendation: 'Verified and approved by Administrator.',
        reviewedBy: admin._id,
        reviewedAt: daysAgo(10),
        status: 'ADMIN_APPROVED',
        submittedAt: daysAgo(11),
      }
    );
    bMatch.verificationStatus = 'VERIFIED';
    await bMatch.save();
    lostBottle.status = 'RECOVERED';
    await lostBottle.save();
    foundBottle.status = 'RECOVERED';
    await foundBottle.save();

    await Recovery.create({
      matchId: bMatch._id,
      lostItemId: lostBottle._id,
      foundItemId: foundBottle._id,
      requestedBy: student._id,
      approvedBy: admin._id,
      recoveryStatus: 'RECOVERED',
      recoveryDate: daysAgo(10),
      handoverLocation: 'Admin Office Desk #2',
      notes: 'Demo completed recovery with verified handover.',
      timeline: [
        { stage: 'REPORTED', timestamp: daysAgo(12), actor: 'Alex Rivera', note: 'Lost flask reported' },
        { stage: 'MATCH_FOUND', timestamp: daysAgo(11), actor: 'Matching Detective', note: 'Strong match detected' },
        { stage: 'VERIFICATION_PENDING', timestamp: daysAgo(11), actor: 'Verification Agent', note: 'Ownership verified (96% consistency)' },
        { stage: 'APPROVED', timestamp: daysAgo(10), actor: 'Dr. Jordan Vance (Admin)', note: 'Approved for pickup' },
        { stage: 'RECOVERED', timestamp: daysAgo(10), actor: 'Dr. Jordan Vance (Admin)', note: 'Handover completed & confirmed' },
      ],
      isDemo: true,
    });
  }

  // Mark demo flags on generated Match & AgentActivity records
  await Match.updateMany({}, { isDemo: true });
  await AgentActivity.updateMany({}, { isDemo: true });

  // Add welcome notification for admin
  await Notification.create({
    userId: admin._id,
    title: '1 Recovery Request Pending Admin Review',
    message: 'Demo verification for "Navy Leather Cardholder Wallet" achieved 92/100 consistency and awaits your decision.',
    type: 'ADMIN_REVIEW',
    isRead: false,
  });

  console.log('Demo seed complete!');
  return { seeded: true };
};

module.exports = { seedDatabase };
