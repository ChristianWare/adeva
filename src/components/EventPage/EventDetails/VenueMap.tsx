"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { mapsLibrary, placesKey } from "@/lib/googlePlaces";
import type { EventPhoto } from "@/lib/events";
import styles from "./EventDetails.module.css";

/** A Google map with a pin on the venue. Until it loads, or if it can't,
 *  the venue photo shows instead. */
export default function VenueMap({
  lat,
  lng,
  label,
  photo,
}: {
  lat: number;
  lng: number;
  /** The venue's name, on the pin. */
  label: string;
  photo: EventPhoto;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">(
    placesKey() ? "loading" : "failed",
  );

  useEffect(() => {
    if (!placesKey()) return;
    let gone = false;
    (async () => {
      try {
        const { Map, OverlayView } = await mapsLibrary("maps");
        const g = (window as any).google.maps;
        if (gone || !box.current) return;
        const center = { lat, lng };
        const map = new Map(box.current, {
          center,
          zoom: 15,
          disableDefaultUI: true,
          zoomControl: true,
          fullscreenControl: true,
          gestureHandling: "cooperative",
          clickableIcons: false,
        });

        // The pin is drawn in the site's own style, as an overlay.
        class Pin extends OverlayView {
          private el: HTMLDivElement | null = null;
          onAdd() {
            this.el = document.createElement("div");
            this.el.className = styles.pin;
            this.el.setAttribute("role", "img");
            this.el.setAttribute("aria-label", `Map pin: ${label}`);
            const name = document.createElement("span");
            name.className = styles.pinLabel;
            name.textContent = label;
            this.el.appendChild(name);
            this.getPanes().overlayMouseTarget.appendChild(this.el);
          }
          draw() {
            const at = this.getProjection().fromLatLngToDivPixel(
              new g.LatLng(center.lat, center.lng),
            );
            if (this.el && at) {
              this.el.style.left = `${at.x}px`;
              this.el.style.top = `${at.y}px`;
            }
          }
          onRemove() {
            this.el?.remove();
            this.el = null;
          }
        }
        new Pin().setMap(map);
        if (!gone) setState("ready");
      } catch (error) {
        console.warn("[venue map]", error);
        if (!gone) setState("failed");
      }
    })();
    return () => {
      gone = true;
    };
  }, [lat, lng, label]);

  return (
    <div className={styles.venuePhoto}>
      {state !== "ready" && (
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes='(max-width: 968px) 100vw, 60vw'
          className={styles.image}
        />
      )}
      <div
        ref={box}
        className={`${styles.map} ${state === "ready" ? styles.mapOn : ""}`}
        aria-label={`Map of ${label}`}
        data-testid='venue-map'
      />
    </div>
  );
}
