"use client";

import { Col, Container, Row } from "react-bootstrap";

import { useI18n } from "@/i18n/I18nProvider";

export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="footer">
      <Container fluid>
        <Row>
          <Col xs={12} className="text-center">
            {t("footer.copy", { year: new Date().getFullYear() })} · <span className="fw-bold footer-text">{t("footer.by")}</span>
          </Col>
        </Row>
      </Container>
    </footer>
  );
}
