import React,{useEffect,useMemo,useState} from "react";
import {
 ActivityIndicator,Alert,Image,KeyboardAvoidingView,Linking,Platform,Pressable,SafeAreaView,
 ScrollView,StatusBar,StyleSheet,Text,TextInput,View,RefreshControl
} from "react-native";
import Constants from "expo-constants";
import { authClient } from "./lib/auth-client";

const API="https://cookforever-pl.vercel.app";
type Recipe={id:number;title:string;description:string;image?:string|null;category?:string;prep_minutes:number|null;cook_minutes:number|null;servings:number|null;difficulty:string|null};
type Category={id:number;name:string;recipe_count:number};
type Step={step_number:number;description:string;image?:string|null};
type Detail={id:number;title:string;description:string;image?:string|null;ingredients:string;prep_minutes:number|null;cook_minutes:number|null;servings:number|null;difficulty:string|null;steps:Step[];categories:{id:number;name:string}[]};
type AppRelease={available:boolean;version:string|null;versionCode:number|null;publishedAt:string|null;downloadUrl:string|null};

type Tab="recipes"|"categories"|"account"|"app";
export default function App(){
 const {data:session,isPending:sessionPending}=authClient.useSession();
 const [tab,setTab]=useState<Tab>("recipes");
 const [recipes,setRecipes]=useState<Recipe[]>([]);
 const [categories,setCategories]=useState<Category[]>([]);
 const [assets,setAssets]=useState<{logo:string|null;appIcon:string|null}>({logo:null,appIcon:null});
 const [appRelease,setAppRelease]=useState<AppRelease|null>(null);
 const [selected,setSelected]=useState<Detail|null>(null);
 const [category,setCategory]=useState<string|null>(null);
 const [search,setSearch]=useState("");
 const [loading,setLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const [authMode,setAuthMode]=useState<"login"|"register">("login");
 const [name,setName]=useState("");
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [busy,setBusy]=useState(false);

 async function loadData(){
  try{
   const [r,c,a,release]=await Promise.all([
    fetch(API+"/api/recipes").then(x=>x.json()),
    fetch(API+"/api/categories").then(x=>x.json()),
    fetch(API+"/api/site-assets").then(x=>x.json()),
    fetch(API+"/api/app-download?check=1").then(x=>x.json())
   ]);
   setRecipes(r.recipes??[]);setCategories(c.categories??[]);setAssets({logo:a.logo??null,appIcon:a.appIcon??null});setAppRelease(release);
  }catch{Alert.alert("Brak połączenia","Nie udało się odświeżyć danych. Sprawdź internet i spróbuj ponownie.");}
  finally{setLoading(false);setRefreshing(false);}
 }
 useEffect(()=>{loadData();},[]);
 async function openRecipe(id:number){
  try{const res=await fetch(API+"/api/recipes/"+id);const data=await res.json();if(!res.ok)throw new Error(data.error||"Nie udało się wczytać przepisu.");setSelected(data.recipe); }
  catch(e){Alert.alert("Błąd",e instanceof Error?e.message:"Nie udało się otworzyć przepisu.");}
 }
 async function submitAuth(){
  setBusy(true);
  try{
   const result=authMode==="login"
    ? await authClient.signIn.email({email:email.trim(),password})
    : await authClient.signUp.email({name:name.trim(),email:email.trim(),password});
   if(result.error)throw new Error(result.error.message||"Nie udało się uwierzytelnić.");
   setPassword("");Alert.alert("Gotowe",authMode==="login"?"Zalogowano do CookForever.":"Konto zostało utworzone.");
  }catch(e){Alert.alert("Nie udało się",e instanceof Error?e.message:"Spróbuj ponownie.");}
  finally{setBusy(false);}
 }
 const filtered=useMemo(()=>recipes.filter(r=>(r.title+" "+r.description+" "+(r.category??"")).toLowerCase().includes(search.toLowerCase())&&(!category||r.category===category)),[recipes,search,category]);

 const Header=()=> <View style={styles.header}>
  {assets.logo?<Image source={{uri:assets.logo}} style={styles.logoImage}/>:<View style={styles.logoFallback}><Text style={styles.logoFallbackIcon}>🥦</Text></View>}
  <View style={{flex:1}}><Text style={styles.brand}>CookForever</Text><Text style={styles.brandSub}>Twoja kulinarna przestrzeń</Text></View>
  <Pressable onPress={loadData} style={styles.refreshButton}><Text style={styles.refreshGlyph}>↻</Text></Pressable>
 </View>;
 const Nav=()=> <View style={styles.nav}>
  {([["recipes","Przepisy","⌕"],["categories","Kategorie","▦"],["account","Konto","♙"],["app","Aplikacja","▣"]] as [Tab,string,string][]).map(([id,label,icon])=>
   <Pressable key={id} onPress={()=>{setTab(id);setSelected(null);}} style={[styles.navItem,tab===id&&styles.navItemActive]}><Text style={[styles.navIcon,tab===id&&styles.navTextActive]}>{icon}</Text><Text style={[styles.navLabel,tab===id&&styles.navTextActive]}>{label}</Text></Pressable>)}
 </View>;
 const RecipeCard=({item}:{item:Recipe})=><Pressable style={styles.recipeCard} onPress={()=>openRecipe(item.id)}>
  {item.image?<Image source={{uri:item.image}} style={styles.recipeImage}/>:<View style={styles.recipeImageFallback}><Text style={{fontSize:34}}>🥘</Text></View>}
  <View style={styles.recipeInfo}>{!!item.category&&<Text style={styles.eyebrow}>{item.category.toUpperCase()}</Text>}<Text style={styles.recipeTitle}>{item.title}</Text>{!!item.description&&<Text style={styles.recipeDescription} numberOfLines={2}>{item.description}</Text>}
   <View style={styles.recipeMeta}>{item.prep_minutes!==null&&<Text style={styles.metaText}>◷ {item.prep_minutes} min</Text>}{item.servings!==null&&<Text style={styles.metaText}>♧ {item.servings} por.</Text>}</View>
  </View><Text style={styles.cardArrow}>›</Text>
 </Pressable>;

 const RecipeDetail=({item}:{item:Detail})=><ScrollView style={styles.content} contentContainerStyle={{paddingBottom:30}}>
  <Pressable onPress={()=>setSelected(null)} style={styles.back}><Text style={styles.backText}>‹  Wszystkie przepisy</Text></Pressable>
  {item.image&&<Image source={{uri:item.image}} style={styles.detailImage}/>}
  <Text style={styles.eyebrow}>{item.categories.map(c=>c.name).join("  •  ").toUpperCase()}</Text>
  <Text style={styles.detailTitle}>{item.title}</Text>{!!item.description&&<Text style={styles.detailDescription}>{item.description}</Text>}
  <View style={styles.detailMeta}>{item.prep_minutes!==null&&<Text style={styles.metaText}>Przygotowanie {item.prep_minutes} min</Text>}{item.cook_minutes!==null&&<Text style={styles.metaText}>Gotowanie {item.cook_minutes} min</Text>}{item.servings!==null&&<Text style={styles.metaText}>{item.servings} porcji</Text>}</View>
  <Text style={styles.sectionTitle}>Składniki</Text>
  {item.ingredients.split(/\r?\n/).filter(Boolean).map((line,i)=><Text key={i} style={styles.ingredient}>•  {line.trim()}</Text>)}
  <Text style={styles.sectionTitle}>Przygotowanie</Text>
  {item.steps.map((step,i)=><View key={step.step_number} style={styles.step}><View style={styles.stepNo}><Text style={styles.stepNoText}>{String(i+1).padStart(2,"0")}</Text></View><View style={{flex:1}}><Text style={styles.stepHeading}>Etap {i+1}</Text><Text style={styles.stepText}>{step.description}</Text>{step.image&&<Image source={{uri:step.image}} style={styles.stepImage}/>}</View></View>)}
 </ScrollView>;

 return <SafeAreaView style={styles.safe}>
  <StatusBar barStyle="dark-content" backgroundColor="#F7F8F3"/>
  <Header/>
  {selected?<RecipeDetail item={selected}/>:<ScrollView style={styles.content} contentContainerStyle={{paddingBottom:28}} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{setRefreshing(true);loadData();}}/>}>
   {tab==="recipes"&&<View><View style={styles.pageHead}><Text style={styles.eyebrow}>ODKRYWAJ SMAKI</Text><Text style={styles.pageTitle}>Przepisy</Text><Text style={styles.muted}>Wybierz coś pysznego na dziś.</Text></View>
    <TextInput value={search} onChangeText={setSearch} placeholder="Szukaj dania lub składnika…" placeholderTextColor="#9AA396" style={styles.search}/>
    {loading?<ActivityIndicator color="#466A4E" style={{marginTop:30}}/>:filtered.length?filtered.map(item=><RecipeCard key={item.id} item={item}/>):<View style={styles.empty}><Text style={{fontSize:34}}>🍲</Text><Text style={styles.emptyTitle}>{search?"Brak wyników":"Baza czeka na przepisy"}</Text><Text style={styles.muted}>Nowe przepisy dodane na stronie będą pojawiały się tutaj automatycznie.</Text></View>}
   </View>}
   {tab==="categories"&&<View><View style={styles.pageHead}><Text style={styles.eyebrow}>PORZĄDKUJ I ODKRYWAJ</Text><Text style={styles.pageTitle}>Kategorie</Text></View>{categories.length?categories.map(c=><Pressable style={styles.categoryRow} key={c.id} onPress={()=>{setCategory(category===c.name?null:c.name);setTab("recipes");}}><Text style={styles.categoryName}>{c.name}</Text><Text style={styles.metaText}>{c.recipe_count} przepisów</Text><Text style={styles.cardArrow}>›</Text></Pressable>):<View style={styles.empty}><Text style={styles.emptyTitle}>Brak kategorii</Text><Text style={styles.muted}>Kategorie dodane przez administratora pojawią się tutaj.</Text></View>}</View>}
   {tab==="account"&&<View><View style={styles.pageHead}><Text style={styles.eyebrow}>TWOJE KONTO</Text><Text style={styles.pageTitle}>{session?.user?"Witaj ponownie":"Zaloguj się"}</Text><Text style={styles.muted}>{session?.user?.email??"Korzystaj z konta CookForever na stronie i w aplikacji."}</Text></View>
    {session?.user?<Pressable style={styles.primaryButton} onPress={async()=>{await authClient.signOut();}}><Text style={styles.primaryButtonText}>Wyloguj się</Text></Pressable>:<View style={styles.formCard}>
     <View style={styles.authSwitcher}><Pressable onPress={()=>setAuthMode("login")} style={[styles.authSwitch,authMode==="login"&&styles.authSwitchActive]}><Text style={styles.authSwitchText}>Logowanie</Text></Pressable><Pressable onPress={()=>setAuthMode("register")} style={[styles.authSwitch,authMode==="register"&&styles.authSwitchActive]}><Text style={styles.authSwitchText}>Rejestracja</Text></Pressable></View>
     {authMode==="register"&&<TextInput value={name} onChangeText={setName} placeholder="Twoja nazwa" placeholderTextColor="#9AA396" style={styles.field}/>}
     <TextInput value={email} onChangeText={setEmail} placeholder="Adres e-mail" autoCapitalize="none" keyboardType="email-address" placeholderTextColor="#9AA396" style={styles.field}/>
     <TextInput value={password} onChangeText={setPassword} placeholder="Hasło (min. 8 znaków)" secureTextEntry placeholderTextColor="#9AA396" style={styles.field}/>
     <Pressable disabled={busy} onPress={submitAuth} style={styles.primaryButton}><Text style={styles.primaryButtonText}>{busy?"Proszę czekać…":authMode==="login"?"Zaloguj się":"Utwórz konto"}</Text></Pressable>
    </View>}
   </View>}
   {tab==="app"&&<View style={styles.appPanel}><View style={styles.appIconLarge}>{assets.appIcon?<Image source={{uri:assets.appIcon}} style={styles.appIconImage}/>:<Text style={{fontSize:42}}>🥦</Text>}</View><Text style={styles.eyebrow}>NATYWNA APLIKACJA</Text><Text style={styles.appTitle}>CookForever 🥦</Text><Text style={styles.muted}>Oddzielna aplikacja Android z natywnymi ekranami. Korzysta z tego samego konta, bazy przepisów i kategorii co strona. Nowa treść synchronizuje się po odświeżeniu.</Text><View style={styles.appBadge}><Text style={styles.appBadgeText}>ANDROID • APK • REACT NATIVE</Text></View>{appRelease?.available&&appRelease.versionCode&&(appRelease.versionCode>(Constants.expoConfig?.android?.versionCode??1))?<><Text style={styles.appUpdateNotice}>Dostępna nowa wersja aplikacji ({appRelease.version}).</Text><Pressable style={styles.primaryButton} onPress={()=>Linking.openURL(API+"/api/app-download")}><Text style={styles.primaryButtonText}>Pobierz aktualizację</Text></Pressable></>:appRelease?.available?<Text style={styles.appUpdateNotice}>Masz aktualną wersję aplikacji.</Text>:<Text style={styles.muted}>Pierwszy podpisany instalator nie został jeszcze opublikowany.</Text>}</View>}
  </ScrollView>}
  <Nav/>
 </SafeAreaView>;
}

