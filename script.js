(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Status buka / tutup berdasarkan jam WIB (UTC+7)
  var statusEl = document.getElementById('statusBuka');
  var labelEl = statusEl.querySelector('.status__label');
  var shortEl = statusEl.querySelector('.status__short');
  function updateStatus() {
    var now = new Date();
    var wib = new Date(now.getTime() + (now.getTimezoneOffset() + 420) * 60000);
    var minutes = wib.getHours() * 60 + wib.getMinutes();
    var open = minutes >= 540 && minutes < 1260;
    labelEl.textContent = open ? 'Buka sekarang · sampai 21.00' : 'Tutup · buka 09.00 WIB';
    shortEl.textContent = open ? 'Buka' : 'Tutup';
    statusEl.classList.toggle('is-open', open);
    statusEl.setAttribute('aria-label', open ? 'Buka sekarang sampai 21.00 WIB' : 'Tutup, buka 09.00 WIB');
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  // Menu navigasi layar kecil
  var menuToggle = document.getElementById('menuToggle');
  var mobileNav = document.getElementById('mobileNav');
  var navBackdrop = document.getElementById('navBackdrop');
  function setNav(open) {
    document.body.classList.toggle('nav-open', open);
    mobileNav.classList.toggle('is-open', open);
    navBackdrop.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
    if ('inert' in mobileNav) mobileNav.inert = !open;
  }
  menuToggle.addEventListener('click', function () {
    setNav(!mobileNav.classList.contains('is-open'));
  });
  navBackdrop.addEventListener('click', function () { setNav(false); });
  mobileNav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () { setNav(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && mobileNav.classList.contains('is-open')) {
      setNav(false);
      menuToggle.focus();
    }
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 1020 && mobileNav.classList.contains('is-open')) setNav(false);
  });

  // Tab menu
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var photo = document.getElementById('menuPhoto');
  var caption = document.getElementById('menuCaption');
  var photoTimer;
  function selectTab(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      var panel = document.getElementById(t.getAttribute('data-panel'));
      panel.hidden = !on;
      panel.classList.toggle('is-active', on);
    });
    if (tab.scrollIntoView) {
      tab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }
    clearTimeout(photoTimer);
    photo.classList.add('is-swapping');
    photoTimer = setTimeout(function () {
      photo.src = tab.getAttribute('data-img');
      photo.alt = tab.getAttribute('data-alt');
      caption.textContent = tab.getAttribute('data-caption');
      requestAnimationFrame(function () { photo.classList.remove('is-swapping'); });
    }, 180);
  }
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () { selectTab(tab); });
    tab.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var i = tabs.indexOf(tab);
      var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      selectTab(next);
    });
  });

  // Pembuat pesanan
  var menu = [
    { id: 'ikan-matah', name: 'Ikan Bakar Sambal Matah', price: 35000 },
    { id: 'ikan-kecap', name: 'Ikan Bakar Kecap', price: 33000 },
    { id: 'ikan-crispy', name: 'Ikan Goreng Crispy', price: 32000 },
    { id: 'udang-padang', name: 'Udang Saus Padang', price: 40000 },
    { id: 'udang-madu', name: 'Udang Bakar Madu', price: 42000 },
    { id: 'udang-garlic', name: 'Udang Garlic Butter', price: 45000 },
    { id: 'kepiting-padang', name: 'Kepiting Saus Padang', price: 70000 },
    { id: 'kepiting-lada', name: 'Kepiting Lada Hitam', price: 72000 },
    { id: 'kerang-tiram', name: 'Kerang Saus Tiram', price: 28000 },
    { id: 'kerang-pedas', name: 'Kerang Saus Pedas', price: 30000 },
    { id: 'es-teh', name: 'Es Teh', price: 5000 },
    { id: 'es-jeruk', name: 'Es Jeruk', price: 5000 },
    { id: 'es-kelapa', name: 'Es Kelapa', price: 8000 }
  ];
  var order = {};
  var picker = document.getElementById('orderPicker');
  var ticketList = document.getElementById('ticketList');
  var ticketTotal = document.getElementById('ticketTotal');
  var waOrder = document.getElementById('waOrder');
  var noteInput = document.getElementById('orderNote');
  var orderBar = document.getElementById('orderBar');
  var barCount = document.getElementById('barCount');
  var barTotal = document.getElementById('barTotal');
  var barWa = document.getElementById('barWa');

  function rupiah(n) {
    return 'Rp' + n.toLocaleString('id-ID');
  }

  menu.forEach(function (item) {
    var row = document.createElement('div');
    row.className = 'pick';
    row.innerHTML =
      '<span class="pick__name">' + item.name + '</span>' +
      '<span class="pick__price">' + rupiah(item.price) + '</span>' +
      '<span class="pick__ctrl">' +
        '<button type="button" class="qty qty--minus" aria-label="Kurangi ' + item.name + '">−</button>' +
        '<span class="pick__qty" aria-live="polite">0</span>' +
        '<button type="button" class="qty qty--plus" aria-label="Tambah ' + item.name + '">+</button>' +
      '</span>';
    var qtyEl = row.querySelector('.pick__qty');
    function setQty(delta) {
      order[item.id] = Math.max(0, (order[item.id] || 0) + delta);
      if (order[item.id] === 0) delete order[item.id];
      qtyEl.textContent = order[item.id] || 0;
      row.classList.toggle('is-picked', !!order[item.id]);
      if (!reduce) {
        qtyEl.classList.remove('is-bump');
        void qtyEl.offsetWidth;
        qtyEl.classList.add('is-bump');
      }
      renderTicket();
    }
    row.querySelector('.qty--plus').addEventListener('click', function () { setQty(1); });
    row.querySelector('.qty--minus').addEventListener('click', function () { setQty(-1); });
    picker.appendChild(row);
  });

  function renderTicket() {
    var total = 0;
    var count = 0;
    var lines = [];
    ticketList.innerHTML = '';
    menu.forEach(function (item) {
      var q = order[item.id];
      if (!q) return;
      total += q * item.price;
      count += q;
      lines.push(q + 'x ' + item.name + ' = ' + rupiah(q * item.price));
      var li = document.createElement('li');
      li.innerHTML = '<span>' + q + '× ' + item.name + '</span><span>' + rupiah(q * item.price) + '</span>';
      ticketList.appendChild(li);
    });
    if (!lines.length) {
      ticketList.innerHTML = '<li class="ticket__empty">Belum ada pesanan. Pilih menu dari daftar.</li>';
      waOrder.classList.add('is-empty');
    } else {
      waOrder.classList.remove('is-empty');
    }
    ticketTotal.textContent = rupiah(total);
    var msg = 'Halo Samudra Rasa, saya mau pesan:\n' + (lines.length ? lines.join('\n') : '-') + '\n\nTotal: ' + rupiah(total);
    var note = noteInput.value.trim();
    if (note) msg += '\nCatatan: ' + note;
    waOrder.href = 'https://wa.me/6281317243965?text=' + encodeURIComponent(msg);

    // bar ringkasan di layar kecil
    var barLink = 'https://wa.me/6281317243965?text=' + encodeURIComponent(msg);
    barCount.textContent = count ? count + ' item' : '0 item';
    barTotal.textContent = rupiah(total);
    barWa.href = barLink;
    orderBar.classList.toggle('is-active', count > 0);
    document.body.classList.toggle('has-order', count > 0);
  }
  noteInput.addEventListener('input', renderTicket);
  renderTicket();

  // Efek miring foto hero mengikuti kursor (desktop)
  var tilts = document.querySelectorAll('[data-tilt]');
  var hero = document.querySelector('.hero');
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      tilts.forEach(function (el, i) {
        var depth = (i + 1) * 5;
        el.style.setProperty('--tx', (x * depth).toFixed(2) + 'px');
        el.style.setProperty('--ty', (y * depth).toFixed(2) + 'px');
      });
    });
    hero.addEventListener('mouseleave', function () {
      tilts.forEach(function (el) {
        el.style.setProperty('--tx', '0px');
        el.style.setProperty('--ty', '0px');
      });
    });
  }

  // Parallax ringan saat scroll (terasa juga di layar sentuh)
  if (!reduce) {
    var ticking = false;
    var speeds = [-14, 12, 20];
    var updateParallax = function () {
      ticking = false;
      var h = hero.offsetHeight || 1;
      var y = window.scrollY || window.pageYOffset || 0;
      if (y > h * 1.15) return;
      var p = Math.min(1, y / h);
      tilts.forEach(function (el, i) {
        var depth = speeds[i] || 0;
        el.style.setProperty('--py', (p * depth).toFixed(1) + 'px');
      });
    };
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(updateParallax);
    }, { passive: true });
    updateParallax();
  }

  // Muncul halus hanya pada blok utama
  if (!reduce) {
    var pending = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    var checkReveal = function () {
      if (!pending.length) return;
      var vh = window.innerHeight || document.documentElement.clientHeight;
      pending = pending.filter(function (el) {
        var r = el.getBoundingClientRect();
        // tampil saat masuk layar, atau langsung tampil jika sudah terlewati
        if ((r.top < vh * 0.92 && r.bottom > 0) || r.bottom <= 0) {
          el.classList.add('is-visible');
          return false;
        }
        return true;
      });
    };
    window.addEventListener('scroll', checkReveal, { passive: true });
    window.addEventListener('resize', checkReveal);
    checkReveal();
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
  }
})();
