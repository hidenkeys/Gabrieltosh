import { formatMoney } from "../../../shared/mera-money.js";
import { useCurrency } from "../ui/Currency";

/** Keep full precision for kobo, credits and non-naira currencies. */
export function useGuestMoney(currencyOverride?: string) {
  const context = useCurrency();
  const currency = currencyOverride ?? context;
  return (minor: number) => formatMoney(minor, currency, { wholeNaira: true });
}
