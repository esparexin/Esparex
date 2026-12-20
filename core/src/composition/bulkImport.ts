import { CatalogImportService } from '../domains/catalog/application/services/CatalogImportService';
import { LocationImportService } from '../services/location/LocationImportService';

export const bulkImportService = {
    importCategories: CatalogImportService.importCategories,
    importBrands: CatalogImportService.importBrands,
    importModels: CatalogImportService.importModels,
    seedDevices: CatalogImportService.seedDevices,
    importLocations: LocationImportService.importLocations,
};
