"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Col, Form, Row } from "react-bootstrap";

import CompanyModal, { type SavedCompany } from "@/components/medicines/CompanyModal";
import GenericModal, { type SavedGeneric } from "@/components/medicines/GenericModal";
import PageTitle from "@/components/PageTitle";
import { CrumbLabel } from "@/context/useCrumbContext";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { describeError } from "@/lib/errors";
import { createMedicine, fetchCompanies, fetchFacets, fetchGenerics, fetchMedicine, updateMedicineDetails } from "@/lib/medicines/api";
import { CATEGORY_CODES, categoryKey, originKey } from "@/lib/medicines/labels";
import { dateToIso, isoToDate, REVIEW_STATUSES, reviewHintKey, reviewKey } from "@/lib/medicines/review";
import type { CompanyRow, GenericRow, MedicineDetail, MedicineDraft, MedicineFacets, OriginTag, ReviewStatus } from "@/lib/medicines/types";

type FormState = {
  brandName: string;
  displayName: string;
  genericId: string;
  companyId: string;
  dosageForm: string;
  categoryCode: string;
  originTag: OriginTag | "";
  species: string;
  notes: string;
  reviewStatus: ReviewStatus;
  postponedUntil: string;
  reviewNote: string;
};

const BLANK: FormState = {
  brandName: "",
  displayName: "",
  genericId: "",
  companyId: "",
  dosageForm: "",
  categoryCode: "",
  originTag: "",
  species: "",
  notes: "",
  reviewStatus: "DRAFT",
  postponedUntil: "",
  reviewNote: "",
};

function fromDetail(m: MedicineDetail): FormState {
  return {
    brandName: m.brandName,
    displayName: m.displayName ?? "",
    genericId: m.generic?.id ?? "",
    companyId: m.company?.id ?? "",
    dosageForm: m.dosageForm ?? "",
    categoryCode: m.categoryCode ?? "",
    originTag: m.originTag ?? "",
    species: m.speciesHint.join(", "),
    notes: m.notes ?? "",
    reviewStatus: m.reviewStatus,
    postponedUntil: isoToDate(m.postponedUntil),
    reviewNote: m.reviewNote ?? "",
  };
}

/** The identity and classification fields shared by create and update. */
function toDraft(f: FormState): MedicineDraft {
  return {
    brandName: f.brandName.trim(),
    displayName: f.displayName.trim() || null,
    genericId: f.genericId || null,
    companyId: f.companyId || null,
    dosageForm: f.dosageForm.trim() || null,
    categoryCode: f.categoryCode || null,
    originTag: f.originTag || null,
    speciesHint: f.species.split(",").map((s) => s.trim()).filter((s) => s.length > 0),
    notes: f.notes.trim() || null,
  };
}

async function loadLists(): Promise<{ generics: GenericRow[]; companies: CompanyRow[] }> {
  const [g, c] = await Promise.all([fetchGenerics("", 200), fetchCompanies("", "active", 200)]);
  return { generics: g.items, companies: c.items };
}

