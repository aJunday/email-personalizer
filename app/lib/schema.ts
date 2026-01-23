import { z } from "zod";

export const OutreachInputSchema = z.object({
  linkedinText: z.string().min(1, "LinkedIn text or URL is required."),
  companyName: z.string().min(2, "Company name is required."),
  roleName: z.string().min(2, "Role is required."),
  recruiterName: z.string().optional(),
  tone: z.enum(["friendly", "confident", "direct", "warm", "casual"]),
});
