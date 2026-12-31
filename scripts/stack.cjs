// Recognize a curated set of technologies. Never execute project code.
const labels = {
  typescript:'TypeScript', react:'React', nextdotjs:'Next.js', tailwindcss:'Tailwind CSS',
  python:'Python', fastapi:'FastAPI', firebase:'Firebase', clerk:'Clerk', expo:'Expo',
  vuedotjs:'Vue', nuxt:'Nuxt', svelte:'Svelte', angular:'Angular', astro:'Astro',
  flutter:'Flutter', django:'Django', flask:'Flask', express:'Express', nestjs:'NestJS',
  prisma:'Prisma', supabase:'Supabase', springboot:'Spring Boot', laravel:'Laravel',
  rubyonrails:'Rails', dotnet:'.NET', rust:'Rust', go:'Go', kotlin:'Kotlin', swift:'Swift',
  cplusplus:'C++', dart:'Dart', php:'PHP', ruby:'Ruby', pytorch:'PyTorch',
  tensorflow:'TensorFlow', deno:'Deno', docker:'Docker', vite:'Vite', javascript:'JavaScript'
};
const order = Object.keys(labels);
const npm = new Map(Object.entries({
  react:'react', next:'nextdotjs', tailwindcss:'tailwindcss', firebase:'firebase',
  'firebase-admin':'firebase', expo:'expo', vue:'vuedotjs', nuxt:'nuxt', svelte:'svelte',
  '@angular/core':'angular', astro:'astro', express:'express', '@nestjs/core':'nestjs',
  '@prisma/client':'prisma', '@supabase/supabase-js':'supabase', vite:'vite'
}));
const python = new Map(Object.entries({
  fastapi:'fastapi', django:'django', flask:'flask', torch:'pytorch', tensorflow:'tensorflow'
}));
const languages = new Map(['typescript','python','rust','go','kotlin','swift','cplusplus',
  'dart','php','ruby','javascript'].map(id=>[labels[id],id]));
const colors=['#78caff','#66e5f3','#f3f2ff','#66dbdc','#acbcff','#5fe1c9','#ffb7a6','#e7deff'];

async function detect(repo, bytes, get) {
  const found = new Set();
  if (!Object.values(bytes).some(Boolean)) return found;
  // Ignore incidental source files. JS beside TS is a fallback choice.
  const total = Object.values(bytes).reduce((a,b)=>a+b,0);
  for(const [lang,n] of Object.entries(bytes)){
    if (languages.has(lang) && n >= total*.05 && !(lang==='JavaScript' && bytes.TypeScript))
      found.add(languages.get(lang));
  }
  const tree = await get('/git/trees/'+encodeURIComponent(repo.default_branch)+'?recursive=1');
  if (tree.truncated || !Array.isArray(tree.tree)) throw Error('Incomplete tree: '+repo.name);
  const files = tree.tree.filter(f=>f.type==='blob' && f.mode!=='120000' &&
    !/(^|\/)(node_modules|vendor|dist|build|coverage|\.venv|venv|\.next|__pycache__|fixtures|third_party)(\/|$)/i.test(f.path));
  const sources = files.filter(f=>/(^|\/)(package\.json|requirements[^/]*\.txt|pyproject\.toml|pubspec\.yaml|composer\.json|Gemfile|pom\.xml|build\.gradle(?:\.kts)?|[^/]+\.csproj)$/i.test(f.path));
  const entrypoints=files.filter(f=>/(^|\/)(main|app|api|server|manage|wsgi|asgi)\.py$/i.test(f.path));
  if(files.some(f=>/(^|\/)Dockerfile$/.test(f.path))) found.add('docker');
  if(files.some(f=>/(^|\/)deno\.jsonc?$/.test(f.path))) found.add('deno');
  const seen = new Set();
  for(const file of [...sources,...entrypoints]){
    if (file.size>524288 || seen.has(file.sha)) continue;
    if (seen.size>=32) throw Error('Too many manifests: '+repo.name);
    seen.add(file.sha);
    const blob=await get('/git/blobs/'+file.sha);
    if (blob.encoding!=='base64') throw Error('Unexpected GitHub blob encoding');
    const src=Buffer.from(blob.content,'base64').toString('utf8').replace(/^\uFEFF/,'');
    const name=file.path.split('/').pop();
    if(name==='package.json'){
      const pkg=JSON.parse(src);
      for (const dep of Object.keys({...pkg.dependencies,...pkg.devDependencies})){
        if(npm.has(dep)) found.add(npm.get(dep));
        if(dep.startsWith('@clerk/')) found.add('clerk');
      }
    } else if(name.endsWith('.py')){
      for(const [,lib] of src.matchAll(/^\s*(?:from|import)\s+(\w+)\b/gm))
        if(python.has(lib)) found.add(python.get(lib));
    } else if(/\.txt$|\.toml$/.test(name)){
      for(const [,lib] of src.replace(/#.*$/gm,'').matchAll(/(?:^|["'])\s*(fastapi|flask|django|torch|tensorflow)(?=[\s"'=><~!;\[]|$)/gmi))
        found.add(python.get(lib.toLowerCase()));
    } else if(name==='pubspec.yaml' && /sdk:\s*flutter/.test(src)) found.add('flutter');
    else if(name==='composer.json' && src.includes('"laravel/framework"')) found.add('laravel');
    else if(name==='Gemfile' && /gem\s+['"]rails['"]/.test(src)) found.add('rubyonrails');
    else if(name.endsWith('.csproj') && src.includes('Microsoft.NET.Sdk')) found.add('dotnet');
    else if(/pom\.xml|build\.gradle/.test(name) && src.includes('org.springframework.boot')) found.add('springboot');
  }
  return found;
}

function select(projects) {
  const scores=new Map();
  for(const {found,pushed} of projects){
    for(const id of found){
      if(!Object.hasOwn(labels,id)) continue;
      const item=scores.get(id) || {id,count:0,last:0};
      item.count++;
      item.last=Math.max(item.last,Date.parse(pushed)||0);
      scores.set(id,item);
    }
  }
  const pos=id=>order.indexOf(id);
  const selected=[...scores.values()].sort((a,b)=>b.count-a.count || b.last-a.last ||
      pos(a.id)-pos(b.id)).slice(0,8).sort((a,b)=>pos(a.id)-pos(b.id));
  if(!selected.length) throw Error('No supported technologies detected');
  return selected.map(({id},i)=>[id,labels[id],colors[i]]);
}
module.exports={detect,select,labels};
