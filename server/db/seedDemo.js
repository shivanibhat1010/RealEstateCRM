/**
 * Demo presentation data: rich custom-field definitions + sample CRM rows.
 * Idempotent. Opt out: SKIP_DEMO_FIELDS=1 (no auto field layout), SKIP_DEMO_DATA=1 (no sample rows).
 */
const mongoose = require('mongoose');
const CustomField = require('../model/schema/customField');
const { effectiveFieldCount, pickRichestCustomFieldModule } = require('../utils/customFieldHelpers');

const FALLBACK_ADMIN_ID = new mongoose.Types.ObjectId('64d33173fd7ff3fa0924a109');

/**
 * Pick a real User _id for demo leads.
 *
 * The leads list API scopes non–superAdmin accounts to `createBy = self` (see lead controller),
 * and strips rows whose `createBy` user failed populate. Demo rows must use an account you
 * actually log in with — typically the first `role: user` seat, or set SEED_LEAD_OWNER_USERNAME.
 */
async function resolveSeedLeadCreateBy(User) {
    const { Types } = mongoose;
    if (process.env.SEED_LEAD_CREATE_BY && Types.ObjectId.isValid(process.env.SEED_LEAD_CREATE_BY)) {
        const u = await User.findOne({ _id: process.env.SEED_LEAD_CREATE_BY, deleted: { $ne: true } }).lean();
        if (u) {
            console.log(`[seed] Demo lead owner: ${u.username} (SEED_LEAD_CREATE_BY).`);
            return u._id;
        }
        console.warn('[seed] SEED_LEAD_CREATE_BY set but no matching User; trying other options.');
    }
    const uname = process.env.SEED_LEAD_OWNER_USERNAME?.trim();
    if (uname) {
        const u = await User.findOne({ username: uname, deleted: { $ne: true } }).lean();
        if (u) {
            console.log(`[seed] Demo lead owner: ${u.username} (SEED_LEAD_OWNER_USERNAME).`);
            return u._id;
        }
        console.warn('[seed] SEED_LEAD_OWNER_USERNAME not found; trying other options.');
    }
    const userSeat = await User.findOne({ role: 'user', deleted: { $ne: true } })
        .sort({ createdDate: 1 })
        .lean();
    if (userSeat) {
        console.log(
            `[seed] Demo lead owner: ${userSeat.username} (first active role=user). Set SEED_LEAD_OWNER_USERNAME to pick another account.`
        );
        return userSeat._id;
    }
    const superA = await User.findOne({ role: 'superAdmin', deleted: { $ne: true } }).lean();
    if (superA) {
        console.log(`[seed] Demo lead owner: ${superA.username} (superAdmin).`);
        return superA._id;
    }
    const any = await User.findOne({ deleted: { $ne: true } }).sort({ createdDate: 1 }).lean();
    if (any) {
        console.log(`[seed] Demo lead owner: ${any.username} (first active user).`);
        return any._id;
    }
    console.warn('[seed] No active User; using FALLBACK_ADMIN_ID — rows may be hidden if that user is missing.');
    return FALLBACK_ADMIN_ID;
}

const emptyValidationRow = () => [
    { require: false, message: '' },
    { min: false, value: '', message: '' },
    { max: false, value: '', message: '' },
    { match: false, value: '', message: '' },
    { types: false, formikType: '', message: '' },
];

const validationWithType = (formikType, typeErrorMessage = '') => {
    const v = emptyValidationRow();
    v[4] = { types: true, formikType, message: typeErrorMessage };
    return v;
};

const validationRange = (minVal, maxVal) => {
    const v = emptyValidationRow();
    v[1] = { min: true, value: minVal, message: '' };
    v[2] = { max: true, value: maxVal, message: '' };
    v[4] = { types: true, formikType: 'number', message: 'Enter a number' };
    return v;
};

function buildHeadings(titles) {
    return titles.map((heading) => ({
        _id: new mongoose.Types.ObjectId(),
        heading,
    }));
}

