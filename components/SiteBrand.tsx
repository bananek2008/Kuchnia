"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Props = { href?: string; size?: "small" | "large"; showText?: boolean };

export default function SiteBrand({href="/",size="large",showText=true}:Props) {
  const [logo,setLogo]=useState<string>("/cookforever-logo.webp");
  useEffect(()=>{
    let active=true;
    fetch("/api/site-assets",{cache:"no-store"})
      .then(response=>response.ok?response.json():null)
      .then(data=>{if(active&&typeof data?.appIcon==="string")setLogo(data.appIcon);})
      .catch(()=>{});
    return ()=>{active=false;};
  },[]);
  return <Link href={href} className={`cf-site-brand cf-site-brand-${size}`} aria-label="CookForever">
    <span className="cf-site-brand-frame"><img src={logo} alt="" draggable={false}/></span>
    {showText&&<span className="cf-site-brand-name">Cook<span>Forever</span></span>}
  </Link>;
}
