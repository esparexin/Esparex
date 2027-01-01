import mongoose from 'mongoose';
import { getUserConnection, getAdminConnection } from '../config/db';
import { resetConnectionCaches } from '../config/db/cache';

it('keeps registered model bindings on both connections through bootstrap retry', async () => {
    const user = getUserConnection();
    const admin = getAdminConnection();
    const listing = user.model('TestListing', new mongoose.Schema({}));
    const log = admin.model('TestLog', new mongoose.Schema({}));
    await resetConnectionCaches(false);
    expect(getUserConnection()).toBe(listing.db);
    expect(getAdminConnection()).toBe(log.db);
});
