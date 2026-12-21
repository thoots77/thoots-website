export const OXFORD_FIXTURES_URL='https://www.oufc.co.uk/fixture/list/62';
function text(html){return html.replace(/<[^>]*>/g,' ').replace(/&#(x[0-9a-f]+|[0-9]+);/gi,(_,v)=>{const code=v[0].toLowerCase()==='x'?parseInt(v.slice(1),16):Number(v);return code>0&&code<=0x10ffff?String.fromCodePoint(code):'';}).replace(/&(amp|quot|apos|lt|gt|nbsp);/g,(_,v)=>({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '})[v]).replace(/\s+/g,' ').trim();}
function attr(tag,name){return tag.match(new RegExp('\\b'+name+'=["\x27]([^"\x27]*)["\x27]','i'))?.[1];}
function team(block,side){const pattern=new RegExp('<div\\b[^>]*class=["\x27][^"\x27]*\\bm-fixture__team-name--'+side+'\\b[^"\x27]*["\x27][^>]*>([\\s\\S]*?)<\\/div>','i');return text(block.match(pattern)?.[1]||'');}
export function parseOxfordFixtures(html,now=Date.now()){
 if(typeof html!=='string'||html.length>1000000)throw Error('Invalid fixture document');
 const markers=[...html.matchAll(/<div\b[^>]*\bdata-fixture-id=["'][^"']+["'][^>]*>/gi)];
 const fixtures=[];let teasers=0;
 for(let i=0;i<markers.length;i++){
  const tag=markers[i][0];if(attr(tag,'data-display-mode')!=='teaser')continue;teasers++;
  const status=attr(tag,'data-match-status');
  if(/^(Postponed|Cancelled|Canceled|Abandoned|Result|Full Time|Played)$/i.test(status||''))continue;
  if(status!=='Fixture')throw Error('Unknown fixture status');
  const seconds=attr(tag,'data-start-time');if(!/^\d{10}$/.test(seconds||''))throw Error('Missing kickoff timestamp');
  const timestamp=Number(seconds)*1000;if(timestamp<now)continue;
  const block=html.slice(markers[i].index+tag.length,markers[i+1]?.index??html.length);
  const home=team(block,'home'),away=team(block,'away');
  if(!home||!away||home.length>120||away.length>120||(home!=='Oxford United'&&away!=='Oxford United'))throw Error('Unrecognized fixture teams');
  fixtures.push({timestamp,tbc:attr(tag,'data-tbc')!=='0',utcDate:new Date(timestamp).toISOString(),status:'TIMED',home:home==='Oxford United',opponent:home==='Oxford United'?away:home});
 }
 if(!teasers)throw Error('Fixture page structure changed');
 fixtures.sort((a,b)=>a.timestamp-b.timestamp);const next=fixtures[0];if(!next)return null;
 if(next.tbc)throw Error('Next fixture kickoff is unconfirmed');
 const {timestamp,tbc,...result}=next;return result;
}
async function clubPage(url){const r=await fetch(url,{redirect:'manual',headers:{Accept:'text/html','User-Agent':'thoots.me Daily/1.0 (+https://thoots.me/daily)'},signal:AbortSignal.timeout(8000)});if(!r.ok||!r.headers.get('content-type')?.includes('text/html'))throw Error('Oxford fixtures unavailable');return r.text();}

export async function oxfordFixture(){return parseOxfordFixtures(await clubPage(OXFORD_FIXTURES_URL));}

function score(block,side){
 const raw=block.match(new RegExp('js--live-fixture-score-'+side+'(?: [^"]*)?">\\s*([^<]*)<'))?.[1];
 return raw?.trim();
}
export function parseOxfordResults(html){
 if(typeof html!=='string'||html.length>1000000)throw Error('Invalid results document');
 const matches=new Map();
 for(const block of html.split(/(?=<div\b[^>]*\bdata-fixture-id=)/i)){
  const tag=block.slice(0,block.indexOf('>')+1);
  if(attr(tag,'data-display-mode')!=='teaser'||attr(tag,'data-match-status')!=='Played')continue;
  const home=team(block,'home'),away=team(block,'away');
  const timestamp=Number(attr(tag,'data-start-time'))*1000;
  const h=score(block,'home'),a=score(block,'away');
  if(!timestamp||!home||!away||![home,away].includes('Oxford United')||![h,a].every(v=>/^\d+$/.test(v)))continue;
  const hp=score(block,'home-pen'),ap=score(block,'away-pen');
  const shootout=[hp,ap].every(v=>/^\(\d+\)$/.test(v));
  matches.set(attr(tag,'data-fixture-id'),{timestamp,home,away,h:+h,a:+a,
   pens:shootout?[Number(hp.slice(1,-1)),Number(ap.slice(1,-1))]:null});
 }
 return [...matches.values()];
}
export async function oxfordResults(){
 return parseOxfordResults(await clubPage('https://www.oufc.co.uk/fixture/result/62'));
}
