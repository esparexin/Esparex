const stable = (value) => JSON.stringify(value, Object.keys(value).sort());
const sameKeyPattern = (a, b) => stable(a) === stable(b);

const buildExistingIndexMap = (indexes) => {
    const byName = new Map();
    const byKey = new Map();
    for (const idx of indexes) {
        byName.set(idx.name, idx);
        byKey.set(stable(idx.key), idx);
    }
    return { byName, byKey };
};

const collectionExists = async (db, name) => {
    const found = await db.listCollections({ name }, { nameOnly: true }).toArray();
    return found.length > 0;
};

const uniqueCollisionAudit = async (db, required) => {
    const fieldNames = Object.keys(required.keys);
    const unwindStages = fieldNames
        .filter((field) => field.endsWith('Ids'))
        .map((field) => ({
            $unwind: {
                path: `$${field}`,
                preserveNullAndEmptyArrays: true,
            },
        }));
    const groupId = Object.fromEntries(fieldNames.map((field) => [field, `$${field}`]));
    const rows = await db.collection(required.collection).aggregate([
        ...unwindStages,
        {
            $group: {
                _id: groupId,
                count: { $sum: 1 },
                ids: { $push: '$_id' },
            },
        },
        { $match: { count: { $gt: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 50 },
        {
            $project: {
                _id: 0,
                key: '$_id',
                count: 1,
                ids: { $slice: ['$ids', 10] },
            },
        },
    ]).toArray();

    return rows.map((row) => ({
        indexName: required.name,
        key: row.key,
        count: row.count,
        ids: row.ids.map((id) => String(id)),
    }));
};

const auditCollection = async (db, collectionName, requiredDefs) => {
    const exists = await collectionExists(db, collectionName);
    if (!exists) {
        return {
            collectionName,
            missingCollection: true,
            findings: requiredDefs.map((required) => ({ type: 'missing-collection', required })),
            duplicateIndexes: [],
            allIndexes: [],
        };
    }
    const indexes = await db.collection(collectionName).indexes();
    const { byName, byKey } = buildExistingIndexMap(indexes);

    const findings = [];
    for (const required of requiredDefs) {
        const existingByName = byName.get(required.name);
        const existingByKey = byKey.get(stable(required.keys));
        if (!existingByName && !existingByKey) {
            findings.push({ type: 'missing', required });
            continue;
        }
        const existing = existingByName || existingByKey;
        const uniqueMatch = Boolean(existing.unique) === Boolean(required.options.unique);
        if (!sameKeyPattern(existing.key, required.keys) || !uniqueMatch) {
            findings.push({
                type: 'drift',
                required,
                existing: { name: existing.name, key: existing.key, unique: Boolean(existing.unique) },
            });
            continue;
        }
        if (existing.name !== required.name) {
            findings.push({
                type: 'stale-name',
                required,
                existing: { name: existing.name, key: existing.key },
            });
            continue;
        }
        findings.push({ type: 'ok', required, existing: { name: existing.name } });
    }

    const duplicates = new Map();
    for (const idx of indexes) {
        const keySignature = stable(idx.key);
        if (!duplicates.has(keySignature)) duplicates.set(keySignature, []);
        duplicates.get(keySignature).push(idx.name);
    }
    const duplicateIndexes = Array.from(duplicates.entries())
        .filter(([, names]) => names.length > 1)
        .map(([key, names]) => ({ key, names }));

    return { collectionName, findings, duplicateIndexes, allIndexes: indexes };
};

module.exports = { auditCollection, collectionExists, uniqueCollisionAudit };
