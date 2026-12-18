import { getAds } from '@esparex/core';

export async function verifyProximity(locationId: string) {
    // =====================================================================
    // TEST CASE 1: Query GET /listings with locationId = Macherla (0 local ads)
    // =====================================================================
    console.log('\n----------------------------------------------------------------------');
    console.log('🧪 TEST CASE 1: Query GET /listings with locationId = Macherla (0 local ads)');
    console.log('----------------------------------------------------------------------');

    const listingsResult1 = await getAds(
        { locationId },
        { page: 1, limit: 20 },
        { enforcePublicVisibility: true }
    );

    console.log(`\nResults returned: ${listingsResult1.data.length}`);
    console.log(`Effective Radius: ${listingsResult1.meta?.effectiveRadiusKm} km`);
    console.log(`Location Hierarchy Level: ${listingsResult1.meta?.locationHierarchyLevel || 'L1 (Geo/Proximity)'}`);

    const proximityAds1: Array<Record<string, unknown>> = [];
    const fallbackAds1: Array<Record<string, unknown>> = [];

    console.log('\nAd Listings received:');
    listingsResult1.data.forEach((ad, i) => {
        const distance = (ad as Record<string, unknown>).distanceKm ?? (ad as Record<string, unknown>).distance;
        const rankScore = (ad as Record<string, unknown>).rankScore;
        const isProximity = distance !== undefined && distance !== null;
        if (isProximity) proximityAds1.push(ad as Record<string, unknown>);
        else fallbackAds1.push(ad as Record<string, unknown>);

        const tierLabel = isProximity ? `[Proximity: ${Number(distance).toFixed(1)} km]` : '[Fallback: State/National]';
        console.log(`   [${i + 1}] "${ad.title}" | Loc: ${(ad.location as Record<string, unknown>)?.name} | ${tierLabel} | Rank: ${rankScore ?? 'N/A'}`);
    });

    const proximityTitles1 = proximityAds1.map(d => String(d.title));
    const hasKarampudiInProximity = proximityTitles1.some(t => t.includes('Karampudi'));
    const hasGurazalaInProximity = proximityTitles1.some(t => t.includes('Gurazala'));
    const hasVijayawadaInProximity = proximityTitles1.some(t => t.includes('Vijayawada'));

    console.log('\nAssertions:');
    console.log(`   - Karampudi (within 50km) returned in $geoNear proximity tier: ${hasKarampudiInProximity ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`   - Gurazala (within 50km) returned in $geoNear proximity tier: ${hasGurazalaInProximity ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`   - Vijayawada (95km) EXCLUDED from $geoNear proximity tier: ${!hasVijayawadaInProximity ? '✅ PASS (Correctly excluded from proximity)' : '❌ FAIL'}`);
    console.log(`   - Fallback tier expanded because total proximity results (${proximityAds1.length}) < 10: ${fallbackAds1.length > 0 ? '✅ PASS' : '❌ FAIL'}`);
}
