/* Mock catalogue — products, categories, reviews. Reads from data/mocks
 * modules; mutations (new review) persist via storage. */

import * as store from "@/data/mocks/storage";
import { PRODUCTS, toListItem, toDetail } from "@/data/mocks/products";
import { CATEGORIES, toCategoryItem } from "@/data/mocks/categories";
import { withLatency, withError, paginate } from "./_util";

function listSource() {
  const created = store.get("products_created", []) || [];
  const overrides = store.get("products_overrides", {}) || {};
  const inventory = store.get("inventory", {}) || {};
  return [...PRODUCTS, ...created]
    .map((p) => {
      const patch = overrides[p.slug] || {};
      const merged = { ...p, ...patch };
      // Derive stock_status from inventory map if present.
      const inv = inventory[p.slug];
      if (inv) {
        const s = inv.stock <= 0 ? "out_of_stock" : inv.stock <= (inv.reorder_point ?? 80) ? "low_stock" : "in_stock";
        merged.stock_status = s;
      }
      return merged;
    })
    .filter((p) => !p.archived);
}

function matches(p, query) {
  if (!query) return true;
  if (query.category && p.category_slug !== query.category) return false;
  if (query.sub_category && (p.sub_category || p.sub) !== query.sub_category) return false;
  if (query.featured && !(p.is_featured || p.featured)) return false;
  if (query.in_stock && (p.stock_status || p.stock) === "out_of_stock") return false;
  if (query.schedule && p.schedule !== query.schedule) return false;
  if (query.brand) {
    const wanted = String(query.brand).split(",").map((b) => b.trim().toLowerCase());
    if (!wanted.includes(String(p.brand).toLowerCase())) return false;
  }
  if (query.q) {
    const needle = String(query.q).toLowerCase();
    const hay = `${p.name} ${p.brand} ${p.sub_category || p.sub || ""}`.toLowerCase();
    if (!hay.includes(needle)) return false;
  }
  return true;
}

function sortItems(items, sort) {
  const copy = items.slice();
  switch (sort) {
    case "price-asc":  return copy.sort((a, b) => (a.price_min ?? a.min ?? 0) - (b.price_min ?? b.min ?? 0));
    case "price-desc": return copy.sort((a, b) => (b.price_min ?? b.min ?? 0) - (a.price_min ?? a.min ?? 0));
    case "rating":     return copy.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    case "popular":    return copy.sort((a, b) => (b.reviews ?? 0) - (a.reviews ?? 0));
    default:           return copy;
  }
}

export const products = {
  async list(query = {}) {
    let items = listSource().filter((p) => matches(p, query));
    items = sortItems(items, query.sort);
    const mapped = items.map(toListItem);
    return withLatency(paginate(mapped, query));
  },

  async get(slug) {
    const found = listSource().find((p) => p.slug === slug);
    if (!found) return withError(`Product '${slug}' not found`, 404);
    return withLatency(toDetail(found));
  },

  async reviews(slug, query = {}) {
    const all = store.get("reviews", []) || [];
    const items = all.filter((r) => r.product_slug === slug);
    return withLatency(paginate(items, query));
  },

  async postReview(slug, body) {
    if (!body || typeof body.rating !== "number" || body.rating < 1 || body.rating > 5) {
      return withError("rating must be 1-5", 400);
    }
    const session = store.get("session", null);
    const all = store.get("reviews", []) || [];
    const review = {
      id: "r-" + Math.random().toString(36).slice(2, 10),
      product_slug: slug,
      rating: body.rating,
      title: body.title || null,
      body: body.body || null,
      is_verified_purchase: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      author: session
        ? { id: session.user_id, full_name: session.email.split("@")[0], role: session.role }
        : { id: "anon", full_name: "Customer", role: "customer" },
    };
    store.set("reviews", [review, ...all]);
    return withLatency(review);
  },
};

function categoriesSource() {
  const overrides = store.get("categories_overrides", {}) || {};
  const created = store.get("categories_created", []) || [];
  return [...CATEGORIES, ...created]
    .map((c) => ({ ...c, ...(overrides[c.slug] || {}) }))
    .filter((c) => !c.archived);
}

export const categories = {
  async list() {
    const items = categoriesSource().map((c, i) => toCategoryItem(c, i));
    return withLatency(paginate(items, { limit: items.length, offset: 0 }));
  },

  async get(slug) {
    const all = categoriesSource();
    const idx = all.findIndex((c) => c.slug === slug);
    if (idx === -1) return withError(`Category '${slug}' not found`, 404);
    return withLatency(toCategoryItem(all[idx], idx));
  },
};
