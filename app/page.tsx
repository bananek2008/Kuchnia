"use client";

import Link from "next/link";
import { useEffect,useState } from "react";
import { authClient } from "@/lib/auth-client";
import SiteBrand from "@/components/SiteBrand";
import { ArrowRight,ChefHat,LayoutDashboard,Menu,Search,Sparkles } from "lucide-react";

export default function Home(){
 const {data:session,isPending}=authClient.useSession();
 const [query,setQuery]=useState("");
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  const q=params.get("q");if(q)setQuery(q);
 },[]);
 return <main className="cf-home cf-home-minimal">
  <header className="topbar">
   <SiteBrand href="/" size="large"/>
   <nav className="desktop-nav"><Link className="cf-center-button" href="/centrum"><Menu size={17}/> Centrum <ArrowRight size={15}/></Link><Link href="/aplikacja">Aplikacja</Link></nav>
   <div className="top-actions">
    {!isPending&&session?.user?.email?.toLowerCase()==="bartoszekyt79@gmail.com"&&session.user.role==="admin"&&<Link className="admin-link" href="/admin"><LayoutDashboard size={17}/><span>Panel administratora</span></Link>}
    {!isPending&&!session?.user&&<Link className="account-link" href="/logowanie">Zaloguj się</Link>}
   </div>
  </header>
  <section className="hero">
   <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/>TWOJA KULINARNA PRZESTRZEŃ</div>
    <h1>Każdy smak ma<br/>swoją historię.</h1>
    <p>Odkrywaj, zapisuj i twórz przepisy. Jedno miejsce na wszystkie smaki, które warto zapamiętać.</p>
    <form className="search-wrap" action="/centrum"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} name="q" placeholder="Wpisz nazwę dania lub składnik…"/><button type="submit">Odkryj przepisy <ArrowRight size={16}/></button></form>
    <div className="hero-note"><Sparkles size={15}/> Przepisy, które zostają z Tobą na dłużej.</div>
    <Link href="/centrum" className="cf-home-primary-link">Otwórz centrum CookForever <ArrowRight size={17}/></Link>
   </div>
   <div className="hero-art"><div className="art-glow"/><div className="plate"><div className="plate-inner"><span className="leaf leaf-one">✦</span><span className="leaf leaf-two">✦</span><div className="food-center"><ChefHat size={66} strokeWidth={1.1}/></div></div></div><div className="floating-card card-top"><span className="mini-icon"><ChefHat size={16}/></span><span>Made to be shared</span></div><div className="floating-card card-bottom"><span className="mini-icon green">🥦</span><span>Good food, good mood</span></div><div className="art-caption">A WORLD OF FLAVOUR</div></div>
  </section>
  <footer className="cf-home-footer"><SiteBrand href="/" size="small"/><span>CookForever 🥦 © {new Date().getFullYear()}</span><Link href="/centrum">Centrum</Link></footer>
 </main>;
}
