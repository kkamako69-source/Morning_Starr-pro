import { S3Client } from "bun";

const s3 = new S3Client({
  accessKeyId: Bun.env.AUSTINE_S3_ACCESS_KEY_ID,
  secretAccessKey: Bun.env.AUSTINE_S3_SECRET_ACCESS_KEY,
  bucket: Bun.env.AUSTINE_S3_BUCKET,
  endpoint: Bun.env.AUSTINE_S3_ENDPOINT,
  region: Bun.env.AUSTINE_S3_REGION || "auto"
});

const FEEDS = [
  {name:"TikTok Newsroom", url:"https://newsroom.tiktok.com/en-us/rss", trust:1.0},
  {name:"YouTube Blog", url:"https://blog.youtube/feeds/posts/default", trust:1.0},
  {name:"Meta Newsroom", url:"https://about.fb.com/news/feed/", trust:1.0},
  {name:"Google News / AI creators", url:"https://news.google.com/rss/search?q=AI%20creators%20music%20fashion&hl=fr&gl=FR&ceid=FR:fr", trust:0.8},
  {name:"Google News / Africa culture", url:"https://news.google.com/rss/search?q=Afrique%20Congo%20culture%20musique%20mode&hl=fr&gl=FR&ceid=FR:fr", trust:0.8},
  {name:"Reddit / Streetwear", url:"https://www.reddit.com/r/streetwear/.rss", trust:0.6},
  {name:"Reddit / HipHopHeads", url:"https://www.reddit.com/r/hiphopheads/.rss", trust:0.6},
  {name:"Reddit / TikTok", url:"https://www.reddit.com/r/TikTok/.rss", trust:0.6}
];

const topics = [
  "art","music","fashion","AI","creator economy","TikTok","Instagram","YouTube",
  "public opinion","culture","Congo","Africa","controversy","streetwear","rap",
  "originality","community","search","microdrama"
];

const RESEARCH_RESOURCES = [
  {name:"TikTok Creator Search Insights",type:"in-app",url:"https://newsroom.tiktok.com/creator-search-insights",use:"search demand + content gaps"},
  {name:"YouTube Shorts Search & Discovery",type:"official",url:"https://support.google.com/youtube/answer/11914225",use:"appeal + retention + discovery"},
  {name:"YouTube Recommendation Performance",type:"official",url:"https://support.google.com/youtube/answer/16559650",use:"appeal + engagement + satisfaction"},
  {name:"Meta Original Content",type:"official",url:"https://about.fb.com/news/2026/03/rewarding-original-creators-on-facebook/",use:"originality + anti-duplication"},
  {name:"Instagram Creativity / Trials",type:"official",url:"https://about.fb.com/news/2025/06/inspiring-creativity-that-brings-people-together/",use:"experiments + creative formats"},
  {name:"Google News RSS",type:"feed",url:"https://news.google.com/",use:"fresh public conversation"},
  {name:"Reddit",type:"community",url:"https://www.reddit.com/",use:"opinions + niche communities"}
];

const FORMAT_LIBRARY = [
  {id:"STARR_DEBATE",name:"STARR DEBATE",fit:["DEBATE","CULTURE","AI","MUSIC","FASHION"],hook:"Une question simple. Deux camps. Aucun milieu.",structure:["provocation","argument","vote"],duration:"30-45s"},
  {id:"3X15_CINEMA",name:"3×15 CINEMA",fit:["FASHION","MUSIC","VIDEO"],hook:"3 plans. 1 idée. 45 secondes pour créer une signature.",structure:["hook","evolution","payoff"],duration:"45s"},
  {id:"AUSTINE_TEST",name:"AUSTINE TEST",fit:["AI","CREATOR","VIDEO"],hook:"On donne la même idée à deux traitements. Lequel gagne ?",structure:["version-A","version-B","verdict"],duration:"30-45s"},
  {id:"ONE_OBJECT_3_IDENTITIES",name:"1 OBJET / 3 IDENTITÉS",fit:["FASHION","CULTURE"],hook:"Le même objet. Trois personnalités.",structure:["minimal","street","premium"],duration:"30-40s"},
  {id:"COMMENT_DRIVES_EPISODE",name:"COMMENT → ÉPISODE",fit:["CREATOR","COMMUNITY","VIDEO"],hook:"Le prochain épisode est décidé par un commentaire.",structure:["question","comment-pick","episode"],duration:"20-45s"},
  {id:"CULTURE_BRIDGE",name:"CULTURE BRIDGE",fit:["CULTURE","MUSIC","FASHION"],hook:"Du Congo au monde, une idée devient un langage visuel.",structure:["local-source","global-remix","signature"],duration:"30-60s"},
  {id:"STYLE_FORECAST",name:"STYLE FORECAST",fit:["FASHION","SEARCH","CREATOR"],hook:"On ne prédit pas la mode. On repère ce qui arrive.",structure:["signal","interpretation","prediction"],duration:"30-45s"},
  {id:"AI_VS_HUMAN",name:"AI VS HUMAIN",fit:["AI","MUSIC","CULTURE"],hook:"Même brief. Deux créations. Qui raconte le mieux ?",structure:["brief","human","ai","vote"],duration:"45-60s"},
  {id:"SOUND_FIRST",name:"SOUND FIRST",fit:["MUSIC","VIDEO"],hook:"On construit l'image autour du premier beat.",structure:["beat","visual","drop"],duration:"15-30s"},
  {id:"MICRODRAMA",name:"MICRODRAMA",fit:["VIDEO","CULTURE","FASHION"],hook:"Une situation. Un conflit. Une chute.",structure:["setup","tension","twist"],duration:"45-60s"},
  {id:"SEARCH_TO_SCENE",name:"SEARCH → SCENE",fit:["SEARCH","FASHION","MUSIC","CULTURE"],hook:"Une question recherchée devient une scène.",structure:["search","answer","visual-proof"],duration:"30-45s"},
  {id:"SIGNATURE_BREAKDOWN",name:"SIGNATURE BREAKDOWN",fit:["FASHION","MUSIC","CREATOR"],hook:"Pourquoi cette image reste en tête ?",structure:["detail-1","detail-2","identity"],duration:"30-40s"}
];

