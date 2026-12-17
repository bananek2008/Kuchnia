import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import { ensureSchema, sql } from "@/lib/db";
import { addCategory, addRecipe, deleteCategory, deleteRecipe, toggleRecipe } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await auth();
  if (session?.user?.email?.toLowerCase() !== "bartoszekyt79@gmail.com") redirect("/logowanie");
  await ensureSchema();
  const [categories, recipes] = await Promise.all([
    sql`SELECT id, name FROM categories ORDER BY name`,
    sql`SELECT r.id, r.title, r.published, c.name AS category FROM recipes r LEFT JOIN categories c ON c.id=r.category_id ORDER BY r.created_at DESC`
  ]);
  return <main className="admin-dashboard">
    <header className="admin-dashboard-head"><a className="brand" href="/">Cook<span className="brand-accent">Forever</span></a><div><span>Zalogowano: {session.user.email}</span><form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}><button className="logout-google">Wyloguj</button></form></div></header>
    <section className="admin-content"><div className="admin-kicker">ZARZĄDZANIE TREŚCIĄ</div><h1>Panel administratora</h1><p className="admin-description">Dodawaj i publikuj przepisy oraz zarządzaj kategoriami. Baza startuje całkowicie pusta.</p>
      <div className="admin-columns"><section className="admin-section"><h2>Dodaj przepis</h2><form action={addRecipe} className="admin-form">
        <label>Tytuł<input name="title" required maxLength={180}/></label>
        <label>Opis<textarea name="description" rows={3}/></label>
        <label>Składniki <small>(każdy w osobnej linii)</small><textarea name="ingredients" rows={5} required/></label>
        <label>Przygotowanie <small>(każdy etap w osobnej linii)</small><textarea name="steps" rows={6} required/></label>
        <label>Kategoria<select name="category" defaultValue=""><option value="">Bez kategorii</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <button className="login-google" type="submit">Zapisz przepis jako szkic</button>
      </form></section>
      <section className="admin-section"><h2>Kategorie</h2><form action={addCategory} className="admin-inline"><input name="name" placeholder="Nazwa nowej kategorii" required/><button type="submit">Dodaj</button></form>
        {categories.length===0?<p className="admin-empty">Nie dodano jeszcze kategorii.</p>:<ul className="admin-list">{categories.map(c=><li key={c.id}>{c.name}<form action={deleteCategory}><input type="hidden" name="id" value={c.id}/><button className="danger-button">Usuń</button></form></li>)}</ul>}
      </section></div>
      <section className="admin-section"><h2>Przepisy ({recipes.length})</h2>{recipes.length===0?<p className="admin-empty">Nie dodano jeszcze żadnych przepisów.</p>:<ul className="admin-list">{recipes.map(r=><li key={r.id}><div><b>{r.title}</b><small>{r.category ?? "Bez kategorii"} · {r.published?"Opublikowany":"Szkic"}</small></div><div className="admin-row-actions"><form action={toggleRecipe}><input type="hidden" name="id" value={r.id}/><button>{r.published?"Ukryj":"Opublikuj"}</button></form><form action={deleteRecipe}><input type="hidden" name="id" value={r.id}/><button className="danger-button">Usuń</button></form></div></li>)}</ul>}</section>
    </section>
  </main>;
}
