// app/page.tsx
"use client";

import { useMemo, useState } from "react";

type Tone = "friendly" | "confident" | "direct" | "warm" | "casual";

type Output = {
  subjectLines: string[];
  linkedinMessage: string;
  coldEmail: { subject: string; body: string };
  followUpEmail: { subject: string; body: string };
  rejectionEmail: { subject: string; body: string };
  notes?: string[];
};

export default function Home() {
  const [loading, setLoading] = useState(false);

  // ✅ Match your Zod schema keys
  const [linkedinText, setLinkedinText] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [roleName, setRoleName] = useState("");
  const [recruiterName, setRecruiterName] = useState("");
  const [tone, setTone] = useState<Tone>("friendly");

  const [out, setOut] = useState<Output | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [debug, setDebug] = useState<string | null>(null);

  // ✅ Schema requires linkedinText 50+ chars, company/role min 2
  const canGenerate = useMemo(() => {
    return (
      linkedinText.trim().length >= 50 &&
      companyName.trim().length >= 2 &&
      roleName.trim().length >= 2
    );
  }, [linkedinText, companyName, roleName]);

  async function generate() {
    setLoading(true);
    setError(null);
    setOut(null);
    setDebug(null);

    const payload = {
      linkedinText,
      companyName,
      roleName,
      recruiterName: recruiterName.trim() ? recruiterName.trim() : undefined,
      tone,
    };

    try {
      const res = await fetch("/api/generate-outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const text = await res.text();

      if (!res.ok) {
        setDebug(`HTTP ${res.status}\n\n${text}`);
        setError(`Server error ${res.status}. Check debug below.`);
        return;
      }

      let json: any;
      try {
        json = JSON.parse(text);
      } catch {
        setDebug(`HTTP ${res.status}\n\n${text}`);
        setError("Server returned non-JSON. Check debug below.");
        return;
      }

      if (json?.ok === false) {
        setDebug(`HTTP ${res.status}\n\n${text}`);
        setError(json.error || "API error.");
        return;
      }

      // API returns { ok: true, output: {...} }
      const output = (json.output ?? json) as Output;

      // Validate minimum required fields
      const ok =
        Array.isArray(output.subjectLines) &&
        output.subjectLines.length > 0 &&
        typeof output.linkedinMessage === "string" &&
        typeof output.coldEmail?.subject === "string" &&
        typeof output.coldEmail?.body === "string" &&
        typeof output.followUpEmail?.subject === "string" &&
        typeof output.followUpEmail?.body === "string" &&
        typeof output.rejectionEmail?.subject === "string" &&
        typeof output.rejectionEmail?.body === "string";

      if (!ok) {
        setDebug(`HTTP ${res.status}\n\n${text}`);
        setError("Output missing fields. Check debug below.");
        return;
      }

      setOut(output);
    } catch (e: any) {
      console.error(e);
      setError("Fetch failed (check console).");
    } finally {
      setLoading(false);
    }
  }

  function SectionTitle({ children }: { children: React.ReactNode }) {
    return (
      <h2 className="text-xl font-extrabold text-yellow-300 m-0">{children}</h2>
    );
  }

  return (
    <main className="min-h-screen px-6 py-10">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-6">
          Cold Email <span className="text-accent">Personalizer</span> ✉️
        </h1>

        {/* FORM */}
        <div className="glass p-6 grid gap-6">
          <label className="grid gap-2">
            <span className="label-yellow">
              LinkedIn Text (paste About + experience bullets)
            </span>
            <textarea
              value={linkedinText}
              onChange={(e) => setLinkedinText(e.target.value)}
              placeholder="Paste LinkedIn About + 2–3 experience bullets (50+ characters)…"
              className="input-dark min-h-[170px] resize-y"
            />
 <span className="text-xs opacity-70">
  Minimum 50 characters • You have{" "}
  <b className={linkedinText.trim().length >= 50 ? "text-green-400" : "text-red-300"}>
    {linkedinText.trim().length}
  </b>
  {linkedinText.trim().length >= 50
    ? " ✅"
    : ` (need ${50 - linkedinText.trim().length} more)`}
</span>

          </label>

          <div className="grid md:grid-cols-2 gap-4">
            <label className="grid gap-2">
              <span className="label-yellow">Company Name</span>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Stripe"
                className="input-dark"
              />
            </label>

            <label className="grid gap-2">
              <span className="label-yellow">Role Name</span>
              <input
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                placeholder="Software Engineer Intern"
                className="input-dark"
              />
            </label>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <label className="grid gap-2">
              <span className="label-yellow">Recruiter Name (optional)</span>
              <input
                value={recruiterName}
                onChange={(e) => setRecruiterName(e.target.value)}
                placeholder="Alex"
                className="input-dark"
              />
            </label>

            <label className="grid gap-2">
              <span className="label-yellow">Tone</span>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as Tone)}
                className="input-dark"
              >
                <option value="friendly">Friendly</option>
                <option value="confident">Confident</option>
                <option value="direct">Direct</option>
                <option value="warm">Warm</option>
                <option value="casual">Casual</option>
              </select>
            </label>
          </div>

          <div className="flex gap-3 items-center flex-wrap">
            <button
              onClick={generate}
              disabled={loading || !canGenerate}
              className="btn-glow px-7 py-3 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Generating..." : "Generate outreach"}
            </button>

            {!canGenerate && (
              <span className="text-sm opacity-70">
                Needs: LinkedIn text 50+ chars + company + role
              </span>
            )}
          </div>
        </div>

        {error && <p className="text-red-400 mt-4 font-semibold">{error}</p>}

        {/* OUTPUT */}
        {out && (
          <div className="mt-6 grid gap-4 animate-fade-up">
            <div className="glass p-5">
              <SectionTitle>Subject Lines</SectionTitle>
              <ul className="mt-3 list-disc pl-6">
                {out.subjectLines.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="glass p-5">
              <SectionTitle>LinkedIn Message</SectionTitle>
              <pre className="mt-3 whitespace-pre-wrap leading-7">
                {out.linkedinMessage}
              </pre>
            </div>

            <div className="glass p-5">
              <SectionTitle>Cold Email</SectionTitle>
              <div className="mt-3 text-sm opacity-80">
                <b>Subject:</b> {out.coldEmail.subject}
              </div>
              <pre className="mt-2 whitespace-pre-wrap leading-7">
                {out.coldEmail.body}
              </pre>
            </div>

            <div className="glass p-5">
              <SectionTitle>Follow-up Email</SectionTitle>
              <div className="mt-3 text-sm opacity-80">
                <b>Subject:</b> {out.followUpEmail.subject}
              </div>
              <pre className="mt-2 whitespace-pre-wrap leading-7">
                {out.followUpEmail.body}
              </pre>
            </div>

            <div className="glass p-5">
              <SectionTitle>Rejection Email</SectionTitle>
              <div className="mt-3 text-sm opacity-80">
                <b>Subject:</b> {out.rejectionEmail.subject}
              </div>
              <pre className="mt-2 whitespace-pre-wrap leading-7">
                {out.rejectionEmail.body}
              </pre>
            </div>

            {!!out.notes?.length && (
              <div className="glass p-5">
                <SectionTitle>Notes</SectionTitle>
                <ul className="mt-3 list-disc pl-6">
                  {out.notes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* DEBUG (only appears when there is an error) */}
        {debug && (
          <div className="glass p-5 mt-6">
            <h2 className="text-xl font-extrabold text-yellow-300 m-0">
              Debug
            </h2>
            <pre className="mt-3 whitespace-pre-wrap text-xs opacity-90">
              {debug}
            </pre>
          </div>
        )}
      </div>

      <style jsx global>{`
        .label-yellow {
          font-weight: 900;
          color: #fde047;
        }
        .input-dark {
          padding: 10px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.2);
          background: rgba(255, 255, 255, 0.04);
          color: white;
          outline: none;
        }
        .input-dark option {
          color: black;
          background: white;
        }
      `}</style>
    </main>
  );
}
