import { Plus } from "lucide-react";
import { Stepper } from "../ui/Stepper";
import { useGuestMoney } from "./guestMoney";
import ItemContents from "./ItemContents";

export type Product = {
  kind?: string;
  components?: any[];
  choiceGroups?: any[];
  serves?: number | null;
  requiresTable?: boolean;
  id: string;
  name: string;
  code: string;
  imageCode?: string;
  image?: string;
  category: string;
  categoryId?: string | null;
  parentCategory?: string;
  description: string;
  price: number;
  size: string;
  available: boolean;
  stockMode: string;
  stock: number;
  variants: {
    id: string;
    name: string;
    price: number;
    stockMode?: string;
    stock?: number;
  }[];
  modifierGroups: {
    id: string;
    name: string;
    min: number;
    max: number;
    options: { id: string; name: string; price: number }[];
  }[];
  allergens: string[];
  dietary: string[];
};

export function inStock(item: { stockMode?: string; stock?: number }) {
  return (
    item.stockMode !== "counted" || item.stock === undefined || item.stock > 0
  );
}

type Props = {
  product: Product;
  products: Product[];
  photo?: string;
  ordering: boolean;
  locked: boolean;
  tableRequired: boolean;
  needsChoices: boolean;
  quantity: number;
  onDetails: () => void;
  onChange: (delta: number) => void;
};

export default function MenuProduct({
  product,
  products,
  photo,
  ordering,
  locked,
  tableRequired,
  needsChoices,
  quantity,
  onDetails,
  onChange,
}: Props) {
  const money = useGuestMoney();
  const variants = product.variants?.filter(inStock) || [];
  const soldOut =
    !product.available ||
    !inStock(product) ||
    (!!product.variants?.length && !variants.length);
  const extras =
    !needsChoices &&
    (!!product.modifierGroups?.length || !!product.choiceGroups?.length);
  const disabled = locked || soldOut || tableRequired;
  const action = soldOut ? "Sold out" : needsChoices ? "Choose" : "Add";

  return (
    <article className="mc-product mc-compact-product">
      {photo && (
        <img
          src={photo}
          loading="lazy"
          alt=""
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      )}
      <div className="mc-product-info">
        <h3>
          <button
            className="mc-item-link"
            type="button"
            onClick={onDetails}
            aria-label={`View details: ${product.name}`}
            aria-haspopup="dialog"
          >
            {product.name}
          </button>
        </h3>
        {(product.description || product.size) && (
          <p className="mc-description">
            {product.description || product.size}
          </p>
        )}
        <ItemContents item={product} products={products} summary />
        {!!product.dietary?.length && (
          <p>Dietary: {product.dietary.join(", ")}</p>
        )}
        {!!product.allergens?.length && (
          <p>Allergens: {product.allergens.join(", ")}</p>
        )}
      </div>
      <footer className="mc-item-actions">
        {variants.length > 0 && (
          <span className="mc-start-price">
            From {money(Math.min(...variants.map((v) => v.price)))}
          </span>
        )}
        <span className={variants.length ? "mc-price mc-sr-only" : "mc-price"}>
          {product.variants?.length
            ? "Choose size for price"
            : money(product.price)}
        </span>
        {ordering && extras && (
          <button
            className="mc-secondary"
            type="button"
            aria-label={`Customize: ${product.name}`}
            disabled={disabled}
            onClick={onDetails}
          >
            Customize
          </button>
        )}
        {ordering &&
          (!needsChoices && quantity > 0 ? (
            <Stepper
              label={`Menu quantity for ${product.name}`}
              value={quantity}
              min={0}
              max={100}
              disabled={locked}
              onChange={(next) => onChange(next - quantity)}
            />
          ) : (
            <button
              className="mc-add"
              type="button"
              aria-label={`${action}: ${product.name}`}
              disabled={disabled}
              onClick={() => (needsChoices ? onDetails() : onChange(1))}
            >
              {action === "Add" && <Plus size={17} aria-hidden="true" />}
              {action}
            </button>
          ))}
      </footer>
    </article>
  );
}
