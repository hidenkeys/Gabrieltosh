import { useState } from "react";
import { brandingStyle } from "../branding";
import { formatMoney } from "../../../shared/mera-money.js";
type Props = {
  organization?: any;
  branding?: any;
  slug?: string;
  rootDomain?: string | null;
  publicAddress?: string | null;
  itemBase?: string;
  items?: any[];
};
export default function GuestMenuPreview({
  organization = {},
  branding = organization.branding || {},
  slug = organization.slug,
  rootDomain = organization.rootDomain,
  publicAddress = organization.publicAddress,
  itemBase,
  items,
}: Props) {
  const previewAsset = (url: string) =>
    organization.id
      ? url.replace(
          "/api/mera/v1/public/assets/",
          `/api/mera/v1/organizations/${organization.id}/assets/`,
        )
      : url;
  const [category, setCategory] = useState("");
  const menu = items || [];
  const categories = [
    ...new Set<string>(menu.map((i) => i.category).filter(Boolean)),
  ];
  const selected = categories.includes(category) ? category : "";
  return (
    <section
      className="mera-customer mera-guest-preview"
      style={{ ...brandingStyle(branding), fontFamily: "var(--mera-sans)" }}
      aria-label="Guest menu preview"
    >
      <div className="mgp-browser">
        {rootDomain && slug
          ? `${slug}.${rootDomain}`
          : publicAddress || "Your menu address"}
      </div>
      {branding.coverImage && (
        <img
          className="mgp-cover"
          src={previewAsset(branding.coverImage)}
          alt=""
        />
      )}
      <header className="mc-hero">
        {branding.logo && (
          <img className="mgp-logo" src={previewAsset(branding.logo)} alt="" />
        )}
        <h2>{organization.name || "Your restaurant"}</h2>
        {branding.description && <p>{branding.description}</p>}
      </header>
      <p>Menu preview · Orders are disabled</p>
      {!menu.length && <p>Saved items will appear here.</p>}
      {!!categories.length && (
        <nav className="mc-categories" aria-label="Preview categories">
          {["", ...categories].map((c) => (
            <button
              type="button"
              key={c}
              aria-pressed={selected === c}
              onClick={() => setCategory(c)}
            >
              {c || "All items"}
            </button>
          ))}
        </nav>
      )}
      <div className="mgp-items">
        {menu
          .filter((item) => !selected || item.category === selected)
          .map((item, i) => (
            <article className="mc-product" key={item.id || i}>
              {item.image && (
                <img
                  alt=""
                  loading="lazy"
                  src={
                    itemBase
                      ? item.image.replace(
                          "/api/mera/v1/public/assets/",
                          "/api/mera/v1" + itemBase + "/assets/",
                        )
                      : previewAsset(item.image)
                  }
                />
              )}
              <div>
                <h3>{item.name}</h3>
                {item.description && <p>{item.description}</p>}
                {item.available === false && <p>Sold out</p>}
                {item.variants?.length ? (
                  item.variants.map((v: any) => (
                    <p key={v.id}>
                      {v.name} ·{" "}
                      {formatMoney(v.price, organization.currency || "NGN")}
                    </p>
                  ))
                ) : (
                  <span className="mc-price">
                    {formatMoney(
                      Number(
                        item.price ?? item.basePrice ?? item.priceAmount ?? 0,
                      ),
                      organization.currency || "NGN",
                    )}
                  </span>
                )}
                {item.allergens?.length > 0 && (
                  <p>Allergens: {item.allergens.join(", ")}</p>
                )}
              </div>
            </article>
          ))}
      </div>
    </section>
  );
}
