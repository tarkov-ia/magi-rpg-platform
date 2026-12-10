import { get as blobGet, put as blobPut } from "@vercel/blob";
import crypto from "crypto";
import { EventEmitter } from "events";
import fs from "fs";
import os from "os";
import path from "path";
import {
  createDefaultSheet,
  MagiSheet,
  sanitizeSheet,
  SheetRecord,
  UserProfile,
  UserRole,
} from "./magi-data";

export const SESSION_COOKIE_NAME = "magi_session";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 dias

interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  sheets: Record<string, SheetRecord>;
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

export class UnauthorizedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnauthorizedError";
  }
}

const g = globalThis as unknown as {
  __magiSheetBus?: EventEmitter;
  __magiWriteLock?: Promise<void>;
  __magiRuntimeSecret?: string;
};

export const sheetBus: EventEmitter =
  g.__magiSheetBus || (g.__magiSheetBus = new EventEmitter());
sheetBus.setMaxListeners(100);

const BLOB_DB_PATH = "magi-rpg/db.json";

function useVercelBlob(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function getDbPath(): string {
  if (process.env.MAGI_DB_PATH) return process.env.MAGI_DB_PATH;
  if (process.env.VERCEL) return path.join(os.tmpdir(), "magi-rpg-db.json");
  return path.join(process.cwd(), "data", "db.json");
}

function getSessionSecret(): string {
  const envSecret = process.env.MAGI_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 32) {
    return envSecret;
  }
  if (process.env.VERCEL) {
    throw new Error("MAGI_SESSION_SECRET não configurada em produção.");
  }
  if (!g.__magiRuntimeSecret) {
    // Persist a local dev secret in data/.secret so cookies survive server restarts locally
    const secretFile = path.join(path.dirname(getDbPath()), ".secret");
    try {
      fs.mkdirSync(path.dirname(secretFile), { recursive: true });
      if (fs.existsSync(secretFile)) {
        g.__magiRuntimeSecret = fs.readFileSync(secretFile, "utf8").trim();
      } else {
        const generated = crypto.randomBytes(32).toString("hex");
        fs.writeFileSync(secretFile, generated, "utf8");
        g.__magiRuntimeSecret = generated;
      }
    } catch {
      g.__magiRuntimeSecret = "magi-local-dev-fallback-secret-change-me";
    }
  }
  return g.__magiRuntimeSecret;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function ensureAdminSeeded(db: DatabaseSchema): boolean {
  const envEmail = process.env.ADMIN_EMAIL?.trim();
  const envPassword = process.env.ADMIN_PASSWORD?.trim();
  if (process.env.VERCEL && (!envEmail || !envPassword)) {
    return false;
  }
  const adminEmail = normalizeEmail(
    envEmail || "doutorwesleymartins@gmail.com"
  );
  const adminPassword = envPassword || "123";
  const existing = db.users.find(
    (u) => normalizeEmail(u.email) === adminEmail
  );
  if (existing) {
    if (existing.role !== "admin") {
      existing.role = "admin";
      return true;
    }
    return false;
  }

  db.users.push({
    id: "admin-mestre",
    email: adminEmail,
    role: "admin",
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(adminPassword),
  });
  return true;
}

function ensureDefaultPlayersSeeded(db: DatabaseSchema): boolean {
  if (process.env.VERCEL || process.env.MAGI_SKIP_DEFAULT_PLAYERS === "1") {
    return false;
  }
  const meiEmail = "mei@magi.com";
  let changed = false;

  let meiUser = db.users.find((u) => normalizeEmail(u.email) === meiEmail);
  if (!meiUser) {
    meiUser = {
      id: "player-mei",
      email: meiEmail,
      role: "player",
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword("123"),
    };
    db.users.push(meiUser);
    changed = true;
  }

  if (!db.sheets[meiUser.id]) {
    db.sheets[meiUser.id] = {
      ownerId: meiUser.id,
      ownerEmail: meiUser.email,
      updatedAt: meiUser.createdAt,
      updatedBy: meiUser.email,
      sheet: createDefaultSheet(),
    };
    changed = true;
  }

  return changed;
}

function readDb(): DatabaseSchema {
  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  let db: DatabaseSchema = { users: [], sheets: {} };
  if (fs.existsSync(dbPath)) {
    try {
      const raw = fs.readFileSync(dbPath, "utf8");
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      db = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        sheets:
          parsed.sheets && typeof parsed.sheets === "object"
            ? parsed.sheets
            : {},
      };
    } catch {
      db = { users: [], sheets: {} };
    }
  }

  const seededAdmin = ensureAdminSeeded(db);
  const seededPlayers = ensureDefaultPlayersSeeded(db);
  if (seededAdmin || seededPlayers || !fs.existsSync(dbPath)) {
    writeDbAtomic(db);
  }
  return db;
}

