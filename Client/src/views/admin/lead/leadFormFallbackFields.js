/**
 * Extra Lead fields merged into Add/Edit when admin CustomField config is empty or minimal.
 * Keeps field `name`s aligned with server seed (`seedDemo.js` leadDemoPayload).
 */
const emptyV = () => [
    { require: false, message: '' },
    { min: false, value: '', message: '' },
    { max: false, value: '', message: '' },
    { match: false, value: '', message: '' },
    { types: false, formikType: '', message: '' },
];

const FALLBACK_LEAD_FIELDS = [
    {
        name: 'leadPhone',
        label: 'Phone',
        type: 'tel',
        backendType: 'String',
        fixed: false,
        delete: false,
        isTableField: true,
        belongsTo: null,
        options: [],
        validation: emptyV(),
    },
    {
        name: 'leadStatus',
        label: 'Status',
        type: 'select',
        backendType: 'String',
        fixed: false,
        delete: false,
        isTableField: true,
        belongsTo: null,
        options: [
            { name: 'New', value: 'new' },
            { name: 'Contacted', value: 'contacted' },
            { name: 'Qualified', value: 'qualified' },
            { name: 'Lost', value: 'lost' },
        ],
        validation: emptyV(),
    },
    {
        name: 'leadSource',
        label: 'Source / channel',
        type: 'text',
        backendType: 'String',
        fixed: false,
        delete: false,
        isTableField: true,
        belongsTo: null,
        options: [],
        validation: emptyV(),
    },
    {
        name: 'budgetMax',
        label: 'Budget (max)',
        type: 'range',
        backendType: 'Number',
        fixed: false,
        delete: false,
        isTableField: false,
        belongsTo: null,
        options: [],
        validation: [
            { require: false, message: '' },
            { min: true, value: 50000, message: '' },
            { max: true, value: 2000000, message: '' },
            { match: false, value: '', message: '' },
            { types: true, formikType: 'number', message: 'Enter a number' },
        ],
    },
    {
        name: 'nextFollowUp',
        label: 'Next follow-up',
        type: 'date',
        backendType: 'Date',
        fixed: false,
        delete: false,
        isTableField: false,
        belongsTo: null,
        options: [],
        validation: [
            { require: false, message: '' },
            { min: false, value: '', message: '' },
            { max: false, value: '', message: '' },
            { match: false, value: '', message: '' },
            { types: true, formikType: 'date', message: 'Invalid date' },
        ],
    },
    {
        name: 'leadNotes',
        label: 'Notes',
        type: 'textarea',
        backendType: 'String',
        fixed: false,
        delete: false,
        isTableField: false,
        belongsTo: null,
        options: [],
        validation: emptyV(),
    },
];

export function mergeLeadModuleDataWithFallbacks(leadData) {
    const base = leadData && typeof leadData === 'object' ? { ...leadData } : {};
    const fields = [...(base.fields || [])];
    const seen = new Set(fields.map((f) => f?.name).filter(Boolean));
    for (const f of FALLBACK_LEAD_FIELDS) {
        if (!seen.has(f.name)) {
            fields.push({ ...f });
            seen.add(f.name);
        }
    }
    return {
        ...base,
        fields,
        headings: base.headings || [],
    };
}
