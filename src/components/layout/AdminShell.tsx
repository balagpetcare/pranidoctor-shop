"use client";

import { Spinner } from "react-bootstrap";

import Breadcrumbs from "@/components/layout/Breadcrumbs";
import Footer from "@/components/layout/Footer";
import TopNavigationBar from "@/components/layout/TopNavigationBar/page";
import VerticalNavigationBar from "@/components/layout/VerticalNavigationBar/page";
import { CrumbProvider } from "@/context/useCrumbContext";
import { TitleProvider } from "@/context/useTitleContext";
import { ShopAuthProvider, useShopAuth } from "@/lib/auth/ShopAuthProvider";

function Shell({ children }: Readonly<{ children: React.ReactNode }>) {
  const { status } = useShopAuth();
  if (status !== "authenticated") {
    return (
      <div className="d-flex vh-100 align-items-center justify-content-center">
        <Spinner animation="border" variant="primary" role="status" />
      </div>
    );
  }
  return (
    <div className="wrapper">
      <TopNavigationBar />
      <VerticalNavigationBar />
      <div className="page-content">
        <div className="container-fluid">
          <Breadcrumbs />
          {children}
        </div>
        <Footer />
      </div>
    </div>
  );
}

export default function AdminShell({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <TitleProvider>
      <CrumbProvider>
        <ShopAuthProvider>
          <Shell>{children}</Shell>
        </ShopAuthProvider>
      </CrumbProvider>
    </TitleProvider>
  );
}
