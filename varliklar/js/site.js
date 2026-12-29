'use strict';

// Teklif sepeti sayacı. Sepet tarayıcıda "teklifSepeti" adıyla saklanır.
function sepetiOku() {
  try {
    const s = JSON.parse(localStorage.getItem('teklifSepeti'));
    // Bozuk ya da eski biçimli kayıt sayfayı çökertmesin
    return Array.isArray(s) ? s.filter(u => u && u.ad && u.slug && u.adet && Array.isArray(u.secenekler)) : [];
  } catch {
    return [];
  }
}
function sayaciYaz() {
  const n = sepetiOku().length;
  document.querySelectorAll('[data-sepet-sayaci]').forEach(e => { e.textContent = n; });
}
sayaciYaz();
addEventListener('storage', sayaciYaz);

// Mobil menü
const menu = document.getElementById('mobil-menu');
const menuAc = document.querySelector('.menu-ac');
menuAc.addEventListener('click', () => {
  menu.showModal();
  menuAc.setAttribute('aria-expanded', 'true');
  document.documentElement.style.overflow = 'hidden';
});
menu.addEventListener('close', () => {
  menuAc.setAttribute('aria-expanded', 'false');
  document.documentElement.style.overflow = '';
});
menu.addEventListener('click', e => {
  if (e.target === menu || e.target.closest('[data-menu-kapat]')) menu.close();
});
matchMedia('(min-width: 992px)').addEventListener('change', m => { if (m.matches && menu.open) menu.close(); });

// Mega menü: Esc kapatır, menüden çıkınca yeniden açılabilir hale gelir
const anaMenu = document.querySelector('.ana-menu');
document.addEventListener('keydown', e => { if (e.key === 'Escape') anaMenu.classList.add('kapali'); });
anaMenu.addEventListener('mouseleave', () => anaMenu.classList.remove('kapali'));
anaMenu.addEventListener('focusin', e => {
  if (!e.relatedTarget || !anaMenu.contains(e.relatedTarget)) anaMenu.classList.remove('kapali');
});

// Slayt gösterisi
const slayt = document.querySelector('.slayt');
if (slayt) {
  const tekler = [...slayt.querySelectorAll('.slayt-tek')];
  const noktalar = [...slayt.querySelectorAll('.slayt-noktalar button')];
  let simdi = 0;
  let zaman = 0;
  // Fotoğraflar sırası yaklaşınca iner; ilk açılışta yalnız ilk slaytınki yüklenir
  const yukle = n => {
    const img = tekler[n % tekler.length].querySelector('img[data-src]');
    if (!img) return;
    img.srcset = img.dataset.srcset ?? '';
    img.src = img.dataset.src;
    img.removeAttribute('data-src');
  };
  const goster = n => {
    simdi = (n + tekler.length) % tekler.length;
    yukle(simdi);
    yukle(simdi + 1);
    tekler.forEach((t, i) => { t.classList.toggle('acik', i === simdi); t.inert = i !== simdi; });
    noktalar.forEach((b, i) => i === simdi ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  };
  const dur = () => clearInterval(zaman);
  const basla = () => {
    dur();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) zaman = setInterval(() => goster(simdi + 1), 6000);
  };
  noktalar.forEach((b, i) => b.addEventListener('click', () => { goster(i); dur(); }));
  // Dokunmatik ekranda "mouseenter" dokununca gelir ve slaytı durdurup bırakır
  if (matchMedia('(hover: hover)').matches) {
    slayt.addEventListener('mouseenter', dur);
    slayt.addEventListener('mouseleave', basla);
  }
  slayt.addEventListener('focusin', dur);
  slayt.addEventListener('focusout', basla);
  let x0 = 0;
  let y0 = 0;
  slayt.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  slayt.addEventListener('touchend', e => {
    const fark = e.changedTouches[0].clientX - x0;
    // Sayfayı aşağı kaydırırken slayt değişmesin
    if (Math.abs(fark) > 50 && Math.abs(fark) > 1.5 * Math.abs(e.changedTouches[0].clientY - y0)) { goster(simdi + (fark < 0 ? 1 : -1)); basla(); }
  });
  basla();
  addEventListener('load', () => yukle(1));
}

