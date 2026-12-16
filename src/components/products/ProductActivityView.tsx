"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, Badge, Card, CardBody, CardHeader, Col, Form, Row, Table } from "react-bootstrap";

import PageTitle from "@/components/PageTitle";
import Pagination from "@/components/Pagination";
import { listAudit } from "@/lib/products/api";
import { errorText, useBi } from "@/lib/products/text";
import type { AuditItem, AuditList } from "@/lib/products/types";

const ACTION_TONE: Record<string, string> = { CREATE: "success", UPDATE: "primary", DELETE: "danger", PRICE: "warning", IMPORT: "info" };

/** One short line about what changed. */
function summarise(it: AuditItem, bi: (en: string, bn: string) => string): string {
  const c = it.changes as Record<string, unknown> | null;
  if (!c || typeof c !== "object") return "";
  if (typeof c["bulk"] === "string") return bi(`Bulk "${c["bulk"]}" on ${String(c["count"] ?? "")} products`, `একসাথে "${c["bulk"]}": ${String(c["count"] ?? "")}টি প্রোডাক্ট`);
  if (it.action === "IMPORT") return Object.entries(c).filter(([, v]) => typeof v === "number").map(([k, v]) => `${k}: ${String(v)}`).join(" · ");
  const keys = Object.keys(c);
  if (it.action === "UPDATE" && keys.length) return bi(`Changed: ${keys.slice(0, 6).join(", ")}`, `বদলেছে: ${keys.slice(0, 6).join(", ")}`);
  return keys.slice(0, 4).map((k) => `${k}: ${typeof c[k] === "object" ? "…" : String(c[k])}`).join(" · ");
}

export function ProductActivityView() {
  const bi = useBi();
  const [entity, setEntity] = useState("");
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(30);
  const [data, setData] = useState<AuditList | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    listAudit({ entity, action, page, pageSize })
      .then((d) => alive && (setData(d), setErr(null)))
      .catch((e: unknown) => alive && setErr(errorText(e)));
    return () => {
      alive = false;
    };
  }, [entity, action, page, pageSize]);

  return (
    <>
      <PageTitle titleKey="nav.activity" />
      <Row className="mb-3 align-items-center">
        <Col>
          <h4 className="mb-0">{bi("Activity log", "অ্যাক্টিভিটি লগ")}</h4>
          <p className="text-muted mb-0 fs-13">{bi("Who changed what in the product catalogue, newest first.", "প্রোডাক্ট ক্যাটালগে কে কী বদলেছে, নতুনটা আগে।")}</p>
        </Col>
      </Row>
      <Card>
        <CardHeader>
          <Row className="g-2">
            <Col md={3}>
              <Form.Select value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); }} aria-label={bi("Type", "ধরন")}>
                <option value="">{bi("All types", "সব ধরন")}</option>
                {["PRODUCT", "VARIANT", "SOURCE", "IMAGE", "CATEGORY", "IMPORT"].map((x) => <option key={x} value={x}>{x}</option>)}
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Select value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} aria-label={bi("Action", "কাজ")}>
                <option value="">{bi("All actions", "সব কাজ")}</option>
                {["CREATE", "UPDATE", "DELETE", "PRICE", "IMPORT"].map((x) => <option key={x} value={x}>{x}</option>)}
              </Form.Select>
            </Col>
          </Row>
        </CardHeader>
        <CardBody className="p-0">
          {err && <Alert variant="danger" className="m-3">{err}</Alert>}
          <div className="table-responsive">
            <Table hover className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>{bi("When", "কখন")}</th>
                  <th>{bi("Who", "কে")}</th>
                  <th>{bi("Type", "ধরন")}</th>
                  <th>{bi("Action", "কাজ")}</th>
                  <th>{bi("Product", "প্রোডাক্ট")}</th>
                  <th>{bi("Details", "বিস্তারিত")}</th>
                </tr>
              </thead>
              <tbody>
                {!data && !err && <tr><td colSpan={6} className="text-center text-muted py-4">{bi("Loading…", "লোড হচ্ছে…")}</td></tr>}
                {data && data.items.length === 0 && <tr><td colSpan={6} className="text-center text-muted py-4">{bi("No activity yet.", "এখনো কোনো কাজ নেই।")}</td></tr>}
                {data?.items.map((it) => (
                  <tr key={it.id}>
                    <td className="text-nowrap fs-13">{new Date(it.createdAt).toLocaleString()}</td>
                    <td className="fs-13">{it.actorEmail ?? "—"}</td>
                    <td className="fs-13">{it.entity}</td>
                    <td><Badge bg={ACTION_TONE[it.action] ?? "secondary"}>{it.action}</Badge></td>
                    <td className="fs-13" style={{ maxWidth: 320 }}>
                      {it.product ? <Link href={`/admin/products/${it.product.id}`} className="text-truncate d-block">{it.product.nameEn}</Link> : "—"}
                    </td>
                    <td className="fs-13 text-muted" style={{ maxWidth: 420 }}>{summarise(it, bi)}</td>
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
    </>
  );
}
