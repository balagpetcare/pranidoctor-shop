"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Col, Form, Row } from "react-bootstrap";

import PageTitle from "@/components/PageTitle";
import { CrumbLabel } from "@/context/useCrumbContext";
import { useI18n } from "@/i18n/I18nProvider";
import { describeError } from "@/lib/errors";
import { ApiError, createGeneric, fetchGenericDetail, updateGeneric } from "@/lib/medicines/api";
import { REF_STATUS_BADGE, refStatusKey } from "@/lib/medicines/labels";
import type { GenericDetail } from "@/lib/medicines/types";

type FormState = { name: string; milk: string; meat: string; rx: "" | "yes" | "no"; notes: string };

const stateOf = (g: GenericDetail | null): FormState =>
  g
    ? {
        name: g.name,
        milk: g.withdrawalMilkDays === null ? "" : String(g.withdrawalMilkDays),
        meat: g.withdrawalMeatDays === null ? "" : String(g.withdrawalMeatDays),
        rx: g.prescriptionRequired === null ? "" : g.prescriptionRequired ? "yes" : "no",
        notes: g.doctorNotes ?? "",
      }
    : { name: "", milk: "", meat: "", rx: "", notes: "" };

const toDays = (v: string): number | null => (v.trim() === "" ? null : Number(v));
const isDays = (v: number | null) => v === null || (Number.isInteger(v) && v >= 0);

/** Own page to add a generic or edit one (name and doctor values). */
export function GenericFormView({ mode }: Readonly<{ mode: "new" | "edit" }>) {
  const { t } = useI18n();
  const params = useParams<{ id: string }>();
  const id = mode === "edit" ? params?.id : undefined;
  const [attempt, setAttempt] = useState(0);
  const reqKey = `${id ?? ""}#${attempt}`;
  const [result, setResult] = useState<{ key: string; g?: GenericDetail; error?: { err: unknown; notFound: boolean } } | null>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    fetchGenericDetail(id)
      .then((g) => alive && setResult({ key: reqKey, g }))
      .catch((e: unknown) => {
        if (alive) setResult({ key: reqKey, error: { err: e, notFound: e instanceof ApiError && e.status === 404 } });
      });
    return () => {
      alive = false;
    };
  }, [id, reqKey]);

  const current = id ? (result && result.key === reqKey ? result : null) : { key: reqKey };

  return (
    <>
      <PageTitle titleKey="med.title" />
      <CrumbLabel id={id} text={current && "g" in current ? current.g?.name : null} />
      {!current ? (
        <div className="text-center py-5 text-muted">
          <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
          {t("med.loading")}
        </div>
      ) : "error" in current && current.error ? (
        <Card>
          <CardBody className="text-center py-5">
            <p className="mb-3" role="alert">{current.error.notFound ? t("gp.notFound") : describeError(current.error.err, t, "med.loadFailed")}</p>
            <div className="d-flex justify-content-center gap-2">
              {!current.error.notFound ? <Button size="sm" onClick={() => setAttempt((a) => a + 1)}>{t("common.retry")}</Button> : null}
              <Link href="/admin/medicines/generics" className="btn btn-light btn-sm">{t("gp.back")}</Link>
            </div>
          </CardBody>
        </Card>
      ) : (
        <GenericForm key={id ?? "new"} generic={"g" in current ? (current.g ?? null) : null} />
      )}
    </>
  );
}