const styles=StyleSheet.create({
 safe:{flex:1,backgroundColor:"#F7F8F3"},
 header:{height:74,backgroundColor:"#FFFFFF",paddingHorizontal:18,borderBottomWidth:1,borderBottomColor:"#E9EDE5",flexDirection:"row",alignItems:"center",gap:12},
 logoImage:{width:43,height:43,borderRadius:12,borderWidth:1,borderColor:"#E9EDE5"},
 logoFallback:{width:43,height:43,borderRadius:12,backgroundColor:"#EAF1E7",alignItems:"center",justifyContent:"center"},
 logoFallbackIcon:{fontSize:22},brand:{fontSize:19,fontWeight:"800",letterSpacing:-.6,color:"#27382B"},brandSub:{fontSize:9,color:"#8D9788",marginTop:3},
 refreshButton:{width:37,height:37,borderRadius:11,backgroundColor:"#F1F5EF",alignItems:"center",justifyContent:"center"},refreshGlyph:{fontSize:22,color:"#466A4E"},
 content:{flex:1},pageHead:{paddingHorizontal:19,paddingTop:25,paddingBottom:15},eyebrow:{fontSize:9,letterSpacing:1.6,fontWeight:"800",color:"#74906E"},pageTitle:{fontSize:32,fontWeight:"800",letterSpacing:-1,color:"#293B2D",marginTop:7},muted:{fontSize:12,color:"#879184",lineHeight:19,marginTop:7},
 search:{height:46,marginHorizontal:18,marginBottom:15,borderWidth:1,borderColor:"#E3E9DF",borderRadius:12,paddingHorizontal:14,backgroundColor:"#fff",fontSize:12,color:"#334334"},
 recipeCard:{marginHorizontal:17,marginBottom:13,backgroundColor:"#fff",borderRadius:15,borderWidth:1,borderColor:"#E8EDE5",overflow:"hidden",flexDirection:"row",minHeight:122,alignItems:"center"},
 recipeImage:{width:112,height:122},recipeImageFallback:{width:112,height:122,backgroundColor:"#EDF3E9",alignItems:"center",justifyContent:"center"},recipeInfo:{flex:1,padding:13},recipeTitle:{fontSize:15,fontWeight:"750",color:"#304333",marginTop:4},recipeDescription:{fontSize:10,color:"#8B9588",lineHeight:15,marginTop:5},recipeMeta:{flexDirection:"row",gap:12,marginTop:9},metaText:{fontSize:9,color:"#748270"},cardArrow:{fontSize:28,color:"#7B9276",paddingHorizontal:12},
 empty:{alignItems:"center",paddingHorizontal:30,paddingVertical:55},emptyTitle:{fontSize:17,fontWeight:"700",color:"#425440",marginTop:12,textAlign:"center"},
 categoryRow:{marginHorizontal:18,marginBottom:10,padding:17,borderRadius:13,borderWidth:1,borderColor:"#E7ECE4",backgroundColor:"#fff",flexDirection:"row",alignItems:"center"},categoryName:{flex:1,fontSize:13,fontWeight:"700",color:"#41533F"},
 detailImage:{width:"100%",height:230,resizeMode:"cover"},back:{padding:17},backText:{fontSize:12,color:"#557650",fontWeight:"700"},detailTitle:{fontSize:30,fontWeight:"800",letterSpacing:-.8,color:"#293B2D",paddingHorizontal:19,marginTop:8},detailDescription:{fontSize:12,lineHeight:19,color:"#7F8A7B",paddingHorizontal:19,marginTop:8},detailMeta:{flexDirection:"row",flexWrap:"wrap",gap:10,padding:18},sectionTitle:{fontSize:20,fontWeight:"800",color:"#354A36",marginHorizontal:19,marginTop:22,marginBottom:10},ingredient:{fontSize:12,color:"#61705F",paddingHorizontal:21,paddingVertical:7},
 step:{flexDirection:"row",gap:12,marginHorizontal:18,paddingVertical:17,borderTopWidth:1,borderTopColor:"#E9EDE6"},stepNo:{width:37,height:37,borderRadius:11,backgroundColor:"#EAF1E7",alignItems:"center",justifyContent:"center"},stepNoText:{fontSize:12,fontWeight:"800",color:"#587B54"},stepHeading:{fontSize:14,fontWeight:"700",color:"#41533F"},stepText:{fontSize:11,lineHeight:18,color:"#73806F",marginTop:7},stepImage:{height:180,width:"100%",borderRadius:12,marginTop:12},
 formCard:{margin:18,padding:16,backgroundColor:"#fff",borderRadius:15,borderWidth:1,borderColor:"#E7ECE4"},authSwitcher:{flexDirection:"row",gap:8,marginBottom:14},authSwitch:{flex:1,padding:10,borderRadius:9,backgroundColor:"#F3F6F0",alignItems:"center"},authSwitchActive:{backgroundColor:"#E5EFDF"},authSwitchText:{fontSize:11,fontWeight:"700",color:"#4F684A"},field:{height:45,borderWidth:1,borderColor:"#E2E9DE",borderRadius:10,paddingHorizontal:12,marginBottom:10,fontSize:12,color:"#304333"},primaryButton:{height:46,borderRadius:11,backgroundColor:"#466A4E",alignItems:"center",justifyContent:"center",paddingHorizontal:15,marginTop:5},primaryButtonText:{fontSize:12,fontWeight:"800",color:"#fff"},
 appPanel:{alignItems:"center",padding:28,margin:18,backgroundColor:"#fff",borderRadius:18,borderWidth:1,borderColor:"#E7ECE4"},appIconLarge:{width:96,height:96,borderRadius:25,backgroundColor:"#EAF1E7",alignItems:"center",justifyContent:"center",marginBottom:19},appIconImage:{width:96,height:96,borderRadius:25},appTitle:{fontSize:29,fontWeight:"800",color:"#293B2D",marginTop:9,marginBottom:12},appBadge:{marginTop:18,marginBottom:10,paddingVertical:9,paddingHorizontal:13,backgroundColor:"#EEF4E9",borderRadius:20},appBadgeText:{fontSize:9,fontWeight:"800",letterSpacing:1,color:"#53734E"},appUpdateNotice:{fontSize:11,fontWeight:"700",color:"#527451",textAlign:"center",lineHeight:18,marginTop:16,marginBottom:8},
 nav:{height:72,flexDirection:"row",backgroundColor:"#fff",borderTopWidth:1,borderTopColor:"#E8EDE5",paddingHorizontal:5,paddingBottom:Platform.OS==="android"?3:7},navItem:{flex:1,alignItems:"center",justifyContent:"center",gap:3,borderRadius:10,margin:4},navItemActive:{backgroundColor:"#EEF4E9"},navIcon:{fontSize:19,color:"#8D9989"},navLabel:{fontSize:9,color:"#7F8B7B",fontWeight:"700"},navTextActive:{color:"#466A4E"}
});
