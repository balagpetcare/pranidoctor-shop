"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Alert, Badge, Button, Card, CardBody, CardHeader, CardTitle, Col, Form, Modal, Row, Table } from "react-bootstrap";

import PageTitle from "@/components/PageTitle";
import { CrumbLabel } from "@/context/useCrumbContext";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import {
  addImage,
  addSource,
  addVariant,
  deleteImage,
  deleteProduct,
  deleteSource,
  deleteVariant,
  getBrandOptions,
  getCategories,
  getProduct,
  reorderImages,
  updateImage,
  updateProduct,
  updateSource,
  updateVariant,
} from "@/lib/products/api";
import { errorText, useBi } from "@/lib/products/text";
import type {
  Audience,
  BrandOption,
  ProductCategory,
  ProductDetail,
  ProductImage,
  ProductInput,
  ProductSource,
  ProductVariant,
  SourceInput,
  StockStatus,
  VariantInput,
} from "@/lib/products/types";

import { ImagePreview, ProductThumb, imageSrc } from "./ProductThumb";
import { RichTextEditor } from "./RichTextEditor";

type Tab = "details" | "content" | "variants" | "sources" | "images";
const num = (v: string | null | undefined) => (v === null || v === undefined || v === "" ? null : Number(v));
const shortHost = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};

export function ProductDetailView() {
  const bi = useBi();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const [tab, setTab] = useState<Tab>("details");
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cats, setCats] = useState<ProductCategory[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);
  // set by the "Add product" page when some parts could not be saved along with the product
  const [warnings, setWarnings] = useState<string[]>([]);

  const reload = useCallback(async () => {
    try {
      setProduct(await getProduct(id));
      setLoadError(null);
    } catch (e: unknown) {
      setLoadError(errorText(e));
    }
  }, [id]);

  useEffect(() => {
    let pending: string[] = [];
    try {
      const raw = sessionStorage.getItem("pd-create-warnings");
      if (raw) {
        sessionStorage.removeItem("pd-create-warnings");
        const list: unknown = JSON.parse(raw);
        if (Array.isArray(list)) pending = list.filter((x): x is string => typeof x === "string");
      }
    } catch {
      /* ignore */
    }
    let alive = true;
    getProduct(id)
      .then((p) => {
        if (pending.length) setWarnings(pending);
        if (!alive) return;
        setProduct(p);
        setLoadError(null);
      })
      .catch((e: unknown) => {
        if (alive) setLoadError(errorText(e));
      });
    getCategories().then((m) => setCats(m.categories)).catch(() => setCats([]));
    getBrandOptions().then(setBrands).catch(() => setBrands([]));
    return () => {
      alive = false;
    };
  }, [id]);

  if (!product) {
    return (
      <>
        <PageTitle titleKey="nav.products" />
        {loadError ? <Alert variant="danger">{loadError}</Alert> : <p className="text-muted">{bi("Loading…", "লোড হচ্ছে…")}</p>}
      </>
    );
  }

  const archived = Boolean(product.archivedAt);
  const tabs: { key: Tab; en: string; bn: string; count?: number }[] = [
    { key: "details", en: "Details", bn: "বিস্তারিত" },
    { key: "content", en: "Content", bn: "কনটেন্ট" },
    { key: "variants", en: "Variants", bn: "ভেরিয়েন্ট", count: product.variants.length },
    { key: "sources", en: "Source links & prices", bn: "সোর্স লিংক ও দাম", count: product.sources.length },
    { key: "images", en: "Images", bn: "ছবি", count: product.images.length },
  ];

  return (
    <>
      <PageTitle titleKey="nav.products" />
      <CrumbLabel id={id} text={product.nameEn} />
      {warnings.length > 0 && (
        <Alert variant="warning" dismissible onClose={() => setWarnings([])}>
          <strong className="d-block mb-1">{bi("The product was created, but these parts were not saved. Add them in the tabs below:", "প্রোডাক্ট তৈরি হয়েছে, কিন্তু এই অংশগুলো সেভ হয়নি। নিচের ট্যাব থেকে যোগ করুন:")}</strong>
          <ul className="mb-0 ps-3">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </Alert>
      )}
      <Card className="mb-3">
        <CardBody className="d-flex gap-3 align-items-center flex-wrap">
          <ProductThumb src={imageSrc(product.images.find((i) => i.isCover) ?? product.images[0])} size={88} fit="contain" />
          <div className="flex-grow-1" style={{ minWidth: 260 }}>
            <p className="fs-13 text-muted mb-1">{product.code}</p>
            <h4 className="mb-1">{bi(product.nameEn, product.nameBn ?? product.nameEn)}</h4>
            <div className="d-flex gap-2 flex-wrap align-items-center fs-13">
              {archived ? <Badge bg="secondary">{bi("Archived", "আর্কাইভ")}</Badge> : <Badge bg="success">{bi("Active", "সক্রিয়")}</Badge>}
              {product.needsReview && <Badge bg="warning" text="dark">{bi("Needs duplicate review", "ডুপ্লিকেট রিভিউ দরকার")}</Badge>}
              {product.brand && (
                <Link href={product.brandId ? `/admin/products?brandId=${product.brandId}` : "/admin/products"} className="text-muted">
                  <IconifyIcon icon="solar:tag-bold-duotone" className="me-1" />{product.brand}
                </Link>
              )}
              {product.category && <span className="text-muted">{product.category.nameEn}{product.categoryLinks.length > 1 ? ` +${product.categoryLinks.length - 1}` : ""}</span>}
            </div>
          </div>
          <div className="d-flex gap-4 text-center">
            <div><div className="fs-20 fw-semibold lh-sm">{product.variants.length}</div><div className="text-muted fs-12">{bi("Variants", "ভেরিয়েন্ট")}</div></div>
            <div><div className="fs-20 fw-semibold lh-sm">{product.sources.length}</div><div className="text-muted fs-12">{bi("Sources", "সোর্স")}</div></div>
            <div><div className="fs-20 fw-semibold lh-sm">{product.images.length}</div><div className="text-muted fs-12">{bi("Images", "ছবি")}</div></div>
          </div>
        </CardBody>
      </Card>

      <ul className="nav nav-tabs mb-3">
        {tabs.map((t) => (
          <li className="nav-item" key={t.key}>
            <button type="button" className={`nav-link ${tab === t.key ? "active" : ""}`} onClick={() => setTab(t.key)}>
              {bi(t.en, t.bn)}
              {t.count !== undefined && <span className="badge bg-light text-dark ms-2">{t.count}</span>}
            </button>
          </li>
        ))}
      </ul>

      {tab === "details" && <DetailsTab product={product} cats={cats} brands={brands} onChanged={reload} onDeleted={() => router.push("/admin/products")} />}
      {tab === "content" && <ContentTab product={product} onChanged={reload} />}
      {tab === "variants" && <VariantsTab product={product} onChanged={reload} />}
      {tab === "sources" && <SourcesTab product={product} onChanged={reload} />}
      {tab === "images" && <ImagesTab product={product} onChanged={reload} />}
    </>
  );
}

