import MediaUpload from "../MediaUpload";
import { formatMoney } from "../../../shared/mera-money.js";
import { useState, useEffect } from "react";
import MenuImport from "./MenuImport";
import { workspaceApi } from "./api";
import { MoneyInput } from "../ui/MoneyInput";
import { quickItem } from "./setup/onboardingDefaults";
const labels = (input: string) => [
  ...new Set(
    input
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean),
  ),
];
export default function OnboardingMenu({
  onBusy,
  base,
  currency,
  save,
  items,
  onItems,
  disabled,
}: {
  onBusy?: (busy: boolean) => void;
  base: string;
  currency: string;
  save: any;
  items: any[];
  onItems: (items: any[]) => void;
  disabled: boolean;
}) {
  const [name, setName] = useState(""),
    [price, setPrice] = useState(""),
    [category, setCategory] = useState(""),
    [description, setDescription] = useState(""),
    [allergens, setAllergens] = useState(""),
    [dietary, setDietary] = useState(""),
    [image, setImage] = useState(""),
    [uploading, setUploading] = useState(false),
    [importing, setImporting] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    onBusy?.(busy || uploading || importing);
    return () => onBusy?.(false);
  }, [onBusy, busy, uploading, importing]);
  async function load() {
    const data = await workspaceApi(base + "/workspace");
    if (!Array.isArray(data.products))
      throw Error("Could not load menu items.");
    onItems(data.products);
  }
  return (
    <section aria-label="Menu items">
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        disabled={disabled || busy}
        onClick={() => setImporting(true)}
      >
        Import a menu file
      </button>
      {importing && (
        <MenuImport
          base={base}
          products={items}
          onClose={() => setImporting(false)}
          onImported={async () => {
            await load();
            setImporting(false);
          }}
        />
      )}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (disabled || busy || uploading) return;
          if (
            [...labels(allergens), ...labels(dietary)].some(
              (v) => v.length > 80,
            )
          ) {
            setError(
              "Keep each dietary label or allergen under 81 characters.",
            );
            return;
          }
          setBusy(true);
          setError("");
          try {
            const item = await save(
              base + "/products",
              "POST",
              {
                ...quickItem(name, price, category),
                description: description.trim(),
                allergens: labels(allergens),
                dietary: labels(dietary),
                image,
              },
              "Item added.",
            );
            if (!item?.id)
              throw Error(
                "Item creation could not be confirmed. Check your menu before retrying.",
              );
            onItems([...items, item]);
            setName("");
            setPrice("");
            setDescription("");
            setAllergens("");
            setDietary("");
            setImage("");
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset disabled={disabled || busy}>
          <legend>Quick-add an item</legend>
          <label>
            Item name
            <input
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <MoneyInput
            label="Price"
            currency={currency}
            required
            value={price}
            onChange={setPrice}
          />
          <label>
            Category
            <input
              value={category}
              maxLength={100}
              placeholder="Food or drinks"
              onChange={(e) => setCategory(e.target.value)}
            />
          </label>
          <details className="mera-table-batch">
            <summary>Photo, description and dietary details</summary>
            <MediaUpload
              key={image || "empty"}
              compact={!!image}
              label={image ? "Change item photo" : "Upload item photo"}
              endpoint={"/api/mera/v1" + base + "/assets"}
              onUploaded={(asset) => setImage(asset.url)}
              onBusy={setUploading}
            />
            {image && (
              <>
                <img
                  alt="Item preview"
                  width="120"
                  src={image.replace("/public/assets/", base + "/assets/")}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setImage("")}
                >
                  Remove photo
                </button>
              </>
            )}
            <label>
              Description
              <textarea
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <label>
              Dietary labels
              <input
                placeholder="Vegan, vegetarian"
                value={dietary}
                onChange={(e) => setDietary(e.target.value)}
              />
            </label>
            <label>
              Allergens
              <input
                placeholder="Milk, wheat"
                value={allergens}
                onChange={(e) => setAllergens(e.target.value)}
              />
            </label>
            <small>
              Separate labels with commas. Only include information your kitchen
              has confirmed.
            </small>
          </details>
          <button disabled={uploading} type="submit">
            {busy ? "Adding…" : "Add item"}
          </button>
        </fieldset>
      </form>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <strong>{item.name}</strong> · {item.category} ·{" "}
            {formatMoney(item.price, currency)}
          </li>
        ))}
      </ul>
      {!items.length && <p>Add at least one item to continue.</p>}
    </section>
  );
}
