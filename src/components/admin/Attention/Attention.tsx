import styles from "./Attention.module.css";

/** The admin's "needs attention" mark: a red circle with a tan
 *  exclamation mark. Beside an event in the Events list, and on each
 *  section of its form that still needs something. */
export function AttentionMark({ label }: { label: string }) {
  return (
    <span className={styles.mark} role='img' aria-label={label} title={label}>
      !
    </span>
  );
}

/** The mark with what needs doing written out beside it. */
export function AttentionNote({
  items,
  className = "",
}: {
  items: string[];
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <div className={`${styles.note} ${className}`} role='status'>
      <AttentionMark label='Needs attention' />
      {items.length === 1 ? (
        <p>{items[0]}</p>
      ) : (
        <ul>
          {items.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
