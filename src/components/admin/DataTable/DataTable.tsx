"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import ui from "../ui.module.css";
import styles from "./DataTable.module.css";

/** The admin's lists as a table: 10 rows a page, and a click on a column
 *  heading sorts by it (again to flip the order). On phones each row
 *  becomes a small card and a "Sort by" menu takes the headings' place. */

export type Column<T> = {
  key: string;
  label: string;
  /** What the column sorts by. Left out, the heading doesn't sort. */
  sort?: (row: T) => string | number;
  /** The way a click first sorts it (dates and amounts: newest/largest
   *  first). */
  firstDir?: Dir;
  cell: (row: T) => ReactNode;
  /** Its share of the row, as a grid column (e.g. "8rem" or
   *  "minmax(0, 1.4fr)"). */
  width: string;
  align?: "right";
  /** On phones each row is a small card in two columns: "main" spans
   *  the card, "hide" leaves the cell out. */
  phone?: "main" | "hide";
  /** On phones, show it as "Label: value" (for numbers that need it). */
  phoneLabel?: boolean;
  /** On phones, where it sits in the card (lower comes first). */
  phoneOrder?: number;
  /** On phones, line it up on the right. */
  phoneEnd?: boolean;
};

export type Dir = "asc" | "desc";

type Props<T> = {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  /** Sorted this way until a heading is clicked. */
  sort: { key: string; dir: Dir };
  /** Changing this (a search, say) goes back to page 1. */
  resetKey?: string;
  pageSize?: number;
  empty: string;
  label: string;
  /** Clicking anywhere on a row opens this. */
  rowHref?: (row: T) => string;
  /** What the rows are, for "1–10 of 40 bookings". */
  noun?: [one: string, many: string];
  /** A tick box on each row, to act on several at once: the ticked rows'
   *  keys, and each row's name for its box's label. */
  select?: {
    ids: ReadonlySet<string>;
    onChange: (ids: Set<string>) => void;
    name: (row: T) => string;
  };
};

const compare = (a: string | number, b: string | number) =>
  typeof a === "number" && typeof b === "number"
    ? a - b
    : String(a).localeCompare(String(b), "en", { numeric: true });

