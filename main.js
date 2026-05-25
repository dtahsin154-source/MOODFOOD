/* ==========================================================
   DATA — RESTAURANTS
   ========================================================== */

/* ==========================================================
   CULTURE DATA — TÜM 81 İL
   ========================================================== */

// Helper to build a simple dish
/* ==========================================================
   KÜLTÜR VERİSİ — 81 İL (Gerçek Tarihçeler + Yemek Fotoğrafları)
   ========================================================== */

/* Unsplash food API — anahtar kelimeye göre gerçek yemek fotoğrafı */


/* ==========================================================
   PROFILE QUESTIONS
   ========================================================== */
const QS=[
  {k:'ad',lbl:'📝 Adın',type:'text',ph:'Adını yaz…'},
  {k:'tatli',lbl:'🍬 Tatlı sever misin?',opts:['😍 Bayılırım','🙂 Biraz','😐 Pek sevmem']},
  {k:'aci',lbl:'🌶️ Acı sever misin?',opts:['🔥 Acı olmasa olmaz','😅 Biraz olsun','❌ Sevmem']},
  {k:'deniz',lbl:'🦐 Deniz ürünleri?',opts:['🐟 Severim','😬 Pek istemem','🚫 Yemem']},
  {k:'yeni',lbl:'🌍 Yeni tatlar denemek?',opts:['🤩 Bayılırım','🤔 Bazen','🏠 Alıştığım yerler']},
  {k:'ortam',lbl:'🏙️ Ortam tercihin?',opts:['🎉 Kalabalık','🧘 Sakin','⚖️ Fark etmez']},
  {k:'mekan',lbl:'🌿 Mekan tercihin?',opts:['🌤️ Açık hava','🏠 Kapalı','🔀 İkisi de olur']},
  {k:'sabah',lbl:'☕ Kahvaltı / brunch?',opts:['😍 Çok severim','🙂 Ara sıra','😐 Pek değil']},
  {k:'fast',lbl:'🍔 Fast food hakkında?',opts:['🤩 Çok severim','🤔 Bazen','🚫 Tercih etmem']},
  {k:'vejt',lbl:'🥗 Vejetaryen / vegan?',opts:['✅ Evet önemli','🤷 Bazen','❌ Hayır']},
];

function buildProfile(){
  const body=document.getElementById('pbody');
  const steps=document.getElementById('psteps');
  steps.innerHTML=QS.map(()=>'<div class="pstep"></div>').join('');
  body.innerHTML='';
  QS.forEach((q,i)=>{
    const d=document.createElement('div');
    d.className='qb';d.style.animationDelay=(i*.05)+'s';
    if(q.type==='text'){
      d.innerHTML=`<div class="ql">${q.lbl}</div>
        <input class="qin" id="pq-${q.k}" type="text" placeholder="${q.ph}" maxlength="22" oninput="mkstep(${i})"/>`;
    } else {
      d.innerHTML=`<div class="ql">${q.lbl}</div>
        <div class="qch">${q.opts.map(o=>`<button class="qc" onclick="ppick(this,'${q.k}',${i})">${o}</button>`).join('')}</div>`;
    }
    body.appendChild(d);
  });
  const sb=document.createElement('button');
  sb.className='sbtn';sb.textContent = t('save-profile');
  sb.onclick=saveProf;body.appendChild(sb);
}

const prefs={};
function ppick(btn,k,i){
  btn.closest('.qch').querySelectorAll('.qc').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');prefs[k]=btn.textContent.trim();mkstep(i);
}
function mkstep(i){
  const s=document.querySelectorAll('.pstep');s[i]&&s[i].classList.add('done');
}
function saveProf(){
  const ni=document.getElementById('pq-ad');
  ST.user.name=(ni?ni.value.trim():'')||'Kullanıcı';
  ST.user.prefs={...prefs};
  initHome();go('sc-home');
  document.getElementById('bnav').classList.add('show');
  lazyMap();updatePV();
}

/* ==========================================================
   STATE
   ========================================================== */
const ST={
  user:{name:'',prefs:{}},
  mood:'',moodKey:'',
  ri:0,learnLog:[],
  mapA:null,mapB:null,mInited:false,
  city:'Mersin',
  coords:{lat:36.8121,lng:34.6415},
  realRests:[],
};

/* ==========================================================
   SCREEN NAVIGATION
   ========================================================== */
function go(id){
  const cur=document.querySelector('.screen.active');
  if(cur&&cur.id!==id){
    cur.classList.add('exit');cur.classList.remove('active');
    setTimeout(()=>cur.classList.remove('exit'),400);
  }
  const nxt=document.getElementById(id);
  if(!nxt)return;
  nxt.style.transform='translateX(30px)';
  nxt.classList.add('active');
  requestAnimationFrame(()=>{nxt.style.transform='';});
}

function switchTab(tab){
  document.querySelectorAll('.ntab').forEach(t=>t.classList.remove('on'));
  const at=document.querySelector(`.ntab[data-s="${tab}"]`);
  if(at)at.classList.add('on');
  const M={home:'sc-home',map:'sc-map',culture:'sc-culture',myprofile:'sc-myprofile',sug:'sc-suggest'};
  if(M[tab])go(M[tab]);
  if(tab==='sug'){syncSuggestMood();}
  if(tab==='map'){
    setTimeout(()=>{
      if(!ST.mapB) initFullMap();
      else ST.mapB.invalidateSize();
    }, 380);
  }
  if(tab==='culture')renderCulture();
}

/* ==========================================================
   SPLASH / GUEST
   ========================================================== */
function guestStart(){
  ST.user.name='Misafir';
  buildProfile();initHome();go('sc-home');
  document.getElementById('bnav').classList.add('show');
  lazyMap();
}

/* ==========================================================
   GEOLOCATION
   ========================================================== */

/* İlçe → İl eşlemesi
   Nominatim bazen ilçe adı döndürür;
   bu map ile ilçeyi doğru ile bağlıyoruz */
const DISTRICT_MAP={
  // Mersin ilçeleri
  'Tarsus':'Mersin','Silifke':'Mersin','Mut':'Mersin','Erdemli':'Mersin',
  'Anamur':'Mersin','Bozyazı':'Mersin','Gülnar':'Mersin','Mezitli':'Mersin',
  'Toroslar':'Mersin','Yenişehir':'Mersin','Akdeniz':'Mersin',
  // Gaziantep ilçeleri
  'Şahinbey':'Gaziantep','Şehitkâmil':'Gaziantep','Nizip':'Gaziantep',
  'İslahiye':'Gaziantep','Nurdağı':'Gaziantep','Oğuzeli':'Gaziantep',
  // İstanbul ilçeleri
  'Kadıköy':'İstanbul','Beşiktaş':'İstanbul','Beyoğlu':'İstanbul',
  'Fatih':'İstanbul','Üsküdar':'İstanbul','Bakırköy':'İstanbul',
  'Sarıyer':'İstanbul','Kartal':'İstanbul','Maltepe':'İstanbul',
  'Ataşehir':'İstanbul','Pendik':'İstanbul','Beykoz':'İstanbul',
  'Şişli':'İstanbul','Eyüp':'İstanbul','Zeytinburnu':'İstanbul',
  // İzmir ilçeleri
  'Konak':'İzmir','Karşıyaka':'İzmir','Bornova':'İzmir','Buca':'İzmir',
  'Alsancak':'İzmir','Çiğli':'İzmir','Narlıdere':'İzmir',
  // Ankara ilçeleri
  'Çankaya':'Ankara','Keçiören':'Ankara','Yenimahalle':'Ankara',
  'Mamak':'Ankara','Etimesgut':'Ankara','Sincan':'Ankara',
  // Adana ilçeleri
  'Seyhan':'Adana','Yüreğir':'Adana','Çukurova':'Adana','Sarıçam':'Adana',
  // Bursa ilçeleri
  'Osmangazi':'Bursa','Yıldırım':'Bursa','Nilüfer':'Bursa','İnegöl':'Bursa',
  // Trabzon ilçeleri
  'Akçaabat':'Trabzon','Ortahisar':'Trabzon','Araklı':'Trabzon',
  // Kayseri ilçeleri
  'Melikgazi':'Kayseri','Kocasinan':'Kayseri','Talas':'Kayseri',
};

const CNAMES = Object.keys(CDATA);

/* Koordinat bazlı en yakın şehri bul (fallback) */
function nearestCity(lat, lng){
  let best = 'Gaziantep', bestDist = Infinity;
  CNAMES.forEach(city=>{
    const c = CDATA[city];
    const d = Math.sqrt(Math.pow(lat-c.lat,2) + Math.pow(lng-c.lng,2));
    if(d < bestDist){ bestDist = d; best = city; }
  });
  return best;
}

/* Restoran verisi olan en yakın şehri bul */
function cityWithData(name, lat, lng){
  // 1. Doğrudan eşleşme
  if(CDATA[name] && RESTS.some(r=>r.city===name)) return name;
  // 2. İlçe → il eşlemesi
  const mapped = DISTRICT_MAP[name];
  if(mapped && RESTS.some(r=>r.city===mapped)) return mapped;
  // 3. Koordinat bazlı en yakın — sadece restoran olan şehirler arasında
  const citiesWithRests = [...new Set(RESTS.map(r=>r.city))];
  let best = citiesWithRests[0], bestDist = Infinity;
  citiesWithRests.forEach(city=>{
    const c = CDATA[city];
    if(!c) return;
    const d = Math.sqrt(Math.pow(lat-c.lat,2) + Math.pow(lng-c.lng,2));
    if(d < bestDist){ bestDist = d; best = city; }
  });
  return best;
}

