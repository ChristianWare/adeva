import styles from "./SectionHeading.module.css";

type Props = {
  text: string;
  className?: string;
};

/** The small label above a section's heading: a dot, then the text. */
export default function SectionHeading({ text, className = "" }: Props) {
  return <span className={`${styles.heading} ${className}`}>{text}</span>;
}
