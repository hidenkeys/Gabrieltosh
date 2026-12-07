import { resolveOrganizationSlug } from "./organization-aliases.js";
import { resolveMeraHost } from "./domains.js";

export const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
// Public image URLs are deliberately same-origin, matching the public asset gate.
export function publicImage(value) {
  return typeof value === "string" &&
    /^\/(?:api\/mera\/v1\/public\/assets\/[a-f0-9-]+|products\/[a-zA-Z0-9/_.-]+)$/.test(
      value,
    ) &&
    !value.includes("..")
    ? value
    : null;
}
export function venueIcon(name, branding = {}) {
  if (publicImage(branding.logo)) return branding.logo;
  const color = /^#[a-f0-9]{6}$/i.test(branding.primary)
    ? branding.primary
    : "darkgreen";
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${color}"/><text x="32" y="44" text-anchor="middle" font-size="40" fill="white">${escapeHtml(Array.from(name || "M")[0].toUpperCase())}</text></svg>`,
    )
  );
}
export async function publishedVenue(db, slug, branchId) {
  const org = await resolveOrganizationSlug(db, slug);
  if (!org || org.onboarding?.status !== "published") return null;
  const branches = (
    await db.query(
      "SELECT id,name,settings,menu_version,published_menu FROM mera_branches WHERE organization_id=$1 AND menu_version>0 ORDER BY name,id",
      [org.id],
    )
  ).rows;
  const branch = branches.find(
    (b) =>
      (!branchId || b.id === branchId) &&
      b.menu_version > 0 &&
      b.settings?.launchState === "published" &&
      b.settings?.role !== "stock_room",
  );
  return branch ? { org, branch } : null;
}
export function publicHostBranding(query) {
  return async (req, res, next) => {
    if (
      req.path !== "/api/mera/v1/public/host-branding" ||
      !["GET", "HEAD"].includes(req.method)
    )
      return next();
    res.set("Cache-Control", "no-store");
    const host = resolveMeraHost(req.hostname, process.env.MERA_ROOT_DOMAIN);
    if (process.env.MERA_ENABLED !== "true" || host?.surface !== "organization")
      return res.status(404).json({ error: "Venue unavailable." });
    try {
      const venue = await publishedVenue({ query }, host.slug);
      if (!venue) return res.status(404).json({ error: "Venue unavailable." });
      const { org } = venue;
      return res.json({
        name: org.name,
        logo: publicImage(org.branding?.logo),
        primary: /^#[a-f0-9]{6}$/i.test(org.branding?.primary)
          ? org.branding.primary
          : null,
      });
    } catch (error) {
      next(error);
    }
  };
}
export async function guestMenuHtml(template, req, db) {
  const match = /^\/mera\/(?:menu|store)\/([^/]+)(?:\/([^/]+))?\/?$/.exec(
    req.path,
  );
  if (!match) return template;
  let slug, branchId;
  try {
    slug = decodeURIComponent(match[1]);
    branchId = match[2] && decodeURIComponent(match[2]);
  } catch {
    return template;
  }
  const venue = await publishedVenue(db, slug, branchId);
  if (!venue) return template;
  const { org, branch } = venue,
    branding = org.branding || {};
  const image = [
    branding.logo,
    branding.coverImage,
    ...(branch.published_menu || []).map((p) => p.image),
  ]
    .map(publicImage)
    .find(Boolean);
  const title = `${org.name} — Menu`,
    description = `Menu at ${org.name}, ${branch.name}`;
  const meta = (property, value) =>
    `<meta property="${property}" content="${escapeHtml(value)}">`;
  const tags = `<title>${escapeHtml(title)}</title><link rel="icon" href="${escapeHtml(venueIcon(org.name, branding))}">${meta("og:title", title)}${meta("og:description", description)}${image ? meta("og:image", `https://${req.get("host")}${image}`) : ""}${meta("og:type", "website")}<meta name="twitter:card" content="summary_large_image">`;
  return template
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "")
    .replace(/<link\b(?=[^>]*\brel=["']icon["'])[^>]*>/gi, "")
    .replace(
      /<meta\b(?=[^>]*(?:property=["']og:|name=["']twitter:card))[^>]*>/gi,
      "",
    )
    .replace("</head>", () => tags + "</head>");
}
const PRODUCT_PAGES = {
  qr: ["Mera QR, MeraTech", "QR menus, ordering and kitchen tickets for venues."],
  travel: ["MeraTravel Suite, MeraTech", "Software for travel businesses, from MeraTech."],
  consulting: ["MeraTech Consultancy", "Software built around your business, from MeraTech."],
};
const SITE_PAGE = ["MeraTech", "Products and software for hospitality, travel and business."];
// Server-rendered head for MeraTech's own pages, so link previews never show the store template.
export function meraSiteHtml(template, req) {
  const host = resolveMeraHost(req.hostname, process.env.MERA_ROOT_DOMAIN);
  let page = null;
  if (host?.surface === "product" && req.path === "/") page = PRODUCT_PAGES[host.product];
  else if (/^\/mera(?:\/|$)/.test(req.path) && !/^\/mera\/(?:menu|store)\//.test(req.path))
    page = req.path.startsWith("/mera/workspace") ? ["Workspace, Mera", SITE_PAGE[1]] : SITE_PAGE;
  if (!page) return template;
  const [title, description] = page;
  const meta = (property, value) =>
    `<meta property="${property}" content="${escapeHtml(value)}">`;
  const tags = `<title>${escapeHtml(title)}</title><link rel="icon" href="/mera-icon.svg">${meta("og:title", title)}${meta("og:description", description)}${meta("og:type", "website")}`;
  return template
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "")
    .replace(/<link\b(?=[^>]*\brel=["']icon["'])[^>]*>/gi, "")
    .replace(/<meta\b(?=[^>]*property=["']og:)[^>]*>/gi, "")
    .replace("</head>", () => tags + "</head>");
}