const ANGLES = [
  "opinion forte mais défendable","contraste Congo ↔ monde","expérience avant / après",
  "question que personne ne formule clairement","choix impossible A vs B","preuve visuelle plutôt qu'explication"
];

function clean(s:string){
  const entities:Record<string,string> = {
    amp:"&",quot:'"',apos:"'",lt:"<",gt:">"
  };
  const withoutMarkup = s.replace(/<[^>]*>/g," ");
  // Decode XML entities in one pass: "&amp;lt;" stays "&lt;" rather than
  // being recursively converted into markup on a second replacement.
  const decoded = withoutMarkup.replace(/&(amp|quot|apos|lt|gt);/gi,
    (entity, name:string) => entities[name.toLowerCase()] ?? entity);
  return decoded.replace(/\s+/g," ").trim();
}
function parseFeed(xml:string,source:string,trust:number){
  const items:any[]=[];
  const blocks=xml.match(/<item[\s\S]*?<\/item>|<entry[\s\S]*?<\/entry>/gi)||[];
  for(const b of blocks.slice(0,16)){
    const pick=(tag:string)=>{
      const m=b.match(new RegExp("<"+tag+"[^>]*>([\\s\\S]*?)<\\/"+tag+">","i"));
      return m?clean(m[1]):"";
    };
    const title=pick("title");
    const linkM=b.match(/<link[^>]*href=["']([^"']+)["'][^>]*>/i);
    const link=linkM?linkM[1]:pick("link");
    const date=pick("pubDate")||pick("published")||pick("updated");
    if(title) items.push({source,title,link,date,trust});
  }
  return items;
}
const WORDS:any={
  AI:["ai","artificial intelligence","generative","synthetic","automation"],
  MUSIC:["music","song","sound","artist","rap","hip hop","audio"],
  FASHION:["fashion","style","streetwear","outfit","designer","clothing","sneaker","runway"],
  CREATOR:["creator","creators","creator economy","influencer","community","audience"],
  VIDEO:["shorts","video","reel","reels","series","episode","storytelling","film"],
  CULTURE:["culture","art","africa","congo","community","identity"],
  SEARCH:["search","discovery","discover","trend","recommendation"],
  DEBATE:["controversy","debate","opinion","conversation","trust","original"],
  BUSINESS:["brand","business","commerce","shopping","monetization","campaign"]
};
function classify(title:string){
  const t=title.toLowerCase(); const scores:any={};
  for(const [g,ws] of Object.entries(WORDS)) scores[g]=(ws as string[]).reduce((n,w)=>n+(t.includes(w)?1:0),0);
  return Object.entries(scores).filter(([,n]:any)=>n>0).sort((a:any,b:any)=>b[1]-a[1]).map(([k])=>k);
}
function freshness(date:string){
  const d=Date.parse(date||""); if(!Number.isFinite(d)) return .35;
  const h=(Date.now()-d)/3600000;
  if(h<=6)return 1;if(h<=24)return .9;if(h<=72)return .75;if(h<=168)return .55;return .3;
}
function pickFormat(groups:string[],idx:number){
  const ranked=FORMAT_LIBRARY.map((f:any)=>({f,score:f.fit.reduce((n:number,g:string)=>n+(groups.includes(g)?3:0),0)})).sort((a:any,b:any)=>b.score-a.score);
  const top=ranked.slice(0,4); return top[idx%top.length].f;
}
function makeIdea(s:any,idx:number){
  const groups=classify(s.title),format=pickFormat(groups,idx),fresh=freshness(s.date);
  const originality=(groups.includes("DEBATE")||groups.includes("CULTURE")||groups.includes("AI"))?.95:.82;
  const visual=(groups.includes("FASHION")||groups.includes("VIDEO")||groups.includes("MUSIC"))?.95:.72;
  const debate=(groups.includes("DEBATE")||groups.includes("AI")||groups.includes("CULTURE"))?.9:.58;
  const search=(groups.includes("SEARCH")||groups.includes("CREATOR"))?.82:.62;
  const trust=typeof s.trust==="number"?s.trust:.7;
  const score=Math.round(100*(.22*fresh+.22*originality+.18*visual+.16*debate+.12*search+.10*trust));
  return {
    id:"AUS-"+Date.now().toString(36)+"-"+idx,score,
    status:score>=85?"PUBLISH_TEST":score>=75?"DEVELOP":"WATCH",
    trigger:{source:s.source,title:s.title,link:s.link,date:s.date},
    concept:format.name,angle:ANGLES[idx%ANGLES.length],hook:format.hook,
    episodeStructure:format.structure,duration:format.duration,
    networks:["TikTok","Instagram","YouTube"],
    soundtrack:"select licensed soundtrack before mastering",
    CTA:idx%2===0?"Vote A ou B.":"Commente le prochain épisode.",
    groups
  };
}

