import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, Alert, BackHandler, FlatList, Image, KeyboardAvoidingView, Platform,
  Pressable, RefreshControl, SafeAreaView, ScrollView, StatusBar, StyleSheet,
  Text, TextInput, View
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';
import { authClient } from './lib/auth-client';
import { homeTranslations, languageOptions, recipeDetailTranslations, type LanguageCode } from './lib/i18n';

const API = 'https://cookforever-pl.vercel.app';
type Screen = 'home' | 'categories' | 'account' | 'detail' | 'login' | 'register' | 'admin' | 'languages';
type Recipe = {
  id:number; title:string; description:string; ingredients:string; steps?:string|{step_number:number;description:string;image?:string|null;image_data?:string|null}[];
  image?:string|null; image_data?:string|null; has_image?:boolean; category?:string|null; category_names?:string[];
  prep_minutes:number|null; cook_minutes:number|null; servings:number|null; difficulty:string|null;
  published?:boolean; categories?:{id:number;name:string}[];
  steps_data?:{id?:number;step_number:number;description:string;image_data?:string|null}[];
};
type Category = {id:number;name:string;recipe_count?:number};
type AdminData = {recipes:Recipe[];categories:Category[];appIcon?:string|null;logo?:string|null};
type RecipeStepForm = {id?:number;description:string;image:string|null;existingImage?:string|null};
type RecipeForm = {
  title:string; description:string; ingredients:string; prep_minutes:string;
  cook_minutes:string; servings:string; difficulty:string; category_ids:number[];
  steps:RecipeStepForm[]; image:string|null;
};
const blankForm:RecipeForm = {
  title:'',description:'',ingredients:'',prep_minutes:'',cook_minutes:'',
  servings:'',difficulty:'',category_ids:[],steps:[{description:'',image:null}],image:null
};

async function api(path:string, body?:unknown) {
  const cookie = await authClient.getCookie();
  const response = await fetch(API + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      Accept:'application/json',
      ...(body === undefined ? {} : {'Content-Type':'application/json'}),
      ...(cookie ? {Cookie:cookie} : {})
    },
    credentials:'omit',
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const result = await response.json().catch(()=>({error:'Nie udało się odczytać odpowiedzi serwera.'}));
  if (!response.ok) throw new Error(result.error || result.message || 'Wystąpił błąd połączenia.');
  return result;
}

function formatDifficulty(value:string|null|undefined) {
  if(value==='easy') return 'Łatwy';
  if(value==='medium') return 'Średni';
  if(value==='hard') return 'Trudny';
  return '';
}
function imageOf(item:Recipe) { return item.image || item.image_data || null; }

function PrimaryButton({title,onPress,disabled=false,secondary=false}:{
  title:string;onPress:()=>void;disabled?:boolean;secondary?:boolean
}) {
  return <Pressable onPress={onPress} disabled={disabled} style={({pressed})=>[
    styles.button, secondary && styles.secondaryButton, disabled && styles.buttonDisabled,
    pressed && !disabled && styles.pressed
  ]}>
    <Text style={[styles.buttonText,secondary&&styles.secondaryButtonText]}>{title}</Text>
  </Pressable>;
}

function Field({label,value,onChangeText,placeholder,multiline=false,keyboardType='default',secureTextEntry=false}:{
  label:string;value:string;onChangeText:(v:string)=>void;placeholder?:string;
  multiline?:boolean;keyboardType?:'default'|'email-address'|'numeric';secureTextEntry?:boolean
}) {
  return <View style={styles.field}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder}
      placeholderTextColor="#9AA49A" style={[styles.input,multiline&&styles.textarea]}
      multiline={multiline} textAlignVertical={multiline?'top':'center'}
      keyboardType={keyboardType} secureTextEntry={secureTextEntry}
      autoCapitalize={keyboardType==='email-address'?'none':'sentences'} />
  </View>;
}

