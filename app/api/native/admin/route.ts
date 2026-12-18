import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { ensureSchema, sql } from '@/lib/db';

export const dynamic = 'force-dynamic';
const ADMIN_EMAIL = 'bartoszekyt79@gmail.com';

async function requireAdmin(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (session?.user?.email?.toLowerCase() !== ADMIN_EMAIL ||
      (session.user as { role?: string }).role !== 'admin') return null;
  return session;
}
function safeImage(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null;
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(value)) throw new Error('Nieprawidłowy format obrazu.');
  if (value.length > 3_300_000) throw new Error('Obraz jest za duży. Wybierz plik o rozmiarze do około 2,4 MB.');
  return value;
}
function numberOrNull(value: unknown, min=0): number | null {
  if(value===null||value===undefined||String(value).trim()==='') return null;
  const parsed=Number(value);
  return Number.isFinite(parsed)&&parsed>=min?parsed:null;
}
function text(value: unknown,max=5000): string {
  return typeof value==='string'?value.trim().slice(0,max):'';
}
function categoryIds(value: unknown): number[] {
  if(!Array.isArray(value)) return [];
  return [...new Set(value.map(Number).filter(id=>Number.isSafeInteger(id)&&id>0))].slice(0,40);
}

export async function GET(request: Request) {
  const session=await requireAdmin(request);
  if(!session) return NextResponse.json({error:'Brak uprawnień administratora.'},{status:403});
  try {
    await ensureSchema();
    const [recipeRows,categoryRows,brandingRows]=await Promise.all([
      sql`SELECT r.id,r.title,r.description,r.ingredients,r.steps,r.published,(r.image_data IS NOT NULL) AS has_image,
        r.prep_minutes,r.cook_minutes,r.servings,r.difficulty,
        COALESCE(array_agg(DISTINCT rc.category_id) FILTER (WHERE rc.category_id IS NOT NULL),ARRAY[]::bigint[]) AS category_ids,
        COALESCE(array_agg(DISTINCT c.name) FILTER (WHERE c.name IS NOT NULL),ARRAY[]::text[]) AS category_names
        FROM recipes r LEFT JOIN recipe_categories rc ON rc.recipe_id=r.id
        LEFT JOIN categories c ON c.id=rc.category_id GROUP BY r.id ORDER BY r.created_at DESC`,
      sql`SELECT c.id,c.name,COUNT(DISTINCT r.id)::int AS recipe_count
        FROM categories c LEFT JOIN recipe_categories rc ON rc.category_id=c.id
        LEFT JOIN recipes r ON r.id=rc.recipe_id GROUP BY c.id ORDER BY c.name`,
      sql`SELECT key,value FROM site_settings WHERE key IN ('logo','app_icon')`
    ]);
    const ids=recipeRows.map(row=>Number(row.id));
    const stepRows=ids.length?await sql`SELECT id,recipe_id,step_number,description,image_data FROM recipe_steps
      WHERE recipe_id=ANY(${ids}::bigint[]) ORDER BY recipe_id,step_number`:[];
    const recipes=recipeRows.map(row=>{
      const currentSteps=stepRows.filter(step=>Number(step.recipe_id)===Number(row.id));
      const legacySteps=String(row.steps??'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      return {
        id:Number(row.id),title:String(row.title),description:String(row.description??''),
        ingredients:String(row.ingredients??''),steps:String(row.steps??''),published:Boolean(row.published),
        image:null,has_image:Boolean(row.has_image),
        prep_minutes:row.prep_minutes===null?null:Number(row.prep_minutes),
        cook_minutes:row.cook_minutes===null?null:Number(row.cook_minutes),
        servings:row.servings===null?null:Number(row.servings),
        difficulty:row.difficulty===null?null:String(row.difficulty),
        category_ids:(row.category_ids as (string|number)[]).map(Number),
        category_names:row.category_names as string[],
        categories:(row.category_ids as (string|number)[]).map(Number).map(id=>{
          const found=categoryRows.find(c=>Number(c.id)===id);
          return found?{id,name:String(found.name)}:null;
        }).filter(Boolean),
        steps_data:currentSteps.length?currentSteps.map(step=>({
          id:Number(step.id),step_number:Number(step.step_number),description:String(step.description),
          image_data:step.image_data?String(step.image_data):null
        })):legacySteps.map((description,index)=>({step_number:index+1,description,image_data:null}))
      };
    });
    return NextResponse.json({
      recipes,categories:categoryRows.map(row=>({id:Number(row.id),name:String(row.name),recipe_count:Number(row.recipe_count)})),
      appIcon:brandingRows.find(row=>String(row.key)==='app_icon')?.value?String(brandingRows.find(row=>String(row.key)==='app_icon')?.value):null,
      logo:brandingRows.find(row=>String(row.key)==='logo')?.value?String(brandingRows.find(row=>String(row.key)==='logo')?.value):null
    },{headers:{'Cache-Control':'no-store'}});
  } catch(error) {
    console.error('CookForever native admin GET:',error);
    return NextResponse.json({error:'Nie udało się pobrać danych panelu.'},{status:503});
  }
}

