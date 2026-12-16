"use client";

import Image from "next/image";
import { useState } from "react";
import { Button, Card, Col, Row } from "react-bootstrap";

import logoDark from "@/assets/images/logo-dark.svg";
import logoLight from "@/assets/images/logo-light.svg";
import sideImg from "@/assets/images/auth-side.jpg";
import { useI18n } from "@/i18n/I18nProvider";
import { LANGUAGES } from "@/i18n/messages";
import { loginRequest } from "@/lib/auth/auth-api";
import { describeError } from "@/lib/errors";

export default function ShopAdminLoginPage() {
  const { t, lang, setLang } = useI18n();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await loginRequest({ identifier: identifier.trim(), password });
      window.location.href = "/admin/medicines";
    } catch (err) {
      setError(describeError(err, t, "login.failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="d-flex flex-column vh-100 p-3">
      <div className="d-flex flex-column flex-grow-1">
        <Row className="h-100">
          <Col xxl={7}>
            <Row className="justify-content-center h-100">
              <Col lg={6} className="py-lg-5">
                <div className="d-flex flex-column h-100 justify-content-center">
                  <div className="d-flex align-items-center justify-content-between mb-4">
                    <div className="auth-logo">
                      <span className="logo-dark">
                        <Image src={logoDark} height={24} alt="logo dark" />
                      </span>
                      <span className="logo-light">
                        <Image src={logoLight} height={24} alt="logo light" />
                      </span>
                    </div>
                    <div className="btn-group btn-group-sm" role="group" aria-label={t("topbar.language")}>
                      {LANGUAGES.map((l) => (
                        <button key={l.code} type="button" className={`btn btn-outline-light ${l.code === lang ? "active" : ""}`} onClick={() => setLang(l.code)}>
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <h2 className="fw-bold fs-24">{t("login.title")}</h2>
                  <p className="text-muted mt-1 mb-4">{t("login.lead")}</p>
                  <div className="mb-4">
                    <form className="authentication-form" onSubmit={onSubmit}>
                      <div className="mb-3">
                        <label className="form-label" htmlFor="identifier">{t("login.identifier")}</label>
                        <input id="identifier" className="form-control" placeholder={t("login.identifierPh")} value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required />
                      </div>
                      <div className="mb-3">
                        <label className="form-label" htmlFor="password">{t("login.password")}</label>
                        <input id="password" type="password" className="form-control" placeholder={t("login.passwordPh")} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                      </div>
                      {error ? (
                        <div role="alert" className="alert alert-danger py-2">{error}</div>
                      ) : null}
                      <div className="mb-1 text-center d-grid">
                        <Button variant="primary" type="submit" disabled={busy}>
                          {busy ? t("login.busy") : t("login.submit")}
                        </Button>
                      </div>
                    </form>
                  </div>
                  <p className="text-muted text-center">{t("login.note")}</p>
                </div>
              </Col>
            </Row>
          </Col>
          <Col xxl={5} className="d-none d-xxl-flex">
            <Card className="h-100 mb-0 overflow-hidden w-100">
              <Image src={sideImg} alt="" className="w-100 h-100 object-fit-cover" priority />
            </Card>
          </Col>
        </Row>
      </div>
    </div>
  );
}
