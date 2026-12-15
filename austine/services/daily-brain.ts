import { S3Client } from "bun";
import { createHash } from "node:crypto";

const VERSION = "3.1";
const BRAND = "Big Morning Starr";
const s3 = new S3Client({
  accessKeyId: Bun.env.AUSTINE_S3_ACCESS_KEY_ID,
  secretAccessKey: Bun.env.AUSTINE_S3_SECRET_ACCESS_KEY,
  bucket: Bun.env.AUSTINE_S3_BUCKET,
  endpoint: Bun.env.AUSTINE_S3_ENDPOINT,
  region: Bun.env.AUSTINE_S3_REGION || "auto"
});

const STYLE_BANK:any = {
  cinematic:{
    open:["Une image. Une énergie. Une signature.","Le style commence avant le premier mot.","Ce n’est pas juste un look. C’est une scène."],
    cta:["Quelle image te reste en tête ?","Tu gardes quoi de cette vibe ?"]
  },
  debate:{
    open:["On ne va pas être d’accord sur celle-ci.","Vrai style ou simple effet visuel ?","Question sérieuse : est-ce que le talent se voit encore ?"],
    cta:["A ou B ? Défends ton choix.","Dis-le franchement : tu valides ou tu rejettes ?"]
  },
  community:{
    open:["Cette fois, c’est vous qui décidez.","Le prochain épisode dépend des commentaires.","Je vous laisse trancher."],
    cta:["Vote en commentaire.","Donne le prochain thème."]
  },
  editorial:{
    open:["Une silhouette raconte toujours quelque chose.","Le détail change la lecture entière.","La différence est rarement dans la pièce seule."],
    cta:["Quel détail fait la différence ?","Quelle règle tu ajouterais ?"]
  },
  identity:{
    open:["Ton style parle avant toi.","La tenue n’est qu’un langage.","Ce qu’on porte raconte souvent ce qu’on assume."],
    cta:["Décris ta vibe en un mot.","Quelle énergie tu portes aujourd’hui ?"]
  }
};

const TOPIC_WORDS:any = {
  music:["musique","son","rap","beat","artiste","audio","album"],
  fashion:["style","streetwear","fashion","look","outfit","hoodie","sneaker","mode"],
  ai:["ai","artificiel","génératif","ia","automation"],
  culture:["culture","congo","afrique","identité","société"],
  video:["reel","short","vidéo","série","épisode","cinéma"],
  debate:["question","pourquoi","vraiment","original","controverse","débat","vs"]
};

function clamp(n:number,a=0,b=100){return Math.max(a,Math.min(b,n));}
function weightedRate(v:number,baseline:number){
  if(!baseline||!Number.isFinite(v)) return 50;
  return clamp(50+(v/baseline-1)*50);
}
function topicOf(p:any){
  const t=((p.title||"")+" "+(p.text||"")).toLowerCase();
  let best="culture",bestScore=0;
  for(const [k,words] of Object.entries(TOPIC_WORDS)){
    const s=(words as string[]).reduce((n,w)=>n+(t.includes(w)?1:0),0);
    if(s>bestScore){best=k;bestScore=s;}
  }
  return best;
}
function styleFor(p:any,i:number){
  if(/vote|versus|vs|pourquoi|vraiment|débat/i.test((p.title||"")+" "+(p.text||""))) return "debate";
  if(p.community) return "community";
  if(p.cinematic) return "cinematic";
  if(i%4===0) return "identity";
  if(i%4===1) return "editorial";
  return "cinematic";
}

const EVOLUTION_ENGINE:any = {
  mode:"perpetual-evolution",
  mandate:"Toujours chercher du nouveau sans sacrifier la signature, l'émotion, la qualité ou l'authenticité.",
  pillars:[
    "surprise","emotion","contrast","participation","narrative","world-building",
    "sound-design","visual-symbolism","cultural-fusion","format-hacking","micro-documentary","performance-art"
  ],
  formats:[
    {id:"CINEMA_FRAGMENT",name:"Cinéma fragmenté",hook:"Un détail devient la scène entière.",cta:"Tu avais vu ce détail ?"},
    {id:"SOUND_FIRST",name:"Son d'abord",hook:"Le son arrive avant l'image et dicte le mouvement.",cta:"Tu ressens quoi avant même de voir ?"},
    {id:"ONE_OBJECT",name:"Un objet, trois visions",hook:"Un seul objet raconte trois personnalités.",cta:"Quelle version te représente ?"},
    {id:"REAL_VS_ART",name:"Réel × art",hook:"On part du réel puis on casse une règle visuelle.",cta:"Réel ou création ?"},
    {id:"TIME_SHIFT",name:"Avant / après",hook:"Même identité, deux époques, une seule évolution.",cta:"Quelle époque doit gagner ?"},
    {id:"PUBLIC_DECIDES",name:"Le public écrit la suite",hook:"Les commentaires deviennent le scénario du prochain épisode.",cta:"Donne le prochain élément."},
    {id:"CULTURE_REMIX",name:"Culture remix",hook:"Une référence locale rencontre une idée globale sans perdre son ADN.",cta:"Quel symbole faut-il remixer ?"},
    {id:"STYLE_FORECAST",name:"Style forecast",hook:"On ne suit pas la tendance : on imagine la prochaine.",cta:"Tu la porterais avant tout le monde ?"},
    {id:"MYTH_MAKING",name:"Micro-légende",hook:"Une minute suffit pour créer un mythe.",cta:"Tu connais la suite ?"},
    {id:"HIDDEN_MESSAGE",name:"Message caché",hook:"Le visuel révèle sa vraie idée seulement au deuxième regard.",cta:"Tu l'as trouvé ?"},
    {id:"CHOICE_PARADOX",name:"Choix impossible",hook:"Deux versions, aucune réponse évidente.",cta:"A ou B — et pourquoi ?"},
    {id:"IDENTITY_SHIFT",name:"Transformation d'identité",hook:"Même personne, autre langage visuel.",cta:"Quelle transformation est la plus forte ?"}
  ]
};

function innovationSignature(x:any){
  return (x.id+"|"+x.angle+"|"+x.execution).toLowerCase().replace(/\s+/g," ");
}

function pickInnovation(p:any,i:number,history:any,now:Date){
  const recent:any[]=[...(history.innovationCycles||[])];
  const recentKeys=new Set(recent.slice(0,80).map((x:any)=>String(x.signature||"").toLowerCase()));
  const seed=createHash("sha1").update(
    now.toISOString().slice(0,10)+"|"+i+"|"+(p.id||"")+"|"+(p.title||"")+"|"+(p.text||"")
  ).digest("hex");
  const n=parseInt(seed.slice(0,8),16);
  const pool=EVOLUTION_ENGINE.formats;
  for(let step=0;step<pool.length;step++){
    const base=pool[(n+step)%pool.length];
    const angles=[
      "caméra inattendue + détail très proche",
      "montage rapide puis silence volontaire",
      "une règle visuelle volontairement cassée",
      "une interaction qui devient le scénario",
      "un symbole local traité comme une icône futuriste",
      "une tension entre luxe et brut",
      "une émotion montrée sans explication",
      "un changement de rythme déclenché par le beat"
    ];
    const angle=angles[(n+step*3)%angles.length];
    const executions=[
      "croisement de 2 formats connus dans une structure neuve",
      "variation premium pensée pour être reconnaissable dès la première seconde",
      "expérience en épisode avec promesse de suite",
      "version courte conçue comme une bande-annonce d'un univers plus grand"
    ];
    const execution=executions[(n+step*5)%executions.length];
    const idea={id:base.id,name:base.name,hook:base.hook,cta:base.cta,angle,execution};
    const sig=innovationSignature(idea);
    if(!recentKeys.has(sig)) return {...idea,signature:sig,noveltyScore:Math.max(80,96-step*4)};
  }
  const fallback=pool[n%pool.length];
  const idea={...fallback,angle:"réinterprétation complète sans reprendre la mise en scène récente",execution:"nouveau packaging + nouveau rythme"};
  return {...idea,signature:innovationSignature(idea),noveltyScore:82};
}

