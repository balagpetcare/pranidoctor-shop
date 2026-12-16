"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, Card, CardBody, Col, Row } from "react-bootstrap";

import PageTitle from "@/components/PageTitle";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { getProductStats, listProducts, type ProductQuery } from "@/lib/products/api";
import { errorText, useBi } from "@/lib/products/text";
import type { ProductListItem, ProductStats } from "@/lib/products/types";

import { ProductThumb, imageSrc } from "./ProductThumb";

const BASE: ProductQuery = {
  q: "", status: "active", categoryId: "", brandId: "", audience: "",
  review: false, uncategorized: false, noBrand: false, noImage: false, noPrice: false, unverified: false,
  stock: "", site: "", sort: "updated", page: 1, pageSize: 5,
};

type Queue = {
  id: string;
  icon: string;
  tone: string;
  en: string;
  bn: string;
  helpEn: string;
  helpBn: string;
  count: (s: ProductStats) => number;
  filter: Partial<ProductQuery>;
  href: string;
};

const QUEUES: Queue[] = [
  { id: "review", icon: "solar:eye-broken", tone: "warning", en: "Duplicate review", bn: "ডুপ্লিকেট রিভিউ", helpEn: "Merged from several websites with low or medium confidence. Check they are the same product.", helpBn: "একাধিক ওয়েবসাইট থেকে কম বা মাঝারি নিশ্চয়তায় মেলানো। একই প্রোডাক্ট কি না দেখুন।", count: (s) => s.review, filter: { review: true }, href: "/admin/products?review=1" },
  { id: "unverified", icon: "solar:shield-plus-bold-duotone", tone: "danger", en: "Clinical text not verified", bn: "ক্লিনিক্যাল লেখা যাচাই হয়নি", helpEn: "Uses, ingredients, instructions or warnings that a veterinarian has not checked yet.", helpBn: "ব্যবহার, উপাদান, ব্যবহারবিধি বা সতর্কতা, যা ভেটেরিনারিয়ান এখনো দেখেননি।", count: (s) => s.unverified, filter: { unverified: true }, href: "/admin/products?unverified=1" },
  { id: "uncategorized", icon: "solar:clipboard-list-bold-duotone", tone: "info", en: "No category", bn: "ক্যাটেগরি নেই", helpEn: "Add a category so customers can find these. Use the bulk bar to set many at once.", helpBn: "ক্রেতা যেন খুঁজে পায় তাই ক্যাটেগরি দিন। একসাথে অনেকগুলোতে দিতে বাল্ক বার ব্যবহার করুন।", count: (s) => s.uncategorized, filter: { uncategorized: true }, href: "/admin/products?uncategorized=1" },
  { id: "noBrand", icon: "solar:tag-bold-duotone", tone: "info", en: "No brand", bn: "ব্র্যান্ড নেই", helpEn: "Products without a brand.", helpBn: "ব্র্যান্ডহীন প্রোডাক্ট।", count: (s) => s.noBrand, filter: { noBrand: true }, href: "/admin/products?noBrand=1" },
  { id: "noImage", icon: "solar:gallery-bold-duotone", tone: "secondary", en: "No image", bn: "ছবি নেই", helpEn: "Add an image link to these products.", helpBn: "এই প্রোডাক্টগুলোতে ছবির লিংক যোগ করুন।", count: (s) => s.noImage, filter: { noImage: true }, href: "/admin/products?noImage=1" },
  { id: "noPrice", icon: "solar:bottle-bold-duotone", tone: "warning", en: "No price", bn: "দাম নেই", helpEn: "No source link has a price. Check the source links.", helpBn: "কোনো সোর্স লিংকে দাম নেই। সোর্স লিংক দেখুন।", count: (s) => s.noPrice, filter: { noPrice: true }, href: "/admin/products?noPrice=1" },
  { id: "out", icon: "solar:bag-4-bold-duotone", tone: "secondary", en: "Out of stock", bn: "স্টক শেষ", helpEn: "No source website has it in stock. Block them if you do not want them shown.", helpBn: "কোনো সোর্স সাইটে স্টক নেই। দেখাতে না চাইলে ব্লক করুন।", count: (s) => s.outOfStock, filter: { stock: "out" }, href: "/admin/products?stock=out" },
  { id: "blocked", icon: "solar:danger-triangle-bold-duotone", tone: "danger", en: "Blocked", bn: "ব্লকড", helpEn: "Hidden from the store. Unblock when ready.", helpBn: "স্টোরে লুকানো। প্রস্তুত হলে আনব্লক করুন।", count: (s) => s.blocked, filter: { status: "blocked" }, href: "/admin/products?status=blocked" },
];

