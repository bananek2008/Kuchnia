"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CookingPot } from "lucide-react";

type Props = { href?: string; size?: "small" | "large"; showText?: boolean };

export default function SiteBrand({href="/",size="large",showText=true}:Props) {
  const [logo,setLogo]=useState<string|null>(null);
  useEffect(()=>{
    let active=true;
    fetch("/api/site-assets",{cache:"no-store"})
      .then(response=>response.ok?response.json():null)
      .then(data=>{if(active)setLogo(data?.logo??null);})
      .catch(()=>{});
    return ()=>{active=false;};
  },[]);
  return <Link href={href} className={`cf-site-brand cf-site-brand-${size}`} aria-label="CookForever">
    <span className="cf-site-brand-frame">{logo?<img src={logo} alt="" draggable={false}/>:<CookingPot size={size==="large"?21:18}/>}</span>
    {showText&&<span className="cf-site-brand-name">Cook<span>Forever</span></span>}
  </Link>;
}
