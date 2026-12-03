import { describe, it, expect } from "vitest";
import { leadSchema } from "@/lib/leads/schema";
import { toRating } from "@/lib/leads/types";

const valid = { name: "Jane Doe", phone: "+372 5555 5555", email: "jane@acme.com", company: "Acme", industry: "Finance", monthly_revenue: "€500k+", goals: "Grow inbound leads" };

describe("lead form rules", () => {
  it("accepts a complete lead", () => expect(leadSchema.safeParse(valid).success).toBe(true));
  it("rejects a bad email", () => expect(leadSchema.safeParse({ ...valid, email: "nope" }).success).toBe(false));
  it("rejects a bad phone", () => expect(leadSchema.safeParse({ ...valid, phone: "abc" }).success).toBe(false));
  it("normalises AI scores", () => { expect(toRating("HOT")).toBe("hot"); expect(toRating("maybe")).toBeNull(); });
});
