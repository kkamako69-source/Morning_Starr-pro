import ffmpegPath from "ffmpeg-static";
import { S3Client } from "bun";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";

const VERSION = "4.4";
const activeBuilds = new Set<string>();
const DEFAULT_MEDIA_SOURCE_HOSTS = new Set([
  "static.metricool.com",
  "cdn.pixabay.com",
  "pixabay.com",
  "www.pixabay.com"
]);
const ALLOWED_XFADE_TRANSITIONS = new Set([
  "fade","fadeblack","fadewhite","wipeleft","wiperight","wipeup","wipedown",
  "slideleft","slideright","slideup","slidedown","circleopen","circleclose","dissolve","pixelize"
]);
const FFMPEG_TIMEOUT_MS = 180000;

class MediaRequestBodyError extends Error {
  status:number;
  constructor(message:string,status=400){super(message);this.status=status;}
}

async function readMediaJsonBody(req:Request,maxBytes:number):Promise<any>{
  if(!(req.headers.get("content-type")||"").toLowerCase().includes("application/json")){
    throw new MediaRequestBodyError("Content-Type application/json is required",415);
  }
  const declared=Number(req.headers.get("content-length")||0);
  if(Number.isFinite(declared)&&declared>maxBytes){
    throw new MediaRequestBodyError("Request body exceeds the size limit",413);
  }
  const reader=req.body?.getReader();
  if(!reader) throw new MediaRequestBodyError("A JSON request body is required",400);
  const chunks:Uint8Array[]=[];
  let total=0;
  while(true){
    const part=await reader.read();
    if(part.done) break;
    total+=part.value.byteLength;
    if(total>maxBytes){
      await reader.cancel();
      throw new MediaRequestBodyError("Request body exceeds the size limit",413);
    }
    chunks.push(part.value);
  }
  const bytes=new Uint8Array(total);
  let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  let parsed:any;
  try{parsed=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));}
  catch{throw new MediaRequestBodyError("Request body must be valid UTF-8 JSON",400);}
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed)){
    throw new MediaRequestBodyError("The JSON body must be an object",400);
  }
  return parsed;
}

function mediaMethodNotAllowed(allow:string):Response{
  return Response.json({ok:false,error:"method_not_allowed",allow},{
    status:405,
    headers:{"allow":allow,"cache-control":"no-store"}
  });
}

function mediaBodyError(error:any):Response{
  const status=Number(error?.status)||400;
  return Response.json({ok:false,error:status===413?"payload_too_large":String(error?.message||"invalid_request")},{
    status,
    headers:{"cache-control":"no-store"}
  });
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

function allowedMediaHosts():Set<string> {
  const configured = String(Bun.env.AUSTINE_MEDIA_ALLOWED_HOSTS || "")
    .split(",")
    .map((host) => host.trim().toLowerCase().replace(/\.$/, ""))
    .filter(Boolean);
  return new Set([...DEFAULT_MEDIA_SOURCE_HOSTS, ...configured]);
}

function validateMediaSourceUrl(rawUrl:string):string {
  let parsed:URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid media source URL");
  }
  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (parsed.protocol !== "https:" || parsed.username || parsed.password ||
      (parsed.port && parsed.port !== "443") ||
      !host || host === "localhost" || host.endsWith(".localhost") ||
      host.startsWith("[") || /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host)) {
    throw new Error("Media sources must use HTTPS on an approved public hostname");
  }
  if (!allowedMediaHosts().has(host)) {
    throw new Error("Media source hostname is not in AUSTINE_MEDIA_ALLOWED_HOSTS");
  }
  return parsed.toString();
}

