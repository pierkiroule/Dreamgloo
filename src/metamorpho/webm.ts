// Minimal WebM writer for independently encoded VP8 frames (no external codec).
const concat=(parts:Uint8Array[])=>{const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const p of parts){out.set(p,at);at+=p.length}return out};
const bytes=(...v:number[])=>new Uint8Array(v);
const uint=(n:number)=>{const a=[];do{a.unshift(n%256);n=Math.floor(n/256)}while(n);return bytes(...a)};
const vint=(n:number)=>{let size=1;while(n>=2**(7*size)-1)size++;const a=new Uint8Array(size);for(let i=size-1;i>=0;i--){a[i]=n%256;n=Math.floor(n/256)}a[0]|=1<<(8-size);return a};
const el=(id:number,data:Uint8Array)=>concat([uint(id),vint(data.length),data]);
const u=(id:number,n:number)=>el(id,uint(n));
const str=(id:number,s:string)=>el(id,new TextEncoder().encode(s));
const master=(id:number,...parts:Uint8Array[])=>el(id,concat(parts));
const float=(n:number)=>{const a=new Uint8Array(8);new DataView(a.buffer).setFloat64(0,n);return a};
export function extractVp8(webp:Uint8Array):Uint8Array{
 const ascii=(at:number,n:number)=>String.fromCharCode(...webp.subarray(at,at+n));
 if(ascii(0,4)!=='RIFF'||ascii(8,4)!=='WEBP')throw Error('WebP indisponible');
 const view=new DataView(webp.buffer,webp.byteOffset,webp.byteLength);
 for(let at=12;at+8<=webp.length;){const n=view.getUint32(at+4,true);if(at+8+n>webp.length)break;if(ascii(at,4)==='VP8 ')return webp.slice(at+8,at+8+n);at+=8+n+(n%2)}
 throw Error('Encodage VP8 indisponible');
}
export type OpusPacket={data:Uint8Array;time:number};
export type OpusTrack={packets:OpusPacket[];channels:number;privateData:Uint8Array};
export function webm(frames:Uint8Array[],w:number,h:number,fps:number,audio?:OpusTrack):Blob{
 const header=master(0x1a45dfa3,u(0x4286,1),u(0x42f7,1),u(0x42f2,4),u(0x42f3,8),str(0x4282,'webm'),u(0x4287,2),u(0x4285,2));
 const info=master(0x1549a966,u(0x2ad7b1,1000000),str(0x4d80,'Metamorpho'),str(0x5741,'Metamorpho'),el(0x4489,float(frames.length*1000/fps)));
 const tracks=master(0x1654ae6b,master(0xae,u(0xd7,1),u(0x73c5,1),u(0x83,1),u(0x9c,0),u(0x23e383,Math.round(1e9/fps)),str(0x86,'V_VP8'),master(0xe0,u(0xb0,w),u(0xba,h))),...(audio?[master(0xae,u(0xd7,2),u(0x73c5,2),u(0x83,2),u(0x9c,0),str(0x86,'A_OPUS'),el(0x63a2,audio.privateData),u(0x56aa,6500000),u(0x56bb,80000000),master(0xe1,el(0xb5,float(48000)),u(0x9f,audio.channels)))]:[]));
 const clusters:Uint8Array[]=[];let blocks:Uint8Array[]=[],base=0;
 const flush=()=>{if(blocks.length)clusters.push(master(0x1f43b675,u(0xe7,base),...blocks));blocks=[]};
 const items=[...frames.map((data,i)=>({data,time:Math.round(i*1000/fps),track:0x81})),...(audio?.packets??[]).map(p=>({...p,track:0x82}))].sort((a,b)=>a.time-b.time);for(const item of items){const t=item.time;if(t-base>=5000){flush();base=t}const d=t-base;blocks.push(el(0xa3,concat([bytes(item.track,d>>8,d&255,0x80),item.data])))}flush();
 // Unknown-sized segment avoids copying all compressed frames again.
 return new Blob([header,uint(0x18538067),bytes(0x01,0xff,0xff,0xff,0xff,0xff,0xff,0xff),info,tracks,...clusters] as BlobPart[],{type:'video/webm'});
}
export async function renderWebm(canvas:HTMLCanvasElement,duration:number,paint:(t:number)=>void,onProgress:(n:number)=>void,audio?:OpusTrack){
 const fps=24,n=Math.max(1,Math.ceil(duration*fps)),frames:Uint8Array[]=[];
 for(let i=0;i<n;i++){paint(i/fps);const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',.84));if(!blob||blob.type!=='image/webp')throw Error('WebP indisponible');frames.push(extractVp8(new Uint8Array(await blob.arrayBuffer())));if(i%4===0)onProgress((i+1)/n)}
 return webm(frames,canvas.width,canvas.height,fps,audio);
}

export async function encodeOpus(buffer:AudioBuffer):Promise<OpusTrack>{
 const api=globalThis as unknown as {AudioEncoder?:new(configuration:{output:(chunk:{byteLength:number;timestamp:number;copyTo:(v:Uint8Array)=>void},metadata?:{decoderConfig?:{description?:ArrayBuffer|ArrayBufferView}})=>void;error:(e:Error)=>void})=>{configure:(v:object)=>void;encode:(v:{close:()=>void})=>void;flush:()=>Promise<void>;close:()=>void;encodeQueueSize:number};AudioData?:new(options:object)=>{close:()=>void}};
 if(!api.AudioEncoder||!api.AudioData)throw Error('Export audio Opus indisponible sur ce navigateur.');
 const packets:OpusPacket[]=[],channels=buffer.numberOfChannels;let failure:Error|undefined,privateData:Uint8Array|undefined;
 const encoder=new api.AudioEncoder({output:(chunk,meta)=>{const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);packets.push({data,time:Math.max(0,Math.round(chunk.timestamp/1000))});const d=meta?.decoderConfig?.description;if(d)privateData=d instanceof ArrayBuffer?new Uint8Array(d).slice():new Uint8Array(d.buffer,d.byteOffset,d.byteLength).slice()},error:e=>{failure=e}});
 try{encoder.configure({codec:'opus',sampleRate:48000,numberOfChannels:channels,bitrate:96000});const block=960;for(let i=0;i<buffer.length;i+=block){const count=Math.min(block,buffer.length-i),data=new Float32Array(count*channels);for(let c=0;c<channels;c++)data.set(buffer.getChannelData(c).subarray(i,i+count),c*count);const frame=new api.AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:count,numberOfChannels:channels,timestamp:Math.round(i*1e6/48000),data});encoder.encode(frame);frame.close();while(encoder.encodeQueueSize>30&&!failure)await new Promise(r=>setTimeout(r,5));if(failure)throw failure}await encoder.flush();if(failure)throw failure;}finally{try{encoder.close()}catch{}}
 if(!packets.length)throw Error('Aucun paquet Opus.');if(!privateData){privateData=new Uint8Array(19);privateData.set(new TextEncoder().encode('OpusHead'));privateData[8]=1;privateData[9]=channels;const v=new DataView(privateData.buffer);v.setUint16(10,312,true);v.setUint32(12,48000,true)}
 return {packets,channels,privateData};
}