function leadDemoPayload() {
    const headings = buildHeadings(['Lead profile', 'Pipeline & details']);
    const idFor = (title) => headings.find((h) => h.heading === title)._id;

    const fields = [
        {
            name: 'leadName',
            label: 'Name',
            type: 'text',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Lead profile'),
            options: [],
            validation: emptyValidationRow(),
        },
        {
            name: 'leadEmail',
            label: 'Email',
            type: 'email',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Lead profile'),
            options: [],
            validation: validationWithType('email', 'Invalid email'),
        },
        {
            name: 'leadPhone',
            label: 'Phone',
            type: 'tel',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Lead profile'),
            options: [],
            validation: emptyValidationRow(),
        },
        {
            name: 'leadStatus',
            label: 'Status',
            type: 'select',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Pipeline & details'),
            options: [
                { name: 'New', value: 'new' },
                { name: 'Contacted', value: 'contacted' },
                { name: 'Qualified', value: 'qualified' },
                { name: 'Lost', value: 'lost' },
            ],
            validation: emptyValidationRow(),
        },
        {
            name: 'leadSource',
            label: 'Source',
            type: 'text',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Pipeline & details'),
            options: [],
            validation: emptyValidationRow(),
        },
        {
            name: 'budgetMax',
            label: 'Budget (max)',
            type: 'range',
            backendType: 'Number',
            fixed: false,
            delete: false,
            isTableField: false,
            belongsTo: idFor('Pipeline & details'),
            options: [],
            validation: validationRange(50000, 2000000),
        },
        {
            name: 'nextFollowUp',
            label: 'Next follow-up',
            type: 'date',
            backendType: 'Date',
            fixed: false,
            delete: false,
            isTableField: false,
            belongsTo: idFor('Pipeline & details'),
            options: [],
            validation: validationWithType('date', 'Invalid date'),
        },
        {
            name: 'leadNotes',
            label: 'Notes',
            type: 'textarea',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: false,
            belongsTo: idFor('Pipeline & details'),
            options: [],
            validation: emptyValidationRow(),
        },
    ];

    return { headings, fields };
}