function writeDbAtomic(db: DatabaseSchema): void {
  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const tmpPath = `${dbPath}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, dbPath);
}

async function readDbAsync(): Promise<DatabaseSchema> {
  if (!useVercelBlob()) {
    return readDb();
  }

  let db: DatabaseSchema = { users: [], sheets: {} };
  let existed = false;
  try {
    const res = await blobGet(BLOB_DB_PATH, {
      access: "private",
      useCache: false,
    });
    if (res && res.statusCode === 200 && res.stream) {
      existed = true;
      const raw = await new Response(res.stream).text();
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      db = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        sheets:
          parsed.sheets && typeof parsed.sheets === "object"
            ? parsed.sheets
            : {},
      };
    }
  } catch {
    db = { users: [], sheets: {} };
  }

  const seededAdmin = ensureAdminSeeded(db);
  const seededPlayers = ensureDefaultPlayersSeeded(db);
  if (seededAdmin || seededPlayers || !existed) {
    await writeDbAsync(db);
  }
  return db;
}

async function writeDbAsync(db: DatabaseSchema): Promise<void> {
  if (!useVercelBlob()) {
    writeDbAtomic(db);
    return;
  }
  await blobPut(BLOB_DB_PATH, JSON.stringify(db, null, 2), {
    access: "private",
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}

async function withWriteLock<T>(
  fn: (db: DatabaseSchema) => T | Promise<T>
): Promise<T> {
  const prev = g.__magiWriteLock || Promise.resolve();
  let release!: () => void;
  g.__magiWriteLock = new Promise<void>((resolve) => {
    release = resolve;
  });
  await prev;
  try {
    const db = await readDbAsync();
    const res = await fn(db);
    await writeDbAsync(db);
    return res;
  } finally {
    release();
  }
}

function toPublicUser(u: StoredUser): UserProfile {
  return {
    id: u.id,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
  };
}

export interface SessionPayload {
  userId: string;
  email: string;
  role: UserRole;
  exp: number;
}

export function createSessionCookieValue(user: UserProfile): string {
  const payload: SessionPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function getSessionFromCookieValue(
  cookieVal: string | undefined | null
): SessionPayload | null {
  if (!cookieVal) return null;
  const parts = cookieVal.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");

  const sigBuf = Buffer.from(sigB64, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!payload.userId || !payload.exp || payload.exp < Date.now() / 1000) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: Boolean(process.env.VERCEL),
  path: "/",
  maxAge: SESSION_MAX_AGE_SEC,
};

export async function registerPlayer(
  rawEmail: string,
  rawPassword: string
): Promise<{ user: UserProfile; sheetRecord: SheetRecord }> {
  const email = normalizeEmail(rawEmail);
  const password = rawPassword.trim();
  if (!email || !email.includes("@")) {
    throw new Error("Informe um e-mail válido (pode ser fictício).");
  }
  if (password.length < 3) {
    throw new Error("A senha precisa ter pelo menos 3 caracteres.");
  }

  return withWriteLock((db) => {
    if (db.users.some((u) => normalizeEmail(u.email) === email)) {
      throw new ConflictError("Este e-mail já está cadastrado.");
    }

    const id = `plr-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const newUser: StoredUser = {
      id,
      email,
      role: "player",
      createdAt: now,
      passwordHash: hashPassword(password),
    };
    db.users.push(newUser);

    const sheet = createDefaultSheet();
    const record: SheetRecord = {
      ownerId: id,
      ownerEmail: email,
      updatedAt: now,
      updatedBy: email,
      sheet,
    };
    db.sheets[id] = record;

    sheetBus.emit("sheet-updated", { ownerId: id, record });
    return { user: toPublicUser(newUser), sheetRecord: record };
  });
}