function detectCity(){
  const box = document.getElementById('hweath-box');
  if(box) box.classList.add('loading');

  if(!navigator.geolocation){
    setCity('Mersin');
    return;
  }

  document.getElementById('hloc').textContent = t('locating2');
  document.getElementById('mapcnt').textContent = t('searching');

  /* watchPosition — konum değişince otomatik güncelle */
  const watchId = navigator.geolocation.watchPosition(
    pos => {
      const {latitude:lat, longitude:lng, accuracy} = pos.coords;

      /* Önceki konumla aynıysa tekrar yükleme */
      if(ST.coords.lat === lat && ST.coords.lng === lng && ST.realRests.length > 0) return;

      ST.coords = {lat, lng};
      console.log(`📍 GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)} (±${Math.round(accuracy)}m)`);

      /* Hava durumu */
      fetchWeather(lat, lng);

      /* Restoranlar — sadece ilk seferde veya konum değiştiyse */
      if(ST.realRests.length === 0){
        loadRealRests(lat, lng);
      }

      /* Haritaları güncelle */
      if(ST.mapA){ try{ ST.mapA.setView([lat,lng],14); ST.mapA.invalidateSize(); }catch(e){} }
      if(ST.mapB){ try{ ST.mapB.setView([lat,lng],15); ST.mapB.invalidateSize(); }catch(e){} }

      /* Şehir adı — sadece görüntü için */
      fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=tr`)
        .then(r=>r.json())
        .then(d=>{
          const addr = d.address || {};
          const displayName = addr.town || addr.city_district || addr.city || addr.county || 'Konumunuz';
          ST.city = displayName;
          document.getElementById('hloc').textContent = '📍 ' + displayName + ', ' + t('turkey-tr');
        })
        .catch(()=>{
          document.getElementById('hloc').textContent = t('your-loc');
        });

      /* Watch yeterince yakın olduktan sonra durdur */
      if(accuracy < 100) navigator.geolocation.clearWatch(watchId);
    },
    err => {
      console.warn('GPS hatası:', err.message);
      if(box) box.classList.remove('loading');
      document.getElementById('hloc').textContent = t('loc-fail');
      setCity('Mersin');
    },
    {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 60000,
    }
  );
}

/* GPS koordinatından restoranları yükle — şehir adına BAKMAZ */
async function loadRealRests(lat, lng) {
  document.getElementById('mapcnt').textContent = t('rest-searching') || '🔍 Restoranlar aranıyor…';
  document.getElementById('mcitylbl').textContent = t('rest-searching') || '🔍 Yükleniyor…';

  try {
    /* Önce 2km dene, sonuç azsa 5km'ye genişlet */
    let rests = await fetchNearbyRests(lat, lng, 2000);

    if(rests.length < 5){
      console.log('Az sonuç, 5km\'ye genişleniyor…');
      rests = await fetchNearbyRests(lat, lng, 5000);
    }

    if(rests.length === 0){
      document.getElementById('mapcnt').textContent = t('no-rest');
      document.getElementById('mcitylbl').textContent = t('no-rest');
      /* Yine de bekleme kartını göster — kullanıcı tekrar deneyebilir */
      renderNearCards();
      return;
    }

    ST.realRests = rests;

    /* Kartları güncelle */
    renderNearCards();

    /* Sayaç güncelle */
    const cnt = rests.length;
    const nearest = rests[0];
    document.getElementById('mapcnt').textContent =
      `📍 ${cnt} restoran · En yakın: ${nearest.name} (${nearest.dist}km)`;
    document.getElementById('mcitylbl').textContent =
      `${cnt} gerçek restoran · En yakın ${nearest.dist}km`;

    /* Preview haritaya pin ekle */
    if(ST.mapA) addRealPins(ST.mapA, rests, false);

    /* Full harita varsa oraya da ekle */
    if(ST.mapB) addRealPins(ST.mapB, rests, true);

    console.log(`✅ ${cnt} restoran yüklendi (${ST.city || 'konum bazlı'})`);

  } catch(e) {
    console.warn('Restoran yükleme hatası:', e);
    document.getElementById('mapcnt').textContent = t('conn-err');
    document.getElementById('mcitylbl').textContent = t('load-err');
  }
}

/* Sadece şehir adı ve harita — restoran önerisi etkilemez */
function setCityInfoOnly(name, lat, lng){
  ST.city = name;
  const cd = CDATA[name];
  if(lat && lng) ST.coords = {lat, lng};
  else if(cd) ST.coords = {lat: cd.lat, lng: cd.lng};

  document.getElementById('hloc').textContent = '📍 ' + name + ', ' + t('turkey-tr');

  if(ST.mapA){try{ST.mapA.setView([ST.coords.lat, ST.coords.lng], 14); ST.mapA.invalidateSize();}catch(e){}}
  if(ST.mapB){try{ST.mapB.setView([ST.coords.lat, ST.coords.lng], 14); ST.mapB.invalidateSize();}catch(e){}}
}

/* ==========================================================
   HAVA DURUMU — Open-Meteo (ücretsiz, key yok)
   ========================================================== */

/* WMO hava kodu → emoji + Türkçe açıklama */
function wmoToInfo(code, isDay){
  const d = isDay !== 0;
  const map = {
    0:  {em:'☀️', txt:'Açık'},
    1:  {em: d?'🌤️':'🌙', txt:'Çoğunlukla Açık'},
    2:  {em:'⛅', txt:'Parçalı Bulutlu'},
    3:  {em:'☁️', txt:'Kapalı'},
    45: {em:'🌫️', txt:'Sisli'},
    48: {em:'🌫️', txt:'Buzlu Sis'},
    51: {em:'🌦️', txt:'Hafif Çisenti'},
    53: {em:'🌦️', txt:'Orta Çisenti'},
    55: {em:'🌧️', txt:'Yoğun Çisenti'},
    61: {em:'🌧️', txt:'Hafif Yağmur'},
    63: {em:'🌧️', txt:'Yağmurlu'},
    65: {em:'🌧️', txt:'Yoğun Yağmur'},
    71: {em:'🌨️', txt:'Hafif Kar'},
    73: {em:'❄️', txt:'Karlı'},
    75: {em:'❄️', txt:'Yoğun Kar'},
    80: {em:'🌦️', txt:'Sağanak'},
    81: {em:'🌧️', txt:'Kuvvetli Sağanak'},
    82: {em:'⛈️', txt:'Çok Kuvvetli Sağanak'},
    85: {em:'🌨️', txt:'Kar Sağanağı'},
    95: {em:'⛈️', txt:'Fırtınalı'},
    96: {em:'⛈️', txt:'Dolu Fırtınası'},
    99: {em:'⛈️', txt:'Şiddetli Fırtına'},
  };
  return map[code] || {em:'🌡️', txt:'Belirsiz'};
}

function fetchWeather(lat, lng){
  const box = document.getElementById('hweath-box');
  if(box) box.classList.add('loading');

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}`
    + `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day`
    + `&wind_speed_unit=kmh&temperature_unit=celsius&timezone=auto`;

  fetch(url)
    .then(r => r.json())
    .then(data => {
      const c = data.current;
      const info = wmoToInfo(c.weather_code, c.is_day);
      const temp   = Math.round(c.temperature_2m);
      const feels  = Math.round(c.apparent_temperature);
      const humid  = c.relative_humidity_2m;
      const wind   = Math.round(c.wind_speed_10m);

      document.getElementById('htemp').textContent  = temp + '°';
      document.getElementById('hwicon').textContent  = info.em;
      document.getElementById('hwdesc').textContent  = info.txt;
      document.getElementById('hwextra').textContent = `${t('feels')} ${feels}° · 💧${humid}%`;

      if(box) box.classList.remove('loading');

      // State'e kaydet
      ST.weather = { temp, feels, humid, wind, desc: info.txt, em: info.em };
    })
    .catch(()=>{
      /* API çalışmazsa statik veri göster */
      const cd = CDATA[ST.city];
      if(cd){
        document.getElementById('htemp').textContent = cd.temp + '°';
        document.getElementById('hwicon').textContent = cd.w.split(' ')[0];
        document.getElementById('hwdesc').textContent = cd.w.split(' ').slice(1).join(' ');
        document.getElementById('hwextra').textContent = '';
      }
      if(box) box.classList.remove('loading');
    });
}

function setCity(name, lat, lng){
  ST.city = name;
  const cd = CDATA[name];
  const useLat = lat || (cd && cd.lat);
  const useLng = lng || (cd && cd.lng);

  if(useLat && useLng){
    ST.coords = {lat: useLat, lng: useLng};
  }

  // Anlık hava durumunu çek
  if(useLat && useLng){
    fetchWeather(useLat, useLng);
  } else {
    // Koordinat yoksa statik göster
    document.getElementById('htemp').textContent  = cd ? cd.temp+'°' : '—°';
    document.getElementById('hwicon').textContent  = cd ? cd.w.split(' ')[0] : '⛅';
    document.getElementById('hwdesc').textContent  = cd ? cd.w.split(' ').slice(1).join(' ') : '';
    document.getElementById('hwextra').textContent = '';
  }

  // Şehre özel restoran sayısı
  const cityCount = RESTS.filter(r => r.city === name).length;
  const countTxt  = cityCount > 0
    ? `${name} — ${cityCount} restoran`
    : `${name} — ${RESTS.length} restoran`;

  document.getElementById('hloc').textContent     = '📍 ' + name + (name !== t('unknown') ? ', ' + t('turkey') : '');
  document.getElementById('mcitylbl').textContent = countTxt;
  document.getElementById('mapcnt').textContent   = '📍 ' + countTxt;

  if(ST.mapA){try{ST.mapA.setView([ST.coords.lat, ST.coords.lng], 14); ST.mapA.invalidateSize();}catch(e){}}
  if(ST.mapB){try{ST.mapB.setView([ST.coords.lat, ST.coords.lng], 14); ST.mapB.invalidateSize();}catch(e){}}

  renderNearCards();
}

/* ==========================================================
   INIT HOME
   ========================================================== */
function initHome(){
  document.getElementById('hname').textContent=ST.user.name+'! 👋';
  buildMoodRow();
  renderNearCards();
  detectCity();
  renderCulture();
}

/* ==========================================================
   MOOD ROW  — many pills, horizontal scroll
   ========================================================== */
const BANNER_MAP={
  stress:{cls:'stress',txt:'😤 Stresli mod — Sakin ortamlar ve hafif tatlar öneriyorum 🧘'},
  romantik:{cls:'love',txt:'❤️ Romantik mod! En güzel masalar senin için hazırlandı 🌹'},
  kutlama:{cls:'party',txt:'🎉 Kutlama modu! Şehrin en özel mekanları seni bekliyor 🥂'},
  sakin:{cls:'calm',txt:'😌 Sakin mod — Huzurlu köşeler ve sessiz restoranlar listelendi ✨'},
  endiseli:{cls:'stress',txt:'😰 Endişeli mod — Rahatlatıcı ortamlar ve sıcak içecekler öneriyorum 💆'},
  neseli:{cls:'party',txt:'🥳 Neşeli mod! Canlı müzik ve güzel ambiyans ayrıldı sana 🎵'},
  enerji:{cls:'party',txt:'💪 Enerjik mod! Güçlü tatlar ve büyük porsiyonlar listelendi 🍖'},
  melank:{cls:'calm',txt:'😔 Melankolik mod — Seni sarıp sarmalayacak sıcak mekanlar seçildi ☕'},
};

/* ── MOOD CAROUSEL ── */
function buildMoodRow(){
  const row = document.getElementById('moodrow');
  const dots = document.getElementById('mooddots');
  row.innerHTML = '';
  dots.innerHTML = '';

  MOODS.forEach((m, i) => {
    // Kart
    const btn = document.createElement('button');
    btn.className = 'mpill';
    btn.style.cssText = `--mc:${m.mc};--mbg:${m.mbg};--msh:${m.msh}`;
    btn.innerHTML = `<span class="mpill-em">${m.em}</span><span class="mpill-lbl">${m.lbl}</span>`;
    btn.dataset.idx = i;
    btn.onclick = () => {
      // Zaten seçiliyse → seçimi kaldır
      if(btn.classList.contains('on')){
        btn.classList.remove('on');
        ST.mood = ''; ST.moodKey = '';
        // Badge ve açıklama gizle
        const badge = document.getElementById('mood-badge');
        if(badge) badge.style.display = 'none';
        const descBar = document.getElementById('mood-desc-bar');
        if(descBar) descBar.style.display = 'none';
        // Tüm dotları pasife al
        document.querySelectorAll('.mood-dot').forEach(d => d.classList.remove('act'));
        return;
      }
      setMood(btn, m.em + ' ' + m.lbl, m.k, m);
    };
    row.appendChild(btn);

    // Dot
    const dot = document.createElement('div');
    dot.className = 'mood-dot';
    dot.dataset.idx = i;
    dot.onclick = () => scrollToMood(i);
    dots.appendChild(dot);
  });

  // Drag to scroll
  initMoodDrag(row);
  // Hiçbir kart seçili başlamaz — kullanıcı seçecek
}

function scrollToMood(idx){
  const row = document.getElementById('moodrow');
  const cards = row.querySelectorAll('.mpill');
  if(!cards[idx]) return;
  cards[idx].scrollIntoView({behavior:'smooth', block:'nearest', inline:'center'});
}

function updateDots(idx){
  document.querySelectorAll('.mood-dot').forEach((d,i) => {
    d.classList.toggle('act', i === idx);
  });
}

function setMood(btn, name, k, mObj){
  const idx = parseInt(btn.dataset.idx || 0);

  // Kartları güncelle
  document.querySelectorAll('.mpill').forEach(b => b.classList.remove('on'));
  btn.classList.add('on');

  // Aktif kartı görünür alana kaydır
  btn.scrollIntoView({behavior:'smooth', block:'nearest', inline:'center'});

  // Badge güncelle
  const badge = document.getElementById('mood-badge');
  if(badge){
    badge.style.display = 'inline-block';
    badge.textContent = name;
    if(mObj) badge.style.cssText = `display:inline-block;background:${mObj.mbg};color:${mObj.mc};border-color:${mObj.mc}40`;
  }

  // Açıklama bandını güncelle
  const descBar = document.getElementById('mood-desc-bar');
  if(descBar && mObj?.desc){
    descBar.style.display = 'block';
    descBar.textContent = mObj.desc;
    descBar.style.borderLeftColor = mObj.mc;
    descBar.style.opacity = '0';
    requestAnimationFrame(()=>{ descBar.style.opacity = '1'; });
  }

  // Dots güncelle
  updateDots(idx);

  ST.mood = name; ST.moodKey = k;

  // Suggest ekranı mood chip senkronu
  document.querySelectorAll('#pmch .pc').forEach(c => {
    const matches = c.textContent.includes(name.split(' ').slice(1).join(' ') || name);
    if(matches){
      document.querySelectorAll('#pmch .pc').forEach(x => x.classList.remove('on'));
      c.classList.add('on');
    }
  });
  // Stres uyarısı
  const sbox = document.getElementById('sbox');
  if(sbox) sbox.classList.toggle('show', k==='stress'||k==='endiseli');
  if(typeof updateFoodMoodBanner === 'function') updateFoodMoodBanner(k);
  // Mood değişince kartları yeniden sırala
  if(typeof renderNearCards === 'function') renderNearCards();
}

/* Mouse / touch drag-to-scroll */
function initMoodDrag(el){
  let isDown = false, startX = 0, scrollLeft = 0;

  el.addEventListener('mousedown', e => {
    isDown = true;
    el.classList.add('dragging');
    startX = e.pageX - el.offsetLeft;
    scrollLeft = el.scrollLeft;
  });
  el.addEventListener('mouseleave', () => { isDown = false; el.classList.remove('dragging'); });
  el.addEventListener('mouseup',    () => { isDown = false; el.classList.remove('dragging'); });
  el.addEventListener('mousemove',  e => {
    if(!isDown) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const walk = (x - startX) * 1.4;
    el.scrollLeft = scrollLeft - walk;
  });
}

/* ==========================================================
   MAPS — lag-free, tile-blocked-proof
   ========================================================== */

/* Tile seçimi: CartoDB Voyager — referer gerektirmiyor,
   CORS açık, subdomain round-robin ile hızlı.
   {r} = retina suffix (@2x) — otomatik boş kalır normal ekranlarda. */
const TILE = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const TOPT = {
  subdomains: 'abcd',
  maxZoom: 19,
  attribution: '',
  detectRetina: false,   // retina tile istemiyoruz — daha hızlı
  updateWhenIdle: true,  // sadece kullanıcı durduğunda yükle
  keepBuffer: 1,         // minimum buffer — bellek tasarrufu
};

/* Tek bir cache — aynı tile'ı iki kere çekme */
const _tileCache = {};

function mkTileLayer() {
  return L.tileLayer(TILE, TOPT);
}

/* Emoji pin ikonu */
function mkIcon(em) {
  return L.divIcon({
    html: `<div style="background:#E8400C;border-radius:50%;width:36px;height:36px;
      display:flex;align-items:center;justify-content:center;font-size:1rem;
      box-shadow:0 3px 10px rgba(232,64,12,.55);border:2.5px solid #fff;">${em}</div>`,
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

/* Kullanıcı konum noktası */
function mkUserDot(map, lat, lng) {
  return L.circleMarker([lat, lng], {
    radius: 9, fillColor: '#fff',
    color: '#E8400C', weight: 3, fillOpacity: 1,
  }).addTo(map).bindPopup('📍 Konumunuz');
}

/* Pin'leri ekle — preview'da popup yok, full'da var */
/* ==========================================================
   GERÇEK RESTORAN VERİSİ — OpenStreetMap / Overpass API
   ========================================================== */

/* ==========================================================
   GERÇEK RESTORAN VERİSİ — Overpass API (OpenStreetMap)
   Browser'dan direkt çalışır, key gerektirmez, ücretsiz
   ========================================================== */

/* Overpass mirror listesi — biri çalışmazsa diğerini dene */
const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

async function fetchNearbyRests(lat, lng, radius = 3000) {
  const lbl = document.getElementById('mcitylbl');
  if(lbl) lbl.textContent = '🔍 Restoranlar aranıyor…';

  /* Overpass QL — tüm yeme-içme mekanları, isim zorunlu değil */
  const query = `
[out:json][timeout:25];
(
  node["amenity"~"restaurant|cafe|fast_food|bar|pub|food_court|ice_cream|bakery|coffee|canteen|biergarten|bbq"](around:${radius},${lat},${lng});
  way["amenity"~"restaurant|cafe|fast_food|bar|pub|food_court|ice_cream|bakery|coffee|canteen"](around:${radius},${lat},${lng});
  node["shop"~"bakery|butcher|confectionery|deli|pastry"](around:${radius},${lat},${lng});
  node["tourism"="restaurant"](around:${radius},${lat},${lng});
);
out center tags qt;
  `.trim();

  for (const mirror of OVERPASS_MIRRORS) {
    try {
      const res = await fetch(mirror, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(query),
      });
      if (!res.ok) continue;
      const data = await res.json();
      const rests = parseOSMRests(data.elements, lat, lng);
      if (rests.length > 0) {
        console.log(`✅ Overpass: ${rests.length} restoran (${mirror})`);
        return rests;
      }
    } catch(e) {
      console.warn(`Overpass mirror hatası (${mirror}):`, e.message);
    }
  }
  console.warn('Tüm Overpass mirrorları başarısız');
  return [];
}

/* OSM elementlerini iç formata çevir */
function parseOSMRests(elements, userLat, userLng) {
  const seen = new Set();
  return elements
    .map(el => {
      const tags = el.tags || {};
      // İsim yoksa amenity türünü kullan
      const name = tags.name || tags['name:tr'] || tags['brand'] || null;
      if (!name) return null;  // İsim hiç yoksa atla

      const key = name + '|' + (el.lat ?? el.center?.lat);
      if (seen.has(key)) return null;
      seen.add(key);

      const elat = el.lat ?? el.center?.lat;
      const elng = el.lon ?? el.center?.lon;
      if (!elat || !elng) return null;

      const distNum = calcDist(userLat, userLng, elat, elng);
      const dist    = distNum.toFixed(2);

      const amenity = tags.amenity || tags.shop || '';
      const cuisine = osmCuisineTR(tags.cuisine || '', amenity);
      const em      = osmEmoji(tags.cuisine || '', amenity);

      const tel     = tags.phone || tags['contact:phone'] || '';
      const website = tags.website || tags['contact:website'] || '';
      const address = [
        tags['addr:street'],
        tags['addr:housenumber'],
        tags['addr:district'] || tags['addr:city'],
      ].filter(Boolean).join(' ');

      return {
        osm_id: el.id,
        name,
        lat: elat, lng: elng,
        dist, distNum,
        address,
        cuisine, em, tel, website,
        opening: tags.opening_hours || '',
        openNow: null,
        rating: null,
        price: osmPriceTR(tags),
        mood: ['😊 Mutlu','😌 Sakin','🎉 Kutlama','💼 Çalışkan','🤩 Heyecanlı'],
        real: true,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distNum - b.distNum);
  // slice yok — tüm restoranlar gösterilsin
}

/* OSM cuisine tag → Türkçe */
function osmCuisineTR(cuisine, amenity) {
  const c = (cuisine || '').toLowerCase();
  if (c.includes('kebab') || c.includes('turkish')) return 'Türk Mutfağı';
  if (c.includes('pizza'))                           return 'Pizza';
  if (c.includes('burger'))                          return 'Burger';
  if (c.includes('fish') || c.includes('seafood'))  return 'Balık';
  if (c.includes('bakery') || c.includes('pastry')) return 'Pastane';
  if (c.includes('dessert') || c.includes('ice_cream')) return 'Tatlı';
  if (c.includes('sushi') || c.includes('japanese'))return 'Japon';
  if (c.includes('italian'))                         return 'İtalyan';
  if (c.includes('chinese'))                         return 'Çin';
  if (c.includes('indian'))                          return 'Hint';
  if (amenity === 'cafe')       return 'Kafe';
  if (amenity === 'fast_food')  return 'Fast Food';
  if (amenity === 'bar' || amenity === 'pub') return 'Bar';
  if (amenity === 'bakery')     return 'Fırın';
  if (amenity === 'ice_cream')  return 'Dondurma';
  if (c) return capitalize(c.split(';')[0].replace(/_/g,' '));
  return 'Restoran';
}

/* OSM → emoji */
function osmEmoji(cuisine, amenity) {
  const c = (cuisine || '').toLowerCase();
  if (c.includes('kebab') || c.includes('turkish')) return '🥩';
  if (c.includes('pizza'))   return '🍕';
  if (c.includes('burger'))  return '🍔';
  if (c.includes('fish') || c.includes('seafood')) return '🐟';
  if (c.includes('bakery'))  return '🥐';
  if (c.includes('dessert') || c.includes('ice'))  return '🍮';
  if (c.includes('sushi'))   return '🍣';
  if (c.includes('italian')) return '🍝';
  if (amenity === 'cafe')      return '☕';
  if (amenity === 'fast_food') return '🍔';
  if (amenity === 'bar' || amenity === 'pub') return '🍺';
  if (amenity === 'bakery')    return '🥐';
  if (amenity === 'ice_cream') return '🍦';
  return '🍽️';
}

function osmPriceTR(tags) {
  const p = tags['price_range'] || tags['price'] || '';
  if (p.includes('cheap') || p === '1') return '₺';
  if (p.includes('moderate') || p === '2') return '₺₺';
  if (p.includes('expensive') || p === '3') return '₺₺₺';
  return '';
}

function capitalize(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function calcDist(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 +
    Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) *
    Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

/* Google Maps'te aç */
function openGoogleMaps(lat, lng, name) {
  const q = encodeURIComponent(name);
  window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}&query_place_name=${q}`, '_blank');
}

/* Google Maps yol tarifi */
function getDirections(lat, lng) {
  const { lat: uLat, lng: uLng } = ST.coords;
  window.open(`https://www.google.com/maps/dir/${uLat},${uLng}/${lat},${lng}`, '_blank');
}

/* OSM gerçek restoran sonuç kartı */
function showRealRest(r) {
  // Hero — fotoğraf varsa göster, yoksa emoji
  const hero = document.getElementById('rhero');
  if (r.photo) {
    hero.style.backgroundImage = `url(${r.photo})`;
    hero.style.backgroundSize = 'cover';
    hero.style.backgroundPosition = 'center';
    hero.childNodes[0].nodeValue = ' ';
  } else {
    hero.style.backgroundImage = '';
    hero.childNodes[0].nodeValue = r.em + ' ';
  }

  // Match badge → mesafe
  document.getElementById('rmatch').textContent = '📍 ' + r.dist + ' km';

  // Açık/kapalı badge rengi
  if (r.openNow === true) {
    document.getElementById('rmatch').style.background = 'rgba(46,125,50,.75)';
    document.getElementById('rmatch').textContent = t('open-now') + ' · ' + r.dist + 'km';
  } else if (r.openNow === false) {
    document.getElementById('rmatch').style.background = 'rgba(198,40,40,.75)';
    document.getElementById('rmatch').textContent = t('closed-now') + ' · ' + r.dist + 'km';
  } else {
    document.getElementById('rmatch').style.background = '';
    document.getElementById('rmatch').textContent = '📍 ' + r.dist + ' km';
  }

  document.getElementById('rname').textContent = r.name;

  // Chips
  document.getElementById('rchips').innerHTML =
    `<div class="rch o">${r.em} ${r.cuisine}</div>
     <div class="rch g">📍 ${r.dist} km</div>
     ${r.price ? `<div class="rch b">${r.price}</div>` : ''}
     ${r.rating ? `<div class="rch o">⭐ ${r.rating}/10</div>` : ''}`;

  // Mood / info card
  document.getElementById('mmcard').innerHTML =
    `<div style="font-size:1.8rem;">${r.em}</div>
     <div class="mmcard-t">
       <h4>${r.cuisine} · ${r.address || r.dist+' km uzaklıkta'}</h4>
       <p>${r.hoursDisplay || 'Çalışma saati bilgisi yok'}</p>
     </div>`;

  // Info grid
  document.getElementById('rigrid').innerHTML =
    `<div class="rig" style="cursor:pointer" onclick="openGoogleMaps(${r.lat},${r.lng},'${r.name.replace(/'/g,"\\'")}')">
       <div class="v" style="font-size:.95rem;">🗺️</div><div class="l">Google Maps</div>
     </div>
     <div class="rig" style="cursor:pointer" onclick="getDirections(${r.lat},${r.lng})">
       <div class="v" style="font-size:.95rem;">🧭</div><div class="l">Yol Tarifi</div>
     </div>
     ${r.tel ? `<div class="rig" style="cursor:pointer" onclick="window.open('tel:${r.tel}')">
       <div class="v" style="font-size:.95rem;">📞</div><div class="l">Ara</div>
     </div>` : ''}
     ${r.rating ? `<div class="rig">
       <div class="v">📍 OSM</div><div class="l">OpenStreetMap</div>
     </div>` : `<div class="rig">
       <div class="v">${r.dist}km</div><div class="l">Mesafe</div>
     </div>`}`;

  // Yorumlar — Google Maps'e yönlendir
  document.getElementById('grev').innerHTML =
    `<div class="rvc" style="cursor:pointer;border-left-color:#4285F4"
       onclick="window.open('https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.name)}&query_place_name=${encodeURIComponent(r.name)}','_blank')">
       🔍 "${r.name}" için Google Maps\'te gerçek yorumları gör
       <div class="rvauth">— Google Maps yorumlarına git</div>
     </div>
     ${r.website ? `<div class="rvc" style="cursor:pointer;border-left-color:#E8400C"
       onclick="window.open('${r.website}','_blank')">
       🌐 Resmi web sitesini ziyaret et
       <div class="rvauth">— ${r.website.replace(/https?:\/\//,'').split('/')[0]}</div>
     </div>` : ''}`;

  document.getElementById('brev').innerHTML =
    `<div class="rvc bad">⚠️ Veri OpenStreetMap gönüllüleri tarafından eklenmektedir. Bilgiler güncel olmayabilir.
       <div class="rvauth">— OpenStreetMap</div>
     </div>`;

  const lb = document.getElementById('lbtn');
  lb.className = 'lbtn';
  lb.textContent = '❤️ Beğendim — Tercihlerime Ekle';

  document.getElementById('res-ov').classList.add('on');
  document.getElementById('res-pop').classList.add('on');
}

/* Harita pinleri — OSM gerçek restoranlar */
function addRealPins(map, rests, interactive) {
  rests.forEach(r => {
    if (!r.lat || !r.lng) return;
    const marker = L.marker([r.lat, r.lng], { icon: mkIcon(r.em) }).addTo(map);
    if (interactive) {
      const openBadge = r.openNow === true
        ? '<span style="color:#2e7d32;font-weight:800">🟢 Açık</span>'
        : r.openNow === false
        ? '<span style="color:#c62828;font-weight:800">🔴 Kapalı</span>'
        : '';
      marker.bindPopup(
        `<div style="font-family:'Outfit',sans-serif;min-width:170px;padding:2px 0">
          <b style="font-size:.95rem">${r.name}</b><br>
          <small style="color:#888">${r.cuisine} · ${r.dist} km</small>
          ${r.rating ? `<br><small>⭐ ${r.rating}/10</small>` : ''}
          ${openBadge ? `<br><small>${openBadge}</small>` : ''}
          ${r.address ? `<br><small style="color:#aaa;font-size:.7rem">${r.address}</small>` : ''}
          <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
            <a href="https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lng}&query_place_name=${encodeURIComponent(r.name)}"
               target="_blank"
               style="color:#E8400C;font-size:.75rem;font-weight:700;text-decoration:none">
              🗺️ Google Maps
            </a>
            ${r.tel ? `<a href="tel:${r.tel}" style="color:#1565C0;font-size:.75rem;font-weight:700;text-decoration:none">📞 Ara</a>` : ''}
          </div>
        </div>`
      );
      marker.on('click', () => showRealRest(r));
    }
  });
}

function addPins(map, interactive) {
  // Gerçek veri varsa onu kullan, yoksa statik RESTS
  const list = ST.realRests.length > 0 ? ST.realRests : RESTS;
  if (ST.realRests.length > 0) {
    addRealPins(map, list, interactive);
  } else {
    RESTS.forEach((r, i) => {
      const marker = L.marker([r.lat, r.lng], { icon: mkIcon(r.em) }).addTo(map);
      if (interactive) {
        marker.bindPopup(
          `<b style="font-family:'Outfit',sans-serif">${r.name}</b>` +
          `<br><small>${r.cuisine} · ${r.dist} km · ${r.price}</small>`
        );
        marker.on('click', () => showRest(i));
      }
    });
  }
}

/* ── PREVIEW MAP ── */
function initPreviewMap() {
  if (ST.mapA) return;
  const el = document.getElementById('map-prev');
  if (!el) return;
  try {
    ST.mapA = L.map('map-prev', {
      zoomControl:false, attributionControl:false,
      dragging:false, scrollWheelZoom:false,
      touchZoom:false, doubleClickZoom:false,
      boxZoom:false, keyboard:false, tap:false,
    });
    mkTileLayer().addTo(ST.mapA);
    ST.mapA.setView([ST.coords.lat, ST.coords.lng], 14);
    addPins(ST.mapA, false);
    mkUserDot(ST.mapA, ST.coords.lat, ST.coords.lng);
  } catch(e) { console.warn('preview map:', e); }
}

/* ── FULL MAP ── */
async function initFullMap() {
  if (ST.mapB) {
    setTimeout(() => ST.mapB.invalidateSize(), 120);
    return;
  }
  const el = document.getElementById('map-full');
  if (!el) return;

  try {
    ST.mapB = L.map('map-full', {
      zoomControl:true, attributionControl:false, preferCanvas:true,
    });
    mkTileLayer().addTo(ST.mapB);
    ST.mapB.setView([ST.coords.lat, ST.coords.lng], 14);
    setTimeout(() => ST.mapB.invalidateSize(), 150);

    if (!navigator.geolocation) {
      addPins(ST.mapB, true);
      mkUserDot(ST.mapB, ST.coords.lat, ST.coords.lng);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async pos => {
        const {latitude:la, longitude:lo} = pos.coords;
        ST.coords = {lat:la, lng:lo};

        ST.mapB.setView([la, lo], 15);
        if(ST.mapA) ST.mapA.setView([la, lo], 14);

        const uDot = mkUserDot(ST.mapB, la, lo);
        uDot.bindPopup('📍 Konumunuz').openPopup();

        // Eğer daha önce yüklendiyse direkt kullan
        if(ST.realRests.length > 0){
          addRealPins(ST.mapB, ST.realRests, true);
          document.getElementById('mcitylbl').textContent =
            ST.realRests.length + ' gerçek restoran · GPS bazlı';
          return;
        }

        // Yoksa Overpass API'den çek
        document.getElementById('mcitylbl').textContent = '🔍 Yakın restoranlar yükleniyor…';
        const rests = await fetchNearbyRests(la, lo, 3000);

        if(rests.length > 0){
          ST.realRests = rests;
          addRealPins(ST.mapB, rests, true);
          document.getElementById('mcitylbl').textContent =
            rests.length + ' gerçek restoran · En yakın: ' + rests[0].name;
          document.getElementById('mapcnt').textContent =
            '📍 ' + rests.length + ' gerçek restoran yakında';
          renderNearCards();
        } else {
          document.getElementById('mcitylbl').textContent = t('no-rest');
          addPins(ST.mapB, true);
        }
      },
      () => {
        addPins(ST.mapB, true);
        mkUserDot(ST.mapB, ST.coords.lat, ST.coords.lng);
      },
      { enableHighAccuracy:true, timeout:15000, maximumAge:30000 }
    );
  } catch(e) { console.warn('full map:', e); }
}

function lazyMap() { setTimeout(initPreviewMap, 600); }

/* ==========================================================
   SUGGEST SCREEN — popup değil, tam ekran
   ========================================================== */
function openSuggest() {
  /* Ana sayfadaki mood seçimine göre popup'taki mood chip'i senkronize et */
  syncSuggestMood();
  go('sc-suggest');
  syncNavTab('sug');
}

function syncSuggestMood() {
  const name = ST.mood;
  document.querySelectorAll('#pmch .pc').forEach(c => {
    const matches = c.textContent.includes(name.split(' ').slice(1).join(' ') || name);
    if (matches) {
      document.querySelectorAll('#pmch .pc').forEach(x => x.classList.remove('on'));
      c.classList.add('on');
    }
  });
  /* stress uyarısını güncelle */
  document.getElementById('sbox').classList.toggle(
    'show', ST.moodKey === 'stress' || ST.moodKey === 'endiseli'
  );
}

function syncNavTab(tab) {
  document.querySelectorAll('.ntab').forEach(t => t.classList.remove('on'));
  const at = document.querySelector(`.ntab[data-s="${tab}"]`);
  if (at) at.classList.add('on');
}

function spc(el, g) {
  el.closest('.pch').querySelectorAll('.pc').forEach(c => c.classList.remove('on'));
  el.classList.add('on');
}

function findRest(){
  // Gerçek veri varsa onu kullan
  if (ST.realRests.length > 0) {
    let pool = [...ST.realRests].sort((a,b) => a.distNum - b.distNum);
    // Stres modunda sakin mekanları öne al (cafe vs)
    if (ST.moodKey === 'stress' || ST.moodKey === 'endiseli') {
      const calm = pool.filter(r => r.cuisine.toLowerCase().includes('cafe') || r.cuisine.toLowerCase().includes('kafe'));
      if (calm.length) pool = calm;
    }
    const r = pool[ST.ri % pool.length];
    ST.ri++;
    showRealRest(r);
    return;
  }
  // Statik veri
  let pool = RESTS.filter(r => r.mood && r.mood.includes(ST.mood));
  if (!pool.length) pool = RESTS;
  if (ST.moodKey === 'stress' || ST.moodKey === 'endiseli') {
    const calm = pool.filter(r => r.env === 'Sakin' || r.env === 'Açık hava');
    if (calm.length) pool = calm;
  }
  showRest(RESTS.indexOf(pool[ST.ri % pool.length]));
}
function nextSug(){ ST.ri++; findRest(); }

/* ==========================================================
   RESTAURANT RESULT
   ========================================================== */
function showRest(idx){
  const r=RESTS[idx];ST.ri=idx;
  // hero emoji  (text node + badge + btn)
  const hero=document.getElementById('rhero');
  hero.childNodes[0].nodeValue=r.em+' ';
  document.getElementById('rmatch').textContent='🎯 %'+r.match;
  document.getElementById('rname').textContent=r.name;
  document.getElementById('rchips').innerHTML=
    `<div class="rch o">${r.cuisine}</div>
     <div class="rch g">📍 ${r.dist} km</div>
     <div class="rch b">${r.env}</div>
     <div class="rch o">${r.city}</div>`;
  const mn=r.moodNote&&(r.moodNote[ST.moodKey]||r.moodNote[Object.keys(r.moodNote)[0]]);
  document.getElementById('mmcard').innerHTML=mn
    ?`<div style="font-size:2rem;">${ST.mood.split(' ')[0]}</div>
      <div class="mmcard-t"><h4>${ST.mood} Moduna Uyum</h4><p>${mn}</p></div>`
    :`<div style="font-size:2rem;">🎯</div><div class="mmcard-t"><h4>Profiline Göre Seçildi</h4><p>Damak zevkin ve tercihlerinle mükemmel uyum.</p></div>`;
  document.getElementById('rigrid').innerHTML=
    `<div class="rig"><div class="v">${r.dist} km</div><div class="l">Mesafe</div></div>
     <div class="rig"><div class="v">${r.price}</div><div class="l">Ort. Fiyat</div></div>
     <div class="rig"><div class="v">${r.env}</div><div class="l">Ortam</div></div>
     <div class="rig"><div class="v">${r.city}</div><div class="l">Şehir</div></div>`;
  document.getElementById('grev').innerHTML=r.good.map(g=>
    `<div class="rvc">💬 ${g}<div class="rvauth">— Kullanıcı Yorumu</div></div>`).join('');
  document.getElementById('brev').innerHTML=r.bad.map(b=>
    `<div class="rvc bad">⚠️ ${b}<div class="rvauth">— Eleştiri</div></div>`).join('');
  const lb=document.getElementById('lbtn');
  lb.className='lbtn';lb.textContent='❤️ Beğendim — Tercihlerime Ekle';
  document.getElementById('res-ov').classList.add('on');
  document.getElementById('res-pop').classList.add('on');
}
function closeRes(){
  document.getElementById('res-ov').classList.remove('on');
  document.getElementById('res-pop').classList.remove('on');
}

/* ==========================================================
   LIKE / LEARN
   ========================================================== */
function likeRest(){
  const r=RESTS[ST.ri];
  const lb=document.getElementById('lbtn');
  if(lb.classList.contains('liked'))return;
  lb.classList.add('liked');lb.textContent='✅ Tercihlerine Eklendi!';
  const e={icon:'❤️',text:`"${r.name}" beğenildi`,time:nw()};
  ST.learnLog.unshift(e);updateLL();
  showToast('🧠 Yapay zekâ profili güncellendi!');
  ST.ri++;
}
function updateLL(){
  const l=document.getElementById('llist');
  if(!ST.learnLog.length)return;
  l.innerHTML=ST.learnLog.slice(0,8).map(e=>
    `<div class="li"><span class="li-ic">${e.icon}</span><span class="li-tx">${e.text}</span><span class="li-tm">${e.time}</span></div>`
  ).join('');
}
function nw(){const d=new Date();return d.getHours().toString().padStart(2,'0')+':'+d.getMinutes().toString().padStart(2,'0');}

/* ==========================================================
   TOAST
   ========================================================== */
let tT;
function showToast(msg,warn=false){
  const t=document.getElementById('toast');
  t.textContent=msg;t.className='on'+(warn?' warn':'');
  clearTimeout(tT);tT=setTimeout(()=>t.classList.remove('on'),3200);
}

/* ==========================================================
   NEAR CARDS
   ========================================================== */
function renderNearCards(){
  const row = document.getElementById('nearrow');
  const tag = document.getElementById('near-city-tag');
  const lbl = document.getElementById('near-lbl');

  const useReal = ST.realRests.length > 0;

  // Gerçek veri varsa — koordinata göre sıralı
  if(useReal){
    let pool = [...ST.realRests]
      .sort((a,b) => a.distNum - b.distNum)
      ;

    tag.classList.remove('show');
    setTimeout(()=>{
      tag.textContent = `📍 ${pool.length} gerçek mekan`;
      tag.classList.add('show');
    }, 150);
    lbl.textContent = t('near-lbl') || '⭐ Yakınındaki Restoranlar';

    row.innerHTML = '';
    pool.forEach((r, i) => {
      const c = document.createElement('div');
      c.className = 'nc';
      c.style.cssText = `opacity:0;transform:translateY(12px);
        transition:opacity .3s ease ${i*0.05}s,transform .3s ease ${i*0.05}s`;

      const openBadge = r.openNow === true
        ? '<span style="color:#2e7d32;font-size:.7rem;font-weight:800">🟢 Açık</span>'
        : r.openNow === false
        ? '<span style="color:#c62828;font-size:.7rem;font-weight:800">🔴 Kapalı</span>'
        : '';

      c.innerHTML = `
        <div class="nc-img">${r.em}
          <div class="nc-badge" style="background:#4285F4">📍</div>
        </div>
        <div class="nc-body">
          <div class="nc-name">${r.name}</div>
          <div class="nc-meta">
            <span>${r.cuisine}</span>
            <span class="nc-dist">📍 ${r.dist}km</span>
          </div>
          ${openBadge ? `<div style="margin-top:2px">${openBadge}${r.rating ? ` · ⭐ ${r.rating}` : ''}</div>` : ''}
        </div>`;

      c.onclick = () => showRealRest(r);
      row.appendChild(c);
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        c.style.opacity = '1';
        c.style.transform = 'translateY(0)';
      }));
    });

  } else {
    // Gerçek veri yok — konum bekleniyor mesajı
    tag.textContent = '';
    tag.classList.remove('show');
    lbl.textContent = t('near-lbl') || '⭐ Yakınındaki Restoranlar';

    row.innerHTML = `
      <div class="near-waiting">
        <div class="near-waiting-icon">📍</div>
        <div class="near-waiting-title">Konum bekleniyor…</div>
        <div class="near-waiting-sub">Konum izni verince yakınındaki<br>gerçek restoranlar burada görünür</div>
        <button class="near-waiting-btn" onclick="detectCity()">
          📍 Konumu Paylaş
        </button>
      </div>`;
  }
}

/* ==========================================================
   CULTURE  — 81 iller
   ========================================================== */
let curReg='Tümü';let srch='';

function renderCulture(){renderRegTabs();renderCityList();}

function renderRegTabs(){
  const el=document.getElementById('regtabs');
  el.innerHTML=Object.keys(REGIONS).map(r=>
    `<button class="rtab${r===curReg?' on':''}" onclick="setReg('${r}',this)">${r}</button>`
  ).join('');
}
function setReg(r,btn){
  curReg=r;
  document.querySelectorAll('.rtab').forEach(t=>t.classList.remove('on'));
  btn.classList.add('on');renderCityList();
}
function filterC(v){srch=v.toLowerCase().trim();renderCityList();}

function renderCityList(){
  const body=document.getElementById('cbody');body.innerHTML='';
  let cities=Object.keys(CITIES).filter(n=>{
    const cd=CITIES[n];if(!cd||!cd.em)return false;
    const inReg=curReg==='Tümü'||REGIONS[curReg]?.includes(n);
    const mSrch=!srch||n.toLowerCase().includes(srch);
    return inReg&&mSrch;
  }).sort();
  if(!cities.length){
    body.innerHTML='<div style="padding:2rem;text-align:center;color:var(--muted);font-weight:600;">Şehir bulunamadı 🔍</div>';return;
  }
  const grid=document.createElement('div');grid.className='cgrid';
  cities.forEach(name=>{
    const d=CITIES[name];
    const top=d.dishes.slice(0,3).map(di=>di.n);
    const card=document.createElement('div');card.className='ccard';
    card.innerHTML=`
      <div class="cchead">
        <div class="ccicon">${d.em}</div>
        <div class="ccinfo"><h3>${name}</h3><p>${d.reg} · ${d.dishes.length} yemek</p></div>
        <div class="ccarrow">›</div>
      </div>
      <div class="ccdishes">
        ${top.map(n=>`<div class="ccdp">${n}</div>`).join('')}
        ${d.dishes.length>3?`<div class="ccdp">+${d.dishes.length-3} daha</div>`:''}
      </div>`;
    card.onclick=()=>openCity(name);
    grid.appendChild(card);
  });
  body.appendChild(grid);
}

function openCity(name){
  const d=CITIES[name];
  document.getElementById('cdh').childNodes[0].nodeValue=d.em+' ';
  document.getElementById('cdcity').textContent=name;
  document.getElementById('cdreg').textContent=d.reg;
  const el=document.getElementById('cddishes');el.innerHTML='';
  d.dishes.forEach((di,i)=>{
    const item=document.createElement('div');
    item.className='ditem';item.style.animationDelay=(i*.06)+'s';
    // Fotoğraf: Unsplash lazy load, hata olursa emoji göster
    const imgHtml = di.img
      ? `<img src="${di.img}" alt="${di.n}" loading="lazy"
           onload="this.classList.add('loaded')"
           onerror="this.style.display='none'"/>`
      : '';
    item.innerHTML=`
      <div class="drow" onclick="toggleD(${i})">
        <div class="dem">
          ${imgHtml}
          <span class="dem-em">${di.em}</span>
        </div>
        <div class="dinf">
          <h4>${di.n}</h4>
          <div class="dorig">🕰️ ${LANG==='en' && di.orig_en ? di.orig_en : di.orig}</div>
          <span class="dtog" id="dtog-${i}">${t('hist-see')}</span>
        </div>
      </div>
      <div class="ddesc" id="ddesc-${i}">${LANG==='en' && di.desc_en ? di.desc_en : di.desc}</div>
      <div class="dwhere" id="dwhere-${i}">
        <h5>${t('where-eat')}</h5>
        ${di.where.map(w=>`<div class="dwitem">🍴 ${w}</div>`).join('')}
      </div>`;
    el.appendChild(item);
  });
  document.getElementById('city-det').classList.add('on');
}
function toggleD(i){
  const desc=document.getElementById('ddesc-'+i);
  const where=document.getElementById('dwhere-'+i);
  const tog=document.getElementById('dtog-'+i);
  const open=desc.classList.contains('open');
  desc.classList.toggle('open',!open);where.classList.toggle('open',!open);
  tog.textContent=open?t('hist-see'):t('hist-close');
}
function closeCityDet(){document.getElementById('city-det').classList.remove('on');}

/* ==========================================================
   PROFILE VIEW
   ========================================================== */
/* ==========================================================
   AVATAR UPLOAD
   ========================================================== */
const AV_KEY = 'moodfood_avatar';

function handleAvatarUpload(e){
  const file = e.target.files[0];
  if(!file) return;
  if(!file.type.startsWith('image/')){ showToast('⚠️ Lütfen bir resim dosyası seç.', true); return; }

  const reader = new FileReader();
  reader.onload = ev => {
    const raw = ev.target.result;
    // Canvas ile 200x200 kare kırp
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 200;
      const ctx = canvas.getContext('2d');
      // Merkez kırp
      const size = Math.min(img.width, img.height);
      const sx   = (img.width  - size) / 2;
      const sy   = (img.height - size) / 2;
      // Daire mask
      ctx.beginPath();
      ctx.arc(100, 100, 100, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, sx, sy, size, size, 0, 0, 200, 200);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setAvatar(dataUrl);
      // localStorage'a kaydet
      try { localStorage.setItem(AV_KEY, dataUrl); } catch(err){}
    };
    img.src = raw;
  };
  reader.readAsDataURL(file);
  // Input'u sıfırla — aynı dosyayı tekrar seçebilsin
  e.target.value = '';
}

function setAvatar(dataUrl){
  const av = document.getElementById('pvav');
  const actions = document.getElementById('av-actions');
  if(!av) return;

  if(dataUrl){
    av.innerHTML = `<img src="${dataUrl}" alt="Profil"/>`;
    av.classList.add('flash');
    setTimeout(()=> av.classList.remove('flash'), 700);
    if(actions) actions.classList.add('show');
    ST.user.avatar = dataUrl;
    showToast('📸 Profil fotoğrafı güncellendi!');
  } else {
    av.innerHTML = '👤';
    if(actions) actions.classList.remove('show');
    ST.user.avatar = null;
  }
}

function removeAvatar(){
  setAvatar(null);
  try { localStorage.removeItem(AV_KEY); } catch(e){}
  showToast('🗑️ Profil fotoğrafı kaldırıldı.');
}

function loadSavedAvatar(){
  try {
    const saved = localStorage.getItem(AV_KEY);
    if(saved) setAvatar(saved);
  } catch(e){}
}

function updatePV(){
  document.getElementById('pvname').textContent = ST.user.name;
  // Kayıtlı avatarı yükle
  loadSavedAvatar();
  const tags = document.getElementById('pvtags');
  const M = {tatli:'🍬',aci:'🌶️',deniz:'🦐',yeni:'🌍',ortam:'🏙️',mekan:'🌿',sabah:'☕',fast:'🍔',vejt:'🥗'};
  const e = Object.entries(ST.user.prefs);
  if(!e.length){ tags.innerHTML='<span style="color:var(--muted);font-size:.85rem;">Profil doldurun.</span>'; return; }
  tags.innerHTML = e.map(([k,v])=>`<div class="ptag">${M[k]||''} ${v}</div>`).join('');
}

/* ==========================================================
   BOOT
   ========================================================== */
/* ══════════════════════════════════════════════════════
   FAVORİLER
   ══════════════════════════════════════════════════════ */
function getFavs(){ try{ return JSON.parse(localStorage.getItem('mf_favs')||'[]'); }catch(e){return[];} }
function saveFavs(arr){ try{ localStorage.setItem('mf_favs', JSON.stringify(arr)); }catch(e){} }

function likeRest(){
  const r = ST.currentRest;
  if(!r){ showToast('❤️ Önce bir restoran seç!'); return; }
  const favs = getFavs();
  const exists = favs.find(f => f.name === r.name);
  if(exists){
    showToast('💔 Favorilerden çıkarıldı');
    saveFavs(favs.filter(f => f.name !== r.name));
    const lb = document.getElementById('lbtn');
    if(lb){ lb.textContent = '❤️ Beğendim — Tercihlerime Ekle'; lb.className = 'lbtn'; }
  } else {
    favs.unshift({ name:r.name, cuisine:r.cuisine||'Restoran', dist:r.dist, em:r.em||'🍽️', lat:r.lat, lng:r.lng, date:new Date().toLocaleDateString('tr') });
    saveFavs(favs);
    showToast('❤️ Favorilere eklendi!');
    const lb = document.getElementById('lbtn');
    if(lb){ lb.textContent = '✅ Favorilerde!'; lb.className = 'lbtn liked'; }
    // İstatistik güncelle
    updateStats();
  }
  renderFavList();
}

function renderFavList(){
  const favs = getFavs();
  const el = document.getElementById('fav-list');
  const cnt = document.getElementById('fav-cnt');
  if(!el) return;
  if(cnt) cnt.textContent = favs.length;
  if(favs.length === 0){
    el.innerHTML = '<div class="fav-empty">Henüz favori eklemediniz.<br>Restoran kartındaki ❤️ butonuna tıklayın.</div>';
    return;
  }
  el.innerHTML = favs.map((f,i) => `
    <div class="fav-item" onclick="goToFav(${i})">
      <div class="fav-item-em">${f.em}</div>
      <div class="fav-item-info">
        <div class="fav-item-name">${f.name}</div>
        <div class="fav-item-meta">${f.cuisine} · ${f.dist}km · ${f.date}</div>
      </div>
      <span class="fav-item-del" onclick="deleteFav(${i},event)">✕</span>
    </div>`).join('');
}

function goToFav(i){
  const f = getFavs()[i];
  if(!f) return;
  showRealRest(f);
}

function deleteFav(i, e){
  e.stopPropagation();
  const favs = getFavs();
  favs.splice(i,1);
  saveFavs(favs);
  renderFavList();
  updateStats();
  showToast('🗑️ Favorilerden silindi');
}

/* ══════════════════════════════════════════════════════
   YORUMLAR
   ══════════════════════════════════════════════════════ */
let _reviewStars = 0;
let _reviewRest  = null;

function getReviews(){ try{ return JSON.parse(localStorage.getItem('mf_reviews')||'[]'); }catch(e){return[];} }
function saveReviews(arr){ try{ localStorage.setItem('mf_reviews', JSON.stringify(arr)); }catch(e){} }

function openReviewModal(){
  _reviewRest = ST.currentRest;
  if(!_reviewRest){ showToast('Önce bir restoran seç!'); return; }
  _reviewStars = 0;
  document.getElementById('review-rest-name').textContent = _reviewRest.name;
  document.getElementById('review-ta').value = '';
  document.getElementById('review-char-cnt').textContent = '0';
  document.querySelectorAll('.star').forEach(s => s.classList.remove('on'));
  document.getElementById('star-label').textContent = 'Puan seçin';
  document.querySelectorAll('.rtag').forEach(t => t.classList.remove('on'));
  document.getElementById('review-modal').classList.add('open');
}

function closeReviewModal(){
  document.getElementById('review-modal').classList.remove('open');
}

function setStars(n){
  _reviewStars = n;
  const labels = ['','😞 Berbat','😕 Kötü','😐 İdare Eder','😊 İyi','🤩 Harika!'];
  document.getElementById('star-label').textContent = labels[n] || '';
  document.querySelectorAll('.star').forEach(s => {
    s.classList.toggle('on', parseInt(s.dataset.v) <= n);
  });
}

function toggleRTag(el){ el.classList.toggle('on'); }

document.addEventListener('input', e => {
  if(e.target.id === 'review-ta'){
    document.getElementById('review-char-cnt').textContent = e.target.value.length;
  }
});

function submitReview(){
  if(_reviewStars === 0){ showToast('⭐ Lütfen puan verin!'); return; }
  const text = document.getElementById('review-ta').value.trim();
  const tags = [...document.querySelectorAll('.rtag.on')].map(t => t.textContent);
  const reviews = getReviews();
  reviews.unshift({
    restName: _reviewRest.name,
    restEm: _reviewRest.em || '🍽️',
    stars: _reviewStars,
    text,
    tags,
    date: new Date().toLocaleDateString('tr'),
    cuisine: _reviewRest.cuisine || ''
  });
  saveReviews(reviews);
  closeReviewModal();
  showToast('✅ Yorumunuz kaydedildi!');
  renderMyReviews();
  updateStats();
}

function renderMyReviews(){
  const reviews = getReviews();
  const el = document.getElementById('my-reviews');
  const cnt = document.getElementById('rev-cnt');
  if(!el) return;
  if(cnt) cnt.textContent = reviews.length;
  if(reviews.length === 0){
    el.innerHTML = '<div class="fav-empty">Henüz yorum yazmadınız.</div>';
    return;
  }
  el.innerHTML = reviews.slice(0,10).map(r => `
    <div class="my-review-item">
      <div class="my-review-rest">${r.restEm} ${r.restName}</div>
      <div class="my-review-stars">${'★'.repeat(r.stars)}${'☆'.repeat(5-r.stars)}</div>
      ${r.text ? `<div class="my-review-text">${r.text}</div>` : ''}
      ${r.tags?.length ? `<div class="my-review-tags">${r.tags.map(t=>`<span class="my-review-tag">${t}</span>`).join('')}</div>` : ''}
      <div class="my-review-date">${r.date}</div>
    </div>`).join('');
}

/* ══════════════════════════════════════════════════════
   PAYLAŞIM
   ══════════════════════════════════════════════════════ */
function openShareModal(){
  const r = ST.currentRest;
  if(!r){ showToast('Önce bir restoran seç!'); return; }
  document.getElementById('share-preview').textContent = `${r.em||'🍽️'} ${r.name} · ${r.cuisine||''} · ${r.dist}km`;
  document.getElementById('share-modal').classList.add('open');
}
function closeShareModal(){ document.getElementById('share-modal').classList.remove('open'); }

function shareRest(via){
  const r = ST.currentRest;
  if(!r) return;
  const text = `🍽️ MoodFood öneriyor: ${r.name} — ${r.cuisine||'Restoran'}, ${r.dist}km uzakta!`;
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lng}`;
  _share(via, text, mapUrl);
  closeShareModal();
}

function shareApp(via){
  const text = '🍽️ MoodFood — Ruh haline göre restoran keşfet! Yapay zekâ destekli ücretsiz uygulama.';
  const url  = window.location.href;
  _share(via, text, url);
}

function _share(via, text, url){
  if(via === 'whatsapp'){
    window.open(`https://wa.me/?text=${encodeURIComponent(text+'\n'+url)}`, '_blank');
  } else if(via === 'twitter'){
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank');
  } else if(via === 'gmap'){
    window.open(url, '_blank');
  } else {
    navigator.clipboard.writeText(text+'\n'+url).then(() => showToast('🔗 Link kopyalandı!')).catch(() => showToast('❌ Kopyalanamadı'));
  }
}

/* ══════════════════════════════════════════════════════
   AYARLAR
   ══════════════════════════════════════════════════════ */
function toggleNotif(){
  const tog = document.getElementById('notif-toggle');
  if(!tog) return;
  const on = !tog.classList.contains('on');
  tog.classList.toggle('on', on);
  localStorage.setItem('mf_notif', on ? '1' : '0');
  if(on) scheduleNotif();
  showToast(t(on ? 'toast-notif-on' : 'toast-notif-off'));
}

function scheduleNotif(){
  if(!('Notification' in window)) return;
  Notification.requestPermission().then(p => {
    if(p === 'granted'){
      showToast('✅ Bildirimler açıldı!');
    }
  });
}

function toggleDark(){
  const tog = document.getElementById('dark-toggle');
  if(!tog) return;
  const on = !tog.classList.contains('on');
  tog.classList.toggle('on', on);
  document.body.classList.toggle('dark', on);
  localStorage.setItem('mf_dark', on ? '1' : '0');
  showToast(t(on ? 'toast-dark-on' : 'toast-dark-off'));
}

function clearData(){
  if(!confirm('Tüm favori, yorum ve profil verileri silinecek. Emin misin?')) return;
  ['mf_favs','mf_reviews','mf_profile','mf_notif','mf_dark','mf_visited'].forEach(k => localStorage.removeItem(k));
  showToast('🗑️ Tüm veriler temizlendi');
  setTimeout(() => location.reload(), 1200);
}

/* ══════════════════════════════════════════════════════
   İSTATİSTİK
   ══════════════════════════════════════════════════════ */
function getVisited(){ try{ return JSON.parse(localStorage.getItem('mf_visited')||'[]'); }catch(e){return[];} }

function updateStats(){
  const favs = getFavs().length;
  const revs = getReviews().length;
  const vis  = getVisited().length;
  const sv = document.getElementById('stat-visits');
  const sf = document.getElementById('stat-favs');
  const sr = document.getElementById('stat-reviews');
  if(sv) sv.textContent = vis;
  if(sf) sf.textContent = favs;
  if(sr) sr.textContent = revs;
  if(document.getElementById('fav-cnt')) document.getElementById('fav-cnt').textContent = favs;
  if(document.getElementById('rev-cnt')) document.getElementById('rev-cnt').textContent = revs;
}

function trackVisit(restName){
  const v = getVisited();
  if(!v.includes(restName)){
    v.unshift(restName);
    try{ localStorage.setItem('mf_visited', JSON.stringify(v.slice(0,100))); }catch(e){}
    updateStats();
  }
}

/* ══════════════════════════════════════════════════════
   MEVCUT REST TRACK — showRealRest / showRest çağrısında
   ══════════════════════════════════════════════════════ */
// ST.currentRest — aktif gösterilen restoranı tut
const _origShowRealRest = showRealRest;
showRealRest = function(r){
  ST.currentRest = r;
  trackVisit(r.name);
  // Favori mi kontrol et
  const favs = getFavs();
  const isFav = !!favs.find(f => f.name === r.name);
  _origShowRealRest(r);
  const lb = document.getElementById('lbtn');
  if(lb && isFav){ lb.textContent = '✅ Favorilerde!'; lb.className = 'lbtn liked'; }
};

/* ══════════════════════════════════════════════════════
   BAŞLANGIÇTA YÜKLE
   ══════════════════════════════════════════════════════ */
function loadSavedSettings(){
  // Karanlık mod
  if(localStorage.getItem('mf_dark') === '1'){
    document.body.classList.add('dark');
    const tog = document.getElementById('dark-toggle');
    if(tog) tog.classList.add('on');
  }
  // Bildirim
  if(localStorage.getItem('mf_notif') === '1'){
    const tog = document.getElementById('notif-toggle');
    if(tog) tog.classList.add('on');
  }
  // Favoriler
  renderFavList();
  renderMyReviews();
  updateStats();
}

window.addEventListener('DOMContentLoaded',()=>{
  buildProfile();
  renderCulture();
  loadSavedAvatar();
  loadSavedSettings();

  // Dil uygula
  LANG = localStorage.getItem('mf_lang') || 'tr';
  applyLang();

  // Oturum kontrolü — kayıtlı kullanıcıyı tanı
  if(checkSession()){
    addLogoutToMenu();
  }
});
/* ── 3 NOKTA MENÜ ─────────────────────────────── */
function toggleProfileMenu(){
  const m = document.getElementById('pv-dots-menu');
  if(!m) return;
  m.classList.toggle('open');
  // Dışarı tıklayınca kapat
  if(m.classList.contains('open')){
    setTimeout(() => document.addEventListener('click', _closePVMenu, {once:true}), 10);
  }
}
function _closePVMenu(){ closeProfileMenu(); }
function closeProfileMenu(){
  const m = document.getElementById('pv-dots-menu');
  if(m) m.classList.remove('open');
}

/* Avatar varsa "Fotoğrafı Kaldır" seçeneğini göster */
const _origSetAvatar = typeof setAvatar !== 'undefined' ? setAvatar : null;
function _updateProfileMenuAvatarState(){
  const rem = document.getElementById('pv-remove-av');
  const av  = document.getElementById('pvav');
  if(!rem || !av) return;
  // Avatar emoji değilse (yani gerçek fotoğraf varsa) göster
  rem.style.display = av.style.backgroundImage ? 'flex' : 'none';
}
// switchTab('myprofile') çağrısında menüyü güncelle
const _origSwitchTab2 = typeof switchTab !== 'undefined' ? switchTab : null;

/* ══════════════════════════════════════════════════════
   AUTH — Kayıt / Giriş / Oturum Yönetimi
   ══════════════════════════════════════════════════════ */

const AUTH_KEY    = 'mf_users';
const SESSION_KEY = 'mf_session';

/* Tüm kullanıcıları al */
function getUsers(){
  try{ return JSON.parse(localStorage.getItem(AUTH_KEY)||'{}'); }catch(e){return{};}
}

/* Oturum kontrolü — sayfa açılınca çağrılır */
function checkSession(){
  try{
    const s = JSON.parse(localStorage.getItem(SESSION_KEY)||'null');
    if(!s) return false;
    const users = getUsers();
    const u = users[s.email];
    if(!u) return false;
    // Hatırla seçildiyse süresiz, yoksa 24 saat
    if(!s.remember && Date.now() - s.ts > 86400000){
      localStorage.removeItem(SESSION_KEY);
      return false;
    }
    // Giriş yapılmış — kullanıcıyı yükle
    loginUser(u, false);
    return true;
  }catch(e){return false;}
}

/* Kullanıcıyı uygulamaya al */
function loginUser(u, saveSession){
  ST.user = { name: u.name + ' ' + u.surname, prefs: u.prefs || {} };

  // Profil sayfasında adı göster
  const hname = document.getElementById('hname');
  if(hname) hname.textContent = u.name + ' 👋';
  const pvname = document.getElementById('pvname');
  if(pvname) pvname.textContent = u.name + ' ' + u.surname;
  const pvsub = document.getElementById('pvsub');
  if(pvsub) pvsub.textContent = u.email;

  // Avatar
  if(u.avatar){
    const av = document.getElementById('pvav');
    if(av){ av.style.backgroundImage=`url(${u.avatar})`; av.style.backgroundSize='cover'; av.textContent=''; }
  }

  if(saveSession !== false){
    const remember = document.getElementById('remember-me');
    const rem = remember ? remember.checked : true;
    try{
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        email: u.email, ts: Date.now(), remember: rem
      }));
    }catch(e){}
  }
}

