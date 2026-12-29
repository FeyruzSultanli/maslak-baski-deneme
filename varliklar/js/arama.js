'use strict';
{
  const ara = [...(new URLSearchParams(location.search).get('ara') ?? '').trim()].slice(0, 80).join('');
  if (ara) {
    const harf = { ç: 'c', Ç: 'c', ğ: 'g', Ğ: 'g', ı: 'i', İ: 'i', ö: 'o', Ö: 'o', ş: 's', Ş: 's', ü: 'u', Ü: 'u', â: 'a', î: 'i' };
    const kelimeler = ara.replace(/[çÇğĞıİöÖşŞüÜâî]/g, h => harf[h]).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    const gecer = metin => kelimeler.length > 0 && kelimeler.every(k => metin.includes(k));
    const dizin = JSON.parse(document.getElementById('arama-dizini').textContent);
    const adinda = dizin.filter(u => gecer(u[1]));
    const sonuc = [...adinda, ...dizin.filter(u => !gecer(u[1]) && gecer(u[2]))];
    const izgara = document.querySelector('main .izgara');
    const kartlar = new Map([...izgara.children].map(k => [k.querySelector('a').getAttribute('href').split('/').pop(), k]));
    const liste = sonuc.map(u => kartlar.get(u[0]));
    liste.forEach((k, i) => k.classList.toggle('fazla', i >= 24));
    document.title = `"${ara}" araması | Maslak Baskı`;
    document.querySelector('main h1').textContent = `“${ara}” için ${liste.length} ürün`;
    const yol = document.querySelector('.kirinti [aria-current]');
    const a = document.createElement('a');
    a.href = location.pathname;
    a.textContent = yol.textContent;
    yol.before(a, yol.previousElementSibling.cloneNode(true));
    yol.textContent = 'Arama';
    if (liste.length <= 24) document.querySelector('.daha')?.remove();
    if (liste.length) izgara.replaceChildren(...liste);
    else {
      const bos = document.createElement('div');
      bos.className = 'bos';
      bos.innerHTML = `<p>Aradığınız ürünü bulamadık. Yazımı kontrol edin ya da işinizi bize anlatın, teklif verelim.</p> <a class="dugme" href="${location.pathname.replace(/urunler(\.html)?$/, 'teklif-al')}">Teklif Al</a> <a class="dugme dugme-cizgi" href="${location.pathname}">Tüm Ürünler</a>`;
      izgara.replaceWith(bos);
    }
  }
  document.documentElement.classList.remove('araniyor');
}
