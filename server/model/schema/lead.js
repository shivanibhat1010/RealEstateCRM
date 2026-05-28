const mongoose = require('mongoose');
const { pickRichestCustomFieldModule } = require('../../utils/customFieldHelpers');

const fetchSchemaFields = async () => {
    const CustomFieldModel = mongoose.model('CustomField');
    const docs = await CustomFieldModel.find({
        moduleName: /^Lead$/i,
        deleted: { $ne: true },
    });
    if (!docs.length) return [];
    const best = pickRichestCustomFieldModule(docs, 'Lead');
    return best ? [best] : [];
};

const leadSchema = new mongoose.Schema({
    // // Lead Information:
    // leadName: String,
    // leadEmail: String,
    // leadPhoneNumber: String,
    // leadAddress: String,
    // // Lead Source and Details:
    // leadSource: String,
    // leadStatus: String,
    // leadSourceDetails: String,
    // leadCampaign: String,
    // leadSourceChannel: String,
    // leadSourceMedium: String,
    // leadSourceCampaign: String,
    // leadSourceReferral: String,
    // // Lead Assignment and Ownership:
    // leadAssignedAgent: String,
    // leadOwner: String,
    // // Lead Dates and Follow - up:
    // leadCreationDate: Date,
    // leadConversionDate: Date,
    // leadFollowUpDate: Date,
    // leadFollowUpStatus: String,
    // // Lead Interaction and Communication:
    // // leadInteractionHistory: [{ leadHistory }],
    // leadNotes: String,
    // leadCommunicationPreferences: String,
    // // Lead Scoring and Nurturing:
    // leadScore: Number,
    // leadNurturingWorkflow: String,
    // leadEngagementLevel: String,
    // leadConversionRate: Number,
    // leadNurturingStage: String,
    // leadNextAction: String,
    deleted: {
        type: Boolean,
        default: false,
    },
    updatedDate: {
        type: Date,
        default: Date.now
    },
    createdDate: {
        type: Date,
    },
    createBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
}, {
    // Custom lead fields are dynamic; allow all DB keys through so list APIs expose leadName, leadEmail, etc.
    strict: false,
});

const backendToMongooseType = {
    String,
    Number,
    Date,
    Boolean,
    RegExp,
};

const initializeLeadSchema = async () => {
    const schemaFieldsData = await fetchSchemaFields();
    schemaFieldsData[0]?.fields?.forEach((item) => {
        if (!item?.name) return;
        const T =
            item.backendType === 'Mixed'
                ? mongoose.Schema.Types.Mixed
                : backendToMongooseType[item.backendType] || mongoose.Schema.Types.Mixed;
        leadSchema.add({ [item.name]: T });
    });
};

const Lead = mongoose.model('Lead', leadSchema, 'Lead');
module.exports = { Lead, initializeLeadSchema };
