"use client";

import { useState } from "react";
import { Button, Card, CardBody, CardHeader, CardTitle } from "react-bootstrap";
import { toast } from "react-toastify";

import { useI18n } from "@/i18n/I18nProvider";
import { describeError } from "@/lib/errors";
import type { ClinicalValues } from "@/lib/medicines/types";

type Draft = { milk: string; meat: string; rx: "" | "yes" | "no"; notes: string };

const toDraft = (v: ClinicalValues): Draft => ({
  milk: v.withdrawalMilkDays === null ? "" : String(v.withdrawalMilkDays),
  meat: v.withdrawalMeatDays === null ? "" : String(v.withdrawalMeatDays),
  rx: v.prescriptionRequired === null ? "" : v.prescriptionRequired ? "yes" : "no",
  notes: v.doctorNotes ?? "",
});

function parseDays(s: string): { ok: true; v: number | null } | { ok: false } {
  const trimmed = s.trim();
  if (trimmed === "") return { ok: true, v: null };
  if (!/^\d{1,3}$/.test(trimmed)) return { ok: false };
  const num = Number(trimmed);
  return num >= 0 && num <= 365 ? { ok: true, v: num } : { ok: false };
}

export function ClinicalForm({
  idPrefix,
  title,
  description,
  initial,
  onSave,
}: Readonly<{
  idPrefix: string;
  title: string;
  description: string;
  initial: ClinicalValues;
  onSave: (v: ClinicalValues) => Promise<ClinicalValues>;
}>) {
  const { t } = useI18n();
  const [saved, setSaved] = useState<Draft>(() => toDraft(initial));
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));
  const [busy, setBusy] = useState(false);

  const milk = parseDays(draft.milk);
  const meat = parseDays(draft.meat);
  const valid = milk.ok && meat.ok && draft.notes.length <= 4000;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || !milk.ok || !meat.ok) return;
    setBusy(true);
    try {
      const res = await onSave({
        withdrawalMilkDays: milk.v,
        withdrawalMeatDays: meat.v,
        prescriptionRequired: draft.rx === "" ? null : draft.rx === "yes",
        doctorNotes: draft.notes.trim() === "" ? null : draft.notes.trim(),
      });
      const next = toDraft(res);
      setSaved(next);
      setDraft(next);
      toast.success(t("clin.saved"));
    } catch (err) {
      toast.error(describeError(err, t, "clin.saveFailed"));
    } finally {
      setBusy(false);
    }
  }

  const dayField = (id: string, label: string, value: string, ok: boolean, onChange: (s: string) => void) => (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">{label}</label>
      <div className="input-group">
        <input
          id={id}
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t("clin.daysPh")}
          aria-invalid={!ok}
          className={`form-control ${ok ? "" : "is-invalid"}`}
        />
        <span className="input-group-text">{t("common.days")}</span>
        {ok ? null : <div className="invalid-feedback">{t("clin.daysError")}</div>}
      </div>
    </div>
  );

  return (
    <form onSubmit={submit}>
      <Card>
        <CardHeader>
          <CardTitle as="h5" className="mb-1">{title}</CardTitle>
          <p className="text-muted fs-13 mb-0">{description}</p>
        </CardHeader>
        <CardBody>
          {dayField(`${idPrefix}-milk`, t("clin.milk"), draft.milk, milk.ok, (s) => set({ milk: s }))}
          {dayField(`${idPrefix}-meat`, t("clin.meat"), draft.meat, meat.ok, (s) => set({ meat: s }))}
          <div className="mb-3">
            <label htmlFor={`${idPrefix}-rx`} className="form-label">{t("clin.rx")}</label>
            <select id={`${idPrefix}-rx`} className="form-select" value={draft.rx} onChange={(e) => set({ rx: e.target.value as Draft["rx"] })}>
              <option value="">{t("clin.rxUnset")}</option>
              <option value="yes">{t("clin.rxYes")}</option>
              <option value="no">{t("clin.rxNo")}</option>
            </select>
          </div>
          <div className="mb-3">
            <label htmlFor={`${idPrefix}-notes`} className="form-label">{t("clin.notes")}</label>
            <textarea
              id={`${idPrefix}-notes`}
              rows={4}
              value={draft.notes}
              onChange={(e) => set({ notes: e.target.value })}
              placeholder={t("clin.notesPh")}
              className="form-control"
            />
          </div>
          <div className="d-flex align-items-center justify-content-end gap-3">
            {dirty ? <span className="text-muted fs-13">{t("clin.dirty")}</span> : null}
            <Button type="submit" variant="primary" disabled={!dirty || !valid || busy}>
              {busy ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </CardBody>
      </Card>
    </form>
  );
}
