"use client";

import { Card, CardBody, CardFooter, Col, Row } from "react-bootstrap";

import IconifyIcon from "@/components/wrappers/IconifyIcon";

/** KPI tile used on the medicine, generic and company pages. */
export default function StatCard({
  icon,
  name,
  value,
  note,
  variant = "primary",
  active,
  onClick,
}: Readonly<{ icon: string; name: string; value: string; note?: string; variant?: string; active?: boolean; onClick?: () => void }>) {
  const body = (
    <Card className={`overflow-hidden h-100 ${active ? "border-primary" : ""}`}>
      <CardBody>
        <Row>
          <Col xs="auto">
            <div className={`avatar-md bg-soft-${variant} rounded flex-centered`}>
              <IconifyIcon icon={icon} className={`fs-24 text-${variant}`} />
            </div>
          </Col>
          <Col className="text-end" style={{ minWidth: 0 }}>
            <p className="text-muted mb-0 text-truncate" title={name}>{name}</p>
            <h3 className="text-dark mt-1 mb-0">{value}</h3>
          </Col>
        </Row>
      </CardBody>
      <CardFooter className="py-2 bg-light bg-opacity-50">
        <span className="text-muted fs-12">{note ?? " "}</span>
      </CardFooter>
    </Card>
  );
  return (
    <Col md={6} xl={3}>
      {onClick ? (
        <button type="button" className="btn p-0 border-0 text-start w-100 h-100 d-block" onClick={onClick} aria-pressed={active}>
          {body}
        </button>
      ) : (
        body
      )}
    </Col>
  );
}
