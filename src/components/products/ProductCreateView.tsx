"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from "react";
import { Alert, Badge, Button, Card, CardBody, CardHeader, CardTitle, Col, Form, ProgressBar, Row } from "react-bootstrap";

import PageTitle from "@/components/PageTitle";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { addImage, addSource, addVariant, createProduct, getBrandOptions, getCategories } from "@/lib/products/api";
import { errorText, useBi } from "@/lib/products/text";
import type { Audience, BrandOption, ProductCategory, StockStatus } from "@/lib/products/types";
import { IMAGE_MAX_MB, imageProblem, uploadProductImage } from "@/lib/products/upload";

import { ImagePreview } from "./ProductThumb";
import { RichTextEditor } from "./RichTextEditor";

/* ───────── draft shapes ───────── */

type VariantRow = { key: number; name: string; sku: string; packSize: string; packUnit: string; strength: string; price: string; stock: "" | StockStatus };
type SourceRow = { key: number; siteName: string; url: string; price: string; origPrice: string; availability: string; variantKey: string };
type ImageRow = { key: number; url: string; variantKey: string; name: string; progress: number | null; error: string | null };

const CONTENT_FIELDS = [
  { key: "shortDescription", en: "Short description", bn: "সংক্ষিপ্ত বিবরণ", h: 90, clinical: false },
  { key: "longDescription", en: "Full description", bn: "পূর্ণ বিবরণ", h: 200, clinical: false },
  { key: "uses", en: "Uses", bn: "ব্যবহার", h: 110, clinical: true },
  { key: "ingredients", en: "Ingredients", bn: "উপাদান", h: 110, clinical: true },
  { key: "instructions", en: "Instructions", bn: "ব্যবহারবিধি", h: 110, clinical: true },
  { key: "warnings", en: "Warnings", bn: "সতর্কতা", h: 110, clinical: true },
  { key: "contraindications", en: "Contraindications", bn: "প্রতিনির্দেশনা", h: 110, clinical: true },
] as const;
type ContentKey = (typeof CONTENT_FIELDS)[number]["key"];

const num = (s: string): number | null => {
  const t = s.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : Number.NaN;
};
const isUrl = (s: string) => {
  try {
    const u = new URL(s.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

function Section({ icon, title, hint, children, right }: Readonly<{ icon: string; title: string; hint?: string; children: React.ReactNode; right?: React.ReactNode }>) {
  return (
    <Card className="mb-3">
      <CardHeader className="d-flex align-items-center gap-2">
        <IconifyIcon icon={icon} className="fs-20 text-primary" />
        <div className="flex-grow-1">
          <CardTitle as="h5" className="mb-0">{title}</CardTitle>
          {hint && <div className="text-muted fs-12">{hint}</div>}
        </div>
        {right}
      </CardHeader>
      <CardBody>{children}</CardBody>
    </Card>
  );
}

/* ───────── category picker (same behaviour as the product page) ───────── */

function CategoryPicker({ cats, ids, main, onChange }: Readonly<{ cats: ProductCategory[]; ids: string[]; main: string; onChange: (ids: string[], main: string) => void }>) {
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
              <button type="button" className="btn btn-link p-0 border-0 lh-1 text-reset" title={bi("Make main category", "মূল ক্যাটেগরি করুন")} onClick={() => onChange(ids, id)}>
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
          onChange([...ids, e.target.value], mainId || e.target.value);
        }}
      >
        <option value="">{bi("Add a category…", "ক্যাটেগরি যোগ করুন…")}</option>
        {free.map((c) => <option key={c.id} value={c.id}>{bi(c.nameEn, c.nameBn ?? c.nameEn)}</option>)}
      </Form.Select>
      <p className="text-muted fs-12 mb-0 mt-1">{bi("★ marks the main category.", "★ মূল ক্যাটেগরি বোঝায়।")}</p>
    </div>
  );
}

/* ───────── page ───────── */

