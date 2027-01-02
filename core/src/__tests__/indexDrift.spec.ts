import mongoose from 'mongoose';
import { auditIndexDrift } from '../db/indexGovernance';
import { getIndexAuditTargets } from '../db/indexAuditTargets';

it('reports missing constraints and divergent options without synchronizing indexes', async () => {
    const connection = mongoose.createConnection();
    const schema = new mongoose.Schema({ owner: String, date: Date }, { autoCreate: false, autoIndex: false });
    schema.index({ owner: 1 }, { unique: true, name: 'owner_unique' });
    schema.index({ date: 1 }, { expireAfterSeconds: 10, name: 'date_expiry' });
    const model = connection.model('Fixture', schema);
    const list = jest.spyOn(model, 'listIndexes').mockResolvedValue([
        { key: { date: 1 }, name: 'date_idx' },
        { key: { owner: 1, date: 1 }, name: 'history' },
    ]);
    const sync = jest.spyOn(model, 'syncIndexes');
    const targets = getIndexAuditTargets([{ scope: 'user', connection }, { scope: 'admin', connection }]);
    expect(await auditIndexDrift(targets)).toEqual([{ scope: 'user', collection: 'fixtures',
        expected: ['owner_unique', 'date_expiry'], unmatched: ['date_idx', 'history'] }]);
    expect(list).toHaveBeenCalledTimes(1);
    expect(sync).not.toHaveBeenCalled();
    list.mockRejectedValueOnce(new Error('access denied'));
    expect(await auditIndexDrift(targets)).toEqual([{ scope: 'user', collection: 'fixtures', unavailable: true }]);
});
