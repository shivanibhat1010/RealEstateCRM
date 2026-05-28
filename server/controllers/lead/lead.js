const mongoose = require('mongoose');
const { Lead } = require('../../model/schema/lead')
const { normalizeLeadForApi } = require('../../utils/leadPayloadNormalize');
const User = require('../../model/schema/user');
const EmailHistory = require('../../model/schema/email');
const PhoneCall = require('../../model/schema/phoneCall');
const Task = require('../../model/schema/task')
const MeetingHistory = require('../../model/schema/meeting')
const DocumentSchema = require('../../model/schema/document')
const { contactOrLeadDisplayName } = require('../../utils/aggregateContactLeadDisplayName')

const index = async (req, res) => {
    try {
        const requestingUser = await User.findById(req.user.userId).lean();
        if (!requestingUser) {
            return res.status(401).json({ message: 'User not found' });
        }
        const query = { ...req.query };
        query.deleted = false;

        if (requestingUser.role === 'agent') {
            delete query.assignedTo;
            delete query.createBy;
            const agentId = new mongoose.Types.ObjectId(requestingUser._id);
            query.$or = [{ assignedTo: agentId }, { createBy: agentId }];
        } else if (requestingUser.role !== 'superAdmin') {
            query.createBy = new mongoose.Types.ObjectId(requestingUser._id);
            delete query.assignedTo;
        }

        if (query.assignedTo && mongoose.Types.ObjectId.isValid(query.assignedTo)) {
            query.assignedTo = new mongoose.Types.ObjectId(query.assignedTo);
        }
        if (query.createBy && mongoose.Types.ObjectId.isValid(query.createBy)) {
            query.createBy = new mongoose.Types.ObjectId(query.createBy);
        }

        let allData = await Lead.find(query).populate({
            path: 'createBy',
            match: { deleted: false }
        }).populate({
            path: 'assignedTo',
            match: { deleted: false },
            select: 'firstName lastName username'
        }).lean().exec()

        const result = allData
            .filter((item) => item.createBy !== null)
            .map((item) => normalizeLeadForApi(item));
        res.send(result)
    } catch (err) {
        console.error('Lead index failed:', err);
        res.status(400).json({ error: 'Failed to load leads' });
    }
}

const addMany = async (req, res) => {
    try {
        const data = req.body;
        const insertedLead = await Lead.insertMany(data);

        res.status(200).json(insertedLead);
    } catch (err) {
        console.error('Failed to create Lead :', err);
        res.status(400).json({ error: 'Failed to create Lead' });
    }
};

const changeStatus = async (req, res) => {
    try {
        const requestingUser = await User.findById(req.user.userId).lean();
        const existing = await Lead.findById(req.params.id);
        if (!existing) return res.status(404).json({ success: false, message: 'Lead not found' });
        if (requestingUser?.role === 'agent' && existing.assignedTo?.toString() !== requestingUser._id.toString()) {
            return res.status(403).json({ success: false, message: 'You can only update leads assigned to you.' });
        }

        const { leadStatus } = req.body;
        let result = await Lead.findOneAndUpdate(
            { _id: req.params.id },
            { $set: { leadStatus: leadStatus } },
            { new: true }
        );

        if (!result) {
            return res.status(404).json({ success: false, message: 'Lead not found' });
        }

        return res.status(200).json({ message: "Status Change Successfully", result });
    } catch (err) {
        console.error('Failed to change status:', err);
        return res.status(400).json({ error: 'Failed to change status : ', err });
    }
}

const add = async (req, res) => {
    try {
        req.body.createdDate = new Date();
        const user = new Lead(req.body);
        await user.save();
        res.status(200).json(user);
    } catch (err) {
        console.error('Failed to create Lead:', err);
        res.status(400).json({ error: 'Failed to create Lead' });
    }
}

const edit = async (req, res) => {
    try {
        const requestingUser = await User.findById(req.user.userId).lean();
        const existing = await Lead.findById(req.params.id);
        if (!existing) return res.status(404).json({ message: 'Lead not found' });
        if (requestingUser?.role === 'agent' && existing.assignedTo?.toString() !== requestingUser._id.toString()) {
            return res.status(403).json({ message: 'You can only edit leads assigned to you.' });
        }

        let result = await Lead.updateOne(
            { _id: req.params.id },
            { $set: req.body }
        );
        res.status(200).json(result);
    } catch (err) {
        console.error('Failed to Update Lead:', err);
        res.status(400).json({ error: 'Failed to Update Lead' });
    }
}

