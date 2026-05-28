/**
 * MongoDB $addFields fragments for list/detail labels.
 * Manual contacts often only have companyName + jobTitle; $concat(title,first,last) yields null/empty.
 */

function contactDisplayNameExpr(contactPath) {
    const p = (field) => ({ $ifNull: [`${contactPath}.${field}`, ''] });
    return {
        $let: {
            vars: {
                parts: {
                    $trim: {
                        input: {
                            $concat: [p('title'), ' ', p('firstName'), ' ', p('lastName')],
                        },
                    },
                },
            },
            in: {
                $cond: [
                    { $gt: [{ $strLenCP: '$$parts' }, 0] },
                    '$$parts',
                    {
                        $ifNull: [
                            `${contactPath}.companyName`,
                            { $ifNull: [`${contactPath}.email`, 'Contact'] },
                        ],
                    },
                ],
            },
        },
    };
}

function leadDisplayNameExpr(leadPath) {
    return {
        $let: {
            vars: {
                ln: { $ifNull: [`${leadPath}.leadName`, ''] },
                le: { $ifNull: [`${leadPath}.leadEmail`, ''] },
            },
            in: {
                $cond: [
                    { $gt: [{ $strLenCP: '$$ln' }, 0] },
                    '$$ln',
                    {
                        $cond: [
                            { $gt: [{ $strLenCP: '$$le' }, 0] },
                            '$$le',
                            'Lead',
                        ],
                    },
                ],
            },
        },
    };
}

/** @param {string} ifContactField e.g. '$contact' or '$createByRef' */
function contactOrLeadDisplayName(ifContactField, contactPath, leadPath) {
    return {
        $cond: {
            if: ifContactField,
            then: contactDisplayNameExpr(contactPath),
            else: leadDisplayNameExpr(leadPath),
        },
    };
}

module.exports = {
    contactDisplayNameExpr,
    leadDisplayNameExpr,
    contactOrLeadDisplayName,
};
