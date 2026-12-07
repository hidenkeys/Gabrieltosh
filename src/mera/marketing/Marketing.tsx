import {
  ArrowUpRight,
  Compass,
  Layers,
  MessageSquare,
  QrCode,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { marketingLinks } from "./marketingHosts";
import MarketingShell from "./MarketingShell";

import { LegalInformationPage } from "./MarketingSecondary";
import { Disclosure } from "../ui/OperationalPrimitives";
import ProjectBrief from "../company/ProjectBrief";
import TravelInterest from "../company/TravelInterest";
const actualDemo = "/mera/menu/bing-chun/20000000-0000-4000-8000-000000000001";
const offerings = [
  {
    id: "qr",
    title: "Mera QR",
    kind: "Hospitality operations",
    text: "Connect the menu, the team and the entire service in one workspace.",
    points: [
      "QR menus and ordering",
      "Counters, tables and reservations",
      "Kitchen and bar tickets",
      "Reports and daily operations",
    ],
    cta: "Explore Mera QR",
  },
  {
    id: "travel",
    title: "MeraTravel Suite",
    kind: "Travel business software",
    text: "A new direction for travel-business technology, shaped with the businesses it is for.",
    points: [
      "Present your services",
      "Organize enquiries",
      "Follow customer relationships",
    ],
    cta: "Explore MeraTravel Suite",
  },
  {
    id: "consultancy",
    title: "MeraTech Consultancy",
    kind: "Software built around your needs",
    text: "For the problem that needs its own solution. Tell us what your business needs, who it serves and what stands in the way.",
    points: [
      "Start from your problem",
      "Software shaped around your users",
      "Built and put to work with you",
    ],
    cta: "Tell us about your project",
  },
];
/** Equal entries in the group offering index. */
function OfferingRail({ headingLevel = 3 }: { headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className="mx-rail">
      {offerings.map((item) => (
        <li key={item.id} className="mx-slip-wrap">
          <article className="mx-slip">
            <header>
              <Heading>{item.title}</Heading>
            </header>
            <p className="mx-slip-kind">{item.kind}</p>
            <p>{item.text}</p>
            <ul>
              {item.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <a
              className="mx-link"
              href={marketingLinks(window.location.hostname).product(
                item.id === "consultancy"
                  ? "consulting"
                  : (item.id as "qr" | "travel"),
              )}
            >
              {item.cta}
            </a>
          </article>
        </li>
      ))}
    </ul>
  );
}
function Home() {
  return (
    <MarketingShell>
      <section className="mx-hero mt-container">
        <div className="mx-hero-top">
          <h1 className="mx-hero-title">Software from MeraTech</h1>
          <div className="mx-hero-aside">
            <p>
              We build products and bespoke software for hospitality, travel and
              business.
            </p>
            <div className="mt-actions">
              <a className="primary" href="/mera/products">
                Explore our products
              </a>
              <a
                className="mx-link"
                href={marketingLinks(window.location.hostname).product(
                  "consulting",
                )}
              >
                Build something with us
              </a>
            </div>
          </div>
        </div>
      </section>
      <section id="products" className="mx-section mt-container">
        <div className="mx-heading">
          <h2>Products and services</h2>
          <p>
            Software for hospitality and travel, alongside consultancy for your
            own business needs.
          </p>
        </div>
        <OfferingRail />
      </section>
      <section className="mx-principles">
        <div className="mt-container">
          <h2>How we work</h2>
          <dl>
            <div>
              <dt>Start with the work</dt>
              <dd>
                Understand the daily decisions, handoffs and exceptions before
                choosing the technology.
              </dd>
            </div>
            <div>
              <dt>Keep the experience clear</dt>
              <dd>
                Give customers and teams the right information and a meaningful
                next step.
              </dd>
            </div>
            <div>
              <dt>Build with responsibility</dt>
              <dd>
                Make permissions, payment readiness and operational boundaries
                explicit.
              </dd>
            </div>
          </dl>
        </div>
      </section>
      <FinalAction />
    </MarketingShell>
  );
}
function Products() {
  return (
    <MarketingShell active="products">
      <PageIntro
        title="Products and services"
        text="Explore what exists, see what’s planned, or start a conversation about a solution built for you."
      />
      <section className="mx-section mx-section-tight mt-container">
        <OfferingRail headingLevel={2} />
      </section>
    </MarketingShell>
  );
}
// Add authenticated kitchen and owner captures here when available.
export const workspaceScreenshots: {
  src: string;
  alt: string;
  width: number;
  height: number;
}[] = [];
const guestScreenshots = [
  [
    "oak-ember-added-phone.jpg",
    "Oak & Ember menu with selected dishes and quantity controls",
    "Pick dishes",
    "Photos, prices and one tap to add.",
  ],
  [
    "oak-ember-basket-phone.jpg",
    "Oak & Ember basket with chosen items and order total",
    "Check the basket",
    "Change quantities, add a note, send it to the table.",
  ],
  [
    "pulse-menu-phone.jpg",
    "Pulse drinks menu inviting guests to order with their waiter",
    "Browse only, when you prefer",
    "Turn ordering off and guests still see the full menu.",
  ],
];
// A drawn table card, not a real code: it marks where the guest starts.
const cardSize = 21;
const cardCells = (() => {
  const cells: [number, number][] = [];
  let seed = 7;
  for (let y = 0; y < cardSize; y++)
    for (let x = 0; x < cardSize; x++) {
      const finder =
        (x < 8 && y < 8) || (x >= cardSize - 8 && y < 8) || (x < 8 && y >= cardSize - 8);
      if (finder) continue;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      if ((seed >> 16) & 1) cells.push([x, y]);
    }
  return cells;
})();
function TableCard() {
  const finders: [number, number][] = [
    [0, 0],
    [cardSize - 7, 0],
    [0, cardSize - 7],
  ];
  return (
    <div className="mx-table-card" aria-hidden="true">
      <span className="mx-table-card-venue">Oak &amp; Ember</span>
      <svg viewBox={`0 0 ${cardSize} ${cardSize}`} focusable="false">
        {finders.map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <rect x={x} y={y} width="7" height="7" />
            <rect x={x + 1} y={y + 1} width="5" height="5" className="gap" />
            <rect x={x + 2} y={y + 2} width="3" height="3" />
          </g>
        ))}
        {cardCells.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
        ))}
      </svg>
      <strong>Table 1</strong>
      <span>Scan to see the menu</span>
    </div>
  );
}
function GuestScreen({
  file,
  alt,
  hero = false,
}: {
  file: string;
  alt: string;
  hero?: boolean;
}) {
  return (
    <img
      className="mx-real-phone"
      src={"/mera/screens/" + file}
      alt={alt}
      width={390}
      height={844}
      loading={hero ? "eager" : "lazy"}
      decoding="async"
    />
  );
}
function QRProduct() {
  return (
    <MarketingShell active="products">
      <section className="mx-qr-hero mt-container">
        <div>
          <h1>Your menu, at every table.</h1>
          <p>
            Your menu, guests and team, connected through one service. Built for
            counters, restaurants, lounges and clubs.
          </p>
          <div className="mt-actions">
            <a
              className="primary"
              href={marketingLinks(window.location.hostname).root(
                "/mera/signup",
              )}
            >
              Set up Mera QR
            </a>
            <a className="mx-link" href={actualDemo}>
              Try the Bing Chun test menu
              <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        </div>
        <figure className="mx-hero-scene">
          <TableCard />
          <GuestScreen
            file="oak-ember-menu-scrolled-phone.jpg"
            alt="Oak & Ember guest menu showing food photos, dishes and prices"
            hero
          />
          <figcaption>Table 1 at Oak &amp; Ember, one of our sample venues.</figcaption>
        </figure>
      </section>
      <nav className="mx-jump mt-container" aria-label="Mera QR page sections">
        <a href="#experience">Walkthrough</a>
        <a href="#modes">Service modes</a>

        <a href="#questions">Questions</a>
      </nav>
      <section
        id="experience"
        className="mx-section mx-section-tight mt-container"
      >
        <div className="mx-heading">
          <h2>From the menu to the basket</h2>
          <p>Guests browse dishes, choose quantities and review their order.</p>
        </div>
        <ol className="mx-screenshot-grid">
          {guestScreenshots.map(([file, alt, title, text]) => (
            <li key={file}>
              <GuestScreen file={file} alt={alt} />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-small-note">Screens from our sample venues.</p>
        <img
          className="mx-real-desktop"
          src="/mera/screens/oak-ember-basket-desktop.jpg"
          width={1280}
          height={800}
          loading="lazy"
          decoding="async"
          alt="Oak & Ember desktop menu with food categories and a basket panel beside the dishes"
        />
      </section>
      <section className="mx-journey">
        <div className="mt-container">
          <div className="mx-heading">
            <h2>How one order moves</h2>
            <p>
              Follow an order from the guest menu through preparation and
              service.
            </p>
          </div>
          <ol className="mx-steps">
            {[
              [
                "The guest scans the table QR",
                "The menu opens on their phone, already set to your branch and their table.",
              ],
              [
                "They order from the menu",
                "Guests or your waiters pick dishes, add their choices and send the order.",
              ],
              [
                "The kitchen and bar get tickets",
                "Each station sees only its own items and marks them ready.",
              ],
              [
                "You see the day add up",
                "Payments, receipts and daily reports show what was sold and what is still owed.",
              ],
            ].map(([title, text], index) => (
              <li key={title}>
                <span className="mx-step-no">{index + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section id="modes" className="mx-section mt-container">
        <div className="mx-heading">
          <h2>Cafés, restaurants, lounges, clubs and hotels</h2>
          <p>
            Combine the service modes your venue needs. Keep roles, branch
            access and readiness explicit.
          </p>
        </div>
        <ul className="mx-modes">
          {[
            [
              "Counter & takeaway",
              "Photo menus, staff-assisted orders, preparation and collection.",
            ],
            [
              "Restaurants",
              "Reservations, arrivals, tables, additional rounds and private bills.",
            ],
            [
              "Lounges & clubs",
              "Table service and repeat orders, with venue policies reviewed before launch.",
            ],
          ].map(([title, text]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>
      <section id="reporting" className="mx-features">
        <div className="mt-container mx-split">
          <div>
            <h2>Also in Mera QR</h2>
            <p>
              Bring the details around service into the same working picture.
            </p>
          </div>
          <dl>
            {[
              [
                "Brand & menu",
                "Configure your logo, colors, categories, item choices and receipt layouts.",
              ],
              [
                "Finished-product stock",
                "Manage counted sellable items or unlimited stock. Ingredient inventory is not included.",
              ],
              [
                "Team & accountability",
                "Assign roles and branch access. See who created, prepared and completed the work.",
              ],
              [
                "Business visibility",
                "Review sales, actual collections and outstanding balances as distinct measures.",
              ],
            ].map(([title, text]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-faq mt-container" id="questions">
        <h2>Questions</h2>
        <div>
          {[
            [
              "Can guests browse without an account?",
              "Yes. Published menus are accessible without signing in. Details are requested when needed to place an order, reserve or join a private table visit.",
            ],
            [
              "Which payment methods are available?",
              "The platform supports staff-recorded cash, external POS and manually verified transfers. Integrated online collections require verified provider access and approved policies; they are not enabled in this staging preview.",
            ],
            [
              "Can we use our own branding?",
              "Yes. Organization branding, published menu presentation and receipt layouts can be configured. Your venue’s identity leads the customer experience.",
            ],
            [
              "Does it work without a connection?",
              "Mera QR is web-first. Changes need a connection, and an interrupted submission must be reconciled before it is treated as confirmed. Physical printing requires a supported setup and hardware testing.",
            ],
          ].map(([question, answer]) => (
            <Disclosure key={question} summary={question}>
              <p>{answer}</p>
            </Disclosure>
          ))}
        </div>
      </section>
      <FinalAction product />
    </MarketingShell>
  );
}
function Travel() {
  return (
    <MarketingShell active="products">
      <section className="mx-travel mt-container">
        <div>
          <h1>Software for travel businesses</h1>
          <p>
            We’re exploring software for travel businesses: a clearer way to
            present services, organize enquiries and follow customer
            relationships.
          </p>
          <div className="mt-actions">
            <a className="primary" href="#travel-interest">
              Register your interest
            </a>
          </div>
        </div>
      </section>
      <section className="mx-section mt-container" id="travel-features">
        <h2>Tools for your travel business</h2>
        <dl className="mx-travel-features">
          <div>
            <dt>Present your services</dt>
            <dd>
              Give customers a clear view of what your travel business offers.
            </dd>
          </div>
          <div>
            <dt>Organize enquiries</dt>
            <dd>Keep customer requests together so your team can follow up.</dd>
          </div>
          <div>
            <dt>Follow customer relationships</dt>
            <dd>
              Keep the context around each enquiry as the conversation develops.
            </dd>
          </div>
        </dl>
      </section>
      <section className="mx-travel-intent mt-container">
        <div>
          <h2>MeraTravel Suite is coming soon</h2>
          <p>
            Tell us the kind of travel business you run and the problem you
            would most like to solve.
          </p>
        </div>
        <section id="travel-interest" aria-label="MeraTravel product interest">
          <TravelInterest />
        </section>
      </section>
    </MarketingShell>
  );
}
function Consultancy() {
  return (
    <MarketingShell active="consultancy">
      <PageIntro
        title="Software for your business"
        text="When your needs don’t fit a ready-made product, start with the problem. We help shape bespoke software around your users, systems and goals."
      />
      <section className="mx-process mt-container">
        <div>
          <h2>How we plan your project</h2>
          <p>
            A project brief starts a review. It is not a quotation, an accepted
            project or a delivery promise.
          </p>
        </div>
        <ol>
          {[
            ["Discover", "Understand the problem, users and constraints."],
            ["Define", "Agree the scope and the outcomes that matter."],
            [
              "Design & build",
              "Shape, implement and test the agreed experience.",
            ],
            [
              "Put it to work",
              "Plan implementation and the support your solution needs.",
            ],
          ].map(([title, text], index) => (
            <li key={title}>
              <span className="mx-step-no">{index + 1}</span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section className="mx-brief" id="project-brief">
        <div className="mt-container">
          <div className="mx-heading">
            <h2>Start with your brief.</h2>
            <p>
              Share the context your project needs so we can discuss the work.
            </p>
          </div>
          <ProjectBrief />
        </div>
      </section>
    </MarketingShell>
  );
}
function About() {
  return (
    <MarketingShell active="about">
      <PageIntro
        title="About MeraTech"
        text="MeraTech brings product thinking and software development to hospitality, travel and the business needs around them."
      />
      <section className="mx-about">
        <div className="mt-container">
          <h2>Why we build Mera</h2>
          <p>
            The customer sees an order, a visit or an enquiry. Behind it sit
            people, decisions and handoffs. We build technology that helps those
            parts work together.
          </p>
        </div>
      </section>
      <section className="mx-section mt-container">
        <div className="mx-heading">
          <h2>Our products and services</h2>
          <p>
            We distinguish working software, future direction and bespoke
            project work so you can choose the right next step.
          </p>
        </div>
        <OfferingRail />
      </section>
      <FinalAction />
    </MarketingShell>
  );
}
function Contact() {
  return (
    <MarketingShell active="contact">
      <PageIntro
        title="Contact MeraTech"
        text="Choose what you need and share the details that will make the next conversation useful."
      />
      <ul className="mx-choices mt-container">
        {[
          {
            title: "A bespoke software project",
            text: "Share the problem, intended users and what you need your solution to do.",
            href: "/mera/consultancy#project-brief",
            cta: "Write a project brief",
            icon: Layers,
          },
          {
            title: "MeraTravel product interest",
            text: "Help inform the planned product and record your interest in its direction.",
            href: "/mera/travel#travel-interest",
            cta: "Register interest",
            icon: Compass,
          },
          {
            title: "Getting started with Mera QR",
            text: "Explore the working product, its setup journey and current readiness.",
            href: "/mera/qr",
            cta: "Explore Mera QR",
            icon: QrCode,
          },
          {
            title: "Support for your organization",
            text: "Existing Mera QR teams can create and follow support cases in their workspace.",
            href: "/mera/workspace",
            cta: "Open your workspace",
            icon: MessageSquare,
          },
        ].map((item) => (
          <li key={item.title}>
            <item.icon aria-hidden="true" />
            <div>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </div>
            <a
              className="mx-link"
              href={
                item.href.startsWith("/mera/consultancy")
                  ? marketingLinks(window.location.hostname).product(
                      "consulting",
                    ) + "#project-brief"
                  : item.href.startsWith("/mera/travel")
                    ? marketingLinks(window.location.hostname).product(
                        "travel",
                      ) + "#travel-interest"
                    : item.href === "/mera/qr"
                      ? marketingLinks(window.location.hostname).product("qr")
                      : marketingLinks(window.location.hostname).root(item.href)
              }
            >
              {item.cta}
            </a>
          </li>
        ))}
      </ul>
    </MarketingShell>
  );
}
function PageIntro({ title, text }: { title: ReactNode; text: string }) {
  return (
    <section className="mx-intro mt-container">
      <h1>{title}</h1>
      <p>{text}</p>
    </section>
  );
}
function FinalAction({ product = false }: { product?: boolean }) {
  return (
    <section className="mx-cta">
      <div className="mt-container">
        <h2>{product ? "Start with Mera QR" : "Talk to MeraTech"}</h2>
        <a
          className="primary"
          href={marketingLinks(window.location.hostname).root(
            product ? "/mera/signup" : "/mera/contact",
          )}
        >
          {product ? "Start with Mera QR" : "Find your next step"}
        </a>
      </div>
    </section>
  );
}
export default function Marketing() {
  const host = marketingLinks(window.location.hostname);
  const page =
    window.location.pathname === "/" && host.productHost
      ? `/mera/${host.productHost === "consulting" ? "consultancy" : host.productHost}`
      : window.location.pathname.replace(/\/$/, "");
  const titles: Record<string, string> = {
    "/mera/qr": "Mera QR",
    "/mera/travel": "MeraTravel Suite",
    "/mera/consultancy": "MeraTech Consultancy",
    "/mera/about": "About",
    "/mera/contact": "Contact",
    "/mera/products": "Products and services",
  };
  useEffect(() => {
    document.title = titles[page] ? `${titles[page]}, MeraTech` : "MeraTech";
  }, [page]);
  if (page === "/mera/products") return <Products />;
  if (page === "/mera/qr") return <QRProduct />;
  if (page === "/mera/travel") return <Travel />;
  if (page === "/mera/consultancy") return <Consultancy />;
  if (page === "/mera/about") return <About />;
  if (page === "/mera/contact") return <Contact />;

  return <Home />;
}
export function LegalInformation() {
  return <LegalInformationPage />;
}