async function fetchMediaBytes(rawUrl:string, maxBytes:number):Promise<Uint8Array> {
  let currentUrl = validateMediaSourceUrl(rawUrl);
  for (let redirectCount = 0; redirectCount <= 3; redirectCount++) {
    const response = await fetch(currentUrl, {
      headers:{"user-agent":"Austine-Media-Master/4.4"},
      redirect:"manual",
      signal:AbortSignal.timeout(20000)
    });
    if ([301,302,303,307,308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location || redirectCount === 3) {
        throw new Error("Media source redirect limit exceeded");
      }
      currentUrl = validateMediaSourceUrl(new URL(location, currentUrl).toString());
      continue;
    }
    if (!response.ok) throw new Error("Source fetch failed: " + response.status);
    const declaredLength = Number(response.headers.get("content-length") || 0);
    if (declaredLength > maxBytes) throw new Error("Media source exceeds the size limit");
    const reader = response.body?.getReader();
    if (!reader) {
      const buffer = new Uint8Array(await response.arrayBuffer());
      if (buffer.byteLength > maxBytes) throw new Error("Media source exceeds the size limit");
      return buffer;
    }
    const chunks:Uint8Array[] = [];
    let total = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error("Media source exceeds the size limit");
      }
      chunks.push(part.value);
    }
    const result = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return result;
  }
  throw new Error("Media source redirect limit exceeded");
}
const s3 = new S3Client({
  accessKeyId: Bun.env.AUSTINE_S3_ACCESS_KEY_ID,
  secretAccessKey: Bun.env.AUSTINE_S3_SECRET_ACCESS_KEY,
  bucket: Bun.env.AUSTINE_S3_BUCKET,
  endpoint: Bun.env.AUSTINE_S3_ENDPOINT,
  region: Bun.env.AUSTINE_S3_REGION || "auto"
});

async function bytes(url:string){
  return await fetchMediaBytes(url, 30 * 1024 * 1024);
}