// Portföy şeridi okları
document.querySelectorAll('.isler').forEach(b => {
  const serit = b.querySelector('.is-serit');
  const oklar = b.querySelectorAll('[data-kaydir]');
  const guncelle = () => {
    oklar[0].disabled = serit.scrollLeft < 5;
    oklar[1].disabled = serit.scrollLeft + serit.clientWidth > serit.scrollWidth - 5;
  };
  oklar.forEach(o => o.addEventListener('click', () => {
    const adim = serit.children[1].offsetLeft - serit.children[0].offsetLeft;
    serit.scrollBy({ left: o.dataset.kaydir * adim, behavior: 'smooth' });
  }));
  serit.addEventListener('scroll', guncelle, { passive: true });
  addEventListener('resize', guncelle);
  guncelle();
});

/* ---------- Teklif sepeti ---------- */
function sepetiYaz(s) {
  try {
    localStorage.setItem('teklifSepeti', JSON.stringify(s));
  } catch {
    alert('Tarayıcınız sepeti saklamaya izin vermiyor. Gizli pencere kullanıyorsanız normal pencerede deneyin.');
    return false;
  }
  sayaciYaz();
  return true;
}
const adetOku = v => (/^\d{1,7}$/.test(v.replace(/[.\s]/g, '')) ? Number(v.replace(/[.\s]/g, '')) : 0);
const ozellikMetni = u => u.secenekler.map(([e, d]) => `${e}: ${d}`).join(', ');

// Alanın altına Türkçe hata yazar, sorun yoksa siler
function hataYaz(alan, mesaj) {
  const kutu = alan.closest('.satir') || alan.parentElement;
  let h = kutu.querySelector('.hata');
  if (!mesaj) {
    h?.remove();
    alan.removeAttribute('aria-invalid');
    alan.removeAttribute('aria-describedby');
    return;
  }
  if (!h) {
    h = document.createElement('p');
    h.className = 'hata';
    h.id = 'hata-' + alan.id;
    alan.after(h);
  }
  h.textContent = mesaj;
  alan.setAttribute('aria-invalid', 'true');
  alan.setAttribute('aria-describedby', h.id);
}
function formuDenetle(form) {
  let ilk = null;
  form.querySelectorAll('[required]').forEach(a => {
    const v = a.value.trim();
    const rakam = v.replace(/\D/g, '').length;
    let m = '';
    if (!v) m = 'Bu alanı doldurun.';
    else if (a.matches('[data-telefon]') && (rakam < 10 || rakam > 15)) m = 'Telefonu alan koduyla yazın, örneğin 0535 206 46 99.';
    else if (a.matches('[data-adet]') && !adetOku(v)) m = 'Miktarı rakamla yazın, örneğin 100.';
    hataYaz(a, m);
    if (m) ilk ??= a;
  });
  ilk?.focus();
  return !ilk;
}
document.addEventListener('input', e => { if (e.target.matches('[aria-invalid]')) hataYaz(e.target, ''); });

function musteriSatirlari(form) {
  return ['--- MÜŞTERİ BİLGİLERİ ---', ...[...form.querySelectorAll('[data-musteri]')].map(a => `${a.dataset.musteri}: ${a.value.trim()}`)];
}
function whatsappAc(form, satirlar) {
  const a = document.createElement('a');
  a.href = `https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(satirlar.join('\n'))}`;
  a.target = '_blank';
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
  const d = form.querySelector('.eklendi');
  d.firstElementChild.textContent = "Mesajınız WhatsApp'ta açıldı. Talebin bize ulaşması için orada gönderin.";
  d.hidden = false;
}