/** Documents for Lead.insertMany — shared by full seed and seed:lead CLI. */
function buildLeadDemoDocuments(createBy, now = new Date()) {
    const inDays = (d) => new Date(now.getTime() + d * 86400000);
    return [
        {
            createBy,
            createdDate: now,
            leadName: 'Jordan Lee',
            leadEmail: 'jordan.lee@example.com',
            leadPhone: '+1 305-555-0142',
            leadStatus: 'new',
            leadSource: 'Website inquiry',
            budgetMax: 680000,
            nextFollowUp: inDays(3),
            leadNotes: 'Looking for 3BR near schools; pre-approved.',
        },
        {
            createBy,
            createdDate: now,
            leadName: 'Sam Rivera',
            leadEmail: 'sam.rivera@example.com',
            leadPhone: '+1 512-555-0199',
            leadStatus: 'qualified',
            leadSource: 'Open house',
            budgetMax: 925000,
            nextFollowUp: inDays(7),
            leadNotes: 'Wants downtown condo with parking.',
        },
        {
            createBy,
            createdDate: now,
            leadName: 'Taylor Kim',
            leadEmail: 'taylor.kim@example.com',
            leadPhone: '+1 206-555-0160',
            leadStatus: 'contacted',
            leadSource: 'Referral',
            budgetMax: 1200000,
            nextFollowUp: inDays(1),
            leadNotes: 'Investor; interested in multi-family.',
        },
        {
            createBy,
            createdDate: now,
            leadName: 'Morgan Blake',
            leadEmail: 'morgan.blake@example.com',
            leadPhone: '+1 617-555-0201',
            leadStatus: 'new',
            leadSource: 'Facebook ad',
            budgetMax: 445000,
            nextFollowUp: inDays(2),
            leadNotes: 'First-time buyer; prefers suburbs under 30 min commute.',
        },
        {
            createBy,
            createdDate: now,
            leadName: 'Riley Chen',
            leadEmail: 'riley.chen@example.com',
            leadPhone: '+1 415-555-0188',
            leadStatus: 'contacted',
            leadSource: 'Zillow',
            budgetMax: 1580000,
            nextFollowUp: inDays(5),
            leadNotes: 'Needs move-in date before end of quarter; touring Saturday.',
        },
        {
            createBy,
            createdDate: now,
            leadName: 'Avery Brooks',
            leadEmail: 'avery.brooks@example.com',
            leadPhone: '+1 312-555-0134',
            leadStatus: 'qualified',
            leadSource: 'Cold call',
            budgetMax: 520000,
            nextFollowUp: inDays(4),
            leadNotes: 'Renovation buyer; OK with fixer if ARV pencil.',
        },
        {
            createBy,
            createdDate: now,
            leadName: 'Casey Nguyen',
            leadEmail: 'casey.nguyen@example.com',
            leadPhone: '+1 713-555-0177',
            leadStatus: 'lost',
            leadSource: 'Open house',
            budgetMax: 899000,
            nextFollowUp: inDays(14),
            leadNotes: 'Paused search; may revisit in Q3.',
        },
        {
            createBy,
            createdDate: now,
            leadName: 'Jamie Foster',
            leadEmail: 'jamie.foster@example.com',
            leadPhone: '+1 404-555-0120',
            leadStatus: 'new',
            leadSource: 'Walk-in',
            budgetMax: 175000,
            nextFollowUp: inDays(6),
            leadNotes: 'Starter condo; budget firm; VA loan.',
        },
        {
            createBy,
            createdDate: now,
            leadName: 'Drew Martinez',
            leadEmail: 'drew.martinez@example.com',
            leadPhone: '+1 602-555-0155',
            leadStatus: 'contacted',
            leadSource: 'LinkedIn',
            budgetMax: 1995000,
            nextFollowUp: inDays(10),
            leadNotes: 'Relocation from Austin; needs short-term lease option.',
        },
        {
            createBy,
            createdDate: now,
            leadName: 'Hayden Walsh',
            leadEmail: 'hayden.walsh@example.com',
            leadPhone: '+1 303-555-0190',
            leadStatus: 'qualified',
            leadSource: 'Partner referral',
            budgetMax: 1125000,
            nextFollowUp: inDays(8),
            leadNotes: 'Family of five; yard and good schools non-negotiable.',
        },
    ];
}

/**
 * Overwrite Lead module custom headings + fields with the demo template (for Admin → Custom Fields + forms).
 */
async function forceSeedLeadCustomFields() {
    await dedupeCanonicalCustomFieldModules();
    const docs = await CustomField.find({
        moduleName: moduleNameRegex('Lead'),
        deleted: { $ne: true },
    });
    const doc = docs.length <= 1 ? docs[0] : pickRichestCustomFieldModule(docs, 'Lead');
    if (!doc) {
        console.warn('[seed] forceSeedLeadCustomFields: no Lead CustomField row (create module first).');
        return;
    }
    const { headings, fields } = leadDemoPayload();
    await CustomField.updateOne(
        { _id: doc._id },
        { $set: { moduleName: 'Lead', headings, fields, updatedDate: new Date() } }
    );
    console.log('[seed] Lead demo headings + fields applied');
}

function contactDemoPayload() {
    const headings = buildHeadings(['Professional', 'Preferences']);
    const idFor = (title) => headings.find((h) => h.heading === title)._id;

    const fields = [
        {
            name: 'companyName',
            label: 'Company',
            type: 'text',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Professional'),
            options: [],
            validation: emptyValidationRow(),
        },
        {
            name: 'jobTitle',
            label: 'Job title',
            type: 'text',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Professional'),
            options: [],
            validation: emptyValidationRow(),
        },
        {
            name: 'linkedinProfile',
            label: 'LinkedIn',
            type: 'url',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: false,
            belongsTo: idFor('Professional'),
            options: [],
            validation: validationWithType('url', 'Enter a valid URL'),
        },
        {
            name: 'preferredCity',
            label: 'Preferred city',
            type: 'select',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Preferences'),
            options: [
                { name: 'Miami', value: 'miami' },
                { name: 'Austin', value: 'austin' },
                { name: 'Denver', value: 'denver' },
                { name: 'Seattle', value: 'seattle' },
            ],
            validation: emptyValidationRow(),
        },
        {
            name: 'contactNotes',
            label: 'Notes',
            type: 'textarea',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: false,
            belongsTo: idFor('Preferences'),
            options: [],
            validation: emptyValidationRow(),
        },
        {
            name: 'newsletterOptIn',
            label: 'Newsletter opt-in',
            type: 'check',
            backendType: 'Boolean',
            fixed: false,
            delete: false,
            isTableField: false,
            belongsTo: idFor('Preferences'),
            options: [],
            validation: validationWithType('boolean', ''),
        },
    ];

    return { headings, fields };
}