function GenericForm({ generic }: Readonly<{ generic: GenericDetail | null }>) {
  const { t, n, date } = useI18n();
  const router = useRouter();
  const isNew = generic === null;
  const [initial] = useState<FormState>(() => stateOf(generic));
  const [f, setF] = useState<FormState>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const dirty = !busy && JSON.stringify(f) !== JSON.stringify(initial);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const backHref = generic ? `/admin/medicines/generics/${generic.id}` : "/admin/medicines/generics";
  const parts = f.name.split("+").map((p) => p.trim()).filter(Boolean);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const milk = toDays(f.milk);
    const meat = toDays(f.meat);
    if (!f.name.trim()) return setErr(t("med.modal.nameRequired"));
    if (!isDays(milk) || !isDays(meat)) return setErr(t("med.modal.daysInvalid"));
    const body = { name: f.name.trim(), withdrawalMilkDays: milk, withdrawalMeatDays: meat, prescriptionRequired: f.rx === "" ? null : f.rx === "yes", doctorNotes: f.notes.trim() || null };
    setBusy(true);
    setErr(null);
    try {
      if (generic) {
        await updateGeneric(generic.id, body);
        router.push(`/admin/medicines/generics/${generic.id}?saved=1`);
      } else {
        const created = await createGeneric(body);
        router.push(`/admin/medicines/generics/${created.id}?saved=new`);
      }
    } catch (x: unknown) {
      setErr(describeError(x, t, "med.saveFailed"));
      setBusy(false);
    }
  };

  return (
    <Form onSubmit={submit}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h3 className="mb-0">{isNew ? t("gp.new") : t("gp.edit")}</h3>
        <div className="d-flex gap-2">
          <Link href={backHref} className="btn btn-light">{t("med.modal.cancel")}</Link>
          <Button type="submit" disabled={busy}>{busy ? t("common.saving") : t("med.modal.save")}</Button>
        </div>
      </div>
      {err ? <Alert variant="danger" role="alert">{err}</Alert> : null}

      <Row>
        <Col lg={8}>
          <Card>
            <CardHeader><CardTitle as="h5" className="mb-0">{t("gp.section.identity")}</CardTitle></CardHeader>
            <CardBody>
              <Form.Label htmlFor="gen-name">{t("med.gen.colName")}</Form.Label>
              <Form.Control id="gen-name" required value={f.name} maxLength={400} onChange={(e) => setF({ ...f, name: e.target.value })} />
              <Form.Text className="text-muted">{t("gp.nameHint")}</Form.Text>
              {parts.length > 1 ? (
                <div className="mt-3">
                  <div className="text-muted fs-12 text-uppercase mb-1">{t("gp.preview")} · {t("gx.col.ingredients", { n: n(parts.length) })}</div>
                  <div className="d-flex flex-wrap gap-1">
                    {parts.map((p, i) => (
                      <span key={`${p}-${i}`} className="badge bg-light text-dark border fw-normal fs-12">{p}</span>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle as="h5" className="mb-0">{t("gx.drawer.clinical")}</CardTitle></CardHeader>
            <CardBody>
              <p className="text-muted fs-13">{t("gp.clinicalHint")}</p>
              <Row className="g-3">
                <Col md={6}>
                  <Form.Label htmlFor="gen-milk">{t("med.modal.milk")}</Form.Label>
                  <Form.Control id="gen-milk" type="number" min={0} step={1} value={f.milk} onChange={(e) => setF({ ...f, milk: e.target.value })} />
                </Col>
                <Col md={6}>
                  <Form.Label htmlFor="gen-meat">{t("med.modal.meat")}</Form.Label>
                  <Form.Control id="gen-meat" type="number" min={0} step={1} value={f.meat} onChange={(e) => setF({ ...f, meat: e.target.value })} />
                </Col>
                <Col md={6}>
                  <Form.Label htmlFor="gen-rx">{t("med.modal.rx")}</Form.Label>
                  <Form.Select id="gen-rx" value={f.rx} onChange={(e) => setF({ ...f, rx: e.target.value as FormState["rx"] })}>
                    <option value="">{t("common.notSet")}</option>
                    <option value="yes">{t("med.detail.rxYes")}</option>
                    <option value="no">{t("med.detail.rxNo")}</option>
                  </Form.Select>
                </Col>
                <Col xs={12}>
                  <Form.Label htmlFor="gen-notes">{t("med.modal.notes")}</Form.Label>
                  <Form.Control id="gen-notes" as="textarea" rows={5} maxLength={4000} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
                </Col>
              </Row>
            </CardBody>
          </Card>
        </Col>

        {generic ? (
          <Col lg={4}>
            <Card>
              <CardHeader><CardTitle as="h5" className="mb-0">{t("gp.summary")}</CardTitle></CardHeader>
              <CardBody className="fs-14">
                <div className="d-flex justify-content-between mb-2"><span className="text-muted">{t("ent.code")}</span><span>{generic.code}</span></div>
                <div className="d-flex justify-content-between mb-2"><span className="text-muted">{t("med.gen.colRef")}</span><span className={`badge badge-soft-${REF_STATUS_BADGE[generic.refStatus]} text-${REF_STATUS_BADGE[generic.refStatus]}`}>{t(refStatusKey(generic.refStatus))}</span></div>
                <div className="d-flex justify-content-between mb-2"><span className="text-muted">{t("med.gen.colBrands")}</span><span>{n(generic.medicineCount)}</span></div>
                <div className="d-flex justify-content-between mb-2"><span className="text-muted">{t("ent.created")}</span><span>{date(generic.createdAt)}</span></div>
                <div className="d-flex justify-content-between"><span className="text-muted">{t("ent.updated")}</span><span>{date(generic.updatedAt)}</span></div>
              </CardBody>
            </Card>
          </Col>
        ) : null}
      </Row>
    </Form>
  );
}
