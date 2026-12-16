"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Form, Modal, Row, Table } from "react-bootstrap";

import PageTitle from "@/components/PageTitle";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { createCategory, deleteCategory, getCategories, updateCategory } from "@/lib/products/api";
import { errorText, useBi } from "@/lib/products/text";
import type { Audience, CategoriesMeta, ProductCategory } from "@/lib/products/types";

type Draft = { code: string; nameEn: string; nameBn: string; parentId: string; scope: "" | Audience; sortOrder: string; isActive: boolean };
const blankDraft: Draft = { code: "", nameEn: "", nameBn: "", parentId: "", scope: "", sortOrder: "0", isActive: true };

export function CategoriesView({ startNew = false }: Readonly<{ startNew?: boolean }>) {
  const bi = useBi();
  const [meta, setMeta] = useState<CategoriesMeta | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState<ProductCategory | "new" | null>(startNew ? "new" : null);
  const [search, setSearch] = useState("");
  const [onlyEmpty, setOnlyEmpty] = useState(false);

  const load = () =>
    getCategories()
      .then((m) => {
        setMeta(m);
        setErr(null);
      })
      .catch((e: unknown) => setErr(errorText(e)));

  useEffect(() => {
    load();
  }, []);

  const remove = async (c: ProductCategory) => {
    if (!window.confirm(bi(`Delete category "${c.nameEn}"?`, `"${c.nameEn}" ক্যাটেগরি মুছবেন?`))) return;
    try {
      await deleteCategory(c.id);
      await load();
    } catch (e: unknown) {
      setErr(errorText(e));
    }
  };

  const cats = meta?.categories ?? [];
  const used = (c: ProductCategory) => Math.max(c._count.products, c._count.productLinks);
  const shown = cats.filter((c) => {
    if (onlyEmpty && used(c) > 0) return false;
    const t = search.trim().toLowerCase();
    return !t || c.nameEn.toLowerCase().includes(t) || (c.nameBn ?? "").toLowerCase().includes(t) || c.code.toLowerCase().includes(t);
  });
  const emptyCount = cats.filter((c) => used(c) === 0).length;
  const nameOf = (id: string | null) => cats.find((c) => c.id === id)?.nameEn ?? "—";

  return (
    <>
      <PageTitle titleKey="nav.categories" />
      <Row className="mb-3 align-items-center">
        <Col>
          <h4 className="mb-0">{bi("Categories", "ক্যাটেগরি")}</h4>
          <p className="text-muted mb-0 fs-13">{bi("Groups products shown in the catalogue. A category can sit under a parent category.", "ক্যাটালগে প্রোডাক্ট কোন গ্রুপে দেখাবে তা ঠিক করে। একটি ক্যাটেগরি অন্য ক্যাটেগরির অধীনে থাকতে পারে।")}</p>
        </Col>
        <Col xs="auto" className="d-flex gap-2">
          <Link href="/admin/products" className="btn btn-outline-secondary">{bi("Back to products", "প্রোডাক্টে ফিরুন")}</Link>
          <Button onClick={() => setEditing("new")}>
            <IconifyIcon icon="solar:add-circle-bold-duotone" className="me-1" />
            {bi("New category", "নতুন ক্যাটেগরি")}
          </Button>
        </Col>
      </Row>

      <Row className="g-2 mb-3">
        {[
          { en: "Categories", bn: "ক্যাটেগরি", v: cats.length, tone: "primary", icon: "solar:clipboard-list-bold-duotone" },
          { en: "In use", bn: "ব্যবহৃত", v: cats.length - emptyCount, tone: "success", icon: "solar:box-bold-duotone" },
          { en: "Empty", bn: "খালি", v: emptyCount, tone: "secondary", icon: "solar:danger-triangle-bold-duotone" },
          { en: "Products without a category", bn: "ক্যাটেগরিহীন প্রোডাক্ট", v: undefined, tone: "warning", icon: "solar:tag-bold-duotone" },
        ].map((t) => {
          const body = (
            <div className="card-body py-2 px-3 d-flex align-items-center gap-2">
              <span className={`avatar-sm rounded bg-${t.tone}-subtle text-${t.tone} d-flex align-items-center justify-content-center flex-shrink-0`}>
                <IconifyIcon icon={t.icon} className="fs-20" />
              </span>
              <span>
                <span className="d-block fs-18 fw-semibold lh-sm">{t.v === undefined ? bi("Open list", "তালিকা দেখুন") : t.v.toLocaleString()}</span>
                <span className="d-block text-muted fs-12">{bi(t.en, t.bn)}</span>
              </span>
            </div>
          );
          return (
            <Col key={t.en} xs={6} xl={3}>
              {t.v === undefined ? <Link href="/admin/products?uncategorized=1" className="card mb-0 text-reset">{body}</Link> : <div className="card mb-0">{body}</div>}
            </Col>
          );
        })}
      </Row>

      <Card>
        <CardHeader>
          <Row className="g-2 align-items-center">
            <Col md={4}><Form.Control value={search} onChange={(e) => setSearch(e.target.value)} placeholder={bi("Search name or code", "নাম বা কোড খুঁজুন")} /></Col>
            <Col md="auto"><Form.Check type="switch" id="cat-empty" label={bi("Only empty categories", "শুধু খালি ক্যাটেগরি")} checked={onlyEmpty} onChange={(e) => setOnlyEmpty(e.target.checked)} /></Col>
            <Col className="text-end text-muted fs-13">{shown.length} / {cats.length}</Col>
          </Row>
        </CardHeader>
        <CardBody className="p-0">
          {err && <Alert variant="danger" className="m-3" dismissible onClose={() => setErr(null)}>{err}</Alert>}
          <div className="table-responsive">
            <Table hover className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>{bi("Name", "নাম")}</th>
                  <th>{bi("Code", "কোড")}</th>
                  <th>{bi("Parent", "মূল ক্যাটেগরি")}</th>
                  <th>{bi("Audience", "শ্রোতা")}</th>
                  <th className="text-center">{bi("Products", "প্রোডাক্ট")}</th>
                  <th className="text-center">{bi("Sub-categories", "উপ-ক্যাটেগরি")}</th>
                  <th className="text-center">{bi("Order", "ক্রম")}</th>
                  <th>{bi("Status", "অবস্থা")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {meta && cats.length === 0 && (
                  <tr><td colSpan={9} className="text-center text-muted py-4">{bi("No categories yet.", "এখনো কোনো ক্যাটেগরি নেই।")}</td></tr>
                )}
                {shown.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className="fw-semibold">{c.nameEn}</span>
                      {c.nameBn && <span className="d-block text-muted fs-13">{c.nameBn}</span>}
                    </td>
                    <td className="fs-13">{c.code}</td>
                    <td>{nameOf(c.parentId)}</td>
                    <td>{c.scope ?? "—"}</td>
                    <td className="text-center">{used(c) > 0 ? <Link href={`/admin/products?categoryId=${c.id}`}>{used(c).toLocaleString()}</Link> : 0}</td>
                    <td className="text-center">{c._count.children}</td>
                    <td className="text-center">{c.sortOrder}</td>
                    <td>{c.isActive ? <Badge bg="success">{bi("Active", "সক্রিয়")}</Badge> : <Badge bg="secondary">{bi("Hidden", "লুকানো")}</Badge>}</td>
                    <td className="text-end text-nowrap">
                      <Button size="sm" variant="light" className="me-1" onClick={() => setEditing(c)} aria-label={bi("Edit category", "ক্যাটেগরি সম্পাদনা")}>
                        <IconifyIcon icon="solar:pen-bold-duotone" />
                      </Button>
                      <Button size="sm" variant="light" onClick={() => remove(c)} aria-label={bi("Delete category", "ক্যাটেগরি মুছুন")}>
                        <IconifyIcon icon="solar:trash-bin-trash-bold-duotone" className="text-danger" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </CardBody>
      </Card>

      <CategoryModal
        editing={editing}
        cats={cats}
        onHide={() => setEditing(null)}
        onSaved={async () => {
          setEditing(null);
          await load();
        }}
      />
    </>
  );
}

function CategoryModal({
  editing,
  cats,
  onHide,
  onSaved,
}: Readonly<{ editing: ProductCategory | "new" | null; cats: ProductCategory[]; onHide: () => void; onSaved: () => Promise<void> }>) {
  const bi = useBi();
  const isNew = editing === "new";
  const c = editing && editing !== "new" ? editing : null;
  const [f, setF] = useState<Draft>(blankDraft);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [seenEditing, setSeenEditing] = useState(editing);
  if (editing !== seenEditing) {
    setSeenEditing(editing);
    if (editing) {
      setErr(null);
      setF(
      c
        ? { code: c.code, nameEn: c.nameEn, nameBn: c.nameBn ?? "", parentId: c.parentId ?? "", scope: c.scope ?? "", sortOrder: String(c.sortOrder), isActive: c.isActive }
        : blankDraft,
    );
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const common = {
      nameEn: f.nameEn.trim(),
      nameBn: f.nameBn.trim() || null,
      parentId: f.parentId || null,
      scope: f.scope || null,
      sortOrder: Number(f.sortOrder) || 0,
      isActive: f.isActive,
    };
    try {
      if (isNew) await createCategory({ ...common, code: f.code.trim().toLowerCase() });
      else if (c) await updateCategory(c.id, common);
      await onSaved();
    } catch (e2: unknown) {
      setErr(errorText(e2));
    } finally {
      setBusy(false);
    }
  };

  // A category cannot be its own parent; children are offered as parents too, the server rejects cycles.
  const parentOptions = cats.filter((x) => !c || x.id !== c.id);

  return (
    <Modal show={editing !== null} onHide={onHide} centered size="lg">
      <Form onSubmit={submit}>
        <Modal.Header closeButton>
          <Modal.Title>{isNew ? bi("New category", "নতুন ক্যাটেগরি") : bi("Edit category", "ক্যাটেগরি সম্পাদনা")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {err && <Alert variant="danger">{err}</Alert>}
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>{bi("Name (English) *", "নাম (ইংরেজি) *")}</Form.Label>
              <Form.Control required value={f.nameEn} onChange={(e) => setF({ ...f, nameEn: e.target.value })} />
            </Col>
            <Col md={6}>
              <Form.Label>{bi("Name (Bengali)", "নাম (বাংলা)")}</Form.Label>
              <Form.Control value={f.nameBn} onChange={(e) => setF({ ...f, nameBn: e.target.value })} />
            </Col>
            <Col md={6}>
              <Form.Label>{bi("Code *", "কোড *")}</Form.Label>
              <Form.Control disabled={!isNew} required={isNew} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toLowerCase() })} placeholder="dog-food" />
              {isNew && <Form.Text className="text-muted">{bi("Capitals, digits and _ only. Cannot change later.", "শুধু বড় হাতের অক্ষর, সংখ্যা ও _। পরে বদলানো যাবে না।")}</Form.Text>}
            </Col>
            <Col md={6}>
              <Form.Label>{bi("Parent category", "মূল ক্যাটেগরি")}</Form.Label>
              <Form.Select value={f.parentId} onChange={(e) => setF({ ...f, parentId: e.target.value })}>
                <option value="">{bi("None (top level)", "নেই (সর্বোচ্চ স্তর)")}</option>
                {parentOptions.map((x) => <option key={x.id} value={x.id}>{x.nameEn}</option>)}
              </Form.Select>
            </Col>
            <Col md={4}>
              <Form.Label>{bi("Audience", "শ্রোতা")}</Form.Label>
              <Form.Select value={f.scope} onChange={(e) => setF({ ...f, scope: e.target.value as "" | Audience })}>
                <option value="">{bi("All", "সব")}</option>
                <option value="PET">{bi("Pet", "পোষা প্রাণী")}</option>
                <option value="VET">{bi("Vet", "ভেটেরিনারি")}</option>
                <option value="FARM">{bi("Farm", "খামার")}</option>
              </Form.Select>
            </Col>
            <Col md={4}>
              <Form.Label>{bi("Sort order", "ক্রম")}</Form.Label>
              <Form.Control type="number" min={0} value={f.sortOrder} onChange={(e) => setF({ ...f, sortOrder: e.target.value })} />
            </Col>
            <Col md={4} className="d-flex align-items-end">
              <Form.Check type="switch" id="cat-active" label={bi("Visible", "দেখাবে")} checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide} disabled={busy}>{bi("Cancel", "বাতিল")}</Button>
          <Button type="submit" disabled={busy}>{busy ? bi("Saving…", "সেভ হচ্ছে…") : bi("Save", "সেভ করুন")}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
