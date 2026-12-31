const fs = require('node:fs/promises');
const path = require('node:path');
const {render, escapeXML} = require('./draw.cjs');
const {detect,select}=require('./stack.cjs');
const owner = 'SlytherinMiffy';
const root = path.resolve(__dirname, '..');
const palette = ['#56e0db','#88aeff','#b8a1ff','#f69ec9','#ffb099','#ffe4a8'];

async function github(endpoint) {
  const headers = {Accept:'application/vnd.github+json', 'User-Agent':'SlytherinMiffy-language-chart'};
  if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
  const res = await fetch('https://api.github.com' + endpoint, {headers, signal:AbortSignal.timeout(20000)});
  if (!res.ok) throw Error('GitHub API '+res.status+' at '+endpoint);
  return res.json();
}

async function collect(get=github) {
  const totals = new Map(), seen = new Set(), projects = [];
  for (let page=1; ;page++) {
    const repos = await get('/users/'+owner+'/repos?type=owner&sort=full_name&per_page=100&page='+page);
    if (!Array.isArray(repos)) throw Error('Expected a repository list');
    for (const r of repos) {
      if (r.private || r.visibility!=='public' || r.fork || r.owner.login!==owner ||
          r.name.toLowerCase()===owner.toLowerCase() || seen.has(r.id)) continue;
      seen.add(r.id);
      const base='/repos/'+owner+'/'+encodeURIComponent(r.name);
      const bytes = await get(base+'/languages');
      const found=await detect(r,bytes,endpoint=>get(base+endpoint));
      projects.push({found,pushed:r.pushed_at});
      console.log(r.name,Array.from(found).join(', '));
      for (const [lang,n] of Object.entries(bytes)) {
        if (!Number.isSafeInteger(n) || n<0) throw Error('Invalid language total');
        if (n) totals.set(lang,(totals.get(lang)||0)+n);
      }
    }
    if (repos.length<100) break;
  }
  console.log('Public projects:',seen.size);
  return {totals,stack:select(projects)};
}

function summarize(totals) {
  const entries = [...totals].sort(([a,v],[b,w])=>w-v || a.localeCompare(b,'en'));
  const sum = entries.reduce((s,[,n])=>s+n,0);
  if (!sum) throw Error('No language data. Keeping the previous chart.');
  if (entries.length>6) {
    const rest = entries.splice(5);
    entries.push(['Other',rest.reduce((s,[,n])=>s+n,0)]);
  }
  // Allocate 1000 tenths of a percent by largest remainder.
  const rows = entries.map(([name,n],i)=>({name,t:Math.floor(1000*n/sum),r:(1000*n)%sum,i}));
  const missing = 1000 - rows.reduce((s,row)=>s+row.t,0);
  for (const row of [...rows].sort((a,b)=>b.r-a.r).slice(0,missing)) row.t++;
  return rows.map(({name,t,i})=>[name,t/10,palette[i]]);
}

async function update({totals,stack}) {
  const data = summarize(totals);
  const file = path.join(root,'README.md');
  const old = await fs.readFile(file,'utf8');
  const marker = /公開リポジトリのコード量の割合は[^"\n]+。(?=">)/g;
  if (old.match(marker)?.length!==1) throw Error('Missing language description');
  const description = data.map(([k,v])=>escapeXML(k)+' '+(v?v.toFixed(1):'&lt;0.1')+'%').join('、');
  const tech = '技術スタックは'+stack.map(([,label])=>escapeXML(label)).join('、')+'。';
  console.log(tech);
  const techMarker=/技術スタックは[^"。\n]+。/g;
  if(old.match(techMarker)?.length!==1) throw Error('Missing stack description');
  const next = old.replace(techMarker,()=>tech).replace(marker,()=> '公開リポジトリのコード量の割合は'+description+'。');
  const wide = render(data,stack,false), mobile = render(data,stack,true);
  await fs.writeFile(path.join(root,'assets','wide.svg'),wide);
  await fs.writeFile(path.join(root,'assets','mobile.svg'),mobile);
  if (old!==next) await fs.writeFile(file,next);
  console.log(description);
}
if (require.main===module) collect().then(update).catch(err=>{console.error(err.message);process.exitCode=1});
module.exports = {collect,summarize,update};
