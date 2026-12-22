import { useEffect, useRef, useState, type RefObject } from "react";
import { Search, X } from "lucide-react";
import { Chips } from "../ui/Chips";
import { matchesCategory } from "./categories";
import type { Product } from "./MenuProduct";

type Props = {
  phone: boolean;
  searchRef: RefObject<HTMLInputElement | null>;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  search: string;
  setSearch: (value: string) => void;
  diets: string[];
  selectedDiet: string;
  setDiet: (value: string) => void;
  categories: { key: string; label: string }[];
  publishedCategories: Parameters<typeof matchesCategory>[2];
  visibleProducts: Product[];
};

// Keep scroll-driven updates local so a category change does not redraw every dish.
export default function MenuControls({
  phone,
  searchRef,
  searchOpen,
  setSearchOpen,
  search,
  setSearch,
  diets,
  selectedDiet,
  setDiet,
  categories,
  publishedCategories,
  visibleProducts,
}: Props) {
  const controls = useRef<HTMLDivElement>(null);
  const [category, setCategory] = useState("All");

  useEffect(() => {
    const bar = controls.current;
    const products = document.getElementById("mc-menu-sections");
    if (!bar || !products) return;
    const headings = Array.from(
      products.querySelectorAll<HTMLElement>("[data-menu-section]"),
    );
    let frame = 0;
    const follow = () => {
      // At the end of a short final section its heading may never reach the bar.
      const edge = bar.getBoundingClientRect().bottom + 2;
      let active = "All";
      if (window.scrollY > 0) {
        const bottom =
          window.scrollY + window.innerHeight >=
          document.documentElement.scrollHeight - 1;
        for (const heading of headings) {
          if (!bottom && heading.getBoundingClientRect().top > edge) break;
          active = heading.dataset.menuSection || "All";
        }
      }
      setCategory(active);
    };
    function schedule() {
      if (!frame)
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          follow();
        });
    }
    const measure = () => {
      products.style.setProperty(
        "--mc-controls-height",
        bar.offsetHeight + "px",
      );
      follow();
    };
    measure();
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    observer?.observe(bar);
    observer?.observe(products);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
    };
  }, [visibleProducts]);

  useEffect(() => {
    const chip = controls.current
      ?.querySelector<HTMLInputElement>(".mc-category-chips input:checked")
      ?.closest<HTMLElement>(".mi-choice-option");
    const strip = chip?.parentElement;
    if (!strip || !chip || strip.scrollWidth <= strip.clientWidth) return;
    const bounds = strip.getBoundingClientRect();
    const rect = chip.getBoundingClientRect();
    if (rect.left < bounds.left || rect.right > bounds.right)
      strip.scrollLeft +=
        rect.left - bounds.left - (bounds.width - rect.width) / 2;
  }, [category, visibleProducts]);

  const searchToggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (phone && searchOpen) searchRef.current?.focus({ preventScroll: true });
  }, [phone, searchOpen, searchRef]);
  function showResults() {
    setCategory("All");
    document
      .getElementById("mc-menu-sections")
      ?.scrollIntoView?.({ block: "start" });
  }
  return (
    <div className="mc-menu-controls" ref={controls}>
      <div
        id="mc-search-tools"
        className="mc-menu-toolbar"
        hidden={phone && !searchOpen}
      >
        <div className="mc-search-wrap">
          <Search size={19} aria-hidden="true" />
          <input
            enterKeyHint="search"
            ref={searchRef}
            className="mc-search"
            aria-label="Search menu"
            placeholder="Search the menu"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              showResults();
            }}
            onKeyDown={(e) => {
              if (phone && e.key === "Escape") {
                setSearchOpen(false);
                searchToggle.current?.focus();
              }
            }}
          />
          {search && (
            <button
              className="mc-clear-search"
              aria-label="Clear menu search"
              onClick={() => {
                setSearch("");
                showResults();
                searchRef.current?.focus();
              }}
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        {!!diets.length && (
          <div className="mc-diet-filter">
            <label>
              <span className="mc-diet-label">Dietary preference</span>
              <select
                value={selectedDiet}
                onChange={(e) => {
                  setDiet(e.target.value);
                  showResults();
                }}
              >
                <option value="">All dietary preferences</option>
                {diets.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>
      {(search || selectedDiet) && (
        <p className="mc-filter-summary" role="status">
          {visibleProducts.length}{" "}
          {visibleProducts.length === 1 ? "item" : "items"}
          {selectedDiet &&
            " · Based on the venue’s labels. Ask staff about allergies before ordering."}
        </p>
      )}
      <div className="mc-category-row">
        {phone && (
          <button
            className="mc-search-toggle"
            ref={searchToggle}
            aria-label={
              searchOpen ? "Hide search and filters" : "Search and filter menu"
            }
            aria-expanded={searchOpen}
            aria-controls="mc-search-tools"
            onClick={() => setSearchOpen(!searchOpen)}
          >
            {searchOpen ? <X size={20} /> : <Search size={20} />}
          </button>
        )}
        <Chips
          className="mc-category-chips"
          label="Menu categories"
          value={category}
          onChange={(key) => {
            setCategory(key);
            const target =
              key === "All"
                ? document.getElementById("mc-menu-sections")
                : Array.from(
                    document.querySelectorAll<HTMLElement>(
                      "[data-menu-section]",
                    ),
                  ).find((node) => {
                    const product = visibleProducts.find(
                      (p) => p.id === node.dataset.productId,
                    );
                    return (
                      product &&
                      matchesCategory(product, key, publishedCategories)
                    );
                  });
            target?.scrollIntoView?.({
              block: "start",
              behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)")
                .matches
                ? "auto"
                : "smooth",
            });
          }}
          options={categories
            .filter(
              (c) =>
                c.key === "All" ||
                (!search && !selectedDiet) ||
                visibleProducts.some((p) =>
                  matchesCategory(p, c.key, publishedCategories),
                ),
            )
            .map((c) => ({
              value: c.key,
              label: c.label,
            }))}
        />
      </div>
    </div>
  );
}
