import { z } from "zod";
import { INDUSTRIES, REVENUE_RANGES } from "./types";

export const leadSchema = z.object({
  full_name: z.string().trim().min(2, "Please enter your full name").max(100),
  phone: z.string().trim().regex(/^\+?[0-9\s()-]{7,20}$/, "Please enter a valid phone number"),
  email: z.string().trim().email("Please enter a valid email").max(255),
  company: z.string().trim().min(1, "Please enter your company name").max(120),
  industry: z.enum(INDUSTRIES, { message: "Please choose an industry" }),
  monthly_revenue: z.enum(REVENUE_RANGES, { message: "Please choose a revenue range" }),
  goal: z.string().trim().min(10, "Tell us a bit more (at least 10 characters)").max(1000),
});
export type LeadFormValues = z.infer<typeof leadSchema>;