export function ProductCreateView() {
  const bi = useBi();
  const { money } = useI18n();
  const router = useRouter();
  const nextKey = useRef(1);
  const fileInput = useRef<HTMLInputElement>(null);
  const aborts = useRef<Set<AbortController>>(new Set());

  const [cats, setCats] = useState<ProductCategory[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);

  const [f, setF] = useState({ nameEn: "", nameBn: "", code: "", brand: "", manufacturer: "", audience: "" as "" | Audience, notes: "", description: "", isActive: true, needsReview: false });
  const [catIds, setCatIds] = useState<string[]>([]);
  const [mainCat, setMainCat] = useState("");
  const [content, setContent] = useState<Record<ContentKey, string>>({ shortDescription: "", longDescription: "", uses: "", ingredients: "", instructions: "", warnings: "", contraindications: "" });
  const [variants, setVariants] = useState<VariantRow[]>([]);
  const [sources, setSources] = useState<SourceRow[]>([]);
  const [images, setImages] = useState<ImageRow[]>([]);
  const [urlInput, setUrlInput] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    getCategories().then((m) => setCats(m.categories)).catch(() => setCats([]));
    getBrandOptions().then(setBrands).catch(() => setBrands([]));
    const live = aborts.current;
    return () => live.forEach((a) => a.abort());
  }, []);

  useEffect(() => {
    if (!dirty || busy) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty, busy]);

  const touch = () => setDirty(true);
  const setField = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    touch();
  };

  /* images */
  const uploading = images.some((i) => i.progress !== null);
  const addFiles = (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      const key = nextKey.current++;
      const bad = imageProblem(file);
      if (bad) {
        setImages((p) => [...p, { key, url: "", variantKey: "", name: file.name, progress: null, error: bad === "type" ? bi("Only JPG, PNG or WebP.", "শুধু JPG, PNG বা WebP।") : bi(`Larger than ${IMAGE_MAX_MB} MB.`, `${IMAGE_MAX_MB} MB-এর বেশি।`) }]);
        continue;
      }
      const ac = new AbortController();
      aborts.current.add(ac);
      setImages((p) => [...p, { key, url: "", variantKey: "", name: file.name, progress: 0, error: null }]);
      touch();
      uploadProductImage(file, (pct) => setImages((p) => p.map((i) => (i.key === key ? { ...i, progress: pct } : i))), ac.signal)
        .then((r) => setImages((p) => p.map((i) => (i.key === key ? { ...i, url: r.url, progress: null } : i))))
        .catch((e: unknown) => {
          if (e instanceof DOMException && e.name === "AbortError") return;
          setImages((p) => p.map((i) => (i.key === key ? { ...i, progress: null, error: errorText(e) } : i)));
        })
        .finally(() => aborts.current.delete(ac));
    }
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  };
  const addImageUrl = () => {
    const u = urlInput.trim();
    if (!u) return;
    if (!isUrl(u)) return setErrors([bi("The picture link must start with http:// or https://", "ছবির লিংক http:// বা https:// দিয়ে শুরু হতে হবে।")]);
    setErrors([]);
    setImages((p) => [...p, { key: nextKey.current++, url: u, variantKey: "", name: u, progress: null, error: null }]);
    setUrlInput("");
    touch();
  };
  const moveImage = (key: number, d: -1 | 1) =>
    setImages((p) => {
      const i = p.findIndex((x) => x.key === key);
      const j = i + d;
      if (i < 0 || j < 0 || j >= p.length) return p;
      const n = [...p];
      [n[i], n[j]] = [n[j]!, n[i]!];
      return n;
    });

  /* variants & sources */
  const addVariantRow = () => {
    setVariants((p) => [...p, { key: nextKey.current++, name: "", sku: "", packSize: "", packUnit: "", strength: "", price: "", stock: "" }]);
    touch();
  };
  const patchVariant = (key: number, patch: Partial<VariantRow>) => {
    setVariants((p) => p.map((v) => (v.key === key ? { ...v, ...patch } : v)));
    touch();
  };
  const addSourceRow = () => {
    setSources((p) => [...p, { key: nextKey.current++, siteName: "", url: "", price: "", origPrice: "", availability: "", variantKey: "" }]);
    touch();
  };
  const patchSource = (key: number, patch: Partial<SourceRow>) => {
    setSources((p) => p.map((s) => (s.key === key ? { ...s, ...patch } : s)));
    touch();
  };

  /* quality checklist */
  const check = useMemo(() => {
    const hasPrice = variants.some((v) => v.price.trim()) || sources.some((s) => s.price.trim());
    const hasDesc = content.shortDescription.trim() !== "" || content.longDescription.trim() !== "" || f.description.trim() !== "";
    return [
      { ok: f.nameEn.trim() !== "", required: true, en: "Product name", bn: "প্রোডাক্টের নাম" },
      { ok: f.brand.trim() !== "", required: false, en: "Brand", bn: "ব্র্যান্ড" },
      { ok: catIds.length > 0, required: false, en: "Category", bn: "ক্যাটেগরি" },
      { ok: images.some((i) => i.url && !i.error), required: false, en: "At least one picture", bn: "অন্তত একটি ছবি" },
      { ok: hasPrice, required: false, en: "A price", bn: "দাম" },
      { ok: hasDesc, required: false, en: "A description", bn: "বিবরণ" },
    ];
  }, [f, catIds, images, variants, sources, content]);
  const doneCount = check.filter((c) => c.ok).length;

  /* submit */
  const validate = (): string[] => {
    const out: string[] = [];
    if (!f.nameEn.trim()) out.push(bi("Product name (English) is required.", "প্রোডাক্টের নাম (ইংরেজি) লাগবে।"));
    variants.forEach((v, i) => {
      if (!v.name.trim()) out.push(bi(`Variant ${i + 1}: name is required.`, `ভেরিয়েন্ট ${i + 1}: নাম লাগবে।`));
      if (Number.isNaN(num(v.price))) out.push(bi(`Variant ${i + 1}: price must be a number.`, `ভেরিয়েন্ট ${i + 1}: দাম সংখ্যা হতে হবে।`));
    });
    sources.forEach((s, i) => {
      if (!s.siteName.trim()) out.push(bi(`Source ${i + 1}: website name is required.`, `সোর্স ${i + 1}: ওয়েবসাইটের নাম লাগবে।`));
      if (!isUrl(s.url)) out.push(bi(`Source ${i + 1}: a valid link is required.`, `সোর্স ${i + 1}: সঠিক লিংক লাগবে।`));
      if (Number.isNaN(num(s.price)) || Number.isNaN(num(s.origPrice))) out.push(bi(`Source ${i + 1}: prices must be numbers.`, `সোর্স ${i + 1}: দাম সংখ্যা হতে হবে।`));
    });
    if (uploading) out.push(bi("Wait for the pictures to finish uploading.", "ছবি আপলোড শেষ হওয়া পর্যন্ত অপেক্ষা করুন।"));
    return out;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const problems = validate();
    setErrors(problems);
    if (problems.length) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setBusy(true);
    const later: string[] = [];
    let id = "";
    try {
      setStep(bi("Creating the product…", "প্রোডাক্ট তৈরি হচ্ছে…"));
      const main = catIds.includes(mainCat) ? mainCat : (catIds[0] ?? "");
      const body: Parameters<typeof createProduct>[0] = {
        nameEn: f.nameEn.trim(),
        nameBn: f.nameBn.trim() || null,
        brand: f.brand.trim() || null,
        manufacturer: f.manufacturer.trim() || null,
        categoryId: main || null,
        categoryIds: catIds,
        audience: f.audience || null,
        description: f.description.trim() || null,
        notes: f.notes.trim() || null,
        needsReview: f.needsReview,
        isActive: f.isActive,
      };
      if (f.code.trim()) body.code = f.code.trim();
      for (const c of CONTENT_FIELDS) body[c.key] = content[c.key].trim() || null;
      id = (await createProduct(body)).id;
    } catch (e2: unknown) {
      setBusy(false);
      setStep(null);
      setErrors([errorText(e2)]);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // The product exists now; the rest is added one by one and anything that fails is reported on the product page.
    const idOf = new Map<string, string>();
    for (const [i, v] of variants.entries()) {
      setStep(bi(`Adding variant ${i + 1} of ${variants.length}…`, `ভেরিয়েন্ট যোগ হচ্ছে ${i + 1}/${variants.length}…`));
      try {
        const r = await addVariant(id, {
          name: v.name.trim(),
          sku: v.sku.trim() || null,
          packSize: v.packSize.trim() || null,
          packUnit: v.packUnit.trim() || null,
          strength: v.strength.trim() || null,
          sellPriceBdt: num(v.price),
          stockStatus: v.stock || null,
        });
        idOf.set(String(v.key), r.id);
      } catch (e2: unknown) {
        later.push(`${bi("Variant", "ভেরিয়েন্ট")} “${v.name}”: ${errorText(e2)}`);
      }
    }
    for (const [i, s] of sources.entries()) {
      setStep(bi(`Adding source ${i + 1} of ${sources.length}…`, `সোর্স যোগ হচ্ছে ${i + 1}/${sources.length}…`));
      try {
        await addSource(id, {
          siteName: s.siteName.trim(),
          url: s.url.trim(),
          variantId: s.variantKey ? (idOf.get(s.variantKey) ?? null) : null,
          priceBdt: num(s.price),
          origPriceBdt: num(s.origPrice),
          availability: s.availability.trim() || null,
        });
      } catch (e2: unknown) {
        later.push(`${bi("Source", "সোর্স")} ${s.siteName}: ${errorText(e2)}`);
      }
    }
    const ready = images.filter((im) => im.url && !im.error);
    for (const [i, im] of ready.entries()) {
      setStep(bi(`Adding picture ${i + 1} of ${ready.length}…`, `ছবি যোগ হচ্ছে ${i + 1}/${ready.length}…`));
      try {
        await addImage(id, { sourceUrl: im.url, variantId: im.variantKey ? (idOf.get(im.variantKey) ?? null) : null });
      } catch (e2: unknown) {
        later.push(`${bi("Picture", "ছবি")} ${im.name}: ${errorText(e2)}`);
      }
    }
    setDirty(false);
    if (later.length) {
      try {
        sessionStorage.setItem("pd-create-warnings", JSON.stringify(later));
      } catch {
        /* storage may be blocked; the product is still created */
      }
    }
    router.push(`/admin/products/${id}`);
  };

  const variantLabel = (v: VariantRow, i: number) => v.name.trim() || bi(`Variant ${i + 1}`, `ভেরিয়েন্ট ${i + 1}`);

  return (
    <>
      <PageTitle titleKey="nav.addProduct" />
      <Form onSubmit={submit} noValidate>
        <Row className="mb-3 align-items-center">
          <Col>
            <nav className="fs-13 text-muted mb-1">
              <Link href="/admin/products" className="text-muted">{bi("Products", "প্রোডাক্ট")}</Link> / {bi("Add product", "প্রোডাক্ট যোগ")}
            </nav>
            <h4 className="mb-0">{bi("Add a new product", "নতুন প্রোডাক্ট যোগ করুন")}</h4>
            <p className="text-muted mb-0 fs-13">{bi("Fill in everything here: details, pictures, variants, prices and content. Only the name is required; you can finish the rest later.", "এখানেই সব ভরুন: তথ্য, ছবি, ভেরিয়েন্ট, দাম ও কনটেন্ট। শুধু নাম আবশ্যক; বাকিটা পরেও করা যাবে।")}</p>
          </Col>
          <Col xs="auto" className="d-flex gap-2">
            <Button variant="light" disabled={busy} onClick={() => router.push("/admin/products")}>{bi("Cancel", "বাতিল")}</Button>
            <Button type="submit" disabled={busy || uploading}>
              <IconifyIcon icon="solar:check-circle-bold-duotone" className="me-1" />
              {busy ? (step ?? "…") : bi("Create product", "প্রোডাক্ট তৈরি করুন")}
            </Button>
          </Col>
        </Row>

        {errors.length > 0 && (
          <Alert variant="danger" dismissible onClose={() => setErrors([])}>
            <strong className="d-block mb-1">{bi("Please fix the following:", "এগুলো ঠিক করুন:")}</strong>
            <ul className="mb-0 ps-3">{errors.map((m) => <li key={m}>{m}</li>)}</ul>
          </Alert>
        )}

        <Row className="g-3">
          <Col xl={8}>
            <Section icon="solar:box-bold-duotone" title={bi("Basic information", "মৌলিক তথ্য")}>
              <Row className="g-3">
                <Col md={6}>
                  <Form.Label>{bi("Name (English) *", "নাম (ইংরেজি) *")}</Form.Label>
                  <Form.Control value={f.nameEn} onChange={(e) => setField("nameEn", e.target.value)} maxLength={300} autoFocus />
                </Col>
                <Col md={6}>
                  <Form.Label>{bi("Name (Bengali)", "নাম (বাংলা)")}</Form.Label>
                  <Form.Control value={f.nameBn} onChange={(e) => setField("nameBn", e.target.value)} maxLength={300} />
                </Col>
                <Col md={6}>
                  <Form.Label>{bi("Brand", "ব্র্যান্ড")}</Form.Label>
                  <Form.Control list="brand-options-create" value={f.brand} onChange={(e) => setField("brand", e.target.value)} placeholder={bi("Pick or type a new brand", "বেছে নিন বা নতুন লিখুন")} />
                  <datalist id="brand-options-create">{brands.map((b) => <option key={b.id} value={b.name} />)}</datalist>
                </Col>
                <Col md={6}>
                  <Form.Label>{bi("Manufacturer", "প্রস্তুতকারক")}</Form.Label>
                  <Form.Control value={f.manufacturer} onChange={(e) => setField("manufacturer", e.target.value)} maxLength={200} />
                </Col>
                <Col md={6}>
                  <Form.Label>{bi("Product code", "প্রোডাক্ট কোড")}</Form.Label>
                  <Form.Control value={f.code} onChange={(e) => setField("code", e.target.value)} placeholder={bi("Leave empty to generate", "ফাঁকা রাখলে নিজে তৈরি হবে")} maxLength={64} />
                </Col>
                <Col md={6}>
                  <Form.Label>{bi("Audience", "শ্রোতা")}</Form.Label>
                  <Form.Select value={f.audience} onChange={(e) => setField("audience", e.target.value as "" | Audience)}>
                    <option value="">{bi("Not set", "ঠিক করা নেই")}</option>
                    <option value="PET">{bi("Pet", "পোষা প্রাণী")}</option>
                    <option value="VET">{bi("Vet", "ভেটেরিনারি")}</option>
                    <option value="FARM">{bi("Farm", "খামার")}</option>
                  </Form.Select>
                </Col>
                <Col xs={12}>
                  <Form.Label>{bi("Description", "বিবরণ")}</Form.Label>
                  <RichTextEditor value={f.description} onChange={(v) => setField("description", v)} minHeight={140} />
                </Col>
                <Col xs={12}>
                  <Form.Label>{bi("Internal notes (not shown to customers)", "অভ্যন্তরীণ নোট (ক্রেতাকে দেখানো হবে না)")}</Form.Label>
                  <Form.Control as="textarea" rows={2} value={f.notes} onChange={(e) => setField("notes", e.target.value)} />
                </Col>
              </Row>
            </Section>

            <Section
              icon="solar:gallery-bold-duotone"
              title={bi("Pictures", "ছবি")}
              hint={bi(`JPG, PNG or WebP, up to ${IMAGE_MAX_MB} MB each. The first picture is the cover.`, `JPG, PNG বা WebP, প্রতিটি সর্বোচ্চ ${IMAGE_MAX_MB} MB। প্রথম ছবিটি কভার।`)}
            >
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                className={`border border-2 rounded p-4 text-center ${dragOver ? "border-primary bg-primary-subtle" : ""}`}
                style={{ borderStyle: "dashed" }}
              >
                <IconifyIcon icon="solar:gallery-bold-duotone" className="fs-32 text-muted" />
                <div className="mt-1">{bi("Drag pictures here or", "ছবি এখানে টেনে আনুন অথবা")}{" "}
                  <Button variant="link" className="p-0 align-baseline" onClick={() => fileInput.current?.click()}>{bi("choose files", "ফাইল বাছুন")}</Button>
                </div>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  hidden
                  onChange={(e) => {
                    if (e.target.files) addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </div>
              <div className="d-flex gap-2 mt-2">
                <Form.Control value={urlInput} onChange={(e) => setUrlInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addImageUrl(); } }} placeholder={bi("…or paste a picture link (https://…)", "…অথবা ছবির লিংক পেস্ট করুন (https://…)")} />
                <Button variant="outline-secondary" onClick={addImageUrl}>{bi("Add link", "লিংক যোগ")}</Button>
              </div>

              {images.length > 0 && (
                <Row className="g-3 mt-1">
                  {images.map((im, i) => (
                    <Col key={im.key} sm={6} lg={4}>
                      <div className="border rounded p-2 h-100">
                        <div className="position-relative">
                          {im.url ? <ImagePreview src={im.url} openHref={im.url} failText={bi("Could not load this picture", "ছবিটি লোড হয়নি")} /> : (
                            <div className="bg-light rounded d-flex align-items-center justify-content-center text-muted fs-13" style={{ height: 140 }}>
                              {im.error ?? (im.progress !== null ? `${im.progress}%` : "")}
                            </div>
                          )}
                          {i === 0 && im.url && <Badge bg="primary" className="position-absolute top-0 start-0 m-1">{bi("Cover", "কভার")}</Badge>}
                        </div>
                        {im.progress !== null && <ProgressBar now={im.progress} className="mt-2" style={{ height: 6 }} />}
                        {im.error && <div className="text-danger fs-12 mt-1">{im.name}: {im.error}</div>}
                        {variants.length > 0 && im.url && (
                          <Form.Select size="sm" className="mt-2" value={im.variantKey} onChange={(e) => { setImages((p) => p.map((x) => (x.key === im.key ? { ...x, variantKey: e.target.value } : x))); touch(); }}>
                            <option value="">{bi("All variants", "সব ভেরিয়েন্ট")}</option>
                            {variants.map((v, vi) => <option key={v.key} value={String(v.key)}>{variantLabel(v, vi)}</option>)}
                          </Form.Select>
                        )}
                        <div className="d-flex gap-1 mt-2">
                          <Button size="sm" variant="light" disabled={i === 0} onClick={() => moveImage(im.key, -1)} aria-label={bi("Move earlier", "আগে নিন")}>←</Button>
                          <Button size="sm" variant="light" disabled={i === images.length - 1} onClick={() => moveImage(im.key, 1)} aria-label={bi("Move later", "পরে নিন")}>→</Button>
                          <Button size="sm" variant="outline-danger" className="ms-auto" onClick={() => { setImages((p) => p.filter((x) => x.key !== im.key)); touch(); }}>{bi("Remove", "সরান")}</Button>
                        </div>
                      </div>
                    </Col>
                  ))}
                </Row>
              )}
            </Section>

            <Section
              icon="solar:clipboard-list-bold-duotone"
              title={bi("Variants (sizes, packs, strengths)", "ভেরিয়েন্ট (সাইজ, প্যাক, শক্তি)")}
              hint={bi("Add one row for each size or pack. Skip this if the product has only one.", "প্রতিটি সাইজ বা প্যাকের জন্য একটি সারি। একটাই হলে বাদ দিতে পারেন।")}
              right={<Button size="sm" variant="outline-primary" onClick={addVariantRow}>+ {bi("Add variant", "ভেরিয়েন্ট যোগ")}</Button>}
            >
              {variants.length === 0 && <p className="text-muted mb-0 fs-13">{bi("No variants added.", "কোনো ভেরিয়েন্ট নেই।")}</p>}
              {variants.map((v, i) => (
                <div key={v.key} className="border rounded p-3 mb-2">
                  <Row className="g-2">
                    <Col md={5}>
                      <Form.Label className="fs-12 mb-1">{bi("Name *", "নাম *")}</Form.Label>
                      <Form.Control size="sm" value={v.name} onChange={(e) => patchVariant(v.key, { name: e.target.value })} placeholder={bi("e.g. 15 ml bottle", "যেমন ১৫ মিলি বোতল")} />
                    </Col>
                    <Col md={4}>
                      <Form.Label className="fs-12 mb-1">SKU</Form.Label>
                      <Form.Control size="sm" value={v.sku} onChange={(e) => patchVariant(v.key, { sku: e.target.value })} />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="fs-12 mb-1">{bi("Price (BDT)", "দাম (টাকা)")}</Form.Label>
                      <Form.Control size="sm" inputMode="decimal" value={v.price} onChange={(e) => patchVariant(v.key, { price: e.target.value })} />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="fs-12 mb-1">{bi("Pack size", "প্যাক সাইজ")}</Form.Label>
                      <Form.Control size="sm" value={v.packSize} onChange={(e) => patchVariant(v.key, { packSize: e.target.value })} />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="fs-12 mb-1">{bi("Unit", "একক")}</Form.Label>
                      <Form.Control size="sm" value={v.packUnit} onChange={(e) => patchVariant(v.key, { packUnit: e.target.value })} placeholder="ml, kg…" />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="fs-12 mb-1">{bi("Strength", "শক্তি")}</Form.Label>
                      <Form.Control size="sm" value={v.strength} onChange={(e) => patchVariant(v.key, { strength: e.target.value })} />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="fs-12 mb-1">{bi("Stock", "স্টক")}</Form.Label>
                      <Form.Select size="sm" value={v.stock} onChange={(e) => patchVariant(v.key, { stock: e.target.value as "" | StockStatus })}>
                        <option value="">—</option>
                        <option value="IN_STOCK">{bi("In stock", "স্টকে আছে")}</option>
                        <option value="OUT_OF_STOCK">{bi("Out of stock", "স্টক শেষ")}</option>
                        <option value="UNKNOWN">{bi("Unknown", "অজানা")}</option>
                      </Form.Select>
                    </Col>
                  </Row>
                  <div className="text-end mt-2">
                    <Button size="sm" variant="link" className="text-danger p-0" onClick={() => { setVariants((p) => p.filter((x) => x.key !== v.key)); setSources((p) => p.map((s) => (s.variantKey === String(v.key) ? { ...s, variantKey: "" } : s))); setImages((p) => p.map((x) => (x.variantKey === String(v.key) ? { ...x, variantKey: "" } : x))); touch(); }}>
                      {bi(`Remove variant ${i + 1}`, `ভেরিয়েন্ট ${i + 1} সরান`)}
                    </Button>
                  </div>
                </div>
              ))}
            </Section>

            <Section
              icon="solar:global-bold-duotone"
              title={bi("Sources and prices", "সোর্স ও দাম")}
              hint={bi("Websites where this product is sold, with the price there.", "যে ওয়েবসাইটে প্রোডাক্টটি বিক্রি হয়, সেখানকার দামসহ।")}
              right={<Button size="sm" variant="outline-primary" onClick={addSourceRow}>+ {bi("Add source", "সোর্স যোগ")}</Button>}
            >
              {sources.length === 0 && <p className="text-muted mb-0 fs-13">{bi("No sources added.", "কোনো সোর্স নেই।")}</p>}
              {sources.map((s, i) => (
                <div key={s.key} className="border rounded p-3 mb-2">
                  <Row className="g-2">
                    <Col md={4}>
                      <Form.Label className="fs-12 mb-1">{bi("Website name *", "ওয়েবসাইটের নাম *")}</Form.Label>
                      <Form.Control size="sm" value={s.siteName} onChange={(e) => patchSource(s.key, { siteName: e.target.value })} placeholder="example.com" />
                    </Col>
                    <Col md={8}>
                      <Form.Label className="fs-12 mb-1">{bi("Product link *", "প্রোডাক্ট লিংক *")}</Form.Label>
                      <Form.Control size="sm" value={s.url} onChange={(e) => patchSource(s.key, { url: e.target.value })} placeholder="https://…" />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="fs-12 mb-1">{bi("Price (BDT)", "দাম (টাকা)")}</Form.Label>
                      <Form.Control size="sm" inputMode="decimal" value={s.price} onChange={(e) => patchSource(s.key, { price: e.target.value })} />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="fs-12 mb-1">{bi("Regular price", "আসল দাম")}</Form.Label>
                      <Form.Control size="sm" inputMode="decimal" value={s.origPrice} onChange={(e) => patchSource(s.key, { origPrice: e.target.value })} />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="fs-12 mb-1">{bi("Availability", "প্রাপ্যতা")}</Form.Label>
                      <Form.Select size="sm" value={s.availability} onChange={(e) => patchSource(s.key, { availability: e.target.value })}>
                        <option value="">—</option>
                        <option value="InStock">{bi("In stock", "স্টকে আছে")}</option>
                        <option value="OutOfStock">{bi("Out of stock", "স্টক শেষ")}</option>
                      </Form.Select>
                    </Col>
                    <Col md={3}>
                      <Form.Label className="fs-12 mb-1">{bi("Variant", "ভেরিয়েন্ট")}</Form.Label>
                      <Form.Select size="sm" value={s.variantKey} onChange={(e) => patchSource(s.key, { variantKey: e.target.value })} disabled={variants.length === 0}>
                        <option value="">{bi("Whole product", "পুরো প্রোডাক্ট")}</option>
                        {variants.map((v, vi) => <option key={v.key} value={String(v.key)}>{variantLabel(v, vi)}</option>)}
                      </Form.Select>
                    </Col>
                  </Row>
                  <div className="text-end mt-2">
                    <Button size="sm" variant="link" className="text-danger p-0" onClick={() => { setSources((p) => p.filter((x) => x.key !== s.key)); touch(); }}>
                      {bi(`Remove source ${i + 1}`, `সোর্স ${i + 1} সরান`)}
                    </Button>
                  </div>
                </div>
              ))}
            </Section>

            <Section icon="solar:clipboard-list-bold-duotone" title={bi("Product content", "প্রোডাক্টের কনটেন্ট")} hint={bi("Clinical fields are marked; a veterinarian should check them before customers see them.", "ক্লিনিক্যাল ঘরগুলো চিহ্নিত; ক্রেতাকে দেখানোর আগে ভেটেরিনারিয়ান যাচাই করবেন।")}>
              <Row className="g-3">
                {CONTENT_FIELDS.map((c) => (
                  <Col xs={12} key={c.key}>
                    <Form.Label>
                      {bi(c.en, c.bn)}
                      {c.clinical && <Badge bg="light" text="dark" className="ms-2 fw-normal">{bi("clinical", "ক্লিনিক্যাল")}</Badge>}
                    </Form.Label>
                    <RichTextEditor value={content[c.key]} onChange={(v) => { setContent((p) => ({ ...p, [c.key]: v })); touch(); }} minHeight={c.h} />
                  </Col>
                ))}
              </Row>
            </Section>
          </Col>

          <Col xl={4}>
            <div style={{ position: "sticky", top: 80 }}>
              <Card className="mb-3">
                <CardHeader><CardTitle as="h5" className="mb-0">{bi("Publish", "প্রকাশ")}</CardTitle></CardHeader>
                <CardBody>
                  <Form.Check type="switch" id="c-active" className="mb-2" label={bi("Active (visible in the catalogue)", "সক্রিয় (ক্যাটালগে দেখাবে)")} checked={f.isActive} onChange={(e) => setField("isActive", e.target.checked)} />
                  <Form.Check type="switch" id="c-review" className="mb-3" label={bi("Mark for review", "রিভিউয়ের জন্য চিহ্নিত করুন")} checked={f.needsReview} onChange={(e) => setField("needsReview", e.target.checked)} />
                  <div className="d-flex justify-content-between fs-13 mb-1">
                    <span className="text-muted">{bi("Completeness", "সম্পূর্ণতা")}</span>
                    <strong>{doneCount} / {check.length}</strong>
                  </div>
                  <ProgressBar now={(doneCount / check.length) * 100} variant={doneCount === check.length ? "success" : doneCount >= 4 ? "warning" : "danger"} style={{ height: 8 }} className="mb-3" />
                  <ul className="list-unstyled mb-3 fs-13">
                    {check.map((c) => (
                      <li key={c.en} className="d-flex align-items-center gap-2 mb-1">
                        <span className={c.ok ? "text-success" : c.required ? "text-danger" : "text-muted"}>{c.ok ? "✓" : "○"}</span>
                        <span className={c.ok ? "" : "text-muted"}>{bi(c.en, c.bn)}{c.required && !c.ok ? " *" : ""}</span>
                      </li>
                    ))}
                  </ul>
                  <Button type="submit" className="w-100" disabled={busy || uploading}>
                    {busy ? (step ?? "…") : uploading ? bi("Uploading pictures…", "ছবি আপলোড হচ্ছে…") : bi("Create product", "প্রোডাক্ট তৈরি করুন")}
                  </Button>
                  {busy && <p className="text-muted fs-12 mt-2 mb-0">{bi("Please keep this page open.", "পেজটি খোলা রাখুন।")}</p>}
                </CardBody>
              </Card>

              <Card className="mb-3">
                <CardHeader><CardTitle as="h5" className="mb-0">{bi("Categories", "ক্যাটেগরি")}</CardTitle></CardHeader>
                <CardBody>
                  <CategoryPicker cats={cats} ids={catIds} main={mainCat} onChange={(ids, m) => { setCatIds(ids); setMainCat(m); touch(); }} />
                  <Link href="/admin/products/categories/new" target="_blank" className="fs-12 d-inline-block mt-2">{bi("Need a new category? Add it in a new tab", "নতুন ক্যাটেগরি লাগবে? নতুন ট্যাবে যোগ করুন")}</Link>
                </CardBody>
              </Card>

              {(variants.some((v) => v.price.trim()) || sources.some((s) => s.price.trim())) && (
                <Card>
                  <CardBody className="fs-13">
                    <div className="text-muted mb-1">{bi("Prices entered", "দেওয়া দাম")}</div>
                    {(() => {
                      const all = [...variants.map((v) => num(v.price)), ...sources.map((s) => num(s.price))].filter((x): x is number => x !== null && !Number.isNaN(x));
                      if (!all.length) return "—";
                      const lo = Math.min(...all);
                      const hi = Math.max(...all);
                      return <strong>{lo === hi ? money(lo) : `${money(lo)} – ${money(hi)}`}</strong>;
                    })()}
                  </CardBody>
                </Card>
              )}
            </div>
          </Col>
        </Row>
      </Form>
    </>
  );
}
