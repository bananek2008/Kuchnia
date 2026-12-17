"use client";

import { useEffect, useMemo, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { ArrowRight, ChefHat, Clock3, Globe2, Heart, Search, SlidersHorizontal, Sparkles, UtensilsCrossed } from "lucide-react";

type Recipe = { id: string | number; title: string; description: string; ingredients: string; steps: string; image?: string | null; category?: string | null };

export default function Home() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<"pl" | "en">("pl");
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [showFilters, setShowFilters] = useState(false);
  useEffect(() => { fetch("/api/recipes").then(r => r.json()).then(data => setRecipes(data.recipes || [])).catch(() => setRecipes([])); }, []);
  const visibleRecipes = recipes.filter(r => (r.title + " " + r.description + " " + r.ingredients + " " + (r.category || "")).toLowerCase().includes(query.trim().toLowerCase()));
  const t = language === "pl" ? {
    eyebrow:"TWOJA KULINARNA PRZESTRZEŃ", title:"Każdy smak ma\nswoją historię.", intro:"Odkrywaj, zapisuj i twórz przepisy. Jedno miejsce na wszystkie smaki, które warto zapamiętać.",
    search:"Wpisz nazwę dania, składnik lub kategorię…", explore:"Odkryj przepisy", empty:"To dopiero początek.", emptyText:"Baza CookForever czeka na pierwsze przepisy. Wkrótce znajdziesz tu smaki z całego świata — dodawane bezpośrednio przez administratora.",
    admin:"Panel administratora", categories:"Kategorie", favorites:"Ulubione", time:"Czas przygotowania", difficulty:"Poziom trudności", footer:"Stworzone z miłości do jedzenia.", all:"Wszystkie przepisy", filters:"Filtry"
  } : {
    eyebrow:"YOUR CULINARY SPACE", title:"Every flavour has\na story to tell.", intro:"Discover, save and create recipes. One home for all the flavours worth remembering.",
    search:"Search for a dish, ingredient or category…", explore:"Explore recipes", empty:"This is just the beginning.", emptyText:"The CookForever library is waiting for its first recipes. Soon, you’ll discover flavours from around the world — added directly by the administrator.",
    admin:"Admin panel", categories:"Categories", favorites:"Favourites", time:"Preparation time", difficulty:"Difficulty", footer:"Made with a love for food.", all:"All recipes", filters:"Filters"
  };
  const nothing = useMemo(() => query.trim().length > 0, [query]);
  return <main>
    <header className="topbar">
      <a className="brand" href="/" aria-label="CookForever home"><span className="brand-mark"><UtensilsCrossed size={21}/></span><span>Cook<span className="brand-accent">Forever</span></span></a>
      <nav className="desktop-nav"><a href="#recipes">{t.all}</a><a href="#about">{t.categories}</a></nav>
      <div className="top-actions">
        {!sessionPending && (session?.user ? <>
          <span className="account-link">{session.user.name || session.user.email}</span>
          {session.user.email?.toLowerCase() === "bartoszekyt79@gmail.com" && session.user.role === "admin" ? <a className="admin-link" href="/admin">{t.admin}</a> : null}
          <button className="logout-google" type="button" onClick={async()=>{await authClient.signOut();window.location.reload();}}>Wyloguj</button>
        </> : <>
          <a className="account-link" href="/logowanie">Zaloguj się</a>
          <a className="account-link account-create" href="/rejestracja">Utwórz konto</a>
        </>)}
        <button className="lang" onClick={()=>setLanguage(language==="pl"?"en":"pl")} aria-label="Change language"><Globe2 size={16}/>{language.toUpperCase()}</button>
      </div>
    </header>
    <section className="hero">
      <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/>{t.eyebrow}</div><h1>{t.title.split("\n").map((line,i)=><span key={i}>{line}{i===0&&<br/>}</span>)}</h1><p>{t.intro}</p>
      <div className="search-wrap"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t.search}/><button onClick={()=>document.getElementById("recipes")?.scrollIntoView({behavior:"smooth"})}>{t.explore}<ArrowRight size={16}/></button></div>
      <div className="hero-note"><Sparkles size={15}/> Przepisy, które zostają z Tobą na dłużej.</div></div>
      <div className="hero-art"><div className="art-glow"/><div className="plate"><div className="plate-inner"><span className="leaf leaf-one">✦</span><span className="leaf leaf-two">✦</span><div className="food-center"><ChefHat size={66} strokeWidth={1.1}/></div></div></div><div className="floating-card card-top"><span className="mini-icon"><Heart size={16}/></span><span>Made to be shared</span></div><div className="floating-card card-bottom"><span className="mini-icon green"><Clock3 size={16}/></span><span>Good food, good mood</span></div><div className="art-caption">A WORLD OF FLAVOUR</div></div>
    </section>
    <section className="features" id="about"><div className="feature"><span className="feature-icon"><Search size={19}/></span><div><b>Znajdź swój smak</b><small>Wyszukiwanie i inteligentne filtry</small></div></div><div className="feature"><span className="feature-icon"><Heart size={19}/></span><div><b>{t.favorites}</b><small>Zapisuj przepisy na później</small></div></div><div className="feature"><span className="feature-icon"><Globe2 size={19}/></span><div><b>Smaki bez granic</b><small>Polski i angielski</small></div></div></section>
    <section className="recipes-section" id="recipes"><div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-dot"/>{t.explore.toUpperCase()}</div><h2>{t.all}</h2><p>Wybierz coś pysznego na dziś.</p></div><button className="filter-button" onClick={()=>setShowFilters(!showFilters)}><SlidersHorizontal size={17}/>{t.filters}</button></div>
    {showFilters&&<div className="filter-panel"><span>{t.time}: dowolny</span><span>{t.difficulty}: dowolny</span><span>{t.categories}: wszystkie</span></div>}
    {visibleRecipes.length > 0 ? <div className="recipe-grid">{visibleRecipes.map(recipe=><article className="recipe-card" key={recipe.id}>{recipe.image?<img src={recipe.image} alt={recipe.title}/>:<div className="recipe-placeholder"><ChefHat size={34}/></div>}<div className="recipe-card-body">{recipe.category&&<small>{recipe.category}</small>}<h3>{recipe.title}</h3><p>{recipe.description}</p><details><summary>Zobacz składniki i przygotowanie</summary><h4>Składniki</h4><p className="recipe-lines">{recipe.ingredients}</p><h4>Przygotowanie</h4><p className="recipe-lines">{recipe.steps}</p></details></div></article>)}</div> : <div className="empty-state"><div className="empty-illustration"><div className="empty-ring"><UtensilsCrossed size={34}/></div><span className="spark spark-a">✳</span><span className="spark spark-b">✦</span></div><h3>{nothing ? "Nie znaleziono przepisów." : t.empty}</h3><p>{nothing ? "Nie ma jeszcze przepisów pasujących do wyszukiwania. Spróbuj innego hasła." : t.emptyText}</p></div>}
    </section>
    <section className="bottom-banner"><div className="banner-icon"><ChefHat size={25}/></div><div><b>Gotowanie łączy ludzi.</b><p>Stwórz własną kolekcję smaków z CookForever.</p></div></section>
    <footer><a className="brand footer-brand" href="/"><span className="brand-mark"><UtensilsCrossed size={17}/></span><span>Cook<span className="brand-accent">Forever</span></span></a><span>{t.footer} © {new Date().getFullYear()} CookForever</span></footer>
  </main>;
}
