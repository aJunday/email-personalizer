"use client";

import { useMemo, useState } from "react";

type Tone = "friendly" | "confident" | "direct" | "warm" | "casual";

type Output = {
  subjectLines: string[];
  coldMessage: string; // linkedin message
  followUp: string; // follow-up email body
  rejectionEmail?: string; // optional rejection email body
};

export default function Home() {
  const [loading, setLoading] = useState(false);

  const [linkedinText, setLinkedinText] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [roleName, setRoleName] = useState("");
  const [recruiterName, setRecruiterName] = useState("");
  const [tone, setTone] = useState<Tone>("friendly");

  const [out, setOut] = useState<Output | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [debug, setDebug] = useState<string | null>(null);

  // ✅ must match schema min length so it doesn't feel like "max 50"
  const minLinkedinChars = 50;

  const canGenerate = useMemo(() => {
    return (
      linkedinText.trim().length >= minLinkedinChars &&
      companyName.trim().length >= 2 &&
      roleName.trim().length >= 2
    );
  }, [linkedinText, companyName, roleName]);

  async function generate() {
    setLoading(true);
    setError(null);
    setDebug(null);
    setOut(null);

    // ✅ MUST match Zod schema keys
    const payload = {
      linkedinText: linkedinText.trim(),
      companyName: companyName.trim(),
      roleName: roleName.trim(),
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
      setDebug(`HTTP ${res.status}\n\n${text}`);

      if (!res.ok) {
        setError(`Server error ${res.status}. Check debug below.`);
        return;
      }

      let json: any;
      try {
        json = JSON.parse(text);
      } catch {
        setError("Server returned non-JSON. Check debug below.");
        return;
      }

      if (json?.ok === false) {
        setError(json.error || "API error.");
        return;
      }

      // ✅ API returns { ok: true, output: {...} }
      const output = json?.output ?? json;

      // Normalize to our UI shape
      const normalized: Output = {
        subjectLines: output?.subjectLines ?? [],
        coldMessage:
          output?.coldMessage ??
          output?.linkedinMessage ??
          output?.linkedin_message ??
          "",
        followUp:
          output?.followUp ??
          output?.followUpEmail?.body ??
          output?.followUpEmail ??
          output?.follow_up ??
          "",
        rejectionEmail:
          output?.rejectionEmail?.body ??
          output?.rejectionEmail ??
          output?.rejection_email ??
          undefined,
      };

      if (!normalized.coldMessage || !normalized.followUp) {
        setError("Output missing fields. Check debug below.");
        return;
      }

      setOut(normalized);
    } catch (e: any) {
      console.error(e);
      setError("Fetch failed (check console).");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen px-6 py-10">
      <div className="max-w-5xl mx-auto">
        {/* ✅ New creative heading (company-focused) */}
        <h1 className="text-4xl md:text-5xl font-extrabold mb-2">
          Recruiter Outreach Generator <span className="text-accent">for Companies</span> ⚡
        </h1>
        <p className="opacity-80 mb-6">
          Paste a LinkedIn profile + pick a company and role — get subject lines, a LinkedIn DM, a cold email, and a follow-up.
        </p>

        {/* FORM */}
        <div className="glass p-6 grid gap-6">
          <div className="grid gap-3">
            <label className="grid gap-2">
              <span className="label-blue font-extrabold">
                LinkedIn Text (About + experience bullets){" "}
                <span className="opacity-70 font-semibold">
                  ({linkedinText.trim().length}/{minLinkedinChars} min)
                </span>
              </span>

              <textarea
                value={linkedinText}
                onChange={(e) => setLinkedinText(e.target.value)}
                placeholder="Paste LinkedIn About + 2–3 experience bullets (50+ characters)…"
                className="input-dark min-h-[160px] resize-y"
              />
              {linkedinText.trim().length < minLinkedinChars && (
                <span className="text-xs opacity-70">
                  Add about{" "}
                  <b>{minLinkedinChars - linkedinText.trim().length}</b> more characters.
                </span>
              )}
            </label>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <label className="grid gap-2">
              <span className="label-violet font-extrabold">Company</span>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Stripe"
                className="input-dark"
              />
            </label>

            <label className="grid gap-2">
              <span className="label-cyan font-extrabold">Role</span>
              <input
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                placeholder="Software Engineer"
                className="input-dark"
              />
            </label>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <label className="grid gap-2">
              <span className="label-emerald font-extrabold">
                Recruiter name <span className="opacity-70 font-semibold">(optional)</span>
              </span>
              <input
                value={recruiterName}
                onChange={(e) => setRecruiterName(e.target.value)}
                placeholder="Ava"
                className="input-dark"
              />
            </label>

            <label className="grid gap-2">
              <span className="label-pink font-extrabold">Tone</span>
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
                Needs: LinkedIn text (50+), company, and role.
              </span>
            )}
          </div>
        </div>

        {/* ERRORS */}
        {error && <p className="text-red-400 mt-4 font-semibold">{error}</p>}

        {/* OUTPUT */}
        {out && (
          <div className="mt-6 grid gap-4 animate-fade-up">
            <div className="glass p-5">
              <h2 className="text-xl font-extrabold text-sky-300 m-0">
                Subject Lines
              </h2>
              <ul className="mt-3 list-disc pl-6">
                {out.subjectLines?.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="glass p-5">
              <h2 className="text-xl font-extrabold text-sky-300 m-0">
                LinkedIn Message
              </h2>
              <pre className="mt-3 whitespace-pre-wrap leading-7">
                {out.coldMessage}
              </pre>
            </div>

            <div className="glass p-5">
              <h2 className="text-xl font-extrabold text-sky-300 m-0">
                Follow-up Email
              </h2>
              <pre className="mt-3 whitespace-pre-wrap leading-7">
                {out.followUp}
              </pre>
            </div>

            {/* Optional rejection email (if your API returns it) */}
            {out.rejectionEmail && (
              <div className="glass p-5">
                <h2 className="text-xl font-extrabold text-sky-300 m-0">
                  Rejection Email (optional)
                </h2>
                <pre className="mt-3 whitespace-pre-wrap leading-7">
                  {out.rejectionEmail}
                </pre>
              </div>
            )}
          </div>
        )}

        {/* DEBUG */}
        {debug && (
          <div className="glass p-5 mt-6">
            <h2 className="text-xl font-extrabold text-sky-300 m-0">Debug</h2>
            <pre className="mt-3 whitespace-pre-wrap text-xs opacity-90">
              {debug}
            </pre>
          </div>
        )}
      </div>

      {/* Global helpers (keeps dropdown readable + label colors) */}
      <style jsx global>{`
        .input-dark {
          padding: 10px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.2);
          background: rgba(255, 255, 255, 0.04);
          color: white;
          outline: none;
        }
        .input-dark:focus {
          border-color: rgba(125, 211, 252, 0.6);
          box-shadow: 0 0 0 4px rgba(56, 189, 248, 0.12);
        }

        /* Fix dropdown options being invisible on Windows */
        .input-dark option {
          color: #0b1220;
          background: #ffffff;
        }

        /* Label colors (each different) */
        .label-blue {
          color: #60a5fa; /* blue */
        }
        .label-violet {
          color: #a78bfa; /* violet */
        }
        .label-cyan {
          color: #22d3ee; /* cyan */
        }
        .label-emerald {
          color: #34d399; /* emerald */
        }
        .label-pink {
          color: #f472b6; /* pink */
        }
      `}</style>
    </main>
  );
}
