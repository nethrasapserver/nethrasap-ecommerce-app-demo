/* Aggregate re-export for the mocks layer.
 *
 *   import { storage, seedMockStore, DEMO_USERS } from "@/data/mocks";
 */

export * as storage from "./storage";
export { seedMockStore, resetMockStore } from "./seed";
export { DEMO_USERS, DEMO_PASSWORD, ROLE_LANDING } from "./users";
export { PRODUCTS, toListItem, toDetail } from "./products";
export { CATEGORIES, toCategoryItem } from "./categories";
export { seedReviews } from "./reviews";
