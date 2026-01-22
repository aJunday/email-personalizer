import { z } from "zod";

export const OutreachInputSchema = z.object({
  linkedinText: z.string().min(50, "Paste more of the LinkedIn profile (at least ~50 chars)."),
  companyName: z.string().min(2, "Company name is required."),
  roleName: z.string().min(2, "Role is required."),
  recruiterName: z.string().optional(),
  tone: z.enum(["friendly", "confident", "direct", "warm", "casual"]),
});