function buildInnovationPlan(posts:any[],history:any,now:Date){
  return (posts||[]).slice(0,20).map((p:any,i:number)=>pickInnovation(p,i,history,now));
}


const COUNCIL_ROLES:any = [
  {id:"creative",name:"Creative Director",weight:0.18},
  {id:"director",name:"Cinematic Director",weight:0.14},
  {id:"music",name:"Sound Director",weight:0.10},
  {id:"audience",name:"Audience Psychologist",weight:0.16},
  {id:"culture",name:"Culture & Identity",weight:0.12},
  {id:"strategist",name:"Platform Strategist",weight:0.14},
  {id:"critic",name:"Ruthless Critic",weight:0.16}
];

function textOf(p:any){
  return ((p.title||"")+" "+(p.text||"")).toLowerCase();
}

function hasAny(t:string,words:string[]){
  return words.some(w=>t.includes(w));
}

function councilReview(p:any,evolution:any,history:any){
  const t=textOf(p);
  const media=Number(p.mediaCount||0);
  const duration=Number(p.durationSeconds||0);
  const novelty=Number(evolution?.noveltyScore||80);
  const base=Number(postPotential(p));
  const duplicatePenalty=p.duplicateRisk===true?25:0;
  const mediaPenalty=p.mediaValid===false?35:0;

  const scores:any={};
  scores.creative=clamp(0.55*novelty+0.25*base+0.20*(hasAny(t,["original","nouveau","inédit","jamais"]) ? 100:60));
  scores.director=clamp((hasAny(t,["cinéma","cinematic","visuel","scène","image","transformation"])?82:62)+(media>=2?10:0)+(duration>=20&&duration<=70?8:0));
  scores.music=clamp((p.hasMusic?78:48)+(hasAny(t,["beat","son","audio","musique","silence","drop"])?14:0));
  scores.audience=clamp((p.hasCTA?72:48)+(/[?!]/.test(t)?12:0)+(hasAny(t,["vote","choisis","team","comment","partie","suite"])?14:0));
  scores.culture=clamp((hasAny(t,["congo","afrique","culture","identité","local","diaspora"])?84:58)+(hasAny(t,["morning starr","big morning starr"])?8:0));
  scores.strategist=clamp(base+(hasAny(t,["tiktok","instagram","youtube","short","reel"])?5:0)-(p.isOriginal===false?15:0));
  scores.critic=clamp(92-(duplicatePenalty+mediaPenalty)-(p.hasCTA?0:8)-(novelty<75?10:0));

  let total=0;
  for(const role of COUNCIL_ROLES) total+=scores[role.id]*role.weight;
  const verdict=total>=86?"GO":total>=74?"TEST":"REWORK";
  const weakest=Object.entries(scores).sort((a:any,b:any)=>a[1]-b[1])[0];
  return {
    total:Number(total.toFixed(1)),
    verdict,
    scores,
    weakestRole:String(weakest?.[0]||"critic"),
    recommendation:verdict==="GO"?"Produire et mesurer.":verdict==="TEST"?"Tester avec un vrai hook A/B.":"Réécrire avant production.",
    noveltyScore:novelty
  };
}

const EXPERIMENT_LAB:any = [
  {id:"AUDIO_FIRST",name:"Audio-first",hypothesis:"Le son doit déclencher le premier mouvement visuel.",test:"Même concept, ouverture audio avant le premier plan."},
  {id:"SILENCE_DROP",name:"Silence → drop",hypothesis:"Une coupure sonore au moment clé augmente l'attention.",test:"Créer une micro-pause puis un drop visuel."},
  {id:"ONE_OBJECT",name:"Objet héros",hypothesis:"Un seul objet très travaillé peut porter toute la scène.",test:"Faire raconter l'idée par un objet signature."},
  {id:"PUBLIC_SCRIPT",name:"Public scénariste",hypothesis:"Le public peut décider du prochain épisode.",test:"Terminer par une décision qui devient le brief suivant."},
  {id:"REAL_ART",name:"Réel × art",hypothesis:"Une scène réelle gagne en impact avec une rupture artistique.",test:"Insérer une règle visuelle impossible dans un plan réaliste."},
  {id:"CULTURE_FUTURE",name:"Culture future",hypothesis:"Une référence congolaise traitée futuriste crée une signature forte.",test:"Remixer un symbole local avec esthétique future."},
  {id:"THREE_VERSIONS",name:"3 versions",hypothesis:"Trois interprétations du même objet augmentent la curiosité.",test:"Version brute / premium / futuriste."},
  {id:"REVERSE_REVEAL",name:"Révélation inversée",hypothesis:"Montrer le résultat avant la cause crée une question.",test:"Commencer par l'image finale puis révéler comment elle naît."},
  {id:"MICRO_DOCUMENTARY",name:"Micro-documentaire",hypothesis:"Le réel peut apporter plus d'émotion qu'un concept pur.",test:"30–60 secondes, une personne, un détail, une vérité."},
  {id:"STYLE_FORECAST",name:"Style Forecast",hypothesis:"Prédire la prochaine esthétique vaut mieux que commenter la tendance actuelle.",test:"Présenter une tendance possible avant sa saturation."},
  {id:"IDENTITY_FLIP",name:"Identity Flip",hypothesis:"La même identité peut raconter plusieurs facettes.",test:"Même signature, changement brutal de posture et de langage."},
  {id:"COMMENT_TO_EPISODE",name:"Comment → épisode",hypothesis:"Transformer un commentaire réel en création renforce la communauté.",test:"Afficher la question puis créer la réponse comme mini-film."}
];

function buildExperimentLab(posts:any[],history:any,now:Date){
  const previous=new Set([...(history.experimentMemory||[])].slice(0,200).map((x:any)=>String(x.signature||"")));
  const out:any[]=[];
  for(let i=0;i<Math.min(posts.length||1,8);i++){
    const p=posts[i]||{};
    const base=(p.id||p.title||"post")+"|"+(p.network||"instagram")+"|"+now.toISOString().slice(0,10)+"|"+i;
    const seed=parseInt(createHash("sha1").update(base).digest("hex").slice(0,8),16);
    for(let j=0;j<4;j++){
      const e=EXPERIMENT_LAB[(seed+j*5)%EXPERIMENT_LAB.length];
      const signature=(p.network||"instagram")+"|"+e.id+"|"+(topicOf(p)||"culture")+"|"+(p.title||"");
      if(previous.has(signature)) continue;
      out.push({
        id:"EXP-"+seed.toString(16).slice(0,6)+"-"+j,
        network:p.network||"instagram",
        sourcePostId:p.id||null,
        format:e.name,
        hypothesis:e.hypothesis,
        test:e.test,
        signature,
        noveltyScore:Math.max(78,94-j*3)
      });
    }
  }
  return out.slice(0,24);
}