async function readRadarFeedLimited(response:Response, maxBytes:number):Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) {
    const value = await response.text();
    if (new TextEncoder().encode(value).byteLength > maxBytes) throw new Error("RSS feed exceeds size limit");
    return value;
  }
  const chunks:Uint8Array[] = [];
  let total = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    total += part.value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error("RSS feed exceeds size limit");
    }
    chunks.push(part.value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

export default async function handler(req:Request){
  const u=new URL(req.url),now=new Date().toISOString();
  const signals:any[]=[],sources:any[]=[];
  for(const f of FEEDS){
    try{
      const r=await fetch(f.url,{
        headers:{"user-agent":"Austine-Research-Radar/5.0","accept":"application/rss+xml,application/atom+xml,application/xml,text/xml"},
        signal:AbortSignal.timeout(12000)
      });
      const body=r.ok?await readRadarFeedLimited(r,1000000):"";
      const parsed=r.ok?parseFeed(body,f.name,f.trust):[];
      signals.push(...parsed); sources.push({name:f.name,url:f.url,ok:r.ok,status:r.status,itemsParsed:parsed.length,trust:f.trust});
    }catch(e){sources.push({name:f.name,url:f.url,ok:false,error:String(e),trust:f.trust});}
  }
  const all=signals;
  const unique:any[]=[];const seen=new Set<string>();
  for(const s of all){const k=s.title.toLowerCase();if(!seen.has(k)){seen.add(k);unique.push(s);}}
  const board=unique.sort((a:any,b:any)=>(freshness(b.date)*b.trust)-(freshness(a.date)*a.trust)).slice(0,14).map((s:any,i:number)=>makeIdea(s,i));
  return Response.json({
    agent:"Austine",mode:"research-and-innovation-radar",version:"5.0",timestamp:now,
    mission:"Research -> verify -> interpret -> invent. Never copy a trend 1:1.",
    researchResources:RESEARCH_RESOURCES,
    sourceHealth:sources,
    operatingSystem:{
      cycle:["scan","classify","score","invent","anti-duplicate","package","test","measure","learn"],
      antiSpam:true,antiFabrication:true,
      originalityGate:"The concept must contain an original point of view, visual treatment, or storytelling contribution.",
      publicOpinionGate:"Debate is built from verified facts and strong questions; no fabricated accusations, scandals, quotes or fake engagement."
    },
    innovationBoard:board,
    formats:FORMAT_LIBRARY
  });
}

const radarRunAt = new Date();
try {
  const response = await handler(new Request("https://austine-radar.local/"));
  if (!response.ok) throw new Error("Radar HTTP-style handler returned " + response.status);
  const report:any = await response.json();
  const stamp = radarRunAt.toISOString().replace(/[:.]/g, "-");
  const options = { type: "application/json", cacheControl: "private,max-age=300" };
  await s3.write("radar/latest.json", JSON.stringify(report, null, 2), options);
  await s3.write("radar/history/" + stamp + ".json", JSON.stringify(report, null, 2), options);
  console.log(JSON.stringify({
    agent: "Austine Research Radar",
    ok: true,
    ranAt: radarRunAt.toISOString(),
    sourceCount: (report.sourceHealth || []).length,
    successfulSources: (report.sourceHealth || []).filter((x:any) => x.ok).length,
    verifiedSignals: (report.innovationBoard || []).length,
    fabricatedFallbacks: 0,
    saved: ["radar/latest.json", "radar/history/" + stamp + ".json"]
  }));
} catch (error) {
  console.error(JSON.stringify({ agent: "Austine Research Radar", ok: false, error: String(error) }));
  throw error;
}
