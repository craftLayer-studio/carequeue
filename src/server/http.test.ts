import { expect, it } from "vitest";
import { clientIp } from "./http";

it("uses the address Cloudflare sets for rate limits, not one the caller can type", () => {
  const request = (headers: Record<string, string>) => new Request("https://clinic.test", { headers });
  expect(clientIp(request({ "cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "1.1.1.1" }))).toBe("203.0.113.7");
  expect(clientIp(request({ "x-forwarded-for": "10.0.0.1, 10.0.0.2" }))).toBe("10.0.0.1");
  expect(clientIp(request({ "x-real-ip": "10.9.9.9" }))).toBe("local");
  expect(clientIp(request({}))).toBe("local");
});
