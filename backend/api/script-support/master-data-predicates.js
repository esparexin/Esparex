const normalizeId = (value) => {
    if (!value) return null;
    if (typeof value === 'string') return value;
    if (typeof value === 'object' && typeof value.toString === 'function') return value.toString();
    return null;
};

const isActiveCategory = (category) => {
    if (!category) return false;
    const status = category.status;
    if (status && !['active', 'live'].includes(status)) return false;
    return category.isActive === true;
};

const isActiveBrand = (brand) => {
    if (!brand) return false;
    const status = brand.status;
    if (status && !['active', 'live'].includes(status)) return false;
    return brand.isActive === true;
};

const isActiveModel = (model) => {
    if (!model) return false;
    const status = model.status;
    if (status && !['active', 'live'].includes(status)) return false;
    return model.isActive === true;
};

module.exports = { normalizeId, isActiveCategory, isActiveBrand, isActiveModel };
