import { Link } from "react-router-dom";
import { Button } from "../design-system/Primitives";

export function LandingPage() {
  return (
    <div>
      <header className="border-b border-[var(--border)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-5 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-[14px] sm:text-[15px] shrink-0" style={{ fontFamily: "'Inter Tight',sans-serif" }}>
            <span className="inline-block w-2 h-2 rounded-full shrink-0" style={{ background: "var(--accent)", boxShadow: "0 0 8px var(--accent)" }} />
            ProposalSpark
          </div>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <Link to="/pricing" className="text-[13px] text-[var(--text-dim)] hover:text-[var(--text)] px-2 sm:px-3 py-1.5">
              Pricing
            </Link>
            <Link to="/app">
              <Button variant="primary">Start free</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="max-w-3xl mx-auto px-5 pt-20 pb-16 text-center">
        <div className="mono text-[11.5px] tracking-wider uppercase text-[var(--accent-soft)] mb-4">
          AI proposal engine for freelancers
        </div>
        <h1 className="text-[42px] md:text-[52px] font-semibold mb-5 leading-[1.08]">
          Turn a messy brief into a proposal worth sending
        </h1>
        <p className="text-[15px] text-[var(--text-dim)] max-w-xl mx-auto mb-8 leading-relaxed">
          Paste the client's Upwork post, email, or WhatsApp message. ProposalSpark reads it, prices the work,
          and writes a specific, human proposal — never a generic template.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link to="/app">
            <Button variant="primary" className="px-6 py-3 text-[14px]">
              Create your first proposal
            </Button>
          </Link>
          <Link to="/pricing">
            <Button variant="secondary" className="px-6 py-3 text-[14px]">
              See pricing
            </Button>
          </Link>
        </div>
        <p className="hero-note mono text-[12px] text-[var(--text-faint)] mt-4">
          No credit card. Free tier included.
        </p>
      </section>

      <section className="max-w-5xl mx-auto px-5 pb-24">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FeatureCard
            title="No hallucinated claims"
            body="ProposalSpark only states experience, credentials, or results you actually gave it. If you didn't supply it, it's omitted — never invented."
          />
          <FeatureCard
            title="Real pricing logic"
            body="Three pricing options, reasoned from scope and complexity — labeled as estimates, never presented as market fact."
          />
          <FeatureCard
            title="Rewrites, not appends"
            body="Ask for a stronger opening or a more concise draft and get back a complete revised proposal, with full version history."
          />
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg-panel)] p-5">
      <h3 className="text-[14.5px] font-semibold mb-2">{title}</h3>
      <p className="text-[13px] text-[var(--text-dim)] leading-relaxed">{body}</p>
    </div>
  );
}
