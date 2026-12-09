"use client";

import { FirebaseApp, getApps, initializeApp } from "firebase/app";
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  setDoc,
  type Firestore,
} from "firebase/firestore";
import {
  createDefaultSheet,
  MagiSheet,
  sanitizeSheet,
  SheetRecord,
  UserProfile,
} from "./magi-data";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId
  );
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

function ensureFirebase(): { app: FirebaseApp; auth: Auth; db: Firestore } {
  if (!cachedApp) {
    cachedApp =
      getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
    setPersistence(cachedAuth, browserLocalPersistence).catch(() => {});
  }
  if (!cachedDb) {
    cachedDb = getFirestore(cachedApp);
  }
  return { app: cachedApp, auth: cachedAuth, db: cachedDb };
}

function setBrowserCookie(name: string, value: string, maxAgeSec = 2592000) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSec}; SameSite=Lax`;
}

function clearBrowserCookie(name: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

async function loadFirebaseUserProfile(uid: string, email: string): Promise<UserProfile> {
  const { db } = ensureFirebase();
  const userRef = doc(db, "users", uid);
  const snap = await getDoc(userRef);
  if (snap.exists()) {
    const data = snap.data() as Partial<UserProfile>;
    return {
      id: uid,
      email: data.email || email,
      role: data.role === "admin" ? "admin" : "player",
      createdAt: data.createdAt || new Date().toISOString(),
    };
  }
  const created: UserProfile = {
    id: uid,
    email,
    role: "player",
    createdAt: new Date().toISOString(),
  };
  await setDoc(userRef, created);
  return created;
}

export async function firebaseGetCurrentUser(): Promise<UserProfile | null> {
  const { auth } = ensureFirebase();
  const current = await new Promise<import("firebase/auth").User | null>((resolve) => {
    const unsub = onAuthStateChanged(auth, (u) => {
      unsub();
      resolve(u);
    });
  });
  if (!current) return null;
  setBrowserCookie("magi_fb_session", current.uid);
  return loadFirebaseUserProfile(current.uid, current.email || "");
}

export async function firebaseRegister(
  email: string,
  password: string
): Promise<UserProfile> {
  const { auth, db } = ensureFirebase();
  const cred = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password.trim()
  );
  const profile: UserProfile = {
    id: cred.user.uid,
    email: cred.user.email || email.trim(),
    role: "player",
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, "users", cred.user.uid), profile);

  const initialRecord: SheetRecord = {
    ownerId: cred.user.uid,
    ownerEmail: profile.email,
    updatedAt: profile.createdAt,
    updatedBy: profile.email,
    sheet: createDefaultSheet(),
  };
  await setDoc(doc(db, "sheets", cred.user.uid), initialRecord);
  setBrowserCookie("magi_fb_session", cred.user.uid);
  return profile;
}

export async function firebaseLogin(
  email: string,
  password: string
): Promise<UserProfile> {
  const { auth } = ensureFirebase();
  const cred = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password.trim()
  );
  setBrowserCookie("magi_fb_session", cred.user.uid);
  return loadFirebaseUserProfile(cred.user.uid, cred.user.email || email.trim());
}

export async function firebaseLogout(): Promise<void> {
  const { auth } = ensureFirebase();
  clearBrowserCookie("magi_fb_session");
  await signOut(auth);
}

export async function firebaseSaveSheet(
  ownerId: string,
  ownerEmail: string,
  sheet: MagiSheet,
  updatedBy: string
): Promise<SheetRecord> {
  const { db } = ensureFirebase();
  const record: SheetRecord = {
    ownerId,
    ownerEmail,
    updatedAt: new Date().toISOString(),
    updatedBy,
    sheet: sanitizeSheet(sheet),
  };
  await setDoc(doc(db, "sheets", ownerId), record);
  return record;
}

export async function firebaseCreateOwnSheet(
  ownerId: string,
  ownerEmail: string
): Promise<SheetRecord> {
  const { db } = ensureFirebase();
  const ref = doc(db, "sheets", ownerId);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const data = snap.data() as SheetRecord;
    return {
      ...data,
      sheet: sanitizeSheet(data.sheet),
    };
  }
  const created: SheetRecord = {
    ownerId,
    ownerEmail,
    updatedAt: new Date().toISOString(),
    updatedBy: ownerEmail,
    sheet: createDefaultSheet(),
  };
  await setDoc(ref, created);
  return created;
}

export function firebaseSubscribeOwnSheet(
  ownerId: string,
  _ownerEmail: string,
  onUpdate: (record: SheetRecord | null) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = ensureFirebase();
  const ref = doc(db, "sheets", ownerId);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as SheetRecord;
        onUpdate({
          ...data,
          sheet: sanitizeSheet(data.sheet),
        });
      } else {
        onUpdate(null);
      }
    },
    (err) => {
      onError?.(err instanceof Error ? err : new Error("Erro ao carregar ficha."));
    }
  );
}

export function firebaseSubscribeAllSheets(
  onList: (records: SheetRecord[]) => void
): () => void {
  const { db } = ensureFirebase();
  return onSnapshot(collection(db, "sheets"), (snap) => {
    const records: SheetRecord[] = [];
    snap.forEach((d) => {
      const data = d.data() as SheetRecord;
      records.push({
        ...data,
        ownerId: data.ownerId || d.id,
        sheet: sanitizeSheet(data.sheet),
      });
    });
    records.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    onList(records);
  });
}

export async function firebaseDeleteSheet(ownerId: string): Promise<void> {
  const { db } = ensureFirebase();
  await deleteDoc(doc(db, "sheets", ownerId));
}
