import MenuQuickActions from "./MenuQuickActions";
import MenuImport from "./MenuImport";
import ChoiceField from "../ui/ChoiceField";
import React, { useEffect, useId, useRef, useState } from "react";
type Product = {
  [key: string]: any;
  id: string;
  name: string;
  code?: string;
  category?: string;
  stockMode?: string;
  stock?: number;
};
type Props = {
  updateProduct?: (
    product: Product,
    patch: Record<string, any>,
  ) => Promise<any>;
  bulkAvailability?: (ids: string[], available: boolean) => Promise<any>;
  categoryOptions?: { id: string; name: string }[];
  disabled?: boolean;
  availabilityOnly?: boolean;
  importBase?: string;
  importRequested?: boolean;
  onImportRequestHandled?: () => void;
  onImported?: () => void | Promise<void>;
  products: Product[];
  header: React.ReactNode;
  renderProducts: (
    products: Product[],
    controls?: (product: Product) => React.ReactNode,
  ) => React.ReactNode;
  editor?: React.ReactNode;
  categories: React.ReactNode;
  stock: React.ReactNode;
  shared: React.ReactNode;
  initialView?: "products" | "stock";
  allowedViews?: readonly ("products" | "categories" | "stock" | "shared")[];
};
const views = [
  ["products", "Products"],
  ["categories", "Categories"],
  ["stock", "Stock & availability"],
  ["shared", "Shared menus"],
] as const;
export default function MenuManagement({
  products,
  categoryOptions,
  updateProduct,
  bulkAvailability,
  disabled,
  availabilityOnly = false,
  importBase,
  importRequested,
  onImportRequestHandled,
  onImported,
  header,
  renderProducts,
  editor,
  categories,
  stock,
  shared,
  initialView = "products",
  allowedViews,
}: Props) {
  const [importOpen, setImportOpen] = useState(false);
  useEffect(() => {
    if (importRequested) {
      setImportOpen(true);
      onImportRequestHandled?.();
    }
  }, [importRequested, onImportRequestHandled]);
  const [view, setView] = useState<string>(initialView);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [availability, setAvailability] = useState("");
  const [sort, setSort] = useState("");
  const filterCount = [category, availability, sort].filter(Boolean).length;
  const [limit, setLimit] = useState(12);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const visibleViews = views.filter(
    ([key]) => !allowedViews || allowedViews.includes(key),
  );
  const isAllowed = (key: string) =>
    visibleViews.some(([value]) => value === key);
  const activeView = isAllowed(view) ? view : visibleViews[0]?.[0];
  const categoryNames = [
    ...new Set(
      products.map((p) => p.category).filter((name): name is string => !!name),
    ),
  ].sort((a, b) => a.localeCompare(b));
  const filtered = products.filter(
    (p) =>
      (!category || p.category === category) &&
      (!availability || p.available === (availability === "available")) &&
      `${p.name} ${p.code || ""} ${p.category || ""}`
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()),
  );
  if (sort) {
    filtered.sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name, undefined, { numeric: true })
        : Number(a.available !== false) - Number(b.available !== false),
    );
  }
  const shown = filtered.slice(0, limit);
  return (
    <div className="mw-menu-management">
      {!availabilityOnly &&
        importBase &&
        isAllowed("products") &&
        (importOpen ? (
          <MenuImport
            products={products}
            base={importBase}
            onClose={() => setImportOpen(false)}
            onImported={onImported || (() => {})}
          />
        ) : (
          <button
            type="button"
            className="secondary mw-import-trigger"
            aria-label="Import from a menu file"
            onClick={() => setImportOpen(true)}
          >
            Import menu
          </button>
        ))}
      {!visibleViews.length && (
        <p role="status">No menu tools are available for your access.</p>
      )}
      {!availabilityOnly && (
        <div
          role="tablist"
          aria-label="Menu management"
          className="mw-menu-views"
        >
          {visibleViews.map(([key, label], index) => (
            <button
              key={key}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              aria-label={label}
              id={`${id}-${key}-tab`}
              aria-controls={`${id}-${key}-panel`}
              aria-selected={activeView === key}
              tabIndex={activeView === key ? 0 : -1}
              onClick={() => setView(key)}
              onKeyDown={(event) => {
                let next: number;
                if (event.key === "ArrowRight")
                  next = (index + 1) % visibleViews.length;
                else if (event.key === "ArrowLeft")
                  next =
                    (index - 1 + visibleViews.length) % visibleViews.length;
                else if (event.key === "Home") next = 0;
                else if (event.key === "End") next = visibleViews.length - 1;
                else return;
                event.preventDefault();
                tabRefs.current[next]?.focus();
              }}
            >
              {key === "stock" ? "Stock" : label}
            </button>
          ))}
        </div>
      )}
      {isAllowed("products") && (
        <div
          role="tabpanel"
          id={`${id}-products-panel`}
          aria-labelledby={`${id}-products-tab`}
          hidden={activeView !== "products"}
        >
          <section className="mw-card mw-menu-products">
            {availabilityOnly ? <h2>Sold out</h2> : header}
            <div className="mw-menu-filters" data-expanded={filtersOpen}>
              <label>
                Find a product
                <input
                  type="search"
                  value={query}
                  placeholder="Name or code"
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setLimit(12);
                  }}
                />
              </label>
              <button
                type="button"
                className="secondary mw-product-filter-toggle"
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen(!filtersOpen)}
              >
                Filters{filterCount ? ` (${filterCount})` : ""}
              </button>
              <ChoiceField
                label={<>Product category</>}
                searchable
                value={category}
                onChange={(nextValue) => {
                  setCategory(nextValue);
                  setLimit(12);
                }}
              >
                <option value="">All categories</option>
                {categoryNames.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </ChoiceField>
              <label>
                Availability
                <select
                  value={availability}
                  onChange={(event) => {
                    setAvailability(event.target.value);
                    setLimit(12);
                  }}
                >
                  <option value="">All products</option>
                  <option value="available">Available</option>
                  <option value="sold">Sold out only</option>
                </select>
              </label>
              <label>
                Sort products
                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setLimit(12);
                  }}
                >
                  <option value="">Menu order</option>
                  <option value="name">Name A–Z</option>
                  <option value="availability">Sold out first</option>
                </select>
              </label>
              <span role="status">
                {filtered.length}{" "}
                {filtered.length === 1 ? "product" : "products"}
              </span>
            </div>
            {updateProduct && (
              <MenuQuickActions
                renderProducts={
                  !availabilityOnly
                    ? (controls) => renderProducts(shown, controls)
                    : undefined
                }
                categoryOptions={categoryOptions}
                availabilityOnly={availabilityOnly}
                products={shown}
                update={updateProduct}
                bulkAvailability={bulkAvailability}
                disabled={disabled}
              />
            )}
            {!updateProduct && !!filtered.length && renderProducts(shown)}
            {!filtered.length && (
              <div className="mw-empty">
                <h3>
                  {products.length
                    ? "No products match"
                    : availabilityOnly
                      ? "No items at this station"
                      : "Your menu starts here"}
                </h3>
                <p>
                  {products.length
                    ? "Try another name, category or availability."
                    : availabilityOnly
                      ? "Ask a manager to assign menu items to your station."
                      : "Add your first product, then review it before publishing."}
                </p>
                {products.length > 0 && (
                  <button
                    className="secondary"
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setCategory("");
                      setAvailability("");
                      setLimit(12);
                    }}
                  >
                    Clear product filters
                  </button>
                )}
              </div>
            )}
            {!!filtered.length && (
              <div className="mw-menu-pagination">
                <span>
                  Showing {shown.length} of {filtered.length} products
                </span>
                {shown.length < filtered.length && (
                  <button
                    className="secondary"
                    type="button"
                    onClick={() => setLimit((value) => value + 12)}
                  >
                    Show more products
                  </button>
                )}
              </div>
            )}
          </section>
          {!availabilityOnly && editor}
        </div>
      )}
      {!availabilityOnly &&
        [
          ["categories", categories],
          ["stock", stock],
          ["shared", shared],
        ]
          .filter(([key]) => isAllowed(String(key)))
          .map(([key, content]) => (
            <div
              key={key as string}
              role="tabpanel"
              id={`${id}-${key}-panel`}
              aria-labelledby={`${id}-${key}-tab`}
              hidden={activeView !== key}
            >
              {content}
            </div>
          ))}
    </div>
  );
}
