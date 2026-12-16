"use client";
import { Edit, MapPin, Trash2 } from "@esparex/ui";
import { type Location } from "@/types/location";
import { CatalogActionsRow, CatalogActionIconButton, CatalogActiveToggleButton, CatalogEntityCell } from "@/components/catalog/primitives";
import { type LocationFormData } from "./components/LocationFormFields";
import { useLocationDirectory } from './useLocationDirectory';

export function renderLocationColumns(locationDirectoryState: ReturnType<typeof useLocationDirectory>): NonNullable<import('@/components/catalog/CatalogPageTemplate').CatalogPageTemplateProps<Location, LocationFormData>['generateColumns']> {
    const { setDeletingLocation, handleToggleStatus } = locationDirectoryState;
    return (
        (openEditModal) => [
                    {
                        header: "Location",
                        cell: (location) => (
                            <CatalogEntityCell
                                icon={<MapPin size={20} />}
                                iconClassName="rounded-full bg-primary-subtle text-primary"
                                title={location.name || location.city}
                                subtitle={`${location.state || "Unknown State"}, ${location.country}`}
                            />
                        ),
                    },
                    {
                        header: "Level",
                        cell: (location) => (
                            <span className="px-2 py-0.5 rounded text-tiny font-bold uppercase tracking-wider bg-muted text-foreground-secondary">
                                {location.level}
                            </span>
                        ),
                    },
                    {
                        header: "Stats",
                        cell: (location) => (
                            <div className="text-caption space-y-0.5">
                                <div className="text-foreground-secondary">
           <span className="font-bold">{location.adsCount || 0}</span> Ads
                                </div>
                                <div className="text-foreground-subtle">{location.usersCount || 0} Users</div>
                            </div>
                        ),
                    },
                    {
                        header: "Status",
                        cell: (location) => (
                            <CatalogActiveToggleButton
                                isActive={location.isActive}
                                onClick={() => void handleToggleStatus(location.id)}
                            />
                        ),
                    },
                    {
                        header: "Actions",
                        className: "text-right",
                        cell: (location) => (
                            <CatalogActionsRow>
                                <CatalogActionIconButton
           onClick={() => openEditModal(location)}
           className="p-1.5 text-foreground-subtle hover:text-primary hover:bg-primary/5 rounded-lg transition-all"
           title="Edit"
           icon={<Edit size={18} />}
                                />
                                <CatalogActionIconButton
           onClick={() => setDeletingLocation(location)}
           className="p-1.5 text-foreground-subtle hover:text-destructive hover:bg-destructive/10 rounded-lg transition-all"
           title="Delete"
           icon={<Trash2 size={18} />}
                                />
                            </CatalogActionsRow>
                        ),
                    },
                ]
    );
}
