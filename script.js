$(function () {
  const C = window.CARD, $stage = $('#stage'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // [columns, rows, areas] : two layouts per photo page
  const L = [
    ['1fr 1fr', '3fr 2fr', "'a a' 'b c'"], ['1fr 1fr', '1fr 1fr', "'a b' 'c d'"],
    ['3fr 2fr', '1fr 1fr', "'a b' 'a c'"], ['1fr 1fr 1fr', '2fr 1fr', "'a a a' 'b c d'"],
    ['1fr', '1fr 2fr 1fr', "'a' 'b' 'c'"], ['1fr 1fr', '2fr 3fr', "'a b' 'c b'"]
  ];
  let photo = 0, current = 0, timer, start;
  const tracks = s => s.split(' ').map(v => `minmax(0,${v})`).join(' ');
  const heading = t => $('<h2 class="font-display text-gold text-3xl leading-tight">').text(t);

  C.pages.forEach((p, i) => {
    const $box = $('<div class="relative w-full aspect-[4/5]">');
    [0, 1].forEach(k => {
      const [cols, rows, areas] = L[i * 2 + k];
      const $g = $('<div class="collage">').css({ gridTemplateColumns: tracks(cols), gridTemplateRows: tracks(rows), gridTemplateAreas: areas });
      [...new Set(areas.match(/[a-d]/g))].forEach(a => {
        const n = ++photo;
        const $s = $('<div class="slot bg-slot border border-gold grid place-items-center text-xs">').css('grid-area', a).text('Photo ' + n);
        $('<img alt="" draggable="false">').attr('alt', 'Photo ' + n).on('error', function () { $(this).remove(); }).attr('src', C.photo(n)).appendTo($s);
        $g.append($s);
      });
      $box.append($g.toggleClass('show', k === 0));
    });
    $('<section class="page flex flex-col gap-4 p-5 text-center">')
      .append($box, $('<div class="min-h-[112px]">').append(heading(p.title), $('<p class="mt-2 text-sm leading-relaxed">').text(p.text)))
      .appendTo($stage);
  });

  const $video = $('<video controls playsinline preload="metadata" class="w-full h-full object-contain">').attr({ src: C.video, poster: C.poster });
  const $play = $('<button id="play" class="absolute inset-0 m-auto w-20 h-20 rounded-full bg-gold text-navy text-2xl" aria-label="Play video">▶</button>');
  $('<section class="page flex flex-col gap-4 p-5 text-center">')
    .append(heading(C.closing.title), $('<div class="relative w-full aspect-[4/5] border border-gold">').append($video, $play),
      $('<p class="text-sm leading-relaxed">').text(C.closing.text))
    .appendTo($stage);
  $play.on('click', () => $video[0].play().catch(() => $play.show()));
  $video.on('play', () => $play.hide()).on('pause ended', () => $play.show())
    .on('error', () => { $play.hide(); $video.replaceWith('<div class="h-full grid place-items-center">Add your video</div>'); });

  const $pages = $('.page'), last = $pages.length - 1;
  $pages.each(i => $('<button class="dot">').attr('aria-label', 'Page ' + (i + 1)).append('<i>').on('click', () => go(i)).appendTo('#dots'));

  function go(n) {
    current = Math.max(0, Math.min(last, n));
    $video[0].pause();
    $pages.each((i, el) => $(el).toggleClass('active', i === current).toggleClass('before', i < current));
    $('.dot').removeAttr('aria-current').eq(current).attr('aria-current', 'page');
    $('.collage').each((i, el) => $(el).toggleClass('show', i % 2 === 0));
    clearInterval(timer);
    if (!calm && current < last) timer = setInterval(() => $pages.eq(current).find('.collage').toggleClass('show'), C.seconds * 1000);
    if (current === 0 || current === last) fireworks();
  }

  $('#prev').on('click', () => go(current - 1));
  $('#next').on('click', () => go(current + 1));
  $(document).on('keydown', e => {
    if ($(e.target).is('video')) return;
    if (e.key === 'ArrowLeft') go(current - 1);
    if (e.key === 'ArrowRight') go(current + 1);
  });
  $stage.on('pointerdown', e => { start = $(e.target).is('video') ? null : [e.clientX, e.clientY]; })
    .on('pointercancel', () => { start = null; });
  $(window).on('pointerup', e => {
    if (!start) return;
    const dx = e.clientX - start[0], dy = e.clientY - start[1];
    start = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(current + (dx < 0 ? 1 : -1));
  });

  // Short golden fireworks, then the canvas clears
  let frame;
  function fireworks() {
    if (calm) return;
    const c = $('#fx')[0], x = c.getContext('2d'), t0 = performance.now();
    c.width = c.clientWidth; c.height = c.clientHeight;
    const bursts = [[.22, .16, 0], [.78, .1, 350], [.55, .28, 700]];
    cancelAnimationFrame(frame);
    (function draw(now) {
      const t = now - t0;
      x.clearRect(0, 0, c.width, c.height);
      bursts.forEach(([bx, by, delay]) => {
        const q = (t - delay) / 1200;
        if (q < 0 || q > 1) return;
        x.globalAlpha = 1 - q;
        x.fillStyle = '#D9BE87';
        for (let i = 0; i < 28; i++) {
          const a = i * Math.PI / 14, r = 75 * (1 - Math.pow(1 - q, 3)) * (i % 2 ? .65 : 1);
          x.beginPath();
          x.arc(bx * c.width + Math.cos(a) * r, by * c.height + Math.sin(a) * r + 20 * q * q, 2, 0, 7);
          x.fill();
        }
      });
      if (t < 1900) frame = requestAnimationFrame(draw); else x.clearRect(0, 0, c.width, c.height);
    })(t0);
  }
  go(0);
});
