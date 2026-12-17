"use server";

import { auth } from "@/lib/auth";
import { ensureSchema, sql } from "@/lib/db";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session?.user?.email?.toLowerCase() !== "bartoszekyt79@gmail.com" ||
      (session.user as { role?: string }).role !== "admin") redirect("/logowanie");
}

function optionalNumber(value: FormDataEntryValue | null) {
  if (value === null || String(value).trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

async function readImage(value: FormDataEntryValue | null): Promise<string | null> {
  if (!(value instanceof File) || value.size === 0) return null;
  if (!value.type.startsWith("image/")) throw new Error("Przesłany plik musi być zdjęciem.");
  if (value.size > 5 * 1024 * 1024) throw new Error("Zdjęcie może mieć maksymalnie 5 MB.");
  return `data:${value.type};base64,${Buffer.from(await value.arrayBuffer()).toString("base64")}`;
}

function selectedCategoryIds(data: FormData) {
  return [...new Set(data.getAll("category_ids").map(Number).filter(id => Number.isSafeInteger(id) && id > 0))];
}

function validateUploadBudget(data: FormData) {
  const files = [...data.getAll("image"), ...data.getAll("step_image")].filter((value): value is File => value instanceof File && value.size > 0);
  const total = files.reduce((sum, file) => sum + file.size, 0);
  if (total > 3 * 1024 * 1024) throw new Error("Łączny rozmiar zdjęć w jednym zapisie nie może przekraczać 3 MB. Zmniejsz zdjęcia lub dodaj je w kilku zapisach.");
}

async function replaceRecipeSteps(recipeId: number, data: FormData, oldImages: Map<number, string | null> = new Map()) {
  const descriptions = data.getAll("step_description").map(value => String(value).trim());
  const stepIds = data.getAll("step_id").map(value => Number(value));
  const files = data.getAll("step_image");
  if (descriptions.length > 30) throw new Error("Przepis może mieć maksymalnie 30 etapów.");
  await sql`DELETE FROM recipe_steps WHERE recipe_id = ${recipeId}`;
  let order = 0;
  for (let index = 0; index < descriptions.length; index++) {
    const description = descriptions[index];
    if (!description) continue;
    const uploaded = await readImage(files[index] ?? null);
    const previousId = stepIds[index];
    const imageData = uploaded ?? (Number.isSafeInteger(previousId) ? oldImages.get(previousId) : null) ?? null;
    order++;
    await sql`INSERT INTO recipe_steps(recipe_id,step_number,description,image_data)
      VALUES(${recipeId},${order},${description},${imageData})`;
  }
}

async function refreshRecipePaths(id?: number) {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/przepisy");
  if (id) revalidatePath(`/przepis/${id}`);
}

export async function addCategory(data: FormData) {
  await requireAdmin(); await ensureSchema();
  const name = String(data.get("name") ?? "").trim();
  if (!name || name.length > 80) return;
  await sql`INSERT INTO categories(name) VALUES(${name}) ON CONFLICT(name) DO NOTHING`;
  await refreshRecipePaths();
}

export async function renameCategory(data: FormData) {
  await requireAdmin(); await ensureSchema();
  const id = Number(data.get("id"));
  const name = String(data.get("name") ?? "").trim();
  if (!Number.isSafeInteger(id) || id < 1 || !name || name.length > 80) return;
  await sql`UPDATE categories SET name=${name} WHERE id=${id}`;
  await refreshRecipePaths();
}

export async function deleteCategory(data: FormData) {
  await requireAdmin(); await ensureSchema();
  const id = Number(data.get("id"));
  if (Number.isSafeInteger(id) && id > 0) await sql`DELETE FROM categories WHERE id=${id}`;
  await refreshRecipePaths();
}

export async function addRecipe(data: FormData) {
  await requireAdmin(); await ensureSchema();
  validateUploadBudget(data);
  const title = String(data.get("title") ?? "").trim();
  const description = String(data.get("description") ?? "").trim();
  const ingredients = String(data.get("ingredients") ?? "").trim();
  const descriptions = data.getAll("step_description").map(value => String(value).trim()).filter(Boolean);
  const oldStepsText = String(data.get("steps") ?? "").trim();
  const categoryIds = selectedCategoryIds(data);
  if (!title || !ingredients || (!descriptions.length && !oldStepsText)) return;
  const mainImage = await readImage(data.get("image"));
  const prep = optionalNumber(data.get("prep_minutes"));
  const cook = optionalNumber(data.get("cook_minutes"));
  const servings = optionalNumber(data.get("servings"));
  const difficultyValue = String(data.get("difficulty") ?? "");
  const difficulty = ["easy","medium","hard"].includes(difficultyValue) ? difficultyValue : null;
  const legacySteps = descriptions.length ? descriptions.join("\n") : oldStepsText;
  const rows = await sql`INSERT INTO recipes(title,description,ingredients,steps,category_id,image_data,prep_minutes,cook_minutes,servings,difficulty)
    VALUES(${title},${description},${ingredients},${legacySteps},${categoryIds[0] ?? null},${mainImage},${prep},${cook},${servings},${difficulty})
    RETURNING id`;
  const recipeId = Number(rows[0].id);
  for (const categoryId of categoryIds) await sql`INSERT INTO recipe_categories(recipe_id,category_id) VALUES(${recipeId},${categoryId}) ON CONFLICT DO NOTHING`;
  await replaceRecipeSteps(recipeId, data);
  await refreshRecipePaths(recipeId);
}

export async function updateRecipe(data: FormData) {
  await requireAdmin(); await ensureSchema();
  validateUploadBudget(data);
  const id = Number(data.get("id"));
  if (!Number.isSafeInteger(id) || id < 1) return;
  const title = String(data.get("title") ?? "").trim();
  const description = String(data.get("description") ?? "").trim();
  const ingredients = String(data.get("ingredients") ?? "").trim();
  const stepDescriptions = data.getAll("step_description").map(value => String(value).trim()).filter(Boolean);
  const legacySteps = stepDescriptions.join("\n");
  const categoryIds = selectedCategoryIds(data);
  if (!title || !ingredients || !stepDescriptions.length) return;
  const uploadedMainImage = await readImage(data.get("image"));
  const oldRecipe = await sql`SELECT image_data FROM recipes WHERE id=${id}`;
  if (!oldRecipe.length) return;
  const mainImage = uploadedMainImage ?? oldRecipe[0].image_data ?? null;
  const oldSteps = await sql`SELECT id,image_data FROM recipe_steps WHERE recipe_id=${id} ORDER BY step_number`;
  const oldStepImages = new Map<number, string | null>(oldSteps.map(row => [Number(row.id), row.image_data as string | null] as [number, string | null]));
  const prep = optionalNumber(data.get("prep_minutes"));
  const cook = optionalNumber(data.get("cook_minutes"));
  const servings = optionalNumber(data.get("servings"));
  const difficultyValue = String(data.get("difficulty") ?? "");
  const difficulty = ["easy","medium","hard"].includes(difficultyValue) ? difficultyValue : null;
  await sql`UPDATE recipes SET title=${title},description=${description},ingredients=${ingredients},steps=${legacySteps},
    category_id=${categoryIds[0] ?? null},image_data=${mainImage},prep_minutes=${prep},cook_minutes=${cook},servings=${servings},difficulty=${difficulty}
    WHERE id=${id}`;
  await sql`DELETE FROM recipe_categories WHERE recipe_id=${id}`;
  for (const categoryId of categoryIds) await sql`INSERT INTO recipe_categories(recipe_id,category_id) VALUES(${id},${categoryId}) ON CONFLICT DO NOTHING`;
  await replaceRecipeSteps(id, data, oldStepImages);
  await refreshRecipePaths(id);
}

export async function setRecipePublished(data: FormData) {
  await requireAdmin(); await ensureSchema();
  const id = Number(data.get("id"));
  const published = data.get("published") === "true";
  if (Number.isSafeInteger(id) && id > 0) await sql`UPDATE recipes SET published=${published} WHERE id=${id}`;
  await refreshRecipePaths(id);
}

export async function deleteRecipe(data: FormData) {
  await requireAdmin(); await ensureSchema();
  const id = Number(data.get("id"));
  if (Number.isSafeInteger(id) && id > 0) await sql`DELETE FROM recipes WHERE id=${id}`;
  await refreshRecipePaths();
}

export async function saveBranding(data: FormData) {
  await requireAdmin(); await ensureSchema();
  const updates: Array<[string, FormDataEntryValue | null]> = [
    ["logo", data.get("logo_file")],
    ["app_icon", data.get("app_icon_file")],
  ];
  const uploads = updates.filter((item): item is [string, File] => item[1] instanceof File && item[1].size > 0);
  const totalSize = uploads.reduce((sum, item) => sum + item[1].size, 0);
  if (totalSize > 2.5 * 1024 * 1024) throw new Error("Łączny rozmiar logo i ikony nie może przekraczać 2,5 MB.");
  for (const [key, file] of uploads) {
    if (!file.type.startsWith("image/")) throw new Error("Plik logo musi być obrazem.");
    if (file.size > 2.5 * 1024 * 1024) throw new Error("Każdy obraz może mieć maksymalnie 2,5 MB.");
    const image = await readImage(file);
    if (!image) continue;
    await sql`INSERT INTO site_settings(key,value,updated_at)
      VALUES(${key},${image},NOW())
      ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=NOW()`;
  }
  revalidatePath("/");
  revalidatePath("/centrum");
  revalidatePath("/admin");
  revalidatePath("/przepisy");
  revalidatePath("/aplikacja");
}
