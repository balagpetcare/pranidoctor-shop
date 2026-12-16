"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Col, Form, Row } from "react-bootstrap";

import PageTitle from "@/components/PageTitle";
import { CrumbLabel } from "@/context/useCrumbContext";
import { useI18n } from "@/i18n/I18nProvider";
import { describeError } from "@/lib/errors";
import { ApiError, createCompany, fetchCompanyDetail, updateCompany } from "@/lib/medicines/api";
import type { CompanyDetail } from "@/lib/medicines/types";

type FormState = { name: string; country: string; contact: string; notes: string; isActive: boolean };

const stateOf = (c: CompanyDetail | null): FormState =>
  c ? { name: c.name, country: c.country ?? "", contact: c.contact ?? "", notes: c.notes ?? "", isActive: c.isActive } : { name: "", country: "", contact: "", notes: "", isActive: true };

const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

/** Own page to add a company or edit one. */
export function CompanyFormView({ mode }: Readonly<{ mode: "new" | "edit" }>) {
  const { t } = useI18n();
  const params = useParams<{ id: string }>();
  const id = mode === "edit" ? params?.id : undefined;
  const [attempt, setAttempt] = useState(0);
  const reqKey = `${id ?? ""}#${attempt}`;
  const [result, setResult] = useState<{ key: string; c?: CompanyDetail; error?: { err: unknown; notFound: boolean } } | null>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    fetchCompanyDetail(id)
      .then((c) => alive && setResult({ key: reqKey, c }))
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
      <CrumbLabel id={id} text={current && "c" in current ? current.c?.name : null} />
      {!current ? (
        <div className="text-center py-5 text-muted">
          <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
          {t("med.loading")}
        </div>
      ) : "error" in current && current.error ? (
        <Card>
          <CardBody className="text-center py-5">
            <p className="mb-3" role="alert">{current.error.notFound ? t("cp.notFound") : describeError(current.error.err, t, "med.loadFailed")}</p>
            <div className="d-flex justify-content-center gap-2">
              {!current.error.notFound ? <Button size="sm" onClick={() => setAttempt((a) => a + 1)}>{t("common.retry")}</Button> : null}
              <Link href="/admin/medicines/companies" className="btn btn-light btn-sm">{t("cp.back")}</Link>
            </div>
          </CardBody>
        </Card>
      ) : (
        <CompanyForm key={id ?? "new"} company={"c" in current ? (current.c ?? null) : null} />
      )}
    </>
  );
}

function CompanyForm({ company }: Readonly<{ company: CompanyDetail | null }>) {
  const { t, n, date } = useI18n();
  const router = useRouter();
  const isNew = company === null;
  const [initial] = useState<FormState>(() => stateOf(company));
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

  const backHref = company ? `/admin/medicines/companies/${company.id}` : "/admin/medicines/companies";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return setErr(t("med.modal.nameRequired"));
    const body = { name: f.name.trim(), country: orNull(f.country), contact: orNull(f.contact), notes: orNull(f.notes), isActive: f.isActive };
    setBusy(true);
    setErr(null);
    try {
      if (company) {
        await updateCompany(company.id, body);
        router.push(`/admin/medicines/companies/${company.id}?saved=1`);
      } else {
        const created = await createCompany(body);
        router.push(`/admin/medicines/companies/${created.id}?saved=new`);
      }
    } catch (x: unknown) {
      setErr(describeError(x, t, "med.saveFailed"));
      setBusy(false);
    }
  };

  return (
    <Form onSubmit={submit}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h3 className="mb-0">{isNew ? t("cp.new") : t("cp.edit")}</h3>
        <div className="d-flex gap-2">
          <Link href={backHref} className="btn btn-light">{t("med.modal.cancel")}</Link>
          <Button type="submit" disabled={busy}>{busy ? t("common.saving") : t("med.modal.save")}</Button>
        </div>
      </div>
      {err ? <Alert variant="danger" role="alert">{err}</Alert> : null}

      <Row>
        <Col lg={8}>
          <Card>
            <CardHeader><CardTitle as="h5" className="mb-0">{t("cp.section.profile")}</CardTitle></CardHeader>
            <CardBody>
              <Row className="g-3">
                <Col xs={12}>
                  <Form.Label htmlFor="co-name">{t("med.modal.name")}</Form.Label>
                  <Form.Control id="co-name" required maxLength={200} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
                  {!isNew ? <Form.Text className="text-muted">{t("med.co.lead")}</Form.Text> : null}
                </Col>
                <Col md={6}>
                  <Form.Label htmlFor="co-country">{t("med.modal.country")}</Form.Label>
                  <Form.Control id="co-country" maxLength={80} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} />
                </Col>
                <Col md={6}>
                  <Form.Label htmlFor="co-contact">{t("med.modal.contact")}</Form.Label>
                  <Form.Control id="co-contact" maxLength={200} value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} />
                </Col>
                <Col xs={12}>
                  <Form.Label htmlFor="co-notes">{t("med.modal.notes")}</Form.Label>
                  <Form.Control id="co-notes" as="textarea" rows={5} maxLength={4000} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
                </Col>
              </Row>
            </CardBody>
          </Card>
        </Col>

        <Col lg={4}>
          <Card>
            <CardHeader><CardTitle as="h5" className="mb-0">{t("cp.section.status")}</CardTitle></CardHeader>
            <CardBody>
              <Form.Check type="switch" id="company-active" label={t("med.modal.isActive")} checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} />
              <p className="text-muted fs-13 mt-2 mb-0">{t("cp.statusHint")}</p>
            </CardBody>
          </Card>
          {company ? (
            <Card>
              <CardHeader><CardTitle as="h5" className="mb-0">{t("cp.summary")}</CardTitle></CardHeader>
              <CardBody className="fs-14">
                <div className="d-flex justify-content-between mb-2"><span className="text-muted">{t("ent.code")}</span><span>{company.code}</span></div>
                <div className="d-flex justify-content-between mb-2"><span className="text-muted">{t("med.co.colMedicines")}</span><span>{n(company.medicineCount)}</span></div>
                <div className="d-flex justify-content-between mb-2"><span className="text-muted">{t("ent.created")}</span><span>{date(company.createdAt)}</span></div>
                <div className="d-flex justify-content-between"><span className="text-muted">{t("ent.updated")}</span><span>{date(company.updatedAt)}</span></div>
              </CardBody>
            </Card>
          ) : null}
        </Col>
      </Row>
    </Form>
  );
}
