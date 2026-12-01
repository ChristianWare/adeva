import Link from "next/link";
import Arrow from "../icons/Arrow/Arrow";
import styles from "./Button.module.css";

type Variant = "dark" | "light" | "cream" | "link";

type Props = {
  href: string;
  text: string;
  /** dark: near-black pill · light: beige pill (nav) · cream: for dark
   *  backgrounds like the hero photo · link: underlined text, no pill. */
  variant?: Variant;
  className?: string;
};

export default function Button({
  href,
  text,
  variant = "dark",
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
      className={`${styles.btn} ${styles[variant]} ${className}`}
    >
      {text}
      <span className={styles.circle} aria-hidden='true'>
        <Arrow className={styles.arrow} />
      </span>
    </Link>
  );
}