/* KAYIT OL */
function doRegister(){
  const name    = document.getElementById('reg-name').value.trim();
  const surname = document.getElementById('reg-surname').value.trim();
  const email   = document.getElementById('reg-email').value.trim().toLowerCase();
  const pw      = document.getElementById('reg-pw').value;
  const pw2     = document.getElementById('reg-pw2').value;
  const errEl   = document.getElementById('reg-err');

  // Validasyon
  if(!name || !surname){ errEl.textContent = '⚠️ Ad ve soyad gerekli'; return; }
  if(!email || !email.includes('@')){ errEl.textContent = '⚠️ Geçerli bir e-posta gir'; return; }
  if(pw.length < 6){ errEl.textContent = '⚠️ Şifre en az 6 karakter olmalı'; return; }
  if(pw !== pw2){ errEl.textContent = '⚠️ Şifreler eşleşmiyor'; return; }

  const users = getUsers();
  if(users[email]){ errEl.textContent = '⚠️ Bu e-posta zaten kayıtlı'; return; }

  // Kullanıcı oluştur
  users[email] = { name, surname, email, pw: btoa(pw), prefs:{}, created: new Date().toLocaleDateString('tr') };
  try{ localStorage.setItem(AUTH_KEY, JSON.stringify(users)); }catch(e){}

  errEl.textContent = '';
  showToast('🎉 Hoş geldin ' + name + '!');

  // Giriş yaptır ve profil kurulumuna yönlendir
  loginUser(users[email]);

  // İsmi ST'ye kaydet
  ST.user.name = name + ' ' + surname;

  setTimeout(()=> go('sc-profile'), 800);
}

