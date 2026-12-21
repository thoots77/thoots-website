import {oxfordFixture,oxfordResults} from '../../../lib/daily/oxford.js';
import {cached,upstream} from '../../../lib/daily/shared.js';
export function nextFixture(matches,name,now=Date.now()){const future=matches.filter(m=>['SCHEDULED','TIMED','IN_PLAY','PAUSED'].includes(m.status)&&Date.parse(m.utcDate)>now-3*60*60*1000&&(m.homeTeam.name.includes(name)||m.awayTeam.name.includes(name))).sort((a,b)=>Date.parse(a.utcDate)-Date.parse(b.utcDate));const m=future[0];if(!m)return null;const home=m.homeTeam.name.includes(name);return {utcDate:m.utcDate,status:m.status,home,opponent:home?m.awayTeam.name:m.homeTeam.name};}

export function recentForm(matches,club){
 return matches.filter(m=>m.timestamp && (m.home.includes(club)||m.away.includes(club)) &&
  [m.h,m.a].every(Number.isInteger))
  .sort((a,b)=>a.timestamp-b.timestamp).slice(-5).map(m=>{
   const home=m.home.includes(club);
   const [h,a]=m.pens||[m.h,m.a];
   const margin=home?h-a:a-h;
   return {result:margin>0?'W':margin<0?'L':'D',
    score:m.home+' '+m.h+'–'+m.a+' '+m.away+(m.pens?' ('+h+'–'+a+' pens)':'')};
  });
}

export function spursForm(matches){
 return recentForm(matches.filter(m=>m.status==='FINISHED').map(m=>({
  timestamp:Date.parse(m.utcDate),home:m.homeTeam.name,away:m.awayTeam.name,
  h:m.score?.fullTime?.home,a:m.score?.fullTime?.away
 })),'Tottenham');
}

export function onRequestGet(context){
 return cached(context,'football-v4',3600,async()=>{
  const day=offset=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
  const league='https://api.football-data.org/v4/competitions/PL/matches';
  const [spurs,oxford,results]=await Promise.allSettled([
   context.env.FOOTBALL_API_KEY?
    upstream(league+'?dateFrom='+day(-180)+'&dateTo='+day(45),{headers:{'X-Auth-Token':context.env.FOOTBALL_API_KEY}}):
    Promise.reject(Error('Fixtures not configured')),
   oxfordFixture(),oxfordResults()
  ]);
  const matches=spurs.value?.matches||[];
  return {teams:[
   {name:'Tottenham Hotspur',next:nextFixture(matches,'Tottenham'),form:spursForm(matches),
    message:spurs.status==='fulfilled'?'No league fixture listed in the next 45 days.':'League fixtures unavailable.'},
   {name:'Oxford United',next:oxford.value||null,form:recentForm(results.value||[],'Oxford United'),
    message:oxford.status==='fulfilled'?'No upcoming fixture listed by the club.':'Official fixtures unavailable right now.'}
  ]};
 });
}
