const express = require('express');
const Property = require('../models/Property');
const ManagementMandate = require('../models/ManagementMandate');
const { User } = require('../models/User');
const { SavedProperty } = require('../models/Operations');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { uploadImage } = require('../config/cloudinary');
const { asyncHandler, slugify, escapeRegex, notifyAdmins, notifyUser } = require('../utils/helpers');
const { parseSmartQuery, scorePropertyMatch } = require('../utils/smartParser');

const router = express.Router();

// GET /api/properties — advanced filtered public search
router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const {
      q,
      intent,
      propertyType,
      style,
      state,
      city,
      area,
      location,
      minPrice,
      maxPrice,
      bedrooms,
      bathrooms,
      furnishing,
      amenities,
      verifiedOnly,
      managedOnly,
      sort = 'newest',
      page = 1,
      limit = 24,
    } = req.query;

    const filter = { status: 'live' };

    if (intent) filter.intent = intent;
    if (propertyType) {
      const types = String(propertyType).split(',').map((s) => s.trim()).filter(Boolean);
      filter.propertyType = types.length > 1 ? { $in: types } : types[0];
    }
    if (style) filter.style = style;
    if (furnishing) filter['specs.furnishing'] = furnishing;
    if (verifiedOnly === 'true') filter.isVerified = true;
    if (managedOnly === 'true') filter.isManagedByRentPro = true;

    if (state) filter['location.state'] = new RegExp(escapeRegex(state), 'i');
    if (city) filter['location.city'] = new RegExp(escapeRegex(city), 'i');
    if (area) filter['location.area'] = new RegExp(escapeRegex(area), 'i');
    if (location) {
      const rx = new RegExp(escapeRegex(location), 'i');
      filter.$or = [
        { 'location.state': rx },
        { 'location.city': rx },
        { 'location.area': rx },
        { 'location.landmark': rx },
        { title: rx },
      ];
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    if (bedrooms) filter['specs.bedrooms'] = { $gte: Number(bedrooms) };
    if (bathrooms) filter['specs.bathrooms'] = { $gte: Number(bathrooms) };

    if (amenities) {
      const amList = String(amenities)
        .split(',')
        .map((a) => a.trim().toLowerCase())
        .filter(Boolean);
      if (amList.length) filter.amenities = { $all: amList };
    }

    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      const qOr = [
        { title: rx },
        { description: rx },
        { 'location.area': rx },
        { 'location.city': rx },
        { 'location.state': rx },
        { 'location.landmark': rx },
        { amenities: rx },
        { tags: rx },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: qOr }];
        delete filter.$or;
      } else {
        filter.$or = qOr;
      }
    }

    const sortMap = {
      newest: { isSponsored: -1, publishedAt: -1, createdAt: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      popular: { views: -1, savesCount: -1 },
      verified: { isVerified: -1, publishedAt: -1 },
    };
    const sortObj = sortMap[sort] || sortMap.newest;

    const pageNum = Math.max(1, Number(page) || 1);
    const lim = Math.min(60, Math.max(1, Number(limit) || 24));
    const skip = (pageNum - 1) * lim;

    const [items, total] = await Promise.all([
      Property.find(filter).sort(sortObj).skip(skip).limit(lim),
      Property.countDocuments(filter),
    ]);

    let savedIds = new Set();
    if (req.user) {
      const saved = await SavedProperty.find({ user: req.user._id }).select('property').lean();
      savedIds = new Set(saved.map((s) => String(s.property)));
    }

    res.json({
      success: true,
      properties: items.map((p) => ({
        ...p.toPublicJSON(false),
        isSaved: savedIds.has(String(p._id)),
      })),
      pagination: {
        page: pageNum,
        limit: lim,
        total,
        pages: Math.ceil(total / lim),
      },
    });
  })
);