export default function DataTable<T>({
  rows,
  columns,
  rowKey,
  sort: initial,
  resetKey = "",
  pageSize = 10,
  empty,
  label,
  rowHref,
  noun = ["row", "rows"],
  select,
}: Props<T>) {
  const router = useRouter();
  const id = useId();
  const top = useRef<HTMLDivElement>(null);
  const [sort, setSort] = useState(initial);
  // The page, remembered for one resetKey: a new search starts at page 1.
  const [pg, setPg] = useState({ key: resetKey, n: 1 });

  const col = columns.find((c) => c.key === sort.key && c.sort);
  const sorted = col
    ? rows
        .map((row, i) => ({ row, i }))
        .sort((a, z) => {
          const by = compare(col.sort!(a.row), col.sort!(z.row));
          return (sort.dir === "asc" ? by : -by) || a.i - z.i;
        })
        .map((x) => x.row)
    : rows;

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const page = Math.min(pg.key === resetKey ? pg.n : 1, pages);
  const shown = sorted.slice((page - 1) * pageSize, page * pageSize);

  const go = (n: number) => {
    setPg({ key: resetKey, n });
    // Back to the top of the table if it has scrolled out of view.
    const el = top.current;
    if (el && el.getBoundingClientRect().top < 0) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const sortBy = (key: string, dir?: Dir) => {
    const c = columns.find((x) => x.key === key);
    if (!c?.sort) return;
    setSort((s) => ({
      key,
      dir:
        dir ??
        (s.key === key
          ? s.dir === "asc"
            ? "desc"
            : "asc"
          : (c.firstDir ?? "asc")),
    }));
    setPg({ key: resetKey, n: 1 });
  };

  const template = {
    "--cols": [
      ...(select ? ["2.2rem"] : []),
      ...columns.map((c) => c.width),
    ].join(" "),
  } as CSSProperties;

  // The box in the heading: ticks (or clears) every row on this page.
  const pageKeys = shown.map(rowKey);
  const ticked = select ? pageKeys.filter((k) => select.ids.has(k)).length : 0;
  const allBox = useRef<HTMLInputElement>(null);
  const phoneBox = useRef<HTMLInputElement>(null);
  const some = ticked > 0 && ticked < pageKeys.length;
  useEffect(() => {
    for (const box of [allBox.current, phoneBox.current]) {
      if (box) box.indeterminate = some;
    }
  }, [some]);
  const tickPage = () => {
    if (!select) return;
    const next = new Set(select.ids);
    const all = pageKeys.length > 0 && ticked === pageKeys.length;
    for (const k of pageKeys) {
      if (all) next.delete(k);
      else next.add(k);
    }
    select.onChange(next);
  };
  const tick = (key: string) => {
    if (!select) return;
    const next = new Set(select.ids);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    select.onChange(next);
  };
  const pageBox = (ref: typeof allBox, className?: string) => (
    <input
      ref={ref}
      type='checkbox'
      className={`${styles.box} ${className ?? ""}`}
      checked={pageKeys.length > 0 && ticked === pageKeys.length}
      disabled={pageKeys.length === 0}
      onChange={tickPage}
      aria-label='Select every row on this page'
    />
  );

  const open = (e: MouseEvent, row: T) => {
    if (!rowHref) return;
    // Links and buttons inside the row do their own thing.
    if ((e.target as Element).closest("a, button, input, select, label"))
      return;
    router.push(rowHref(row));
  };

  const sortable = columns.filter((c) => c.sort);
  const from = sorted.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, sorted.length);

  return (
    <div ref={top} className={styles.wrap}>
      {sortable.length > 0 && rows.length > 1 && (
        <div className={styles.phoneSort}>
          <label htmlFor={`${id}-sort`} className={ui.label}>
            Sort by
          </label>
          <select
            id={`${id}-sort`}
            className={ui.input}
            value={sort.key}
            onChange={(e) => {
              const c = sortable.find((x) => x.key === e.target.value);
              sortBy(e.target.value, c?.firstDir ?? "asc");
            }}
          >
            {sortable.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
          <button
            type='button'
            className={`${ui.btn} ${ui.ghost} ${ui.small}`}
            onClick={() =>
              sortBy(sort.key, sort.dir === "asc" ? "desc" : "asc")
            }
            aria-label={
              sort.dir === "asc"
                ? "Sorted A to Z, oldest first. Flip the order"
                : "Sorted Z to A, newest first. Flip the order"
            }
          >
            {sort.dir === "asc" ? "↑ Ascending" : "↓ Descending"}
          </button>
        </div>
      )}

      {select && shown.length > 0 && (
        <label className={styles.phoneAll}>
          {pageBox(phoneBox)}
          Select all on this page
        </label>
      )}

      <div className={ui.table} role='table' aria-label={label}>
        <div
          className={`${ui.tr} ${ui.th} ${styles.row}`}
          style={template}
          role='row'
        >
          {select && <span role='columnheader'>{pageBox(allBox)}</span>}
          {columns.map((c) => {
            const on = sort.key === c.key;
            return (
              <span
                key={c.key}
                role='columnheader'
                aria-sort={
                  on && c.sort
                    ? sort.dir === "asc"
                      ? "ascending"
                      : "descending"
                    : undefined
                }
                className={c.align === "right" ? ui.num : undefined}
              >
                {c.sort ? (
                  <button
                    type='button'
                    className={`${styles.head} ${on ? styles.headOn : ""}`}
                    onClick={() => sortBy(c.key)}
                  >
                    {c.label}
                    <span className={styles.arrow} aria-hidden='true'>
                      {on ? (sort.dir === "asc" ? "↑" : "↓") : "↕"}
                    </span>
                  </button>
                ) : (
                  c.label
                )}
              </span>
            );
          })}
        </div>

        {shown.length === 0 && <p className={ui.empty}>{empty}</p>}
        {shown.map((row) => (
          <div
            key={rowKey(row)}
            role='row'
            className={`${ui.tr} ${styles.row} ${rowHref ? styles.link : ""} ${select?.ids.has(rowKey(row)) ? styles.ticked : ""}`}
            style={template}
            onClick={(e) => open(e, row)}
          >
            {select && (
              <span role='cell' className={styles.tickCell}>
                <input
                  type='checkbox'
                  className={styles.box}
                  checked={select.ids.has(rowKey(row))}
                  onChange={() => tick(rowKey(row))}
                  aria-label={`Select ${select.name(row)}`}
                />
              </span>
            )}
            {columns.map((c) => (
              <span
                key={c.key}
                role='cell'
                data-label={c.phoneLabel ? c.label : undefined}
                style={
                  c.phoneOrder !== undefined
                    ? ({ "--o": c.phoneOrder } as CSSProperties)
                    : undefined
                }
                className={[
                  c.align === "right" ? ui.num : "",
                  c.phone === "main" ? styles.main : "",
                  c.phone === "hide" ? styles.hide : "",
                  c.phoneEnd ? styles.end : "",
                ].join(" ")}
              >
                {c.cell(row)}
              </span>
            ))}
          </div>
        ))}
      </div>

      {sorted.length > pageSize && (
        <nav className={styles.pager} aria-label={`${label} pages`}>
          <span className={styles.count}>
            {from}–{to} of {sorted.length}{" "}
            {sorted.length === 1 ? noun[0] : noun[1]}
          </span>
          <span className={styles.pages}>
            <button
              type='button'
              className={styles.page}
              disabled={page === 1}
              onClick={() => go(page - 1)}
              aria-label='Previous page'
            >
              ‹
            </button>
            {pageList(page, pages).map((n, i) =>
              n === 0 ? (
                <span key={`gap${i}`} className={styles.gap} aria-hidden='true'>
                  …
                </span>
              ) : (
                <button
                  key={n}
                  type='button'
                  className={`${styles.page} ${n === page ? styles.pageOn : ""}`}
                  aria-current={n === page ? "page" : undefined}
                  aria-label={`Page ${n}`}
                  onClick={() => go(n)}
                >
                  {n}
                </button>
              ),
            )}
            <button
              type='button'
              className={styles.page}
              disabled={page === pages}
              onClick={() => go(page + 1)}
              aria-label='Next page'
            >
              ›
            </button>
          </span>
        </nav>
      )}
    </div>
  );
}

/** The page numbers to show: all of them when there are few, otherwise
 *  the first, the last and the ones around this page (0 marks a gap). */
function pageList(page: number, pages: number): number[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const near = [page - 1, page, page + 1].filter((n) => n > 1 && n < pages);
  const list = [1, ...near, pages];
  return list.flatMap((n, i) => (i > 0 && n - list[i - 1] > 1 ? [0, n] : [n]));
}
