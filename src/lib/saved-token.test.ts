import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { istDateTime } from "@/domain";
import { saveToken, savedToken } from "./saved-token";

const morning = istDateTime("2026-11-24", "10:00");

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
});
afterEach(() => vi.unstubAllGlobals());

it("keeps the token for the same clinic and day only", () => {
  saveToken("qr1", "tok", morning);
  expect(savedToken("qr1", istDateTime("2026-11-24", "18:00"))).toBe("tok");
  expect(savedToken("qr2", morning)).toBeNull();
  expect(savedToken("qr1", istDateTime("2026-11-25", "10:00"))).toBeNull();
});

it("gives nothing when storage is off or holds something else", () => {
  localStorage.setItem("carequeue-token-qr1", "not json");
  expect(savedToken("qr1", morning)).toBeNull();
  vi.stubGlobal("localStorage", undefined);
  saveToken("qr1", "tok", morning);
  expect(savedToken("qr1", morning)).toBeNull();
});
