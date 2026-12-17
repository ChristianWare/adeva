"use client";

import { useId, useState } from "react";
import Button from "@/components/shared/Button/Button";
import Magnet from "@/components/shared/icons/Magnet/Magnet";
import Breath from "@/components/shared/icons/Breath/Breath";
import Droplet from "@/components/shared/icons/Droplet/Droplet";
import Baby from "@/components/shared/icons/Baby/Baby";
import { serviceHref } from "@/lib/serviceLinks";
import styles from "./Services.module.css";

const SERVICES = [
  {
    title: "Biomagnetic Adjustment Therapy",
    Icon: Magnet,
    text: "Magnets placed on the body to support its natural balance and help find the root of what you're feeling.",
    href: serviceHref("biomagnetic"),
    details: [
      ["Length", "First session about 2 hours, follow-ups 1 hour"],
      ["Where", "The studio in Central Phoenix"],
      ["Bring", "Up to 10 things you use every day, for compatibility testing"],
    ],
  },
  {
    title: "Fascia Maneuvers",
    Icon: Breath,
    text: "Human Garage Fascia Maneuvers: gentle movements and breath to release tension, including mouth and jaw fascia release.",
    href: serviceHref("fascia"),
    details: [
      ["Length", "1 hour one-on-one"],
      ["Where", "The studio or Zoom, plus group classes across the Valley"],
    ],
  },
  {
    title: "Emotional Trauma Release",
    Icon: Droplet,
    text: "A quiet, supported space to release what your body is holding, with essential oils or Bach flowers.",
    href: serviceHref("emotional-release"),
    details: [
      ["Length", "1.5 hours with Bach flowers, up to 2 with essential oils"],
      ["Where", "The studio in Central Phoenix"],
    ],
  },
  {
    title: "Babies & Children",
    Icon: Baby,
    text: "Gentle sessions for little ones from 4 weeks old, with a parent in the room the whole time.",
    href: serviceHref("babies-children"),
    details: [
      ["Ages", "4 weeks - 12 years old"],
      ["Parents", "A parent or guardian stays in the room for anyone under 18"],
    ],
  },
] as const;

type Service = (typeof SERVICES)[number];

function ServiceRow({ service, index }: { service: Service; index: number }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const { Icon } = service;

  return (
    <li
      className={`${styles.row} ${open ? styles.open : ""}`}
      style={{ "--i": index } as React.CSSProperties}
    >
      <h3 className={`h5 ${styles.title}`}>
        <Icon className={styles.icon} />
        {service.title}
      </h3>

      <div className={styles.body}>
        <p className={` ${styles.text}`}>{service.text}</p>
        <Button
          href={service.href}
          text='View details'
          variant='outline'
          arrow={false}
          className={styles.viewDetails}
        />

        {/* Session length and the like, shown by the + button. */}
        <div id={panelId} className={styles.more} inert={!open}>
          <dl className={styles.details}>
            {service.details.map(([label, value]) => (
              <div key={label} className={styles.detail}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <button
        type='button'
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${open ? "Hide" : "Show"} more about ${service.title}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.plus} aria-hidden='true' />
      </button>
    </li>
  );
}

export default function ServiceList() {
  return (
    <ul className={styles.list}>
      {SERVICES.map((s, i) => (
        <ServiceRow key={s.title} service={s} index={i} />
      ))}
    </ul>
  );
}