// POST /api/properties/smart-search — instant natural language filter preview
router.post(
  '/smart-search',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { queryText } = req.body;
    if (!queryText || String(queryText).trim().length < 4) {
      return res.status(400).json({ success: false, message: 'Describe the property you are looking for.' });
    }
    const criteria = parseSmartQuery(queryText);
    const candidates = await Property.find({ status: 'live' }).limit(250);
    const ranked = candidates
      .map((p) => ({ property: p, ...scorePropertyMatch(p, criteria) }))
      .filter((r) => r.matchScore >= 20)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 24);

    res.json({
      success: true,
      parsedCriteria: criteria,
      matches: ranked.map((r) => ({
        ...r.property.toPublicJSON(false),
        matchScore: r.matchScore,
        matchedTags: r.matchedTags,
      })),
    });
  })
);

// GET /api/properties/mine — current user's listings (new + existing)
router.get(
  '/mine',
  authenticate,
  asyncHandler(async (req, res) => {
    const items = await Property.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json({
      success: true,
      properties: items.map((p) => p.toPublicJSON(true)),
    });
  })
);

// GET /api/properties/saved — current user's saved wishlist
router.get(
  '/saved',
  authenticate,
  asyncHandler(async (req, res) => {
    const saved = await SavedProperty.find({ user: req.user._id })
      .populate('property')
      .sort({ createdAt: -1 });
    const properties = saved
      .filter((s) => s.property && s.property.status === 'live')
      .map((s) => ({ ...s.property.toPublicJSON(false), isSaved: true }));
    res.json({ success: true, properties });
  })
);

// POST /api/properties/upload-images — upload via Cloudinary (or local fallback)
router.post(
  '/upload-images',
  authenticate,
  upload.array('images', 8),
  asyncHandler(async (req, res) => {
    if (!req.files || !req.files.length) {
      return res.status(400).json({ success: false, message: 'No image files provided.' });
    }
    const results = await Promise.all(req.files.map((f) => uploadImage(f, 'properties')));
    res.json({ success: true, images: results });
  })
);

// GET /api/properties/:id — full details EXCEPT seller contact info & exact location
router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const prop = await Property.findById(req.params.id).populate('owner', 'fullName email phone isVerifiedForAutoListing');
    if (!prop) {
      return res.status(404).json({ success: false, message: 'Property not found.' });
    }
    const isOwner = req.user && String(prop.owner._id) === String(req.user._id);
    const isAdminOrStaff = req.user && ['admin', 'staff'].includes(req.user.role);

    if (prop.status !== 'live' && !isOwner && !isAdminOrStaff) {
      return res.status(404).json({ success: false, message: 'Property is not currently live.' });
    }

    // Increment view counter safely
    Property.updateOne({ _id: prop._id }, { $inc: { views: 1 } }).catch(() => {});

    let isSaved = false;
    if (req.user) {
      isSaved = Boolean(await SavedProperty.exists({ user: req.user._id, property: prop._id }));
    }

    res.json({
      success: true,
      property: {
        ...prop.toPublicJSON(isOwner || isAdminOrStaff),
        isOwner,
        isSaved,
      },
    });
  })
);

