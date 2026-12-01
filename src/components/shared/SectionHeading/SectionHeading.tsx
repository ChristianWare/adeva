import styles from "./SectionHeading.module.css";

type Props = {
  text: string;
  /** light: a cream pill for dark backgrounds and photos. */
  variant?: "dark" | "light";
  className?: string;
};

/** The small label above a section's heading: a dot, then the text. */
export default function SectionHeading({
  text,
  variant = "dark",
  className = "",
}: Props) {
  return (
    <span
      className={`${styles.heading} ${variant === "light" ? styles.light : ""} ${className}`}
    >
      {text}
    </span>
  );
}