function propertyDemoPayload() {
    const headings = buildHeadings(['Listing', 'Specs']);
    const idFor = (title) => headings.find((h) => h.heading === title)._id;

    const fields = [
        {
            name: 'propertyType',
            label: 'Property type',
            type: 'select',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Listing'),
            options: [
                { name: 'Single family', value: 'single_family' },
                { name: 'Condo', value: 'condo' },
                { name: 'Townhome', value: 'townhome' },
                { name: 'Multi-family', value: 'multi_family' },
            ],
            validation: emptyValidationRow(),
        },
        {
            name: 'propertyAddress',
            label: 'Address',
            type: 'text',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Listing'),
            options: [],
            validation: emptyValidationRow(),
        },
        {
            name: 'listingPrice',
            label: 'Listing price',
            type: 'number',
            backendType: 'Number',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Listing'),
            options: [],
            validation: validationWithType('number', 'Must be a number'),
        },
        {
            name: 'listingStatus',
            label: 'Status',
            type: 'select',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Listing'),
            options: [
                { name: 'Active', value: 'active' },
                { name: 'Pending', value: 'pending' },
                { name: 'Sold', value: 'sold' },
            ],
            validation: emptyValidationRow(),
        },
        {
            name: 'numberofBedrooms',
            label: 'Bedrooms',
            type: 'number',
            backendType: 'Number',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Specs'),
            options: [],
            validation: validationWithType('integer', 'Whole number'),
        },
        {
            name: 'numberofBathrooms',
            label: 'Bathrooms',
            type: 'number',
            backendType: 'Number',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Specs'),
            options: [],
            validation: validationWithType('number', 'Must be a number'),
        },
        {
            name: 'squareFootage',
            label: 'Square feet',
            type: 'number',
            backendType: 'Number',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Specs'),
            options: [],
            validation: validationWithType('positive', ''),
        },
        {
            name: 'yearBuilt',
            label: 'Year built',
            type: 'number',
            backendType: 'Number',
            fixed: false,
            delete: false,
            isTableField: true,
            belongsTo: idFor('Specs'),
            options: [],
            validation: validationWithType('integer', 'Whole number'),
        },
        {
            name: 'propertyDescription',
            label: 'Description',
            type: 'textarea',
            backendType: 'String',
            fixed: false,
            delete: false,
            isTableField: false,
            belongsTo: idFor('Specs'),
            options: [],
            validation: emptyValidationRow(),
        },
    ];

    return { headings, fields };
}