// POST /api/properties — submit NEW property listing (checks auto-listing flag!)
router.post(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const {
      title,
      description,
      intent,
      propertyType,
      style = 'modern',
      price,
      currency = 'NGN',
      pricePeriod = 'yearly',
      cautionFee = 0,
      serviceCharge = 0,
      specs = {},
      amenities = [],
      tags = [],
      location = {},
      privateDetails = {},
      images = [],
      virtualTourUrl = '',
      inspectionAvailability = 'Mon–Sat, 9:00 AM – 5:00 PM',
      assignRentProManager = false,
      managementPlan = 'full_management',
    } = req.body;

    if (!title || !description || !intent || !propertyType || !price || !location.state || !location.city || !location.area) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, intent, type, price, and location (state, city, area) are required.',
      });
    }

    const canAutoList = Boolean(req.user.isVerifiedForAutoListing || req.user.role === 'admin');
    const normList = (arr) =>
      Array.isArray(arr)
        ? arr.map((s) => String(s).trim().toLowerCase()).filter(Boolean)
        : String(arr || '')
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);

    const safeImages = (Array.isArray(images) ? images : [])
      .filter((img) => img && (img.url || typeof img === 'string'))
      .map((img) => (typeof img === 'string' ? { url: img } : { url: img.url, publicId: img.publicId || '', caption: img.caption || '' }));

    const prop = await Property.create({
      owner: req.user._id,
      title: String(title).trim(),
      slug: slugify(title),
      description: String(description).trim(),
      intent,
      propertyType,
      style,
      price: Number(price),
      currency,
      pricePeriod,
      cautionFee: Number(cautionFee || 0),
      serviceCharge: Number(serviceCharge || 0),
      specs: {
        bedrooms: Number(specs.bedrooms || 0),
        bathrooms: Number(specs.bathrooms || 0),
        toilets: Number(specs.toilets || 0),
        parkingSpaces: Number(specs.parkingSpaces || 0),
        areaSqm: Number(specs.areaSqm || 0),
        floors: Number(specs.floors || 1),
        furnishing: specs.furnishing || 'unfurnished',
        yearBuilt: specs.yearBuilt ? Number(specs.yearBuilt) : null,
        completionStage: specs.completionStage || (propertyType === 'uncompleted_house' ? 'carcass' : 'completed'),
      },
      amenities: normList(amenities),
      tags: normList(tags),
      location: {
        country: location.country || 'Nigeria',
        state: String(location.state).trim(),
        city: String(location.city).trim(),
        area: String(location.area).trim(),
        landmark: String(location.landmark || '').trim(),
      },
      privateDetails: {
        exactAddress: String(privateDetails.exactAddress || '').trim(),
        houseNumber: String(privateDetails.houseNumber || '').trim(),
        gpsCoords: String(privateDetails.gpsCoords || '').trim(),
        contactNote: String(privateDetails.contactNote || '').trim(),
      },
      images: safeImages,
      virtualTourUrl,
      listingMode: 'new',
      status: canAutoList ? 'live' : 'pending_admin_review',
      isVerified: canAutoList,
      autoListed: canAutoList,
      verifiedAt: canAutoList ? new Date() : null,
      publishedAt: canAutoList ? new Date() : null,
      isManagedByRentPro: Boolean(assignRentProManager),
      managementPlan: assignRentProManager ? managementPlan : 'none',
      inspectionAvailability,
    });

    if (assignRentProManager) {
      await ManagementMandate.create({
        requester: req.user._id,
        mandateType: 'landlord_property_management',
        property: prop._id,
        plan: managementPlan || 'full_management',
        notes: `Requested during property listing: ${prop.title}`,
        status: 'pending',
      });
    }

    if (canAutoList) {
      await notifyUser({
        userId: req.user._id,
        title: 'Property Published Instantly',
        message: `As a verified lister, "${prop.title}" is now live on RENTPRO.`,
        category: 'property',
      });
    } else {
      await notifyAdmins({
        User,
        title: 'New Property Pending Verification',
        message: `"${prop.title}" in ${prop.location.area}, ${prop.location.city} needs vetting and agent dispatch.`,
        category: 'verification',
        metadata: { propertyId: prop._id },
      });
      await notifyUser({
        userId: req.user._id,
        title: 'Listing Submitted for Verification',
        message: `"${prop.title}" was sent to RENTPRO Admin for vetting & field agent inspection.`,
        category: 'verification',
      });
    }

    res.status(201).json({
      success: true,
      autoListed: canAutoList,
      message: canAutoList
        ? 'Your verified status allowed instant publishing! Your property is now LIVE.'
        : 'Submitted for Admin vetting. A verifying agent in your area will be dispatched shortly.',
      property: prop.toPublicJSON(true),
    });
  })
);

