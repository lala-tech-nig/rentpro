const mongoose = require('mongoose');

const propertyImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    caption: { type: String, default: '' },
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, index: true },
    description: { type: String, required: true, maxlength: 4000 },

    intent: {
      type: String,
      enum: ['rent', 'sale', 'lease', 'shortlet'],
      required: true,
      index: true,
    },
    propertyType: {
      type: String,
      enum: [
        'apartment',
        'house',
        'duplex',
        'bungalow',
        'villa',
        'studio',
        'penthouse',
        'shop',
        'office',
        'warehouse',
        'land',
        'uncompleted_house',
        'commercial',
        'terrace',
      ],
      required: true,
      index: true,
    },
    style: {
      type: String,
      enum: [
        'modern',
        'luxury',
        'minimalist',
        'contemporary',
        'waterfront',
        'classic',
        'colonial',
        'industrial',
        'smart_home',
        'eco_friendly',
        'traditional',
        'standard',
      ],
      default: 'modern',
      index: true,
    },

    price: { type: Number, required: true, min: 0, index: true },
    currency: { type: String, default: 'NGN' },
    pricePeriod: { type: String, enum: ['yearly', 'monthly', 'nightly', 'one_time'], default: 'yearly' },
    cautionFee: { type: Number, default: 0 },
    serviceCharge: { type: Number, default: 0 },

    specs: {
      bedrooms: { type: Number, default: 0, min: 0, index: true },
      bathrooms: { type: Number, default: 0, min: 0 },
      toilets: { type: Number, default: 0, min: 0 },
      parkingSpaces: { type: Number, default: 0, min: 0 },
      areaSqm: { type: Number, default: 0, min: 0 },
      floors: { type: Number, default: 1, min: 1 },
      furnishing: {
        type: String,
        enum: ['furnished', 'semi_furnished', 'unfurnished', 'not_applicable'],
        default: 'unfurnished',
      },
      yearBuilt: { type: Number, default: null },
      completionStage: { type: String, default: 'completed' }, // e.g., completed, carcass, roofing, finishing
    },

    amenities: [{ type: String, trim: true, lowercase: true, index: true }],
    tags: [{ type: String, trim: true, lowercase: true }],

    // Public approximate location (safe to display before booking/approval)
    location: {
      country: { type: String, default: 'Nigeria' },
      state: { type: String, required: true, trim: true, index: true },
      city: { type: String, required: true, trim: true, index: true },
      area: { type: String, required: true, trim: true, index: true },
      landmark: { type: String, default: '', trim: true },
    },

    // STRICTLY PRIVATE: never returned in public/detail API responses
    privateDetails: {
      exactAddress: { type: String, default: '' },
      houseNumber: { type: String, default: '' },
      gpsCoords: { type: String, default: '' },
      contactNote: { type: String, default: '' },
    },

    images: { type: [propertyImageSchema], default: [] },
    virtualTourUrl: { type: String, default: '' },

    // Listing lifecycle & verification flow
    listingMode: { type: String, enum: ['new', 'existing'], default: 'new' },
    previouslyRentedOut: { type: Boolean, default: false },
    status: {
      type: String,
      enum: [
        'live',
        'pending_admin_review',
        'pending_agent_acceptance',
        'agent_assigned',
        'verification_submitted',
        'rejected',
        'rented_out',
        'sold',
        'closed',
      ],
      default: 'pending_admin_review',
      index: true,
    },
    isVerified: { type: Boolean, default: false, index: true },
    autoListed: { type: Boolean, default: false },
    verifiedAt: { type: Date, default: null },
    adminRejectionReason: { type: String, default: '' },
    adminRejectionFixes: [{ type: String }],
    resubmissionCount: { type: Number, default: 0 },

    // Property Management Mandate
    isManagedByRentPro: { type: Boolean, default: false },
    managementPlan: {
      type: String,
      enum: ['none', 'full_management', 'rent_collection', 'maintenance_only', 'tenant_vetting'],
      default: 'none',
    },

    // Analytics & visibility
    views: { type: Number, default: 0 },
    savesCount: { type: Number, default: 0 },
    isSponsored: { type: Boolean, default: false, index: true },
    inspectionAvailability: { type: String, default: 'Mon–Sat, 9:00 AM – 5:00 PM' },
    publishedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

propertySchema.index({ status: 1, intent: 1, propertyType: 1, price: 1 });
propertySchema.index({ status: 1, 'location.state': 1, 'location.city': 1, 'location.area': 1 });
propertySchema.index({
  title: 'text',
  description: 'text',
  'location.state': 'text',
  'location.city': 'text',
  'location.area': 'text',
  'location.landmark': 'text',
  amenities: 'text',
  tags: 'text',
});

/**
 * Returns a safe public representation with NO seller contact info and NO exact address.
 */
propertySchema.methods.toPublicJSON = function toPublicJSON(includePrivate = false) {
  const obj = {
    id: this._id,
    title: this.title,
    slug: this.slug,
    description: this.description,
    intent: this.intent,
    propertyType: this.propertyType,
    style: this.style,
    price: this.price,
    currency: this.currency,
    pricePeriod: this.pricePeriod,
    cautionFee: this.cautionFee,
    serviceCharge: this.serviceCharge,
    specs: this.specs,
    amenities: this.amenities,
    tags: this.tags,
    location: this.location, // approximate area/landmark ONLY
    images: this.images,
    virtualTourUrl: this.virtualTourUrl,
    listingMode: this.listingMode,
    status: this.status,
    isVerified: this.isVerified,
    autoListed: this.autoListed,
    verifiedAt: this.verifiedAt,
    isManagedByRentPro: this.isManagedByRentPro,
    managementPlan: this.managementPlan,
    views: this.views,
    savesCount: this.savesCount,
    isSponsored: this.isSponsored,
    inspectionAvailability: this.inspectionAvailability,
    publishedAt: this.publishedAt,
    createdAt: this.createdAt,
    posterDisplayName: this.isVerified ? 'Verified RENTPRO Lister' : 'RENTPRO Lister',
    contactProtected: true,
    exactLocationHidden: true,
  };

  if (includePrivate) {
    obj.privateDetails = this.privateDetails;
    obj.adminRejectionReason = this.adminRejectionReason;
    obj.adminRejectionFixes = this.adminRejectionFixes;
    obj.resubmissionCount = this.resubmissionCount;
    obj.ownerId = this.owner && this.owner._id ? this.owner._id : this.owner;
    if (this.owner && this.owner.fullName) {
      obj.ownerSummary = {
        id: this.owner._id,
        fullName: this.owner.fullName,
        email: this.owner.email,
        phone: this.owner.phone,
        isVerifiedForAutoListing: this.owner.isVerifiedForAutoListing,
      };
    }
  }
  return obj;
};

module.exports = mongoose.model('Property', propertySchema);
