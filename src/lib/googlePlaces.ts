/* eslint-disable @typescript-eslint/no-explicit-any */

/** Address search with Google's Places API (New), for the admin.
 *
 *  Needs NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY: a browser key limited to
 *  this site's addresses, with "Maps JavaScript API" and "Places API
 *  (New)" allowed. Without it, address fields are plain text boxes.
 *
 *  Each search uses a session token, so typing and then picking an
 *  address counts as one session with Google. */

export const placesKey = () =>
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY ?? "";

/** Results lean toward the Phoenix area, without leaving anywhere out. */
const PHOENIX = { lat: 33.4484, lng: -112.074 };
const BIAS_RADIUS_METERS = 50_000;

let loading: Promise<any> | null = null;

/** Loads Google's script once per page, then its Places classes. */
export function placesLibrary(): Promise<any> {
  if (loading) return loading;
  loading = new Promise<void>((resolve, reject) => {
    const w = window as any;
    if (w.google?.maps?.importLibrary) return resolve();
    const callback = "__adevaMapsReady";
    w[callback] = () => resolve();
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      placesKey(),
    )}&loading=async&v=weekly&callback=${callback}`;
    script.async = true;
    script.onerror = () => reject(new Error("Google Maps didn't load"));
    document.head.appendChild(script);
  })
    .then(() => (window as any).google.maps.importLibrary("places"))
    .catch((error) => {
      // Let a later try start over.
      loading = null;
      throw error;
    });
  return loading;
}

export type Suggestion = {
  /** e.g. "Balencia Wellness Studio" or "8010 E McDowell Rd" */
  main: string;
  /** e.g. "East McDowell Road, Scottsdale, AZ, USA" */
  secondary: string;
  prediction: any;
};

export type PickedPlace = {
  /** The full address, e.g. "8010 E McDowell Rd #209, Scottsdale, AZ 85257, USA". */
  address: string;
  /** The business's name, when the place is a business. */
  name: string | null;
  /** The city, e.g. "Scottsdale". */
  city: string | null;
};

/** One search session: suggestions as the person types, then the details
 *  of the one they pick. */
export class PlacesSession {
  private token: any = null;

  async suggest(text: string): Promise<Suggestion[]> {
    const places = await placesLibrary();
    if (!this.token) this.token = new places.AutocompleteSessionToken();
    const { suggestions } =
      await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: text,
        sessionToken: this.token,
        locationBias: { center: PHOENIX, radius: BIAS_RADIUS_METERS },
        includedRegionCodes: ["us"],
      });
    return (suggestions ?? [])
      .map((s: any) => s.placePrediction)
      .filter(Boolean)
      .map((p: any) => ({
        main: p.mainText?.text ?? p.text?.text ?? "",
        secondary: p.secondaryText?.text ?? "",
        prediction: p,
      }));
  }

  async pick(s: Suggestion): Promise<PickedPlace> {
    const place = s.prediction.toPlace();
    await place.fetchFields({
      fields: ["formattedAddress", "displayName", "addressComponents", "types"],
    });
    // Looking up the details ends the session.
    this.token = null;

    const address: string = place.formattedAddress ?? s.main;
    const types: string[] = place.types ?? [];
    const isAddress = types.some((t) =>
      ["street_address", "premise", "subpremise", "route"].includes(t),
    );
    const city =
      (place.addressComponents ?? []).find((c: any) =>
        (c.types ?? []).includes("locality"),
      )?.longText ?? null;
    return {
      address: address.replace(/, USA$/, ""),
      name: !isAddress && place.displayName ? place.displayName : null,
      city,
    };
  }
}
