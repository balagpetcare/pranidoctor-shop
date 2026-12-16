"use client";

import { useState, type ChangeEvent } from "react";
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Col, Form, Row, Table } from "react-bootstrap";

import PageTitle from "@/components/PageTitle";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { importCsv, importJson } from "@/lib/products/api";
import { errorText, useBi } from "@/lib/products/text";
import type { ImportResult } from "@/lib/products/types";

const MAX_BYTES = 5_000_000;

export function ImportView() {
  const bi = useBi();
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [format, setFormat] = useState<"json" | "csv">("csv");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > MAX_BYTES) return setErr(bi("File is larger than 5 MB. Split it and import in parts.", "ফাইল ৫ MB-র বেশি। ভাগ করে আলাদা করে ইমপোর্ট করুন।"));
    setFileName(f.name);
    setFormat(f.name.toLowerCase().endsWith(".json") ? "json" : "csv");
    setText(await f.text());
    setResult(null);
    setErr(null);
  };

  const run = async (dryRun: boolean) => {
    setErr(null);
    setBusy(true);
    try {
      if (format === "csv") {
        setResult(await importCsv(text, dryRun));
      } else {
        const parsed: unknown = JSON.parse(text);
        const products = Array.isArray(parsed) ? parsed : (parsed as { products?: unknown[] }).products;
        if (!Array.isArray(products)) throw new Error(bi("JSON must be an array of products, or an object with a products array.", "JSON হতে হবে প্রোডাক্টের অ্যারে, অথবা products অ্যারে সহ অবজেক্ট।"));
        setResult(await importJson(products, dryRun));
      }
    } catch (e: unknown) {
      setErr(e instanceof SyntaxError ? bi("The JSON file is not valid.", "JSON ফাইলটি ঠিক নয়।") : errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const applyNow = () => {
    if (!window.confirm(bi("Import now? New products are created and existing ones (matched by code) are updated.", "এখনই ইমপোর্ট করবেন? নতুন প্রোডাক্ট তৈরি হবে, আর কোড মিললে বিদ্যমান প্রোডাক্ট হালনাগাদ হবে।"))) return;
    run(false);
  };

  const canApply = result !== null && result.dryRun && result.errors.length === 0;

  return (
    <>
      <PageTitle titleKey="nav.dataImport" />
      <Row className="mb-3">
        <Col>
          <h4 className="mb-0">{bi("Import products", "প্রোডাক্ট ইমপোর্ট")}</h4>
          <p className="text-muted mb-0 fs-13">{bi("Check a file first (dry run writes nothing), then import. Matching codes update existing rows, so re-importing is safe.", "আগে ফাইল যাচাই করুন (ড্রাই রান কিছু লেখে না), তারপর ইমপোর্ট করুন। কোড মিললে বিদ্যমান সারি হালনাগাদ হয়, তাই আবার ইমপোর্ট করলেও সমস্যা নেই।")}</p>
        </Col>
      </Row>

      <Card className="mb-3">
        <CardHeader><CardTitle as="h5" className="mb-0">{bi("1. Choose a file", "১. ফাইল বাছুন")}</CardTitle></CardHeader>
        <CardBody>
          <Row className="g-3 align-items-end">
            <Col md={6}>
              <Form.Label>{bi("CSV or JSON file", "CSV বা JSON ফাইল")}</Form.Label>
              <Form.Control type="file" accept=".csv,.json,application/json,text/csv" onChange={onFile} />
              {fileName && <Form.Text className="text-muted">{fileName}</Form.Text>}
            </Col>
            <Col md={3}>
              <Form.Label>{bi("Format", "ফরম্যাট")}</Form.Label>
              <Form.Select value={format} onChange={(e) => setFormat(e.target.value as "json" | "csv")}>
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Label className="d-block">&nbsp;</Form.Label>
              <Button variant="outline-secondary" className="w-100" onClick={() => { setText(""); setFileName(""); setResult(null); setErr(null); }} disabled={!text}>
                {bi("Clear", "মুছুন")}
              </Button>
            </Col>
            <Col xs={12}>
              <Form.Label>{bi("…or paste the content", "…অথবা লেখাটি পেস্ট করুন")}</Form.Label>
              <Form.Control as="textarea" rows={6} className="font-monospace fs-13" value={text} onChange={(e) => { setText(e.target.value); setResult(null); }} />
            </Col>
          </Row>
          <p className="text-muted fs-13 mt-3 mb-0">
            {bi(
              "CSV columns: product_code, name_en, name_bn, brand, manufacturer, category_code, audience, description, variant_code, variant_name, pack_size, pack_unit, strength, sku, sell_price_bdt, source_site, source_url, source_product_id, source_price_bdt, source_orig_price_bdt, availability, image_url. One row per variant, source or image. JSON uses the API field names.",
              "CSV কলাম: product_code, name_en, name_bn, brand, manufacturer, category_code, audience, description, variant_code, variant_name, pack_size, pack_unit, strength, sku, sell_price_bdt, source_site, source_url, source_product_id, source_price_bdt, source_orig_price_bdt, availability, image_url। প্রতি সারিতে একটি ভেরিয়েন্ট, সোর্স বা ছবি। JSON-এ API-র ফিল্ড নাম।",
            )}
          </p>
        </CardBody>
      </Card>

      <Card className="mb-3">
        <CardHeader><CardTitle as="h5" className="mb-0">{bi("2. Check, then import", "২. যাচাই, তারপর ইমপোর্ট")}</CardTitle></CardHeader>
        <CardBody>
          {err && <Alert variant="danger" dismissible onClose={() => setErr(null)}>{err}</Alert>}
          <div className="d-flex gap-2 mb-3">
            <Button onClick={() => run(true)} disabled={busy || !text.trim()}>
              <IconifyIcon icon="solar:checklist-minimalistic-bold-duotone" className="me-1" />
              {busy ? bi("Working…", "কাজ চলছে…") : bi("Check (dry run)", "যাচাই করুন (ড্রাই রান)")}
            </Button>
            <Button variant="success" onClick={applyNow} disabled={busy || !canApply}>
              <IconifyIcon icon="solar:import-bold-duotone" className="me-1" />
              {bi("Import now", "এখনই ইমপোর্ট করুন")}
            </Button>
          </div>

          {result && (
            <>
              <Alert variant={result.errors.length ? "warning" : "success"}>
                {result.dryRun
                  ? bi("Dry run finished. Nothing was written.", "ড্রাই রান শেষ। কিছু লেখা হয়নি।")
                  : bi("Import finished.", "ইমপোর্ট শেষ হয়েছে।")}
                {result.errors.length > 0 && ` ${bi(`${result.errors.length} row(s) have problems and will be skipped.`, `${result.errors.length}টি সারিতে সমস্যা আছে, সেগুলো বাদ যাবে।`)}`}
              </Alert>
              <Table bordered size="sm" className="w-auto mb-3">
                <tbody>
                  <tr><th>{bi("Products", "প্রোডাক্ট")}</th><td>{bi("created", "নতুন")} {result.products.created} · {bi("updated", "হালনাগাদ")} {result.products.updated}</td></tr>
                  <tr><th>{bi("Variants", "ভেরিয়েন্ট")}</th><td>{bi("created", "নতুন")} {result.variants.created} · {bi("updated", "হালনাগাদ")} {result.variants.updated}</td></tr>
                  <tr><th>{bi("Source links", "সোর্স লিংক")}</th><td>{bi("created", "নতুন")} {result.sources.created} · {bi("updated", "হালনাগাদ")} {result.sources.updated} · {bi("price changed", "দাম বদলেছে")} {result.sources.priceChanged}</td></tr>
                  <tr><th>{bi("Images", "ছবি")}</th><td>{bi("added", "যোগ")} {result.images.added}</td></tr>
                </tbody>
              </Table>
              {result.errors.length > 0 && (
                <div className="table-responsive" style={{ maxHeight: 320 }}>
                  <Table striped size="sm" className="mb-0">
                    <thead><tr><th>{bi("Code", "কোড")}</th><th>{bi("Problem", "সমস্যা")}</th></tr></thead>
                    <tbody>
                      {result.errors.map((er, i) => (
                        <tr key={`${er.code}-${i}`}><td className="font-monospace">{er.code}</td><td>{er.message}</td></tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </>
          )}
        </CardBody>
      </Card>
    </>
  );
}
