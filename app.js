// Demo front end: data lives in this browser (localStorage). Logins are simulated, not secure.
// To send real emails, create a free EmailJS account and fill in these three values.
const EMAIL = {service:'', template:'', key:''};
const R = [
 {id:1,name:'The Greenhouse',img:'greenhouse.jpg',cuisine:'Western',area:'Mont Kiara',price:'$$$',about:'Seasonal fine dining. Signature: grilled sea bass, RM58. Smart casual.',busy:true},
 {id:2,name:'Riverside Café',img:'riverside.jpg',cuisine:'Café',area:'Bangsar',price:'$$',about:'Coffee and desserts. Signature: burnt cheesecake, RM16. Child-friendly.'},
 {id:3,name:'Sora Dining',img:'sora.jpg',cuisine:'Japanese',area:'Bukit Bintang',price:'$$$',about:'Japanese set meals. Signature: salmon don, RM32. Wheelchair accessible.'}];
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let B=load('bookings',[]), A=load('avail',{}), user=load('user',null);
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const conf=id=>A[id]||{slots:['12:00','13:00','19:00','20:00'],tables:3,blocked:[]};
const active=b=>!['Cancelled','No-show','Arrived'].includes(b.status);
const free=(id,date,skip)=>{const c=conf(id);if(c.blocked.includes(date))return[];
 const now=new Date().toTimeString().slice(0,5);
 return c.slots.filter(t=>(date>today()||t>now)&&B.filter(b=>b.rid===id&&b.date===date&&b.time===t&&b.status!=='Cancelled'&&b.code!==skip).length<c.tables)};
const rname=id=>R.find(r=>r.id===id).name;
const page=document.body.dataset.page;
const pic=r=>`<img class="photo" src="${r.img}" alt="Illustrative view of ${r.name}">`;

$('header').innerHTML='<a href="index.html"><img class="logo" src="logo.jpg" alt="DineSpot home"></a><nav aria-label="Main">'+[['index','Home','home'],['restaurants','Find a table','find'],['help','How to book','help'],['login','Login','login']].map(([f,n,p])=>`<a href="${f}.html"${p===page?' aria-current="page"':''}>${n}</a>`).join('')+'</nav>';
$('footer').innerHTML='DineSpot is a student project. Restaurants and bookings are simulated. <a href="contact.html">Contact us</a>';

if(page==='home')$('#latest').innerHTML=R.map(r=>{const s=free(r.id,today());return `<div>${pic(r)}<h3>${r.name}</h3><p>${s.length?'Open slots: '+s.join(', '):'No slots left today. Try another date.'}</p><a href="restaurants.html?id=${r.id}">Book ${r.name}</a></div>`}).join('');
if(page==='contact')$('#contact').onsubmit=e=>{e.preventDefault();e.target.reset();$('#msg').textContent='Thank you. Your enquiry was recorded (demo only, nothing is sent).'};