/* GİRİŞ YAP */
function doLogin(){
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const pw    = document.getElementById('login-pw').value;
  const errEl = document.getElementById('login-err');

  if(!email){ errEl.textContent = '⚠️ E-posta gerekli'; return; }
  if(!pw){ errEl.textContent = '⚠️ Şifre gerekli'; return; }

  const users = getUsers();
  const u = users[email];

  if(!u){ errEl.textContent = '⚠️ Bu e-posta ile kayıt bulunamadı'; return; }
  if(btoa(pw) !== u.pw){ errEl.textContent = '⚠️ Şifre yanlış'; return; }

  errEl.textContent = '';
  loginUser(u, true);
  showToast('👋 Hoş geldin ' + u.name + '!');

  setTimeout(()=> guestStart(), 600);
}

/* ÇIKIŞ YAP */
function doLogout(){
  localStorage.removeItem(SESSION_KEY);
  showToast('👋 Çıkış yapıldı');
  setTimeout(()=>{ location.reload(); }, 800);
}

/* Şifre göster/gizle */
function togglePw(id, btn){
  const inp = document.getElementById(id);
  if(!inp) return;
  if(inp.type === 'password'){
    inp.type = 'text';
    btn.textContent = '🙈';
  } else {
    inp.type = 'password';
    btn.textContent = '👁';
  }
}

