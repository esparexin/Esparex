const BATCH_SIZE = 500;

const normalizeObjectIdString = (value) => {
  if (!value) return undefined;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (typeof value === 'number') return String(value);
  if (typeof value === 'object' && value.toString) {
    const converted = value.toString();
    if (typeof converted === 'string' && converted !== '[object Object]' && converted.trim().length > 0) {
      return converted.trim();
    }
  }
  return undefined;
};

const normalizeImageHashes = (images, createHash) => {
  if (!Array.isArray(images)) return [];
  return images
    .filter((img) => typeof img === 'string' && img.trim().length > 0)
    .map((img) => img.trim().toLowerCase().replace(/#.*$/, ''))
    .map((normalized) => createHash('sha256').update(normalized).digest('hex'));
};

const buildDuplicateFingerprint = (ad, createHash) => {
  const sellerId = normalizeObjectIdString(ad.sellerId);
  const categoryId = normalizeObjectIdString(ad.categoryId);
  const locationId = normalizeObjectIdString(ad?.location?.locationId);
  if (!sellerId || !categoryId || !locationId) return undefined;

  const brandId = normalizeObjectIdString(ad.brandId) || 'none';
  const modelId = normalizeObjectIdString(ad.modelId) || 'none';
  const basis = [sellerId, categoryId, brandId, modelId, locationId].join('|');

  return createHash('sha256').update(basis).digest('hex');
};

const arrayEquals = (a, b) => {
  if (!Array.isArray(a) || !Array.isArray(b)) return false;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
};

const enqueue = async (ops, collection, op) => {
  ops.push(op);
  if (ops.length >= BATCH_SIZE) {
    await collection.bulkWrite(ops, { ordered: false });
    ops.length = 0;
  }
};

module.exports = { normalizeImageHashes, buildDuplicateFingerprint, arrayEquals, enqueue };