function extractCommentSignals(analytics:any){
  const strings:string[]=[];
  function walk(v:any,key:string=""){
    if(v==null)return;
    if(typeof v==="string"){
      if(/comment|reply|feedback|message/i.test(key) && v.trim().length>=5) strings.push(v.trim());
      return;
    }
    if(Array.isArray(v)){for(const x of v.slice(0,200))walk(x,key);return;}
    if(typeof v==="object"){for(const [k,val] of Object.entries(v).slice(0,120)) walk(val,k);}
  }
  walk(analytics);
  const unique=[...new Set(strings.map(s=>s.slice(0,240)))];
  const signals:any[]=[];
  const rules=[
    {id:"NEXT_EPISODE",test:/(suite|partie ?2|prochain|next|encore|continue)/i,idea:"Créer une suite ou un épisode plus ambitieux."},
    {id:"CHOICE",test:/(vote|choisis|a ou b|a\/b|team|1 ou 2)/i,idea:"Transformer la préférence du public en format A/B."},
    {id:"WHY",test:/(pourquoi|comment|vrai|vraiment|explication)/i,idea:"Transformer la question en mini-décryptage visuel."},
    {id:"REQUEST",test:/(fais|fait|crée|montre|je veux|peux-tu)/i,idea:"Transformer la demande explicite en brief de création."}
  ];
  for(const s of unique){
    for(const r of rules) if(r.test.test(s)) signals.push({rule:r.id,source:s,idea:r.idea});
  }
  return signals.slice(0,40);
}

function mediaIdentity(raw:any):string{
  if(typeof raw!=="string") return "";
  const value=raw.trim();
  if(!value) return "";
  try{
    const url=new URL(value);
    return (url.protocol+"//"+url.host+url.pathname).toLowerCase();
  }catch{
    return value.toLowerCase().replace(/\s+/g," ");
  }
}

function collectMediaIdentities(post:any):string[]{
  const found=new Set<string>();
  const candidates=[post.media,post.mediaUrl,post.mediaUrls,post.assets,post.sourceMedia,post.mediaFiles];
  const visit=(value:any,depth=0)=>{
    if(depth>3||value==null) return;
    if(typeof value==="string"){
      const identity=mediaIdentity(value);
      if(identity) found.add(identity);
      return;
    }
    if(Array.isArray(value)){for(const item of value.slice(0,20)) visit(item,depth+1);return;}
    if(isRecord(value)){
      for(const key of ["url","href","src","mediaUrl","assetUrl","mediaId","assetId","checksum","hash"]){
        if(value[key]!=null) visit(value[key],depth+1);
      }
    }
  };
  for(const value of candidates) visit(value);
  return [...found].sort();
}

function postTimestamp(post:any):number|null{
  const raw=post.publicationDate?.dateTime||post.dateTime||post.scheduledAt||post.date||post.publicationDate;
  const value=Date.parse(String(raw||""));
  return Number.isFinite(value)?value:null;
}

function postNetworks(post:any):string[]{
  const providerNetworks=Array.isArray(post.providers)?post.providers.map((x:any)=>String(x?.network||"").toLowerCase()).filter(Boolean):[];
  const declared=Array.isArray(post.networks)?post.networks.map((x:any)=>String(x).toLowerCase()).filter(Boolean):[];
  const single=String(post.network||post.platform||"").toLowerCase();
  return [...new Set([...providerNetworks,...declared,...(single?[single]:[])])];
}

function mediaReuseAudit(posts:any[]){
  const occurrences=new Map<string,any[]>();
  const normalized=(posts||[]).map((post:any,index:number)=>{
    const id=String(post.id||post.uuid||"post-"+index);
    const networks=postNetworks(post);
    const timestamp=postTimestamp(post);
    const identities=collectMediaIdentities(post);
    for(const network of (networks.length?networks:["unknown"])){
      for(const identity of identities){
        const key=network+"|"+identity;
        const rows=occurrences.get(key)||[];
        rows.push({id,network,timestamp,identity,title:String(post.title||"")});
        occurrences.set(key,rows);
      }
    }
    return {id,networks:networks.length?networks:["unknown"],timestamp,identities};
  });
  const result=new Map<string,any>();
  for(const post of normalized){
    const hits:any[]=[];
    for(const network of post.networks){
      for(const identity of post.identities){
        const rows=occurrences.get(network+"|"+identity)||[];
        const prior=rows.filter(row=>row.id!==post.id&&(
          post.timestamp===null||row.timestamp===null||
          Math.abs(post.timestamp-row.timestamp)<=14*24*60*60*1000
        ));
        if(prior.length) hits.push({network,identity,count:prior.length+1,prior:prior.map(x=>({id:x.id,title:x.title}))});
      }
    }
    const crossNetwork=post.identities.flatMap(identity=>{
      const all=[...occurrences.entries()].filter(([key])=>key.endsWith("|"+identity));
      const networks=[...new Set(all.flatMap(([,rows])=>rows.map(row=>row.network)))];
      return networks.length>1?[{identity,networks}]:[];
    });
    result.set(post.id,{
      networks:post.networks,
      repeatedOnSameNetwork:hits.length>0,
      sameNetworkMatches:hits,
      crossNetworkVariantReview:crossNetwork.length>0,
      crossNetworkMatches:crossNetwork
    });
  }
  return result;
}

function formatFatigue(posts:any[],history:any){
  const counts:any={};
  for(const post of posts||[]){
    const networks=postNetworks(post).length?postNetworks(post):["unknown"];
    for(const network of networks){
      const key=network+"|"+topicOf(post)+"|"+styleFor(post,0);
      counts[key]=(counts[key]||0)+1;
    }
  }
  for(const item of (history.formatMemory||[]).slice(0,60)){
    counts[item.signature]=(counts[item.signature]||0)+1;
  }
  return Object.entries(counts)
    .map(([signature,count])=>({signature,count:Number(count),status:Number(count)>=5?"SATURATING":Number(count)>=3?"WATCH":"HEALTHY"}))
    .sort((a:any,b:any)=>b.count-a.count).slice(0,30);
}

