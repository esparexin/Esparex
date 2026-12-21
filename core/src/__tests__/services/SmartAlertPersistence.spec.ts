import { Types } from 'mongoose';
import { AdminSmartAlertsEnvelopeSchema, SmartAlertCreateSchema, SmartAlertRecordSchema, SmartAlertUpdateSchema } from '@esparex/contracts';
import SmartAlert from '../../models/SmartAlert';
import { adminAlertRecord } from '../../domains/notifications/application/SmartAlertMatchUtils';
import { serializeDoc } from '../../utils/serialize';

describe('Smart Alert persistence across user and admin reads', () => {
    it('keeps schedule, catalog labels and location identity through create and edit', () => {
        const criteria = {
            category: 'Phones', brand: 'Acme', model: 'Mini', minPrice: 0,
            location: 'Mumbai', state: 'Maharashtra', locationId: new Types.ObjectId().toHexString(),
        };
        const input = SmartAlertCreateSchema.parse({
            name: 'Nearby phones', frequency: 'daily', criteria,
            coordinates: { type: 'Point', coordinates: [72.88, 19.07] },
        });
        const alert = new SmartAlert({ ...input, userId: new Types.ObjectId() });
        const created = SmartAlertRecordSchema.parse(serializeDoc(alert.toObject()));
        expect(created).toMatchObject(input);

        const edit = SmartAlertUpdateSchema.parse({ criteria: { ...criteria, maxPrice: 500 } });
        alert.set(JSON.parse(JSON.stringify(edit)));
        const stored = alert.toObject();
        const user = SmartAlertRecordSchema.parse(serializeDoc(stored));
        expect(user).toMatchObject({ ...input, criteria: edit.criteria, id: created.id });
        const admin = AdminSmartAlertsEnvelopeSchema.shape.data.shape.items.element.parse(
            serializeDoc(adminAlertRecord(stored))
        );
        expect(admin).toMatchObject({ id: user.id, frequency: user.frequency, criteria: user.criteria });
    });

    it('does not invent missing schedule or catalog fields on older records', () => {
        const stored = SmartAlert.hydrate({ _id: new Types.ObjectId(), criteria: { minPrice: 0 } });
        const alert = SmartAlertRecordSchema.parse(serializeDoc(stored.toObject()));
        expect(alert.frequency).toBeUndefined();
        expect(alert.criteria).toEqual({ minPrice: 0 });
    });
});