async function resolvePixabayAudio(pageUrl:string){
  const parsed = new URL(pageUrl);
  if (parsed.protocol !== "https:" ||
      !["pixabay.com","www.pixabay.com"].includes(parsed.hostname.toLowerCase())) {
    throw new Error("Music page must be an approved Pixabay HTTPS page");
  }
  const html = new TextDecoder().decode(await fetchMediaBytes(pageUrl, 1500000));
  const candidates=[...html.matchAll(/https:\/\/cdn\.pixabay\.com\/audio\/[^"'\s<]+\.mp3[^"'\s<]*/g)].map(m=>m[0]);
  if(candidates[0]) return candidates[0];
  const marker="https://cdn.pixabay.com/audio/";
  const start=html.indexOf(marker);
  if(start>=0){
    const tail=html.slice(start);
    const stop=tail.search(/["'\s<]/);
    const url=tail.slice(0,stop>0?stop:tail.length);
    if(url.includes(".mp3")) return url;
  }
  throw new Error("No MP3 URL found on music page");
}

function run(args:string[], timeoutMs=FFMPEG_TIMEOUT_MS){
  return new Promise<void>((resolve,reject)=>{
    const p=Bun.spawn([ffmpegPath!,...args],{stdout:"ignore",stderr:"pipe"});
    const stderrPromise = p.stderr
      ? new Response(p.stderr).text().catch(()=> "")
      : Promise.resolve("");
    let timedOut = false;
    let forceKillTimer:ReturnType<typeof setTimeout>|undefined;
    const timeout = setTimeout(()=>{
      timedOut = true;
      try { p.kill("SIGTERM"); } catch {}
      forceKillTimer = setTimeout(()=>{
        try { if (p.exitCode === null) p.kill("SIGKILL"); } catch {}
      },2000);
    },timeoutMs);
    p.exited.then(async code=>{
      clearTimeout(timeout);
      if(forceKillTimer) clearTimeout(forceKillTimer);
      const stderr = (await stderrPromise).slice(-4000).trim();
      if(timedOut){
        reject(new Error("ffmpeg timed out after "+timeoutMs+"ms"+(stderr?": "+stderr:"")));
      }else if(code===0){
        resolve();
      }else{
        reject(new Error("ffmpeg failed: "+code+(stderr?": "+stderr:"")));
      }
    },error=>{
      clearTimeout(timeout);
      if(forceKillTimer) clearTimeout(forceKillTimer);
      reject(error);
    });
  });
}

function validateMediaPayload(data:Uint8Array, sourceUrl:string):boolean {
  const pathname = new URL(sourceUrl).pathname.toLowerCase();
  const extension = pathname.slice(pathname.lastIndexOf("."));
  const ascii = (start:number,end:number) => String.fromCharCode(...data.subarray(start,end));
  const isPng = data.length >= 8 && data[0] === 0x89 &&
    ascii(1,4) === "PNG" && data[4] === 0x0d && data[5] === 0x0a &&
    data[6] === 0x1a && data[7] === 0x0a;
  const isJpeg = data.length >= 3 && data[0] === 0xff &&
    data[1] === 0xd8 && data[2] === 0xff;
  const isWebp = data.length >= 12 && ascii(0,4) === "RIFF" &&
    ascii(8,12) === "WEBP";
  const isMp4 = data.length >= 12 && ascii(4,8) === "ftyp";
  const supported =
    (extension === ".png" && isPng) ||
    ((extension === ".jpg" || extension === ".jpeg") && isJpeg) ||
    (extension === ".webp" && isWebp) ||
    (extension === ".mp4" && isMp4);
  if (!supported) {
    throw new Error("Unsupported or malformed media file; expected a matching PNG, JPEG, WEBP or MP4 file");
  }
  return extension !== ".mp4";
}

function validateAudioPayload(data:Uint8Array, sourceUrl:string):void {
  const pathname = new URL(sourceUrl).pathname.toLowerCase();
  const extension = pathname.slice(pathname.lastIndexOf("."));
  const ascii = (start:number,end:number) => String.fromCharCode(...data.subarray(start,end));
  const isMp3 = data.length >= 3 &&
    (ascii(0,3) === "ID3" || (data[0] === 0xff && (data[1] & 0xe0) === 0xe0));
  const isWav = data.length >= 12 && ascii(0,4) === "RIFF" && ascii(8,12) === "WAVE";
  const isFlac = data.length >= 4 && ascii(0,4) === "fLaC";
  const isM4a = data.length >= 12 && ascii(4,8) === "ftyp";
  const supported =
    (extension === ".mp3" && isMp3) ||
    (extension === ".wav" && isWav) ||
    (extension === ".flac" && isFlac) ||
    ((extension === ".m4a" || extension === ".mp4") && isM4a);
  if (!supported) {
    throw new Error("Unsupported or malformed audio file; expected MP3, WAV, FLAC or M4A");
  }
}

async function makeClip(raw:string,clip:string,isImage:boolean,seconds:number){
  const vf="scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30";
  if(isImage){
    await run(["-y","-filter_threads","1","-loop","1","-i",raw,"-t",String(seconds),"-vf",vf,"-an","-c:v","libx264","-threads","1","-preset","ultrafast","-crf","22","-pix_fmt","yuv420p",clip]);
  }else{
    // Loop short source videos so every segment reaches the requested duration.
    await run(["-y","-filter_threads","1","-stream_loop","-1","-i",raw,"-t",String(seconds),"-vf",vf,"-an","-c:v","libx264","-threads","1","-preset","ultrafast","-crf","22","-pix_fmt","yuv420p",clip]);
  }
}

async function joinClips(clips:string[],out:string,seconds:number,transition:string){
  if(clips.length===1){
    await run(["-y","-i",clips[0],"-c","copy",out]);
    return seconds;
  }
  const inputs=clips.flatMap(c=>["-i",c]);
  const pieces:string[]=[];
  for(let i=1;i<clips.length;i++){
    const left=i===1?"[0:v]":"[v"+String(i-1)+"]";
    const right="["+String(i)+":v]";
    const offset=(seconds*i)-0.4*i;
    pieces.push(left+right+"xfade=transition="+transition+":duration=0.4:offset="+offset.toFixed(3)+"[v"+String(i)+"]");
  }
  const last="[v"+String(clips.length-1)+"]";
  await run(["-y","-filter_complex_threads","1",...inputs,"-filter_complex",pieces.join(";"),"-map",last,"-an","-c:v","libx264","-threads","1","-preset","ultrafast","-crf","22","-pix_fmt","yuv420p",out]);
  return seconds*clips.length-0.4*(clips.length-1);
}

async function build(key:string,vids:string[],music:string,segmentSeconds:number,transition:string){
  if(vids.length<1||vids.length>3) throw new Error("Use between 1 and 3 sources");
  if(segmentSeconds<8||segmentSeconds>30) throw new Error("segment must be between 8 and 30 seconds");
  const dir=await mkdtemp(join(tmpdir(),"austine-"));
  try{
    const clips:string[]=[];
    for(let i=0;i<vids.length;i++){
      const src=vids[i];
      const sourceBytes = await bytes(src);
      const isImage = validateMediaPayload(sourceBytes,src);
      const raw=join(dir,"raw-"+i+(isImage?".img":".mp4"));
      const clip=join(dir,"clip-"+i+".mp4");
      await writeFile(raw,sourceBytes,{flag:"wx"});
      await makeClip(raw,clip,isImage,segmentSeconds);
      clips.push(clip);
    }
    const joined=join(dir,"joined.mp4");
    const finalDuration=await joinClips(clips,joined,segmentSeconds,transition);
    const audioUrl=music==="original"?null:(music.includes("pixabay.com/music/")?await resolvePixabayAudio(music):music);
    const audioPath=join(dir,"music.wav");
    if(music==="original"){
      // Create an original, royalty-free synthetic instrumental locally with FFmpeg filters.
      const d=String(finalDuration);
      const graph="[0:a]volume='if(lt(mod(t,0.5),0.13),0.72*exp(-mod(t,0.5)*20),0)'[kick];"
        +"[1:a]volume='if(lt(mod(t,0.25),0.045),0.08*exp(-mod(t,0.25)*30),0)'[hat];"
        +"[2:a]volume='if(between(mod(t,1),0.5,0.64),0.22*exp(-(mod(t,1)-0.5)*20),0)'[snare];"
        +"[3:a]volume=0.05[pad];[4:a]volume=0.025[lead];"
        +"[kick][hat][snare][pad][lead]amix=inputs=5:normalize=0,alimiter=limit=0.8[a]";
      await run(["-y","-filter_complex_threads","1",
        "-f","lavfi","-i","sine=frequency=55:sample_rate=48000:duration="+d,
        "-f","lavfi","-i","anoisesrc=color=white:amplitude=0.25:sample_rate=48000:duration="+d,
        "-f","lavfi","-i","anoisesrc=color=white:amplitude=0.35:sample_rate=48000:duration="+d,
        "-f","lavfi","-i","sine=frequency=110:sample_rate=48000:duration="+d,
        "-f","lavfi","-i","sine=frequency=220:sample_rate=48000:duration="+d,
        "-filter_complex",graph,"-map","[a]","-t",d,"-ar","48000","-ac","2","-c:a","pcm_s16le",audioPath]);
    }else{
      const audioBytes = await bytes(audioUrl!);
      validateAudioPayload(audioBytes,audioUrl!);
      await writeFile(audioPath,audioBytes,{flag:"wx"});
    }
    const out=join(dir,"master.mp4");
    const fadeOutStart=Math.max(0,finalDuration-1.2);
    await run(["-y","-i",joined,"-stream_loop","-1","-i",audioPath,"-t",String(finalDuration),"-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","aac","-b:a","192k","-af","volume=0.68,afade=t=in:st=0:d=0.7,afade=t=out:st="+fadeOutStart.toFixed(2)+":d=1.2","-movflags","+faststart",out]);
    const data=await Bun.file(out).arrayBuffer();
    const objectKey="masters/"+key+".mp4";
    await s3.write(objectKey,data,{type:"video/mp4",cacheControl:"private,no-store"});
    const manifest={
      agent:"Austine",version:VERSION,createdAt:new Date().toISOString(),master:key,
      durationSeconds:Number(finalDuration.toFixed(2)),segmentSeconds,sourceCount:vids.length,transition,
      sources:vids,musicPage:music,resolvedAudioUrl:music==="original"?null:(music.includes("pixabay.com/music/")?audioUrl:null),
      audioPolicy:music==="original"?"Original synthetic instrumental generated locally by FFmpeg; no third-party audio sample.":"Music embedded in master; keep source/license reference with the publication record",
      purpose:"original cross-platform master; network-specific packaging must happen after this stage"
    };
    await s3.write("masters/"+key+".json",JSON.stringify(manifest,null,2),{type:"application/json",cacheControl:"private,no-store"});
    return {
      url:s3.presign(objectKey,{expiresIn:7*24*60*60}),
      manifestUrl:s3.presign("masters/"+key+".json",{expiresIn:7*24*60*60}),
      finalDuration:Number(finalDuration.toFixed(2))
    };
  }finally{await rm(dir,{recursive:true,force:true});}
}

async function handler(req:Request){
  const u=new URL(req.url);
  if(u.pathname!=="/health"){
    const denied=authorizeAustineAdmin(req);
    if(denied) return denied;
  }

  if(u.pathname==="/health"){
    if(req.method!=="GET") return mediaMethodNotAllowed("GET");
    return Response.json({ok:true,agent:"Austine Media Master",version:VERSION});
  }

  if(u.pathname==="/build"){
    if(req.method!=="POST") return mediaMethodNotAllowed("POST");
    try{
      const body=await readMediaJsonBody(req,16*1024);
      if(!Array.isArray(body.videos)||body.videos.length<1||body.videos.length>3||
         body.videos.some((value:any)=>typeof value!=="string"||value.length>2048)){
        throw new MediaRequestBodyError("videos must contain between 1 and 3 HTTPS source URLs");
      }
      if(typeof body.music!=="string"||body.music.length>2048||!body.music.trim()){
        throw new MediaRequestBodyError("music must be 'original' or an approved HTTPS source URL");
      }
      const vids=body.videos.map((value:string)=>validateMediaSourceUrl(value));
      const music=body.music==="original"?body.music:validateMediaSourceUrl(body.music);
      const segment=Number(body.segmentSeconds??15);
      if(!Number.isInteger(segment)||segment<8||segment>30){
        throw new MediaRequestBodyError("segmentSeconds must be an integer between 8 and 30");
      }
      const transition=String(body.transition||"fade").toLowerCase();
      if(!ALLOWED_XFADE_TRANSITIONS.has(transition)){
        throw new MediaRequestBodyError("Unsupported transition");
      }
      const requestedKey=body.key==null?null:String(body.key);
      if(requestedKey&&!/^[a-f0-9]{24}$/.test(requestedKey)){
        throw new MediaRequestBodyError("Invalid job key");
      }
      const key=requestedKey||createHash("sha256").update(JSON.stringify({vids,music,segment,transition})).digest("hex").slice(0,24);
      const stablePath="/file/"+key+".mp4";
      const manifestPath="/manifest/"+key+".json";
      const statusPath="/status/"+key;
      if(await s3.file("masters/"+key+".mp4").exists()){
        return Response.json({ok:true,status:"completed",key,stablePath,manifestPath,statusPath},{headers:{"cache-control":"no-store"}});
      }
      if(activeBuilds.has(key)){
        return Response.json({ok:true,status:"building",key,stablePath,manifestPath,statusPath},{status:202,headers:{"cache-control":"no-store"}});
      }
      if(activeBuilds.size>=1){
        return Response.json({ok:false,status:"busy",error:"A media build is already running. Retry shortly."},{status:429,headers:{"retry-after":"30","cache-control":"no-store"}});
      }
      activeBuilds.add(key);
      await s3.write("jobs/"+key+".json",JSON.stringify({
        ok:true,status:"building",key,startedAt:new Date().toISOString(),sourceCount:vids.length,
        segmentSeconds:segment,stablePath,manifestPath
      },null,2),{type:"application/json",cacheControl:"no-store"});
      void build(key,vids,music,segment,transition).then(async result=>{
        const done={ok:true,status:"completed",key,...result,stablePath,manifestPath,completedAt:new Date().toISOString()};
        await s3.write("jobs/"+key+".json",JSON.stringify(done,null,2),{type:"application/json",cacheControl:"no-store"});
        console.log(JSON.stringify({event:"BUILD_COMPLETED",key,durationSeconds:result.finalDuration,sourceCount:vids.length}));
      }).catch(async error=>{
        const failed={ok:false,status:"failed",key,error:String(error),failedAt:new Date().toISOString()};
        try{await s3.write("jobs/"+key+".json",JSON.stringify(failed,null,2),{type:"application/json",cacheControl:"no-store"});}catch{}
        console.error(JSON.stringify({event:"BUILD_FAILED",key,error:String(error)}));
      }).finally(()=>{activeBuilds.delete(key);});
      return Response.json({ok:true,status:"building",key,stablePath,manifestPath,statusPath},{status:202,headers:{"cache-control":"no-store"}});
    }catch(error){return mediaBodyError(error);}
  }

  if(u.pathname.startsWith("/status/")){
    if(req.method!=="GET") return mediaMethodNotAllowed("GET");
    const key=u.pathname.slice("/status/".length);
    if(!/^[a-f0-9]{24}$/.test(key)) return Response.json({ok:false,error:"Invalid job key"},{status:400});
    const job=s3.file("jobs/"+key+".json");
    if(!(await job.exists())) return Response.json({ok:false,status:"not_found",key},{status:404});
    const payload=JSON.parse(await job.text());
    const responseCode=payload.status==="building"?202:payload.status==="failed"?500:200;
    return Response.json(payload,{status:responseCode,headers:{"cache-control":"no-store"}});
  }

  if(u.pathname.startsWith("/file/")&&u.pathname.endsWith(".mp4")){
    if(req.method!=="GET") return mediaMethodNotAllowed("GET");
    const fileId=u.pathname.slice(6,-4);
    if(!/^[a-f0-9]{24}$/.test(fileId)) return Response.json({ok:false,error:"Invalid file key"},{status:400});
    const file=s3.file("masters/"+fileId+".mp4");
    if(!(await file.exists())) return new Response("Not built",{status:404});
    return new Response(file,{headers:{"cache-control":"private,no-store","content-type":"video/mp4"}});
  }

  if(u.pathname.startsWith("/manifest/")&&u.pathname.endsWith(".json")){
    if(req.method!=="GET") return mediaMethodNotAllowed("GET");
    const manifestId=u.pathname.slice(10);
    if(!/^[a-f0-9]{24}\\.json$/.test(manifestId)) return Response.json({ok:false,error:"Invalid manifest key"},{status:400});
    const file=s3.file("masters/"+manifestId);
    if(!(await file.exists())) return new Response("Not built",{status:404});
    return new Response(file,{headers:{"cache-control":"private,no-store","content-type":"application/json"}});
  }

  return Response.json({ok:false,error:"not_found"},{status:404});
}
Bun.serve({port:Number(Bun.env.PORT||3000),fetch:handler});Bun.serve({port:Number(Bun.env.PORT||3000),fetch:handler});