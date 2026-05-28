/**
 * Helpers for CustomField docs (handles duplicate module rows with different casing, e.g. lead vs Lead).
 */
function effectiveFieldCount(doc) {
    return (doc.fields || []).filter((f) => f && typeof f.name === 'string' && f.name.trim()).length;
}

/**
 * Pick the document that should represent this module in API + schema init.
 */
function pickRichestCustomFieldModule(docs, canonicalName) {
    if (!docs?.length) return null;
    const canon = canonicalName ? String(canonicalName).trim() : '';
    return [...docs].sort((a, b) => {
        const ca = effectiveFieldCount(a) * 10000 + (a.headings?.length || 0) * 100;
        const cb = effectiveFieldCount(b) * 10000 + (b.headings?.length || 0) * 100;
        if (cb !== ca) return cb - ca;
        if (canon) {
            const ea = a.moduleName === canon ? 1 : 0;
            const eb = b.moduleName === canon ? 1 : 0;
            if (eb !== ea) return eb - ea;
        }
        return (a.no ?? 9999) - (b.no ?? 9999);
    })[0];
}

module.exports = { effectiveFieldCount, pickRichestCustomFieldModule };
