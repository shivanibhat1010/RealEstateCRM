/**
 * Lead rows store dynamic keys from CustomField (`name`). Old data or imports may use
 * alternate keys; the list/table uses CustomField `name` as react-table `accessor`.
 * Ensure each alias group shares the same value so cells are not blank.
 */
function normalizeLeadForApi(row) {
    if (!row || typeof row !== 'object') return row;
    const o = { ...row };
    const groups = [
        ['leadName', 'fullName', 'name'],
        ['leadEmail', 'email'],
        ['leadPhone', 'leadPhoneNumber', 'phone'],
        ['leadStatus', 'status'],
        ['leadSource', 'source', 'leadSourceChannel'],
    ];
    for (const keys of groups) {
        let val;
        for (const k of keys) {
            const v = o[k];
            if (v !== undefined && v !== null && String(v).trim() !== '') {
                val = v;
                break;
            }
        }
        if (val === undefined) continue;
        for (const k of keys) {
            if (o[k] === undefined || o[k] === null || String(o[k]).trim() === '') {
                o[k] = val;
            }
        }
    }
    return o;
}

module.exports = { normalizeLeadForApi };
