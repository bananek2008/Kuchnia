import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChefHat, Clock3, Users } from "lucide-react";
import { ensureSchema, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function RecipeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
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
  const difficulty = recipe.difficulty === "easy" ? "Łatwy" : recipe.difficulty === "medium" ? "Średni" : recipe.difficulty === "hard" ? "Trudny" : null;

  return <main className="cf-recipe-page">
    <header className="cf-detail-top"><Link href="/" className="cf-detail-brand"><span className="brand-mark"><ChefHat size={20}/></span><span>Cook<span className="brand-accent">Forever</span></span></Link><Link href="/" className="cf-back-link"><ArrowLeft size={16}/> Wszystkie przepisy</Link></header>
    <article className="cf-recipe-detail">
      <div className="cf-detail-hero">
        <div className="cf-detail-intro"><div className="cf-eyebrow">COOKFOREVER / PRZEPIS</div><div className="cf-detail-categories">{categories.map(c=><span key={c.id}>{c.name}</span>)}</div><h1>{recipe.title}</h1>{recipe.description&&<p>{recipe.description}</p>}
          <div className="cf-recipe-meta">
            {recipe.prep_minutes!==null&&<span><Clock3 size={16}/>{Number(recipe.prep_minutes)} min przygotowania</span>}
            {recipe.cook_minutes!==null&&<span><Clock3 size={16}/>{Number(recipe.cook_minutes)} min gotowania</span>}
            {recipe.servings!==null&&<span><Users size={16}/>{Number(recipe.servings)} porcji</span>}
            {difficulty&&<span><ChefHat size={16}/>{difficulty}</span>}
          </div>
        </div>
        {recipe.image_data&&<img className="cf-detail-main-image" src={String(recipe.image_data)} alt={String(recipe.title)}/>}
      </div>
      <div className="cf-detail-columns">
        <aside className="cf-ingredients-card"><div className="cf-eyebrow">PRZYGOTUJ WCZEŚNIEJ</div><h2>Składniki</h2><ul>{ingredients.map((item,index)=><li key={index}><span className="cf-ingredient-check"/>{item}</li>)}</ul></aside>
        <section className="cf-instructions"><div className="cf-eyebrow">KROK PO KROKU</div><h2>Przygotowanie</h2>{oldSteps.map((step,index)=><article className="cf-detail-step" key={step.step_number}><div className="cf-detail-step-number">{String(index+1).padStart(2,"0")}</div><div className="cf-detail-step-body"><h3>Etap {index+1}</h3><p>{step.description}</p>{step.image_data&&<img src={String(step.image_data)} alt={"Zdjęcie: etap "+(index+1)} loading="lazy"/>}</div></article>)}</section>
      </div>
    </article>
    <footer className="cf-detail-footer"><Link href="/">CookForever</Link><span>Stworzone z miłości do jedzenia.</span></footer>
  </main>;
}
