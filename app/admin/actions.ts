"use server";

import { auth } from "@/auth";
import { ensureSchema, sql } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireAdmin() {
  const session = await auth();
  if (session?.user?.email?.toLowerCase() !== "bartoszekyt79@gmail.com") redirect("/logowanie");
}

export async function addCategory(formData: FormData) {
  await requireAdmin(); await ensureSchema();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  await sql`INSERT INTO categories (name) VALUES (${name}) ON CONFLICT (name) DO NOTHING`;
  revalidatePath("/admin");
}

export async function deleteCategory(formData: FormData) {
  await requireAdmin(); await ensureSchema();
  const id = Number(formData.get("id"));
  if (Number.isSafeInteger(id)) await sql`DELETE FROM categories WHERE id=${id}`;
  revalidatePath("/admin");
}

export async function addRecipe(formData: FormData) {
  await requireAdmin(); await ensureSchema();
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const ingredients = String(formData.get("ingredients") ?? "").trim();
  const steps = String(formData.get("steps") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  if (!title || !ingredients || !steps) return;
  const categoryId = category ? Number(category) : null;
  await sql`INSERT INTO recipes (title, description, ingredients, steps, category_id)
    VALUES (${title}, ${description}, ${ingredients}, ${steps}, ${categoryId})`;
  revalidatePath("/admin"); revalidatePath("/");
}

export async function toggleRecipe(formData: FormData) {
  await requireAdmin(); await ensureSchema();
  const id = Number(formData.get("id"));
  if (Number.isSafeInteger(id)) await sql`UPDATE recipes SET published = NOT published WHERE id=${id}`;
  revalidatePath("/admin"); revalidatePath("/");
}

export async function deleteRecipe(formData: FormData) {
  await requireAdmin(); await ensureSchema();
  const id = Number(formData.get("id"));
  if (Number.isSafeInteger(id)) await sql`DELETE FROM recipes WHERE id=${id}`;
  revalidatePath("/admin"); revalidatePath("/");
}
