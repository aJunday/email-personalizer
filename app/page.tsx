"use client";

import { useMemo, useState } from "react";

type Tone = "friendly" | "confident" | "direct" | "warm" | "casual";

type ApiOk = {
  ok: true;
  output: {
    subjectLines: string[];
    linkedinMessage?: string;
    coldEmail: { subject: string; body: string };
    followUpEmail: { subject: string; body: string };
    rejectionEmail?: { subject: string; body: string };
    notes?: string[];
  };
};

type ApiErr = { ok: false; error: string };
type ApiResponse = ApiOk | ApiErr;

export default function Home() {
  const [loading, setLoading] = useState(false);

  const [linkedinText, setLinkedinText] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [roleName, setRoleName] = useState("");
  const [recruiterName, setRecruiterName] = useState("");
  const [tone, setTone] = useState<Tone>("friendly");

  const [resp, setResp] = useState<ApiOk | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [debug, setDebug] = useState<string | null>(null);

  const chars = linkedinText.trim().length;

  // ✅ No 50-char minimum. Just require something + company + role.
  const canGenerate = useMemo(() => {
    return (
      linkedinText.trim().length >= 1 &&
      companyName.trim().length >= 2 &&
      roleName.trim().length >= 2
    );
  }, [linkedinText, companyName, roleName]);

  async function generate() {
    setLoading(true);
    setError(null);
    setDebug(null);
    setResp(null);

    const payload = {
      linkedinText: linkedinText.trim(),
      companyName: companyName.trim(),
      roleName: roleName.trim(),
      recruiterName: recruiterName.trim() ? recruiterName.trim() : undefined,
      tone, // must match schema enum
    };

    try {
      const res = await fetch("/api/generate-outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const raw = await res.text();

      // ✅ Only show debug when something fails
      if (!res.ok) {
        setDebug(`HTTP ${res.status}\n\n${raw}`);
        setError(`Server error ${res.status}. See debug.`);
        return;
      }

      let json: ApiResponse;
      try {
        json = JSON.parse(raw) as ApiResponse;
      } catch {
        setDebug(`HTTP ${res.status}\n\n${raw}`);
        setError("Server returned non-JSON. See debug.");
        return;
      }

      if (json.ok === false) {
        setDebug(`HTTP ${res.status}\n\n${raw}`);
        setError(json.error || "API error.");
        return;
      }

      // ✅ success
      setResp(json);
      setDebug(null);
    } catch (e: any) {
      setError("Fetch failed. Check console.");
      setDebug(String(e?.message || e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen px-6 py-10">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-6">
          Candidate Outreach <span className="text-accent">Studio</span> ✉️
        </h1>

        {/* FORM */}
        <div className="glass p-6 grid gap-6">
          <label className="grid gap-2">
            <span className="label-yellow">LinkedIn Profile (paste text or URL)</span>

            {/* ✅ Soft hint only (no minimum) */}
            <div className="flex items-center justify-between text-xs opacity-70">
              <span>More detail = better personalization (optional)</span>
              <span>{chars} characters</span>
            </div>

            <textarea
              value={linkedinText}
              onChange={(e) => setLinkedinText(e.target.value)}
              placeholder="Paste candidate LinkedIn summary / experience OR just a LinkedIn URL…"
              className="input-dark min-h-[140px] resize-y"
            />
          </label>

          <div className="grid md:grid-cols-2 gap-4">
            <label className="grid gap-2">
              <span className="label-yellow">Company</span>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Stripe"
                className="input-dark"
              />
            </label>

            <label className="grid gap-2">
              <span className="label-yellow">Role</span>
              <input
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                placeholder="Software Engineer"
                className="input-dark"
              />
            </label>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <label className="grid gap-2">
              <span className="label-yellow">Recruiter name (optional)</span>
              <input
                value={recruiterName}
                onChange={(e) => setRecruiterName(e.target.value)}
                placeholder="Ava"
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

            <div className="flex items-end">
              <button
                onClick={generate}
                disabled={loading || !canGenerate}
                className="btn-glow px-7 py-3 disabled:opacity-60 disabled:cursor-not-allowed w-full"
              >
                {loading ? "Generating..." : "Generate"}
              </button>
            </div>
          </div>

          {!canGenerate && (
            <p className="text-sm opacity-70">
              Enter LinkedIn text/URL + company + role to enable Generate.
            </p>
          )}
        </div>

        {/* ERRORS */}
        {error && <p className="text-red-400 mt-4 font-semibold">{error}</p>}

        {/* OUTPUT */}
        {resp?.ok && (
          <div className="mt-6 grid gap-4 animate-fade-up">
            <div className="glass p-5">
              <h2 className="text-xl font-extrabold text-yellow-300 m-0">
                Subject Lines
              </h2>
              <ul className="mt-3 list-disc pl-6">
                {resp.output.subjectLines?.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            {resp.output.linkedinMessage && (
              <div className="glass p-5">
                <h2 className="text-xl font-extrabold text-yellow-300 m-0">
                  LinkedIn Message
                </h2>
                <pre className="mt-3 whitespace-pre-wrap leading-7">
                  {resp.output.linkedinMessage}
                </pre>
              </div>
            )}

            <div className="glass p-5">
              <h2 className="text-xl font-extrabold text-yellow-300 m-0">
                Cold Email
              </h2>
              <p className="mt-3 text-sm opacity-80">
                <b>Subject:</b> {resp.output.coldEmail.subject}
              </p>
              <pre className="mt-3 whitespace-pre-wrap leading-7">
                {resp.output.coldEmail.body}
              </pre>
            </div>

            <div className="glass p-5">
              <h2 className="text-xl font-extrabold text-yellow-300 m-0">
                Follow-up Email
              </h2>
              <p className="mt-3 text-sm opacity-80">
                <b>Subject:</b> {resp.output.followUpEmail.subject}
              </p>
              <pre className="mt-3 whitespace-pre-wrap leading-7">
                {resp.output.followUpEmail.body}
              </pre>
            </div>

            {resp.output.rejectionEmail && (
              <div className="glass p-5">
                <h2 className="text-xl font-extrabold text-yellow-300 m-0">
                  Rejection Email
                </h2>
                <p className="mt-3 text-sm opacity-80">
                  <b>Subject:</b> {resp.output.rejectionEmail.subject}
                </p>
                <pre className="mt-3 whitespace-pre-wrap leading-7">
                  {resp.output.rejectionEmail.body}
                </pre>
              </div>
            )}
          </div>
        )}

        {/* DEBUG (only when error happens) */}
        {debug && (
          <div className="glass p-5 mt-6">
            <h2 className="text-xl font-extrabold text-yellow-300 m-0">Debug</h2>
            <pre className="mt-3 whitespace-pre-wrap text-xs opacity-90">
              {debug}
            </pre>
          </div>
        )}
      </div>

      {/* Keep dropdown readable + labels consistent with your style */}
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
