import { useEffect, useRef, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { MeraBrand } from "../ui/MeraBrand";
import { usePublicNavigation } from "./publicNavigation";
import { marketingHref } from "./marketingHosts";
const sections = [
  "mt-main",
  "products",
  "experience",
  "modes",
  "reporting",
  "pricing",
  "commercial",
  "project-brief",
  "travel-interest",
  "support",
  "questions",
] as const;
const links = [
  ["qr", "Mera QR"],
  ["products", "Products"],
  ["consultancy", "Consultancy"],
  ["about", "About"],
  ["contact", "Contact"],
];
export default function MarketingShell({
  children,
  active = "",
}: {
  children: ReactNode;
  active?: string;
}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const navigate = usePublicNavigation(sections);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    const desktop = window.matchMedia?.("(min-width: 961px)");
    const close = () => setOpen(false);
    desktop?.addEventListener("change", close);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      desktop?.removeEventListener("change", close);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);

  // The header only gains a surface once the page has moved under it.
  useEffect(() => {
    const target = sentinel.current;
    if (!target || typeof IntersectionObserver === "undefined") return;
    const watcher = new IntersectionObserver(([entry]) =>
      setScrolled(!entry.isIntersecting),
    );
    watcher.observe(target);
    return () => watcher.disconnect();
  }, []);
  return (
    <div
      className="mera-marketing mera-identity mt-site"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <a className="mera-marketing-skip" href="#mt-main" onClick={navigate}>
        Skip to content
      </a>
      <div ref={sentinel} className="mx-sentinel" aria-hidden="true" />
      <header
        ref={header}
        className="mx-header"
        data-scrolled={scrolled ? "" : undefined}
        data-open={open ? "" : undefined}
      >
        <div className="mx-header-inner">
          <a
            className="mx-brand"
            href={marketingHref("/mera")}
            aria-label="MeraTech home"
          >
            <MeraBrand />
            <span>MeraTech</span>
          </a>
          <a className="mx-signin" href={marketingHref("/mera/workspace")}>
            Sign in
          </a>
          <button
            className="mx-menu-button"
            type="button"
            ref={trigger}
            aria-controls="mt-navigation"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            <span className="mx-sr">{open ? "Close menu" : "Open menu"}</span>
          </button>
          <nav
            id="mt-navigation"
            className={`mx-nav ${open ? "is-open" : ""}`}
            aria-label="MeraTech navigation"
          >
            <div className="mx-nav-links">
              {links.map(([path, label]) => (
                <a
                  key={path}
                  href={marketingHref(`/mera/${path}`)}
                  aria-current={active === path ? "page" : undefined}
                >
                  {label}
                </a>
              ))}
            </div>
          </nav>
        </div>
      </header>
      <main
        id="mt-main"
        onClick={(event) => {
          const anchor = (
            event.target as HTMLElement
          ).closest<HTMLAnchorElement>('a[href^="#"]');
          if (anchor) {
            const synthetic = {
              ...event,
              currentTarget: anchor,
              preventDefault: () => event.preventDefault(),
            };
            navigate(synthetic);
          }
        }}
      >
        {children}
      </main>
      <footer className="mx-footer">
        <div className="mx-footer-top mt-container">
          <div>
            <a
              className="mx-brand"
              href={marketingHref("/mera")}
              aria-label="MeraTech home"
            >
              <MeraBrand tone="light" />
              <span>MeraTech</span>
            </a>
            <p>Software for hospitality and travel teams.</p>
          </div>
          <nav aria-label="Products and services">
            <span>What we do</span>
            <a href={marketingHref("/mera/qr")}>Mera QR</a>
            <a href={marketingHref("/mera/travel")}>MeraTravel Suite</a>
            <a href={marketingHref("/mera/consultancy")}>
              MeraTech Consultancy
            </a>
          </nav>
          <nav aria-label="Company">
            <span>Company</span>
            <a href={marketingHref("/mera/about")}>About</a>
            <a href={marketingHref("/mera/contact")}>Contact</a>
            <a href={marketingHref("/mera/workspace")}>Sign in</a>
          </nav>
        </div>
        <div className="mx-footer-base mt-container">
          <span>Mera Technologies</span>
          <a href={marketingHref("/mera/legal")}>Privacy & terms preparation</a>
        </div>
      </footer>
    </div>
  );
}
