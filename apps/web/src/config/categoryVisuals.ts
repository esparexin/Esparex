import {
    Drone,
    Smartphone,
    Car,
    Home,
    Sofa,
    Laptop,
    Bike,
    Shirt,
    Gamepad2,
    Package,
    Store,
    Wrench,
    PawPrint,
    GraduationCap,
    Tablet,
    Camera,
    HardDrive,
    Watch,
    Tv,
    LucideIcon
} from "@esparex/ui";

export interface CategoryVisual {
    icon: LucideIcon;
    color: string;
    bg: string;
}

const DEFAULT_CATEGORY_VISUAL: CategoryVisual = {
    icon: Package,
    color: "text-foreground-tertiary",
    bg: "bg-muted"
};

const CATEGORY_VISUALS: Record<string, CategoryVisual> = {
    mobiles: { icon: Smartphone, color: "text-link", bg: "bg-primary/10" },
    "mobile-phones": { icon: Smartphone, color: "text-link", bg: "bg-primary/10" },
    smartphone: { icon: Smartphone, color: "text-link", bg: "bg-primary/10" },

    vehicles: { icon: Car, color: "text-destructive", bg: "bg-destructive/10" },
    cars: { icon: Car, color: "text-destructive", bg: "bg-destructive/10" },
    car: { icon: Car, color: "text-destructive", bg: "bg-destructive/10" },

    property: { icon: Home, color: "text-primary", bg: "bg-primary/10" },
    properties: { icon: Home, color: "text-primary", bg: "bg-primary/10" },
    home: { icon: Home, color: "text-primary", bg: "bg-primary/10" },

    electronics: { icon: Laptop, color: "text-primary", bg: "bg-primary/10" },
    electronic: { icon: Laptop, color: "text-primary", bg: "bg-primary/10" },

    furniture: { icon: Sofa, color: "text-warning", bg: "bg-warning/10" },
    sofa: { icon: Sofa, color: "text-warning", bg: "bg-warning/10" },

    bikes: { icon: Bike, color: "text-info", bg: "bg-info/10" },
    bike: { icon: Bike, color: "text-info", bg: "bg-info/10" },
    motorcycles: { icon: Bike, color: "text-info", bg: "bg-info/10" },

    fashion: { icon: Shirt, color: "text-destructive", bg: "bg-destructive/10" },
    clothing: { icon: Shirt, color: "text-destructive", bg: "bg-destructive/10" },
    shirt: { icon: Shirt, color: "text-destructive", bg: "bg-destructive/10" },

    hobbies: { icon: Gamepad2, color: "text-success", bg: "bg-success/10" },
    gaming: { icon: Gamepad2, color: "text-success", bg: "bg-success/10" },
    consoles: { icon: Gamepad2, color: "text-success", bg: "bg-success/10" },
    gamepad: { icon: Gamepad2, color: "text-success", bg: "bg-success/10" },

    jobs: { icon: Store, color: "text-foreground-tertiary", bg: "bg-muted" },
    services: { icon: Wrench, color: "text-warning", bg: "bg-warning/10" },

    pets: { icon: PawPrint, color: "text-destructive", bg: "bg-destructive/10" },
    pet: { icon: PawPrint, color: "text-destructive", bg: "bg-destructive/10" },

    education: { icon: GraduationCap, color: "text-info", bg: "bg-info/10" },

    tablets: { icon: Tablet, color: "text-primary", bg: "bg-primary/10" },
    tablet: { icon: Tablet, color: "text-primary", bg: "bg-primary/10" },

    accessories: { icon: Watch, color: "text-success", bg: "bg-success/10" },
    watch: { icon: Watch, color: "text-success", bg: "bg-success/10" },
    smartwatch: { icon: Watch, color: "text-success", bg: "bg-success/10" },

    components: { icon: HardDrive, color: "text-foreground-tertiary", bg: "bg-muted" },
    cameras: { icon: Camera, color: "text-warning", bg: "bg-warning/10" },

    "spare-parts": { icon: Wrench, color: "text-warning", bg: "bg-warning/10" },
    laptops: { icon: Laptop, color: "text-link-dark", bg: "bg-primary/10" },
    laptop: { icon: Laptop, color: "text-link-dark", bg: "bg-primary/10" },

    "led-tv": { icon: Tv, color: "text-destructive", bg: "bg-destructive/10" },
    "led-tvs": { icon: Tv, color: "text-destructive", bg: "bg-destructive/10" },
    monitor: { icon: Tv, color: "text-destructive", bg: "bg-destructive/10" },
    tv: { icon: Tv, color: "text-destructive", bg: "bg-destructive/10" },
    drones: { icon: Drone, color: "text-info", bg: "bg-info/10" },
    drone: { icon: Drone, color: "text-info", bg: "bg-info/10" },
};

export function getCategoryVisual(slugOrName?: string): CategoryVisual {
    const key = slugOrName?.toLowerCase();
    return CATEGORY_VISUALS[key || ""] || DEFAULT_CATEGORY_VISUAL;
}
