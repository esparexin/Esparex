import LocationEvent, { type ILocationEvent } from '../../../../models/LocationEvent';
import type { LocationEventRepositoryPort } from '../../../../domains/location/ports/LocationEventRepositoryPort';

export class MongoLocationEventRepositoryAdapter implements LocationEventRepositoryPort {
    public async createLocationEvent(payload: Partial<ILocationEvent>): Promise<ILocationEvent> {
        return LocationEvent.create(payload) as Promise<ILocationEvent>;
    }
}