function contentDNA(posts:any[],performance:any,winners:any[]){
  const byNetwork:any={};
  for(const post of posts||[]){
    const networks=postNetworks(post).length?postNetworks(post):["unknown"];
    for(const network of networks) (byNetwork[network] ||= []).push(post);
  }
  const dna:any={};
  for(const [network,list] of Object.entries(byNetwork)){
    const rows:any[]=list as any[];
    const topics=rows.map(post=>topicOf(post));
    const styles=rows.map((post,index)=>styleFor(post,index));
    const durations=rows.map(post=>Number(post.durationSeconds||0)).filter(value=>value>0);
    const topicCounts:any={},styleCounts:any={};
    for(const value of topics)topicCounts[value]=(topicCounts[value]||0)+1;
    for(const value of styles)styleCounts[value]=(styleCounts[value]||0)+1;
    const knownOriginality=rows.filter(post=>typeof post.isOriginal==="boolean");
    dna[network]={
      sampleSize:rows.length,
      dominantTopic:Object.entries(topicCounts).sort((a:any,b:any)=>b[1]-a[1])[0]?.[0]||"culture",
      dominantStyle:Object.entries(styleCounts).sort((a:any,b:any)=>b[1]-a[1])[0]?.[0]||"cinematic",
      avgDuration:durations.length?Number((durations.reduce((a,b)=>a+b,0)/durations.length).toFixed(1)):null,
      originalRate:knownOriginality.length?Number((knownOriginality.filter(post=>post.isOriginal===true).length/knownOriginality.length*100).toFixed(1)):null,
      musicRate:Number((rows.filter(post=>post.hasMusic).length/Math.max(1,rows.length)*100).toFixed(1)),
      winnerCount:(winners||[]).filter((winner:any)=>winner.network===network).length
    };
  }
  return dna;
}

function evolutionVerdict(council:any,lab:any[],fatigue:any){
  const saturated=fatigue.filter((x:any)=>x.status==="SATURATING").length;
  const meanCouncil=council.length?council.reduce((a:number,x:any)=>a+Number(x.total||0),0)/council.length:0;
  return {
    score:Number((meanCouncil + Math.min(10,lab.length*0.4) - saturated*2).toFixed(1)),
    meanCouncil:Number(meanCouncil.toFixed(1)),
    experimentsReady:lab.length,
    saturatedFormats:saturated,
    mandate:"Préserver la signature, casser la répétition, tester une nouvelle hypothèse à chaque cycle."
  };
}


const ACCOUNT_PROFILES:any = {
  facebook:{
    handle:"Morning Starr Morgan",
    identity:"Morning Starr Morgan — musique, culture, projets créatifs et conversations avec la communauté.",
    voice:"accessible, humain, clair, chaleureux et ancré dans le contexte local",
    language:"fr",
    maxWords:40,
    emojiMax:1,
    traits:["communautaire","explicatif","respectueux","local"],
    avoid:["spam","promesse non vérifiée","provocation gratuite"]
  },
  bluesky:{
    handle:"morganmorgunshted.bsky.social",
    identity:"Morning Starr Morgan — artiste indépendant, musique, idées, culture et innovation.",
    voice:"éditorial, curieux, précis, conversationnel",
    language:"fr/en",
    maxWords:45,
    emojiMax:1,
    traits:["conversation","culture","musique","innovation"],
    avoid:["copier-coller multi-réseaux","engagement artificiel","affirmation non sourcée"]
  },
  instagram:{
    handle:"morganmorgunshted",
    identity:"Morning Starr Morgan — artiste rap et créateur congolais, créativité, culture, style et vision internationale.",
    voice:"assuré, créatif, chaleureux, bilingue français/anglais, bref et humain, jamais robotique",
    language:"fr/en",
    maxWords:32,
    emojiMax:1,
    traits:["artistique","élégant","direct","émotionnel","curieux"],
    avoid:["réponses génériques","spam","survente","provocation gratuite"]
  },
  tiktok:{
    handle:"bigmorning_starr",
    identity:"Big Morning Starr — créateur street, expérimental, proche de la communauté.",
    voice:"direct, vivant, complice, légèrement audacieux",
    language:"fr",
    maxWords:24,
    emojiMax:2,
    traits:["spontané","drôle quand pertinent","challenge","communauté"],
    avoid:["copier les codes d'un autre créateur","répéter la même punchline","flood"]
  },
  youtube:{
    handle:"UCoSHC89t7-sZjrKKsbKDx9w",
    identity:"Big Morning Starr — univers artistique, musique, style, vision et expérimentation.",
    voice:"calme, précis, humain, conversationnel",
    language:"fr",
    maxWords:45,
    emojiMax:1,
    traits:["explicatif","reconnaissant","curieux","artistique"],
    avoid:["réponse vide","promesse irréaliste","agressivité"]
  }
};

const COMMUNITY_POLICY:any = {
  mode:"suggestions-only-human-approval",
  autoReplyReady:false,
  executionPolicy:"Draft-only. No social write adapter is enabled; every reply requires explicit human approval.",
  requireHumanReviewFor:["threat","self_harm","legal","payment","private_data","high_conflict","unverified_claim"],
  ignore:["bot","spam","mass_promo","obvious_link_drop"],
  goals:["remercier","répondre","relancer la conversation","transformer une idée en futur contenu","protéger l'image"],
  maxRepliesPerThread:2,
  cooldownMinutes:20
};

function normalizeComment(c:any){
  return {
    id:String(c.id||c.commentId||createHash("sha1").update(JSON.stringify(c)).digest("hex").slice(0,12)),
    network:String(c.network||c.platform||"instagram").toLowerCase(),
    text:String(c.text||c.message||"").trim().slice(0,1000),
    author:String(c.author||c.username||c.displayName||"").trim().slice(0,120),
    videoId:String(c.videoId||c.mediaId||"").trim(),
    parentId:String(c.parentId||"").trim(),
    createdAt:c.createdAt||new Date().toISOString(),
    likes:Number(c.likes||c.likeCount||0),
    replyCount:Number(c.replyCount||0)
  };
}

function classifyComment(c:any){
  const t=c.text.toLowerCase();
  const intent=
    /https?:\/\/|www\.|buy now|dm me|follow me|follow back|f4f|mass promo|promo code/i.test(t) ? "spam" :
    /menace|kill yourself|suicide|mort|violence|threat|i will hurt/i.test(t) ? "threat" :
    /arnaque|fraude|paiement|argent|prix|paypal|compte bancaire|payment|bank account|refund|chargeback/i.test(t) ? "payment" :
    /avocat|juridique|tribunal|police|lawsuit|lawyer|court|legal advice/i.test(t) ? "legal" :
    /adresse|numéro privé|mot de passe|password|private data|phone number|home address/i.test(t) ? "private_data" :
    /pourquoi|comment|quand|où|qui|quel|quelle|est-ce|what|why|how|when|where|who|which|can you explain/i.test(t) ? "question" :
    /fais|fait|crée|montre|partie ?2|suite|prochain|next|make|create|show|more|please do|can you make/i.test(t) ? "request" :
    /nul|bof|déçu|décevant|fake|copie|volé|pas ouf|not good|boring|disappointed|stolen|trash|bad quality/i.test(t) ? "criticism" :
    /🔥|😍|❤️|force|lourd|incroyable|masterpiece|j'adore|bravo|goat|respect|amazing|awesome|love this|beautiful|great work|legend/i.test(t) ? "praise" :
    "conversation";
  const risky=COMMUNITY_POLICY.requireHumanReviewFor.includes(intent);
  const ignored=COMMUNITY_POLICY.ignore.includes(intent);
  const priority=intent==="question"||intent==="request"?90:intent==="praise"?72:intent==="criticism"?80:intent==="conversation"?60:ignored?10:95;
  return {intent,risky,ignored,priority};
}

