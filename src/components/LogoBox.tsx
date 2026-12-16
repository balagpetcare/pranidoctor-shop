import Image from "next/image";
import Link from "next/link";

import logoFull from "@/assets/images/logo-full.png";
import logoSm from "@/assets/images/logo-sm.png";

export default function LogoBox() {
  return (
    <div className="logo-box">
      <Link href="/admin/medicines" className="pd-logo-link">
        <Image src={logoSm} height={44} width={41} className="logo-sm" alt="Prani Doctor" />
        <Image src={logoFull} height={50} width={178} className="logo-lg" alt="Prani Doctor" priority />
      </Link>
    </div>
  );
}
