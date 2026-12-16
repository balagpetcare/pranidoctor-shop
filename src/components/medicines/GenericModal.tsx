"use client";

import { type FormEvent, useState } from "react";
import { Alert, Button, Col, Form, Modal, Row } from "react-bootstrap";

import { useI18n } from "@/i18n/I18nProvider";
import { describeError } from "@/lib/errors";
import { createGeneric, saveGenericClinical } from "@/lib/medicines/api";
import type { GenericRow } from "@/lib/medicines/types";

export type SavedGeneric = { id: string; name: string };

type Props = {
  /** "new" creates a generic; a row edits its clinical values (the name is fixed once created). */
  editing: GenericRow | "new" | null;
  onHide: () => void;
  onSaved: (row: SavedGeneric) => void;
};

type FormState = { name: string; milk: string; meat: string; rx: "" | "yes" | "no"; notes: string };
const BLANK: FormState = { name: "", milk: "", meat: "", rx: "", notes: "" };

function initialState(editing: GenericRow | "new"): FormState {
  if (editing === "new") return BLANK;
  return {
    name: editing.name,
    milk: editing.withdrawalMilkDays === null ? "" : String(editing.withdrawalMilkDays),
    meat: editing.withdrawalMeatDays === null ? "" : String(editing.withdrawalMeatDays),
    rx: editing.prescriptionRequired === null ? "" : editing.prescriptionRequired ? "yes" : "no",
    notes: editing.doctorNotes ?? "",
  };
}

const toDays = (v: string): number | null => (v.trim() === "" ? null : Number(v));
const isDays = (v: number | null) => v === null || (Number.isInteger(v) && v >= 0);

export default function GenericModal({ editing, onHide, onSaved }: Readonly<Props>) {
  return (
    <Modal show={editing !== null} onHide={onHide} centered size="lg">
      {editing !== null ? (
        // Keyed so each opening starts from that row's values, without syncing state in an effect.
        <GenericForm key={editing === "new" ? "new" : editing.id} editing={editing} onHide={onHide} onSaved={onSaved} />
      ) : null}
    </Modal>
  );
}

function GenericForm({ editing, onHide, onSaved }: Readonly<Omit<Props, "editing"> & { editing: GenericRow | "new" }>) {
  const { t } = useI18n();
  const isNew = editing === "new";
  const [f, setF] = useState<FormState>(() => initialState(editing));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const milk = toDays(f.milk);
    const meat = toDays(f.meat);
    if (isNew && !f.name.trim()) {
      setErr(t("med.modal.nameRequired"));
      return;
    }
    if (!isDays(milk) || !isDays(meat)) {
      setErr(t("med.modal.daysInvalid"));
      return;
    }
    const rx = f.rx === "" ? null : f.rx === "yes";
    const notes = f.notes.trim() || null;
    setBusy(true);
    setErr(null);
    try {
      if (editing === "new") {
        const created = await createGeneric({
          name: f.name.trim(),
          withdrawalMilkDays: milk,
          withdrawalMeatDays: meat,
          prescriptionRequired: rx,
          doctorNotes: notes,
        });
        onSaved({ id: created.id, name: created.name });
      } else {
        await saveGenericClinical(editing.id, {
          withdrawalMilkDays: milk,
          withdrawalMeatDays: meat,
          prescriptionRequired: rx,
          doctorNotes: notes,
        });
        onSaved({ id: editing.id, name: editing.name });
      }
    } catch (x: unknown) {
      setErr(describeError(x, t, "med.saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Form onSubmit={submit}>
      <Modal.Header closeButton>
        <Modal.Title>{isNew ? t("med.gen.add") : t("med.modal.edit")}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {err ? <Alert variant="danger" role="alert">{err}</Alert> : null}
        <Row className="g-3">
          <Col xs={12}>
            <Form.Label>{t("med.gen.colName")}</Form.Label>
            <Form.Control required={isNew} readOnly={!isNew} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </Col>
          <Col md={6}>
            <Form.Label>{t("med.modal.milk")}</Form.Label>
            <Form.Control type="number" min={0} step={1} value={f.milk} onChange={(e) => setF({ ...f, milk: e.target.value })} />
          </Col>
          <Col md={6}>
            <Form.Label>{t("med.modal.meat")}</Form.Label>
            <Form.Control type="number" min={0} step={1} value={f.meat} onChange={(e) => setF({ ...f, meat: e.target.value })} />
          </Col>
          <Col md={6}>
            <Form.Label>{t("med.modal.rx")}</Form.Label>
            <Form.Select value={f.rx} onChange={(e) => setF({ ...f, rx: e.target.value as FormState["rx"] })}>
              <option value="">{t("common.notSet")}</option>
              <option value="yes">{t("med.detail.rxYes")}</option>
              <option value="no">{t("med.detail.rxNo")}</option>
            </Form.Select>
          </Col>
          <Col xs={12}>
            <Form.Label>{t("med.modal.notes")}</Form.Label>
            <Form.Control as="textarea" rows={3} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
          </Col>
        </Row>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="light" onClick={onHide} disabled={busy}>{t("med.modal.cancel")}</Button>
        <Button type="submit" disabled={busy}>{busy ? t("common.saving") : t("med.modal.save")}</Button>
      </Modal.Footer>
    </Form>
  );
}