function list(){
 const opt=(k,l)=>`<label>${l}<select id="${k}"><option value="">All</option>${[...new Set(R.map(r=>r[k]))].map(v=>`<option>${v}</option>`).join('')}</select></label>`;
 $('#app').innerHTML=`<h1>Find a table</h1><div class="grid"><label>Search<input id="q" placeholder="Search for restaurants"></label>${opt('cuisine','Cuisine')}${opt('area','Location')}${opt('price','Price range')}</div><button class="alt" id="clear">Clear filters</button><div class="grid" id="res"></div>`;
 const draw=()=>{$('#res').innerHTML=R.filter(r=>r.name.toLowerCase().includes($('#q').value.toLowerCase())&&['cuisine','area','price'].every(k=>!$('#'+k).value||r[k]===$('#'+k).value)).map(r=>`<div>${pic(r)}<h2>${r.name}</h2><p>${r.cuisine}, ${r.area}, ${r.price}</p><p>${r.about}</p><a href="https://www.google.com/maps/search/${encodeURIComponent(r.area+' Kuala Lumpur')}">View area map</a><br><a class="btn" href="restaurants.html?id=${r.id}">Book a table</a></div>`).join('')||'<p>No matches. Clear the filters and try again.</p>'};
 $('#app').oninput=draw;$('#clear').onclick=()=>{$('#app').querySelectorAll('input,select').forEach(e=>e.value='');draw()};draw();
}
function book(r){
 $('#app').innerHTML=`<h1>Book ${r.name}</h1><form id="f"><label>Date<input type="date" id="d" min="${today()}" value="${today()}" required></label><label>Time<select id="t" required></select></label><label>Number of guests<input type="number" id="g" min="1" max="10" value="2" required></label><button class="btn">Continue</button></form>`;
 const slots=()=>{const s=free(r.id,$('#d').value);$('#t').innerHTML=s.length?s.map(t=>`<option>${t}</option>`).join(''):'<option value="">No slots, choose another date</option>'};
 $('#d').onchange=slots;slots();
 $('#f').onsubmit=e=>{e.preventDefault();const pick={rid:r.id,date:$('#d').value,time:$('#t').value,guests:+$('#g').value};
  if(!r.busy)return details(pick);
  let n=5;const tick=()=>{if(!n)return details(pick);$('#app').innerHTML=`<h1>You are in the queue</h1><p role="status">Position ${n}. Estimated wait: about ${n*2} seconds (simulated). Keep this page open.</p>`;n--;setTimeout(tick,2000)};tick()};
}
function details(p){
 if(!user||user.role!=='diner'){$('#app').innerHTML='<h1>Log in to finish booking</h1><p>Log in as a diner, then choose your time again.</p><a class="btn" href="login.html?back='+p.rid+'">Log in</a>';return}
 $('#app').innerHTML=`<h1>Your details</h1><p>${rname(p.rid)}, ${p.date} at ${p.time}, ${p.guests} guests</p><form id="f"><label>Name<input id="n" required></label><label>Email<input id="e" type="email" value="${esc(user.email)}" required></label><label>Any special requests<textarea id="s"></textarea></label><button class="btn">Confirm booking</button><p role="alert" id="msg"></p></form>`;
 $('#f').onsubmit=async e=>{e.preventDefault();B=load('bookings',[]);
  if(B.filter(b=>b.owner===user.email&&active(b)).length>=2)return $('#msg').textContent='You already have two active bookings. Cancel one first.';
  if(!free(p.rid,p.date).includes(p.time))return $('#msg').textContent='That slot has just filled. Choose another time.';
  const b={...p,code:'DS-'+Math.random().toString(36).slice(2,8).toUpperCase(),name:$('#n').value,email:$('#e').value,note:$('#s').value,owner:user.email,status:'Pending'};
  B.push(b);save('bookings',B);
  $('#app').innerHTML=`<h1>Booking request received</h1><p>Your unique booking code is <b>${b.code}</b>. Status: Pending until the restaurant confirms.</p><p id="mail" role="status">Demo mode: keep this code. No email is sent.</p><a class="btn" href="login.html">View booking status</a>`;
  if(EMAIL.key)try{const x=await fetch('https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service_id:EMAIL.service,template_id:EMAIL.template,user_id:EMAIL.key,template_params:{to_email:b.email,name:b.name,code:b.code,restaurant:rname(b.rid),date:b.date,time:b.time}})});$('#mail').textContent=x.ok?'We emailed your code to '+b.email+'.':'Email failed. Please save your code.'}catch{$('#mail').textContent='Email failed. Please save your code.'}
 };
}

function login(){
 const q=new URLSearchParams(location.search), staff=q.get('role')==='staff'||page==='dash';
 $('#app').innerHTML=`<h1>Login</h1><form id="f"><label>I am a<select id="role"><option value="diner">Customer (diner)</option><option value="staff"${staff?' selected':''}>Restaurant staff</option></select></label><label>Email<input type="email" id="e" required></label><label>Password<input type="password" id="p" required></label><button class="btn">Sign in</button><p role="alert" id="msg"></p></form><p>Demo: diner@demo.com or staff@demo.com, password demo123</p><p>Not a restaurant partner yet? <a href="contact.html">List your restaurant</a></p>`;
 $('#f').onsubmit=e=>{e.preventDefault();const email=$('#e').value.toLowerCase(), role=$('#role').value;
  if(email!==role+'@demo.com'||$('#p').value!=='demo123')return $('#msg').textContent='Check your account type, email and password.';
  save('user',{email,role});location.href=role==='staff'?'dashboard.html':q.get('back')?'restaurants.html?id='+Number(q.get('back')):'login.html'};
}
const logout='<button class="alt" data-do="out">Sign out</button>';
function account(){
 const mine=B.filter(b=>b.owner===user.email);
 $('#app').innerHTML=`<h1>My bookings</h1>${logout}<div class="grid">${mine.map(b=>`<div><h2>${rname(b.rid)}</h2><p>${b.date}, ${b.time}, ${b.guests} guests<br>Code: <b>${b.code}</b><br>Status: ${b.status}</p>${active(b)?`<button data-do="mod" data-c="${b.code}">Modify reservation</button> <button class="alt" data-do="Cancelled" data-c="${b.code}">Cancel reservation</button>`:''}</div>`).join('')||'<p>No bookings yet. <a href="restaurants.html">Find a table</a></p>'}</div><div id="edit"></div>`;
}
let rid=1;
function dash(){
 const all=B.filter(b=>b.rid===rid), t=all.filter(b=>b.date===today()&&b.status!=='Cancelled'), c=conf(rid);
 const btn=(b,d,l)=>`<button data-do="${d}" data-c="${b.code}">${l}</button> `;
 $('#app').innerHTML=`<h1>Greetings, ${rname(rid)}</h1>${logout}<label>Restaurant<select id="rs">${R.map(r=>`<option value="${r.id}"${r.id===rid?' selected':''}>${r.name}</option>`).join('')}</select></label>
<div class="grid">${[['Today’s reservations',t.length],['Pending requests',all.filter(b=>b.status==='Pending').length],['Guests expected',t.filter(active).reduce((s,b)=>s+b.guests,0)],['Available slots',free(rid,today()).length]].map(([l,v])=>`<div>${l}<h2>${v}</h2></div>`).join('')}</div>
<h2>Check in a guest</h2><form id="check"><label>Booking code<input id="code" required></label><button class="btn">Verify code</button><p role="status" id="msg"></p></form>
<h2>Reservations</h2><div class="scroll"><table><tr><th>Code</th><th>Guest</th><th>Date and time</th><th>Party</th><th>Request</th><th>Status</th><th>Actions</th></tr>${all.map(b=>`<tr><td>${b.code}</td><td>${esc(b.name)}</td><td>${b.date} ${b.time}</td><td>${b.guests}</td><td>${esc(b.note)}</td><td>${b.status}</td><td>${active(b)?btn(b,'Confirmed','Confirm')+btn(b,'mod','Modify')+btn(b,'Cancelled','Cancel')+btn(b,'No-show','No-show'):''}</td></tr>`).join('')||'<tr><td colspan="7">No reservations yet. New bookings will appear here.</td></tr>'}</table></div><div id="edit"></div>
<h2>Manage availability</h2><form id="av"><label>Time slots (24-hour, separated by commas)<input id="sl" value="${c.slots}" required pattern="([01]\\d|2[0-3]):[0-5]\\d(, ?([01]\\d|2[0-3]):[0-5]\\d)*"></label><label>Tables per slot<input type="number" id="tb" min="1" value="${c.tables}" required></label><label>Block a date<input type="date" id="bd"></label><p>Blocked: ${c.blocked.join(', ')||'none'}</p><button class="btn">Save changes</button></form>`;
 $('#rs').onchange=e=>{rid=+e.target.value;dash()};
 $('#check').onsubmit=e=>{e.preventDefault();const b=B.find(x=>x.rid===rid&&x.date===today()&&x.code===$('#code').value.trim().toUpperCase()&&x.status!=='Cancelled');
  if(!b)return $('#msg').textContent='This code does not match any reservation for today.';
  if(b.status!=='Confirmed')return $('#msg').textContent='Code found, but status is '+b.status+'. Only confirmed bookings can be checked in.';
  b.status='Arrived';save('bookings',B);dash();$('#msg').textContent=`Code verified. ${b.name}, party of ${b.guests}, at ${b.time}. Marked as arrived.`};
 $('#av').onsubmit=e=>{e.preventDefault();A[rid]={slots:$('#sl').value.split(',').map(s=>s.trim()),tables:+$('#tb').value,blocked:[...new Set([...c.blocked,$('#bd').value].filter(Boolean))]};save('avail',A);dash();alert('Availability saved.')};
}
const redraw=()=>page==='dash'?dash():account();
document.addEventListener('click',e=>{const d=e.target.dataset.do;if(!d)return;
 if(d==='out'){localStorage.removeItem('user');location.href='index.html';return}
 B=load('bookings',[]);const b=B.find(x=>x.code===e.target.dataset.c);
 if(d==='mod'){$('#edit').innerHTML=`<h2>Modify ${b.code}</h2><form id="m"><label>Date<input type="date" id="md" min="${today()}" value="${b.date}" required></label><label>Time<select id="mt" required></select></label><label>Guests<input type="number" id="mg" min="1" max="10" value="${b.guests}" required></label><button class="btn">Save changes</button></form>`;
  const s=()=>$('#mt').innerHTML=free(b.rid,$('#md').value,b.code).map(t=>`<option>${t}</option>`).join('');$('#md').onchange=s;s();
  $('#m').onsubmit=ev=>{ev.preventDefault();Object.assign(b,{date:$('#md').value,time:$('#mt').value,guests:+$('#mg').value,status:'Modified'});save('bookings',B);redraw()};return}
 if(d==='Cancelled'&&!confirm('Cancel this reservation? This cannot be undone.'))return;
 b.status=d;save('bookings',B);redraw()});

if(page==='find'){const r=R.find(x=>x.id===+new URLSearchParams(location.search).get('id'));r?book(r):list()}
if(page==='login')user?.role==='diner'?account():user?.role==='staff'?location.replace('dashboard.html'):login();
if(page==='dash')user?.role==='staff'?dash():login();