/* Profil menüsüne çıkış ekle */
function addLogoutToMenu(){
  const menu = document.getElementById('pv-dots-menu');
  if(!menu || menu.querySelector('.logout-item')) return;
  const div = document.createElement('div');
  div.className = 'pv-menu-item danger logout-item';
  div.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="17"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg> Çıkış Yap';
  div.onclick = ()=>{ closeProfileMenu(); doLogout(); };
  menu.appendChild(div);
}

/* ══════════════════════════════════════════════════════
   DİL SİSTEMİ — TR / EN
   ══════════════════════════════════════════════════════ */

const LANGS = {
  tr: {
    // Splash
    'spl-badge':      '✦ YAPAY ZEKÂ DESTEKLİ ✦',
    'spl-sub':        'Ruh haline göre en doğru restoranı keşfet',
    'btn-register':   '✨ Ücretsiz Kayıt Ol',
    'btn-login':      '🔑 Giriş Yap',
    'btn-guest':      'Kayıtsız devam et →',
    // Auth
    'reg-title':      'Hesap Oluştur',
    'reg-sub':        'Kişisel profil ile daha iyi öneriler al',
    'reg-name':       'Ad',
    'reg-surname':    'Soyad',
    'reg-email':      'E-posta',
    'reg-pw':         'Şifre',
    'reg-pw2':        'Şifre Tekrar',
    'reg-ph-name':    'Adın',
    'reg-ph-surname': 'Soyadın',
    'reg-ph-email':   'ornek@mail.com',
    'reg-ph-pw':      'En az 6 karakter',
    'reg-ph-pw2':     'Şifreyi tekrar gir',
    'reg-btn':        'Kayıt Ol →',
    'reg-switch':     'Zaten hesabın var mı?',
    'reg-switch-link':'Giriş Yap',
    'login-title':    'Tekrar Hoş Geldin 👋',
    'login-sub':      'Hesabına giriş yap',
    'login-pw':       'Şifre',
    'login-ph-pw':    'Şifren',
    'login-remember': 'Beni hatırla',
    'login-btn':      'Giriş Yap →',
    'login-switch':   'Hesabın yok mu?',
    'login-switch-link':'Kayıt Ol',
    // Home
    'hhi':            'MERHABA 👋',
    'mood-title':     '🎭 Şu anki ruhun',
    'near-lbl':       'Sana Yakın',
    'map-section':    'Yakınında',
    'map-see-all':    'Haritada gör →',
    'shero-tag':      '✦ Yapay Zekâ',
    'shero-title':    'Sana Özel Restoran Bul',
    'shero-sub':      'Ruhuna göre en yakın yeri seçiyorum',
    'mapcnt':         '📍 Konum alınıyor…',
    'hloc-default':   '📍 Konum alınıyor…',
    // Nav
    'nav-home':       'Ana Sayfa',
    'nav-map':        'Harita',
    'nav-sug':        'Öner',
    'nav-culture':    'Yöresel',
    'nav-profile':    'Profil',
    // Map
    'map-title':      '📍 Yakınımdaki Restoranlar',
    'map-loading':    'Konum algılanıyor…',
    // Culture
    'culture-title':  '🌍 Yöresel Tatlar',
    'culture-sub':    '81 ilde kültürel yemek keşfi',
    'culture-search': 'Şehir ara… (örn: Gaziantep, Rize)',
    // Profile
    'profile-title':  'Profilim',
    'stat-visits':    'Ziyaret',
    'stat-favs':      'Favori',
    'stat-reviews':   'Yorum',
    'fav-section':    '❤️ Favori Restoranlar',
    'rev-section':    '💬 Yorumlarım',
    'share-section':  '📤 Arkadaşlarınla Paylaş',
    'ai-section':     '🤖 Yapay Zekâ Günlüğü',
    'settings-title': '⚙️ Ayarlar',
    'set-notif':      '🔔 Öğle Hatırlatıcısı',
    'set-dark':       '🌙 Karanlık Mod',
    'set-clear':      '🗑️ Verileri Temizle',
    'fav-empty':      'Henüz favori eklemediniz.<br>Restoran kartındaki ❤️ butonuna tıklayın.',
    'rev-empty':      'Henüz yorum yazmadınız.',
    // Suggest
    'sug-title':      '🤖 Yapay Zekâ Öneriyor',
    'sug-sub':        'Sana özel restoran buluyorum',
    // Waiting
    'waiting-title':  'Konum bekleniyor…',
    'waiting-sub':    'Konum izni verince yakınındaki<br>gerçek restoranlar burada görünür',
    'waiting-btn':    '📍 Konumu Paylaş',
    // Rest card
    'lbtn':           '❤️ Beğendim — Tercihlerime Ekle',
    'nbtn':           '🔄 Başka Öneri Göster',
    'review-btn':     '✍️ Yorum Yaz',
    'share-btn-txt':  '📤 Paylaş',
    // Menu
    'menu-photo':     'Fotoğraf Değiştir',
    'menu-remove':    'Fotoğrafı Kaldır',
    'menu-edit':      'Profili Düzenle',
    'menu-share':     'Uygulamayı Paylaş',
    'menu-clear':     'Verileri Temizle',
    'menu-logout':    'Çıkış Yap',
    // Toast
    'toast-fav-add':  '❤️ Favorilere eklendi!',
    'toast-fav-rem':  '💔 Favorilerden çıkarıldı',
    'toast-rev-save': '✅ Yorumunuz kaydedildi!',
    'toast-copied':   '🔗 Link kopyalandı!',
    'toast-dark-on':  '🌙 Karanlık mod açık',
    'toast-dark-off': '☀️ Aydınlık mod açık',
    'toast-notif-on': '🔔 Hatırlatıcı açık!',
    'toast-notif-off':'🔕 Hatırlatıcı kapalı',
    'toast-cleared':  '🗑️ Tüm veriler temizlendi',
    'toast-logout':   '👋 Çıkış yapıldı',
    // Map & location
    'map-live':         'CANLI',
    'locating2':        '📍 Konum alınıyor…',
    'searching':        '🔍 Restoran aranıyor…',
    'no-rest':          '⚠️ Yakında restoran bulunamadı',
    'conn-err':         '⚠️ Bağlantı hatası — tekrar dene',
    'load-err':         '⚠️ Yüklenemedi',
    'your-loc':         '📍 Konumunuz',
    'loc-fail':         '📍 Konum alınamadı',
    'turkey':           'Türkiye',
    'unknown':          'Bilinmiyor',
    // Weather
    'feels':            'Hissedilen',
    // Near
    'nearest':          'En yakın',
    'real-rests':       'gerçek restoran',
    // Rest card
    'open-now':         '🟢 Açık',
    'closed-now':       '🔴 Kapalı',
    // Profile setup
    'save-profile':     '✨ Profili Kaydet & Başla',
    'taste-profile':    '🧬 Damak Profili',
    'prof-empty':       'Profil oluşturun.',
    'ai-log':           '🤖 Yapay Zekâ Günlüğü',
    'share-friends':    '📤 Arkadaşlarınla Paylaş',
    'lunch-reminder':   '🔔 Öğle Hatırlatıcısı',
    'dark-mode':        '🌙 Karanlık Mod',
    'clear-data':       '🗑️ Verileri Temizle',
    'remember-me':      'Beni hatırla',
    'find-best':        '🔍 En İyi Restoranı Bul',
    // Suggest chips
    'chip-local':       '🫕 Yöresel',
    // Stat
    'stat-visit':       'Ziyaret',
    // Suggest screen
    'pql-kisi':         '👥 Kaç kişisiniz?',
    'pql-mood':         '🎭 Ruhunuz nasıl?',
    'pql-food':         '🍽️ Ne yemek istiyorsunuz?',
    'pql-dist':         '📍 Maks. mesafe:',
    'pql-budget':       '💰 Bütçe:',
    'pql-env':          '🌿 Ortam tercihi?',
    'pc-1kisi':         '1 kişi',
    'pc-2kisi':         '2 kişi',
    'pc-35kisi':        '3–5 kişi',
    'pc-6kisi':         '6+ kişi',
    'pc-et':            '🥩 Et yemekleri',
    'pc-deniz':         '🐟 Deniz ürünleri',
    'pc-hafif':         '🥗 Hafif',
    'pc-fastfood':      '🍕 Fast food',
    'pc-makarna':       '🍝 Makarna',
    'pc-corba':         '🍲 Çorba',
    'pc-kahvalti':      '🥞 Kahvaltı',
    'pc-acik':          '🌤️ Açık hava',
    'pc-kapali':        '🏠 Kapalı',
    // Suggest moods
    'pc-mutlu':         '😊 Mutlu',
    'pc-kutlama':       '🎉 Kutlama',
    'pc-sakin':         '😌 Sakin',
    'pc-stresli':       '😤 Stresli',
    'pc-romantik':      '❤️ Romantik',
    'pc-yorgun':        '😴 Yorgun',
    'pc-caliskan':      '💼 Çalışkan',
    'pc-heyecanli':     '🤩 Heyecanlı',
    // Culture
    'hist-see':         '▼ Tarihçeyi Gör',
    'hist-close':       '▲ Kapat',
    'where-eat':        '🏪 Nerede Yenir?',
    'culture-search-ph':'Şehir ara… (örn: Gaziantep, Rize)',
    'all-regions':      'Tüm Bölgeler',
    // Location
    'turkey-tr':        'Türkiye',
    'guest-name':       'Misafir',
    'hello':            'HELLO',
    'welcome':          'Hoş Geldin',
    'map-see-all-tr': 'Haritada gör →',
    'loading':        'Yükleniyor',
    'locating':       'Konum alınıyor…',
    'rest-searching': '🔍 Restoranlar aranıyor…',
    // Lang btn
    'lang-btn':       '🇬🇧 EN',
  },
  en: {
    // Splash
    'spl-badge':      '✦ AI POWERED ✦',
    'spl-sub':        'Discover the best restaurant based on your mood',
    'btn-register':   '✨ Sign Up Free',
    'btn-login':      '🔑 Log In',
    'btn-guest':      'Continue without account →',
    // Auth
    'reg-title':      'Create Account',
    'reg-sub':        'Get better recommendations with a personal profile',
    'reg-name':       'First Name',
    'reg-surname':    'Last Name',
    'reg-email':      'Email',
    'reg-pw':         'Password',
    'reg-pw2':        'Confirm Password',
    'reg-ph-name':    'Your first name',
    'reg-ph-surname': 'Your last name',
    'reg-ph-email':   'example@mail.com',
    'reg-ph-pw':      'At least 6 characters',
    'reg-ph-pw2':     'Repeat your password',
    'reg-btn':        'Sign Up →',
    'reg-switch':     'Already have an account?',
    'reg-switch-link':'Log In',
    'login-title':    'Welcome Back 👋',
    'login-sub':      'Log in to your account',
    'login-pw':       'Password',
    'login-ph-pw':    'Your password',
    'login-remember': 'Remember me',
    'login-btn':      'Log In →',
    'login-switch':   'Don\'t have an account?',
    'login-switch-link':'Sign Up',
    // Home
    'hhi':            'HELLO 👋',
    'mood-title':     '🎭 Your current mood',
    'near-lbl':       'Near You',
    'map-section':    'Nearby',
    'map-see-all':    'See on map →',
    'shero-tag':      '✦ AI Powered',
    'shero-title':    'Find Your Perfect Restaurant',
    'shero-sub':      'I\'ll pick the closest place for your mood',
    'mapcnt':         '📍 Getting location…',
    'hloc-default':   '📍 Getting location…',
    // Nav
    'nav-home':       'Home',
    'nav-map':        'Map',
    'nav-sug':        'Suggest',
    'nav-culture':    'Local',
    'nav-profile':    'Profile',
    // Map
    'map-title':      '📍 Restaurants Near Me',
    'map-loading':    'Detecting location…',
    // Culture
    'culture-title':  '🌍 Local Flavors',
    'culture-sub':    'Cultural food discovery in 81 cities',
    'culture-search': 'Search city… (e.g. Gaziantep, Rize)',
    // Profile
    'profile-title':  'My Profile',
    'stat-visits':    'Visits',
    'stat-favs':      'Favorites',
    'stat-reviews':   'Reviews',
    'fav-section':    '❤️ Favorite Restaurants',
    'rev-section':    '💬 My Reviews',
    'share-section':  '📤 Share with Friends',
    'ai-section':     '🤖 AI Learning Log',
    'settings-title': '⚙️ Settings',
    'set-notif':      '🔔 Lunch Reminder',
    'set-dark':       '🌙 Dark Mode',
    'set-clear':      '🗑️ Clear Data',
    'fav-empty':      'No favorites yet.<br>Tap the ❤️ button on a restaurant card.',
    'rev-empty':      'No reviews yet.',
    // Suggest
    'sug-title':      '🤖 AI is Suggesting',
    'sug-sub':        'Finding your perfect restaurant',
    // Waiting
    'waiting-title':  'Waiting for location…',
    'waiting-sub':    'Once you allow location access,<br>real nearby restaurants will appear here',
    'waiting-btn':    '📍 Share Location',
    // Rest card
    'lbtn':           '❤️ Like — Add to Favorites',
    'nbtn':           '🔄 Show Another',
    'review-btn':     '✍️ Write a Review',
    'share-btn-txt':  '📤 Share',
    // Menu
    'menu-photo':     'Change Photo',
    'menu-remove':    'Remove Photo',
    'menu-edit':      'Edit Profile',
    'menu-share':     'Share App',
    'menu-clear':     'Clear Data',
    'menu-logout':    'Log Out',
    // Toast
    'toast-fav-add':  '❤️ Added to favorites!',
    'toast-fav-rem':  '💔 Removed from favorites',
    'toast-rev-save': '✅ Review saved!',
    'toast-copied':   '🔗 Link copied!',
    'toast-dark-on':  '🌙 Dark mode on',
    'toast-dark-off': '☀️ Light mode on',
    'toast-notif-on': '🔔 Reminder on!',
    'toast-notif-off':'🔕 Reminder off',
    'toast-cleared':  '🗑️ All data cleared',
    'toast-logout':   '👋 Logged out',
    // Map & location
    'map-live':         'LIVE',
    'locating2':        '📍 Getting location…',
    'searching':        '🔍 Searching restaurants…',
    'no-rest':          '⚠️ No restaurants nearby',
    'conn-err':         '⚠️ Connection error — try again',
    'load-err':         '⚠️ Failed to load',
    'your-loc':         '📍 Your location',
    'loc-fail':         '📍 Location unavailable',
    'turkey':           'Turkey',
    'unknown':          'Unknown',
    // Weather
    'feels':            'Feels like',
    // Near
    'nearest':          'Nearest',
    'real-rests':       'restaurants',
    // Rest card
    'open-now':         '🟢 Open',
    'closed-now':       '🔴 Closed',
    // Profile setup
    'save-profile':     '✨ Save Profile & Start',
    'taste-profile':    '🧬 Taste Profile',
    'prof-empty':       'Create your profile.',
    'ai-log':           '🤖 AI Learning Log',
    'share-friends':    '📤 Share with Friends',
    'lunch-reminder':   '🔔 Lunch Reminder',
    'dark-mode':        '🌙 Dark Mode',
    'clear-data':       '🗑️ Clear Data',
    'remember-me':      'Remember me',
    'find-best':        '🔍 Find Best Restaurant',
    // Suggest chips
    'chip-local':       '🫕 Local',
    // Stat
    'stat-visit':       'Visits',
    // Suggest screen
    'pql-kisi':         '👥 How many people?',
    'pql-mood':         '🎭 How are you feeling?',
    'pql-food':         '🍽️ What do you want to eat?',
    'pql-dist':         '📍 Max distance:',
    'pql-budget':       '💰 Budget:',
    'pql-env':          '🌿 Ambiance preference?',
    'pc-1kisi':         '1 person',
    'pc-2kisi':         '2 people',
    'pc-35kisi':        '3–5 people',
    'pc-6kisi':         '6+ people',
    'pc-et':            '🥩 Meat dishes',
    'pc-deniz':         '🐟 Seafood',
    'pc-hafif':         '🥗 Light',
    'pc-fastfood':      '🍕 Fast food',
    'pc-makarna':       '🍝 Pasta',
    'pc-corba':         '🍲 Soup',
    'pc-kahvalti':      '🥞 Breakfast',
    'pc-acik':          '🌤️ Outdoor',
    'pc-kapali':        '🏠 Indoor',
    // Suggest moods
    'pc-mutlu':         '😊 Happy',
    'pc-kutlama':       '🎉 Celebration',
    'pc-sakin':         '😌 Calm',
    'pc-stresli':       '😤 Stressed',
    'pc-romantik':      '❤️ Romantic',
    'pc-yorgun':        '😴 Tired',
    'pc-caliskan':      '💼 Working',
    'pc-heyecanli':     '🤩 Excited',
    // Culture
    'hist-see':         '▼ See History',
    'hist-close':       '▲ Close',
    'where-eat':        '🏪 Where to Eat?',
    'culture-search-ph':'Search city… (e.g. Gaziantep, Rize)',
    'all-regions':      'All Regions',
    // Location
    'turkey-tr':        'Turkey',
    'guest-name':       'Guest',
    'hello':            'HELLO',
    'welcome':          'Welcome',
    'map-see-all-tr': 'See on map →',
    'loading':        'Loading',
    'locating':       'Getting location…',
    'rest-searching': '🔍 Searching restaurants…',
    // Lang btn
    'lang-btn':       '🇹🇷 TR',
  }
};