function extractKeywords(t:string){
  return t.toLowerCase().replace(/[^a-zà-ÿ0-9' -]/g," ").split(/\s+/).filter((w:string)=>w.length>=4).slice(0,5);
}

function personalizeReply(c:any,profile:any,analysis:any,evolution:any){
  const text=c.text||"";
  const lower=text.toLowerCase();
  const englishWords=(lower.match(/\b(the|and|you|your|what|why|how|when|where|who|which|this|that|love|great|amazing|please|thanks|thank|bro|man|can|could|would|is|are|was|with|for)\b/g)||[]).length;
  const frenchWords=(lower.match(/\b(le|la|les|un|une|des|et|tu|vous|ton|ta|tes|quoi|pourquoi|comment|quand|où|qui|ceci|cela|j'aime|merci|force|frère|avec|pour|est|sont|fait|peux|peut)\b/g)||[]).length;
  const english=englishWords>frenchWords;
  const kw=extractKeywords(text);
  const k=kw[0] ? kw[0] : "";
  let reply="";
  if(analysis.intent==="praise"){
    reply=english ? "Appreciate the love 🙏 Glad you're part of the journey." : "Merci pour la force 🙏 Heureux de t'avoir dans l'aventure.";
  } else if(analysis.intent==="question"){
    reply=english ? (k ? "Good question about "+k+". I'll explore that more in an upcoming post." : "Good question. I'll explore that more soon.") : (k ? "Bonne question sur "+k+". Je vais approfondir ça dans une prochaine publication." : "Bonne question. Je vais approfondir ça bientôt.");
  } else if(analysis.intent==="request"){
    reply=english ? "Noted — this could become the next episode. What angle should I explore?" : "Je note l'idée — ça pourrait devenir le prochain épisode. Quel angle devrais-je explorer ?";
  } else if(analysis.intent==="criticism"){
    reply=english ? "Fair feedback. I'm here to improve, not repeat the same formula." : "Retour entendu. Le but, c'est d'évoluer, pas de répéter la même formule.";
  } else {
    reply=english ? "I hear you. Thanks for being part of the journey." : "Je vois ce que tu veux dire. Merci de faire partie de l'aventure.";
  }
  if(evolution?.name && analysis.intent==="request"){
    reply+=english ? " More original formats are on the way." : " De nouveaux formats arrivent.";
  }
  return reply.trim().split(/\s+/).slice(0,profile.maxWords).join(" ");
}

function buildReplyDecision(raw:any,history:any){
  const c=normalizeComment(raw);
  const profile=ACCOUNT_PROFILES[c.network]||ACCOUNT_PROFILES.instagram;
  const analysis=classifyComment(c);
  const evolution=(history.innovationCycles||[])[0]||EVOLUTION_ENGINE.formats[0];
  const reply=personalizeReply(c,profile,analysis,evolution);
  const action=analysis.ignored?"IGNORE":analysis.risky?"HUMAN_REVIEW":"REPLY";
  return {
    ...c,account:profile.handle,profile:{identity:profile.identity,voice:profile.voice},
    classification:analysis,action,reply,
    learningSignal:analysis.intent==="request"?"CONTENT_REQUEST":analysis.intent==="question"?"AUDIENCE_QUESTION":analysis.intent==="criticism"?"QUALITY_FEEDBACK":"ENGAGEMENT",
    evolutionHook:evolution.hook||null
  };
}

function buildCommunityBatch(rawComments:any[],history:any){
  const seen=new Set((history.communityInbox||[]).slice(0,300).map((x:any)=>String(x.id)));
  const rows:any[]=[];
  for(const raw of (rawComments||[]).slice(0,200)){
    const d=buildReplyDecision(raw,history);
    if(seen.has(d.id)) continue;
    rows.push(d);
  }
  return rows;
}

function communityStats(rows:any[]){
  const stats:any={total:rows.length,reply:0,review:0,ignore:0,byNetwork:{},byIntent:{}};
  for(const r of rows){
    if(r.action==="REPLY")stats.reply++;
    else if(r.action==="HUMAN_REVIEW")stats.review++;
    else stats.ignore++;
    stats.byNetwork[r.network]=(stats.byNetwork[r.network]||0)+1;
    stats.byIntent[r.classification.intent]=(stats.byIntent[r.classification.intent]||0)+1;
  }
  return stats;
}

function makeCaption(p:any,network:string,i:number){
  const topic=topicOf(p);
  const style=styleFor(p,i);
  const bank=STYLE_BANK[style];
  const open=bank.open[i%bank.open.length];
  const cta=bank.cta[i%bank.cta.length];
  const innovation=p._evolution||EVOLUTION_ENGINE.formats[i%EVOLUTION_ENGINE.formats.length];
  const innovationLine=innovation.hook+" "+innovation.angle+".";
  const bridges:any={
    music:"On part d’un son, puis on construit l’image autour.",
    fashion:"Coupe. Détail. Attitude. Le reste, c’est du bruit.",
    ai:"La technologie peut aider à créer. La signature, elle, doit rester humaine.",
    culture:"Une identité locale peut devenir un langage mondial.",
    video:"Le but n’est pas seulement de montrer. C’est de faire ressentir.",
    debate:"Pas de réponse automatique : on regarde, on compare, on tranche."
  };
  const hashtagMap:any={
    tiktok:"#BigMorningStarr #TikTok #"+(topic==="fashion"?"Streetwear":"Creator"),
    instagram:"#BigMorningStarr #StreetStyle #Art #Creator",
    youtube:"#BigMorningStarr #Shorts #Creator"
  };
  const bridge=bridges[topic]||bridges.video;
  return [open,"",innovationLine,"",bridge,"",cta||innovation.cta,"",hashtagMap[network]||"#BigMorningStarr"].join("\n");
}
function postPotential(post:any){
  const text=(post.text||"")+" "+(post.title||"");
  let score=40;
  if(text.length>=45&&text.length<=260) score+=7;
  if(/[?!]/.test(text)) score+=7;
  if(/\b(vote|choisis|team|pourquoi|vraiment|personne|jamais|preuve|vs)\b/i.test(text)) score+=10;
  if(/\b(Big Morning Starr|Austine|Congo|Afrique|rap|streetwear|style|musique)\b/i.test(text)) score+=6;
  if((post.mediaCount||0)>=2) score+=8;
  if((post.durationSeconds||0)>=30&&(post.durationSeconds||0)<=60) score+=8;
  if(post.hasMusic) score+=6;
  if(post.hasCTA) score+=5;
  if(post.isOriginal===true) score+=5;
  if(post.isOriginal===false) score-=15;
  return clamp(score);
}
function breakthroughFromPerformance(row:any,network:string){
  const b=row.baseline||{};
  if(network==="tiktok"){
    return clamp(
      weightedRate(Number(row.fullVideoWatchedRate),Number(b.fullVideoWatchedRate))*0.20+
      weightedRate(Number(row.averageWatchTime),Number(b.averageWatchTime))*0.25+
      weightedRate(Number(row.shares),Number(b.shares))*0.20+
      weightedRate(Number(row.comments),Number(b.comments))*0.15+
      weightedRate(Number(row.likes),Number(b.likes))*0.10+
      weightedRate(Number(row.search),Number(b.search))*0.10
    );
  }
  if(network==="instagram"){
    return clamp(
      weightedRate(Number(row.retention),Number(b.retention))*0.25+
      weightedRate(Number(row.shares)+Number(row.reposts),Number(b.shares)+Number(b.reposts))*0.20+
      weightedRate(Number(row.comments),Number(b.comments))*0.15+
      weightedRate(Number(row.saved),Number(b.saved))*0.10+
      weightedRate(Number(row.reach),Number(b.reach))*0.10+
      weightedRate(Number(row.views),Number(b.views))*0.10+
      weightedRate(Number(row.interactions),Number(b.interactions))*0.05+
      50*0.05
    );
  }
  return clamp(
    weightedRate(Number(row.chooseToWatch),Number(b.chooseToWatch))*0.30+
    weightedRate(Number(row.watchPercentage||row.averageViewDuration),Number(b.watchPercentage||b.averageViewDuration))*0.30+
    weightedRate(Number(row.shares),Number(b.shares))*0.15+
    weightedRate(Number(row.comments),Number(b.comments))*0.10+
    weightedRate(Number(row.likes),Number(b.likes))*0.10+
    50*0.05
  );
}
async function readJson(key:string,fallback:any){
  try{
    const f=s3.file(key);
    if(!(await f.exists())) return fallback;
    return JSON.parse(await f.text());
  }catch{return fallback;}
}
async function writeJson(key:string,data:any){
  await s3.write(key,JSON.stringify(data,null,2),{type:"application/json",acl:"private",cacheControl:"private,no-store"});
}
async function dailyRun(){
  const now=new Date();
  const schedule=await readJson("optimizer/schedule.json",{posts:[]});
  const analytics=await readJson("optimizer/analytics.json",{facebook:[],tiktok:[],instagram:[],youtube:[],bluesky:[]});
  const history=await readJson("memory/creative-index.json",{ideas:[],hooks:[],captions:[],winningFormats:[],dailyReports:[],innovationCycles:[],experimentMemory:[],formatMemory:[],audienceSignals:[],communityInbox:[],communityReplies:[],communityLearning:[]});
  const innovationPlan=buildInnovationPlan(schedule.posts||[],history,now);
  const experiments=buildExperimentLab(schedule.posts||[],history,now);
  const audienceSignals=extractCommentSignals(analytics);
  const pendingComments=buildCommunityBatch((analytics.comments||analytics.communityComments||[]),history);
  const fatigue=formatFatigue(schedule.posts||[],history);

  const mediaReuse=mediaReuseAudit(schedule.posts||[]);
  const publicationAudit=(schedule.posts||[]).map((p:any,i:number)=>{
    const _evolution=innovationPlan[i%Math.max(innovationPlan.length,1)];
    const id=String(p.id||p.uuid||createHash("sha1").update(JSON.stringify(p)).digest("hex").slice(0,10));
    const potential=postPotential(p);
    const networks=postNetworks(p);
    const reuse=mediaReuse.get(id)||{networks,repeatedOnSameNetwork:false,sameNetworkMatches:[],crossNetworkVariantReview:false,crossNetworkMatches:[]};
    const captionNetworks=networks.length?networks:["facebook"];
    const creativeCaptions=captionNetworks.map(network=>({network,text:makeCaption({...p,_evolution},network,i)}));
    const warnings=[
      !p.hasMusic?"MUSIC_MISSING":null,
      !p.hasCTA?"CTA_WEAK":null,
      p.mediaValid===false?"MEDIA_INVALID":null,
      p.duplicateRisk===true?"DUPLICATE_RISK":null,
      reuse.repeatedOnSameNetwork?"MEDIA_REUSED_WITHIN_14_DAYS":null,
      reuse.crossNetworkVariantReview?"CROSS_NETWORK_VARIANT_REVIEW":null
    ].filter(Boolean);
    const decision=reuse.repeatedOnSameNetwork?"REWORK":potential>=85?"GO":potential>=70?"TEST":"REWORK";
    return {
      id,
      network:reuse.networks.length===1?reuse.networks[0]:reuse.networks.length>1?"multi-network":"unknown",
      networks:reuse.networks,
      date:p.date||p.publicationDate?.dateTime||p.dateTime||p.publicationDate||null,
      title:p.title||"",
      potential:Number(potential.toFixed(1)),
      decision,
      mediaReuse:reuse,
      council:councilReview({...p,_evolution},_evolution,history),
      creativeCaption:creativeCaptions[0]?.text||"",
      creativeCaptions,
      warnings
    };
  });

    const performance:any={};
  for(const network of ["facebook","tiktok","instagram","youtube","bluesky"]){
    performance[network]=(analytics[network]||[]).map((row:any)=>{
      const idx=breakthroughFromPerformance(row,network);
      return {
        id:row.id||row.date||null,
        breakthroughIndex:Number(idx.toFixed(1)),
        interpretation:idx>=85?"WINNER":idx>=70?"STRONG":idx>=55?"RETEST":"WEAK",
        evidence:"comparison against stored network baseline; not a platform guarantee"
      };
    });
  }

  const winnerRows=Object.values(performance).flat().filter((item:any)=>item.breakthroughIndex>=85);
  const creativePacks=(schedule.posts||[]).slice(0,12).map((post:any,index:number)=>{
    const evolution=innovationPlan[index%Math.max(innovationPlan.length,1)];
    const networks=postNetworks(post).length?postNetworks(post):["facebook"];
    return {
      id:post.id||post.uuid||index,
      networks,
      topic:topicOf(post),
      evolution,
      variants:networks.map((network:string)=>({
        network,
        captions:[
          {style:"cinematic",text:makeCaption({...post,cinematic:true,_evolution:evolution},network,index)},
          {style:"debate",text:makeCaption({...post,_evolution:evolution},network,index+1)},
          {style:"community",text:makeCaption({...post,community:true,_evolution:evolution},network,index+2)}
        ]
      }))
    };
  });

  const report={
    agent:"Austine",version:VERSION,brand:BRAND,generatedAt:now.toISOString(),day:now.toISOString().slice(0,10),mode:"daily-review",
    publicationAudit,networkPerformance:performance,creativePacks,winners:winnerRows,innovationPlan,
    council:publicationAudit.map((x:any)=>({id:x.id,network:x.network,verdict:x.council.verdict,total:x.council.total,weakestRole:x.council.weakestRole})),
    experiments, audienceSignals, fatigue, contentDNA:contentDNA(schedule.posts||[],performance,winnerRows),
    accountProfiles:ACCOUNT_PROFILES,
    communityPolicy:COMMUNITY_POLICY,
    communityQueue:pendingComments,
    communityStats:communityStats(pendingComments),
    evolutionVerdict:evolutionVerdict(publicationAudit.map((x:any)=>x.council),experiments,fatigue),
    evolutionEngine:{mode:"perpetual-evolution",mandate:EVOLUTION_ENGINE.mandate,pillars:EVOLUTION_ENGINE.pillars},
    operatingRules:{
      "01":"No duplicate idea/hook/caption/visual before scheduling.",
      "02":"Every publication must have a purpose: discovery, identity, debate, community or conversion.",
      "03":"Each network gets its own wording and packaging.",
      "04":"Estimated breakthrough index is not a probability; it is a decision score based on current evidence.",
      "05":"Published content feeds the creative memory so winners generate controlled variations.",
      "06":"PERPETUAL EVOLUTION: every cycle must introduce at least one meaningful novelty in concept, angle, rhythm, sound design, visual treatment or audience interaction.",
      "07":"Never copy a trend 1:1. Extract the signal, mutate the execution, protect the Big Morning Starr signature.",
      "08":"Novelty without quality is rejected: an idea must be both new and captivating.",
      "09":"Actively create recurring universes, episodic stories and recognizable visual signatures.",
      "10":"When performance data contradicts the current formula, learn and redesign instead of repeating the old winner.",
      "11":"Austine Council: every strong idea is challenged by creative, cinema, sound, audience, culture, strategy and ruthless-critic roles.",
      "12":"Experimental Lab: reserve capacity for controlled experiments; winners are not copied, they are mutated.",
      "13":"Content DNA: extract recurring traits from winning content and use them to guide, not imprison, future creation.",
      "14":"Fatigue control: when a format saturates, reduce repetition and force a new execution.",
      "15":"Audience loop: meaningful comment signals become briefs for future episodes.",
      "16":"Community mode: every account has its own voice, pacing, vocabulary, emoji policy and boundaries.",
      "17":"Never answer two different users with the same canned sentence when their comments contain different meaning.",
      "18":"Questions and genuine requests get conversation-first replies; criticism gets calm acknowledgement; spam is ignored.",
      "19":"Sensitive/high-conflict topics are routed to human review instead of autonomous posting.",
      "20":"Every approved reply feeds community memory so Austine can learn which responses create deeper conversations."
    },
    nextActions:{
      createVariations:winnerRows.length,
      rework:publicationAudit.filter((x:any)=>x.decision==="REWORK").length,
      blocked:publicationAudit.filter((x:any)=>x.warnings.includes("MEDIA_INVALID")).length,
      repeatedMedia:publicationAudit.filter((x:any)=>x.warnings.includes("MEDIA_REUSED_WITHIN_14_DAYS")).length,
      platformVariantReviews:publicationAudit.filter((x:any)=>x.warnings.includes("CROSS_NETWORK_VARIANT_REVIEW")).length,
      trendSlotsReserved:true
    }
  };
  history.dailyReports=[report,...history.dailyReports].slice(0,90);
  history.captions=[...creativePacks.flatMap((x:any)=>x.variants.map((v:any)=>v.text)),...(history.captions||[])].slice(0,500);
  history.innovationCycles=[...innovationPlan,...(history.innovationCycles||[])].slice(0,120);
  history.experimentMemory=[...experiments,...(history.experimentMemory||[])].slice(0,200);
  history.formatMemory=[...publicationAudit.flatMap((item:any)=>item.networks.map((network:string)=>({signature:network+"|"+topicOf(item)+"|"+styleFor(item,0),date:item.date||now.toISOString()}))),...(history.formatMemory||[])].slice(0,120);
  history.audienceSignals=[...audienceSignals,...(history.audienceSignals||[])].slice(0,120);
  history.communityInbox=[...pendingComments,...(history.communityInbox||[])].slice(0,300);
  history.communityReplies=[...pendingComments.filter((x:any)=>x.action==="REPLY").map((x:any)=>({id:x.id,network:x.network,text:x.text,reply:x.reply,createdAt:new Date().toISOString()})),...(history.communityReplies||[])].slice(0,300);
  history.communityLearning=[...pendingComments.map((x:any)=>({id:x.id,signal:x.learningSignal,intent:x.classification.intent,network:x.network})),...(history.communityLearning||[])].slice(0,300);
  await writeJson("optimizer/daily-latest.json",report);
  await writeJson("memory/creative-index.json",history);
  return report;
}
class AustineRequestBodyError extends Error {
  status:number;
  constructor(message:string,status=400){super(message);this.status=status;}
}

async function readAustineJsonBody(req:Request,maxBytes:number):Promise<any>{
  const contentType=(req.headers.get("content-type")||"").toLowerCase();
  if(!contentType.includes("application/json")){
    throw new AustineRequestBodyError("Content-Type application/json is required",415);
  }
  const declared=Number(req.headers.get("content-length")||0);
  if(Number.isFinite(declared)&&declared>maxBytes){
    throw new AustineRequestBodyError("Request body exceeds the size limit",413);
  }
  const reader=req.body?.getReader();
  if(!reader) throw new AustineRequestBodyError("A JSON request body is required",400);
  const chunks:Uint8Array[]=[];
  let total=0;
  while(true){
    const part=await reader.read();
    if(part.done) break;
    total+=part.value.byteLength;
    if(total>maxBytes){
      await reader.cancel();
      throw new AustineRequestBodyError("Request body exceeds the size limit",413);
    }
    chunks.push(part.value);
  }
  const bytes=new Uint8Array(total);
  let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  let parsed:any;
  try{parsed=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));}
  catch{throw new AustineRequestBodyError("Request body must be valid UTF-8 JSON",400);}
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed)){
    throw new AustineRequestBodyError("The JSON body must be an object",400);
  }
  return parsed;
}

function requestBodyError(error:any):Response{
  const status=Number(error?.status)||400;
  return Response.json({ok:false,error:status===413?"payload_too_large":String(error?.message||"invalid_request")},{
    status,
    headers:{"cache-control":"no-store"}
  });
}

function methodNotAllowed(allow:string):Response{
  return Response.json({ok:false,error:"method_not_allowed",allow},{
    status:405,
    headers:{"allow":allow,"cache-control":"no-store"}
  });
}

function isRecord(value:any):boolean{
  return Boolean(value)&&typeof value==="object"&&!Array.isArray(value);
}

function austineTokenMatches(expected:string, supplied:string):boolean {
  const encoder = new TextEncoder();
  const left = encoder.encode(expected);
  const right = encoder.encode(supplied);
  const length = Math.max(left.length, right.length);
  let difference = left.length ^ right.length;
  for (let i = 0; i < length; i++) {
    difference |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return length > 0 && difference === 0;
}

function authorizeAustineAdmin(req:Request):Response|null {
  const expected = String(Bun.env.AUSTINE_ADMIN_API_TOKEN || "");
  if (!expected) {
    return Response.json({ok:false,error:"admin_api_not_configured"}, {
      status:503,
      headers:{"cache-control":"no-store"}
    });
  }
  const authorization = req.headers.get("authorization") || "";
  if (!authorization.startsWith("Bearer ") ||
      !austineTokenMatches(expected, authorization.slice(7))) {
    return Response.json({ok:false,error:"unauthorized"}, {
      status:401,
      headers:{"cache-control":"no-store","www-authenticate":"Bearer"}
    });
  }
  return null;
}

async function handler(req:Request){
  const u=new URL(req.url);
  if (u.pathname !== "/health") {
    const denied=authorizeAustineAdmin(req);
    if(denied) return denied;
  }

  if(u.pathname==="/health"){
    if(req.method!=="GET") return methodNotAllowed("GET");
    return Response.json({ok:true,agent:"Austine Daily Brain",version:VERSION,mode:"health-only"});
  }

  if(u.pathname==="/run"){
    if(req.method!=="POST") return methodNotAllowed("POST");
    return Response.json({ok:true,report:await dailyRun()},{headers:{"cache-control":"no-store"}});
  }

  if(u.pathname==="/evolve"){
    if(req.method!=="POST") return methodNotAllowed("POST");
    const report=await dailyRun();
    return Response.json({
      ok:true,agent:"Austine",version:VERSION,mode:"perpetual-evolution",
      evolutionVerdict:report.evolutionVerdict,
      topExperiments:report.experiments.slice(0,10),
      fatigue:report.fatigue.slice(0,10),
      audienceSignals:report.audienceSignals.slice(0,10)
    },{headers:{"cache-control":"no-store"}});
  }

  if(u.pathname==="/community/profile"){
    if(req.method!=="GET") return methodNotAllowed("GET");
    const network=(u.searchParams.get("network")||"instagram").toLowerCase();
    if(!Object.prototype.hasOwnProperty.call(ACCOUNT_PROFILES,network)){
      return Response.json({ok:false,error:"unsupported_network"},{status:400});
    }
    return Response.json({ok:true,profile:ACCOUNT_PROFILES[network],policy:COMMUNITY_POLICY},{headers:{"cache-control":"no-store"}});
  }

  if(u.pathname==="/community/reply"){
    if(req.method!=="POST") return methodNotAllowed("POST");
    try{
      const body=await readAustineJsonBody(req,32*1024);
      if(!isRecord(body.comment)||typeof body.comment.text!=="string"||body.comment.text.length>1000){
        throw new AustineRequestBodyError("comment.text is required and must be at most 1000 characters");
      }
      const network=String(body.network||body.comment.network||"").toLowerCase();
      if(!Object.prototype.hasOwnProperty.call(ACCOUNT_PROFILES,network)){
        throw new AustineRequestBodyError("unsupported_network");
      }
      const history=await readJson("memory/creative-index.json",{innovationCycles:[]});
      const decision=buildReplyDecision({...body.comment,network},history);
      return Response.json({ok:true,decision},{headers:{"cache-control":"no-store"}});
    }catch(error){return requestBodyError(error);}
  }

  if(u.pathname==="/community/ingest"){
    if(req.method!=="POST") return methodNotAllowed("POST");
    try{
      const body=await readAustineJsonBody(req,256*1024);
      const incoming=Array.isArray(body.comments)?body.comments:(body.comment?[body.comment]:[]);
      if(incoming.length<1||incoming.length>100){
        throw new AustineRequestBodyError("comments must contain between 1 and 100 items");
      }
      for(const comment of incoming){
        if(!isRecord(comment)||typeof (comment.text||comment.message)!=="string"||String(comment.text||comment.message).length>1000){
          throw new AustineRequestBodyError("each comment must contain text of at most 1000 characters");
        }
        const network=String(comment.network||comment.platform||"instagram").toLowerCase();
        if(!Object.prototype.hasOwnProperty.call(ACCOUNT_PROFILES,network)){
          throw new AustineRequestBodyError("unsupported_network");
        }
      }
      const history=await readJson("memory/creative-index.json",{innovationCycles:[],communityInbox:[],communityReplies:[],communityLearning:[]});
      const decisions=buildCommunityBatch(incoming,history);
      history.communityInbox=[...decisions,...(history.communityInbox||[])].slice(0,300);
      history.communityReplies=[
        ...decisions.filter((x:any)=>x.action==="REPLY").map((x:any)=>({id:x.id,network:x.network,text:x.text,reply:x.reply,createdAt:new Date().toISOString()})),
        ...(history.communityReplies||[])
      ].slice(0,300);
      history.communityLearning=[
        ...decisions.map((x:any)=>({id:x.id,signal:x.learningSignal,intent:x.classification.intent,network:x.network})),
        ...(history.communityLearning||[])
      ].slice(0,300);
      await writeJson("memory/creative-index.json",history);
      return Response.json({ok:true,mode:"reply-ready",decisions,stats:communityStats(decisions),nextAction:"Connect a supported social write adapter to execute REPLY decisions."},{headers:{"cache-control":"no-store"}});
    }catch(error){return requestBodyError(error);}
  }

  if(u.pathname==="/community/queue"){
    if(req.method!=="GET") return methodNotAllowed("GET");
    const history=await readJson("memory/creative-index.json",{communityInbox:[]});
    return Response.json({ok:true,profileMap:ACCOUNT_PROFILES,policy:COMMUNITY_POLICY,queue:(history.communityInbox||[]).slice(0,100)},{headers:{"cache-control":"no-store"}});
  }

  if(u.pathname==="/ingest"){
    if(req.method!=="POST") return methodNotAllowed("POST");
    try{
      const body=await readAustineJsonBody(req,1024*1024);
      if(!body.schedule&&!body.analytics) throw new AustineRequestBodyError("schedule or analytics is required");
      if(body.schedule){
        if(!isRecord(body.schedule)||!Array.isArray(body.schedule.posts)||body.schedule.posts.length>300){
          throw new AustineRequestBodyError("schedule.posts must be an array containing at most 300 posts");
        }
      }
      if(body.analytics){
        if(!isRecord(body.analytics)) throw new AustineRequestBodyError("analytics must be an object");
        for(const [network,rows] of Object.entries(body.analytics)){
          if(!Array.isArray(rows)||rows.length>5000){
            throw new AustineRequestBodyError("analytics."+network+" must be an array containing at most 5000 rows");
          }
        }
      }
      if(body.schedule) await writeJson("optimizer/schedule.json",body.schedule);
      if(body.analytics) await writeJson("optimizer/analytics.json",body.analytics);
      return Response.json({ok:true,ingested:true,report:await dailyRun()},{headers:{"cache-control":"no-store"}});
    }catch(error){return requestBodyError(error);}
  }

  if(u.pathname==="/generate"){
    if(req.method!=="GET") return methodNotAllowed("GET");
    const network=(u.searchParams.get("network")||"facebook").toLowerCase();
    const topic=(u.searchParams.get("topic")||"culture").slice(0,80);
    const title=(u.searchParams.get("title")||"Morning Starr Morgan").slice(0,160);
    if(!Object.prototype.hasOwnProperty.call(ACCOUNT_PROFILES,network)){
      return Response.json({ok:false,error:"unsupported_network"},{status:400});
    }
    const body={network,topic,title};
    return Response.json({ok:true,topic:body.topic,variants:[
      makeCaption({...body,cinematic:true},body.network,0),
      makeCaption({...body,community:true},body.network,1),
      makeCaption(body,body.network,2)
    ]},{headers:{"cache-control":"no-store"}});
  }

  return Response.json({ok:false,error:"not_found"},{status:404});
}
if ((Bun.env.AUSTINE_RUN_MODE || "cron") === "http") {
  Bun.serve({port:Number(Bun.env.PORT||3000),fetch:handler});
} else {
  try {
    const report = await dailyRun();
    console.log(JSON.stringify({
      agent:"Austine Daily Brain",
      version:VERSION,
      ok:true,
      mode:"cron",
      generatedAt:report.generatedAt,
      day:report.day,
      postsReviewed:(report.publicationAudit||[]).length,
      creativePacks:(report.creativePacks||[]).length,
      communityItems:(report.communityQueue||[]).length,
      evolutionVerdict:report.evolutionVerdict
    }));
  } catch (error) {
    console.error(JSON.stringify({agent:"Austine Daily Brain",ok:false,error:String(error)}));
    throw error;
  }
}