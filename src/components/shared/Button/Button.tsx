import Link from "next/link";
import Arrow from "../icons/Arrow/Arrow";
import styles from "./Button.module.css";

type Variant = "dark" | "light" | "cream" | "outline" | "link";

type Props = {
  href: string;
  text: string;
  /** dark: near-black pill · light: beige pill (nav) · cream: for dark
   *  backgrounds like the hero photo · outline: beige pill with a thin
   *  border · link: underlined text, no pill. */
  variant?: Variant;
  /** Set false for a plain pill with no round arrow at the end. */
  arrow?: boolean;
  className?: string;
};

export default function Button({
  href,
  text,
  variant = "dark",
  arrow = true,
  className = "",
}: Props) {
  if (variant === "link") {
    return (
      <Link href={href} className={`${styles.link} ${className}`}>
        {text}
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={`${styles.btn} ${styles[variant]} ${arrow ? "" : styles.noArrow} ${className}`}
    >
      {text}
      {arrow && (
        <span className={styles.circle} aria-hidden='true'>
          <Arrow className={styles.arrow} />
        </span>
      )}
    </Link>
  );
}