let LANG = localStorage.getItem('mf_lang') || 'tr';

function t(key){ return (LANGS[LANG] && LANGS[LANG][key]) || (LANGS['tr'][key]) || key; }

function applyLang(){
  const L = LANGS[LANG];

  // ── Otomatik: tüm data-i18n elementleri güncelle ──
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if(L[key] !== undefined) el.textContent = L[key];
  });
  // data-i18n-placeholder
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    const key = el.getAttribute('data-i18n-ph');
    if(L[key] !== undefined) el.placeholder = L[key];
  });
  // data-i18n-prefix — slv span'ı olan pql'ler
  document.querySelectorAll('[data-i18n-prefix]').forEach(el => {
    const key = el.getAttribute('data-i18n-prefix');
    if(L[key] === undefined) return;
    const span = el.querySelector('.slv');
    if(span){
      // textNode'u güncelle, span'ı koru
      const txt = el.childNodes[0];
      if(txt && txt.nodeType === 3) txt.nodeValue = L[key] + ' ';
    }
  });

  // HELLO başlığı
  const hhiLabel = document.querySelector('.hhib .hhi-label');
  if(hhiLabel) hhiLabel.textContent = L['hello'] || 'HELLO';

  // Splash
  const badge = document.querySelector('.spl-badge');
  if(badge) badge.textContent = L['spl-badge'];
  const sub = document.querySelector('.spl-sub');
  if(sub) sub.textContent = L['spl-sub'];
  const btnReg = document.querySelector('.spl-btns .btnS');
  if(btnReg) btnReg.textContent = L['btn-register'];
  const btnLog = document.querySelector('.spl-btns .btnO');
  if(btnLog) btnLog.textContent = L['btn-login'];
  const btnGuest = document.querySelector('.spl-guest');
  if(btnGuest) btnGuest.textContent = L['btn-guest'];

  // Register screen
  const regTitle = document.querySelector('#sc-register .auth-title');
  if(regTitle) regTitle.textContent = L['reg-title'];
  const regSub = document.querySelector('#sc-register .auth-sub');
  if(regSub) regSub.textContent = L['reg-sub'];
  const regBtn = document.querySelector('#sc-register .auth-btn');
  if(regBtn) regBtn.textContent = L['reg-btn'];
  // Labels
  const regLabels = document.querySelectorAll('#sc-register .auth-field label');
  const regLabelKeys = ['reg-name','reg-surname','reg-email','reg-pw','reg-pw2'];
  regLabels.forEach((el,i) => { if(regLabelKeys[i]) el.textContent = L[regLabelKeys[i]]; });
  // Placeholders
  if(document.getElementById('reg-name')) document.getElementById('reg-name').placeholder = L['reg-ph-name'];
  if(document.getElementById('reg-surname')) document.getElementById('reg-surname').placeholder = L['reg-ph-surname'];
  if(document.getElementById('reg-email')) document.getElementById('reg-email').placeholder = L['reg-ph-email'];
  if(document.getElementById('reg-pw')) document.getElementById('reg-pw').placeholder = L['reg-ph-pw'];
  if(document.getElementById('reg-pw2')) document.getElementById('reg-pw2').placeholder = L['reg-ph-pw2'];
  // Switch
  const regSwitch = document.querySelector('#sc-register .auth-switch');
  if(regSwitch) regSwitch.innerHTML = L['reg-switch'] + ' <span onclick="go(\'sc-login\')">' + L['reg-switch-link'] + '</span>';

  // Login screen
  const loginTitle = document.querySelector('#sc-login .auth-title');
  if(loginTitle) loginTitle.textContent = L['login-title'];
  const loginSub = document.querySelector('#sc-login .auth-sub');
  if(loginSub) loginSub.textContent = L['login-sub'];
  const loginBtn = document.querySelector('#sc-login .auth-btn');
  if(loginBtn) loginBtn.textContent = L['login-btn'];
  if(document.getElementById('login-pw')) document.getElementById('login-pw').placeholder = L['login-ph-pw'];
  const rememberLabel = document.querySelector('.check-wrap');
  if(rememberLabel) rememberLabel.lastChild.textContent = ' ' + L['login-remember'];
  const loginSwitch = document.querySelector('#sc-login .auth-switch');
  if(loginSwitch) loginSwitch.innerHTML = L['login-switch'] + ' <span onclick="go(\'sc-register\')">' + L['login-switch-link'] + '</span>';

  // Home
  const hhi = document.querySelector('.hhi');
  if(hhi) hhi.textContent = L['hhi'];
  // hname — misafir adı
  const hnameEl = document.getElementById('hname');
  if(hnameEl && (hnameEl.textContent.includes('Misafir') || hnameEl.textContent.includes('Guest') || hnameEl.textContent.includes('Hoş Geldin') || hnameEl.textContent.includes('Welcome'))){
    if(!ST.user || !ST.user.name || ST.user.name === 'Misafir' || ST.user.name === 'Guest'){
      hnameEl.textContent = t('guest-name') + '! 👋';
    }
  }
  const moodTitle = document.querySelector('.mood-section-title');
  if(moodTitle) moodTitle.textContent = L['mood-title'];
  const nearLbl = document.getElementById('near-lbl');
  if(nearLbl) nearLbl.textContent = L['near-lbl'];
  const heroTag = document.querySelector('.shero-tag');
  if(heroTag) heroTag.textContent = L['shero-tag'];
  const heroTitle = document.querySelector('.sht h3');
  if(heroTitle) heroTitle.textContent = L['shero-title'];
  const heroSub = document.querySelector('.sht p');
  if(heroSub) heroSub.textContent = L['shero-sub'];
  const seeAll = document.querySelector('.see-all');
  if(seeAll) seeAll.textContent = L['map-see-all'];

  // Nav
  const navLabels = document.querySelectorAll('#bnav .nl');
  const navKeys = ['nav-home','nav-map','nav-sug','nav-culture','nav-profile'];
  navLabels.forEach((el,i) => { if(navKeys[i]) el.textContent = L[navKeys[i]]; });

  // Map screen
  const mapTitle = document.querySelector('.mtop h2');
  if(mapTitle) mapTitle.textContent = L['map-title'];
  const mapLoading = document.getElementById('mcitylbl');
  if(mapLoading && mapLoading.textContent.includes('algılanıyor') || mapLoading && mapLoading.textContent.includes('Detecting'))
    mapLoading.textContent = L['map-loading'];

  // Culture
  const cultTitle = document.querySelector('.ctop h2');
  if(cultTitle) cultTitle.textContent = L['culture-title'];
  const cultSub = document.querySelector('.ctop p');
  if(cultSub) cultSub.textContent = L['culture-sub'];
  const cultSearch = document.getElementById('csearch');
  if(cultSearch) cultSearch.placeholder = L['culture-search'];

  // Profile sections h3s
  const pvSecs = document.querySelectorAll('#sc-myprofile .pvsec h3, #sc-myprofile .pvsec-hdr h3');
  const pvKeys = ['fav-section','rev-section','share-section','ai-section','settings-title'];
  pvSecs.forEach((el,i) => { if(pvKeys[i]) el.textContent = L[pvKeys[i]]; });

  // Stat labels
  const statLbls = document.querySelectorAll('.stat-lbl');
  const statKeys = ['stat-visits','stat-favs','stat-reviews'];
  statLbls.forEach((el,i) => { if(statKeys[i]) el.textContent = L[statKeys[i]]; });

  // Settings rows
  const setRows = document.querySelectorAll('.setting-row span:first-child');
  const setKeys = ['set-notif','set-dark','set-clear'];
  setRows.forEach((el,i) => { if(setKeys[i]) el.textContent = L[setKeys[i]]; });

  // Profile menu item texts — id ile seç
  const menuPhotoEl = document.getElementById('menu-item-photo');
  if(menuPhotoEl){ const svg=menuPhotoEl.querySelector('svg'); menuPhotoEl.textContent=L['menu-photo']||''; if(svg)menuPhotoEl.prepend(svg); }
  const menuRemoveEl = document.getElementById('menu-item-remove');
  if(menuRemoveEl){ const svg=menuRemoveEl.querySelector('svg'); menuRemoveEl.textContent=L['menu-remove']||''; if(svg)menuRemoveEl.prepend(svg); }
  const menuEditEl = document.getElementById('menu-item-edit');
  if(menuEditEl){ const svg=menuEditEl.querySelector('svg'); menuEditEl.textContent=L['menu-edit']||''; if(svg)menuEditEl.prepend(svg); }
  const menuShareEl = document.getElementById('menu-item-share');
  if(menuShareEl){ const svg=menuShareEl.querySelector('svg'); menuShareEl.textContent=L['menu-share']||''; if(svg)menuShareEl.prepend(svg); }
  const menuClearEl = document.getElementById('menu-item-clear');
  if(menuClearEl){ const svg=menuClearEl.querySelector('svg'); menuClearEl.textContent=L['menu-clear']||''; if(svg)menuClearEl.prepend(svg); }

  // Profile menu items — fallback
  const menuKeys = ['menu-photo','menu-remove','menu-edit','menu-share'];
  menuItems.forEach((el,i) => {
    if(menuKeys[i]){
      const svg = el.querySelector('svg');
      el.textContent = L[menuKeys[i]];
      if(svg) el.prepend(svg);
    }
  });

  // Suggest screen — pql labels
  const pqls = document.querySelectorAll('.pql');
  const pqlKeys = ['pql-kisi','pql-mood','pql-food','pql-dist','pql-budget','pql-env'];
  pqls.forEach((el,i)=>{
    if(!pqlKeys[i]) return;
    // slider value span'ını koru
    const span = el.querySelector('.slv');
    if(span){
      el.childNodes[0].nodeValue = L[pqlKeys[i]] + ' ';
    } else {
      el.textContent = L[pqlKeys[i]];
    }
  });

  // Suggest chip'leri
  const chipMap = {
    'kisi':['pc-1kisi','pc-2kisi','pc-35kisi','pc-6kisi'],
    'pm':['pc-mutlu','pc-kutlama','pc-sakin','pc-stresli','pc-romantik','pc-yorgun','pc-caliskan','pc-heyecanli'],
    'yemek':['pc-et','pc-deniz','pc-hafif','pc-fastfood','pc-makarna','chip-local','pc-corba','pc-kahvalti'],
    'env':['pc-acik','pc-kapali'],
  };
  let chipIdx = 0;
  Object.entries(chipMap).forEach(([group, keys])=>{
    const chips = document.querySelectorAll(`.pch[id] .pc, .pch .pc`);
    // Daha güvenli: data-i18n ile işaretlenmiş chip'leri güncelle
  });
  // data-i18n ile işaretlenmiş tüm chip'leri güncelle (suggest)
  document.querySelectorAll('#sc-suggest .pc[data-i18n]').forEach(el=>{
    const key = el.getAttribute('data-i18n');
    if(L[key]) el.textContent = L[key];
  });

  // Culture search placeholder
  const csearchEl = document.getElementById('csearch');
  if(csearchEl) csearchEl.placeholder = L['culture-search-ph'];

  // Culture "Tüm Bölgeler" butonu
  const allRegBtn = document.querySelector('.rfilter[data-all]');
  if(allRegBtn) allRegBtn.textContent = L['all-regions'];

  // Map live badge
  const liveBadge = document.getElementById('map-badge-live');
  if(liveBadge) liveBadge.textContent = L['map-live'] || (LANG==='en'?'LIVE':'CANLI');

  // See all
  const seeAllEl = document.querySelector('.see-all');
  if(seeAllEl) seeAllEl.textContent = L['map-see-all-tr'];

  // Hava widget yükleniyor
  const hwdescEl = document.getElementById('hwdesc');
  if(hwdescEl && (hwdescEl.textContent==='Yükleniyor'||hwdescEl.textContent==='Loading'))
    hwdescEl.textContent = L['loading'];

  // Konum
  const hlocEl = document.getElementById('hloc');
  if(hlocEl && (hlocEl.textContent.includes('alınıyor')||hlocEl.textContent.includes('Getting')))
    hlocEl.textContent = L['locating'];

  // Lang flag
  const langFlag = document.getElementById('lang-flag');
  if(langFlag) langFlag.textContent = LANG==='tr' ? '🇬🇧' : '🇹🇷';
  const langHomeBtn = document.getElementById('lang-home-btn');
  if(langHomeBtn) langHomeBtn.title = LANG==='tr' ? 'Switch to English' : 'Türkçeye geç';

  // Waiting state
  const waitTitle = document.querySelector('.near-waiting-title');
  if(waitTitle) waitTitle.textContent = L['waiting-title'];
  const waitSub = document.querySelector('.near-waiting-sub');
  if(waitSub) waitSub.innerHTML = L['waiting-sub'];
  const waitBtn = document.querySelector('.near-waiting-btn');
  if(waitBtn) waitBtn.textContent = L['waiting-btn'];

  // Lang btn metni güncelle
  const langBtn = document.getElementById('lang-toggle-btn');
  if(langBtn) langBtn.textContent = L['lang-btn'];
}

