// Adds an admin login, or updates one that exists. There is no sign-up
// page on purpose: logins are made here, by whoever looks after the site.
//
//   npm run admin:user                     add or update a login
//   npm run admin:user -- --list           show the logins
//   npm run admin:user -- --remove NAME    delete a login
//
// It uses the database in DATABASE_URL (read from .env.local, then .env),
// so run it once against whichever database the live site uses.
//
// For scripting, the answers can be passed in instead of typed:
//   ADMIN_PASSWORD=… npm run admin:user -- --username dionna --name "Dionna Carranza" --role owner
//
// --title "..." shows in place of Owner or Support (the side menu and
// Settings > Who can sign in), like "Site support (Fonts & Footers)".
// --title "" clears it. Left out, an existing login keeps its title.

import { createInterface } from "node:readline/promises";
import process from "node:process";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { config } from "dotenv";

config({ path: [".env.local", ".env"], quiet: true });

const MIN_PASSWORD = 10;

/** Reads `--name value` pairs and bare `--flags` from the command line. */
function readFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith("--")) continue;
    const key = argv[i].slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) flags[key] = true;
    else flags[key] = argv[++i];
  }
  return flags;
}

/** Answers piped in (not typed), read once and handed out in order. */
let piped;

async function ask(question) {
  if (!process.stdin.isTTY) {
    if (!piped) {
      let text = "";
      for await (const chunk of process.stdin) text += chunk;
      piped = text.split(/\r?\n/);
    }
    process.stdout.write(question + "\n");
    return (piped.shift() ?? "").trim();
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

/** Asks for a password without showing it as it's typed. */
function askHidden(question) {
  const stdin = process.stdin;
  if (!stdin.isTTY) return ask(question);
  process.stdout.write(question);
  return new Promise((resolve) => {
    let value = "";
    const finish = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.off("data", onData);
      process.stdout.write("\n");
    };
    const onData = (chunk) => {
      for (const ch of String(chunk)) {
        if (ch === "\r" || ch === "\n" || ch === "\u0004") {
          finish();
          resolve(value);
          return;
        }
        if (ch === "\u0003") {
          finish();
          process.exit(130);
        }
        if (ch === "\u007f" || ch === "\b") value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

function stop(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

const flags = readFlags(process.argv.slice(2));

if (!process.env.DATABASE_URL) {
  stop(
    "DATABASE_URL isn't set. Add it to .env.local first (see .env.example).",
  );
}

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function list() {
  const users = await db.adminUser.findMany({ orderBy: { createdAt: "asc" } });
  if (!users.length) return console.log("\nNo logins yet.\n");
  console.log("");
  for (const u of users) {
    const last = u.lastLoginAt
      ? `last signed in ${u.lastLoginAt.toISOString().slice(0, 10)}`
      : "never signed in";
    console.log(
      `  ${u.username.padEnd(16)} ${u.role.toLowerCase().padEnd(8)} ${u.name}${u.title ? ` · ${u.title}` : ""} (${last})`,
    );
  }
  console.log("");
}

async function remove(username) {
  if (typeof username !== "string") stop("Which login? --remove NAME");
  const name = username.toLowerCase();
  const found = await db.adminUser.findUnique({ where: { username: name } });
  if (!found) stop(`There's no login called "${name}".`);
  await db.adminUser.delete({ where: { username: name } });
  console.log(`\nRemoved "${name}". Anyone signed in with it is signed out.\n`);
}

async function save() {
  const username = String(flags.username ?? (await ask("Username: ")))
    .trim()
    .toLowerCase();
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    stop(
      "A username is 3 to 32 characters: letters, numbers, dots, dashes or underscores.",
    );
  }

  const before = await db.adminUser.findUnique({ where: { username } });
  if (before) {
    console.log(`"${username}" exists, so this updates it.`);
  }

  const name = String(
    flags.name ??
      (await ask(
        before ? `Name [${before.name}]: ` : "Name (shown in the admin): ",
      )),
  ).trim();
  const finalName = name || before?.name;
  if (!finalName) stop("A name is needed.");

  const roleAnswer = String(
    flags.role ??
      (await ask(
        before
          ? `Role, owner or support [${before.role.toLowerCase()}]: `
          : "Role, owner or support: ",
      )),
  )
    .trim()
    .toLowerCase();
  const role = (roleAnswer || before?.role || "").toUpperCase();
  if (role !== "OWNER" && role !== "SUPPORT") {
    stop(
      'The role is "owner" (sees everything) or "support" (health details hidden).',
    );
  }

  let password = process.env.ADMIN_PASSWORD;
  if (password === undefined) {
    password = await askHidden(
      before
        ? "New password (leave empty to keep the current one): "
        : `Password (${MIN_PASSWORD} characters or more): `,
    );
    if (password) {
      const again = await askHidden("Type it once more: ");
      if (again !== password) stop("Those didn't match. Nothing was saved.");
    }
  }
  if (!password && !before) stop("A password is needed.");
  if (password && password.length < MIN_PASSWORD) {
    stop(`Use ${MIN_PASSWORD} characters or more. Nothing was saved.`);
  }
  if (password && password.toLowerCase().includes(username)) {
    stop("Don't put the username in the password. Nothing was saved.");
  }

  const passwordHash = password ? await bcrypt.hash(password, 12) : undefined;

  // Only set when --title is given; "" clears it.
  const title =
    typeof flags.title === "string"
      ? flags.title.trim().slice(0, 60) || null
      : undefined;

  if (before) {
    await db.adminUser.update({
      where: { username },
      data: {
        name: finalName,
        role,
        ...(title !== undefined ? { title } : {}),
        // A new password or role signs out every device using this login.
        ...(passwordHash || role !== before.role
          ? { sessionVersion: { increment: 1 } }
          : {}),
        ...(passwordHash ? { passwordHash } : {}),
      },
    });
    await db.loginThrottle.deleteMany({ where: { key: username } });
    console.log(`\nUpdated "${username}" (${role.toLowerCase()}).\n`);
  } else {
    await db.adminUser.create({
      data: {
        username,
        name: finalName,
        role,
        passwordHash,
        title: title ?? null,
      },
    });
    console.log(
      `\nAdded "${username}" (${role.toLowerCase()}). Sign in at /login.\n`,
    );
  }
}

try {
  if (flags.list) await list();
  else if (flags.remove) await remove(flags.remove);
  else await save();
} catch (error) {
  console.error("\nThat didn't work:", error?.message ?? error, "\n");
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
