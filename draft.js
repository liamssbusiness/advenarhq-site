/* Pipe run: plays once when it comes into view. Water runs from a Google search to a review, each label inks in as the water
   reaches it, the pencil ring goes round "Job signed", and the drawing stays finished. Reduced motion or no JS: finished from the start. */
(function(){
  var root=document.getElementById('growth');
  if(!root)return;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var svgs=[].slice.call(root.querySelectorAll('svg.pipe'));
  var parts=svgs.map(function(svg){
    var w=svg.querySelector('.js-water'),L=w.getTotalLength();
    var at=svg.classList.contains('pipe--wide')?[60,200,340,480,620,760,900]:[30,74,118,162,206,250,294];
    w.style.strokeDasharray=L+' '+L;w.style.strokeDashoffset=L;
    return {w:w,L:L,at:at,labs:svg.querySelectorAll('.lab[data-st]'),ring:svg.querySelector('.ring--job'),needle:svg.querySelector('.needle')};
  });
  root.classList.add('is-anim');
  var step=-1,LAST=6;
  function paint(){
    parts.forEach(function(p){
      p.w.style.strokeDashoffset=step<0?p.L:(step>=LAST?0:Math.max(0,p.L-(p.at[step]+14)));
      for(var k=0;k<p.labs.length;k++)p.labs[k].classList.toggle('on',k<=step);
      if(p.ring)p.ring.classList.toggle('on',step>=5);
      if(p.needle)p.needle.classList.toggle('on',step>=2);
    });
  }
  function run(){
    var t=setInterval(function(){step++;paint();if(step>=LAST){clearInterval(t);setTimeout(function(){root.classList.add('is-done');},700);}},480);
  }
  paint();
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(e){if(e[0].isIntersecting){io.disconnect();setTimeout(run,350);}},{threshold:.35});
    io.observe(root);
  }else{step=LAST;paint();root.classList.add('is-done');}
})();

/* The live tool (Lumina) stays folded until the visitor asks for it. Without JS the CSS never folds it. */
(function(){
  var tool=document.getElementById('tool');
  if(!tool)return;
  var btns=document.querySelectorAll('.js-open-tool');
  [].forEach.call(btns,function(b){
    b.addEventListener('click',function(){
      tool.classList.add('is-open');
      [].forEach.call(btns,function(x){x.setAttribute('aria-expanded','true');});
      if(window.LuminaEmbed&&typeof window.LuminaEmbed.refresh==='function'){try{window.LuminaEmbed.refresh();}catch(e){}}
      window.dispatchEvent(new Event('resize'));
      var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(function(){tool.scrollIntoView({block:'start',behavior:reduce?'auto':'smooth'});},60);
    });
  });
})();

/* Quote request calculator (return on investment math without any price): two presets of sourced example numbers.
   Everything below comes from ROI-SOURCES.md, "USE THIS" block. Result is revenue only. No price, ROI percent, payback, margin or yearly figure. */