// POST /api/properties/:id/reopen — existing listing: mark as open to display immediately on main feed
router.post(
  '/:id/reopen',
  authenticate,
  asyncHandler(async (req, res) => {
    const prop = await Property.findById(req.params.id);
    if (!prop) return res.status(404).json({ success: false, message: 'Property not found.' });
    if (String(prop.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to manage this property.' });
    }
    if (prop.status === 'rejected' && req.user.role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Rejected listings must be edited and resubmitted for verification first.',
      });
    }

    if (req.body.price !== undefined) prop.price = Number(req.body.price);
    if (req.body.description !== undefined) prop.description = String(req.body.description);
    prop.listingMode = 'existing';
    prop.previouslyRentedOut = true;
    prop.status = 'live';
    prop.publishedAt = new Date();
    await prop.save();

    await notifyUser({
      userId: req.user._id,
      title: 'Existing Listing Re-Opened',
      message: `"${prop.title}" is now live again on the main properties page.`,
      category: 'property',
    });

    res.json({
      success: true,
      message: 'Existing listing marked as OPEN and is now visible to all users!',
      property: prop.toPublicJSON(true),
    });
  })
);

// PATCH /api/properties/:id/status — owner/admin marks as rented_out, sold, closed
router.patch(
  '/:id/status',
  authenticate,
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    const allowed = ['rented_out', 'sold', 'closed', 'live'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status update.' });
    }
    const prop = await Property.findById(req.params.id);
    if (!prop) return res.status(404).json({ success: false, message: 'Property not found.' });
    if (String(prop.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }
    if (status === 'live' && ['pending_admin_review', 'pending_agent_acceptance', 'agent_assigned', 'rejected'].includes(prop.status) && req.user.role !== 'admin') {
      return res.status(400).json({ success: false, message: 'This listing must pass verification before going live.' });
    }
    prop.status = status;
    if (status === 'rented_out' || status === 'sold') prop.previouslyRentedOut = true;
    if (status === 'live') prop.publishedAt = new Date();
    await prop.save();
    res.json({ success: true, message: `Status updated to ${status.replace('_', ' ')}.`, property: prop.toPublicJSON(true) });
  })
);

// PUT /api/properties/:id/resubmit — edit rejected property and resubmit for vetting
router.put(
  '/:id/resubmit',
  authenticate,
  asyncHandler(async (req, res) => {
    const prop = await Property.findById(req.params.id);
    if (!prop) return res.status(404).json({ success: false, message: 'Property not found.' });
    if (String(prop.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const fields = ['title', 'description', 'price', 'style', 'propertyType', 'intent', 'amenities', 'images'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) prop[f] = req.body[f];
    });
    if (req.body.specs) prop.specs = { ...prop.specs.toObject(), ...req.body.specs };
    if (req.body.location) prop.location = { ...prop.location.toObject(), ...req.body.location };
    if (req.body.privateDetails) prop.privateDetails = { ...prop.privateDetails.toObject(), ...req.body.privateDetails };

    prop.status = 'pending_admin_review';
    prop.adminRejectionReason = '';
    prop.adminRejectionFixes = [];
    prop.resubmissionCount = (prop.resubmissionCount || 0) + 1;
    await prop.save();

    await notifyAdmins({
      User,
      title: 'Resubmitted Property for Review',
      message: `"${prop.title}" was updated and resubmitted by the lister (#${prop.resubmissionCount}).`,
      category: 'verification',
    });

    res.json({
      success: true,
      message: 'Listing updated and resubmitted to Admin for verification!',
      property: prop.toPublicJSON(true),
    });
  })
);

// POST /api/properties/:id/save — toggle favorite
router.post(
  '/:id/save',
  authenticate,
  asyncHandler(async (req, res) => {
    const propId = req.params.id;
    const exists = await SavedProperty.findOne({ user: req.user._id, property: propId });
    if (exists) {
      await SavedProperty.deleteOne({ _id: exists._id });
      await Property.updateOne({ _id: propId }, { $inc: { savesCount: -1 } });
      return res.json({ success: true, saved: false });
    }
    await SavedProperty.create({ user: req.user._id, property: propId });
    await Property.updateOne({ _id: propId }, { $inc: { savesCount: 1 } });
    res.json({ success: true, saved: true });
  })
);

module.exports = router;
