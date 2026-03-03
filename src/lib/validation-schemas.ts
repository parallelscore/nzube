import { z } from "zod";

// Agent registration
export const agentSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be under 100 characters"),
  description: z.string().max(500, "Description must be under 500 characters").optional(),
  owner: z.string().max(100).optional(),
  ownerEmail: z.string().email("Invalid email").max(255).optional().or(z.literal("")),
  trustLevel: z.enum(["new", "trusted"]),
});

// Policy creation
export const policySchema = z.object({
  name: z.string().trim().min(1, "Policy name is required").max(200, "Name must be under 200 characters"),
  description: z.string().max(1000, "Description must be under 1000 characters").optional(),
  tier: z.enum(["safety", "compliance"]),
  severity: z.enum(["critical", "high", "medium", "low"]),
  ruleValue: z.string().max(500, "Rule value must be under 500 characters").optional(),
});

// Waitlist submission
export const waitlistSchema = z.object({
  fullName: z.string().trim().min(1, "Name is required").max(100, "Name must be under 100 characters"),
  workEmail: z.string().trim().email("Please enter a valid work email").max(255),
  company: z.string().trim().min(1, "Company is required").max(100, "Company must be under 100 characters"),
  role: z.string().min(1, "Please select your role"),
  agentCount: z.string().min(1, "Please select agent count"),
});