/* ───────────────────────── Details ───────────────────────── */

function DetailsTab({
  product,
  cats,
  brands,
  onChanged,
  onDeleted,
}: Readonly<{ product: ProductDetail; cats: ProductCategory[]; brands: BrandOption[]; onChanged: () => Promise<void>; onDeleted: () => void }>) {
  const bi = useBi();
  const [f, setF] = useState({
    nameEn: product.nameEn,
    nameBn: product.nameBn ?? "",
    brand: product.brand ?? "",
    manufacturer: product.manufacturer ?? "",
    audience: (product.audience ?? "") as "" | Audience,
    description: product.description ?? "",
    notes: product.notes ?? "",
    isActive: product.isActive,
  });
  const [catIds, setCatIds] = useState<string[]>(() => [...new Set([...(product.categoryId ? [product.categoryId] : []), ...product.categoryLinks.map((l) => l.categoryId)])]);
  const [mainCat, setMainCat] = useState<string>(product.categoryId ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const archived = Boolean(product.archivedAt);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await updateProduct(product.id, {
        nameEn: f.nameEn.trim(),
        nameBn: f.nameBn.trim() || null,
        brand: f.brand.trim() || null,
        manufacturer: f.manufacturer.trim() || null,
        categoryIds: catIds,
        categoryId: catIds.length ? (catIds.includes(mainCat) ? mainCat : (catIds[0] ?? null)) : null,
        audience: f.audience || null,
        description: f.description.trim() || null,
        notes: f.notes.trim() || null,
        isActive: f.isActive,
      });
      await onChanged();
      setMsg({ kind: "success", text: bi("Saved.", "সেভ হয়েছে।") });
    } catch (err: unknown) {
      setMsg({ kind: "danger", text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const toggleArchive = async () => {
    setBusy(true);
    try {
      await updateProduct(product.id, { archived: !product.archivedAt });
      await onChanged();
    } catch (err: unknown) {
      setMsg({ kind: "danger", text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const ok = window.confirm(
      bi(
        `Permanently delete "${product.nameEn}"? Its variants, source links, prices and images are removed too. This cannot be undone. Archive instead if unsure.`,
        `"${product.nameEn}" স্থায়ীভাবে মুছে ফেলবেন? এর ভেরিয়েন্ট, সোর্স লিংক, দাম ও ছবিও মুছে যাবে। এটি ফেরানো যাবে না। নিশ্চিত না হলে আর্কাইভ করুন।`,
      ),
    );
    if (!ok) return;
    setBusy(true);
    try {
      await deleteProduct(product.id);
      onDeleted();
    } catch (err: unknown) {
      setMsg({ kind: "danger", text: errorText(err) });
      setBusy(false);
    }
  };

  return (
    <Row className="g-3">
      <Col xl={8}>
        <Card>
          <CardHeader><CardTitle as="h5">{bi("Product details", "প্রোডাক্টের তথ্য")}</CardTitle></CardHeader>
          <CardBody>
            {msg && <Alert variant={msg.kind} dismissible onClose={() => setMsg(null)}>{msg.text}</Alert>}
            <Form onSubmit={save}>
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
                  <Form.Label>{bi("Brand", "ব্র্যান্ড")}</Form.Label>
                  <Form.Control list="brand-options-edit" value={f.brand} onChange={(e) => setF({ ...f, brand: e.target.value })} placeholder={bi("Pick or type a new brand", "বেছে নিন বা নতুন লিখুন")} />
                  <datalist id="brand-options-edit">
                    {brands.map((b) => <option key={b.id} value={b.name} />)}
                  </datalist>
                </Col>
                <Col md={6}>
                  <Form.Label>{bi("Manufacturer", "উৎপাদক")}</Form.Label>
                  <Form.Control value={f.manufacturer} onChange={(e) => setF({ ...f, manufacturer: e.target.value })} />
                </Col>
                <Col xs={12}>
                  <Form.Label>{bi("Categories", "ক্যাটেগরি")}</Form.Label>
                  <CategoryPicker
                    cats={cats}
                    ids={catIds}
                    main={mainCat}
                    onChange={(ids, main) => {
                      setCatIds(ids);
                      setMainCat(main);
                    }}
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>{bi("Audience", "শ্রোতা")}</Form.Label>
                  <Form.Select value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value as "" | Audience })}>
                    <option value="">{bi("None", "নেই")}</option>
                    <option value="PET">{bi("Pet", "পোষা প্রাণী")}</option>
                    <option value="VET">{bi("Vet", "ভেটেরিনারি")}</option>
                    <option value="FARM">{bi("Farm", "খামার")}</option>
                  </Form.Select>
                </Col>
                <Col xs={12}>
                  <Form.Label>{bi("Description", "বিবরণ")}</Form.Label>
                  <RichTextEditor value={f.description} onChange={(v) => setF({ ...f, description: v })} minHeight={140} />
                </Col>
                <Col xs={12}>
                  <Form.Label>{bi("Internal notes (not shown to customers)", "অভ্যন্তরীণ নোট (ক্রেতাকে দেখানো হবে না)")}</Form.Label>
                  <Form.Control as="textarea" rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
                </Col>
                <Col xs={12}>
                  <Form.Check type="switch" id="p-active" label={bi("Active (visible in the catalogue)", "সক্রিয় (ক্যাটালগে দেখাবে)")} checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} />
                </Col>
              </Row>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <Button type="submit" disabled={busy}>{busy ? bi("Saving…", "সেভ হচ্ছে…") : bi("Save changes", "পরিবর্তন সেভ করুন")}</Button>
              </div>
            </Form>
          </CardBody>
        </Card>
      </Col>
      <Col xl={4}>
        <Card>
          <CardHeader><CardTitle as="h5">{bi("Record", "রেকর্ড")}</CardTitle></CardHeader>
          <CardBody>
            <dl className="row mb-3 fs-14">
              <dt className="col-5 text-muted">{bi("Code", "কোড")}</dt>
              <dd className="col-7">{product.code}</dd>
              <dt className="col-5 text-muted">{bi("Status", "অবস্থা")}</dt>
              <dd className="col-7">{archived ? bi("Archived", "আর্কাইভ") : bi("Active", "সক্রিয়")}</dd>
              <dt className="col-5 text-muted">{bi("Variants", "ভেরিয়েন্ট")}</dt>
              <dd className="col-7">{product.variants.length}</dd>
              <dt className="col-5 text-muted">{bi("Source links", "সোর্স লিংক")}</dt>
              <dd className="col-7">{product.sources.length}</dd>
              <dt className="col-5 text-muted">{bi("Images", "ছবি")}</dt>
              <dd className="col-7">{product.images.length}</dd>
              {product.matchConfidence && (
                <>
                  <dt className="col-5 text-muted">{bi("Match", "মিল")}</dt>
                  <dd className="col-7">{product.matchConfidence}{product.sources.length > 1 ? ` · ${bi("merged", "একত্রিত")}` : ""}</dd>
                </>
              )}
            </dl>
            {product.needsReview && (
              <Alert variant="warning" className="fs-13">
                <p className="mb-2">{bi("This product was merged from several websites with low or medium confidence. Check that the listings are really the same product.", "এই প্রোডাক্ট একাধিক ওয়েবসাইট থেকে কম বা মাঝারি নিশ্চয়তায় মেলানো হয়েছে। লিস্টিংগুলো সত্যিই একই প্রোডাক্ট কি না দেখুন।")}</p>
                <Button size="sm" variant="warning" disabled={busy} onClick={async () => { setBusy(true); try { await updateProduct(product.id, { needsReview: false }); await onChanged(); } catch (err: unknown) { setMsg({ kind: "danger", text: errorText(err) }); } finally { setBusy(false); } }}>
                  {bi("Mark review done", "রিভিউ শেষ")}
                </Button>
              </Alert>
            )}
            <div className="d-grid gap-2">
              <Button variant="outline-secondary" onClick={toggleArchive} disabled={busy}>
                <IconifyIcon icon={archived ? "solar:undo-left-round-bold-duotone" : "solar:archive-bold-duotone"} className="me-1" />
                {archived ? bi("Restore product", "প্রোডাক্ট ফেরত আনুন") : bi("Archive product", "প্রোডাক্ট আর্কাইভ করুন")}
              </Button>
              <Button variant="outline-danger" onClick={remove} disabled={busy}>
                <IconifyIcon icon="solar:trash-bin-trash-bold-duotone" className="me-1" />
                {bi("Delete permanently", "স্থায়ীভাবে মুছুন")}
              </Button>
            </div>
          </CardBody>
        </Card>
      </Col>
    </Row>
  );
}

/* ───────────────────────── Variants ───────────────────────── */

const STOCK_OPTIONS: StockStatus[] = ["IN_STOCK", "OUT_OF_STOCK", "UNKNOWN"];

function VariantsTab({ product, onChanged }: Readonly<{ product: ProductDetail; onChanged: () => Promise<void> }>) {
  const bi = useBi();
  const { money } = useI18n();
  const [editing, setEditing] = useState<ProductVariant | "new" | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const remove = async (v: ProductVariant) => {
    if (!window.confirm(bi(`Delete variant "${v.name}"?`, `"${v.name}" ভেরিয়েন্ট মুছবেন?`))) return;
    try {
      await deleteVariant(v.id);
      await onChanged();
    } catch (e: unknown) {
      setErr(errorText(e));
    }
  };

  return (
    <Card>
      <CardHeader className="d-flex justify-content-between align-items-center">
        <CardTitle as="h5" className="mb-0">{bi("Variants (size, pack, strength)", "ভেরিয়েন্ট (সাইজ, প্যাক, শক্তি)")}</CardTitle>
        <Button size="sm" onClick={() => setEditing("new")}>
          <IconifyIcon icon="solar:add-circle-bold-duotone" className="me-1" />
          {bi("Add variant", "ভেরিয়েন্ট যোগ করুন")}
        </Button>
      </CardHeader>
      <CardBody className="p-0">
        {err && <Alert variant="danger" className="m-3" dismissible onClose={() => setErr(null)}>{err}</Alert>}
        <div className="table-responsive">
          <Table hover className="align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>{bi("Name", "নাম")}</th>
                <th>{bi("Code / SKU", "কোড / SKU")}</th>
                <th>{bi("Pack", "প্যাক")}</th>
                <th>{bi("Strength", "শক্তি")}</th>
                <th className="text-end">{bi("Sell price", "বিক্রয় দাম")}</th>
                <th>{bi("Stock", "স্টক")}</th>
                <th>{bi("Links", "লিংক")}</th>
                <th>{bi("Status", "অবস্থা")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {product.variants.length === 0 && (
                <tr><td colSpan={9} className="text-center text-muted py-4">{bi("No variants yet. A product without variants can still be listed.", "এখনো কোনো ভেরিয়েন্ট নেই।")}</td></tr>
              )}
              {product.variants.map((v) => (
                <tr key={v.id}>
                  <td className="fw-semibold">{v.name}</td>
                  <td><span className="d-block">{v.code}</span><span className="text-muted fs-12">{v.sku ?? ""}</span></td>
                  <td>{[v.packSize, v.packUnit].filter(Boolean).join(" ") || "—"}</td>
                  <td>{v.strength ?? "—"}</td>
                  <td className="text-end">{num(v.sellPriceBdt) === null ? "—" : money(num(v.sellPriceBdt)!)}</td>
                  <td>{v.stockStatus ?? "—"}</td>
                  <td className="fs-13 text-muted">{v._count.sources} / {v._count.images}</td>
                  <td>{v.isActive ? <Badge bg="success">{bi("Active", "সক্রিয়")}</Badge> : <Badge bg="secondary">{bi("Off", "বন্ধ")}</Badge>}</td>
                  <td className="text-end text-nowrap">
                    <Button size="sm" variant="light" className="me-1" onClick={() => setEditing(v)} aria-label={bi("Edit variant", "ভেরিয়েন্ট সম্পাদনা")}>
                      <IconifyIcon icon="solar:pen-bold-duotone" />
                    </Button>
                    <Button size="sm" variant="light" onClick={() => remove(v)} aria-label={bi("Delete variant", "ভেরিয়েন্ট মুছুন")}>
                      <IconifyIcon icon="solar:trash-bin-trash-bold-duotone" className="text-danger" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      </CardBody>
      <VariantModal
        productId={product.id}
        editing={editing}
        onHide={() => setEditing(null)}
        onSaved={async () => {
          setEditing(null);
          await onChanged();
        }}
      />
    </Card>
  );
}

function VariantModal({
  productId,
  editing,
  onHide,
  onSaved,
}: Readonly<{ productId: string; editing: ProductVariant | "new" | null; onHide: () => void; onSaved: () => Promise<void> }>) {
  const bi = useBi();
  const isNew = editing === "new";
  const v = editing && editing !== "new" ? editing : null;
  const [f, setF] = useState({ code: "", name: "", sku: "", packSize: "", packUnit: "", strength: "", sellPriceBdt: "", stockStatus: "" as "" | StockStatus, isActive: true });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [seenEditing, setSeenEditing] = useState(editing);
  if (editing !== seenEditing) {
    setSeenEditing(editing);
    if (editing) {
      setErr(null);
      setF(
      v
        ? { code: v.code, name: v.name, sku: v.sku ?? "", packSize: v.packSize ?? "", packUnit: v.packUnit ?? "", strength: v.strength ?? "", sellPriceBdt: v.sellPriceBdt ?? "", stockStatus: v.stockStatus ?? "", isActive: v.isActive }
        : { code: "", name: "", sku: "", packSize: "", packUnit: "", strength: "", sellPriceBdt: "", stockStatus: "", isActive: true },
    );
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const body: VariantInput = {
      name: f.name.trim(),
      sku: f.sku.trim() || null,
      packSize: f.packSize.trim() || null,
      packUnit: f.packUnit.trim() || null,
      strength: f.strength.trim() || null,
      sellPriceBdt: f.sellPriceBdt === "" ? null : Number(f.sellPriceBdt),
      stockStatus: f.stockStatus || null,
      isActive: f.isActive,
    };
    setBusy(true);
    setErr(null);
    try {
      if (isNew) await addVariant(productId, { ...body, code: f.code.trim() || undefined });
      else if (v) await updateVariant(v.id, body);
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
          <Modal.Title>{isNew ? bi("Add variant", "ভেরিয়েন্ট যোগ করুন") : bi("Edit variant", "ভেরিয়েন্ট সম্পাদনা")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {err && <Alert variant="danger">{err}</Alert>}
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>{bi("Name *", "নাম *")}</Form.Label>
              <Form.Control required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={bi("e.g. 500 g pack", "যেমন: ৫০০ গ্রাম প্যাক")} />
            </Col>
            <Col md={6}>
              <Form.Label>{bi("Code (optional)", "কোড (ঐচ্ছিক)")}</Form.Label>
              <Form.Control disabled={!isNew} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder={isNew ? "" : undefined} />
            </Col>
            <Col md={4}>
              <Form.Label>SKU</Form.Label>
              <Form.Control value={f.sku} onChange={(e) => setF({ ...f, sku: e.target.value })} />
            </Col>
            <Col md={4}>
              <Form.Label>{bi("Pack size", "প্যাকের আকার")}</Form.Label>
              <Form.Control value={f.packSize} onChange={(e) => setF({ ...f, packSize: e.target.value })} />
            </Col>
            <Col md={4}>
              <Form.Label>{bi("Pack unit", "প্যাকের একক")}</Form.Label>
              <Form.Control value={f.packUnit} onChange={(e) => setF({ ...f, packUnit: e.target.value })} placeholder="g / kg / ml / pcs" />
            </Col>
            <Col md={6}>
              <Form.Label>{bi("Strength", "শক্তি")}</Form.Label>
              <Form.Control value={f.strength} onChange={(e) => setF({ ...f, strength: e.target.value })} />
            </Col>
            <Col md={3}>
              <Form.Label>{bi("Sell price (BDT)", "বিক্রয় দাম (টাকা)")}</Form.Label>
              <Form.Control type="number" min={0} step="0.01" value={f.sellPriceBdt} onChange={(e) => setF({ ...f, sellPriceBdt: e.target.value })} />
            </Col>
            <Col md={3}>
              <Form.Label>{bi("Stock", "স্টক")}</Form.Label>
              <Form.Select value={f.stockStatus} onChange={(e) => setF({ ...f, stockStatus: e.target.value as "" | StockStatus })}>
                <option value="">{bi("Not set", "সেট করা নেই")}</option>
                {STOCK_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </Form.Select>
            </Col>
            <Col xs={12}>
              <Form.Check type="switch" id="v-active" label={bi("Active", "সক্রিয়")} checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} />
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

/* ───────────────────────── Sources ───────────────────────── */

function SourcesTab({ product, onChanged }: Readonly<{ product: ProductDetail; onChanged: () => Promise<void> }>) {
  const bi = useBi();
  const { money } = useI18n();
  const [editing, setEditing] = useState<ProductSource | "new" | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const remove = async (s: ProductSource) => {
    if (!window.confirm(bi(`Delete the link to ${s.siteName}?`, `${s.siteName}-এর লিংক মুছবেন?`))) return;
    try {
      await deleteSource(s.id);
      await onChanged();
    } catch (e: unknown) {
      setErr(errorText(e));
    }
  };

  const toggle = async (s: ProductSource) => {
    try {
      await updateSource(s.id, { isActive: !s.isActive });
      await onChanged();
    } catch (e: unknown) {
      setErr(errorText(e));
    }
  };

  return (
    <Card>
      <CardHeader className="d-flex justify-content-between align-items-center">
        <CardTitle as="h5" className="mb-0">{bi("Source links and prices", "সোর্স লিংক ও দাম")}</CardTitle>
        <Button size="sm" onClick={() => setEditing("new")}>
          <IconifyIcon icon="solar:link-round-bold-duotone" className="me-1" />
          {bi("Add link", "লিংক যোগ করুন")}
        </Button>
      </CardHeader>
      <CardBody className="p-0">
        {err && <Alert variant="danger" className="m-3" dismissible onClose={() => setErr(null)}>{err}</Alert>}
        <div className="table-responsive">
          <Table hover className="align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>{bi("Site", "সাইট")}</th>
                <th>{bi("Variant", "ভেরিয়েন্ট")}</th>
                <th className="text-end">{bi("Price", "দাম")}</th>
                <th className="text-end">{bi("Original", "মূল দাম")}</th>
                <th>{bi("Availability", "প্রাপ্যতা")}</th>
                <th>{bi("Last seen", "শেষ দেখা")}</th>
                <th>{bi("Status", "অবস্থা")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {product.sources.length === 0 && (
                <tr><td colSpan={8} className="text-center text-muted py-4">{bi("No source links yet.", "এখনো কোনো সোর্স লিংক নেই।")}</td></tr>
              )}
              {product.sources.map((s) => {
                const variant = product.variants.find((v) => v.id === s.variantId);
                const price = num(s.priceBdt);
                const orig = num(s.origPriceBdt);
                return (
                  <tr key={s.id}>
                    <td>
                      <span className="fw-semibold">{s.siteName}</span>
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className="d-block fs-12 text-truncate" style={{ maxWidth: 260 }}>{shortHost(s.url)}</a>
                    </td>
                    <td>{variant ? variant.name : bi("Whole product", "পুরো প্রোডাক্ট")}</td>
                    <td className="text-end">{price === null ? "—" : money(price)}</td>
                    <td className="text-end text-muted">{orig === null ? "—" : money(orig)}</td>
                    <td>{s.availability ?? "—"}</td>
                    <td className="fs-13 text-muted">{s.lastSeenAt ? new Date(s.lastSeenAt).toLocaleDateString() : "—"}</td>
                    <td>
                      <Button size="sm" variant={s.isActive ? "outline-success" : "outline-secondary"} className="py-0" onClick={() => toggle(s)}>
                        {s.isActive ? bi("Active", "সক্রিয়") : bi("Off", "বন্ধ")}
                      </Button>
                    </td>
                    <td className="text-end text-nowrap">
                      <Button size="sm" variant="light" className="me-1" onClick={() => setEditing(s)} aria-label={bi("Edit link", "লিংক সম্পাদনা")}>
                        <IconifyIcon icon="solar:pen-bold-duotone" />
                      </Button>
                      <Button size="sm" variant="light" onClick={() => remove(s)} aria-label={bi("Delete link", "লিংক মুছুন")}>
                        <IconifyIcon icon="solar:trash-bin-trash-bold-duotone" className="text-danger" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </div>
      </CardBody>
      <SourceModal
        productId={product.id}
        variants={product.variants}
        editing={editing}
        onHide={() => setEditing(null)}
        onSaved={async () => {
          setEditing(null);
          await onChanged();
        }}
      />
    </Card>
  );
}

function SourceModal({
  productId,
  variants,
  editing,
  onHide,
  onSaved,
}: Readonly<{ productId: string; variants: ProductVariant[]; editing: ProductSource | "new" | null; onHide: () => void; onSaved: () => Promise<void> }>) {
  const bi = useBi();
  const isNew = editing === "new";
  const s = editing && editing !== "new" ? editing : null;
  const blank = { siteName: "", url: "", sourceProductId: "", variantId: "", priceBdt: "", origPriceBdt: "", availability: "", isActive: true };
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [seenEditing, setSeenEditing] = useState(editing);
  if (editing !== seenEditing) {
    setSeenEditing(editing);
    if (editing) {
      setErr(null);
      setF(
      s
        ? { siteName: s.siteName, url: s.url, sourceProductId: s.sourceProductId ?? "", variantId: s.variantId ?? "", priceBdt: s.priceBdt ?? "", origPriceBdt: s.origPriceBdt ?? "", availability: s.availability ?? "", isActive: s.isActive }
        : blank,
    );
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const body: SourceInput = {
      siteName: f.siteName.trim(),
      url: f.url.trim(),
      sourceProductId: f.sourceProductId.trim() || null,
      variantId: f.variantId || null,
      priceBdt: f.priceBdt === "" ? null : Number(f.priceBdt),
      origPriceBdt: f.origPriceBdt === "" ? null : Number(f.origPriceBdt),
      availability: f.availability.trim() || null,
      isActive: f.isActive,
    };
    setBusy(true);
    setErr(null);
    try {
      if (isNew) await addSource(productId, body);
      else if (s) await updateSource(s.id, body);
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
          <Modal.Title>{isNew ? bi("Add source link", "সোর্স লিংক যোগ করুন") : bi("Edit source link", "সোর্স লিংক সম্পাদনা")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {err && <Alert variant="danger">{err}</Alert>}
          <Row className="g-3">
            <Col md={4}>
              <Form.Label>{bi("Site name *", "সাইটের নাম *")}</Form.Label>
              <Form.Control required value={f.siteName} onChange={(e) => setF({ ...f, siteName: e.target.value })} placeholder="e.g. Pet Shop BD" />
            </Col>
            <Col md={8}>
              <Form.Label>{bi("Product URL *", "প্রোডাক্টের লিংক *")}</Form.Label>
              <Form.Control required type="url" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="https://" />
            </Col>
            <Col md={6}>
              <Form.Label>{bi("Variant", "ভেরিয়েন্ট")}</Form.Label>
              <Form.Select value={f.variantId} onChange={(e) => setF({ ...f, variantId: e.target.value })}>
                <option value="">{bi("Whole product", "পুরো প্রোডাক্ট")}</option>
                {variants.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </Form.Select>
            </Col>
            <Col md={6}>
              <Form.Label>{bi("Site's product ID (optional)", "সাইটের প্রোডাক্ট আইডি (ঐচ্ছিক)")}</Form.Label>
              <Form.Control value={f.sourceProductId} onChange={(e) => setF({ ...f, sourceProductId: e.target.value })} />
            </Col>
            <Col md={3}>
              <Form.Label>{bi("Price (BDT)", "দাম (টাকা)")}</Form.Label>
              <Form.Control type="number" min={0} step="0.01" value={f.priceBdt} onChange={(e) => setF({ ...f, priceBdt: e.target.value })} />
            </Col>
            <Col md={3}>
              <Form.Label>{bi("Original price", "মূল দাম")}</Form.Label>
              <Form.Control type="number" min={0} step="0.01" value={f.origPriceBdt} onChange={(e) => setF({ ...f, origPriceBdt: e.target.value })} />
            </Col>
            <Col md={4}>
              <Form.Label>{bi("Availability", "প্রাপ্যতা")}</Form.Label>
              <Form.Control value={f.availability} onChange={(e) => setF({ ...f, availability: e.target.value })} placeholder="in stock / out of stock" />
            </Col>
            <Col md={2} className="d-flex align-items-end">
              <Form.Check type="switch" id="s-active" label={bi("Active", "সক্রিয়")} checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} />
            </Col>
          </Row>
          <p className="text-muted fs-13 mt-3 mb-0">{bi("A price change is recorded in the price history automatically.", "দাম বদলালে মূল্য-ইতিহাসে স্বয়ংক্রিয়ভাবে লেখা হয়।")}</p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide} disabled={busy}>{bi("Cancel", "বাতিল")}</Button>
          <Button type="submit" disabled={busy}>{busy ? bi("Saving…", "সেভ হচ্ছে…") : bi("Save", "সেভ করুন")}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

/* ───────────────────────── Images ───────────────────────── */

function ImagesTab({ product, onChanged }: Readonly<{ product: ProductDetail; onChanged: () => Promise<void> }>) {
  const bi = useBi();
  const [newUrl, setNewUrl] = useState("");
  const [newVariant, setNewVariant] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<ProductImage | null>(null);
  const [editUrl, setEditUrl] = useState("");
  const [editVariant, setEditVariant] = useState("");

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      await onChanged();
    } catch (e: unknown) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) return;
    run(async () => {
      await addImage(product.id, { sourceUrl: newUrl.trim(), variantId: newVariant || null });
      setNewUrl("");
    });
  };

  const move = (idx: number, dir: -1 | 1) => {
    const ids = product.images.map((i) => i.id);
    const j = idx + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[idx], ids[j]] = [ids[j]!, ids[idx]!];
    run(() => reorderImages(product.id, ids));
  };

  const remove = (im: ProductImage) => {
    if (!window.confirm(bi("Remove this image link?", "এই ছবির লিংক মুছবেন?"))) return;
    run(() => deleteImage(im.id));
  };

  const saveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    run(async () => {
      await updateImage(edit.id, { sourceUrl: editUrl.trim(), variantId: editVariant || null });
      setEdit(null);
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h5" className="mb-2">{bi("Images", "ছবি")}</CardTitle>
        <p className="text-muted fs-13 mb-2">
          {bi(
            "Pictures are loaded from the source websites for this admin view. Customers only see hosted copies, which are not published until hosting permission is confirmed.",
            "এই অ্যাডমিন দেখায় সোর্স ওয়েবসাইট থেকে ছবি লোড হয়। ক্রেতারা শুধু হোস্ট করা কপি দেখবে, যা অনুমতি নিশ্চিত না হওয়া পর্যন্ত প্রকাশ হবে না।",
          )}
        </p>
        <Form onSubmit={add} className="d-flex gap-2 flex-wrap">
          <Form.Control style={{ minWidth: 280, flex: 1 }} type="url" placeholder="https://…/image.jpg" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} />
          <Form.Select style={{ width: 200 }} value={newVariant} onChange={(e) => setNewVariant(e.target.value)}>
            <option value="">{bi("Whole product", "পুরো প্রোডাক্ট")}</option>
            {product.variants.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </Form.Select>
          <Button type="submit" disabled={busy || !newUrl.trim()}>{bi("Add image", "ছবি যোগ করুন")}</Button>
        </Form>
      </CardHeader>
      <CardBody>
        {err && <Alert variant="danger" dismissible onClose={() => setErr(null)}>{err}</Alert>}
        {product.images.length === 0 && <p className="text-muted mb-0">{bi("No images yet.", "এখনো কোনো ছবি নেই।")}</p>}
        <Row className="g-3">
          {product.images.map((im, idx) => {
            const variant = product.variants.find((v) => v.id === im.variantId);
            return (
              <Col key={im.id} sm={6} md={4} xl={3}>
                <Card className="h-100">
                  <div className="ratio ratio-4x3 bg-light rounded-top d-flex align-items-center justify-content-center">
                    <ImagePreview src={imageSrc(im)} openHref={im.sourceUrl} failText={bi("Could not load this picture", "ছবিটি লোড হয়নি")} />
                  </div>
                  <CardBody className="p-2">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fs-13 text-muted text-truncate">{variant ? variant.name : bi("Whole product", "পুরো প্রোডাক্ট")}</span>
                      {im.isCover ? <Badge bg="primary">{bi("Cover", "কভার")}</Badge> : null}
                    </div>
                    <div className="d-flex gap-1 flex-wrap">
                      {!im.isCover && (
                        <Button size="sm" variant="light" disabled={busy} onClick={() => run(() => updateImage(im.id, { isCover: true }))}>{bi("Set cover", "কভার করুন")}</Button>
                      )}
                      <Button size="sm" variant="light" disabled={busy || idx === 0} onClick={() => move(idx, -1)} aria-label={bi("Move up", "উপরে")}>↑</Button>
                      <Button size="sm" variant="light" disabled={busy || idx === product.images.length - 1} onClick={() => move(idx, 1)} aria-label={bi("Move down", "নিচে")}>↓</Button>
                      <Button size="sm" variant="light" disabled={busy} onClick={() => { setEdit(im); setEditUrl(im.sourceUrl); setEditVariant(im.variantId ?? ""); }}>{bi("Edit", "সম্পাদনা")}</Button>
                      <Button size="sm" variant="light" disabled={busy} onClick={() => remove(im)} aria-label={bi("Delete image", "ছবি মুছুন")}>
                        <IconifyIcon icon="solar:trash-bin-trash-bold-duotone" className="text-danger" />
                      </Button>
                    </div>
                  </CardBody>
                </Card>
              </Col>
            );
          })}
        </Row>
      </CardBody>

      <Modal show={edit !== null} onHide={() => setEdit(null)} centered>
        <Form onSubmit={saveEdit}>
          <Modal.Header closeButton><Modal.Title>{bi("Edit image", "ছবি সম্পাদনা")}</Modal.Title></Modal.Header>
          <Modal.Body>
            <Form.Label>{bi("Image URL", "ছবির লিংক")}</Form.Label>
            <Form.Control type="url" required value={editUrl} onChange={(e) => setEditUrl(e.target.value)} className="mb-3" />
            <Form.Label>{bi("Variant", "ভেরিয়েন্ট")}</Form.Label>
            <Form.Select value={editVariant} onChange={(e) => setEditVariant(e.target.value)}>
              <option value="">{bi("Whole product", "পুরো প্রোডাক্ট")}</option>
              {product.variants.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </Form.Select>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setEdit(null)}>{bi("Cancel", "বাতিল")}</Button>
            <Button type="submit" disabled={busy}>{bi("Save", "সেভ করুন")}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Card>
  );
}

/* ───────────────────────── Category picker ───────────────────────── */

function CategoryPicker({
  cats,
  ids,
  main,
  onChange,
}: Readonly<{ cats: ProductCategory[]; ids: string[]; main: string; onChange: (ids: string[], main: string) => void }>) {
  const bi = useBi();
  const byId = new Map(cats.map((c) => [c.id, c]));
  const free = cats.filter((c) => c.isActive && !ids.includes(c.id));
  const mainId = ids.includes(main) ? main : (ids[0] ?? "");
  return (
    <div>
      <div className="d-flex flex-wrap gap-2 mb-2">
        {ids.length === 0 && <span className="text-muted fs-13">{bi("No category yet. Pick one below.", "এখনো ক্যাটেগরি নেই। নিচ থেকে বাছুন।")}</span>}
        {ids.map((id) => {
          const c = byId.get(id);
          const isMain = id === mainId;
          return (
            <span key={id} className={`badge d-inline-flex align-items-center gap-1 fs-13 fw-normal py-2 ${isMain ? "bg-primary" : "bg-light text-dark border"}`}>
              <button
                type="button"
                className="btn btn-link p-0 border-0 lh-1 text-reset"
                title={isMain ? bi("Main category", "মূল ক্যাটেগরি") : bi("Make main category", "মূল ক্যাটেগরি করুন")}
                onClick={() => onChange(ids, id)}
              >
                {isMain ? "★" : "☆"}
              </button>
              {c ? bi(c.nameEn, c.nameBn ?? c.nameEn) : id}
              <button
                type="button"
                className="btn btn-link p-0 border-0 lh-1 text-reset"
                aria-label={bi("Remove category", "ক্যাটেগরি সরান")}
                onClick={() => {
                  const next = ids.filter((x) => x !== id);
                  onChange(next, isMain ? (next[0] ?? "") : mainId);
                }}
              >
                ×
              </button>
            </span>
          );
        })}
      </div>
      <Form.Select
        value=""
        onChange={(e) => {
          if (!e.target.value) return;
          const next = [...ids, e.target.value];
          onChange(next, mainId || e.target.value);
        }}
      >
        <option value="">{bi("Add a category…", "ক্যাটেগরি যোগ করুন…")}</option>
        {free.map((c) => (
          <option key={c.id} value={c.id}>{bi(c.nameEn, c.nameBn ?? c.nameEn)}</option>
        ))}
      </Form.Select>
      <p className="text-muted fs-12 mb-0 mt-1">{bi("★ marks the main category. A product can sit in several categories.", "★ মূল ক্যাটেগরি বোঝায়। একটি প্রোডাক্ট একাধিক ক্যাটেগরিতে থাকতে পারে।")}</p>
    </div>
  );
}

/* ───────────────────────── Content ───────────────────────── */

const CONTENT_FIELDS = [
  { key: "shortDescription", en: "Short description", bn: "সংক্ষিপ্ত বিবরণ", rows: 2, clinical: false },
  { key: "longDescription", en: "Full description", bn: "পূর্ণ বিবরণ", rows: 6, clinical: false },
  { key: "uses", en: "Uses", bn: "ব্যবহার", rows: 3, clinical: true },
  { key: "ingredients", en: "Ingredients", bn: "উপাদান", rows: 3, clinical: true },
  { key: "instructions", en: "Instructions", bn: "ব্যবহারবিধি", rows: 3, clinical: true },
  { key: "warnings", en: "Warnings", bn: "সতর্কতা", rows: 3, clinical: true },
  { key: "contraindications", en: "Contraindications", bn: "প্রতিনির্দেশনা", rows: 3, clinical: true },
] as const;
type ContentKey = (typeof CONTENT_FIELDS)[number]["key"];

function ContentTab({ product, onChanged }: Readonly<{ product: ProductDetail; onChanged: () => Promise<void> }>) {
  const bi = useBi();
  const init = (): Record<ContentKey, string> => ({
    shortDescription: product.shortDescription ?? "",
    longDescription: product.longDescription ?? "",
    uses: product.uses ?? "",
    ingredients: product.ingredients ?? "",
    instructions: product.instructions ?? "",
    warnings: product.warnings ?? "",
    contraindications: product.contraindications ?? "",
  });
  const [f, setF] = useState(init);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const hasClinical = CONTENT_FIELDS.some((c) => c.clinical && f[c.key].trim());
  const verified = Boolean(product.contentVerifiedAt);

  const run = async (body: Parameters<typeof updateProduct>[1], ok: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await updateProduct(product.id, body);
      await onChanged();
      setMsg({ kind: "success", text: ok });
    } catch (e: unknown) {
      setMsg({ kind: "danger", text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    const body: Partial<ProductInput> = {};
    for (const c of CONTENT_FIELDS) body[c.key] = f[c.key].trim() || null;
    // Editing clinical text invalidates an earlier verification
    return run({ ...body, ...(verified ? { contentVerified: false } : {}) }, bi("Saved.", "সেভ হয়েছে।"));
  };

  return (
    <Row className="g-3">
      <Col xl={8}>
        <Card>
          <CardHeader><CardTitle as="h5">{bi("Product content", "প্রোডাক্টের কনটেন্ট")}</CardTitle></CardHeader>
          <CardBody>
            {msg && <Alert variant={msg.kind} dismissible onClose={() => setMsg(null)}>{msg.text}</Alert>}
            <Form onSubmit={save}>
              <Row className="g-3">
                {CONTENT_FIELDS.map((c) => (
                  <Col xs={12} key={c.key}>
                    <Form.Label>
                      {bi(c.en, c.bn)}
                      {c.clinical && <Badge bg="light" text="dark" className="ms-2 fw-normal">{bi("clinical", "ক্লিনিক্যাল")}</Badge>}
                    </Form.Label>
                    <RichTextEditor value={f[c.key]} onChange={(v) => setF((prev) => ({ ...prev, [c.key]: v }))} minHeight={c.rows * 28 + 24} />
                  </Col>
                ))}
              </Row>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <Button type="submit" disabled={busy}>{busy ? bi("Saving…", "সেভ হচ্ছে…") : bi("Save content", "কনটেন্ট সেভ করুন")}</Button>
              </div>
            </Form>
          </CardBody>
        </Card>
      </Col>
      <Col xl={4}>
        <Card>
          <CardHeader><CardTitle as="h5">{bi("Veterinary check", "ভেটেরিনারি যাচাই")}</CardTitle></CardHeader>
          <CardBody>
            <p className="fs-13 text-muted">
              {bi(
                "Uses, ingredients, instructions, warnings and contraindications come from the source websites. They must be reviewed by a qualified veterinarian before they are shown to customers.",
                "ব্যবহার, উপাদান, ব্যবহারবিধি, সতর্কতা ও প্রতিনির্দেশনা সোর্স ওয়েবসাইট থেকে এসেছে। ক্রেতাকে দেখানোর আগে যোগ্য ভেটেরিনারিয়ানকে যাচাই করতে হবে।",
              )}
            </p>
            {!hasClinical ? (
              <Badge bg="secondary">{bi("No clinical text", "ক্লিনিক্যাল লেখা নেই")}</Badge>
            ) : verified ? (
              <>
                <Badge bg="success">{bi("Verified", "যাচাই হয়েছে")}</Badge>
                <p className="fs-12 text-muted mt-2 mb-2">{new Date(product.contentVerifiedAt as string).toLocaleString()}</p>
                <Button size="sm" variant="outline-secondary" disabled={busy} onClick={() => run({ contentVerified: false }, bi("Marked as unverified.", "যাচাই সরানো হয়েছে।"))}>
                  {bi("Remove verification", "যাচাই সরান")}
                </Button>
              </>
            ) : (
              <>
                <Badge bg="warning" text="dark">{bi("Not verified", "যাচাই হয়নি")}</Badge>
                <div className="mt-3">
                  <Button size="sm" disabled={busy} onClick={() => window.confirm(bi("I have reviewed this clinical text as a veterinarian.", "আমি ভেটেরিনারিয়ান হিসেবে এই ক্লিনিক্যাল লেখা যাচাই করেছি।")) && run({ contentVerified: true }, bi("Marked as verified.", "যাচাই হিসেবে চিহ্নিত হয়েছে।"))}>
                    {bi("Mark as verified", "যাচাই হয়েছে বলুন")}
                  </Button>
                </div>
              </>
            )}
          </CardBody>
        </Card>
      </Col>
    </Row>
  );
}
