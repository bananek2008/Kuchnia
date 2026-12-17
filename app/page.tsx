"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { homeTranslations, languageOptions, type LanguageCode } from "@/lib/i18n";
import { ArrowRight, ChefHat, Clock3, CookingPot, Globe2, LayoutDashboard, Search, Sparkles, Users } from "lucide-react";

type Recipe = {
  id:number; title:string; description:string; image?:string|null; category?:string|null;
  prep_minutes:number|null; cook_minutes:number|null; servings:number|null; difficulty:string|null;
};

export default function Home() {
  const [recipes,setRecipes]=useState<Recipe[]>([]);
  const [query,setQuery]=useState("");
  const [language,setLanguage]=useState<LanguageCode>("pl");
  const [loading,setLoading]=useState(true);
  const {data:session,isPending:sessionPending}=authClient.useSession();
  const t=homeTranslations[language];

  useEffect(()=>{
    const saved=window.localStorage.getItem("cookforever-language") as LanguageCode|null;
    if(saved&&languageOptions.some(item=>item.code===saved))setLanguage(saved);
    fetch("/api/recipes").then(response=>response.json()).then(data=>setRecipes(data.recipes||[])).catch(()=>setRecipes([])).finally(()=>setLoading(false));
  },[]);
  useEffect(()=>{
    document.documentElement.lang=language;
    document.documentElement.dir=languageOptions.find(item=>item.code===language)?.direction??"ltr";
    window.localStorage.setItem("cookforever-language",language);
    document.cookie = "cookforever-language=" + language + "; path=/; max-age=31536000; samesite=lax";
  },[language]);

  const visibleRecipes=recipes.filter(recipe=>(recipe.title+" "+recipe.description+" "+(recipe.category??"")).toLowerCase().includes(query.trim().toLowerCase()));

  return <main className="cf-home">
    <header className="topbar">
      <Link className="brand" href="/" aria-label="CookForever home"><span className="brand-mark"><CookingPot size={21}/></span><span>Cook<span className="brand-accent">Forever</span></span></Link>
      <nav className="desktop-nav"><a href="#recipes">{t.all}</a><a href="#about">{t.categories}</a></nav>
      <div className="top-actions">
        {!sessionPending&&(session?.user?<>
          <span className="account-link">{session.user.name||session.user.email}</span>
          {session.user.email?.toLowerCase()==="bartoszekyt79@gmail.com"&&session.user.role==="admin"&&<Link className="admin-link" href="/admin"><LayoutDashboard size={16}/>{t.admin}</Link>}
          <button className="logout-google" type="button" onClick={async()=>{await authClient.signOut();window.location.reload();}}>{t.logout}</button>
        </>:<>
          <Link className="account-link" href="/logowanie">{t.login}</Link>
          <Link className="account-link account-create" href="/rejestracja">{t.register}</Link>
        </>)}
        <label className="language-select" aria-label={t.selectLanguage}><Globe2 size={16}/><select value={language} onChange={event=>setLanguage(event.target.value as LanguageCode)}>{languageOptions.map(item=><option key={item.code} value={item.code}>{item.native}</option>)}</select></label>
      </div>
    </header>

    <section className="hero">
      <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/>{t.eyebrow}</div>
        <h1>{t.title.split("\n").map((line,index)=><span key={index}>{line}{index===0&&<br/>}</span>)}</h1>
        <p>{t.intro}</p>
        <div className="search-wrap"><Search size={19}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder={t.search}/><button onClick={()=>document.getElementById("recipes")?.scrollIntoView({behavior:"smooth"})}>{t.explore}<ArrowRight size={16}/></button></div>
        <div className="hero-note"><Sparkles size={15}/> Przepisy, które zostają z Tobą na dłużej.</div>
      </div>
      <div className="hero-art"><div className="art-glow"/><div className="plate"><div className="plate-inner"><span className="leaf leaf-one">✦</span><span className="leaf leaf-two">✦</span><div className="food-center"><ChefHat size={66} strokeWidth={1.1}/></div></div></div><div className="floating-card card-top"><span className="mini-icon"><CookingPot size={16}/></span><span>Made to be shared</span></div><div className="floating-card card-bottom"><span className="mini-icon green"><Clock3 size={16}/></span><span>Good food, good mood</span></div><div className="art-caption">A WORLD OF FLAVOUR</div></div>
    </section>

    <section className="features" id="about"><div className="feature"><span className="feature-icon"><Search size={19}/></span><div><b>{t.about}</b><small>Wyszukiwanie przepisów i składników</small></div></div><div className="feature"><span className="feature-icon"><Clock3 size={19}/></span><div><b>{t.time}</b><small>Czas i sposób przygotowania</small></div></div><div className="feature"><span className="feature-icon"><Globe2 size={19}/></span><div><b>{t.selectLanguage}</b><small>10 wersji językowych</small></div></div></section>

    <section className="recipes-section" id="recipes">
      <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-dot"/>{t.explore.toUpperCase()}</div><h2>{t.all}</h2><p>Wybierz coś pysznego na dziś.</p></div><div className="cf-recipe-count">{recipes.length} {t.all.toLowerCase()}</div></div>
      {loading?<div className="cf-loading-grid"><div/><div/><div/></div>:visibleRecipes.length?<div className="recipe-grid">{visibleRecipes.map(recipe=><article className="recipe-card" key={recipe.id}>
        <Link href={"/przepis/"+recipe.id} className="recipe-card-link" aria-label={t.viewRecipe+": "+recipe.title}>
          {recipe.image?<img src={recipe.image} alt={recipe.title} loading="lazy"/>:<div className="recipe-placeholder"><ChefHat size={34}/></div>}
          <div className="recipe-card-body">{recipe.category&&<small>{recipe.category}</small>}<h3>{recipe.title}</h3>{recipe.description&&<p>{recipe.description}</p>}
            <div className="cf-card-meta">{recipe.prep_minutes!==null&&<span><Clock3 size={14}/>{recipe.prep_minutes} {t.minutes}</span>}{recipe.servings!==null&&<span><Users size={14}/>{recipe.servings} {t.servings}</span>}</div>
            <span className="cf-view-recipe">{t.viewRecipe}<ArrowRight size={15}/></span>
          </div>
        </Link>
      </article>)}</div>:<div className="empty-state"><div className="empty-illustration"><div className="empty-ring"><CookingPot size={34}/></div><span className="spark spark-a">✳</span><span className="spark spark-b">✦</span></div><h3>{query?t.noResults:t.empty}</h3><p>{query?"Spróbuj zmienić wyszukiwaną frazę.":t.emptyText}</p></div>}
    </section>
    <section className="bottom-banner"><div className="banner-icon"><ChefHat size={25}/></div><div><b>Gotowanie łączy ludzi.</b><p>Stwórz własną kolekcję smaków z CookForever.</p></div></section>
    <footer><Link className="brand footer-brand" href="/"><span className="brand-mark"><CookingPot size={17}/></span><span>Cook<span className="brand-accent">Forever</span></span></Link><span>{t.footer} © {new Date().getFullYear()} CookForever</span></footer>
  </main>;
}
