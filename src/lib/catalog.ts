import type { DatabaseSync } from "node:sqlite";
import { all, one } from "./db.ts";

export type CategoryRow = {
  id: string;
  slug: string;
  name: string;
  parentId: string | null;
  description: string;
  sort: number;
  productCount: number;
};

export type ProductRow = {
  id: string;
  slug: string;
  name: string;
  price: number;
  oldPrice: number | null;
  unit: string;
  pack: string;
  origin: string;
  shortDescription: string;
  description: string;
  specs: string;
  score: number;
  stock: number;
  isFeatured: number;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
};

export type PostRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  keywords: string;
  publishedAt: number;
};

export function listCategories(db: DatabaseSync): CategoryRow[] {
  return all<CategoryRow>(
    db,
    `WITH RECURSIVE tree(root, id) AS (
       SELECT id, id FROM categories
       UNION ALL
       SELECT t.root, c.id FROM categories c JOIN tree t ON c.parent_id = t.id
     )
     SELECT c.id, c.slug, c.name, c.parent_id AS parentId, c.description, c.sort,
            (SELECT COUNT(*) FROM products p WHERE p.is_active = 1 AND p.category_id IN (SELECT id FROM tree WHERE root = c.id)) AS productCount
       FROM categories c
      ORDER BY c.sort ASC, c.name ASC`,
  );
}

export function getCategory(db: DatabaseSync, slug: string): CategoryRow | null {
  return one<CategoryRow>(
    db,
    `WITH RECURSIVE subtree(id) AS (
       SELECT id FROM categories WHERE slug = ?
       UNION ALL
       SELECT c.id FROM categories c JOIN subtree s ON c.parent_id = s.id
     )
     SELECT c.id, c.slug, c.name, c.parent_id AS parentId, c.description, c.sort,
            (SELECT COUNT(*) FROM products p WHERE p.is_active = 1 AND p.category_id IN (SELECT id FROM subtree)) AS productCount
       FROM categories c WHERE c.slug = ?`,
    slug,
    slug,
  );
}

const PRODUCT_SELECT = `SELECT p.id, p.slug, p.name, p.price, p.old_price AS oldPrice, p.unit, p.pack,
        p.origin, p.short_description AS shortDescription, p.description, p.specs, p.score, p.stock,
        p.is_featured AS isFeatured, p.category_id AS categoryId,
        c.slug AS categorySlug, c.name AS categoryName
   FROM products p JOIN categories c ON c.id = p.category_id`;

export function productsByCategory(db: DatabaseSync, categoryId: string, limit = 60): ProductRow[] {
  return all<ProductRow>(
    db,
    `${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.category_id = ? ORDER BY p.is_featured DESC, p.price ASC LIMIT ?`,
    categoryId,
    limit,
  );
}

export function productsInCategories(db: DatabaseSync, ids: string[], limit = 60): ProductRow[] {
  if (ids.length === 0) return [];
  const marks = ids.map(() => "?").join(", ");
  return all<ProductRow>(
    db,
    `${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.category_id IN (${marks})
      ORDER BY p.is_featured DESC, p.score DESC, p.price ASC LIMIT ?`,
    ...ids,
    limit,
  );
}

export function featuredProducts(db: DatabaseSync, limit = 8): ProductRow[] {
  return all<ProductRow>(
    db,
    `${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.is_featured = 1 ORDER BY p.score DESC LIMIT ?`,
    limit,
  );
}

export function newestProducts(db: DatabaseSync, limit = 8): ProductRow[] {
  return all<ProductRow>(
    db,
    `${PRODUCT_SELECT} WHERE p.is_active = 1 ORDER BY p.created_at DESC LIMIT ?`,
    limit,
  );
}

export function getProduct(db: DatabaseSync, slug: string): ProductRow | null {
  return one<ProductRow>(db, `${PRODUCT_SELECT} WHERE p.slug = ? AND p.is_active = 1`, slug);
}

export function getProductById(db: DatabaseSync, id: string): ProductRow | null {
  return one<ProductRow>(db, `${PRODUCT_SELECT} WHERE p.id = ?`, id);
}

export function relatedProducts(db: DatabaseSync, categoryId: string, excludeId: string, limit = 4): ProductRow[] {
  return all<ProductRow>(
    db,
    `${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.category_id = ? AND p.id <> ? ORDER BY p.score DESC LIMIT ?`,
    categoryId,
    excludeId,
    limit,
  );
}

/** جست‌وجوی ساده و امن با LIKE (پارامتری) */
export function searchProducts(db: DatabaseSync, query: string, limit = 40): ProductRow[] {
  const q = `%${query.trim().replace(/[%_]/g, "")}%`;
  return all<ProductRow>(
    db,
    `${PRODUCT_SELECT}
      WHERE p.is_active = 1 AND (p.name LIKE ? OR p.short_description LIKE ? OR p.origin LIKE ? OR c.name LIKE ?)
      ORDER BY p.is_featured DESC, p.score DESC LIMIT ?`,
    q,
    q,
    q,
    q,
    limit,
  );
}

export function allProducts(db: DatabaseSync): ProductRow[] {
  return all<ProductRow>(db, `${PRODUCT_SELECT} WHERE p.is_active = 1 ORDER BY p.is_featured DESC, p.name ASC`);
}

export function listPosts(db: DatabaseSync): PostRow[] {
  return all<PostRow>(
    db,
    `SELECT id, slug, title, excerpt, body, keywords, published_at AS publishedAt
       FROM posts WHERE is_published = 1 ORDER BY published_at DESC`,
  );
}

export function getPost(db: DatabaseSync, slug: string): PostRow | null {
  return one<PostRow>(
    db,
    `SELECT id, slug, title, excerpt, body, keywords, published_at AS publishedAt
       FROM posts WHERE slug = ? AND is_published = 1`,
    slug,
  );
}

export function parseSpecs(specs: string): Array<{ key: string; value: string }> {
  try {
    const parsed = JSON.parse(specs) as Record<string, string>;
    return Object.entries(parsed).map(([key, value]) => ({ key, value: String(value) }));
  } catch {
    return [];
  }
}
