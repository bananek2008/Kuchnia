"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, BookOpen, Check, ChevronRight, CirclePlus, CookingPot, FolderOpen, Globe2, LayoutDashboard, Pencil, Plus, Search, Settings2, ShieldCheck, Trash2, UploadCloud, X } from "lucide-react";
import { addCategory, addRecipe, deleteCategory, deleteRecipe, renameCategory, setRecipePublished, updateRecipe, saveBranding } from "./actions";
import SiteBrand from "@/components/SiteBrand";

type Category = { id:number; name:string };
type Step = { id?:number; description:string; hasImage:boolean };
type Recipe = { id:number; title:string; description:string; ingredients:string; published:boolean; category_ids:number[]; category_names:string[]; image:boolean; prep_minutes:number|null; cook_minutes:number|null; servings:number|null; difficulty:string|null; steps:Step[] };
type Tab = "overview" | "recipes" | "categories" | "settings";
const languages = [
  ["pl","Polski","Polish"],["en","English","English"],["es","Español","Spanish"],["de","Deutsch","German"],
  ["fr","Français","French"],["pt","Português","Portuguese"],["it","Italiano","Italian"],
  ["zh","中文（简体）","Chinese"],["ar","العربية","Arabic"],["hi","हिन्दी","Hindi"]
] as const;

function Brand(){return <SiteBrand href="/" size="large"/>;}

function RecipeEditor({recipe,categories,onClose}:{recipe:Recipe|null;categories:Category[];onClose:()=>void}){
  const [steps,setSteps]=useState<Step[]>(recipe?.steps?.length?recipe.steps:[{description:"",hasImage:false}]);
  const [selected,setSelected]=useState<number[]>(recipe?.category_ids??[]);
  return <section className="cf-editor-card">
    <div className="cf-editor-heading"><div><span className="cf-eyebrow">{recipe?"EDYCJA TREŚCI":"NOWA TREŚĆ"}</span><h2>{recipe?"Edytuj przepis":"Dodaj nowy przepis"}</h2><p>Wszystkie zmiany zapisują się w bazie CookForever.</p></div><button className="cf-icon-button" type="button" onClick={onClose} aria-label="Zamknij"><X size={18}/></button></div>
    <form action={recipe?updateRecipe:addRecipe} className="cf-recipe-form">
      {recipe&&<input type="hidden" name="id" value={recipe.id}/>}
      <div className="cf-form-grid">
        <label className="cf-field cf-span-2"><span>Tytuł przepisu *</span><input name="title" required maxLength={180} defaultValue={recipe?.title??""} placeholder="Np. Domowe pierogi ruskie"/></label>
        <label className="cf-field cf-span-2"><span>Krótki opis</span><textarea name="description" rows={3} defaultValue={recipe?.description??""} placeholder="Opisz krótko, co wyróżnia to danie."/></label>
        <label className="cf-field cf-span-2"><span>Zdjęcie główne</span><input name="image" type="file" accept="image/*"/><small>{recipe?.image?"Zdjęcie jest już zapisane. Pozostaw puste, aby go nie zmieniać.":"Wybierz JPG, PNG lub WebP (maks. 5 MB)."}</small></label>
        <label className="cf-field cf-span-2"><span>Składniki * <small>Jeden składnik w każdym wierszu</small></span><textarea name="ingredients" required rows={7} defaultValue={recipe?.ingredients??""} placeholder={"300 g mąki\n2 jajka\n150 ml mleka"}/></label>
        <div className="cf-field cf-span-2"><span>Kategorie</span>{categories.length?<div className="cf-category-picks">{categories.map(category=><label key={category.id} className={selected.includes(category.id)?"selected":""}><input type="checkbox" name="category_ids" value={category.id} checked={selected.includes(category.id)} onChange={event=>setSelected(current=>event.target.checked?[...current,category.id]:current.filter(id=>id!==category.id))}/>{category.name}</label>)}</div>:<p className="cf-muted-note">Najpierw utwórz kategorię w zakładce „Kategorie”.</p>}</div>
        <label className="cf-field"><span>Czas przygotowania (min)</span><input type="number" min="0" name="prep_minutes" defaultValue={recipe?.prep_minutes??""} placeholder="20"/></label>
        <label className="cf-field"><span>Czas gotowania (min)</span><input type="number" min="0" name="cook_minutes" defaultValue={recipe?.cook_minutes??""} placeholder="35"/></label>
        <label className="cf-field"><span>Liczba porcji</span><input type="number" min="0.5" step="0.5" name="servings" defaultValue={recipe?.servings??""} placeholder="4"/></label>
        <label className="cf-field"><span>Poziom trudności</span><select name="difficulty" defaultValue={recipe?.difficulty??""}><option value="">Nie określono</option><option value="easy">Łatwy</option><option value="medium">Średni</option><option value="hard">Trudny</option></select></label>
      </div>
      <div className="cf-steps-editor"><div className="cf-steps-head"><div><span className="cf-eyebrow">INSTRUKCJA</span><h3>Przygotowanie krok po kroku</h3><p>Każdy etap ma osobny opis i opcjonalne zdjęcie.</p></div><button type="button" className="cf-secondary-button" onClick={()=>setSteps(current=>[...current,{description:"",hasImage:false}])}><Plus size={16}/> Dodaj etap</button></div>
        <div className="cf-step-list">{steps.map((step,index)=><div className="cf-step-edit" key={index}><div className="cf-step-number">{String(index+1).padStart(2,"0")}</div><div className="cf-step-fields"><input type="hidden" name="step_id" value={step.id ?? ""}/>
          <label className="cf-field"><span>Opis etapu {index+1} *</span><textarea name="step_description" rows={3} required value={step.description} onChange={event=>setSteps(current=>current.map((item,i)=>i===index?{...item,description:event.target.value}:item))} placeholder="Opisz dokładnie, co należy zrobić."/></label>
          <label className="cf-field"><span>Zdjęcie etapu</span><input type="file" name="step_image" accept="image/*"/><small>{step.hasImage?"Dotychczasowe zdjęcie zostanie zachowane, jeśli nie wybierzesz nowego.":"Opcjonalne zdjęcie tego etapu (maks. 5 MB)."}</small></label>
        </div>{steps.length>1&&<button type="button" className="cf-step-remove" onClick={()=>setSteps(current=>current.filter((_,i)=>i!==index))} aria-label="Usuń etap"><Trash2 size={16}/></button>}</div>)}</div>
      </div>
      <div className="cf-form-actions"><button type="button" className="cf-secondary-button" onClick={onClose}>Anuluj</button><button type="submit" className="cf-primary-button"><Check size={17}/>{recipe?"Zapisz zmiany":"Zapisz jako szkic"}</button></div>
    </form>
  </section>;
}

