import { seedDevices } from '../domains/catalog/application/services/DeviceSeed';
import { CatalogImportService } from '../domains/catalog/application/services/CatalogImportService';
import { LocationImportService } from '../domains/location/application/LocationImportService';

export const bulkImportService = {
    importCategories: CatalogImportService.importCategories,
    importBrands: CatalogImportService.importBrands,
    importModels: CatalogImportService.importModels,
    seedDevices,
    importLocations: LocationImportService.importLocations,
};
