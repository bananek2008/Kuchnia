import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { ArrowLeft, ChefHat, Clock3, Users } from "lucide-react";
import { ensureSchema, sql } from "@/lib/db";
import { languageOptions, recipeDetailTranslations, type LanguageCode } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function RecipeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  const cookieStore = await cookies();
  const selectedLanguage = cookieStore.get("cookforever-language")?.value;
  const language: LanguageCode = languageOptions.some(item => item.code === selectedLanguage)
    ? selectedLanguage as LanguageCode
    : "pl";
  const t = recipeDetailTranslations[language];
  const direction = languageOptions.find(item => item.code === language)?.direction ?? "ltr";

  await ensureSchema();
  const rows = await sql`
    SELECT id,title,description,ingredients,steps,image_data,prep_minutes,cook_minutes,servings,difficulty
    FROM recipes WHERE id=${id} AND published=TRUE LIMIT 1
  `;
  if (!rows.length) notFound();
  const recipe = rows[0];
  const [steps, categories] = await Promise.all([
    sql`SELECT step_number,description,image_data FROM recipe_steps WHERE recipe_id=${id} ORDER BY step_number`,
    sql`SELECT c.id,c.name FROM recipe_categories rc JOIN categories c ON c.id=rc.category_id WHERE rc.recipe_id=${id} ORDER BY c.name`
  ]);
  const ingredients = String(recipe.ingredients ?? "").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const oldSteps = steps.length ? steps : String(recipe.steps ?? "").split(/\r?\n/).map((description,index)=>({step_number:index+1,description,image_data:null})).filter(s=>String(s.description).trim());
  const difficulty = recipe.difficulty === "easy" ? t.easy : recipe.difficulty === "medium" ? t.medium : recipe.difficulty === "hard" ? t.hard : null;

  return <main className="cf-recipe-page" lang={language} dir={direction}>
    <header className="cf-detail-top"><Link href="/" className="cf-detail-brand"><span className="brand-mark"><ChefHat size={20}/></span><span>Cook<span className="brand-accent">Forever</span></span></Link><Link href="/" className="cf-back-link"><ArrowLeft size={16}/> {t.back}</Link></header>
    <article className="cf-recipe-detail">
      <div className="cf-detail-hero">
        <div className="cf-detail-intro"><div className="cf-eyebrow">COOKFOREVER / {t.recipe}</div><div className="cf-detail-categories">{categories.map(c=><span key={c.id}>{c.name}</span>)}</div><h1>{recipe.title}</h1>{recipe.description&&<p>{recipe.description}</p>}
          <div className="cf-recipe-meta">
            {recipe.prep_minutes!==null&&<span><Clock3 size={16}/>{Number(recipe.prep_minutes)} {t.prepTime}</span>}
            {recipe.cook_minutes!==null&&<span><Clock3 size={16}/>{Number(recipe.cook_minutes)} {t.cookTime}</span>}
            {recipe.servings!==null&&<span><Users size={16}/>{Number(recipe.servings)} {t.servings}</span>}
            {difficulty&&<span><ChefHat size={16}/>{difficulty}</span>}
          </div>
        </div>
        {recipe.image_data&&<img className="cf-detail-main-image" src={String(recipe.image_data)} alt={String(recipe.title)}/>}
      </div>
      <div className="cf-detail-columns">
        <aside className="cf-ingredients-card"><div className="cf-eyebrow">{t.recipe}</div><h2>{t.ingredients}</h2><ul>{ingredients.map((item,index)=><li key={index}><span className="cf-ingredient-check"/>{item}</li>)}</ul></aside>
        <section className="cf-instructions"><div className="cf-eyebrow">{t.preparation}</div><h2>{t.preparation}</h2>{oldSteps.map((step,index)=><article className="cf-detail-step" key={step.step_number}><div className="cf-detail-step-number">{String(index+1).padStart(2,"0")}</div><div className="cf-detail-step-body"><h3>{t.stage} {index+1}</h3><p>{step.description}</p>{step.image_data&&<img src={String(step.image_data)} alt={t.stage+" "+(index+1)} loading="lazy"/>}</div></article>)}</section>
      </div>
    </article>
    <footer className="cf-detail-footer"><Link href="/">CookForever</Link><span>Stworzone z miłości do jedzenia.</span></footer>
  </main>;
}