const view = async (req, res) => {
    let lead = await Lead.findOne({ _id: req.params.id, deleted: false })
    if (!lead) return res.status(404).json({ message: "no Data Found." })

    const requestingUser = await User.findById(req.user.userId).lean();
    if (requestingUser?.role === 'agent') {
        const assignedId = lead.assignedTo && lead.assignedTo.toString();
        if (!assignedId || assignedId !== requestingUser._id.toString()) {
            return res.status(403).json({ message: 'You can only view leads assigned to you.' });
        }
    }

    let query = req.query
    if (query.sender) {
        query.sender = new mongoose.Types.ObjectId(query.sender);
    }
    query.createByLead = req.params.id

    let Email = await EmailHistory.aggregate([
        { $match: { createByLead: lead._id } },
        {
            $lookup: {
                from: 'Lead', // Assuming this is the collection name for 'leads'
                localField: 'createByLead',
                foreignField: '_id',
                as: 'createByrefLead'
            }
        },
        {
            $lookup: {
                from: 'Contact',
                localField: 'createBy',
                foreignField: '_id',
                as: 'createByRef'
            }
        },
        {
            $lookup: {
                from: 'User',
                localField: 'sender',
                foreignField: '_id',
                as: 'users'
            }
        },
        { $unwind: { path: '$users', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$createByRef', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$createByrefLead', preserveNullAndEmptyArrays: true } },
        { $match: { 'users.deleted': false } },
        {
            $addFields: {
                senderName: { $concat: ['$users.firstName', ' ', '$users.lastName'] },
                deleted: {
                    $cond: [
                        { $eq: ['$createByRef.deleted', false] },
                        '$createByRef.deleted',
                        { $ifNull: ['$createByrefLead.deleted', false] }
                    ]
                },
                createByName: contactOrLeadDisplayName('$createByRef', '$createByRef', '$createByrefLead'),
            }
        },
        {
            $project: {
                createByRef: 0,
                createByrefLead: 0,
                users: 0
            }
        },
    ])

    let phoneCall = await PhoneCall.aggregate([
        { $match: { createByLead: lead._id } },
        {
            $lookup: {
                from: 'Lead', // Assuming this is the collection name for 'leads'
                localField: 'createByLead',
                foreignField: '_id',
                as: 'createByrefLead'
            }
        },

        {
            $lookup: {
                from: 'User',
                localField: 'sender',
                foreignField: '_id',
                as: 'users'
            }
        },
        { $unwind: { path: '$users', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$createByrefLead', preserveNullAndEmptyArrays: true } },
        { $match: { 'users.deleted': false } },
        {
            $addFields: {
                senderName: { $concat: ['$users.firstName', ' ', '$users.lastName'] },
                deleted: '$createByrefLead.deleted',
                createByName: '$createByrefLead.leadName',
            }
        },
        { $project: { createByrefLead: 0, users: 0 } },
    ])

    let task = await Task.aggregate([
        { $match: { assignmentToLead: lead._id } },
        {
            $lookup: {
                from: 'Lead',
                localField: 'assignmentToLead',
                foreignField: '_id',
                as: 'lead'
            }
        },
        {
            $lookup: {
                from: 'User',
                localField: 'createBy',
                foreignField: '_id',
                as: 'users'
            }
        },
        { $unwind: { path: '$lead', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$users', preserveNullAndEmptyArrays: true } },
        {
            $addFields: {
                // assignmentToName: lead.leadName, 
                assignmentToName: '$lead.leadName',
                createByName: '$users.username',
            }
        },
        { $project: { lead: 0, users: 0 } },
    ])

    let meeting = await MeetingHistory.aggregate([
        {
            $match: {
                $expr: {
                    $and: [
                        { $in: [lead._id, '$attendesLead'] },
                    ]
                }
            }
        },
        {
            $lookup: {
                from: 'Lead',
                localField: 'assignmentToLead',
                foreignField: '_id',
                as: 'lead'
            }
        },
        {
            $lookup: {
                from: 'User',
                localField: 'createdBy',
                foreignField: '_id',
                as: 'users'
            }
        },
        { $unwind: { path: '$users', preserveNullAndEmptyArrays: true } },
        {
            $addFields: {
                attendesArray: '$lead.leadEmail',
                createdByName: '$users.username',
            }
        },
        {
            $project: {
                users: 0
            }
        }
    ]);
    const Document = await DocumentSchema.aggregate([
        { $unwind: '$file' },
        { $match: { 'file.deleted': false, 'file.linkLead': lead._id } },
        {
            $lookup: {
                from: 'User', // Replace 'users' with the actual name of your users collection
                localField: 'createBy',
                foreignField: '_id', // Assuming the 'createBy' field in DocumentSchema corresponds to '_id' in the 'users' collection
                as: 'creatorInfo'
            }
        },
        { $unwind: { path: '$creatorInfo', preserveNullAndEmptyArrays: true } },
        { $match: { 'creatorInfo.deleted': false } },
        {
            $group: {
                _id: '$_id',  // Group by the document _id (folder's _id)
                folderName: { $first: '$folderName' }, // Get the folderName (assuming it's the same for all files in the folder)
                createByName: { $first: { $concat: ['$creatorInfo.firstName', ' ', '$creatorInfo.lastName'] } },
                files: { $push: '$file' }, // Push the matching files back into an array
            }
        },
        { $project: { creatorInfo: 0 } },
    ]);

    res.status(200).json({ lead, Email, phoneCall, task, meeting, Document })
}

const deleteData = async (req, res) => {
    try {
        const requestingUser = await User.findById(req.user.userId).lean();
        const existing = await Lead.findById(req.params.id);
        if (!existing) return res.status(404).json({ message: 'Lead not found' });
        if (requestingUser?.role === 'agent' && existing.assignedTo?.toString() !== requestingUser._id.toString()) {
            return res.status(403).json({ message: 'You can only delete leads assigned to you.' });
        }

        const lead = await Lead.findByIdAndUpdate(req.params.id, { deleted: true });
        res.status(200).json({ message: "done", lead })
    } catch (err) {
        res.status(404).json({ message: "error", err })
    }
}

const deleteMany = async (req, res) => {
    try {
        const requestingUser = await User.findById(req.user.userId).lean();
        if (requestingUser?.role === 'agent') {
            const allowed = await Lead.find({
                _id: { $in: req.body },
                assignedTo: requestingUser._id,
                deleted: false
            }).distinct('_id');
            if (allowed.length !== req.body.length) {
                return res.status(403).json({ message: 'You can only delete leads assigned to you.' });
            }
        }

        const lead = await Lead.updateMany({ _id: { $in: req.body } }, { $set: { deleted: true } });
        res.status(200).json({ message: "done", lead })
    } catch (err) {
        res.status(404).json({ message: "error", err })
    }
}


module.exports = { index, add, addMany, view, edit, deleteData, deleteMany, changeStatus }