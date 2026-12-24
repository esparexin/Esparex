import { useState, useEffect } from 'react';
import {
  CatalogDependentsService as catalog,
  type CatalogBrand,
  type CatalogModel,
  type CatalogSparePart,
} from '../../application/CatalogDependentsService';

export type { CatalogBrand, CatalogModel, CatalogSparePart };

interface Options {
  categoryId: string;
  brands: CatalogBrand[];
  spareParts: CatalogSparePart[];
  sizes: string[];
}

export const useCategoryDependents = (categoryId?: string, brandId?: string, hasScreenSizes?: boolean) => {
  const [options, setOptions] = useState<Options>();
  const [children, setChildren] = useState<{ categoryId: string; brandId: string; rows: CatalogModel[] }>();
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState<string>();
  const current = options?.categoryId === categoryId ? options : undefined;
  const selected = current?.brands.find(brand => brand.id === brandId)?.id;

  useEffect(() => {
    if (!categoryId) return;
    let active = true;
    Promise.all([
      catalog.getBrands(categoryId),
      catalog.getSpareParts(categoryId),
      hasScreenSizes ? catalog.getScreenSizes(categoryId) : [],
    ]).then(([brands, spareParts, sizes]) => {
      if (!active) return;
      if (hasScreenSizes && !sizes.length) setFailure(categoryId);
      else setOptions({ categoryId, brands, spareParts, sizes });
    }).catch(() => { if (active) setFailure(categoryId); });
    return () => { active = false; };
  }, [categoryId, hasScreenSizes, attempt]);

  useEffect(() => {
    if (!categoryId || !selected) return;
    let active = true;
    catalog.getModels(selected, categoryId).then(rows => {
      if (active) setChildren({ categoryId, brandId: selected, rows });
    }).catch(() => { if (active) setFailure(categoryId); });
    return () => { active = false; };
  }, [categoryId, selected, attempt]);

  const models = children && children.categoryId === categoryId && children.brandId === selected
    ? children.rows : undefined;
  return {
    brands: current?.brands ?? [],
    spareParts: current?.spareParts ?? [],
    sizes: current?.sizes ?? [],
    models: models ?? [],
    isLoadingBrands: Boolean(categoryId && !current),
    isLoadingModels: Boolean(selected && !models),
    failed: Boolean(categoryId && failure === categoryId),
    retry: () => { setFailure(undefined); setAttempt(value => value + 1); },
  };
};
