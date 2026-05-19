/* Category mocks — adapt NETHRA_DATA.categories onto CategoryItem shape. */

import { NETHRA_DATA } from "@/data/data";

const CATEGORIES = NETHRA_DATA.categories || [];

export function toCategoryItem(c, index = 0) {
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description ?? null,
    sku_prefix: c.sku ?? c.sku_prefix ?? "",
    glyph: c.glyph ?? null,
    image_key: c.image_key ?? null,
    sort_order: index,
    is_active: true,
    product_count: c.product_count ?? 0,
  };
}

export { CATEGORIES };