function toggleLang(){
  LANG = LANG === 'tr' ? 'en' : 'tr';
  localStorage.setItem('mf_lang', LANG);
  applyLang();
  showToast(LANG === 'en' ? '🇬🇧 English selected' : '🇹🇷 Türkçe seçildi');
}

/* ══════════════════════════════════════════════════════
   EKSİK / DÜZELTME FONKSİYONLARI
   ══════════════════════════════════════════════════════ */

/* PWA Yükleme */
let _pwaPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  _pwaPrompt = e;
  setTimeout(() => {
    const b = document.getElementById('pwa-banner');
    if(b) b.classList.add('show');
  }, 3000);
});
function installPWA(){
  if(!_pwaPrompt){ showToast('📱 Tarayıcı menüsünden "Ana Ekrana Ekle" seç'); return; }
  _pwaPrompt.prompt();
  _pwaPrompt.userChoice.then(r => {
    if(r.outcome === 'accepted') showToast('📱 Uygulama yükleniyor!');
    _pwaPrompt = null;
    const b = document.getElementById('pwa-banner');
    if(b) b.classList.remove('show');
  });
}

/* checkSession — giriş yapıldıysa ana sayfaya git */
const _baseCheckSession = checkSession;
checkSession = function(){
  const result = _baseCheckSession();
  if(result){
    // Aktif ekran splash ise ana sayfaya yönlendir
    const splash = document.getElementById('sc-splash');
    if(splash && splash.classList.contains('active')){
      guestStart();
    }
  }
  return result;
};

