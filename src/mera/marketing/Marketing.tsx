import { create } from "qrcode";
import { useMemo } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  Layers,
  MessageSquare,
  QrCode,
} from "lucide-react";
import type { ReactNode } from "react";
import { marketingHref, marketingLinks } from "./marketingHosts";
import MarketingShell from "./MarketingShell";
import { ProductDemonstration, TravelConcept } from "./ProductDemonstrations";
import { OrderThread } from "./OrderThread";
import { LegalInformationPage } from "./MarketingSecondary";
import { Disclosure } from "../ui/OperationalPrimitives";
import ProjectBrief from "../company/ProjectBrief";
import TravelInterest from "../company/TravelInterest";
const actualDemo = "/mera/menu/bing-chun/20000000-0000-4000-8000-000000000001";
const offerings = [
  {
    id: "qr",
    tone: "live",
    title: "Mera QR",
    kind: "Hospitality operations",
    text: "Take orders at the table or counter and route each item to the right station.",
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
    tone: "planned",
    title: "MeraTravel Suite",
    kind: "Travel business software",
    text: "Help shape our next product for travel businesses by sharing how you manage enquiries.",
    points: [
      "Present your services",
      "Organize enquiries",
      "Follow customer relationships",
    ],
    cta: "Explore MeraTravel Suite",
  },
  {
    id: "consultancy",
    tone: "open",
    title: "MeraTech Consultancy",
    kind: "Software built around your needs",
    text: "Tell us where your team gets stuck and what you need your software to do.",
    points: [
      "Start from your problem",
      "Software shaped around your users",
      "Built and put to work with you",
    ],
    cta: "Tell us about your project",
  },
];
function OfferingRail() {
  return (
    <ul className="mx-rail">
      {offerings.map((item) => (
        <li key={item.id} className="mx-slip-wrap" data-tone={item.tone}>
          <article className="mx-slip">
            <header>
              <p className="mx-slip-kind">{item.kind}</p>
              <h3>{item.title}</h3>
            </header>
            <p>{item.text}</p>
            <ul>
              {item.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <a className="mx-link" href={marketingHref(`/mera/${item.id}`)}>
              {item.cta} <ArrowRight aria-hidden="true" />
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
          <div>
            <span className="mx-kicker">
              <QrCode aria-hidden="true" /> Mera QR
            </span>
            <h1 className="mx-hero-title">
              QR ordering and kitchen tickets for busy venues.
            </h1>
          </div>
          <div className="mx-hero-aside">
            <p>
              Guests order on their phones. The kitchen gets the food ticket,
              the bar gets the drinks and your team sees what’s ready.
            </p>
            <div className="mt-actions">
              <a className="primary" href={marketingHref("/mera/qr")}>
                Discover Mera QR <ArrowRight aria-hidden="true" />
              </a>
              <a className="mx-link" href="#products">
                All products
              </a>
            </div>
          </div>
        </div>
        <OrderThread />
      </section>
      <section id="products" className="mx-section mt-container">
        <div className="mx-heading">
          <h2>Products and services</h2>
          <p>
            We build software for hospitality and travel teams. We also design
            custom tools for the way your business works.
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
        <OfferingRail />
      </section>
      <section className="mx-contrast">
        <div className="mt-container mx-split">
          <h2>Choose a product or service</h2>
          <div>
            <p>
              Mera QR is the existing hospitality platform. Its readiness checks
              keep unconfigured services and live financial integrations clearly
              separated.
            </p>
            <p>
              MeraTravel Suite is planned. Registering interest does not create
              a travel account or make a booking.
            </p>
            <p>
              Consultancy begins with an enquiry. Scope, price and delivery
              commitments require a separate review and agreement.
            </p>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
function TableTent() {
  const { modules } = useMemo(
    () => create(new URL(marketingHref(actualDemo), window.location.href).href),
    [],
  );
  const size = modules.size + 8;
  const path = Array.from(modules.data, (bit, i) =>
    bit
      ? `M${4 + (i % modules.size)} ${4 + Math.floor(i / modules.size)}h1v1h-1z`
      : "",
  ).join("");
  return (
    <figure className="mx-tent">
      <a className="mx-tent-card" href={marketingHref(actualDemo)}>
        <span className="mx-tent-name">Bing Chun</span>
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${size} ${size}`}
          shapeRendering="crispEdges"
        >
          <path d={path} />
        </svg>
        <strong>Scan or tap to see the menu</strong>
        <span className="mx-tent-caption">Demo menu · Sample data</span>
      </a>
    </figure>
  );
}
function QRProduct() {
  return (
    <MarketingShell active="qr">
      <section className="mx-qr-hero mt-container">
        <div>
          <span className="mx-kicker">
            <QrCode aria-hidden="true" /> Mera QR
          </span>
          <h1>
            Guests order at the table. Tickets go straight to the kitchen.
          </h1>
          <p>
            Print a QR code for each table. Guests scan to open your menu in
            their browser. Your kitchen and bar see what to prepare and where to
            serve it.
          </p>
          <div className="mt-actions">
            <a className="primary" href={marketingHref("/mera/signup")}>
              Set up Mera QR <ArrowRight aria-hidden="true" />
            </a>
            <a className="mx-link" href={marketingHref(actualDemo)}>
              Try the Bing Chun test menu
              <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        </div>
        <TableTent />
      </section>
      <nav className="mx-jump mt-container" aria-label="Mera QR page sections">
        <a href="#experience">Walkthrough</a>
        <a href="#modes">Service modes</a>
        <a href="#reporting">Management</a>
        <a href="#questions">Questions</a>
      </nav>
      <section
        id="experience"
        className="mx-section mx-section-tight mt-container"
      >
        <div className="mx-heading">
          <h2>One order, five views</h2>
          <p>
            Mark a ticket ready in Preparation, then switch to Orders or Owner
            overview to see the change.
          </p>
        </div>
        <ProductDemonstration />
      </section>
      <section className="mx-journey">
        <div className="mt-container">
          <div className="mx-heading">
            <h2>From scan to receipt</h2>
            <p>
              A shared order reference helps the team follow each table’s order
              through service.
            </p>
          </div>
          <ol className="mx-steps">
            {[
              [
                "Scan & discover",
                "Each code opens the right branch menu and identifies the table when assigned.",
              ],
              [
                "Choose & order",
                "Guests or staff choose items, customize them and review the total.",
              ],
              [
                "Prepare & serve",
                "The kitchen and bar mark their tickets ready so the team knows when to serve.",
              ],
              [
                "Close & review",
                "Record the payment, issue a receipt and check the shift’s totals.",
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
          <h2>How do you serve guests?</h2>
          <p>
            Combine counter orders and table service at one venue. Give staff
            access to the branches where they work.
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
            <h2>Behind the counter</h2>
            <p>
              Manage your menu, stock and staff. Check sales against payments
              after each shift.
            </p>
          </div>
          <dl>
            {[
              [
                "Brand & menu",
                "Configure your logo, colors, categories, item choices and receipt layouts.",
              ],
              [
                "Stock counts",
                "Manage counted sellable items or unlimited stock. Ingredient inventory is not included.",
              ],
              [
                "Team & accountability",
                "Assign roles and branch access. See who created, prepared and completed the work.",
              ],
              [
                "Sales and payments",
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
          <p className="mt-small-note">
            Not an available application. No launch date, pricing or
            integrations are being promised.
          </p>
        </div>
        <TravelConcept />
        <p className="mx-status">Planned, coming soon</p>
      </section>
      <section className="mx-travel-intent mt-container">
        <div>
          <h2>
            What would make
            <br />
            your work easier?
          </h2>
          <p>
            Tell us the kind of travel business you run and the problem you
            would most like to solve.
          </p>
          <p>
            Registering interest is not a subscription, a booking or a
            commitment to buy.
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
              New software or an existing system. A clear plan or an early idea.
              Share enough context to make the next conversation useful.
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
            <a className="mx-link" href={marketingHref(item.href)}>
              {item.cta} <ArrowRight aria-hidden="true" />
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
        <h2>{product ? "Ready to set up your menu?" : "Talk to MeraTech"}</h2>
        <a
          className="primary"
          href={marketingHref(product ? "/mera/signup" : "/mera/contact")}
        >
          {product ? "Set up Mera QR" : "Get in touch"}{" "}
          <ArrowRight aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
export default function Marketing() {
  const productHost = marketingLinks(window.location.hostname).productHost;
  const page =
    window.location.pathname === "/" && productHost
      ? {
          qr: "/mera/qr",
          travel: "/mera/travel",
          consulting: "/mera/consultancy",
        }[productHost]
      : window.location.pathname.replace(/\/$/, "");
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
