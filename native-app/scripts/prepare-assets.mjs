import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root=process.cwd();
const assets=path.join(root,"assets");
await fs.mkdir(assets,{recursive:true});
let iconBuffer;
try {
  const response=await fetch("https://cookforever-pl.vercel.app/api/site-assets",{cache:"no-store"});
  if(response.ok) {
    const settings=await response.json();
    if(typeof settings.appIcon==="string") {
      if(settings.appIcon.startsWith("data:image/")) {
        iconBuffer=Buffer.from(settings.appIcon.split(",",2)[1],"base64");
      } else {
        const imageResponse=await fetch(settings.appIcon);
        if(imageResponse.ok) iconBuffer=Buffer.from(await imageResponse.arrayBuffer());
      }
    }
  }
} catch(error) {
  console.warn("Could not download the current CookForever icon; using bundled fallback.",error);
}
if(!iconBuffer) iconBuffer=await fs.readFile(path.join(assets,"default-icon.svg"));
await sharp(iconBuffer).resize(1024,1024,{fit:"contain",background:{r:70,g:106,b:78,alpha:1}}).png().toFile(path.join(assets,"icon.png"));
await sharp(iconBuffer).resize(512,512,{fit:"contain",background:{r:247,g:248,b:243,alpha:1}}).png().toFile(path.join(assets,"adaptive-icon.png"));
await sharp(iconBuffer).resize(512,512,{fit:"contain",background:{r:247,g:248,b:243,alpha:1}}).png().toFile(path.join(assets,"splash.png"));
console.log("CookForever mobile icons prepared from the live admin-selected brand asset.");
