"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Alert, Button, Card, CardBody, CardHeader, Col, Form, Modal, Row, Table } from "react-bootstrap";

import PageTitle from "@/components/PageTitle";
import Pagination from "@/components/Pagination";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { createBrand, deleteBrand, listBrands, mergeBrands, updateBrand } from "@/lib/products/api";
import { errorText, useBi } from "@/lib/products/text";
import type { Brand, BrandList } from "@/lib/products/types";

type StatusFilter = "all" | "active" | "hidden";

export function BrandsView({ startNew = false }: Readonly<{ startNew?: boolean }>) {
  const bi = useBi();
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<"name" | "products">("products");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [data, setData] = useState<BrandList | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState<Brand | "new" | null>(startNew ? "new" : null);
  const [merging, setMerging] = useState<Brand | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await listBrands({ q, status, sort, page, pageSize }));
      setErr(null);
    } catch (e: unknown) {
      setErr(errorText(e));
    }
  }, [q, status, sort, page, pageSize]);

  useEffect(() => {
    let alive = true;
    listBrands({ q, status, sort, page, pageSize })
      .then((d) => {
        if (!alive) return;
        setData(d);
        setErr(null);
      })
      .catch((e: unknown) => {
        if (alive) setErr(errorText(e));
      });
    return () => {
      alive = false;
    };
  }, [q, status, sort, page, pageSize]);

  const search = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setQ(qInput.trim());
  };

  const remove = async (b: Brand) => {
    if (!window.confirm(bi(`Delete brand "${b.name}"?`, `"${b.name}" ব্র্যান্ড মুছবেন?`))) return;
    try {
      await deleteBrand(b.id);
      await load();
    } catch (e: unknown) {
      setErr(errorText(e));
    }
  };

  const toggle = async (b: Brand) => {
    try {
      await updateBrand(b.id, { isActive: !b.isActive });
      await load();
    } catch (e: unknown) {
      setErr(errorText(e));
    }
  };

  return (
    <>
      <PageTitle titleKey="nav.brands" />
      <Row className="mb-3 align-items-center">
        <Col>
          <h4 className="mb-0">{bi("Brands", "ব্র্যান্ড")}</h4>
          <p className="text-muted mb-0 fs-13">
            {bi(
              "One list of brands for all products. Renaming a brand updates every product that uses it. Use Merge to combine duplicates.",
              "সব প্রোডাক্টের জন্য একটি ব্র্যান্ড তালিকা। ব্র্যান্ডের নাম বদলালে তা ব্যবহারকারী সব প্রোডাক্টে বদলে যায়। একই ব্র্যান্ড দুইবার থাকলে মার্জ করুন।",
            )}
          </p>
        </Col>
        <Col xs="auto" className="d-flex gap-2">
          <Link href="/admin/products" className="btn btn-outline-secondary">{bi("Back to products", "প্রোডাক্টে ফিরুন")}</Link>
          <Button onClick={() => setEditing("new")}>
            <IconifyIcon icon="solar:add-circle-bold-duotone" className="me-1" />
            {bi("New brand", "নতুন ব্র্যান্ড")}
          </Button>
        </Col>
      </Row>

      <Row className="g-2 mb-3">
        {[
          { en: "Brands", bn: "ব্র্যান্ড", v: data?.stats.all, icon: "solar:tag-bold-duotone", tone: "primary", href: "" },
          { en: "Active", bn: "সক্রিয়", v: data?.stats.active, icon: "solar:box-bold-duotone", tone: "success", href: "" },
          { en: "Hidden", bn: "লুকানো", v: data?.stats.hidden, icon: "solar:eye-broken", tone: "secondary", href: "" },
          { en: "Products without a brand", bn: "ব্র্যান্ডহীন প্রোডাক্ট", v: data?.stats.productsWithoutBrand, icon: "solar:danger-triangle-bold-duotone", tone: "warning", href: "/admin/products?noBrand=1" },
        ].map((t) => {
          const body = (
            <div className="card-body py-2 px-3 d-flex align-items-center gap-2">
              <span className={`avatar-sm rounded bg-${t.tone}-subtle text-${t.tone} d-flex align-items-center justify-content-center flex-shrink-0`}>
                <IconifyIcon icon={t.icon} className="fs-20" />
              </span>
              <span>
                <span className="d-block fs-18 fw-semibold lh-sm">{t.v === undefined ? "—" : t.v.toLocaleString()}</span>
                <span className="d-block text-muted fs-12">{bi(t.en, t.bn)}</span>
              </span>
            </div>
          );
          return (
            <Col key={t.en} xs={6} xl={3}>
              {t.href ? <Link href={t.href} className="card mb-0 text-reset">{body}</Link> : <div className="card mb-0">{body}</div>}
            </Col>
          );
        })}
      </Row>

      <Card>
        <CardHeader>
          <Form onSubmit={search}>
            <Row className="g-2 align-items-end">
              <Col md={3}>
                <Form.Label className="fs-13 text-muted mb-1">{bi("Search", "খুঁজুন")}</Form.Label>
                <Form.Control value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder={bi("Brand name", "ব্র্যান্ডের নাম")} />
              </Col>
              <Col md={2}>
                <Form.Label className="fs-13 text-muted mb-1">{bi("Sort", "সাজান")}</Form.Label>
                <Form.Select value={sort} onChange={(e) => { setSort(e.target.value as "name" | "products"); setPage(1); }}>
                  <option value="products">{bi("Most products", "সবচেয়ে বেশি প্রোডাক্ট")}</option>
                  <option value="name">{bi("Name A–Z", "নাম A–Z")}</option>
                </Form.Select>
              </Col>
              <Col md={3}>
                <Form.Label className="fs-13 text-muted mb-1">{bi("Status", "অবস্থা")}</Form.Label>
                <Form.Select value={status} onChange={(e) => { setStatus(e.target.value as StatusFilter); setPage(1); }}>
                  <option value="all">{bi("All", "সব")}</option>
                  <option value="active">{bi("Active", "সক্রিয়")}</option>
                  <option value="hidden">{bi("Hidden", "লুকানো")}</option>
                </Form.Select>
              </Col>
              <Col md={2}>
                <Button type="submit" className="w-100">{bi("Apply", "প্রয়োগ")}</Button>
              </Col>
            </Row>
          </Form>
        </CardHeader>
        <CardBody className="p-0">
          {err && <Alert variant="danger" className="m-3" dismissible onClose={() => setErr(null)}>{err}</Alert>}
          <div className="table-responsive">
            <Table hover className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th style={{ width: 56 }}>{bi("Logo", "লোগো")}</th>
                  <th>{bi("Brand", "ব্র্যান্ড")}</th>
                  <th>{bi("Website", "ওয়েবসাইট")}</th>
                  <th className="text-center">{bi("Products", "প্রোডাক্ট")}</th>
                  <th>{bi("Status", "অবস্থা")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {!data && !err && <tr><td colSpan={6} className="text-center text-muted py-4">{bi("Loading…", "লোড হচ্ছে…")}</td></tr>}
                {data && data.items.length === 0 && (
                  <tr><td colSpan={6} className="text-center text-muted py-4">{bi("No brands found.", "কোনো ব্র্যান্ড পাওয়া যায়নি।")}</td></tr>
                )}
                {data?.items.map((b) => (
                  <tr key={b.id}>
                    <td>
                      {b.logoUrl ? (
                        <img src={b.logoUrl} alt="" width={36} height={36} className="rounded object-fit-contain" />
                      ) : (
                        <div className="avatar-sm bg-primary-subtle text-primary rounded d-flex align-items-center justify-content-center fw-semibold">{b.name.trim().slice(0, 2).toUpperCase()}</div>
                      )}
                    </td>
                    <td>
                      <span className="fw-semibold">{b.name}</span>
                      {b.nameBn && <span className="d-block text-muted fs-13">{b.nameBn}</span>}
                    </td>
                    <td className="fs-13">
                      {b.website ? <a href={b.website} target="_blank" rel="noopener noreferrer">{b.website.replace(/^https?:\/\//, "")}</a> : "—"}
                    </td>
                    <td className="text-center">
                      {b._count.products > 0 ? (
                        <Link href={`/admin/products?brandId=${b.id}`}>{b._count.products}</Link>
                      ) : 0}
                    </td>
                    <td>
                      <Button size="sm" variant={b.isActive ? "outline-success" : "outline-secondary"} className="py-0" onClick={() => toggle(b)}>
                        {b.isActive ? bi("Active", "সক্রিয়") : bi("Hidden", "লুকানো")}
                      </Button>
                    </td>
                    <td className="text-end text-nowrap">
                      <Button size="sm" variant="light" className="me-1" onClick={() => setEditing(b)} aria-label={bi("Edit brand", "ব্র্যান্ড সম্পাদনা")}>
                        <IconifyIcon icon="solar:pen-bold-duotone" />
                      </Button>
                      <Button size="sm" variant="light" className="me-1" onClick={() => setMerging(b)} aria-label={bi("Merge into another brand", "অন্য ব্র্যান্ডে মার্জ")} title={bi("Merge into another brand", "অন্য ব্র্যান্ডে মার্জ")}>
                        <IconifyIcon icon="solar:link-round-bold-duotone" />
                      </Button>
                      <Button size="sm" variant="light" onClick={() => remove(b)} aria-label={bi("Delete brand", "ব্র্যান্ড মুছুন")}>
                        <IconifyIcon icon="solar:trash-bin-trash-bold-duotone" className="text-danger" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </CardBody>
        {data && data.total > 0 && (
          <div className="card-footer">
            <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} />
          </div>
        )}
      </Card>

      <BrandModal
        editing={editing}
        onHide={() => setEditing(null)}
        onSaved={async () => {
          setEditing(null);
          await load();
        }}
      />
      <MergeModal
        source={merging}
        onHide={() => setMerging(null)}
        onDone={async () => {
          setMerging(null);
          await load();
        }}
      />
    </>
  );
}

function BrandModal({ editing, onHide, onSaved }: Readonly<{ editing: Brand | "new" | null; onHide: () => void; onSaved: () => Promise<void> }>) {
  const bi = useBi();
  const isNew = editing === "new";
  const b = editing && editing !== "new" ? editing : null;
  const blank = { name: "", nameBn: "", website: "", logoUrl: "", notes: "", isActive: true };
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [seenEditing, setSeenEditing] = useState(editing);
  if (editing !== seenEditing) {
    setSeenEditing(editing);
    if (editing) {
      setErr(null);
      setF(b ? { name: b.name, nameBn: b.nameBn ?? "", website: b.website ?? "", logoUrl: b.logoUrl ?? "", notes: b.notes ?? "", isActive: b.isActive } : blank);
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const body = {
      name: f.name.trim(),
      nameBn: f.nameBn.trim() || null,
      website: f.website.trim() || null,
      logoUrl: f.logoUrl.trim() || null,
      notes: f.notes.trim() || null,
      isActive: f.isActive,
    };
    setBusy(true);
    setErr(null);
    try {
      if (isNew) await createBrand(body);
      else if (b) await updateBrand(b.id, body);
      await onSaved();
    } catch (e2: unknown) {
      setErr(errorText(e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal show={editing !== null} onHide={onHide} centered size="lg">
      <Form onSubmit={submit}>
        <Modal.Header closeButton>
          <Modal.Title>{isNew ? bi("New brand", "নতুন ব্র্যান্ড") : bi("Edit brand", "ব্র্যান্ড সম্পাদনা")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {err && <Alert variant="danger">{err}</Alert>}
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>{bi("Name *", "নাম *")}</Form.Label>
              <Form.Control required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
              {!isNew && <Form.Text className="text-muted">{bi("Renaming updates every product with this brand.", "নাম বদলালে এই ব্র্যান্ডের সব প্রোডাক্টে বদলে যাবে।")}</Form.Text>}
            </Col>
            <Col md={6}>
              <Form.Label>{bi("Name (Bengali)", "নাম (বাংলা)")}</Form.Label>
              <Form.Control value={f.nameBn} onChange={(e) => setF({ ...f, nameBn: e.target.value })} />
            </Col>
            <Col md={6}>
              <Form.Label>{bi("Website", "ওয়েবসাইট")}</Form.Label>
              <Form.Control value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} placeholder="https://" />
            </Col>
            <Col md={6}>
              <Form.Label>{bi("Logo URL", "লোগোর লিংক")}</Form.Label>
              <Form.Control type="url" value={f.logoUrl} onChange={(e) => setF({ ...f, logoUrl: e.target.value })} placeholder="https://" />
            </Col>
            <Col xs={12}>
              <Form.Label>{bi("Notes", "নোট")}</Form.Label>
              <Form.Control as="textarea" rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
            </Col>
            <Col xs={12}>
              <Form.Check type="switch" id="brand-active" label={bi("Active (offered when choosing a brand)", "সক্রিয় (ব্র্যান্ড বাছাইয়ে দেখাবে)")} checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} />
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

function MergeModal({ source, onHide, onDone }: Readonly<{ source: Brand | null; onHide: () => void; onDone: () => Promise<void> }>) {
  const bi = useBi();
  const [targets, setTargets] = useState<Brand[]>([]);
  const [targetId, setTargetId] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [seenSource, setSeenSource] = useState(source);
  if (source !== seenSource) {
    setSeenSource(source);
    if (source) {
      setTargetId("");
      setErr(null);
    }
  }

  useEffect(() => {
    if (!source) return;
    let alive = true;
    listBrands({ q: "", status: "all", sort: "name", page: 1, pageSize: 200 })
      .then((d) => {
        if (alive) setTargets(d.items.filter((x) => x.id !== source.id));
      })
      .catch((e: unknown) => {
        if (alive) setErr(errorText(e));
      });
    return () => {
      alive = false;
    };
  }, [source]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!source || !targetId) return;
    const target = targets.find((t) => t.id === targetId);
    if (!window.confirm(bi(`Move all products of "${source.name}" to "${target?.name}" and delete "${source.name}"? This cannot be undone.`, `"${source.name}"-এর সব প্রোডাক্ট "${target?.name}"-এ সরিয়ে "${source.name}" মুছে ফেলবেন? এটি ফেরানো যাবে না।`))) return;
    setBusy(true);
    setErr(null);
    try {
      await mergeBrands(source.id, targetId);
      await onDone();
    } catch (e2: unknown) {
      setErr(errorText(e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal show={source !== null} onHide={onHide} centered>
      <Form onSubmit={submit}>
        <Modal.Header closeButton><Modal.Title>{bi("Merge brand", "ব্র্যান্ড মার্জ")}</Modal.Title></Modal.Header>
        <Modal.Body>
          {err && <Alert variant="danger">{err}</Alert>}
          <p>
            {bi("Move every product of ", "যে ব্র্যান্ডের সব প্রোডাক্ট সরবে: ")}
            <strong>{source?.name}</strong>
            {bi(" into:", " — সরবে এখানে:")}
          </p>
          <Form.Select required value={targetId} onChange={(e) => setTargetId(e.target.value)}>
            <option value="">{bi("Choose the brand to keep", "যে ব্র্যান্ড থাকবে সেটি বাছুন")}</option>
            {targets.map((t) => <option key={t.id} value={t.id}>{t.name} ({t._count.products})</option>)}
          </Form.Select>
          <p className="text-muted fs-13 mt-3 mb-0">{bi(`"${source?.name ?? ""}" is deleted after the move.`, `সরানোর পর "${source?.name ?? ""}" মুছে যাবে।`)}</p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide} disabled={busy}>{bi("Cancel", "বাতিল")}</Button>
          <Button type="submit" variant="danger" disabled={busy || !targetId}>{bi("Merge", "মার্জ করুন")}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
