"use client";

import Link from "next/link";
import { useEffect,useMemo,useState } from "react";
import { authClient } from "@/lib/auth-client";
import SiteBrand from "@/components/SiteBrand";
import { languageOptions,homeTranslations,type LanguageCode } from "@/lib/i18n";
import { ArrowLeft,ArrowRight,BookOpen,Boxes,Download,Globe2,Grid2X2,LayoutDashboard,LogIn,Search,Smartphone,UserRound,UtensilsCrossed,ChefHat,Clock3 } from "lucide-react";

type Tab="recipes"|"categories"|"app"|"account";
type Recipe={id:number;title:string;description:string;image?:string|null;category?:string|null;prep_minutes:number|null;cook_minutes:number|null;servings:number|null;difficulty:string|null};
type Category={id:number;name:string;recipe_count:number};

export default function NavigationCenter() {
 const [tab,setTab]=useState<Tab>("recipes");
 const [recipes,setRecipes]=useState<Recipe[]>([]);
 const [categories,setCategories]=useState<Category[]>([]);
 const [query,setQuery]=useState("");
 const [categoryFilter,setCategoryFilter]=useState<number|null>(null);
 const [language,setLanguage]=useState<LanguageCode>("pl");
 const [loading,setLoading]=useState(true);
 const [appAvailable,setAppAvailable]=useState(false);
 const [appIcon,setAppIcon]=useState<string|null>(null);
 const [appVersion,setAppVersion]=useState<string|null>(null);
 const {data:session,isPending}=authClient.useSession();
 const t=homeTranslations[language];
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  if(params.get("section")==="app")setTab("app");
  const initialQuery=params.get("q");
  if(initialQuery){setQuery(initialQuery);setTab("recipes");}
  const saved=window.localStorage.getItem("cookforever-language") as LanguageCode|null;
  if(saved&&languageOptions.some(item=>item.code===saved))setLanguage(saved);
  Promise.all([
   fetch("/api/recipes").then(r=>r.json()).then(d=>setRecipes(d.recipes??[])).catch(()=>setRecipes([])),
   fetch("/api/categories").then(r=>r.json()).then(d=>setCategories(d.categories??[])).catch(()=>setCategories([])),
   fetch("/api/app-download?check=1").then(r=>r.json()).then(d=>{setAppAvailable(Boolean(d.available));setAppVersion(d.version??null);}).catch(()=>setAppAvailable(false)),
   fetch("/api/site-assets").then(r=>r.json()).then(d=>setAppIcon(d.appIcon??null)).catch(()=>setAppIcon(null))
  ]).finally(()=>setLoading(false));
 },[]);
 useEffect(()=>{
  document.documentElement.lang=language;
  document.documentElement.dir=languageOptions.find(x=>x.code===language)?.direction??"ltr";
  localStorage.setItem("cookforever-language",language);
  document.cookie="cookforever-language="+language+"; path=/; max-age=31536000; samesite=lax";
 },[language]);
 const visible=useMemo(()=>recipes.filter(r=>(r.title+" "+r.description+" "+(r.category??"")).toLowerCase().includes(query.toLowerCase())&&(!categoryFilter||(r.category??"").split(",").map(value=>value.trim()).includes(categories.find(c=>c.id===categoryFilter)?.name??""))),[recipes,query,categoryFilter,categories]);
 const tabs:{id:Tab;label:string;icon:typeof BookOpen}[]=[
  {id:"recipes",label:"Przepisy",icon:BookOpen},{id:"categories",label:"Kategorie",icon:Boxes},
  {id:"app",label:"Aplikacja",icon:Smartphone},{id:"account",label:"Konto",icon:UserRound}
 ];
 return <main className="cf-navigation-center">
  <header className="cf-center-header"><SiteBrand href="/" size="large"/><div className="cf-center-header-actions">
   <label className="cf-center-language"><Globe2 size={16}/><select value={language} onChange={e=>setLanguage(e.target.value as LanguageCode)}>{languageOptions.map(x=><option key={x.code} value={x.code}>{x.native}</option>)}</select></label>
   <Link href="/" className="cf-center-back"><ArrowLeft size={16}/> Strona główna</Link>
  </div></header>
  <div className="cf-center-frame">
   <div className="cf-center-intro"><span className="cf-eyebrow">COOKFOREVER / MENU</span><h1>Centrum CookForever</h1><p>Wybierz sekcję i odkrywaj kulinarny świat w jednym uporządkowanym miejscu.</p></div>
   <div className="cf-center-tabs" role="tablist">{tabs.map(item=>{const Icon=item.icon;return <button key={item.id} role="tab" aria-selected={tab===item.id} className={tab===item.id?"active":""} onClick={()=>{setTab(item.id);setQuery("");setCategoryFilter(null);}}><Icon size={18}/><span>{item.label}</span></button>;})}</div>
   <section className="cf-center-content">
    {tab==="recipes"&&<div className="cf-center-section">
      <div className="cf-center-section-head"><div><h2>Odkrywaj przepisy</h2><p>{recipes.length} opublikowanych przepisów</p></div><label className="cf-center-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Szukaj dania lub składnika…"/></label></div>
      {loading?<div className="cf-loading-grid"><div/><div/><div/></div>:visible.length?<div className="recipe-grid">{visible.map(r=><article className="recipe-card" key={r.id}><Link href={"/przepis/"+r.id} className="recipe-card-link">{r.image?<img src={r.image} alt={r.title}/>:<div className="recipe-placeholder"><ChefHat size={34}/></div>}<div className="recipe-card-body">{r.category&&<small>{r.category}</small>}<h3>{r.title}</h3>{r.description&&<p>{r.description}</p>}<div className="cf-card-meta">{r.prep_minutes!==null&&<span><Clock3 size={14}/>{r.prep_minutes} min</span>}</div><span className="cf-view-recipe">Zobacz przepis <ArrowRight size={15}/></span></div></Link></article>)}</div>:<div className="cf-center-empty"><BookOpen size={30}/><b>{query?"Brak wyników wyszukiwania":"Baza czeka na pierwsze przepisy"}</b><p>{query?"Spróbuj wpisać inną nazwę lub składnik.":"Przepisy pojawią się tutaj, gdy administrator doda i opublikuje pierwsze pozycje."}</p></div>}
    </div>}
    {tab==="categories"&&<div className="cf-center-section"><div className="cf-center-section-head"><div><h2>Kategorie przepisów</h2><p>Wybierz temat, który Cię interesuje.</p></div>{categoryFilter&&<button className="cf-center-back" onClick={()=>{setCategoryFilter(null);setTab("recipes");}}>Wyczyść filtr</button>}</div>
      {categories.length?<div className="cf-public-category-grid">{categories.map(c=><button key={c.id} onClick={()=>{setCategoryFilter(c.id);setTab("recipes");}}><span><UtensilsCrossed size={20}/></span><b>{c.name}</b><small>{c.recipe_count} przepisów</small><ArrowRight size={16}/></button>)}</div>:<div className="cf-center-empty"><Boxes size={30}/><b>Nie ma jeszcze kategorii</b><p>Kategorie zostaną dodane przez administratora.</p></div>}
    </div>}
    {tab==="app"&&<div className="cf-app-panel"><div className="cf-app-visual"><span className="cf-app-logo">{appIcon?<img src={appIcon} alt="CookForever"/>:<img src="/cookforever.svg" alt="CookForever"/>}</span><span className="cf-app-leaf">🥦</span></div><div className="cf-eyebrow">COOKFOREVER MOBILE</div><h2>CookForever 🥦</h2><p>Pełna wersja CookForever w osobnej aplikacji Android. Ten sam wygląd, konto, panel administratora i wszystkie funkcje co na stronie. Zmiany w witrynie są widoczne w aplikacji bez czekania na kolejne wydanie APK.</p><div className="cf-app-feature-pills"><span>Android APK</span><span>Ten sam interfejs co na stronie</span><span>Panel administratora</span><span>Jedno konto i ta sama baza</span></div><div className="cf-app-download-area"><b>Instalator Android</b>{appAvailable?<><p>Podpisany instalator {appVersion?("("+appVersion+") "):""}jest gotowy. Pobierz plik APK i zainstaluj CookForever na swoim telefonie.</p><Link className="cf-primary-button" href="/api/app-download"><Download size={17}/> Pobierz CookForever APK</Link></>:<><p>Projekt natywnej aplikacji jest przygotowany. Pierwszy podpisany instalator pojawi się tutaj po ukończeniu konfiguracji i pierwszego builda Android.</p><span className="cf-app-build-status">Pierwszy instalator jeszcze nieopublikowany</span></>}<Link className="cf-secondary-button" href="https://github.com/bananek2008/Kuchnia/releases" target="_blank">Historia wydań aplikacji <ArrowRight size={15}/></Link></div></div>}
    {tab==="account"&&<div className="cf-account-panel"><div className="cf-account-icon"><UserRound size={25}/></div><div className="cf-eyebrow">TWOJE COOKFOREVER</div><h2>{session?.user?"Witaj ponownie":"Zaloguj się lub utwórz konto"}</h2><p>{session?.user?("Konto: "+(session.user.email??"")):"Załóż bezpłatne konto, aby korzystać z funkcji przypisanych użytkownikom."}</p><div className="cf-account-actions">{session?.user?<button className="cf-primary-button" onClick={async()=>{await authClient.signOut();window.location.reload();}}>Wyloguj się</button>:<><Link className="cf-primary-button" href="/logowanie"><LogIn size={16}/> Zaloguj się</Link><Link className="cf-secondary-button" href="/rejestracja">Utwórz konto <ArrowRight size={15}/></Link></>}{session?.user?.email?.toLowerCase()==="bartoszekyt79@gmail.com"&&session.user.role==="admin"&&<Link className="cf-secondary-button" href="/admin"><LayoutDashboard size={16}/> Panel administratora</Link>}</div></div>}
   </section>
  </div>
  <footer className="cf-center-footer"><SiteBrand href="/" size="small"/><span>Wszystko, co kulinarne, w jednym miejscu.</span></footer>
 </main>;
}
