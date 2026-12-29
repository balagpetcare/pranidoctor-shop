"use client";

import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { Button, Card, Col, Row } from "react-bootstrap";

import authCover from "@/assets/images/auth-cover.webp";
import logoFull from "@/assets/images/logo-full.png";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { LANGUAGES } from "@/i18n/messages";
import { loginRequest } from "@/lib/auth/auth-api";
import { readRememberedIdentifier, rememberIdentifier } from "@/lib/auth/remember-login";
import { describeError } from "@/lib/errors";

const SUPPORT_EMAIL = "support@pranidoctor.com";
const noSubscription = () => () => undefined;

export default function ShopAdminLoginPage() {
  const { t, lang, setLang } = useI18n();
  // Until the admin types or ticks something, both follow what was remembered in this browser.
  const remembered = useSyncExternalStore(noSubscription, readRememberedIdentifier, () => "");
  const [typed, setTyped] = useState<string | null>(null);
  const [ticked, setTicked] = useState<boolean | null>(null);
  const identifier = typed ?? remembered;
  const remember = ticked ?? remembered !== "";
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await loginRequest({ identifier: identifier.trim(), password });
      rememberIdentifier(remember ? identifier.trim() : null);
      window.location.href = "/admin/medicines";
    } catch (err) {
      setError(describeError(err, t, "login.failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="d-flex flex-column min-vh-100 p-3">
      <Row className="flex-grow-1">
        <Col xxl={7} className="auth-form-col">
          <div className="auth-lang" role="group" aria-label={t("topbar.language")}>
            {LANGUAGES.map((l) => (
              <button key={l.code} type="button" lang={l.code} aria-pressed={l.code === lang} onClick={() => setLang(l.code)}>
                {l.label}
              </button>
            ))}
          </div>
          <div className="auth-form">
            <Image src={logoFull} alt="Prani Doctor" className="auth-brand mb-4" priority />
            <p className="fw-semibold text-primary mb-1">{t("login.shop")}</p>
            <h2 className="fw-bold fs-24">{t("login.title")}</h2>
            <p className="text-muted mt-1 mb-4">{t("login.lead")}</p>
            <form className="authentication-form" onSubmit={onSubmit}>
              <div className="mb-3">
                <label className="form-label" htmlFor="identifier">{t("login.identifier")}</label>
                <input id="identifier" className="form-control" placeholder={t("login.identifierPh")} value={identifier} onChange={(e) => setTyped(e.target.value)} autoComplete="username" required />
              </div>
              <div className="mb-3">
                <div className="d-flex justify-content-between gap-3">
                  <label className="form-label" htmlFor="password">{t("login.password")}</label>
                  <a href={`mailto:${SUPPORT_EMAIL}?subject=Shop%20admin%20password%20reset%20request`} className="text-muted text-unline-dashed mb-1">
                    {t("login.reset")}
                  </a>
                </div>
                <div className="position-relative">
                  <input id="password" type={showPassword ? "text" : "password"} className="form-control pe-5" placeholder={t("login.passwordPh")} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                  <button type="button" className="auth-eye" aria-label={showPassword ? t("login.hidePassword") : t("login.showPassword")} aria-pressed={showPassword} onClick={() => setShowPassword((v) => !v)}>
                    <IconifyIcon icon={showPassword ? "solar:eye-closed-linear" : "solar:eye-linear"} width={18} height={18} />
                  </button>
                </div>
              </div>
              <div className="mb-3">
                <div className="form-check">
                  <input id="remember" type="checkbox" className="form-check-input" checked={remember} onChange={(e) => setTicked(e.target.checked)} />
                  <label className="form-check-label" htmlFor="remember">{t("login.remember")}</label>
                </div>
                {remember ? <p className="text-muted fs-13 mt-1 mb-0">{t("login.rememberHint")}</p> : null}
              </div>
              {error ? <div role="alert" className="alert alert-danger py-2">{error}</div> : null}
              <Button variant="primary" type="submit" className="w-100" disabled={busy}>
                {busy ? t("login.busy") : t("login.submit")}
              </Button>
            </form>
            <p className="text-muted text-center mt-5 mb-0">{t("login.note")}</p>
          </div>
        </Col>
        <Col xxl={5} className="d-none d-xxl-flex">
          <Card className="mb-0 overflow-hidden w-100 position-relative">
            <Image src={authCover} alt="" fill sizes="70vw" className="auth-cover" />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