(function(){
  var form=document.getElementById('calc-form'),out=document.getElementById('calc-out');
  if(!form||!out)return;
  var ST='https://www.servicetitan.com/toolbox/state-of-the-trades/trends/quarterly-industry-trends';
  var STL='<a href="'+ST+'" rel="noopener">servicetitan.com/toolbox/state-of-the-trades/trends/quarterly-industry-trends</a>';
  var SRC_A='A starting number. Use your own.';
  var SRC_B='28%: lowest regional median call booking rate, ServiceTitan, phone call data across all trades, not pool-specific, May to July 2026. '+STL+' (read Dec 8, 2026).';
  var PRESETS={
    service:{a:'10',b:'28',c:'31',d:'11,363',src:{a:SRC_A,b:SRC_B,
      c:'31%: lowest regional median close rate, ServiceTitan, all trades, not pool-specific, May to July 2026, <a href="'+ST+'" rel="noopener">same link</a>.',
      d:'Phoenix pool resurfacing average, Angi (updated Apr 17, 2026, read Dec 2026). <a href="https://www.angi.com/articles/how-much-does-it-cost-resurface-swimming-pool/az/phoenix" rel="noopener">angi.com/articles/how-much-does-it-cost-resurface-swimming-pool/az/phoenix</a>'}},
    builder:{a:'10',b:'28',c:'',d:'52,545',src:{a:SRC_A,b:SRC_B,
      c:'We left this blank because we have no reliable public number for pool builders. Use your own.',
      d:'Phoenix in-ground pool average, Angi (updated Apr 5, 2026, read Dec 2026). <a href="https://www.angi.com/articles/how-much-does-it-cost-install-pool/az/phoenix" rel="noopener">angi.com/articles/how-much-does-it-cost-install-pool/az/phoenix</a>'}}
  };
  var K=['a','b','c','d'],el={},row={},src={};
  K.forEach(function(k){el[k]=document.getElementById('c-'+k);src[k]=document.getElementById('src-'+k);row[k]=el[k].closest('.rf');});
  var btns=[].slice.call(document.querySelectorAll('.roi__preset')),cur='service';
  var mini=document.getElementById('calc-mini')||document.createElement('p'),links=[].slice.call(document.querySelectorAll('#calc-chain b'));
  function chain(v){links.forEach(function(x,i){x.textContent=v[i];});}
  function num(v){v=String(v).replace(/[$,%\s]/g,'');if(v==='')return NaN;return Number(v);}
  function money(n){return '$'+Math.round(n).toLocaleString('en-US');}
  function one(n){var r=Math.round(n*10)/10;return r.toLocaleString('en-US',{minimumFractionDigits:r%1?1:0,maximumFractionDigits:1});}
  function calc(){
    var a=num(el.a.value),b=num(el.b.value),c=num(el.c.value),d=num(el.d.value),P=PRESETS[cur];
    K.forEach(function(k){row[k].classList.toggle('is-own',el[k].value.trim()!==P[k]);});
    if(!isFinite(c)&&el.c.value.trim()===''){chain([isFinite(a)?one(a):'?',isFinite(a)&&isFinite(b)?one(a*b/100):'?','?','?']);mini.textContent='Fill in the share of estimates you sign';out.innerHTML='<p class="roi__wait">Fill in the share of estimates you sign to see the math.</p>';return;}
    if([a,b,c,d].some(function(x){return !isFinite(x);})||a<0||d<0||b<0||b>100||c<0||c>100){
      chain(['?','?','?','?']);mini.textContent='Check the numbers';out.innerHTML='<p class="roi__wait">Use plain numbers. The two shares take 0 to 100.</p>';return;}
    var est=a*(b/100),jobs=est*(c/100),sold=jobs*d,j=one(jobs);
    chain([one(a),one(est),j,money(sold)]);
    mini.innerHTML='About <b>'+j+'</b> '+(j==='1'?'job':'jobs')+' and <b>'+money(sold)+'</b> in sold work';
    out.innerHTML='<p class="roi__sum">With these numbers, '+one(a)+(a===1?' request':' requests')+' would be about '+j+(j==='1'?' job':' jobs')+' and '+money(sold)+' in sold work. That is revenue, not profit.</p>';
  }
  function load(name){
    cur=name;var P=PRESETS[name];
    btns.forEach(function(x){x.setAttribute('aria-pressed',String(x.getAttribute('data-preset')===name));});
    K.forEach(function(k){el[k].value=P[k];src[k].innerHTML=P.src[k];});
    el.c.placeholder=name==='builder'?'Out of 10 estimates, how many sign?':'';
    form.classList.toggle('is-builder',name==='builder');
    calc();
  }
  btns.forEach(function(x){x.addEventListener('click',function(){load(x.getAttribute('data-preset'));});});
  K.forEach(function(k){el[k].addEventListener('input',calc);});
  load('service');
})();

/* Booking form in two steps: name, email and phone first, then the business questions, then the calendar.
   The worker gets the same fields as the one-step draft. Production worker is the default.
   Open the page with ?worker=local to post to a local test worker instead. */
