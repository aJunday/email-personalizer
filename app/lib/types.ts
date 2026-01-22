export type Tone = "friendly" | "confident" | "direct" | "warm" | "casual";

export type OutreachInput = {
  linkedinText: string;     // pasted profile content
  companyName: string;      // target company
  roleName: string;         // target role
  recruiterName?: string;   // optional
  tone: Tone;
};

export type OutreachOutput = {
  subjectLines: string[];         // 5
  linkedinMessage: string;        // short DM
  coldEmail: {
    subject: string;
    body: string;
  };
  followUpEmail: {
    subject: string;
    body: string;
  };
  notes: string[]; // quick tips + customization suggestions
};

export type ApiResponse =
  | { ok: true; output: OutreachOutput }
  | { ok: false; error: string };
