"use client";

import { type FormEvent, useState } from "react";
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Form, Modal } from "react-bootstrap";

import { useI18n } from "@/i18n/I18nProvider";
import { describeError } from "@/lib/errors";
import { setMedicineStatus } from "@/lib/medicines/api";
import { dateToIso, isoToDate, REVIEW_BADGE, reviewHintKey, reviewKey } from "@/lib/medicines/review";
import type { MedicineDetail, ReviewStatus } from "@/lib/medicines/types";

type Props = {
  medicine: MedicineDetail;
  onChanged: (next: MedicineDetail) => void;
};

type StatusBody = { reviewStatus: ReviewStatus; postponedUntil?: string | null; reviewNote?: string | null };

/** Publishing controls for one medicine: activate, move to draft, or postpone (with an optional revisit date). */
export default function MedicineStatusPanel({ medicine, onChanged }: Readonly<Props>) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [postponeOpen, setPostponeOpen] = useState(false);
  const [until, setUntil] = useState(isoToDate(medicine.postponedUntil));
  const [note, setNote] = useState(medicine.reviewNote ?? "");
  const status = medicine.reviewStatus;

  const apply = async (body: StatusBody) => {
    setBusy(true);
    setErr(null);
    setSaved(false);
    try {
      const next = await setMedicineStatus(medicine.id, body);
      setPostponeOpen(false);
      setSaved(true);
      onChanged(next);
    } catch (x: unknown) {
      setErr(describeError(x, t, "med.saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  const openPostpone = () => {
    setUntil(isoToDate(medicine.postponedUntil));
    setNote(medicine.reviewNote ?? "");
    setErr(null);
    setPostponeOpen(true);
  };

  const submitPostpone = (e: FormEvent) => {
    e.preventDefault();
    void apply({ reviewStatus: "POSTPONED", postponedUntil: dateToIso(until), reviewNote: note.trim() || null });
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle as="h5">{t("med.panel.title")}</CardTitle>
        </CardHeader>
        <CardBody>
          <span className={`badge badge-soft-${REVIEW_BADGE[status]} text-${REVIEW_BADGE[status]} fs-13 mb-2`}>{t(reviewKey(status))}</span>
          <p className="text-muted fs-13 mt-2 mb-2">{t(reviewHintKey(status))}</p>
          {status === "POSTPONED" ? (
            <p className="fs-13 mb-2">
              {medicine.postponedUntil
                ? t("med.panel.postponedUntil", { date: isoToDate(medicine.postponedUntil) })
                : t("med.panel.postponedOpen")}
            </p>
          ) : null}
          {status === "POSTPONED" && medicine.reviewNote ? (
            <p className="fs-13 mb-2">
              <span className="text-muted">{t("med.panel.note")}: </span>
              {medicine.reviewNote}
            </p>
          ) : null}
          {err && !postponeOpen ? <Alert variant="danger" role="alert" className="py-2">{err}</Alert> : null}
          {saved ? <Alert variant="success" className="py-2">{t("med.statusChanged")}</Alert> : null}
          <div className="d-flex flex-wrap gap-2">
            {status !== "ACTIVE" ? (
              <Button size="sm" disabled={busy} onClick={() => void apply({ reviewStatus: "ACTIVE" })}>{t("med.panel.activate")}</Button>
            ) : null}
            {status !== "DRAFT" ? (
              <Button size="sm" variant="light" disabled={busy} onClick={() => void apply({ reviewStatus: "DRAFT" })}>{t("med.panel.draft")}</Button>
            ) : null}
            <Button size="sm" variant="outline-warning" disabled={busy} onClick={openPostpone}>{t("med.panel.postpone")}</Button>
          </div>
        </CardBody>
      </Card>

      <Modal show={postponeOpen} onHide={() => setPostponeOpen(false)} centered>
        <Form onSubmit={submitPostpone}>
          <Modal.Header closeButton>
            <Modal.Title>{t("med.postpone.title")}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {err ? <Alert variant="danger" role="alert">{err}</Alert> : null}
            <Form.Group className="mb-3">
              <Form.Label>{t("med.postpone.date")}</Form.Label>
              <Form.Control type="date" value={until} onChange={(e) => setUntil(e.target.value)} />
            </Form.Group>
            <Form.Group>
              <Form.Label>{t("med.postpone.reason")}</Form.Label>
              <Form.Control as="textarea" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setPostponeOpen(false)} disabled={busy}>{t("med.form.cancel")}</Button>
            <Button type="submit" variant="warning" disabled={busy}>{t("med.postpone.confirm")}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  );
}