/** Create or edit a medicine. Status is set here on create; on edit it is changed from the detail page. */
export function MedicineFormView({ mode }: Readonly<{ mode: "create" | "edit" }>) {
  const { t } = useI18n();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const isNew = mode === "create";
  const id = isNew ? "" : (params?.id ?? "");

  const [form, setForm] = useState<FormState>(BLANK);
  const [current, setCurrent] = useState<MedicineDetail | null>(null);
  const [generics, setGenerics] = useState<GenericRow[]>([]);
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [facets, setFacets] = useState<MedicineFacets | null>(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [genericOpen, setGenericOpen] = useState(false);
  const [companyOpen, setCompanyOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    const tasks: Promise<void>[] = [
      loadLists().then((l) => {
        if (!alive) return;
        setGenerics(l.generics);
        setCompanies(l.companies);
      }),
      fetchFacets()
        .then((f) => {
          if (alive) setFacets(f);
        })
        .catch(() => undefined),
    ];
    if (!isNew && id) {
      tasks.push(
        fetchMedicine(id).then((m) => {
          if (!alive) return;
          setCurrent(m);
          setForm(fromDetail(m));
        }),
      );
    }
    Promise.all(tasks)
      .then(() => {
        if (alive) setReady(true);
      })
      .catch((e: unknown) => {
        if (alive) {
          setLoadError(e);
          setReady(true);
        }
      });
    return () => {
      alive = false;
    };
  }, [id, isNew]);

  // The current generic / company may be inactive or outside the first page: keep it selectable.
  const genericOptions = useMemo(() => {
    const opts = generics.map((g) => ({ id: g.id, name: g.name }));
    const cg = current?.generic;
    if (cg && !opts.some((o) => o.id === cg.id)) opts.push({ id: cg.id, name: cg.name });
    return opts;
  }, [generics, current]);

  const companyOptions = useMemo(() => {
    const opts = companies.map((c) => ({ id: c.id, name: c.name }));
    const cc = current?.company;
    if (cc && !opts.some((o) => o.id === cc.id)) opts.push({ id: cc.id, name: cc.name });
    return opts;
  }, [companies, current]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const onGenericSaved = (row: SavedGeneric) => {
    setGenericOpen(false);
    loadLists()
      .then((l) => {
        setGenerics(l.generics);
        setCompanies(l.companies);
        setForm((f) => ({ ...f, genericId: row.id }));
      })
      .catch(() => undefined);
  };

  const onCompanySaved = (row: SavedCompany) => {
    setCompanyOpen(false);
    loadLists()
      .then((l) => {
        setGenerics(l.generics);
        setCompanies(l.companies);
        setForm((f) => ({ ...f, companyId: row.id }));
      })
      .catch(() => undefined);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    if (!form.brandName.trim()) {
      setSaveError(t("med.form.brandRequired"));
      return;
    }
    setBusy(true);
    try {
      if (isNew) {
        const postponed = form.reviewStatus === "POSTPONED";
        const created = await createMedicine({
          ...toDraft(form),
          reviewStatus: form.reviewStatus,
          postponedUntil: postponed ? dateToIso(form.postponedUntil) : null,
          reviewNote: postponed ? (form.reviewNote.trim() || null) : null,
        });
        router.push(`/admin/medicines/${created.id}`);
      } else {
        await updateMedicineDetails(id, toDraft(form));
        router.push(`/admin/medicines/${id}`);
      }
    } catch (x: unknown) {
      setSaveError(describeError(x, t, "med.saveFailed"));
      setBusy(false);
    }
  };

  const backHref = isNew ? "/admin/medicines" : `/admin/medicines/${id}`;
  const back = (
    <Link href={backHref} className="btn btn-light btn-sm">
      <IconifyIcon icon="solar:arrow-left-linear" className="align-middle fs-16 me-1" />
      {t("common.back")}
    </Link>
  );

  if (!ready) {
    return (
      <>
        <PageTitle titleKey="med.title" />
        <div className="text-center py-5 text-muted">
          <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
          {t("common.loading")}
        </div>
      </>
    );
  }

  if (loadError || (!isNew && !current)) {
    return (
      <>
        <PageTitle titleKey="med.title" />
        <Alert variant="danger" role="alert">{describeError(loadError, t, "med.detail.loadFailed")}</Alert>
        {back}
      </>
    );
  }

  const postponed = form.reviewStatus === "POSTPONED";

  return (
    <>
      <PageTitle titleKey="med.title" />
      {!isNew && current ? <CrumbLabel id={id} text={current.brandName} /> : null}

      <div className="page-title-box">
        <div>
          <h4 className="fw-bold mb-1">{isNew ? t("med.form.newTitle") : t("med.form.editTitle")}</h4>
          {!isNew && current ? <span className="text-muted">{current.brandName}</span> : null}
        </div>
        {back}
      </div>

      {saveError ? <Alert variant="danger" role="alert">{saveError}</Alert> : null}

      <Form onSubmit={submit}>
        <Row>
          <Col xl={8}>
            <Card>
              <CardHeader><CardTitle as="h5">{t("med.form.section.identity")}</CardTitle></CardHeader>
              <CardBody>
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Label>{t("med.form.brandName")} *</Form.Label>
                    <Form.Control required value={form.brandName} onChange={(e) => set("brandName", e.target.value)} />
                  </Col>
                  <Col md={6}>
                    <Form.Label>{t("med.form.displayName")}</Form.Label>
                    <Form.Control value={form.displayName} onChange={(e) => set("displayName", e.target.value)} />
                    <Form.Text className="text-muted">{t("med.form.displayNameHint")}</Form.Text>
                  </Col>
                  <Col md={6}>
                    <Form.Label>{t("med.form.generic")}</Form.Label>
                    <div className="d-flex gap-2">
                      <Form.Select value={form.genericId} onChange={(e) => set("genericId", e.target.value)}>
                        <option value="">{t("med.form.genericNone")}</option>
                        {genericOptions.map((o) => (
                          <option key={o.id} value={o.id}>{o.name}</option>
                        ))}
                      </Form.Select>
                      <Button variant="light" className="flex-shrink-0" onClick={() => setGenericOpen(true)} aria-label={t("med.gen.add")} title={t("med.gen.add")}>
                        <IconifyIcon icon="solar:add-circle-linear" className="fs-18" />
                      </Button>
                    </div>
                  </Col>
                  <Col md={6}>
                    <Form.Label>{t("med.form.company")}</Form.Label>
                    <div className="d-flex gap-2">
                      <Form.Select value={form.companyId} onChange={(e) => set("companyId", e.target.value)}>
                        <option value="">{t("med.form.companyNone")}</option>
                        {companyOptions.map((o) => (
                          <option key={o.id} value={o.id}>{o.name}</option>
                        ))}
                      </Form.Select>
                      <Button variant="light" className="flex-shrink-0" onClick={() => setCompanyOpen(true)} aria-label={t("med.co.add")} title={t("med.co.add")}>
                        <IconifyIcon icon="solar:add-circle-linear" className="fs-18" />
                      </Button>
                    </div>
                  </Col>
                </Row>
              </CardBody>
            </Card>

            <Card>
              <CardHeader><CardTitle as="h5">{t("med.form.section.classification")}</CardTitle></CardHeader>
              <CardBody>
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Label>{t("med.form.dosageForm")}</Form.Label>
                    <Form.Control list="medicine-dosage-forms" value={form.dosageForm} onChange={(e) => set("dosageForm", e.target.value)} />
                    <datalist id="medicine-dosage-forms">
                      {(facets?.dosageForms ?? []).map((o) => (
                        <option key={o.value} value={o.value} />
                      ))}
                    </datalist>
                  </Col>
                  <Col md={6}>
                    <Form.Label>{t("med.form.category")}</Form.Label>
                    <Form.Select value={form.categoryCode} onChange={(e) => set("categoryCode", e.target.value)}>
                      <option value="">{t("common.notSet")}</option>
                      {CATEGORY_CODES.map((code) => {
                        const k = categoryKey(code);
                        return (
                          <option key={code} value={code}>{k ? t(k) : code}</option>
                        );
                      })}
                    </Form.Select>
                  </Col>
                  <Col md={6}>
                    <Form.Label>{t("med.form.origin")}</Form.Label>
                    <Form.Select value={form.originTag} onChange={(e) => set("originTag", e.target.value as OriginTag | "")}>
                      <option value="">{t("med.form.originNone")}</option>
                      <option value="HUMAN_ORIGIN">{t(originKey("HUMAN_ORIGIN"))}</option>
                      <option value="VET_SOURCE">{t(originKey("VET_SOURCE"))}</option>
                    </Form.Select>
                  </Col>
                  <Col md={6}>
                    <Form.Label>{t("med.form.species")}</Form.Label>
                    <Form.Control value={form.species} onChange={(e) => set("species", e.target.value)} />
                  </Col>
                  <Col xs={12}>
                    <Form.Label>{t("med.form.notes")}</Form.Label>
                    <Form.Control as="textarea" rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>

          {isNew ? (
            <Col xl={4}>
              <Card>
                <CardHeader><CardTitle as="h5">{t("med.form.section.publishing")}</CardTitle></CardHeader>
                <CardBody>
                  <div className="d-flex flex-column gap-2">
                    {REVIEW_STATUSES.map((s) => {
                      const selected = form.reviewStatus === s;
                      return (
                        <label
                          key={s}
                          className={`border rounded p-3 mb-0 ${selected ? "border-primary bg-soft-primary" : ""}`}
                          style={{ cursor: "pointer" }}
                        >
                          <Form.Check
                            type="radio"
                            id={`review-${s}`}
                            name="reviewStatus"
                            checked={selected}
                            onChange={() => set("reviewStatus", s)}
                            label={<span className="fw-medium">{t(reviewKey(s))}</span>}
                          />
                          <span className="text-muted fs-13 d-block ps-4">{t(reviewHintKey(s))}</span>
                        </label>
                      );
                    })}
                  </div>
                  {postponed ? (
                    <div className="mt-3">
                      <Form.Label>{t("med.postpone.date")}</Form.Label>
                      <Form.Control type="date" value={form.postponedUntil} onChange={(e) => set("postponedUntil", e.target.value)} />
                      <Form.Label className="mt-3">{t("med.postpone.reason")}</Form.Label>
                      <Form.Control as="textarea" rows={2} value={form.reviewNote} onChange={(e) => set("reviewNote", e.target.value)} />
                    </div>
                  ) : null}
                </CardBody>
              </Card>
            </Col>
          ) : null}
        </Row>

        <div className="d-flex justify-content-end gap-2 mb-4">
          <Link href={backHref} className="btn btn-light">{t("med.form.cancel")}</Link>
          <Button type="submit" disabled={busy}>{busy ? t("common.saving") : t("med.form.save")}</Button>
        </div>
      </Form>

      <GenericModal editing={genericOpen ? "new" : null} onHide={() => setGenericOpen(false)} onSaved={onGenericSaved} />
      <CompanyModal editing={companyOpen ? "new" : null} onHide={() => setCompanyOpen(false)} onSaved={onCompanySaved} />
    </>
  );
}