export async function POST(request: Request) {
  const session=await requireAdmin(request);
  if(!session) return NextResponse.json({error:'Brak uprawnień administratora.'},{status:403});
  try {
    await ensureSchema();
    const body=await request.json() as Record<string,unknown>;
    const action=text(body.action,80);
    if(action==='category.create') {
      const name=text(body.name,80);
      if(!name) return NextResponse.json({error:'Podaj nazwę kategorii.'},{status:400});
      await sql`INSERT INTO categories(name) VALUES(${name}) ON CONFLICT(name) DO NOTHING`;
      return NextResponse.json({success:true});
    }
    if(action==='category.rename') {
      const id=Number(body.id),name=text(body.name,80);
      if(!Number.isSafeInteger(id)||id<1||!name) return NextResponse.json({error:'Nieprawidłowa kategoria.'},{status:400});
      await sql`UPDATE categories SET name=${name} WHERE id=${id}`;
      return NextResponse.json({success:true});
    }
    if(action==='category.delete') {
      const id=Number(body.id);
      if(!Number.isSafeInteger(id)||id<1) return NextResponse.json({error:'Nieprawidłowa kategoria.'},{status:400});
      await sql`DELETE FROM categories WHERE id=${id}`;
      return NextResponse.json({success:true});
    }
    if(action==='recipe.delete') {
      const id=Number(body.id);
      if(!Number.isSafeInteger(id)||id<1) return NextResponse.json({error:'Nieprawidłowy przepis.'},{status:400});
      await sql`DELETE FROM recipes WHERE id=${id}`;
      return NextResponse.json({success:true});
    }
    if(action==='recipe.publish') {
      const id=Number(body.id);
      if(!Number.isSafeInteger(id)||id<1) return NextResponse.json({error:'Nieprawidłowy przepis.'},{status:400});
      await sql`UPDATE recipes SET published=${body.published===true} WHERE id=${id}`;
      return NextResponse.json({success:true});
    }
    if(action==='branding.icon'||action==='branding.logo') {
      const image=safeImage(body.image);
      if(!image) return NextResponse.json({error:'Wybierz obraz.'},{status:400});
      const key=action==='branding.logo'?'logo':'app_icon';
      await sql`INSERT INTO site_settings(key,value,updated_at) VALUES(${key},${image},NOW())
        ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=NOW()`;
      return NextResponse.json({success:true});
    }
    if(action==='recipe.create'||action==='recipe.update') {
      const data=(body.recipe&&typeof body.recipe==='object'?body.recipe:{}) as Record<string,unknown>;
      const title=text(data.title,180),description=text(data.description,3000),ingredients=text(data.ingredients,12000);
      const rawSteps=Array.isArray(data.steps)?data.steps.slice(0,30):[];
      const steps=rawSteps.map(entry=>{
        if(typeof entry==='string') return {id:null as number|null,description:text(entry,3000),image:null as string|null};
        const item=entry&&typeof entry==='object'?entry as Record<string,unknown>:{};
        const id=Number(item.id);
        return {
          id:Number.isSafeInteger(id)&&id>0?id:null,
          description:text(item.description,3000),
          image:safeImage(item.image)
        };
      }).filter(step=>step.description);
      if(!title||!ingredients||!steps.length) {
        return NextResponse.json({error:'Tytuł, składniki i co najmniej jeden etap przygotowania są wymagane.'},{status:400});
      }
      const image=safeImage(data.image),categories=categoryIds(data.category_ids);
      const imagePayloadSize=(image?.length??0)+steps.reduce((sum,step)=>sum+(step.image?.length??0),0);
      if(imagePayloadSize>4_200_000) {
        return NextResponse.json({error:'Łączny rozmiar zdjęć w przepisie jest za duży. Zmniejsz zdjęcia lub zapisz je osobno.'},{status:413});
      }
      const prep=numberOrNull(data.prep_minutes),cook=numberOrNull(data.cook_minutes),servings=numberOrNull(data.servings,0.5);
      const difficultyValue=text(data.difficulty,20);
      const difficulty=['easy','medium','hard'].includes(difficultyValue)?difficultyValue:null;
      let recipeId:number;
      let oldStepImages=new Map<number,string|null>();
      if(action==='recipe.create') {
        const rows=await sql`INSERT INTO recipes(title,description,ingredients,steps,category_id,published,image_data,prep_minutes,cook_minutes,servings,difficulty)
          VALUES(${title},${description},${ingredients},${steps.map(step=>step.description).join('\n')},${categories[0]??null},FALSE,${image},${prep},${cook},${servings},${difficulty}) RETURNING id`;
        recipeId=Number(rows[0].id);
      } else {
        recipeId=Number(body.id);
        if(!Number.isSafeInteger(recipeId)||recipeId<1) return NextResponse.json({error:'Nieprawidłowy przepis.'},{status:400});
        const found=await sql`SELECT id FROM recipes WHERE id=${recipeId} LIMIT 1`;
        if(!found.length) return NextResponse.json({error:'Nie znaleziono przepisu.'},{status:404});
        const previous=await sql`SELECT id,image_data FROM recipe_steps WHERE recipe_id=${recipeId}`;
        oldStepImages=new Map<number,string|null>(previous.map(row=>[Number(row.id),row.image_data?String(row.image_data):null] as [number,string|null]));
        await sql`UPDATE recipes SET title=${title},description=${description},ingredients=${ingredients},steps=${steps.map(step=>step.description).join('\n')},
          category_id=${categories[0]??null},image_data=COALESCE(${image},image_data),prep_minutes=${prep},cook_minutes=${cook},servings=${servings},difficulty=${difficulty}
          WHERE id=${recipeId}`;
        await sql`DELETE FROM recipe_categories WHERE recipe_id=${recipeId}`;
      }
      for(const categoryId of categories) {
        await sql`INSERT INTO recipe_categories(recipe_id,category_id) VALUES(${recipeId},${categoryId}) ON CONFLICT DO NOTHING`;
      }
      await sql`DELETE FROM recipe_steps WHERE recipe_id=${recipeId}`;
      for(let index=0;index<steps.length;index++) {
        const step=steps[index];
        const imageData=step.image??(step.id?oldStepImages.get(step.id):null)??null;
        await sql`INSERT INTO recipe_steps(recipe_id,step_number,description,image_data)
          VALUES(${recipeId},${index+1},${step.description},${imageData})`;
      }
      return NextResponse.json({success:true,id:recipeId});
    }
    return NextResponse.json({error:'Nieznana operacja.'},{status:400});
  } catch(error) {
    console.error('CookForever native admin POST:',error);
    return NextResponse.json({error:error instanceof Error?error.message:'Operacja nie powiodła się.'},{status:400});
  }
}
