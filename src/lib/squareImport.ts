/** Reading Square's customer export (Customers > Directory > Import/Export
 *  > Export customers) in the browser, and what the import sends and gets
 *  back. Square names its columns "First Name", "Last Name", "Email
 *  Address", "Phone Number" and "Memo"; a few other common names work too,
 *  so a list from somewhere else can be imported the same way. */

/** One person from the file, as sent to the site. */
export type ImportRow = {
  /** The row in the spreadsheet (the headings are row 1). */
  line: number;
  name: string;
  email: string;
  phone: string;
  notes: string;
};

/** What happens to each person, shown before anything is saved. */
export type ImportPlan = {
  /** New clients, by name. */
  added: string[];
  /** Already on the site, with details from the file filling in what
   *  was missing. */
  updated: string[];
  /** Already on the site with nothing to add. */
  same: string[];
  skipped: { line: number; name: string; why: string }[];
};

/** Most people one import takes. */
export const IMPORT_MAX = 5000;

/** The rows and columns of a CSV file: quoted cells may hold commas,
 *  line breaks and "" for a quote mark. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const s = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

const key = (h: string) => h.toLowerCase().replace(/[^a-z]/g, "");

/** The column names each detail can have. */
const COLUMNS = {
  first: ["firstname", "givenname", "first"],
  last: ["lastname", "surname", "familyname", "last"],
  full: ["name", "fullname", "customername", "displayname", "clientname"],
  nickname: ["nickname"],
  company: ["companyname", "company"],
  email: ["emailaddress", "email", "emailaddresses", "primaryemail"],
  phone: [
    "phonenumber",
    "phone",
    "mobilephone",
    "mobile",
    "mobilenumber",
    "cellphone",
    "cell",
  ],
  notes: ["memo", "notes", "note"],
} as const;

const clean = (v: string | undefined) => (v ?? "").replace(/\s+/g, " ").trim();

/** The people in an export, or why the file can't be used. */
export function readExport(
  text: string,
): { ok: true; rows: ImportRow[] } | { ok: false; error: string } {
  const table = parseCsv(text);
  const heads = (table[0] ?? []).map(key);
  const col = (names: readonly string[]) => {
    for (const n of names) {
      const i = heads.indexOf(n);
      if (i >= 0) return i;
    }
    return -1;
  };
  const at = Object.fromEntries(
    Object.entries(COLUMNS).map(([k, names]) => [k, col(names)]),
  ) as Record<keyof typeof COLUMNS, number>;
  const hasName = at.first >= 0 || at.last >= 0 || at.full >= 0;
  if (!hasName || (at.email < 0 && at.phone < 0)) {
    return {
      ok: false,
      error:
        "This file doesn't look like Square's customer export. In Square, go to Customers, then Directory, Import/Export, Export customers, and choose the CSV it downloads.",
    };
  }
  const get = (r: string[], i: number) => (i >= 0 ? clean(r[i]) : "");
  const rows: ImportRow[] = [];
  table.slice(1).forEach((r, i) => {
    if (r.every((c) => !c.trim())) return;
    const name =
      clean(`${get(r, at.first)} ${get(r, at.last)}`) ||
      get(r, at.full) ||
      get(r, at.nickname) ||
      get(r, at.company);
    rows.push({
      line: i + 2,
      name,
      email: get(r, at.email),
      phone: get(r, at.phone),
      // Keep the memo's own line breaks.
      notes: at.notes >= 0 ? (r[at.notes] ?? "").trim() : "",
    });
  });
  if (!rows.length) {
    return { ok: false, error: "There's nobody in this file." };
  }
  if (rows.length > IMPORT_MAX) {
    return {
      ok: false,
      error: `This file has ${rows.length.toLocaleString()} people. One import takes up to ${IMPORT_MAX.toLocaleString()}.`,
    };
  }
  return { ok: true, rows };
}