export function ProductAttentionView() {
  const bi = useBi();
  const { n } = useI18n();
  const [stats, setStats] = useState<ProductStats | null>(null);
  const [previews, setPreviews] = useState<Record<string, ProductListItem[]>>({});
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getProductStats().then(setStats).catch((e: unknown) => setErr(errorText(e)));
    QUEUES.forEach((q) =>
      listProducts({ ...BASE, ...q.filter })
        .then((r) => setPreviews((p) => ({ ...p, [q.id]: r.items })))
        .catch(() => undefined),
    );
  }, []);

  const open = stats ? QUEUES.filter((q) => q.count(stats) > 0) : [];
  const clear = stats ? QUEUES.filter((q) => q.count(stats) === 0) : [];

  return (
    <>
      <PageTitle titleKey="nav.attention" />
      <Row className="mb-3 align-items-center">
        <Col>
          <h4 className="mb-0">{bi("Attention center", "মনোযোগ কেন্দ্র")}</h4>
          <p className="text-muted mb-0 fs-13">{bi("Everything that still needs a person: reviews, missing details, stock and blocked products.", "যা এখনো কারো দেখা দরকার: রিভিউ, অনুপস্থিত তথ্য, স্টক ও ব্লকড প্রোডাক্ট।")}</p>
        </Col>
      </Row>
      {err && <Alert variant="danger">{err}</Alert>}
      {!stats && !err && <p className="text-muted">{bi("Loading…", "লোড হচ্ছে…")}</p>}

      <Row className="g-3">
        {open.map((q) => (
          <Col key={q.id} xl={6}>
            <Card className="h-100">
              <CardBody>
                <div className="d-flex align-items-start gap-3">
                  <span className={`avatar-md rounded bg-${q.tone}-subtle text-${q.tone} d-flex align-items-center justify-content-center flex-shrink-0`}>
                    <IconifyIcon icon={q.icon} className="fs-24" />
                  </span>
                  <div className="flex-grow-1">
                    <div className="d-flex justify-content-between align-items-start">
                      <h5 className="mb-1">{bi(q.en, q.bn)} <span className="text-muted fw-normal">· {n(q.count(stats as ProductStats))}</span></h5>
                      <Link href={q.href} className="btn btn-sm btn-primary">{bi("Open list", "তালিকা খুলুন")}</Link>
                    </div>
                    <p className="text-muted fs-13 mb-2">{bi(q.helpEn, q.helpBn)}</p>
                  </div>
                </div>
                <div className="mt-2">
                  {(previews[q.id] ?? []).map((p) => (
                    <Link key={p.id} href={`/admin/products/${p.id}`} className="d-flex align-items-center gap-2 py-1 text-reset">
                      <ProductThumb src={imageSrc(p.images[0])} size={36} />
                      <span className="text-truncate flex-grow-1 fs-14">{p.nameEn}</span>
                      <span className="text-muted fs-12 flex-shrink-0">{p.brand ?? ""}</span>
                    </Link>
                  ))}
                  {previews[q.id] === undefined && <span className="text-muted fs-13">{bi("Loading…", "লোড হচ্ছে…")}</span>}
                </div>
              </CardBody>
            </Card>
          </Col>
        ))}
      </Row>

      {stats && clear.length > 0 && (
        <Card className="mt-3">
          <CardBody className="d-flex flex-wrap gap-2 align-items-center">
            <IconifyIcon icon="solar:health-bold-duotone" className="text-success fs-20" />
            <span className="fw-semibold">{bi("Nothing waiting in:", "এগুলোতে কিছু বাকি নেই:")}</span>
            {clear.map((q) => <span key={q.id} className="badge bg-success-subtle text-success fw-normal fs-13">{bi(q.en, q.bn)}</span>)}
          </CardBody>
        </Card>
      )}
    </>
  );
}