export default function App() {
  const {data:session,isPending:sessionPending} = authClient.useSession();
  const [screen,setScreen] = useState<Screen>('home');
  const [language,setLanguage] = useState<LanguageCode>('pl');
  const [languageReturnScreen,setLanguageReturnScreen] = useState<Screen>('home');
  const t = homeTranslations[language];
  const detailT = recipeDetailTranslations[language];
  const [recipes,setRecipes] = useState<Recipe[]>([]);
  const [categories,setCategories] = useState<Category[]>([]);
  const [loading,setLoading] = useState(true);
  const [refreshing,setRefreshing] = useState(false);
  const [error,setError] = useState('');
  const [search,setSearch] = useState('');
  const [categoryFilter,setCategoryFilter] = useState<number|null>(null);
  const [selectedRecipe,setSelectedRecipe] = useState<Recipe|null>(null);
  const [checkedIngredients,setCheckedIngredients] = useState<number[]>([]);
  const [authEmail,setAuthEmail] = useState('');
  const [authPassword,setAuthPassword] = useState('');
  const [authName,setAuthName] = useState('');
  const [authError,setAuthError] = useState('');
  const [authBusy,setAuthBusy] = useState(false);

  const isAdmin = session?.user?.email?.toLowerCase()==='bartoszekyt79@gmail.com'
    && (session.user as typeof session.user & {role?:string}).role==='admin';

  const loadPublic = useCallback(async (quiet=false) => {
    if(!quiet) setLoading(true);
    setError('');
    try {
      const [recipeResult,categoryResult,brandingResult] = await Promise.all([
        fetch(API+'/api/recipes',{headers:{Accept:'application/json'},cache:'no-store'}).then(r=>r.json()),
        fetch(API+'/api/categories',{headers:{Accept:'application/json'},cache:'no-store'}).then(r=>r.json()),
        fetch(API+'/api/site-assets',{headers:{Accept:'application/json'},cache:'no-store'}).then(r=>r.json()).catch(()=>({}))
      ]);
      if(recipeResult.error) throw new Error(recipeResult.error);
      setRecipes(Array.isArray(recipeResult.recipes)?recipeResult.recipes:[]);
      setCategories(Array.isArray(categoryResult.categories)?categoryResult.categories:[]);
      setAppLogo(typeof brandingResult.logo==='string'&&brandingResult.logo.startsWith('data:image/')?brandingResult.logo:null);
      setAppIcon(typeof brandingResult.appIcon==='string'&&brandingResult.appIcon.startsWith('data:image/')?brandingResult.appIcon:null);
    } catch(e) {
      setError(e instanceof Error?e.message:'Nie udało się pobrać przepisów.');
    } finally {setLoading(false);setRefreshing(false);}
  },[]);

  useEffect(()=>{void loadPublic();},[loadPublic]);
  useEffect(()=>{
    let mounted=true;
    SecureStore.getItemAsync('cookforever-language').then(value=>{
      if(mounted && languageOptions.some(item=>item.code===value)) setLanguage(value as LanguageCode);
    }).catch(()=>{});
    return ()=>{mounted=false;};
  },[]);
  const changeLanguage = async (value:LanguageCode) => {
    setLanguage(value);
    try { await SecureStore.setItemAsync('cookforever-language',value); }
    catch { Alert.alert('Język','Nie udało się zapisać ustawienia języka.'); }
  };
  const openLanguagePicker = () => { setLanguageReturnScreen(screen); setScreen('languages'); };
  useEffect(()=>{
    const subscription=BackHandler.addEventListener('hardwareBackPress',()=>{
      if(screen==='admin'){setScreen('account');return true;}
      if(screen==='languages'){setScreen(languageReturnScreen);return true;}
      if(screen==='detail'){setScreen('home');return true;}
      if(screen==='login'||screen==='register'){setScreen('account');return true;}
      if(screen==='categories'||screen==='account'){setScreen('home');return true;}
      return false;
    });
    return ()=>subscription.remove();
  },[screen,languageReturnScreen]);
  useEffect(()=>{if(screen==='admin'&&isAdmin) void loadAdmin();},[screen,isAdmin]);

  const loadAdmin = async () => {
    try {
      const data:AdminData = await api('/api/native/admin');
      setCategories(data.categories||[]);
      setAdminRecipes(data.recipes||[]);
      setAppIcon(data.appIcon||null);
      setAppLogo(data.logo||null);
    } catch(e) {
      Alert.alert('Panel administratora',e instanceof Error?e.message:'Nie udało się pobrać danych.');
      setScreen('account');
    }
  };

  const visibleRecipes = useMemo(()=>recipes.filter(item=>{
    const term=search.trim().toLowerCase();
    const matchesText=!term || (item.title+' '+item.description+' '+(item.category||'')).toLowerCase().includes(term);
    const categoryName=categories.find(c=>c.id===categoryFilter)?.name;
    const matchesCategory=!categoryFilter || (item.category||'').split(',').map(s=>s.trim()).includes(categoryName||'');
    return matchesText&&matchesCategory;
  }),[recipes,search,categoryFilter,categories]);

  const openRecipe = async (item:Recipe) => {
    setSelectedRecipe(item);
    setCheckedIngredients([]);
    setScreen('detail');
    try {
      const data=await fetch(API+'/api/recipes/'+item.id,{cache:'no-store'}).then(r=>r.json());
      if(data.recipe) setSelectedRecipe(data.recipe);
    } catch { /* The list card remains available while offline. */ }
  };

  const submitAuth = async () => {
    setAuthBusy(true);setAuthError('');
    try {
      const result = screen==='register'
        ? await authClient.signUp.email({name:authName.trim(),email:authEmail.trim(),password:authPassword})
        : await authClient.signIn.email({email:authEmail.trim(),password:authPassword});
      if(result.error) throw new Error(result.error.message||'Nie udało się uwierzytelnić konta.');
      setAuthPassword('');
      setScreen('account');
      await loadPublic(true);
    } catch(e) {
      setAuthError(e instanceof Error?e.message:'Nie udało się wykonać operacji.');
    } finally {setAuthBusy(false);}
  };

  const signOut = async () => {
    try {await authClient.signOut();setScreen('home');}
    catch(e){Alert.alert('Wylogowanie',e instanceof Error?e.message:'Nie udało się wylogować.');}
  };

  // Administrator workspace state
  const [adminRecipes,setAdminRecipes] = useState<Recipe[]>([]);
  const [adminTab,setAdminTab] = useState<'overview'|'recipes'|'categories'|'settings'>('overview');
  const [editingRecipeId,setEditingRecipeId] = useState<number|null>(null);
  const [showRecipeForm,setShowRecipeForm] = useState(false);
  const [recipeForm,setRecipeForm] = useState<RecipeForm>(blankForm);
  const [adminBusy,setAdminBusy] = useState(false);
  const [categoryName,setCategoryName] = useState('');
  const [renamingCategoryId,setRenamingCategoryId] = useState<number|null>(null);
  const [renameValue,setRenameValue] = useState('');
  const [appIcon,setAppIcon] = useState<string|null>(null);
  const [appLogo,setAppLogo] = useState<string|null>(null);

  const setForm = (key:keyof RecipeForm,value:any) => setRecipeForm(current=>({...current,[key]:value}));
  const pickImage = async ():Promise<string|null> => {
    const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();
    if(!permission.granted){Alert.alert('Dostęp do zdjęć','Zezwól aplikacji na dostęp do zdjęć, aby wybrać grafikę.');return null;}
    const result=await ImagePicker.launchImageLibraryAsync({
      mediaTypes:['images'],allowsEditing:false,quality:0.82,base64:true
    });
    if(result.canceled||!result.assets[0]?.base64) return null;
    const asset=result.assets[0];
    const mime=asset.mimeType||'image/jpeg';
    return 'data:'+mime+';base64,'+asset.base64;
  };

  const startNewRecipe = () => {
    setEditingRecipeId(null);
    setShowRecipeForm(true);
    setRecipeForm({...blankForm,steps:[{description:'',image:null}]});
    setAdminTab('recipes');
  };
  const startEditRecipe = (item:Recipe) => {
    setEditingRecipeId(item.id);
    setShowRecipeForm(true);
    const itemSteps=(item.steps_data||[]).map(s=>({id:s.id,description:s.description,image:null,existingImage:s.image_data||null}));
    const legacy=itemSteps.length?itemSteps:String(item.steps||'').split(/\r?\n/).filter(Boolean).map(description=>({description,image:null}));
    setRecipeForm({
      title:item.title,description:item.description||'',ingredients:item.ingredients||'',
      prep_minutes:item.prep_minutes==null?'':String(item.prep_minutes),
      cook_minutes:item.cook_minutes==null?'':String(item.cook_minutes),
      servings:item.servings==null?'':String(item.servings),difficulty:item.difficulty||'',
      category_ids:(item.categories||[]).map(c=>c.id),
      steps:legacy.length?legacy:[{description:'',image:null}],image:null
    });
    setAdminTab('recipes');
  };
  const saveRecipe = async () => {
    if(!recipeForm.title.trim()||!recipeForm.ingredients.trim()||!recipeForm.steps.some(s=>s.description.trim())){
      Alert.alert('Uzupełnij formularz','Tytuł, składniki i co najmniej jeden etap przygotowania są wymagane.');return;
    }
    setAdminBusy(true);
    try {
      await api('/api/native/admin',{
        action:editingRecipeId?'recipe.update':'recipe.create',
        id:editingRecipeId,
        recipe:{
          ...recipeForm,title:recipeForm.title.trim(),description:recipeForm.description.trim(),
          ingredients:recipeForm.ingredients.trim(),steps:recipeForm.steps.filter(s=>s.description.trim()).map(s=>({id:s.id,description:s.description.trim(),image:s.image}))
        }
      });
      setRecipeForm(blankForm);setEditingRecipeId(null);setShowRecipeForm(false);
      await loadAdmin();await loadPublic(true);
      Alert.alert('Zapisano','Przepis został zapisany w bazie CookForever.');
    } catch(e){Alert.alert('Nie udało się zapisać',e instanceof Error?e.message:'Spróbuj ponownie.');}
    finally{setAdminBusy(false);}
  };
  const adminAction = async (action:string,payload:Record<string,unknown>) => {
    setAdminBusy(true);
    try {await api('/api/native/admin',{action,...payload});await loadAdmin();await loadPublic(true);}
    catch(e){Alert.alert('Operacja nie powiodła się',e instanceof Error?e.message:'Spróbuj ponownie.');}
    finally{setAdminBusy(false);}
  };
  const saveCategory = async () => {
    if(!categoryName.trim()) return;
    await adminAction('category.create',{name:categoryName.trim()});
    setCategoryName('');
  };
  const saveRename = async () => {
    if(!renamingCategoryId||!renameValue.trim()) return;
    await adminAction('category.rename',{id:renamingCategoryId,name:renameValue.trim()});
    setRenamingCategoryId(null);setRenameValue('');
  };
  const saveAppLogo = async () => {
    if(!appLogo){Alert.alert('Brak grafiki','Najpierw wybierz plik logo.');return;}
    await adminAction('branding.logo',{image:appLogo});
    Alert.alert('Zapisano logo','Logo zostało zapisane w ustawieniach CookForever.');
  };
  const saveAppIcon = async () => {
    if(!appIcon){Alert.alert('Brak grafiki','Najpierw wybierz kwadratowy obraz ikony.');return;}
    await adminAction('branding.icon',{image:appIcon});
    Alert.alert('Zapisano ikonę','Nowa grafika została zapisana. Do zmiany ikony na ekranie telefonu wymagane jest nowe wydanie APK.');
  };

  const screenTitle = screen==='home'?t.explore:screen==='categories'?t.categories:screen==='account'?t.account:
    screen==='detail'?detailT.recipe:screen==='login'?t.login:screen==='register'?t.register:screen==='languages'?t.selectLanguage:t.admin;

  const renderRecipeCard = ({item}:{item:Recipe}) => (
    <Pressable onPress={()=>void openRecipe(item)} style={({pressed})=>[styles.recipeCard,pressed&&styles.cardPressed]}>
      {imageOf(item)?<Image source={{uri:imageOf(item)!}} style={styles.recipeImage}/>:<View style={[styles.recipeImage,styles.recipePlaceholder]}><Text style={styles.recipeEmoji}>🥘</Text></View>}
      <View style={styles.recipeCardBody}>
        <Text style={styles.recipeCategory} numberOfLines={1}>{item.category||'COOKFOREVER'}</Text>
        <Text style={styles.recipeTitle} numberOfLines={2}>{item.title}</Text>
        {item.description?<Text style={styles.recipeDescription} numberOfLines={2}>{item.description}</Text>:null}
        <View style={styles.recipeMeta}><Text style={styles.metaText}>{item.prep_minutes!=null?'◷ '+item.prep_minutes+' min':'CookForever'}</Text><Text style={styles.openText}>Otwórz ›</Text></View>
      </View>
    </Pressable>
  );

  const renderHome = () => <ScrollView style={styles.flex} contentContainerStyle={{paddingBottom:26}}> 
    <View style={styles.hero}>
      <View style={styles.heroTop}><Text style={styles.eyebrow}>{t.eyebrow}</Text><Text style={styles.heroBadge}>🥦</Text></View>
      <Text style={styles.heroTitle}>{t.title}</Text>
      <Text style={styles.heroCopy}>{t.intro}</Text>
      <View style={styles.searchBox}><Text style={styles.searchIcon}>⌕</Text><TextInput value={search} onChangeText={setSearch} placeholder={t.search} placeholderTextColor="#A0AAA1" style={styles.searchInput}/></View>
    </View>
    <View style={styles.sectionHeading}><View><Text style={styles.sectionTitle}>{t.categories}</Text><Text style={styles.sectionSub}>{t.about}</Text></View><Pressable onPress={()=>setScreen('categories')}><Text style={styles.seeAll}>Wszystkie ›</Text></Pressable></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
      <Pressable onPress={()=>setCategoryFilter(null)} style={[styles.chip,!categoryFilter&&styles.chipActive]}><Text style={[styles.chipText,!categoryFilter&&styles.chipTextActive]}>{t.all}</Text></Pressable>
      {categories.map(c=><Pressable key={c.id} onPress={()=>setCategoryFilter(categoryFilter===c.id?null:c.id)} style={[styles.chip,categoryFilter===c.id&&styles.chipActive]}><Text style={[styles.chipText,categoryFilter===c.id&&styles.chipTextActive]}>{c.name}</Text></Pressable>)}
    </ScrollView>
    <View style={styles.sectionHeading}><View><Text style={styles.sectionTitle}>{t.explore}</Text><Text style={styles.sectionSub}>{visibleRecipes.length} {t.all.toLowerCase()}</Text></View><Pressable onPress={()=>void loadPublic(true)}><Text style={styles.seeAll}>Odśwież ↻</Text></Pressable></View>
    {loading?<View style={styles.centerLoading}><ActivityIndicator size="large" color="#258344"/><Text style={styles.muted}>Ładowanie przepisów…</Text></View>:error?<View style={styles.emptyCard}><Text style={styles.emptyTitle}>Nie udało się połączyć</Text><Text style={styles.muted}>{error}</Text><PrimaryButton title="Spróbuj ponownie" onPress={()=>void loadPublic()}/></View>:visibleRecipes.length===0?
      <View style={styles.emptyCard}><Text style={styles.emptyEmoji}>🍲</Text><Text style={styles.emptyTitle}>{search?t.noResults:t.empty}</Text><Text style={styles.muted}>{search?t.noResults:t.emptyText}</Text></View>:
      <View style={styles.recipeList}>{visibleRecipes.map((item,index)=>index%2===0?<View key={'recipe-row-'+index} style={styles.recipeColumns}>{renderRecipeCard({item})}{visibleRecipes[index+1]?renderRecipeCard({item:visibleRecipes[index+1]}):<View style={{flex:1}}/>}</View>:null)}</View>}
  </ScrollView>;

  const renderCategories = () => <ScrollView style={styles.flex} contentContainerStyle={{paddingBottom:26}}>
    <View style={styles.pageIntro}><Text style={styles.eyebrow}>PORZĄDKUJ SMAKI</Text><Text style={styles.pageTitle}>{t.categories}</Text><Text style={styles.pageCopy}>{t.about}</Text></View>
    {categories.length===0?<View style={styles.emptyCard}><Text style={styles.emptyEmoji}>🗂️</Text><Text style={styles.emptyTitle}>Brak kategorii</Text><Text style={styles.muted}>Kategorie pojawią się tutaj po dodaniu przepisów.</Text></View>:
      <View style={styles.categoryGrid}>{categories.map(c=><Pressable key={c.id} onPress={()=>{setCategoryFilter(c.id);setScreen('home');}} style={({pressed})=>[styles.categoryCard,pressed&&styles.cardPressed]}><View style={styles.categoryIcon}><Text style={styles.categoryEmoji}>🍃</Text></View><Text style={styles.categoryTitle}>{c.name}</Text><Text style={styles.muted}>{c.recipe_count??recipes.filter(r=>(r.category||'').split(', ').includes(c.name)).length} {t.recipeCount}</Text><Text style={styles.categoryArrow}>{t.explore} ›</Text></Pressable>)}</View>}
  </ScrollView>;

  const renderAccount = () => <View style={styles.flex}>
    <View style={styles.accountHero}><View style={styles.accountAvatar}><Text style={styles.accountAvatarText}>{session?.user?.name?.slice(0,1).toUpperCase()||'C'}</Text></View><Text style={styles.eyebrow}>COOKFOREVER</Text><Text style={styles.pageTitle}>{session?.user?'Witaj ponownie':t.register}</Text><Text style={styles.pageCopy}>{session?.user?session.user.email:t.intro}</Text></View>
    {sessionPending?<ActivityIndicator color="#258344" style={{margin:24}}/>:session?.user?<View style={styles.accountActions}>
      <View style={styles.infoCard}><Text style={styles.infoLabel}>ZALOGOWANE KONTO</Text><Text style={styles.infoValue}>{session.user.name}</Text><Text style={styles.muted}>{session.user.email}</Text></View>
      {isAdmin?<PrimaryButton title={t.admin} onPress={()=>{setAdminTab('overview');setScreen('admin');}}/>:null}
      <PrimaryButton title={t.logout} secondary onPress={()=>void signOut()}/>
      <PrimaryButton title={t.selectLanguage+': '+languageOptions.find(item=>item.code===language)?.native} secondary onPress={openLanguagePicker}/>
    </View>:<View style={styles.accountActions}><PrimaryButton title={t.login} onPress={()=>{setAuthError('');setScreen('login');}}/><PrimaryButton title={t.register} secondary onPress={()=>{setAuthError('');setScreen('register');}}/><PrimaryButton title={t.selectLanguage+': '+languageOptions.find(item=>item.code===language)?.native} secondary onPress={openLanguagePicker}/></View>}
  </View>;

  const renderAuth = () => <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS==='ios'?'padding':undefined}>
    <View style={styles.authCard}>
      <View style={styles.logoMark}><Text style={styles.logoEmoji}>🥦</Text></View>
      <Text style={styles.eyebrow}>COOKFOREVER</Text>
      <Text style={styles.pageTitle}>{screen==='login'?t.login:t.register}</Text>
      <Text style={styles.pageCopy}>{t.intro}</Text>
      {screen==='register'?<Field label="Twoja nazwa" value={authName} onChangeText={setAuthName} placeholder="Jak mamy się do Ciebie zwracać?"/>:null}
      <Field label="Adres e-mail" value={authEmail} onChangeText={setAuthEmail} placeholder="nazwa@email.com" keyboardType="email-address"/>
      <Field label="Hasło" value={authPassword} onChangeText={setAuthPassword} placeholder="Minimum 8 znaków" secureTextEntry/>
      {authError?<Text style={styles.errorText}>{authError}</Text>:null}
      <PrimaryButton title={authBusy?'Proszę czekać…':screen==='login'?t.login:t.register} onPress={()=>void submitAuth()} disabled={authBusy||!authEmail.trim()||authPassword.length<8||(screen==='register'&&!authName.trim())}/>
      <PrimaryButton title="Wróć" secondary onPress={()=>setScreen('account')}/>
      <Pressable onPress={()=>setScreen(screen==='login'?'register':'login')}><Text style={styles.authSwitch}>{screen==='login'?t.register:t.login}</Text></Pressable>
    </View>
  </KeyboardAvoidingView>;

  const renderDetail = () => {
    if(!selectedRecipe) return <View style={styles.emptyCard}><Text>Nie znaleziono przepisu.</Text></View>;
    const ingredients=String(selectedRecipe.ingredients||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    const steps=selectedRecipe.steps_data?.length?selectedRecipe.steps_data:Array.isArray(selectedRecipe.steps)?selectedRecipe.steps:String(selectedRecipe.steps||'').split(/\r?\n/).filter(Boolean).map((description,index)=>({step_number:index+1,description,image_data:null}));
    return <ScrollView style={styles.flex} contentContainerStyle={styles.detailContent}>
      {imageOf(selectedRecipe)?<Image source={{uri:imageOf(selectedRecipe)!}} style={styles.detailImage}/>:<View style={[styles.detailImage,styles.recipePlaceholder]}><Text style={styles.detailEmoji}>🍲</Text></View>}
      <View style={styles.detailHeader}><Text style={styles.eyebrow}>COOKFOREVER / {detailT.recipe}</Text><Text style={styles.detailTitle}>{selectedRecipe.title}</Text>{selectedRecipe.description?<Text style={styles.pageCopy}>{selectedRecipe.description}</Text>:null}
        <View style={styles.detailMeta}><Text style={styles.metaPill}>◷ {selectedRecipe.prep_minutes??'—'} {detailT.prepTime}</Text><Text style={styles.metaPill}>♨ {selectedRecipe.cook_minutes??'—'} {detailT.cookTime}</Text>{selectedRecipe.servings!=null?<Text style={styles.metaPill}>♧ {selectedRecipe.servings} {detailT.servings}</Text>:null}{selectedRecipe.difficulty?<Text style={styles.metaPill}>{selectedRecipe.difficulty==='easy'?detailT.easy:selectedRecipe.difficulty==='medium'?detailT.medium:detailT.hard}</Text>:null}</View>
      </View>
      <View style={styles.detailSection}><Text style={styles.detailSectionTitle}>{detailT.ingredients}</Text><Text style={styles.muted}>Zaznaczaj składniki w trakcie przygotowań.</Text>
        {ingredients.map((name,index)=><Pressable key={index} onPress={()=>setCheckedIngredients(current=>current.includes(index)?current.filter(x=>x!==index):[...current,index])} style={styles.ingredientRow}><View style={[styles.ingredientCheck,checkedIngredients.includes(index)&&styles.ingredientChecked]}>{checkedIngredients.includes(index)?<Text style={styles.checkMark}>✓</Text>:null}</View><Text style={[styles.ingredientText,checkedIngredients.includes(index)&&styles.ingredientDone]}>{name}</Text></Pressable>)}
      </View>
      <View style={styles.detailSection}><Text style={styles.detailSectionTitle}>{detailT.preparation}</Text>
        {steps.map((step,index)=><View key={index} style={styles.stepRow}><View style={styles.stepNumber}><Text style={styles.stepNumberText}>{String(index+1).padStart(2,'0')}</Text></View><View style={styles.stepBody}><Text style={styles.stepTitle}>{detailT.stage} {index+1}</Text><Text style={styles.stepDescription}>{step.description}</Text>{(step.image_data||step.image)?<Image source={{uri:(step.image_data||step.image)!}} style={styles.stepImage}/>:null}</View></View>)}
      </View>
    </ScrollView>;
  };

  const renderLanguages = () => <ScrollView style={styles.flex} contentContainerStyle={styles.languageList}>
    <View style={styles.pageIntro}><Text style={styles.eyebrow}>COOKFOREVER</Text><Text style={styles.pageTitle}>{t.selectLanguage}</Text><Text style={styles.pageCopy}>Wybierz język interfejsu aplikacji.</Text></View>
    {languageOptions.map(item=><Pressable key={item.code} onPress={async()=>{await changeLanguage(item.code);setScreen(languageReturnScreen);}} style={[styles.languageOption,language===item.code&&styles.languageOptionActive]}><View style={styles.languageOptionText}><Text style={styles.languageNative}>{item.native}</Text><Text style={styles.muted}>{item.label}</Text></View><Text style={styles.languageCode}>{item.code.toUpperCase()}</Text>{language===item.code?<Text style={styles.languageCheck}>✓</Text>:null}</Pressable>)}
  </ScrollView>;

  const renderAdmin = () => {
    if(!isAdmin) return <View style={styles.emptyCard}><Text style={styles.emptyTitle}>Brak dostępu</Text><Text style={styles.muted}>Ta część aplikacji jest dostępna wyłącznie dla administratora.</Text></View>;
    const published=adminRecipes.filter(r=>r.published).length;
    return <View style={styles.flex}>
      <View style={styles.adminHeader}><View><Text style={styles.eyebrow}>COOKFOREVER / ADMIN</Text><Text style={styles.adminTitle}>Panel zarządzania</Text><Text style={styles.muted}>{session?.user?.email}</Text></View><Pressable onPress={()=>setScreen('account')}><Text style={styles.seeAll}>Zamknij ✕</Text></Pressable></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.adminTabs}>
        {([['overview','Pulpit'],['recipes','Przepisy'],['categories','Kategorie'],['settings','Ustawienia']] as const).map(([key,label])=><Pressable key={key} onPress={()=>{setAdminTab(key);if(key!=='recipes'){setEditingRecipeId(null);setRecipeForm(blankForm);setShowRecipeForm(false);}}} style={[styles.adminTab,adminTab===key&&styles.adminTabActive]}><Text style={[styles.adminTabText,adminTab===key&&styles.adminTabTextActive]}>{label}</Text></Pressable>)}
      </ScrollView>
      <ScrollView style={styles.flex} contentContainerStyle={styles.adminBody}>
        {adminTab==='overview'?<>
          <Text style={styles.adminSectionTitle}>Witaj w panelu</Text><Text style={styles.pageCopy}>Zarządzaj przepisami i kategoriami w tej samej bazie, z której korzystają użytkownicy aplikacji.</Text>
          <View style={styles.statsRow}><View style={styles.statBox}><Text style={styles.statNumber}>{adminRecipes.length}</Text><Text style={styles.muted}>Przepisy</Text></View><View style={styles.statBox}><Text style={styles.statNumber}>{published}</Text><Text style={styles.muted}>Opublikowane</Text></View><View style={styles.statBox}><Text style={styles.statNumber}>{categories.length}</Text><Text style={styles.muted}>Kategorie</Text></View></View>
          <PrimaryButton title="＋ Dodaj nowy przepis" onPress={startNewRecipe}/>
          <PrimaryButton title="Zarządzaj przepisami" secondary onPress={()=>setAdminTab('recipes')}/>
        </>:null}
        {adminTab==='recipes'?<>
          {showRecipeForm?<>
            <Text style={styles.adminSectionTitle}>{editingRecipeId?'Edytuj przepis':'Nowy przepis'}</Text>
            <Field label="Tytuł przepisu *" value={recipeForm.title} onChangeText={v=>setForm('title',v)} placeholder="Np. Domowe pierogi"/>
            <Field label="Krótki opis" value={recipeForm.description} onChangeText={v=>setForm('description',v)} placeholder="Co wyróżnia to danie?" multiline/>
            <Field label="Składniki *" value={recipeForm.ingredients} onChangeText={v=>setForm('ingredients',v)} placeholder={'300 g mąki\n2 jajka\n150 ml mleka'} multiline/>
            <Text style={styles.fieldLabel}>Zdjęcie główne</Text><Text style={styles.muted}>Dotychczasowe zdjęcie pozostanie bez zmian, jeśli nie wybierzesz nowego.</Text>
            {recipeForm.image?<Image source={{uri:recipeForm.image}} style={styles.adminImagePreview}/>:null}
            <PrimaryButton title="Wybierz zdjęcie" secondary onPress={async()=>{const image=await pickImage();if(image)setForm('image',image);}}/>
            <View style={styles.formGrid}>
              <View style={styles.formHalf}><Field label="Przygotowanie (min)" value={recipeForm.prep_minutes} onChangeText={v=>setForm('prep_minutes',v)} keyboardType="numeric"/></View>
              <View style={styles.formHalf}><Field label="Gotowanie (min)" value={recipeForm.cook_minutes} onChangeText={v=>setForm('cook_minutes',v)} keyboardType="numeric"/></View>
              <View style={styles.formHalf}><Field label="Porcje" value={recipeForm.servings} onChangeText={v=>setForm('servings',v)} keyboardType="numeric"/></View>
              <View style={styles.formHalf}><Field label="Trudność: easy / medium / hard" value={recipeForm.difficulty} onChangeText={v=>setForm('difficulty',v)} placeholder="easy"/></View>
            </View>
            <Text style={styles.fieldLabel}>Kategorie</Text>
            <View style={styles.wrapRow}>{categories.map(c=><Pressable key={c.id} onPress={()=>setForm('category_ids',recipeForm.category_ids.includes(c.id)?recipeForm.category_ids.filter(id=>id!==c.id):[...recipeForm.category_ids,c.id])} style={[styles.chip,recipeForm.category_ids.includes(c.id)&&styles.chipActive]}><Text style={[styles.chipText,recipeForm.category_ids.includes(c.id)&&styles.chipTextActive]}>{c.name}</Text></Pressable>)}</View>
            <Text style={styles.fieldLabel}>Etapy przygotowania</Text>
            {recipeForm.steps.map((step,index)=><View key={index} style={styles.stepForm}><Text style={styles.stepFormNumber}>{String(index+1).padStart(2,'0')}</Text><View style={styles.flex}><TextInput multiline value={step.description} onChangeText={v=>setForm('steps',recipeForm.steps.map((s,i)=>i===index?{...s,description:v}:s))} placeholder={'Opis etapu '+(index+1)} placeholderTextColor="#9AA49A" style={[styles.input,styles.textarea]}/>{(step.image||step.existingImage)?<Image source={{uri:(step.image||step.existingImage)!}} style={styles.adminImagePreview}/>:null}<PrimaryButton title={step.image||step.existingImage?'Zmień zdjęcie etapu':'Dodaj zdjęcie etapu'} secondary onPress={async()=>{const image=await pickImage();if(image)setForm('steps',recipeForm.steps.map((s,i)=>i===index?{...s,image,existingImage:null}:s));}}/></View>{recipeForm.steps.length>1?<Pressable onPress={()=>setForm('steps',recipeForm.steps.filter((_,i)=>i!==index))}><Text style={styles.removeText}>Usuń</Text></Pressable>:null}</View>)}
            <PrimaryButton title="＋ Dodaj etap" secondary onPress={()=>setForm('steps',[...recipeForm.steps,{description:'',image:null}])}/>
            <PrimaryButton title={adminBusy?'Zapisywanie…':'Zapisz przepis'} onPress={()=>void saveRecipe()} disabled={adminBusy}/>
            <PrimaryButton title="Anuluj edycję" secondary onPress={()=>{setRecipeForm(blankForm);setEditingRecipeId(null);setShowRecipeForm(false);}}/>
          </>:<>
            <View style={styles.sectionHeading}><View><Text style={styles.adminSectionTitle}>Baza przepisów</Text><Text style={styles.muted}>{adminRecipes.length} pozycji</Text></View><Pressable onPress={startNewRecipe}><Text style={styles.seeAll}>＋ Dodaj</Text></Pressable></View>
            {adminRecipes.map(item=><View key={item.id} style={styles.adminRecipeRow}><View style={styles.flex}><Text style={styles.adminRecipeName}>{item.title}</Text><Text style={styles.muted}>{item.published?'Opublikowany':'Wersja robocza'}</Text></View><Pressable onPress={()=>startEditRecipe(item)}><Text style={styles.actionLink}>Edytuj</Text></Pressable><Pressable onPress={()=>void adminAction('recipe.publish',{id:item.id,published:!item.published})}><Text style={styles.actionLink}>{item.published?'Ukryj':'Publikuj'}</Text></Pressable><Pressable onPress={()=>Alert.alert('Usunąć przepis?',item.title,[{text:'Anuluj',style:'cancel'},{text:'Usuń',style:'destructive',onPress:()=>void adminAction('recipe.delete',{id:item.id})}])}><Text style={styles.removeText}>Usuń</Text></Pressable></View>)}
          </>}
        </>:null}
        {adminTab==='categories'?<>
          <Text style={styles.adminSectionTitle}>Kategorie</Text><Text style={styles.pageCopy}>Twórz i porządkuj kategorie wykorzystywane przy przepisach.</Text>
          <Field label="Nowa kategoria" value={categoryName} onChangeText={setCategoryName} placeholder="Np. Obiady"/>
          <PrimaryButton title="Dodaj kategorię" onPress={()=>void saveCategory()} disabled={!categoryName.trim()||adminBusy}/>
          {categories.map(c=><View key={c.id} style={styles.adminRecipeRow}>{renamingCategoryId===c.id?<View style={styles.flex}><TextInput value={renameValue} onChangeText={setRenameValue} style={styles.input}/><PrimaryButton title="Zapisz nazwę" onPress={()=>void saveRename()}/></View>:<View style={styles.flex}><Text style={styles.adminRecipeName}>{c.name}</Text><Text style={styles.muted}>{c.recipe_count??''}</Text></View>}{renamingCategoryId!==c.id?<Pressable onPress={()=>{setRenamingCategoryId(c.id);setRenameValue(c.name);}}><Text style={styles.actionLink}>Zmień</Text></Pressable>:null}<Pressable onPress={()=>Alert.alert('Usunąć kategorię?',c.name,[{text:'Anuluj',style:'cancel'},{text:'Usuń',style:'destructive',onPress:()=>void adminAction('category.delete',{id:c.id})}])}><Text style={styles.removeText}>Usuń</Text></Pressable></View>)}
        </>:null}
        {adminTab==='settings'?<>
          <Text style={styles.adminSectionTitle}>Ustawienia aplikacji</Text><Text style={styles.pageCopy}>Zarządzaj grafikami marki, które są przechowywane w bazie i wykorzystywane przez aplikację przy kolejnych wydaniach.</Text>
          <Text style={styles.fieldLabel}>Logo CookForever</Text>{appLogo?<Image source={{uri:appLogo}} style={styles.appIconPreview}/>:null}
          <PrimaryButton title="Wybierz logo" secondary onPress={async()=>{const image=await pickImage();if(image)setAppLogo(image);}}/>
          <PrimaryButton title="Zapisz logo" onPress={()=>void saveAppLogo()} disabled={!appLogo||adminBusy}/>
          <View style={styles.dividerLine}/>
          <Text style={styles.fieldLabel}>Ikona aplikacji</Text>{appIcon?<Image source={{uri:appIcon}} style={styles.appIconPreview}/>:null}
          <PrimaryButton title="Wybierz kwadratową ikonę" secondary onPress={async()=>{const image=await pickImage();if(image)setAppIcon(image);}}/>
          <PrimaryButton title="Zapisz ikonę" onPress={()=>void saveAppIcon()} disabled={!appIcon||adminBusy}/>
          <View style={styles.noticeCard}><Text style={styles.noticeTitle}>Ważne</Text><Text style={styles.muted}>Zmiana grafiki w bazie nie zmienia ikony już zainstalowanej aplikacji. Potrzebne jest nowe wydanie APK.</Text></View>
        </>:null}
      </ScrollView>
    </View>;
  };

  const mainTab = screen==='home'||screen==='categories'||screen==='account';
  return <SafeAreaView style={styles.safe}>
    <StatusBar barStyle="dark-content" backgroundColor="#F6F8F2"/>
    <View style={styles.topbar}>
      {screen==='detail'||screen==='login'||screen==='register'||screen==='admin'||screen==='languages'
        ? <Pressable onPress={()=>setScreen(screen==='detail'?'home':screen==='admin'?'account':screen==='languages'?languageReturnScreen:'account')} style={styles.backButton}><Text style={styles.backText}>‹</Text></Pressable>
        : <View style={styles.brandIcon}><Image source={appLogo?{uri:appLogo}:require("./assets/icon.png")} style={{width:42,height:42,borderRadius:14}} resizeMode="cover" /></View>}
      <View style={styles.brandTextWrap}><Text style={styles.brandName}>CookForever</Text><Text style={styles.brandTagline}>{screenTitle}</Text></View>
      {screen==='home'?<Pressable onPress={()=>void loadPublic(true)} style={styles.refreshButton}><Text style={styles.refreshGlyph}>↻</Text></Pressable>:null}
      {screen==='home'||screen==='categories'||screen==='account'||screen==='admin'?<Pressable onPress={openLanguagePicker} style={styles.languageButton}><Text style={styles.languageButtonText}>{language.toUpperCase()}</Text></Pressable>:null}
    </View>
    {screen==='home'?renderHome():screen==='categories'?renderCategories():screen==='account'?renderAccount():
      screen==='detail'?renderDetail():screen==='login'||screen==='register'?renderAuth():screen==='languages'?renderLanguages():renderAdmin()}
    {mainTab?<View style={styles.bottomNav}>
      <Pressable onPress={()=>setScreen('home')} style={styles.navItem}><Text style={[styles.navIcon,screen==='home'&&styles.navActive]}>⌂</Text><Text style={[styles.navLabel,screen==='home'&&styles.navActive]}>{t.explore}</Text></Pressable>
      <Pressable onPress={()=>setScreen('categories')} style={styles.navItem}><Text style={[styles.navIcon,screen==='categories'&&styles.navActive]}>▦</Text><Text style={[styles.navLabel,screen==='categories'&&styles.navActive]}>{t.categories}</Text></Pressable>
      <Pressable onPress={()=>setScreen('account')} style={styles.navItem}><Text style={[styles.navIcon,screen==='account'&&styles.navActive]}>◉</Text><Text style={[styles.navLabel,screen==='account'&&styles.navActive]}>{t.account}</Text></Pressable>
    </View>:null}
  </SafeAreaView>;
}

