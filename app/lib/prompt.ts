// app/lib/prompt.ts
import type { OutreachInput } from "@/app/lib/types";

export function buildOutreachPrompt(input: OutreachInput) {
  const recruiterLine = input.recruiterName?.trim()
    ? `Recruiter name (if used in greeting): ${input.recruiterName.trim()}`
    : `Recruiter name: (not provided)`;

  return `
You are an expert recruiter/outreach writer.

Write outreach content for a candidate applying to a role.

TONE: ${input.tone}
COMPANY: ${input.companyName}
ROLE: ${input.roleName}
${recruiterLine}

CANDIDATE LINKEDIN TEXT (raw paste):
"""
${input.linkedinText}
"""

Hard rules:
- Output STRICT JSON only (no markdown, no commentary).
- Do not invent specific companies/teams/projects that are not present in the LinkedIn text.
- Keep each message concise, human, and non-cringe.
- Use strong personalization based ONLY on the LinkedIn text.

Return this exact JSON shape:

{
  "subjectLines": string[3],
  "linkedinMessage": string,
  "coldEmail": { "subject": string, "body": string },
  "followUpEmail": { "subject": string, "body": string },
  "rejectionEmail": { "subject": string, "body": string },
  "notes": string[]
}

Content requirements:

1) subjectLines:
- 5 subject lines for the cold email
- Short (3–8 words)
- No clickbait

2) linkedinMessage:
- A short LinkedIn DM (max ~500 chars)
- Friendly opener + 1 personalized line + clear CTA (15-min chat)
- If recruiterName is provided, you may use it in greeting.

3) coldEmail:
- Subject + body
- Body should be 90–160 words
- Personalized 1–2 lines based on LinkedIn
- Ask for a quick call + include a simple CTA question

4) followUpEmail:
- Subject + body
- Assume no response after 4–6 days
- Keep it short (50–120 words), polite, not pushy

5) rejectionEmail:
- Subject + body
- Polite and professional rejection (no harsh tone)
- Clearly state not moving forward "at this time"
- Avoid false promises like “we will definitely reach out”
- Optional: encourage applying in the future / keep door open

6) notes:
- Bullet-style suggestions (as strings) on where the user can further customize.
- Examples: “Swap in a specific project name from your LinkedIn” etc.

Return valid JSON only.
`.trim();
}
