import { useEffect, useState } from "react";
import { brandingStyle } from "../branding";
export type VenueIdentity = {
  name: string;
  logo: string | null;
  primary: string | null;
};
let request: Promise<VenueIdentity | null> | undefined;
export function useVenueIdentity(enabled = true) {
  const [venue, setVenue] = useState<VenueIdentity | null>(null);
  useEffect(() => {
    if (!enabled || !window.location.pathname.startsWith("/mera/workspace"))
      return;
    let alive = true;
    request ??= fetch("/api/mera/v1/public/host-branding")
      .then(async (r) => (r.ok ? r.json() : null))
      .catch(() => null);
    request.then((value) => {
      if (alive) setVenue(value);
    });
    return () => {
      alive = false;
    };
  }, [enabled]);
  return venue;
}
export function VenueMark({ venue }: { venue: VenueIdentity }) {
  return (
    <span
      className="mera-venue-mark"
      style={brandingStyle({ primary: venue.primary })}
    >
      {venue.logo ? (
        <img src={venue.logo} alt="" />
      ) : (
        <span className="mera-venue-initial" aria-hidden="true">
          {Array.from(venue.name)[0]}
        </span>
      )}
      <strong>{venue.name}</strong>
    </span>
  );
}