const styles=StyleSheet.create({
  safe:{flex:1,backgroundColor:'#F6F8F2'},
  flex:{flex:1},
  topbar:{height:68,paddingHorizontal:18,flexDirection:'row',alignItems:'center',backgroundColor:'#FFFFFF',borderBottomWidth:1,borderBottomColor:'#E8EDE5'},
  brandIcon:{width:42,height:42,borderRadius:14,backgroundColor:'#E9F4E8',alignItems:'center',justifyContent:'center',marginRight:11},
  brandEmoji:{fontSize:23},
  brandTextWrap:{flex:1},
  brandName:{fontSize:19,fontWeight:'900',color:'#1B3624',letterSpacing:-.6},
  brandTagline:{fontSize:11,color:'#829083',marginTop:1},
  refreshButton:{width:38,height:38,borderRadius:13,backgroundColor:'#F0F5EF',alignItems:'center',justifyContent:'center'},
  refreshGlyph:{fontSize:23,color:'#287C42'},
  backButton:{width:40,height:42,justifyContent:'center'},
  backText:{fontSize:36,color:'#287C42',lineHeight:39},
  hero:{margin:16,marginBottom:8,padding:21,borderRadius:25,backgroundColor:'#176E39',overflow:'hidden'},
  heroTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  eyebrow:{fontSize:10,fontWeight:'900',letterSpacing:1.55,color:'#7AA482'},
  heroBadge:{fontSize:24},
  heroTitle:{fontSize:30,lineHeight:35,fontWeight:'900',color:'#FFFFFF',letterSpacing:-.9,marginTop:18},
  heroCopy:{fontSize:13,lineHeight:20,color:'#D6EBDD',marginTop:9,maxWidth:260},
  searchBox:{height:48,borderRadius:15,backgroundColor:'#FFFFFF',marginTop:19,flexDirection:'row',alignItems:'center',paddingHorizontal:13},
  searchIcon:{fontSize:25,color:'#718373',marginRight:8},
  searchInput:{flex:1,color:'#23392A',fontSize:13,paddingVertical:8},
  sectionHeading:{paddingHorizontal:18,marginTop:19,marginBottom:11,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  sectionTitle:{fontSize:18,fontWeight:'900',color:'#203B28',letterSpacing:-.3},
  sectionSub:{fontSize:11,color:'#8A968A',marginTop:3},
  seeAll:{fontSize:12,color:'#287A42',fontWeight:'800'},
  chipRow:{paddingHorizontal:16,paddingBottom:3,gap:8},
  chip:{backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E4EAE1',borderRadius:30,paddingHorizontal:14,paddingVertical:9,marginRight:3},
  chipActive:{backgroundColor:'#1E713B',borderColor:'#1E713B'},
  chipText:{fontSize:12,fontWeight:'700',color:'#617162'},
  chipTextActive:{color:'#FFFFFF'},
  recipeList:{paddingHorizontal:14,paddingBottom:20},
  recipeColumns:{flexDirection:'row',gap:10},
  recipeCard:{flex:1,backgroundColor:'#FFFFFF',borderRadius:19,overflow:'hidden',marginBottom:11,borderWidth:1,borderColor:'#E9EEE7'},
  cardPressed:{opacity:.86,transform:[{scale:.985}]},
  recipeImage:{width:'100%',height:125,backgroundColor:'#E6F0E3'},
  recipePlaceholder:{alignItems:'center',justifyContent:'center',backgroundColor:'#E9F3E7'},
  recipeEmoji:{fontSize:42},
  recipeCardBody:{padding:12},
  recipeCategory:{fontSize:9,color:'#428252',fontWeight:'900',letterSpacing:1,marginBottom:5},
  recipeTitle:{fontSize:14,fontWeight:'900',lineHeight:19,color:'#23382A',minHeight:36},
  recipeDescription:{fontSize:10,color:'#819083',lineHeight:15,marginTop:5,minHeight:30},
  recipeMeta:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:10},
  metaText:{fontSize:10,color:'#879487',fontWeight:'700'},
  openText:{fontSize:10,color:'#287A42',fontWeight:'900'},
  centerLoading:{alignItems:'center',padding:35,gap:9},
  muted:{fontSize:12,lineHeight:18,color:'#879487'},
  emptyCard:{margin:18,padding:24,borderRadius:21,backgroundColor:'#FFFFFF',alignItems:'center',gap:9,borderWidth:1,borderColor:'#E7ECE4'},
  emptyEmoji:{fontSize:34},
  emptyTitle:{fontSize:17,fontWeight:'900',color:'#253D2C',textAlign:'center'},
  button:{minHeight:48,paddingHorizontal:17,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:'#247A40',marginTop:9},
  buttonText:{fontSize:13,fontWeight:'900',color:'#FFFFFF'},
  secondaryButton:{backgroundColor:'#EEF4EC',borderWidth:1,borderColor:'#DBE7D9'},
  secondaryButtonText:{color:'#2D7040'},
  buttonDisabled:{opacity:.45},
  pressed:{opacity:.8},
  pageIntro:{padding:22,paddingBottom:13},
  pageTitle:{fontSize:28,fontWeight:'900',color:'#1F3B28',letterSpacing:-.8,marginTop:7},
  pageCopy:{fontSize:13,lineHeight:20,color:'#7C8C7D',marginTop:7},
  categoryGrid:{paddingHorizontal:16,flexDirection:'row',flexWrap:'wrap',gap:11},
  categoryCard:{width:'47.5%',backgroundColor:'#FFFFFF',borderRadius:19,padding:16,borderWidth:1,borderColor:'#E8EDE5',marginBottom:2},
  categoryIcon:{width:39,height:39,borderRadius:13,backgroundColor:'#EAF4E8',alignItems:'center',justifyContent:'center',marginBottom:13},
  categoryEmoji:{fontSize:20},
  categoryTitle:{fontSize:14,fontWeight:'900',color:'#29412F',marginBottom:4},
  categoryArrow:{fontSize:11,fontWeight:'900',color:'#2D8248',marginTop:13},
  accountHero:{alignItems:'center',padding:25,paddingTop:32},
  accountAvatar:{width:75,height:75,borderRadius:26,backgroundColor:'#E0EFDD',alignItems:'center',justifyContent:'center',marginBottom:16},
  accountAvatarText:{fontSize:30,fontWeight:'900',color:'#287A42'},
  accountActions:{paddingHorizontal:19,gap:2},
  infoCard:{backgroundColor:'#FFFFFF',borderRadius:18,padding:18,borderWidth:1,borderColor:'#E7ECE4',marginBottom:12},
  infoLabel:{fontSize:9,fontWeight:'900',letterSpacing:1.4,color:'#8C9A8D',marginBottom:8},
  infoValue:{fontSize:17,fontWeight:'900',color:'#26402D',marginBottom:3},
  authCard:{margin:18,marginTop:24,padding:22,borderRadius:24,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E5ECE2'},
  logoMark:{width:56,height:56,borderRadius:18,backgroundColor:'#EAF3E7',alignItems:'center',justifyContent:'center',marginBottom:18},
  logoEmoji:{fontSize:29},
  field:{marginTop:14},
  fieldLabel:{fontSize:11,fontWeight:'900',color:'#405844',marginBottom:7},
  input:{minHeight:47,borderWidth:1,borderColor:'#E0E8DD',backgroundColor:'#FBFCFA',borderRadius:13,paddingHorizontal:13,paddingVertical:11,color:'#263B2B',fontSize:13},
  textarea:{minHeight:100,paddingTop:12},
  errorText:{color:'#B23A31',fontSize:12,marginTop:10,lineHeight:18},
  authSwitch:{textAlign:'center',fontSize:12,color:'#287A42',fontWeight:'800',marginTop:17},
  detailContent:{paddingBottom:30},
  detailImage:{width:'100%',height:245,backgroundColor:'#E7F1E4'},
  detailEmoji:{fontSize:65},
  detailHeader:{padding:21,paddingBottom:14},
  detailTitle:{fontSize:29,lineHeight:34,color:'#203B28',fontWeight:'900',letterSpacing:-.7,marginTop:9},
  detailMeta:{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:15},
  metaPill:{paddingHorizontal:10,paddingVertical:7,borderRadius:30,backgroundColor:'#EAF3E7',fontSize:10,fontWeight:'800',color:'#47724D',overflow:'hidden'},
  detailSection:{marginHorizontal:16,marginTop:10,padding:18,borderRadius:20,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E7ECE4'},
  detailSectionTitle:{fontSize:19,fontWeight:'900',color:'#23402B',marginBottom:6},
  ingredientRow:{flexDirection:'row',alignItems:'center',paddingVertical:11,borderBottomWidth:1,borderBottomColor:'#F0F3EE'},
  ingredientCheck:{width:22,height:22,borderRadius:8,borderWidth:1.5,borderColor:'#B9C9B7',marginRight:11,alignItems:'center',justifyContent:'center'},
  ingredientChecked:{backgroundColor:'#2C8647',borderColor:'#2C8647'},
  checkMark:{color:'#FFFFFF',fontWeight:'900'},
  ingredientText:{flex:1,fontSize:13,color:'#405343'},
  ingredientDone:{textDecorationLine:'line-through',color:'#9BA69C'},
  stepRow:{flexDirection:'row',marginTop:17,gap:12},
  stepNumber:{width:37,height:37,borderRadius:13,backgroundColor:'#EAF3E7',alignItems:'center',justifyContent:'center'},
  stepNumberText:{fontSize:11,color:'#317546',fontWeight:'900'},
  stepBody:{flex:1},
  stepTitle:{fontSize:12,fontWeight:'900',color:'#2C4932',marginBottom:5},
  stepDescription:{fontSize:13,lineHeight:20,color:'#617163'},
  stepImage:{width:'100%',height:175,borderRadius:14,marginTop:10},
  languageButton:{height:36,minWidth:40,paddingHorizontal:9,borderRadius:12,backgroundColor:'#EEF4EC',alignItems:'center',justifyContent:'center',marginLeft:8},
  languageButtonText:{fontSize:11,fontWeight:'900',color:'#287A42'},
  languageList:{paddingHorizontal:17,paddingBottom:30},
  languageOption:{minHeight:70,paddingHorizontal:16,paddingVertical:13,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E7ECE4',borderRadius:16,marginBottom:9,flexDirection:'row',alignItems:'center',gap:12},
  languageOptionActive:{borderColor:'#2C8647',backgroundColor:'#F3F8F1'},
  languageOptionText:{flex:1},
  languageNative:{fontSize:15,fontWeight:'900',color:'#294330'},
  languageCode:{fontSize:11,fontWeight:'900',color:'#79907B'},
  languageCheck:{fontSize:18,fontWeight:'900',color:'#247A40'},
  dividerLine:{height:1,backgroundColor:'#E6ECE3',marginTop:20,marginBottom:13},
  bottomNav:{height:68,backgroundColor:'#FFFFFF',borderTopWidth:1,borderTopColor:'#E8EDE5',flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingBottom:3},
  navItem:{alignItems:'center',justifyContent:'center',minWidth:80},
  navIcon:{fontSize:22,color:'#9BA79A'},
  navLabel:{fontSize:10,color:'#899588',fontWeight:'700',marginTop:1},
  navActive:{color:'#267A40',fontWeight:'900'},
  adminHeader:{paddingHorizontal:18,paddingTop:16,paddingBottom:12,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  adminTitle:{fontSize:23,fontWeight:'900',color:'#203B28',marginTop:5},
  adminTabs:{paddingHorizontal:15,paddingBottom:10,gap:7},
  adminTab:{paddingHorizontal:15,paddingVertical:9,borderRadius:30,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E1E9DE',marginRight:2},
  adminTabActive:{backgroundColor:'#22763E',borderColor:'#22763E'},
  adminTabText:{fontSize:11,fontWeight:'800',color:'#637363'},
  adminTabTextActive:{color:'#FFFFFF'},
  adminBody:{paddingHorizontal:17,paddingBottom:35},
  adminSectionTitle:{fontSize:20,fontWeight:'900',color:'#294330',marginBottom:8},
  statsRow:{flexDirection:'row',gap:8,marginVertical:17},
  statBox:{flex:1,paddingVertical:16,paddingHorizontal:10,backgroundColor:'#FFFFFF',borderRadius:16,borderWidth:1,borderColor:'#E6ECE3'},
  statNumber:{fontSize:22,fontWeight:'900',color:'#257940',marginBottom:4},
  adminRecipeRow:{flexDirection:'row',alignItems:'center',gap:11,padding:14,borderRadius:15,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E5ECE2',marginTop:9},
  adminRecipeName:{fontSize:13,fontWeight:'900',color:'#304734',marginBottom:4},
  actionLink:{fontSize:11,fontWeight:'900',color:'#287A42'},
  removeText:{fontSize:11,fontWeight:'900',color:'#BB4A40'},
  formGrid:{flexDirection:'row',flexWrap:'wrap',gap:8},
  formHalf:{width:'48%'},
  wrapRow:{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:9,marginBottom:8},
  stepForm:{flexDirection:'row',alignItems:'flex-start',gap:8,marginTop:9},
  stepFormNumber:{width:27,height:27,borderRadius:9,backgroundColor:'#EAF3E7',textAlign:'center',textAlignVertical:'center',color:'#2C7841',fontWeight:'900',overflow:'hidden',paddingTop:5},
  adminImagePreview:{width:'100%',height:160,borderRadius:15,marginTop:9,marginBottom:9},
  appIconPreview:{width:140,height:140,borderRadius:25,alignSelf:'center',marginVertical:18},
  noticeCard:{padding:15,backgroundColor:'#F0F5EE',borderRadius:15,marginTop:17},
  noticeTitle:{fontSize:12,fontWeight:'900',color:'#386743',marginBottom:5}
});
