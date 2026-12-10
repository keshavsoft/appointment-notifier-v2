import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DATA_DIRECTORY = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../data");
const DEFAULT_STORE_PATH = resolve(DATA_DIRECTORY, "displays-v12.json");
const LEGACY_STORE_PATH = resolve(DATA_DIRECTORY, "displays.json");

function createEmptyStore() {
  return { nextHuid: 1, displays: {} };
}

function cleanDisplay(oid, record) {
  return {
    oid,
    huid: record.huid,
    createdAt: typeof record.createdAt === "string" ? record.createdAt : new Date().toISOString(),
    updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : new Date().toISOString()
  };
}

export function createDisplayStore(filePath = DEFAULT_STORE_PATH) {
  let cache = null;

  function load() {
    if (cache) return cache;
    const sourcePath = existsSync(filePath)
      ? filePath
      : filePath === DEFAULT_STORE_PATH && existsSync(LEGACY_STORE_PATH)
        ? LEGACY_STORE_PATH
        : null;
    if (!sourcePath) {
      cache = createEmptyStore();
      return cache;
    }

    let raw;
    try {
      raw = JSON.parse(readFileSync(sourcePath, "utf8"));
    } catch {
      cache = createEmptyStore();
      return cache;
    }

    const rawDisplays = raw?.displays && typeof raw.displays === "object" ? Object.entries(raw.displays) : [];
    const requiresMigration = Object.hasOwn(raw || {}, "nextChannelId") || rawDisplays.some(([, item]) =>
      item && typeof item === "object" && (Object.hasOwn(item, "channelId") || Object.hasOwn(item, "doctorHuid"))
    );
    const largestHuid = rawDisplays.reduce((largest, [, item]) => {
      const huid = Number(item?.huid);
      return Number.isSafeInteger(huid) && huid > largest ? huid : largest;
    }, 0);
    let nextHuid = Math.max(
      Number.isSafeInteger(raw?.nextHuid) && raw.nextHuid >= 1 ? raw.nextHuid : 1,
      largestHuid + 1
    );
    const displays = {};
    for (const [key, item] of rawDisplays) {
      if (!item || typeof item !== "object") continue;
      const oid = String(item.oid || key).trim();
      if (!oid) continue;
      let huid = Number(item.huid);
      if (!Number.isSafeInteger(huid) || huid < 1) huid = nextHuid++;
      displays[oid] = cleanDisplay(oid, { ...item, huid });
    }

    cache = { nextHuid, displays };
    if (sourcePath === LEGACY_STORE_PATH || requiresMigration) save();
    return cache;
  }

  function save() {
    const data = load();
    mkdirSync(dirname(filePath), { recursive: true });
    writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n", "utf8");
  }

  function getDisplay(oid) {
    const key = String(oid || "").trim();
    if (!key) return null;
    const record = load().displays[key];
    return record ? { ...record } : null;
  }

  function getDisplayByHuid(huid) {
    const numericHuid = Number(huid);
    if (!Number.isSafeInteger(numericHuid) || numericHuid < 1) return null;
    const record = Object.values(load().displays).find((item) => item.huid === numericHuid);
    return record ? { ...record } : null;
  }

  function createDisplay(oid) {
    const store = load();
    const now = new Date().toISOString();
    const record = { oid, huid: store.nextHuid++, createdAt: now, updatedAt: now };
    store.displays[oid] = record;
    save();
    return { ...record };
  }

  function allocateHuid() {
    const store = load();
    const huid = store.nextHuid++;
    save();
    return huid;
  }

  function deleteDisplay(oid) {
    const store = load();
    const key = String(oid || "").trim();
    if (!key || !store.displays[key]) return false;
    delete store.displays[key];
    save();
    return true;
  }

  function listDisplays() {
    return Object.values(load().displays).map((record) => ({ ...record }));
  }

  function peekNextHuid() {
    return load().nextHuid;
  }

  function reset() {
    cache = createEmptyStore();
    save();
  }

  return {
    filePath,
    getDisplay,
    getDisplayByHuid,
    createDisplay,
    allocateHuid,
    deleteDisplay,
    listDisplays,
    peekNextHuid,
    reset
  };
}

export const defaultDisplayStore = createDisplayStore();
