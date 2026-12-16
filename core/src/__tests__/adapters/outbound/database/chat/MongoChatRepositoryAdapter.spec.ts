import { Types } from 'mongoose';
import { MongoChatRepositoryAdapter } from '@esparex/core/adapters/outbound/database/chat/MongoChatRepositoryAdapter';
import { Conversation } from '@esparex/core/models/Conversation';

it('keeps the internal conversation ID on creation while public JSON uses id', async () => {
    const input = {
        adId: new Types.ObjectId().toHexString(),
        buyerId: new Types.ObjectId().toHexString(),
        sellerId: new Types.ObjectId().toHexString(),
    };
    const insert = jest.spyOn(Conversation.collection, 'insertOne').mockImplementation(async row => ({
        acknowledged: true, insertedId: row._id ?? new Types.ObjectId(),
    }));
    try {
        const created = await new MongoChatRepositoryAdapter().createConversation(input);
        expect(created._id).toBeInstanceOf(Types.ObjectId);
        expect(created._id).toEqual(insert.mock.calls[0][0]._id);
        const document = Conversation.hydrate(created);
        expect(document.toJSON()).toMatchObject({ id: String(document._id) });
        expect(document.toJSON()).not.toHaveProperty('_id');
    } finally {
        insert.mockRestore();
    }
});
