import { Link } from "react-router-dom";
import { Button, Card } from "../design-system/Primitives";

export function PricingPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 py-14 text-center">
      <h1 className="text-[30px] font-semibold mb-2">Simple pricing</h1>
      <p className="text-[14px] text-[var(--text-dim)] mb-10">Start free. Upgrade when it's paying for itself.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-left">
        <Card className="p-6">
          <h2 className="text-[16px] font-semibold mb-1">Free</h2>
          <p className="text-[26px] font-semibold mb-4">$0</p>
          <ul className="space-y-2 text-[13px] text-[var(--text-dim)] mb-6">
            <li>Limited AI generations / month</li>
            <li>Core proposal formats</li>
            <li>Saved proposal library</li>
          </ul>
          <Link to="/app">
            <Button variant="secondary" className="w-full">
              Start free
            </Button>
          </Link>
        </Card>

        <Card className="p-6 border-[var(--accent)]">
          <h2 className="text-[16px] font-semibold mb-1 text-[var(--accent-soft)]">Pro</h2>
          <p className="text-[26px] font-semibold mb-4">$19<span className="text-[13px] text-[var(--text-faint)] font-normal">/mo early access</span></p>
          <ul className="space-y-2 text-[13px] text-[var(--text-dim)] mb-6">
            <li>Unlimited AI generations</li>
            <li>Full refinement toolkit</li>
            <li>Priority export formats</li>
          </ul>
          <Button variant="primary" className="w-full" disabled title="Billing isn't connected yet">
            Go Pro — coming soon
          </Button>
        </Card>
      </div>

      <p className="mono text-[11px] text-[var(--text-faint)] mt-6">
        Billing isn't wired up yet in this build — the Free tier is fully usable today. We won't claim Pro is
        live until checkout actually works.
      </p>
    </div>
  );
}