/* Emoji fallback — Twemoji yüklenemezse */
document.addEventListener('error', e => {
  if(e.target.classList && e.target.classList.contains('mood-emoji-img')){
    const em = e.target.alt || '😊';
    e.target.outerHTML = `<span style="font-size:2rem;line-height:1">${em}</span>`;
  }
}, true);

/* Unsplash resim fallback */
document.addEventListener('error', e => {
  if(e.target.tagName === 'IMG' && e.target.src && e.target.src.includes('unsplash')){
    e.target.style.display = 'none';
    const parent = e.target.closest('.dem');
    if(parent){
      const em = parent.querySelector('.dem-em');
      if(em) em.style.opacity = '1';
    }
  }
}, true);

/* res-pop overlay — body seviyesinde olduğu için konum fix */
function openResPopup(){
  const ov = document.getElementById('res-ov');
  const pop = document.getElementById('res-pop');
  if(ov) ov.classList.add('on');
  if(pop) pop.classList.add('on');
  document.body.style.overflow = 'hidden';
}
function closeRes(){
  const ov = document.getElementById('res-ov');
  const pop = document.getElementById('res-pop');
  if(ov) ov.classList.remove('on');
  if(pop) pop.classList.remove('on');
  document.body.style.overflow = '';
}

/* Modal arka plan scroll kilit */
function _lockScroll(){ document.body.style.overflow = 'hidden'; }
function _unlockScroll(){ document.body.style.overflow = ''; }

const _baseOpenReview = openReviewModal;
openReviewModal = function(){
  _baseOpenReview();
  _lockScroll();
};
const _baseCloseReview = closeReviewModal;
closeReviewModal = function(){
  _baseCloseReview();
  _unlockScroll();
};
const _baseOpenShare = openShareModal;
openShareModal = function(){
  _baseOpenShare();
  _lockScroll();
};
const _baseCloseShare = closeShareModal;
closeShareModal = function(){
  _baseCloseShare();
  _unlockScroll();
};

/* Toast — doğru pozisyon */
function showToast(msg, duration=2800){
  const t = document.getElementById('toast');
  if(!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._to);
  t._to = setTimeout(() => t.classList.remove('show'), duration);
}

/* Web manifest — dinamik */
(function(){
  const existing = document.querySelector('link[rel="manifest"]');
  if(existing) return;
  const manifest = {
    name: 'MoodFood',
    short_name: 'MoodFood',
    start_url: './',
    display: 'standalone',
    background_color: '#6C47FF',
    theme_color: '#6C47FF',
    orientation: 'portrait',
    icons: [{ src: 'logo.png', sizes: '512x512', type: 'image/png' }]
  };
  const blob = new Blob([JSON.stringify(manifest)], {type:'application/manifest+json'});
  const link = document.createElement('link');
  link.rel = 'manifest';
  link.href = URL.createObjectURL(blob);
  document.head.appendChild(link);
})();

/* Klavye açıldığında viewport kaymasını önle */
if(window.visualViewport){
  window.visualViewport.addEventListener('resize', () => {
    const app = document.getElementById('app');
    if(app) app.style.height = window.visualViewport.height + 'px';
  });
}

/* Splash → checkSession bağlantısı doğru çalıştır */
window.addEventListener('DOMContentLoaded', () => {
  // LANG başlangıç
  const langBtn = document.getElementById('lang-home-btn');
  if(langBtn) langBtn.textContent = LANG === 'tr' ? '🇬🇧' : '🇹🇷';
}, { once: true });