/** Case-insensitive match for CustomField.moduleName (handles legacy "lead" vs "Lead"). */
function moduleNameRegex(canonical) {
    return new RegExp(`^${String(canonical).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
}

/** Collapse duplicate CustomField rows for the same module (Mongo unique index is case-sensitive). */
async function dedupeCanonicalCustomFieldModules() {
    const canonicalNames = ['Lead', 'Contact', 'Property'];
    for (const canonical of canonicalNames) {
        const docs = await CustomField.find({
            moduleName: moduleNameRegex(canonical),
            deleted: { $ne: true },
        });
        if (!docs.length) continue;
        if (docs.length === 1) {
            if (docs[0].moduleName !== canonical) {
                await CustomField.updateOne({ _id: docs[0]._id }, { $set: { moduleName: canonical } });
            }
            continue;
        }
        const primary = pickRichestCustomFieldModule(docs, canonical);
        for (const d of docs) {
            if (d._id.equals(primary._id)) continue;
            await CustomField.updateOne(
                { _id: d._id },
                { $set: { deleted: true, updatedDate: new Date() } }
            );
        }
        await CustomField.updateOne(
            { _id: primary._id },
            { $set: { moduleName: canonical, deleted: false, updatedDate: new Date() } }
        );
        console.log(`[seed] Deduped CustomField for ${canonical} (${docs.length} → 1)`);
    }
}

async function seedDemoFieldsIfEmpty() {
    if (process.env.SKIP_DEMO_FIELDS === '1' || process.env.SKIP_DEMO_FIELDS === 'true') {
        return;
    }
    const specs = [
        { moduleName: 'Lead', build: leadDemoPayload },
        { moduleName: 'Contact', build: contactDemoPayload },
        { moduleName: 'Property', build: propertyDemoPayload },
    ];

    for (const { moduleName, build } of specs) {
        const docs = await CustomField.find({
            moduleName: moduleNameRegex(moduleName),
            deleted: { $ne: true },
        });
        const doc = docs.length <= 1 ? docs[0] : pickRichestCustomFieldModule(docs, moduleName);
        if (!doc) continue;

        const fieldCount = effectiveFieldCount(doc);
        const headingCount = doc.headings?.length || 0;
        const { headings, fields } = build();

        // Skip if module already has real layout. Old bug: Name+Email only (no headings) skipped forever.
        const stillDefault = fieldCount === 0 || (headingCount === 0 && fieldCount <= 2);
        if (!stillDefault) continue;

        await CustomField.updateOne(
            { _id: doc._id },
            {
                $set: {
                    moduleName,
                    headings,
                    fields,
                    updatedDate: new Date(),
                },
            }
        );
        console.log(`[seed] Demo custom fields applied for ${moduleName}`);
    }
}

async function seedDemoRecordsIfEmpty() {
    if (process.env.SKIP_DEMO_DATA === '1' || process.env.SKIP_DEMO_DATA === 'true') {
        return;
    }
    const User = require('../model/schema/user');
    const { Lead } = require('../model/schema/lead');
    const { Contact } = require('../model/schema/contact');
    const { Property } = require('../model/schema/property');

    const createBy = await resolveSeedLeadCreateBy(User);
    const now = new Date();

    if ((await Lead.countDocuments({ deleted: { $ne: true } })) === 0) {
        await Lead.insertMany(buildLeadDemoDocuments(createBy, now));
        console.log('[seed] Demo leads inserted');
    }

    if ((await Contact.countDocuments({ deleted: { $ne: true } })) === 0) {
        await Contact.insertMany([
            {
                createBy,
                createdDate: now,
                firstName: 'Alex',
                lastName: 'Morgan',
                title: 'Broker',
                email: 'alex.morgan@example.com',
                phoneNumber: 3055550101,
                mobileNumber: 3055550102,
                physicalAddress: '1200 Brickell Ave, Miami, FL',
                mailingAddress: '1200 Brickell Ave, Miami, FL',
                preferredContactMethod: 'email',
                leadSource: 'Conference',
                referralSource: 'Partner agent',
                campaignSource: 'Spring 2026',
                leadStatus: 'active',
                leadRating: 5,
                leadConversionProbability: 'High',
                companyName: 'Coastal Realty Group',
                jobTitle: 'Managing broker',
                linkedinProfile: 'https://www.linkedin.com/in/example-alex-morgan',
                preferredCity: 'miami',
                contactNotes: 'VIP client; prefers morning calls.',
                newsletterOptIn: true,
            },
            {
                createBy,
                createdDate: now,
                firstName: 'Priya',
                lastName: 'Desai',
                title: 'Buyer',
                email: 'priya.desai@example.com',
                phoneNumber: 5125550188,
                mobileNumber: 5125550189,
                physicalAddress: '88 Riverside Dr, Austin, TX',
                mailingAddress: '88 Riverside Dr, Austin, TX',
                preferredContactMethod: 'phone',
                leadSource: 'Portal',
                referralSource: '',
                campaignSource: '',
                leadStatus: 'nurturing',
                leadRating: 4,
                leadConversionProbability: 'Medium',
                companyName: 'Desai Family Trust',
                jobTitle: 'Attorney',
                linkedinProfile: 'https://www.linkedin.com/in/example-priya-desai',
                preferredCity: 'austin',
                contactNotes: 'Relocating from Chicago in Q3.',
                newsletterOptIn: false,
            },
            {
                createBy,
                createdDate: now,
                firstName: 'Chris',
                lastName: 'Patel',
                title: 'Investor',
                email: 'chris.patel@example.com',
                phoneNumber: 3035550133,
                mobileNumber: 3035550134,
                physicalAddress: '450 Logan St, Denver, CO',
                mailingAddress: 'PO Box 900, Denver, CO',
                preferredContactMethod: 'email',
                leadSource: 'Cold outreach',
                referralSource: '',
                campaignSource: 'LinkedIn ads',
                leadStatus: 'new',
                leadRating: 3,
                leadConversionProbability: 'Low',
                companyName: 'Patel Holdings LLC',
                jobTitle: 'Principal',
                linkedinProfile: 'https://www.linkedin.com/in/example-chris-patel',
                preferredCity: 'denver',
                contactNotes: 'Looking for yield; 1031 timeline.',
                newsletterOptIn: true,
            },
        ]);
        console.log('[seed] Demo contacts inserted');
    }

    if ((await Property.countDocuments({ deleted: { $ne: true } })) === 0) {
        await Property.insertMany([
            {
                createBy,
                createdDate: now,
                propertyPhotos: [],
                virtualToursOrVideos: [],
                floorPlans: [],
                propertyDocuments: [],
                propertyType: 'single_family',
                propertyAddress: '1420 Ocean Drive, Miami Beach, FL 33139',
                listingPrice: 1850000,
                listingStatus: 'active',
                numberofBedrooms: 4,
                numberofBathrooms: 3,
                squareFootage: 2850,
                yearBuilt: 2018,
                propertyDescription: 'Corner lot with pool; smart-home ready. Great for demo walkthroughs.',
            },
            {
                createBy,
                createdDate: now,
                propertyPhotos: [],
                virtualToursOrVideos: [],
                floorPlans: [],
                propertyDocuments: [],
                propertyType: 'condo',
                propertyAddress: '500 W 2nd St Unit 18B, Austin, TX 78701',
                listingPrice: 649000,
                listingStatus: 'pending',
                numberofBedrooms: 2,
                numberofBathrooms: 2,
                squareFootage: 1180,
                yearBuilt: 2015,
                propertyDescription: 'Downtown views; concierge building.',
            },
            {
                createBy,
                createdDate: now,
                propertyPhotos: [],
                virtualToursOrVideos: [],
                floorPlans: [],
                propertyDocuments: [],
                propertyType: 'townhome',
                propertyAddress: '7734 Pine Ridge Ln, Denver, CO 80231',
                listingPrice: 540000,
                listingStatus: 'active',
                numberofBedrooms: 3,
                numberofBathrooms: 2.5,
                squareFootage: 1920,
                yearBuilt: 2009,
                propertyDescription: 'Low HOA; fenced yard; near light rail.',
            },
        ]);
        console.log('[seed] Demo properties inserted');
    }
}

/**
 * Call after ensure modules exist, before initializedSchemas().
 * Always dedupes CustomField; fills empty field layouts unless SKIP_DEMO_FIELDS; sample rows unless SKIP_DEMO_DATA.
 */
async function seedDemoPresentation() {
    await dedupeCanonicalCustomFieldModules();
    await seedDemoFieldsIfEmpty();
}

module.exports = {
    seedDemoPresentation,
    dedupeCanonicalCustomFieldModules,
    seedDemoFieldsIfEmpty,
    seedDemoRecordsIfEmpty,
    forceSeedLeadCustomFields,
    buildLeadDemoDocuments,
    leadDemoPayload,
    resolveSeedLeadCreateBy,
    FALLBACK_ADMIN_ID,
};