// Ürün sayfası
const urunFormu = document.querySelector('[data-urun-formu]');
if (urunFormu) {
  const adet = urunFormu.querySelector('[data-adet]');
  const secimler = urunFormu.querySelectorAll('[data-adet-sec]');
  const isaretle = () => secimler.forEach(b => b.setAttribute('aria-pressed', String(adetOku(adet.value) === Number(b.dataset.adetSec))));
  secimler.forEach(b => b.addEventListener('click', () => { adet.value = b.dataset.adetSec; hataYaz(adet, ''); isaretle(); }));
  adet.addEventListener('input', isaretle);
  isaretle();
  urunFormu.addEventListener('submit', e => {
    e.preventDefault();
    if (!formuDenetle(urunFormu)) return;
    const u = {
      slug: urunFormu.dataset.slug,
      ad: urunFormu.dataset.ad,
      gorsel: urunFormu.dataset.gorsel,
      secenekler: [...urunFormu.querySelectorAll('[data-etiket]')].map(s => [s.dataset.etiket, s.querySelector('select, input:checked').value]),
      adet: adetOku(adet.value),
      not: urunFormu.querySelector('#not').value.trim(),
    };
    const s = sepetiOku();
    const ayni = s.some(x => JSON.stringify(x) === JSON.stringify(u));
    if (!ayni && !sepetiYaz([...s, u])) return;
    const d = urunFormu.querySelector('.eklendi');
    d.firstElementChild.textContent = ayni ? 'Bu seçim zaten sepetinizde.' : 'Teklif sepetinize eklendi.';
    d.hidden = false;
  });
  document.querySelectorAll('[data-buyut]').forEach(b => b.addEventListener('click', () => {
    const img = document.querySelector('.urun-gorsel img');
    img.removeAttribute('srcset');
    img.src = b.dataset.buyut;
    document.querySelectorAll('[data-buyut]').forEach(x => x === b ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'));
  }));
}

// Sepet sayfası
const sepetAlani = document.querySelector('[data-sepet]');
if (sepetAlani) {
  const liste = document.querySelector('[data-sepet-liste]');
  const sablon = document.querySelector('[data-sepet-satiri]');
  const form = document.querySelector('[data-sepet-formu]');
  const ciz = () => {
    const s = sepetiOku();
    sepetAlani.hidden = !s.length;
    document.querySelector('[data-sepet-bos]').hidden = !!s.length;
    liste.replaceChildren(...s.map((u, i) => {
      const li = sablon.content.cloneNode(true).firstElementChild;
      const img = li.querySelector('img');
      img.onerror = () => { img.onerror = null; img.src = '/maslak-baski-deneme/gorseller/' + u.gorsel; };
      img.src = '/maslak-baski-deneme/gorseller/kucuk/' + u.gorsel;
      const ad = li.querySelector('.sepet-ad');
      ad.textContent = u.ad;
      ad.href = '/maslak-baski-deneme/urun/' + u.slug;
      li.querySelector('.sepet-ozellik').textContent = [ozellikMetni(u), u.not && `Not: ${u.not}`].filter(Boolean).join('\n');
      const adet = li.querySelector('input');
      adet.id = 'sepet-adet-' + i;
      adet.value = u.adet;
      adet.addEventListener('change', () => {
        const n = adetOku(adet.value);
        if (!n) { hataYaz(adet, 'Miktarı rakamla yazın, örneğin 100.'); return; }
        const g = sepetiOku();
        g[i].adet = n;
        adet.value = n;
        sepetiYaz(g);
      });
      const sil = li.querySelector('button');
      sil.setAttribute('aria-label', `${u.ad} ürününü sil`);
      sil.addEventListener('click', () => {
        sepetiYaz(sepetiOku().filter((_, j) => j !== i));
        ciz();
        (liste.querySelectorAll('button')[Math.min(i, liste.children.length - 1)] ?? document.querySelector('[data-sepet-bos] a')).focus();
      });
      return li;
    }));
  };
  document.querySelector('[data-sepet-bosalt]').addEventListener('click', () => {
    if (confirm('Sepetteki bütün ürünler silinsin mi?')) { sepetiYaz([]); ciz(); }
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bozuk = liste.querySelector('[aria-invalid]');
    if (bozuk) { bozuk.focus(); return; }
    if (!formuDenetle(form)) return;
    const satirlar = ['Merhaba Maslak Baskı,', 'Web sitenizdeki teklif sepetimden ulaştım. Aşağıdaki ürünler için fiyat teklifi rica ediyorum:', '', '--- TALEP EDİLEN ÜRÜNLER ---'];
    sepetiOku().forEach((u, i) => {
      satirlar.push(`${i + 1}. ${u.ad}`);
      if (u.secenekler.length) satirlar.push(`- Özellikler: ${ozellikMetni(u)}`);
      satirlar.push(`- Miktar: ${u.adet} Adet`);
      if (u.not) satirlar.push(`- Not: ${u.not}`);
      satirlar.push('');
    });
    whatsappAc(form, [...satirlar, ...musteriSatirlari(form)]);
  });
  addEventListener('storage', ciz);
  ciz();
}

// Teklif Al ve İletişim formları
document.querySelectorAll('[data-wa-formu]').forEach(form => form.addEventListener('submit', e => {
  e.preventDefault();
  if (!formuDenetle(form)) return;
  const alanlar = [...form.querySelectorAll('[data-alan]')].filter(a => a.value.trim());
  whatsappAc(form, [
    'Merhaba Maslak Baskı,', form.dataset.giris, '', `--- ${form.dataset.bolum} ---`,
    ...alanlar.map(a => (a.dataset.alan ? `${a.dataset.alan}: ` : '') + a.value.trim()),
    '', ...musteriSatirlari(form),
  ]);
}));

/* ---------- Sayfa parçaları ---------- */
// "Daha fazla göster"
document.querySelectorAll('[data-daha]').forEach(b => {
  const izgara = document.querySelector('[data-parca]');
  b.addEventListener('click', () => {
    const kalan = [...izgara.querySelectorAll('.fazla')];
    const simdiki = kalan.slice(0, Number(izgara.dataset.parca));
    simdiki.forEach(k => k.classList.remove('fazla'));
    simdiki[0]?.querySelector('a').focus({ preventScroll: true });
    if (kalan.length <= simdiki.length) b.remove();
  });
});

// Sekmeler: ok tuşlarıyla da gezilir
document.querySelectorAll('[data-sekmeler]').forEach(k => {
  const dugmeler = [...k.querySelectorAll('[role=tab]')];
  const sec = d => dugmeler.forEach(x => {
    x.setAttribute('aria-selected', String(x === d));
    x.tabIndex = x === d ? 0 : -1;
    document.getElementById(x.getAttribute('aria-controls')).hidden = x !== d;
  });
  dugmeler.forEach((d, i) => {
    d.addEventListener('click', () => sec(d));
    d.addEventListener('keydown', e => {
      const yon = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!yon) return;
      const y = dugmeler[(i + yon + dugmeler.length) % dugmeler.length];
      sec(y);
      y.focus();
    });
  });
  sec(dugmeler[0]);
});

// Portföyde büyük görsel
const buyuk = document.querySelector('.buyuk');
if (buyuk) {
  document.querySelectorAll('[data-buyuk-gorsel]').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const img = buyuk.querySelector('img');
    img.src = a.href;
    img.alt = buyuk.querySelector('p').textContent = a.textContent.trim();
    buyuk.showModal();
  }));
  buyuk.addEventListener('click', e => { if (e.target === buyuk || e.target.closest('button')) buyuk.close(); });
}