export default function AdminCenter({categories,recipes,email,logoData,appIconData}:{categories:Category[];recipes:Recipe[];email:string;logoData:string|null;appIconData:string|null}){
  const [tab,setTab]=useState<Tab>("overview");
  const [editing,setEditing]=useState<Recipe|null>(null);
  const [creating,setCreating]=useState(false);
  const [search,setSearch]=useState("");
  const [language,setLanguage]=useState("pl");
  useEffect(()=>{const saved=window.localStorage.getItem("cookforever-language");if(saved&&languages.some(item=>item[0]===saved))setLanguage(saved);},[]);
  const [renaming,setRenaming]=useState<number|null>(null);
  const filtered=useMemo(()=>recipes.filter(recipe=>(recipe.title+" "+recipe.category_names.join(" ")).toLowerCase().includes(search.toLowerCase())),[recipes,search]);
  const openNew=()=>{setEditing(null);setCreating(true);setTab("recipes");};
  const tabs:{id:Tab;label:string;icon:typeof LayoutDashboard}[]=[
    {id:"overview",label:"Pulpit",icon:LayoutDashboard},{id:"recipes",label:"Przepisy",icon:BookOpen},
    {id:"categories",label:"Kategorie",icon:FolderOpen},{id:"settings",label:"Ustawienia",icon:Settings2}
  ];
  return <div className="cf-admin-shell">
    <header className="cf-admin-topbar"><Brand/><div className="cf-admin-user"><div className="cf-user-avatar">A</div><div><b>Administrator</b><small>{email}</small></div><button className="cf-logout-button" type="button" onClick={async()=>{const {authClient}=await import("@/lib/auth-client");await authClient.signOut();window.location.href="/";}}>Wyloguj</button></div></header>
    <div className="cf-admin-layout"><aside className="cf-sidebar"><div className="cf-sidebar-title">CENTRUM ZARZĄDZANIA</div><nav>{tabs.map(item=>{const Icon=item.icon;return <button key={item.id} className={tab===item.id?"active":""} onClick={()=>{setTab(item.id);setCreating(false);setEditing(null);}}><Icon size={18}/><span>{item.label}</span>{tab===item.id&&<ChevronRight size={15} className="cf-tab-arrow"/>}</button>;})}</nav><div className="cf-sidebar-bottom"><ShieldCheck size={17}/><span>Bezpieczna sesja administratora</span></div></aside>
      <main className="cf-admin-main"><div className="cf-page-transition" key={tab}>
        {tab==="overview"&&<section><div className="cf-page-heading"><div><span className="cf-eyebrow">COOKFOREVER / CENTRUM</span><h1>Witaj w panelu</h1><p>Zarządzaj zawartością swojej kulinarnej platformy.</p></div><button onClick={openNew} className="cf-primary-button"><CirclePlus size={17}/> Dodaj przepis</button></div>
          <div className="cf-stat-grid"><div className="cf-stat-card"><span>Wszystkie przepisy</span><b>{recipes.length}</b><BookOpen size={20}/></div><div className="cf-stat-card"><span>Opublikowane</span><b>{recipes.filter(r=>r.published).length}</b><Check size={20}/></div><div className="cf-stat-card"><span>Wersje robocze</span><b>{recipes.filter(r=>!r.published).length}</b><Pencil size={20}/></div><div className="cf-stat-card"><span>Kategorie</span><b>{categories.length}</b><FolderOpen size={20}/></div></div>
          <div className="cf-overview-grid"><section className="cf-panel-card"><div className="cf-card-heading"><div><h2>Ostatnio dodane</h2><p>Najnowsze przepisy w bazie.</p></div><button onClick={()=>setTab("recipes")} className="cf-text-button">Wszystkie <ChevronRight/></button></div>{recipes.length?recipes.slice(0,5).map(r=><div className="cf-recent-row" key={r.id}><div className="cf-recent-icon"><CookingPot size={18}/></div><div><b>{r.title}</b><small>{r.category_names.join(", ")||"Bez kategorii"}</small></div><span className={r.published?"cf-status published":"cf-status draft"}>{r.published?"Opublikowany":"Szkic"}</span></div>):<div className="cf-empty-panel"><BookOpen size={28}/><b>Twoja baza czeka na pierwszy przepis</b><p>Dodaj przepis, aby rozpocząć budowanie CookForever.</p><button className="cf-primary-button" onClick={openNew}><Plus size={16}/> Dodaj pierwszy przepis</button></div>}</section>
          <section className="cf-panel-card cf-quick-card"><span className="cf-eyebrow">SZYBKIE DZIAŁANIA</span><h2>Co chcesz zrobić?</h2><button onClick={openNew}><span><Plus size={18}/></span><div><b>Dodaj przepis</b><small>Utwórz nową pozycję w bazie</small></div><ChevronRight size={17}/></button><button onClick={()=>setTab("categories")}><span><FolderOpen size={18}/></span><div><b>Zarządzaj kategoriami</b><small>Porządkuj przepisy w grupy</small></div><ChevronRight size={17}/></button><button onClick={()=>setTab("settings")}><span><Globe2 size={18}/></span><div><b>Ustawienia języków</b><small>Wybierz języki platformy</small></div><ChevronRight size={17}/></button></section></div>
        </section>}
        {tab==="recipes"&&<section><div className="cf-page-heading"><div><span className="cf-eyebrow">BAZA KULINARNA</span><h1>Przepisy</h1><p>Dodawaj, edytuj, publikuj i porządkuj wszystkie przepisy.</p></div><button onClick={openNew} className="cf-primary-button"><CirclePlus size={17}/> Dodaj przepis</button></div>
          {creating||editing?<RecipeEditor recipe={editing} categories={categories} onClose={()=>{setCreating(false);setEditing(null);}}/>:<div className="cf-panel-card"><div className="cf-card-heading cf-recipe-tools"><div><h2>Wszystkie przepisy</h2><p>{recipes.length} pozycji w bazie</p></div><label className="cf-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Szukaj przepisu..."/></label></div>
            {filtered.length?<div className="cf-table-wrap"><table className="cf-recipes-table"><thead><tr><th>Przepis</th><th>Kategorie</th><th>Status</th><th>Porcje / czas</th><th>Akcje</th></tr></thead><tbody>{filtered.map(recipe=><tr key={recipe.id}><td><b>{recipe.title}</b><small>{recipe.description.slice(0,75)}</small></td><td>{recipe.category_names.join(", ")||"—"}</td><td><span className={recipe.published?"cf-status published":"cf-status draft"}>{recipe.published?"Opublikowany":"Szkic"}</span></td><td>{recipe.servings?String(recipe.servings)+" por.":"—"}{recipe.prep_minutes?" · "+recipe.prep_minutes+" min":""}</td><td><div className="cf-row-buttons"><button title="Edytuj" onClick={()=>{setEditing(recipe);setCreating(false);}}><Pencil size={16}/></button><form action={setRecipePublished}><input type="hidden" name="id" value={recipe.id}/><input type="hidden" name="published" value={String(!recipe.published)}/><button title={recipe.published?"Przenieś do szkiców":"Opublikuj"}><Activity size={16}/></button></form><form action={deleteRecipe}><input type="hidden" name="id" value={recipe.id}/><button title="Usuń" className="delete"><Trash2 size={16}/></button></form></div></td></tr>)}</tbody></table></div>:<div className="cf-empty-panel"><BookOpen size={28}/><b>{search?"Nie znaleziono przepisów":"Nie ma tu jeszcze przepisów"}</b><p>{search?"Zmień frazę wyszukiwania.":"Dodaj pierwszy przepis, a pojawi się na tej liście."}</p>{!search&&<button className="cf-primary-button" onClick={openNew}><Plus size={16}/> Dodaj przepis</button>}</div>}
          </div>}
        </section>}
        {tab==="categories"&&<section><div className="cf-page-heading"><div><span className="cf-eyebrow">PORZĄDKOWANIE BAZY</span><h1>Kategorie</h1><p>Twórz kategorie i przypisuj do nich wiele przepisów.</p></div></div>
          <section className="cf-panel-card"><div className="cf-card-heading"><div><h2>Dodaj kategorię</h2><p>Nowa kategoria będzie od razu dostępna w edytorze przepisów.</p></div></div><form action={addCategory} className="cf-add-category"><input name="name" required maxLength={80} placeholder="Wpisz nazwę kategorii"/><button className="cf-primary-button"><Plus size={16}/> Dodaj kategorię</button></form>
            <div className="cf-category-grid">{categories.map(category=><div className="cf-category-card" key={category.id}>{renaming===category.id?<form action={renameCategory}><input type="hidden" name="id" value={category.id}/><input name="name" defaultValue={category.name} maxLength={80} required/><button className="cf-save-small"><Check size={16}/></button><button type="button" className="cf-cancel-small" onClick={()=>setRenaming(null)}><X size={16}/></button></form>:<><div className="cf-category-icon"><FolderOpen size={20}/></div><b>{category.name}</b><div className="cf-category-actions"><button onClick={()=>setRenaming(category.id)} title="Zmień nazwę"><Pencil size={15}/></button><form action={deleteCategory}><input type="hidden" name="id" value={category.id}/><button className="delete" title="Usuń"><Trash2 size={15}/></button></form></div></>}</div>)}</div>
            {!categories.length&&<div className="cf-empty-inline">Nie dodano jeszcze żadnej kategorii.</div>}
          </section>
        </section>}
        {tab==="settings"&&<section><div className="cf-page-heading"><div><span className="cf-eyebrow">PERSONALIZACJA PLATFORMY</span><h1>Ustawienia</h1><p>Zarządzaj językiem i podstawowymi preferencjami.</p></div></div>
          <section className="cf-panel-card cf-settings-card">
            <div className="cf-branding-settings"><div><span className="cf-eyebrow">WYGLĄD MARKI</span><h2>Logo strony i ikona aplikacji</h2><p>Wgraj własne grafiki. Logo zostanie użyte we wszystkich nagłówkach i stopkach CookForever, a ikona będzie wykorzystywana w instalatorze aplikacji po ponownym zbudowaniu APK.</p></div>
              <form action={saveBranding} className="cf-branding-upload-grid">
                <label className="cf-brand-upload"><span>Logo strony</span><div className="cf-brand-preview">{logoData?<img src={logoData} alt="Aktualne logo CookForever"/>:<span>CookForever</span>}</div><input name="logo_file" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"/><small>PNG, JPG, WebP lub SVG. Maks. 2,5 MB. Używane w każdym miejscu strony.</small></label>
                <label className="cf-brand-upload"><span>Ikona aplikacji</span><div className="cf-app-icon-preview">{appIconData?<img src={appIconData} alt="Aktualna ikona aplikacji"/>:<CookingPot size={34}/>}</div><input name="app_icon_file" type="file" accept="image/png,image/jpeg,image/webp"/><small>Najlepiej kwadratowy PNG. Zmiana ikony wymaga nowego APK.</small></label>
                <button className="cf-primary-button" type="submit"><UploadCloud size={16}/> Zapisz grafiki</button>
              </form>
            </div>
            <div className="cf-settings-divider"/>
            <div className="cf-settings-icon"><Globe2 size={23}/></div><div><h2>Języki platformy</h2><p>CookForever udostępnia 10 wersji językowych. Polski pozostaje językiem źródłowym przepisów.</p></div><label className="cf-field"><span>Domyślny język interfejsu</span><select value={language} onChange={e=>{setLanguage(e.target.value);localStorage.setItem("cookforever-language",e.target.value);document.cookie="cookforever-language="+e.target.value+"; path=/; max-age=31536000; samesite=lax";}}>{languages.map(([code,label])=><option key={code} value={code}>{label}</option>)}</select></label>
            <div className="cf-language-list">{languages.map(([code,label,english])=><div key={code}><span className="cf-language-code">{code.toUpperCase()}</span><div><b>{label}</b><small>{english}</small></div>{code==="pl"&&<span className="cf-language-default">Domyślny</span>}</div>)}</div><p className="cf-settings-note">Wybór języka na stronie głównej jest dostępny w rozwijanym menu. Interfejs obsługuje wszystkie języki; oryginalna treść przepisów jest zapisana po polsku.</p></section>
        </section>}
      </div></main>
    </div>
  </div>;
}
