import { useEffect, useState } from "react";
import { Button, Card, Input, Label, Select, Textarea } from "../design-system/Primitives";
import { useToast } from "../design-system/Feedback";
import { settingsRepository } from "../storage/userStorage";
import { EMPTY_SETTINGS, type UserSettings } from "../types/models";

export function SettingsPage() {
  const [settings, setSettings] = useState<UserSettings>(EMPTY_SETTINGS);
  const { push } = useToast();

  useEffect(() => {
    settingsRepository.get().then(setSettings);
  }, []);

  function set<K extends keyof UserSettings>(key: K, value: UserSettings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    await settingsRepository.save(settings);
    push("Settings saved", "success");
  }

  return (
    <div className="max-w-2xl mx-auto px-5 py-10">
      <h1 className="text-[24px] font-semibold mb-1.5">Settings</h1>
      <p className="text-[13.5px] text-[var(--text-dim)] mb-8">
        Optional context used in your proposals. Skip anything you'd rather leave out — ProposalSpark never
        invents this on your behalf.
      </p>

      <Card className="p-5 space-y-4">
        <Row>
          <Field label="Name">
            <Input value={settings.name ?? ""} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Business / Agency">
            <Input value={settings.business ?? ""} onChange={(e) => set("business", e.target.value)} />
          </Field>
        </Row>
        <Row>
          <Field label="Role">
            <Input value={settings.role ?? ""} onChange={(e) => set("role", e.target.value)} />
          </Field>
          <Field label="Portfolio URL">
            <Input value={settings.portfolioUrl ?? ""} onChange={(e) => set("portfolioUrl", e.target.value)} />
          </Field>
        </Row>
        <Field label="Skills">
          <Input
            placeholder="e.g. Shopify, Klaviyo, conversion optimization"
            value={settings.skills ?? ""}
            onChange={(e) => set("skills", e.target.value)}
          />
        </Field>
        <Field label="Bio / Experience">
          <Textarea rows={3} value={settings.bio ?? ""} onChange={(e) => set("bio", e.target.value)} />
        </Field>
        <Row>
          <Field label="Currency">
            <Select value={settings.currency ?? "USD"} onChange={(e) => set("currency", e.target.value)}>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="CAD">CAD</option>
              <option value="AUD">AUD</option>
            </Select>
          </Field>
          <Field label="Default Rate">
            <Input placeholder="e.g. $75/hr" value={settings.defaultRate ?? ""} onChange={(e) => set("defaultRate", e.target.value)} />
          </Field>
        </Row>
        <Row>
          <Field label="Minimum Project Price">
            <Input value={settings.minimumPrice ?? ""} onChange={(e) => set("minimumPrice", e.target.value)} />
          </Field>
          <Field label="Default Proposal Length">
            <Select
              value={settings.defaultLength ?? "detailed"}
              onChange={(e) => set("defaultLength", e.target.value as UserSettings["defaultLength"])}
            >
              <option value="short">Concise</option>
              <option value="detailed">Standard</option>
              <option value="sow">Detailed / SOW</option>
            </Select>
          </Field>
        </Row>
        <div className="pt-2">
          <Button variant="primary" onClick={save}>
            Save Settings
          </Button>
        </div>
      </Card>
    </div>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
    </div>
  );
}