(function(){
  var form=document.getElementById('audit-form');
  if(!form)return;
  var PROD='https://advenar-audit.advenarhq.workers.dev';
  var useLocal=/[?&]worker=local(&|$)/.test(location.search);
  var WORKER=useLocal?'http://localhost:8787':PROD;
  var status=document.getElementById('form-status');
  var s1=document.getElementById('step-1'),s2=document.getElementById('step-2');
  var next=document.getElementById('step-next'),back=document.getElementById('step-back');
  var btn=form.querySelector('button[type=submit]');
  var dots=[document.getElementById('fs-1'),document.getElementById('fs-2'),document.getElementById('fs-3')];
  var REACH='<a href="mailto:liam@advenarhq.com">email liam@advenarhq.com</a> (or call our AI phone line, <a href="tel:+18777110006">877-711-0006</a>; calls are recorded)';
  var MSG={name:'Add your name.',business:'Add your company name.',email:'Add a valid email.',phone:'Add a cell phone number.',trade:'Choose your type of business.',ads:'Choose one.',area:'Add the city or area you serve.',website:'That website looks too long.'};
  function clear(f){f.classList.remove('bad');var e=f.querySelector('.err');if(e)e.remove();var i=f.querySelector('input,select');if(i){i.removeAttribute('aria-invalid');i.removeAttribute('aria-describedby');}}
  function mark(i,text){var f=i.closest('.field');clear(f);var p=document.createElement('p');p.className='err';p.id=i.id+'-err';p.textContent=text;f.appendChild(p);f.classList.add('bad');i.setAttribute('aria-invalid','true');i.setAttribute('aria-describedby',p.id);}
  form.addEventListener('input',function(ev){var f=ev.target.closest('.field');if(f)clear(f);});
  function check(scope){
    var bad=null;
    [].forEach.call(scope.querySelectorAll('[required]'),function(i){
      var f=i.closest('.field');clear(f);
      var v=(i.value||'').trim();
      var ok=v!==''&&(i.type!=='email'||/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v))&&(i.type!=='tel'||v.replace(/\D/g,'').length>=10);
      if(!ok){mark(i,MSG[i.name]||'Check this field.');if(!bad)bad=i;}
    });
    if(bad)bad.focus();
    return !bad;
  }
  function setDot(n){dots.forEach(function(d,k){if(k===n)d.setAttribute('aria-current','step');else d.removeAttribute('aria-current');d.classList.toggle('is-done',k<n);});}
  function go(n){
    s1.hidden=n!==0;s2.hidden=n!==1;setDot(n);status.textContent='';status.className='';
    var first=(n===0?s1:s2).querySelector('input,select');if(first)first.focus({preventScroll:true});
    var card=form.closest('.formcard');if(card&&card.getBoundingClientRect().top<0)card.scrollIntoView({block:'start'});
  }
  next.addEventListener('click',function(){if(check(s1))go(1);});
  back.addEventListener('click',function(){go(0);});
  s1.addEventListener('keydown',function(ev){if(ev.key==='Enter'&&ev.target.tagName==='INPUT'&&ev.target.type!=='checkbox'){ev.preventDefault();next.click();}});
  function showCalendar(){
    form.hidden=true;setDot(2);
    var wrap=document.getElementById('cal-wrap'),fr=document.getElementById('cal-frame');
    wrap.hidden=false;
    if(!fr.src)fr.src=fr.getAttribute('data-src');
    var h=document.getElementById('cal-h');if(h)h.focus({preventScroll:true});
    wrap.closest('.formcard').scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  form.addEventListener('submit',function(ev){
    ev.preventDefault();
    if(s2.hidden){if(check(s1))go(1);return;}
    if(!check(s1)){go(0);check(s1);return;}
    if(!check(s2))return;
    if(form.elements.company_site.value)return; /* spam box filled: send nothing */
    var data={form:'home-v2'};
    [].forEach.call(form.elements,function(e){
      if(!e.name||e.type==='submit'||e.type==='button')return;
      data[e.name]=e.type==='checkbox'?e.checked:e.value.trim();
    });
    btn.disabled=true;status.className='';status.textContent='Sending...';
    fetch(WORKER+'/request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
    .then(function(r){return r.json().catch(function(){return {};}).then(function(j){return {r:r,j:j};});})
    .then(function(x){
      if(x.j&&x.j.ok){status.textContent='';showCalendar();return;}
      if(x.r.status===429){status.className='fail';status.innerHTML='You have sent a few requests today. Please '+REACH+'.';return;}
      if(x.r.status===400&&form.elements[x.j.error]){var i=form.elements[x.j.error];if(s1.contains(i))go(0);mark(i,MSG[x.j.error]||'Check this field.');i.focus();status.textContent='';return;}
      status.className='fail';status.innerHTML='Something broke on our end. Please '+REACH+'.';
    })
    .catch(function(){status.className='fail';status.innerHTML='Something broke on our end. Please '+REACH+'.';})
    .then(function(){btn.disabled=false;});
  });
})();

/* Phone dock: shows once the hero button has scrolled away, hides while the booking section is on screen so it never covers the form */
(function(){
  var bar=document.getElementById('mbar'),book=document.getElementById('book'),hero=document.getElementById('hero-btn');
  if(!bar||!book||!hero||!('IntersectionObserver' in window))return;
  var past=false,onBook=false;
  function set(){bar.classList.toggle('is-on',past&&!onBook);}
  new IntersectionObserver(function(e){past=!e[0].isIntersecting&&e[0].boundingClientRect.top<0;set();},{threshold:0}).observe(hero);
  new IntersectionObserver(function(e){onBook=e[0].isIntersecting;set();},{threshold:0}).observe(book);
})();
