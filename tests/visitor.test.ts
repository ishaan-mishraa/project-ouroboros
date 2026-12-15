import { expect, it } from "vitest";
import { visitorNetwork } from "@/lib/visitor";

it("treats one IPv6 block as one visitor", () => {
  const home = visitorNetwork("2401:4900:1c2a:7f00:1::5");
  expect(home).toBe("2401:4900:1c2a:7f00::/64");
  expect(visitorNetwork("2401:4900:1C2A:7F00:ffff:ffff:ffff:ffff")).toBe(home);
  expect(visitorNetwork("2401:4900:1c2a:7f01::5")).not.toBe(home);
  expect(visitorNetwork("2001:db8::1")).toBe("2001:db8:0:0::/64");
  expect(visitorNetwork("::1")).toBe("0:0:0:0::/64");
});

it("keeps IPv4 addresses apart", () => {
  expect(visitorNetwork("203.0.113.7")).toBe("203.0.113.7");
  expect(visitorNetwork("::ffff:203.0.113.7")).toBe("203.0.113.7");
  expect(visitorNetwork("unknown")).toBe("unknown");
});
