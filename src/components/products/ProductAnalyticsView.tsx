"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, Card, CardBody, CardHeader, CardTitle, Col, Row, Table } from "react-bootstrap";

import PageTitle from "@/components/PageTitle";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { getAnalytics } from "@/lib/products/api";
import { errorText, useBi } from "@/lib/products/text";
import type { Analytics } from "@/lib/products/types";

/** One horizontal bar; width is the share of the largest value. */
function Bar({ label, value, max, href, tone = "primary" }: Readonly<{ label: string; value: number; max: number; href?: string; tone?: string }>) {
  const { n } = useI18n();
  const w = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  const text = <span className="text-truncate" style={{ maxWidth: "70%" }}>{label}</span>;
  return (
    <div className="mb-2">
      <div className="d-flex justify-content-between fs-13 mb-1">
        {href ? <Link href={href} className="text-reset text-truncate" style={{ maxWidth: "70%" }}>{label}</Link> : text}
        <span className="text-muted">{n(value)}</span>
      </div>
      <div className="progress" style={{ height: 8 }}>
        <div className={`progress-bar bg-${tone}`} style={{ width: `${w}%` }} />
      </div>
    </div>
  );
}

export function ProductAnalyticsView() {
  const bi = useBi();
  const { n, money } = useI18n();
  const [d, setD] = useState<Analytics | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getAnalytics().then(setD).catch((e: unknown) => setErr(errorText(e)));
  }, []);

  const pct = (x: number, total: number) => (total > 0 ? Math.round((x / total) * 100) : 0);

  const tiles = d
    ? [
        { en: "On sale", bn: "বিক্রির জন্য", v: d.totals.total - d.totals.blocked, icon: "solar:box-bold-duotone", tone: "primary", href: "/admin/products" },
        { en: "Blocked", bn: "ব্লকড", v: d.totals.blocked, icon: "solar:danger-triangle-bold-duotone", tone: "danger", href: "/admin/products?status=blocked" },
        { en: "In stock", bn: "স্টকে আছে", v: d.totals.inStock, icon: "solar:bag-4-bold-duotone", tone: "success", href: "/admin/products" },
        { en: "Out of stock", bn: "স্টক শেষ", v: d.totals.outOfStock, icon: "solar:bag-4-bold-duotone", tone: "secondary", href: "/admin/products?stock=out" },
        { en: "On several sites", bn: "একাধিক সাইটে", v: d.totals.multiSite, icon: "solar:global-bold-duotone", tone: "info", href: "/admin/products?review=1" },
        { en: "Archived", bn: "আর্কাইভ", v: d.totals.archived, icon: "solar:clipboard-list-bold-duotone", tone: "warning", href: "/admin/products?status=archived" },
      ]
    : [];

  const c = d?.completeness;
  const quality: { en: string; bn: string; have: number; href: string }[] = c
    ? [
        { en: "Has a brand", bn: "ব্র্যান্ড আছে", have: c.withBrand, href: "/admin/products?noBrand=1" },
        { en: "Has a category", bn: "ক্যাটেগরি আছে", have: c.withCategory, href: "/admin/products?uncategorized=1" },
        { en: "Has an image", bn: "ছবি আছে", have: c.withImage, href: "/admin/products?noImage=1" },
        { en: "Has a description", bn: "বিবরণ আছে", have: c.withDescription, href: "/admin/products" },
        { en: "Has a price", bn: "দাম আছে", have: c.withPrice, href: "/admin/products?noPrice=1" },
      ]
    : [];

  return (
    <>
      <PageTitle titleKey="nav.productsOverview" />
      <Row className="mb-3 align-items-center">
        <Col>
          <h4 className="mb-0">{bi("Products overview", "প্রোডাক্ট ওভারভিউ")}</h4>
          <p className="text-muted mb-0 fs-13">{bi("How complete and healthy the catalogue is. Click a card or a bar to open the matching products.", "ক্যাটালগ কতটা সম্পূর্ণ ও সুস্থ। কার্ড বা বারে ক্লিক করলে মিল থাকা প্রোডাক্ট খুলবে।")}</p>
        </Col>
        <Col xs="auto" className="d-flex gap-2">
          <Link href="/admin/products/attention" className="btn btn-outline-secondary">{bi("Attention center", "মনোযোগ কেন্দ্র")}</Link>
          <Link href="/admin/products" className="btn btn-primary">{bi("All products", "সব প্রোডাক্ট")}</Link>
        </Col>
      </Row>
      {err && <Alert variant="danger">{err}</Alert>}
      {!d && !err && <p className="text-muted">{bi("Loading…", "লোড হচ্ছে…")}</p>}

      {d && c && (
        <>
          <Row className="g-2 mb-3">
            {tiles.map((t) => (
              <Col key={t.en} xs={6} md={4} xl={2}>
                <Link href={t.href} className="card text-reset mb-0 h-100">
                  <div className="card-body py-3 d-flex align-items-center gap-2">
                    <span className={`avatar-sm rounded bg-${t.tone}-subtle text-${t.tone} d-flex align-items-center justify-content-center flex-shrink-0`}>
                      <IconifyIcon icon={t.icon} className="fs-20" />
                    </span>
                    <span>
                      <span className="d-block fs-20 fw-semibold lh-sm">{n(t.v)}</span>
                      <span className="d-block text-muted fs-12">{bi(t.en, t.bn)}</span>
                    </span>
                  </div>
                </Link>
              </Col>
            ))}
          </Row>

          <Row className="g-3 mb-3">
            <Col xl={5}>
              <Card className="h-100">
                <CardHeader><CardTitle as="h5" className="mb-0">{bi("Data quality", "ডেটার মান")}</CardTitle></CardHeader>
                <CardBody>
                  {quality.map((q) => {
                    const p = pct(q.have, c.total);
                    return (
                      <Link key={q.en} href={q.href} className="d-block text-reset mb-3">
                        <div className="d-flex justify-content-between fs-13 mb-1">
                          <span>{bi(q.en, q.bn)}</span>
                          <span className="text-muted">{n(q.have)} / {n(c.total)} · {p}%</span>
                        </div>
                        <div className="progress" style={{ height: 8 }}>
                          <div className={`progress-bar ${p >= 90 ? "bg-success" : p >= 60 ? "bg-warning" : "bg-danger"}`} style={{ width: `${p}%` }} />
                        </div>
                      </Link>
                    );
                  })}
                  <p className="text-muted fs-12 mb-0">{bi("Click a line to see the products that are missing it.", "যে লাইনে ক্লিক করবেন সেই তথ্য নেই এমন প্রোডাক্ট দেখাবে।")}</p>
                </CardBody>
              </Card>
            </Col>
            <Col xl={7}>
              <Card className="h-100">
                <CardHeader><CardTitle as="h5" className="mb-0">{bi("Prices (lowest source price per link)", "দাম (সোর্স লিংক অনুযায়ী)")}</CardTitle></CardHeader>
                <CardBody>
                  <Row className="text-center mb-3">
                    {[
                      { en: "Median", bn: "মধ্যমা", v: d.price.median },
                      { en: "Average", bn: "গড়", v: d.price.average },
                      { en: "Lowest", bn: "সর্বনিম্ন", v: d.price.min },
                      { en: "Highest", bn: "সর্বোচ্চ", v: d.price.max },
                    ].map((x) => (
                      <Col key={x.en}>
                        <div className="fs-18 fw-semibold">{x.v === null ? "—" : money(x.v)}</div>
                        <div className="text-muted fs-12">{bi(x.en, x.bn)}</div>
                      </Col>
                    ))}
                  </Row>
                  {(() => {
                    const max = Math.max(1, ...d.priceBuckets.map((b) => b.count));
                    return (
                      <div className="d-flex align-items-end gap-2" style={{ height: 150 }}>
                        {d.priceBuckets.map((b) => (
                          <div key={b.label} className="flex-fill text-center d-flex flex-column justify-content-end h-100">
                            <div className="fs-12 text-muted">{n(b.count)}</div>
                            <div className="bg-primary rounded-top" style={{ height: `${Math.max(2, (b.count / max) * 100)}%`, minHeight: 2 }} />
                            <div className="fs-12 mt-1 text-nowrap">{b.label}</div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </CardBody>
              </Card>
            </Col>
          </Row>

          <Row className="g-3 mb-3">
            <Col xl={6}>
              <Card className="h-100">
                <CardHeader className="d-flex justify-content-between align-items-center">
                  <CardTitle as="h5" className="mb-0">{bi("Top categories", "শীর্ষ ক্যাটেগরি")}</CardTitle>
                  <Link href="/admin/products/categories" className="fs-13">{bi("Manage", "পরিচালনা")}</Link>
                </CardHeader>
                <CardBody>
                  {d.byCategory.map((x) => <Bar key={x.id} label={x.name} value={x.products} max={d.byCategory[0]?.products ?? 1} href={`/admin/products?categoryId=${x.id}`} />)}
                </CardBody>
              </Card>
            </Col>
            <Col xl={6}>
              <Card className="h-100">
                <CardHeader className="d-flex justify-content-between align-items-center">
                  <CardTitle as="h5" className="mb-0">{bi("Top brands", "শীর্ষ ব্র্যান্ড")}</CardTitle>
                  <Link href="/admin/products/brands" className="fs-13">{bi("Manage", "পরিচালনা")}</Link>
                </CardHeader>
                <CardBody>
                  {d.byBrand.map((x) => <Bar key={x.id} label={x.name} value={x.products} max={d.byBrand[0]?.products ?? 1} href={`/admin/products?brandId=${x.id}`} tone="info" />)}
                </CardBody>
              </Card>
            </Col>
          </Row>

          <Row className="g-3">
            <Col xl={8}>
              <Card>
                <CardHeader><CardTitle as="h5" className="mb-0">{bi("Source websites", "সোর্স ওয়েবসাইট")}</CardTitle></CardHeader>
                <div className="table-responsive">
                  <Table className="align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>{bi("Website", "ওয়েবসাইট")}</th>
                        <th className="text-end">{bi("Links", "লিংক")}</th>
                        <th className="text-end">{bi("In stock", "স্টকে")}</th>
                        <th className="text-end">{bi("Out", "শেষ")}</th>
                        <th style={{ width: "30%" }}>{bi("Stock share", "স্টকের অনুপাত")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.bySite.map((s) => (
                        <tr key={s.siteName}>
                          <td><Link href={`/admin/products?site=${encodeURIComponent(s.siteName)}`}>{s.siteName}</Link></td>
                          <td className="text-end">{n(s.offers)}</td>
                          <td className="text-end text-success">{n(s.inStock)}</td>
                          <td className="text-end text-danger">{n(s.outOfStock)}</td>
                          <td>
                            <div className="progress" style={{ height: 8 }}>
                              <div className="progress-bar bg-success" style={{ width: `${pct(s.inStock, s.offers)}%` }} />
                              <div className="progress-bar bg-danger" style={{ width: `${pct(s.outOfStock, s.offers)}%` }} />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </Card>
            </Col>
            <Col xl={4}>
              <Card className="h-100">
                <CardHeader><CardTitle as="h5" className="mb-0">{bi("Last 7 days", "গত ৭ দিন")}</CardTitle></CardHeader>
                <CardBody>
                  <div className="d-flex justify-content-between mb-3">
                    <span className="text-muted">{bi("Changes logged", "লগ হওয়া পরিবর্তন")}</span>
                    <strong>{n(d.activity7d.changes)}</strong>
                  </div>
                  <div className="d-flex justify-content-between mb-3">
                    <span className="text-muted">{bi("Price records", "দামের রেকর্ড")}</span>
                    <strong>{n(d.activity7d.priceRecords)}</strong>
                  </div>
                  <Link href="/admin/products/activity" className="btn btn-outline-secondary w-100">{bi("Open activity log", "অ্যাক্টিভিটি লগ খুলুন")}</Link>
                </CardBody>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </>
  );
}