export async function loginUser(
  rawEmail: string,
  rawPassword: string
): Promise<UserProfile | null> {
  const email = normalizeEmail(rawEmail);
  const password = rawPassword.trim();
  if (!email || !password) return null;

  const db = await readDbAsync();
  const found = db.users.find((u) => normalizeEmail(u.email) === email);
  if (!found || !verifyPassword(password, found.passwordHash)) {
    return null;
  }
  return toPublicUser(found);
}

export async function getUserById(id: string): Promise<UserProfile | null> {
  const db = await readDbAsync();
  const found = db.users.find((u) => u.id === id);
  return found ? toPublicUser(found) : null;
}

export async function listAllSheets(): Promise<SheetRecord[]> {
  const db = await readDbAsync();
  const list = Object.values(db.sheets).map((rec) => ({
    ...rec,
    sheet: sanitizeSheet(rec.sheet),
  }));
  list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return list;
}

export async function getPlayerSheet(
  ownerId: string
): Promise<SheetRecord | null> {
  const db = await readDbAsync();
  const existing = db.sheets[ownerId];
  if (!existing) return null;
  return {
    ...existing,
    sheet: sanitizeSheet(existing.sheet),
  };
}

export async function getOrCreatePlayerSheet(
  ownerId: string,
  ownerEmail: string
): Promise<SheetRecord> {
  const db = await readDbAsync();
  const existing = db.sheets[ownerId];
  if (existing) {
    return {
      ...existing,
      sheet: sanitizeSheet(existing.sheet),
    };
  }

  return withWriteLock((lockedDb) => {
    const again = lockedDb.sheets[ownerId];
    if (again) {
      return {
        ...again,
        sheet: sanitizeSheet(again.sheet),
      };
    }
    const now = new Date().toISOString();
    const record: SheetRecord = {
      ownerId,
      ownerEmail,
      updatedAt: now,
      updatedBy: ownerEmail,
      sheet: createDefaultSheet(),
    };
    lockedDb.sheets[ownerId] = record;
    return record;
  });
}

export async function saveSheetForOwner(
  ownerId: string,
  rawSheet: unknown,
  updatedByEmail: string
): Promise<SheetRecord> {
  const sanitized: MagiSheet = sanitizeSheet(rawSheet);
  return withWriteLock((db) => {
    const owner = db.users.find((u) => u.id === ownerId);
    if (!owner) {
      throw new Error("Jogador não encontrado.");
    }
    const record: SheetRecord = {
      ownerId,
      ownerEmail: owner.email,
      updatedAt: new Date().toISOString(),
      updatedBy: updatedByEmail,
      sheet: sanitized,
    };
    db.sheets[ownerId] = record;
    sheetBus.emit("sheet-updated", { ownerId, record });
    return record;
  });
}

export async function deleteSheetForOwner(ownerId: string): Promise<boolean> {
  return withWriteLock((db) => {
    if (!db.sheets[ownerId]) return false;
    delete db.sheets[ownerId];
    sheetBus.emit("sheet-deleted", { ownerId });
    return true;
  });
}
