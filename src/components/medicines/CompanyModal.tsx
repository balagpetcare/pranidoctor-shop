"use client";

import { type FormEvent, useState } from "react";
import { Alert, Button, Col, Form, Modal, Row } from "react-bootstrap";

import { useI18n } from "@/i18n/I18nProvider";
import { describeError } from "@/lib/errors";
import { createCompany, updateCompany } from "@/lib/medicines/api";
import type { CompanyRow } from "@/lib/medicines/types";

export type SavedCompany = { id: string; name: string };

type Props = {
  editing: CompanyRow | "new" | null;
  onHide: () => void;
  onSaved: (row: SavedCompany) => void;
};

type FormState = { name: string; country: string; contact: string; notes: string; isActive: boolean };
const BLANK: FormState = { name: "", country: "", contact: "", notes: "", isActive: true };

function initialState(editing: CompanyRow | "new"): FormState {
  if (editing === "new") return BLANK;
  return {
    name: editing.name,
    country: editing.country ?? "",
    contact: editing.contact ?? "",
    notes: editing.notes ?? "",
    isActive: editing.isActive,
  };
}

const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

export default function CompanyModal({ editing, onHide, onSaved }: Readonly<Props>) {
  return (
    <Modal show={editing !== null} onHide={onHide} centered size="lg">
      {editing !== null ? (
        // Keyed so each opening starts from that row's values, without syncing state in an effect.
        <CompanyForm key={editing === "new" ? "new" : editing.id} editing={editing} onHide={onHide} onSaved={onSaved} />
      ) : null}
    </Modal>
  );
}

function CompanyForm({ editing, onHide, onSaved }: Readonly<Omit<Props, "editing"> & { editing: CompanyRow | "new" }>) {
  const { t } = useI18n();
  const isNew = editing === "new";
  const [f, setF] = useState<FormState>(() => initialState(editing));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) {
      setErr(t("med.modal.nameRequired"));
      return;
    }
    const body = {
      name: f.name.trim(),
      country: orNull(f.country),
      contact: orNull(f.contact),
      notes: orNull(f.notes),
      isActive: f.isActive,
    };
    setBusy(true);
    setErr(null);
    try {
      if (editing === "new") {
        const created = await createCompany(body);
        onSaved({ id: created.id, name: created.name });
      } else {
        const updated = await updateCompany(editing.id, body);
        onSaved({ id: updated.id, name: updated.name });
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
        <Modal.Title>{isNew ? t("med.co.add") : t("med.modal.edit")}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {err ? <Alert variant="danger" role="alert">{err}</Alert> : null}
        <Row className="g-3">
          <Col xs={12}>
            <Form.Label>{t("med.modal.name")}</Form.Label>
            <Form.Control required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            {!isNew ? <Form.Text className="text-muted">{t("med.co.lead")}</Form.Text> : null}
          </Col>
          <Col md={6}>
            <Form.Label>{t("med.modal.country")}</Form.Label>
            <Form.Control value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} />
          </Col>
          <Col md={6}>
            <Form.Label>{t("med.modal.contact")}</Form.Label>
            <Form.Control value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} />
          </Col>
          <Col xs={12}>
            <Form.Label>{t("med.modal.notes")}</Form.Label>
            <Form.Control as="textarea" rows={3} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
          </Col>
          <Col xs={12}>
            <Form.Check type="switch" id="company-active" label={t("med.modal.isActive")} checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} />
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
