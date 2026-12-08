/* Advenar landing pages: tracking + form flow. One file for every page. No cookies, no personal data in events. */
(function(){
  'use strict';
  var CFG = window.ADV_CONFIG || {};
  var body = document.body;
  var kind = body.getAttribute('data-page') || 'lp';           /* lp | prospect | thankyou */
  var P = new URLSearchParams(location.search);
  var KEYS = ['ref','utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid','gclid'];
  var g = function(id){ return document.getElementById(id); };
  function isPlaceholder(u){ return !u || /REPLACE-ME/i.test(u); }
  function ss(op,k,v){ try{ return op==='get' ? sessionStorage.getItem(k) : (op==='del' ? sessionStorage.removeItem(k) : sessionStorage.setItem(k,v)); }catch(e){ return null; } }

  /* ---- session id (random, no cookie) ---- */
  function randId(n){
    var A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', out='', i, a;
    try{ a=new Uint8Array(n); crypto.getRandomValues(a); for(i=0;i<n;i++) out+=A.charAt(a[i]%62); }
    catch(e){ out=''; for(i=0;i<n;i++) out+=A.charAt(Math.floor(Math.random()*62)); }
    return out;
  }
  function newSid(){
    try{ var a=new Uint8Array(8); crypto.getRandomValues(a); return Array.prototype.map.call(a,function(b){return ('0'+b.toString(16)).slice(-2);}).join(''); }
    catch(e){ return Math.random().toString(16).slice(2,10)+Math.random().toString(16).slice(2,10); }
  }
  var sid = ss('get','adv_sid'); if(!sid){ sid = newSid(); ss('set','adv_sid',sid); }

  /* ---- page id, variant, attribution ---- */
  var stored = null; try{ stored = JSON.parse(ss('get','adv_attr')||'null'); }catch(e){}
  var pageId = body.getAttribute('data-page-id') || '';
  var variant = body.getAttribute('data-variant') || '';
  var hasNew = KEYS.some(function(k){ return P.get(k); });
  var attr;
  if(kind==='thankyou'){
    attr = stored || {};
    pageId = attr.page_id || 'thank-you';
    variant = attr.variant || '';
  }else{
    attr = (stored && !hasNew) ? stored : {};
    attr.page_id = pageId; attr.variant = variant;
  }
  KEYS.forEach(function(k){ if(P.get(k)) attr[k] = P.get(k).slice(0,80); });
  ss('set','adv_attr',JSON.stringify(attr));

  /* ---- optional pixels (nothing loads when the ids are empty) ---- */
  var PX = CFG.PIXEL || {};
  function addScript(src){ var s=document.createElement('script'); s.async=true; s.src=src; document.head.appendChild(s); }
  if(PX.GA4_ID){ window.dataLayer=window.dataLayer||[]; window.gtag=function(){ window.dataLayer.push(arguments); };
    window.gtag('js',new Date()); window.gtag('config',PX.GA4_ID); addScript('https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(PX.GA4_ID)); }
  if(PX.META_PIXEL_ID){ (function(f,b,e,v,n,t,s){ if(f.fbq)return; n=f.fbq=function(){ n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments); };
    if(!f._fbq)f._fbq=n; n.push=n; n.loaded=!0; n.version='2.0'; n.queue=[]; })(window,document);
    window.fbq('init',PX.META_PIXEL_ID); window.fbq('track','PageView'); addScript('https://connect.facebook.net/en_US/fbevents.js'); }
  var STD = { form_submit:{fb:'Lead',ga:'generate_lead'}, booking_click:{fb:'Schedule',ga:'schedule_audit'} };

  /* ---- events ---- */
  function track(name){
    var d = { event:name, page_id:pageId, variant:variant, ref:attr.ref||'', utm_source:attr.utm_source||'',
              utm_medium:attr.utm_medium||'', utm_campaign:attr.utm_campaign||'', utm_content:attr.utm_content||'',
              sid:sid, ts:new Date().toISOString() };
    var live = !isPlaceholder(CFG.EVENT_ENDPOINT);
    console.log('[track] '+name+(live?'':' (NOT sent anywhere, EVENT_ENDPOINT is a placeholder)'), d);
    if(live){
      var json = JSON.stringify(d), ok = false;
      try{ if(navigator.sendBeacon) ok = navigator.sendBeacon(CFG.EVENT_ENDPOINT, new Blob([json],{type:'text/plain;charset=UTF-8'})); }catch(e){}
      if(!ok){ try{ fetch(CFG.EVENT_ENDPOINT,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:json,keepalive:true}).catch(function(){}); }catch(e){} }
    }
    try{
      if(window.fbq){ var s=STD[name]; s ? window.fbq('track',s.fb,{page_id:pageId,variant:variant}) : window.fbq('trackCustom',name,{page_id:pageId,variant:variant}); }
      if(window.gtag){ window.gtag('event',(STD[name]||{}).ga||name,{page_id:pageId,variant:variant}); }
    }catch(e){}
  }
  window.ADV = { track:track, attr:attr };

  /* ---- lead sending: write the unsent copy first, delete it only when the worker answers ok or with a 4xx ---- */
  var MAX_RETRIES = 3;
  function postLead(payload){
    return fetch(CFG.FORM_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true});
  }
  function saveUnsent(payload,retries){ ss('set','adv_unsent',JSON.stringify({p:payload,retries:retries})); }
  function settle(r){                       /* ok or any 4xx: the worker has answered, never post this lead again */
    if(r.ok || (r.status>=400 && r.status<500)){ ss('del','adv_unsent'); return true; }
    return false;
  }
  (function retry(){
    var raw = ss('get','adv_unsent');
    if(!raw || isPlaceholder(CFG.FORM_ENDPOINT)) return;
    var rec; try{ rec = JSON.parse(raw); }catch(e){ ss('del','adv_unsent'); return; }
    if(!rec || !rec.p || (rec.retries||0) >= MAX_RETRIES){ ss('del','adv_unsent'); return; }
    saveUnsent(rec.p,(rec.retries||0)+1);   /* count this attempt before sending */
    postLead(rec.p).then(function(r){ if(settle(r)) console.log('[lead] retry answered', r.status); }).catch(function(){});
  })();

  /* ---- thank-you page ---- */
  if(kind==='thankyou'){
    track('thank_you_view');
    if(P.get('booked')==='1'){
      var n=g('tyNote'); if(n && CFG.TEXT) n.textContent = CFG.TEXT.thanks_booked;
      var w=g('tyBookWrap'); if(w) w.classList.add('hidden');
    }
    document.addEventListener('click',function(ev){ var t=ev.target.closest('[data-track]'); if(t) track(t.getAttribute('data-track')); });
    return;
  }

  track('landing_view');

  /* ---- form flow ---- */
  var step1 = g('step1'), qdlg = g('qdlg'), fdlg = g('fdlg'), form2 = g('step2form');
  if(!step1 || !qdlg) return;
  var isModalForm = !!fdlg;                  /* layout b and prospect pages: button opens the form */
  var lead = {}, started = false, ctaFired = false, sent = false;

  function setErr(id,msg){
    var e=g('err-'+id), el=g(id); if(!e) return; e.textContent = msg||'';
    if(el){ if(msg){ el.setAttribute('aria-invalid','true'); el.setAttribute('aria-describedby','err-'+id); } else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); } }
  }
  function focusFirstBad(root){ var b=root.querySelector('[aria-invalid="true"]'); if(b) b.focus(); }
  var EMAIL_RE = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]{2,}$/;   /* same pattern as the worker */
  function emailOk(v){ return v.length<=120 && EMAIL_RE.test(v); }
  function phoneOk(v){ var d=v.replace(/\D/g,'').length; return v.length<=30 && d>=10 && d<=15; }

  function fireCta(){ if(!ctaFired){ ctaFired = true; track('cta_click'); } }
  function openForm(){
    fireCta();
    if(isModalForm){ fdlg.showModal(); g('name').focus(); }
    else { g('apply').scrollIntoView({block:'start'}); g('name').focus({preventScroll:true}); }
  }
  document.querySelectorAll('[data-cta]').forEach(function(b){ b.addEventListener('click',function(){ if(isModalForm) openForm(); else { g('apply').scrollIntoView({block:'start'}); g('name').focus({preventScroll:true}); } }); });
  if(g('fclose')) g('fclose').addEventListener('click',function(){ fdlg.close(); });

  step1.addEventListener('focusin',function(){
    if(!isModalForm) fireCta();               /* layout a: first touch of the on-page form counts as the button click */
    if(!started){ started = true; track('form_start'); }
  });

  step1.addEventListener('submit',function(ev){
    ev.preventDefault();
    var f = step1.elements;
    if(f.company_site.value) return;          /* honeypot: bots only, say nothing */
    var name=f.name.value.trim(), email=f.email.value.trim(), phone=f.phone.value.trim(), ok=true;
    setErr('name', name?'':'Please enter your name.'); if(!name) ok=false;
    setErr('email', emailOk(email)?'':'Please enter a valid email.'); if(!emailOk(email)) ok=false;
    setErr('phone', phoneOk(phone)?'':'Please enter a phone number with 10 to 15 digits.'); if(!phoneOk(phone)) ok=false;
    if(!ok){ focusFirstBad(step1); return; }
    lead = { lead_id:randId(24), name:name, email:email, phone:phone, sms_consent:f.sms_consent.checked?'on':'', company_site:'' };
    track('form_submit');
    if(isModalForm) fdlg.close();
    qdlg.showModal();
    g('business').focus();
  });

  qdlg.addEventListener('cancel',function(ev){ ev.preventDefault(); });   /* no Esc exit: choose answers or skip */

  function gather(skip){
    var biz = g('business').value.trim(); setErr('business', biz?'':'Please enter your company name.');
    var ok = !!biz, ans = {};
    form2.querySelectorAll('[data-q]').forEach(function(el){
      var id = el.id, v = el.value.trim(), req = el.getAttribute('data-req')==='1';
      if(!skip){ setErr(id, (req && !v)?'Please choose one.':''); if(req && !v) ok=false; }
      ans[el.getAttribute('data-q')] = skip ? '' : v;
    });
    return ok ? { business:biz, answers:ans } : null;
  }

  function bookingUrl(){
    var u = CFG.BOOKING_URL || '';
    if(CFG.BOOKING_PREFILL && lead.email){
      var parts = lead.name.split(/\s+/), q = new URLSearchParams();
      q.set('first_name', parts[0]||''); q.set('last_name', parts.slice(1).join(' ')); q.set('email', lead.email); q.set('phone', lead.phone);
      u += (u.indexOf('?')>-1?'&':'?') + q.toString();
    }
    return u;
  }

  function finish(g2, skipped){
    if(sent) return; sent = true;
    var payload = {
      lead_id:lead.lead_id, name:lead.name, email:lead.email, business:g2.business, phone:lead.phone,
      website:body.getAttribute('data-website')||'', trade:body.getAttribute('data-trade')||'',
      sms_consent:lead.sms_consent, company_site:'',
      page_id:pageId, variant:variant, ref:attr.ref||'',
      utm_source:attr.utm_source||'', utm_medium:attr.utm_medium||'', utm_campaign:attr.utm_campaign||'',
      utm_content:attr.utm_content||'', utm_term:attr.utm_term||'',
      q1:g2.answers.q1||'', q2:g2.answers.q2||'', q3:g2.answers.q3||'', q4:g2.answers.q4||''
    };
    if(!skipped) track('questions_done');
    var sendP = Promise.resolve();
    if(!isPlaceholder(CFG.FORM_ENDPOINT)){
      saveUnsent(payload,0);                /* write the copy BEFORE sending */
      sendP = postLead(payload).then(function(r){
        if(settle(r)) console.log('[lead] worker answered', r.status, payload);
        else console.warn('[lead] worker answered', r.status, 'kept for retry');
      }).catch(function(err){ console.warn('[lead] send FAILED, kept for retry', err); });
    }else{
      console.log('[lead] payload NOT sent anywhere (FORM_ENDPOINT is a placeholder)', payload);
    }
    /* booking step */
    g('qpanel').classList.add('hidden');
    var done = g('donepanel'); done.classList.remove('hidden');
    var url = bookingUrl(); g('bookBtn').setAttribute('href', url);
    var bookFired = false;
    function fireBook(){ if(!bookFired){ bookFired = true; track('booking_click'); } }
    g('bookBtn').addEventListener('click',fireBook);
    done.focus();
    if(CFG.BOOKING_AUTO_REDIRECT){
      function wait(ms){ return new Promise(function(res){ setTimeout(res,ms); }); }
      /* go to the calendar once the worker has answered, or after 3 seconds, and never sooner than 0.9 seconds */
      Promise.all([wait(900), Promise.race([sendP, wait(3000)])]).then(function(){ fireBook(); location.href = url; });
    }
  }
  form2.addEventListener('submit',function(ev){
    ev.preventDefault();
    var r = gather(false);
    if(!r){ focusFirstBad(form2); return; }
    finish(r,false);
  });
  g('skipq').addEventListener('click',function(){
    var r = gather(true);
    if(!r){ focusFirstBad(form2); return; }
    finish(r,true);
  });
})();
