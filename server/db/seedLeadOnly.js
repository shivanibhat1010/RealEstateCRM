/**
 * Force Lead demo: custom headings/fields + sample leads.
 * Inserts demo rows that are not already present (matched by leadEmail).
 * Re-attributes existing demo rows to the resolved owner so scoped accounts (role=user) can see them.
 *
 * Replace all leads with 10 fresh demos (soft-deletes current rows):
 *   npm run seed:lead:replace
 *   or: node ./db/seedLeadOnly.js --replace
 * Optional .env: SEED_LEAD_OWNER_USERNAME=your_login_email, or SEED_LEAD_CREATE_BY=<ObjectId>.
 * Default: npm run seed:lead
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { createNewModule } = require('../controllers/customField/customField');
const {
    dedupeCanonicalCustomFieldModules,
    forceSeedLeadCustomFields,
    buildLeadDemoDocuments,
    resolveSeedLeadCreateBy,
} = require('./seedDemo');

const mockRes = {
    status: () => ({ json: () => {} }),
    json: () => {},
};

async function main() {
    const DATABASE_URL = process.env.DB_URL || 'mongodb://127.0.0.1:27017';
    const DATABASE = process.env.DB || 'Prolink';

    mongoose.set('strictQuery', false);
    await mongoose.connect(DATABASE_URL, { dbName: DATABASE });

    await createNewModule({ body: { moduleName: 'Lead', fields: [], headings: [] } }, mockRes);
    await dedupeCanonicalCustomFieldModules();
    await forceSeedLeadCustomFields();

    const { initializeLeadSchema, Lead } = require('../model/schema/lead');
    await initializeLeadSchema();

    const User = require('../model/schema/user');
    const createBy = await resolveSeedLeadCreateBy(User);
    const now = new Date();

    const demos = buildLeadDemoDocuments(createBy, now);
    const emails = demos.map((d) => d.leadEmail).filter(Boolean);
    const replaceAll =
        process.argv.includes('--replace') ||
        process.env.SEED_LEAD_REPLACE_ALL === '1' ||
        process.env.SEED_LEAD_REPLACE_ALL === 'true';

    if (replaceAll) {
        const del = await Lead.updateMany(
            { deleted: { $ne: true } },
            { $set: { deleted: true, updatedDate: new Date() } }
        );
        console.log(`[seed] Soft-deleted ${del.modifiedCount} existing lead(s); inserting ${demos.length} demo rows.`);
        await Lead.insertMany(demos);
        console.log('[seed] Demo leads inserted (full replace).');
    } else {
        const reowned = await Lead.updateMany(
            { deleted: { $ne: true }, leadEmail: { $in: emails } },
            { $set: { createBy } }
        );
        if (reowned.modifiedCount > 0) {
            console.log(
                `[seed] Updated createBy on ${reowned.modifiedCount} demo lead(s) so your account can list them.`
            );
        }
        const existingDocs = await Lead.find({
            deleted: { $ne: true },
            leadEmail: { $in: emails },
        })
            .select('leadEmail')
            .lean();
        const existingEmails = new Set(
            existingDocs.map((d) => d.leadEmail).filter(Boolean)
        );
        const toInsert = demos.filter((d) => d.leadEmail && !existingEmails.has(d.leadEmail));

        if (toInsert.length) {
            await Lead.insertMany(toInsert);
            console.log(
                `[seed] Inserted ${toInsert.length} demo lead(s); ${existingEmails.size} demo email(s) already in DB.`
            );
        } else {
            console.log(`[seed] All ${demos.length} demo leads already exist (by email); nothing to insert.`);
        }
    }

    await mongoose.disconnect();
    console.log('seed:lead finished — restart API so Lead schema paths fully reload if the server was running.');
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
