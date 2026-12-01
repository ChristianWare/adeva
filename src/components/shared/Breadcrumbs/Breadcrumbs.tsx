import Link from "next/link";
import styles from "./Breadcrumbs.module.css";

export type Crumb = { label: string; href: string };

const SITE = "https://adeva4wellness.com";

/** Home / … / this page, plus the same trail for Google. The last crumb is
 *  the current page and isn't a link. */
export default function Breadcrumbs({
  items,
  variant = "dark",
  className = "",
}: {
  items: Crumb[];
  /** light: cream text, for photos and dark backgrounds. */
  variant?: "dark" | "light";
  className?: string;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: `${SITE}${c.href === "/" ? "" : c.href}`,
    })),
  };

  return (
    <nav
      aria-label='Breadcrumb'
      className={`${styles.crumbs} ${variant === "light" ? styles.light : ""} ${className}`}
    >
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ol className={styles.list}>
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <li key={c.href} className={styles.item}>
              {last ? (
                <span aria-current='page' className={styles.current}>
                  {c.label}
                </span>
              ) : (
                <>
                  <Link href={c.href} className={styles.link}>
                    {c.label}
                  </Link>
                  <span className={styles.sep} aria-hidden='true'>
                    /
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
