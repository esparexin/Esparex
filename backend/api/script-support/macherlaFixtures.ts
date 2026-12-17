import { Location } from '@esparex/core';
import { LOCATION_STATUS } from '@esparex/contracts';

interface SeededLocation {
    id: string;
    name: string;
    coordinates: [number, number]; // [lng, lat]
    distanceKmFromMacherla: number;
}

export async function prepareLocations() {
    // 2. Ensure Locations exist with canonical coordinates
    console.log('2. Ensuring canonical locations in MongoDB...');
    const locationDefs = [
        { name: 'Macherla', coordinates: [79.29, 16.48] as [number, number], distanceEst: 0 },
        { name: 'Karampudi', coordinates: [79.74, 16.43] as [number, number], distanceEst: 18 },
        { name: 'Gurazala', coordinates: [79.57, 16.58] as [number, number], distanceEst: 24 },
        { name: 'Narasaraopet', coordinates: [80.05, 16.23] as [number, number], distanceEst: 48 },
        { name: 'Vijayawada', coordinates: [80.64, 16.50] as [number, number], distanceEst: 95 },
    ];

    const locations: Record<string, SeededLocation> = {};

    for (const locDef of locationDefs) {
        let locDoc = await Location.findOne({ name: locDef.name });
        if (!locDoc) {
            locDoc = await Location.create({
                name: locDef.name,
                normalizedName: locDef.name.toLowerCase().trim(),
                level: 'city',
                country: 'India',
                coordinates: {
                    type: 'Point',
                    coordinates: locDef.coordinates,
                },
                isActive: true,
                verificationStatus: LOCATION_STATUS.VERIFIED,
            });
            console.log(`   Created location: ${locDef.name} -> ID: ${String(locDoc._id)}`);
        } else {
            // Ensure coordinates are exact
            locDoc.coordinates = { type: 'Point', coordinates: locDef.coordinates };
            locDoc.isActive = true;
            await locDoc.save();
            console.log(`   Found location: ${locDef.name} -> ID: ${String(locDoc._id)}`);
        }

        locations[locDef.name] = {
            id: String(locDoc._id),
            name: locDef.name,
            coordinates: locDef.coordinates,
            distanceKmFromMacherla: locDef.distanceEst,
        };
    }
    return locations;
}
