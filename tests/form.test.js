import test from 'node:test';
import assert from 'node:assert/strict';
import {recentForm,spursForm} from '../functions/api/daily/football.js';
import {parseOxfordResults} from '../lib/daily/oxford.js';

test('league form takes the latest five completed results in kickoff order',()=>{
 const matches=[0,1,2,3,4,5,6,7].map(i=>({
  utcDate:new Date(2026,1,i+1).toISOString(),status:i===7?'IN_PLAY':'FINISHED',
  homeTeam:{name:'City'},awayTeam:{name:'Tottenham Hotspur FC'},
  score:{fullTime:{home:1,away:i===6?null:i%3}}
 }));
 assert.deepEqual(spursForm(matches.reverse()).map(m=>m.result),['D','W','L','D','W']);
});

test('Oxford skips duplicate previews and incomplete scores and counts shootouts',()=>{
 const html=`<div data-fixture-id="42" data-display-mode="teaser" data-start-time="1797692400" data-match-status="Played">
 <div class="m-fixture__team-name--home">City</div>
 <div class="js--live-fixture-score-home-pen">(3)</div>
 <div class="js--live-fixture-score-home">0</div>
 <div class="js--live-fixture-score-away-pen">(4)</div>
 <div class="js--live-fixture-score-away">0</div>
 <div class="m-fixture__team-name--away">Oxford United</div></div>`;
 assert.deepEqual(recentForm(parseOxfordResults(html+html),'Oxford United'),[{result:'W',score:'City 0–0 Oxford United (3–4 pens)'}]);
 assert.deepEqual(parseOxfordResults(html.replace('Played','Postponed')),[]);
 assert.deepEqual(parseOxfordResults(html.replace('>0<','><')),[]);
});
