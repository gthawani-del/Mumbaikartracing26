import {catalog,families,gameHref} from './catalog.js';
import './arcade.css';
const grid=document.querySelector('#games'),filters=document.querySelector('#filters');
function card(g,href=gameHref(g)){
 const a=document.createElement('a');a.className=g.id==='santa-mech'?'game-card game-card--featured':'game-card';a.href=href;a.style.setProperty('--accent',g.accent||'#c6f47e');
 const art=document.createElement('div');art.className='card-art';
 const img=document.createElement('img');img.src='/arcade-covers/'+g.id+(g.id==='santa-mech'?'.svg':'.webp');img.alt='';img.loading='lazy';img.addEventListener('error',()=>img.remove());art.append(img);
 const tag=document.createElement('span');tag.className='family-tag';tag.textContent=g.family;art.append(tag);if(g.id==='santa-mech'){const badge=document.createElement('span');badge.className='feature-ribbon';badge.textContent='★ NEW · FEATURED';art.append(badge)}
 const text=document.createElement('div');text.className='card-copy';const h=document.createElement('h2');h.textContent=g.name;const p=document.createElement('p');p.textContent=g.description;
 const play=document.createElement('span');play.className='play-chip';play.textContent='▶';play.setAttribute('aria-hidden','true');text.append(h,p,play);a.append(art,text);return a;
}
function show(family){grid.replaceChildren(...catalog.filter(g=>family==='All'||g.family===family).map(g=>card(g)));filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===family)))}
for(const family of ['All',...families]){const b=document.createElement('button');b.dataset.filter=family;b.textContent=family;b.onclick=()=>show(family);filters.append(b)}show('All');
const extras=[
 {id:'high-water',name:'High Water',family:'Survival',description:'A preserved atmospheric encounter with two endings.',accent:'#f5b56a',route:'/arcade-ports/high-water/index.html'},
 {id:'pelagic',name:'Pelagic',family:'Exploration',description:'Swim through a preserved underwater world.',accent:'#76ccc6',route:'/arcade-ports/pelagic/index.html?renderer=webgl'}
];
const extra=document.querySelector('#extra-games');extra.replaceChildren(...extras.map(g=>card(g,g.route)));document.querySelector('#extra-section').hidden=false;
