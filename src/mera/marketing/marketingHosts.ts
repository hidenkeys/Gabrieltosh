export type MarketingProduct = "qr" | "travel" | "consulting";

/** Keep local and preview navigation on the current host; only publish subdomain links on Mera's domain. */
export function marketingLinks(hostname: string) {
  const host = hostname.toLowerCase();
  const first = host.split(".")[0];
  const productHost: MarketingProduct | null =
    first === "qr" || first === "travel" || first === "consulting"
      ? first
      : null;
  const base = productHost ? host.slice(first.length + 1) : host;
  const realRoot =
    base === "meratechnologies.com" || base === "www.meratechnologies.com";
  const rootHost = base.replace(/^www\./, "");
  return {
    productHost,
    root: (path = "/mera") =>
      realRoot && productHost ? `https://${rootHost}${path}` : path,
    product: (product: MarketingProduct) =>
      realRoot
        ? `https://${product}.${rootHost}/`
        : `/mera/${product === "consulting" ? "consultancy" : product}`,
  };
}

/** Href for a marketing path: products go to their subdomain, everything else to the root site. */
export function marketingHref(path: string, hostname = window.location.hostname) {
  const links = marketingLinks(hostname);
  const clean = path.replace(/^\/mera\/?/, "");
  const [base, hash = ""] = clean.split("#");
  const product =
    base === "qr" ? "qr" : base === "travel" ? "travel" : base === "consultancy" ? "consulting" : null;
  if (product) return links.product(product) + (hash ? "#" + hash : "");
  return links.root("/mera" + (clean ? "/" + clean : ""));
}
