(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const config = window.CARD;
    const stage = document.getElementById('stage');
    const card = document.querySelector('main');
    const dotsRoot = document.getElementById('dots');
    const modal = document.getElementById('message-modal');
    const videoModal = document.getElementById('video-modal');
    const cinemaLayout = document.getElementById('cinema-layout');
    const cinemaStage = document.getElementById('cinema-stage');
    const canvas = document.getElementById('fx');
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (!config || !stage || !dotsRoot || !modal || !videoModal || !cinemaLayout || !cinemaStage || !canvas) return;

    const layoutDefinitions = [
      { columns: '1fr 1fr', rows: '3fr 2fr', areas: 'a a/b c' },
      { columns: '1fr 1fr', rows: '1fr 1fr', areas: 'a b/c d' },
      { columns: '3fr 2fr', rows: '1fr 1fr', areas: 'a b/a c' },
      { columns: '1fr 1fr 1fr', rows: '2fr 1fr', areas: 'a a a/b c d' },
      { columns: '1fr', rows: '1fr 2fr 1fr', areas: 'a/b/c' },
      { columns: '1fr 1fr', rows: '2fr 3fr', areas: 'a b/c b' }
    ];
    const pages = [];
    const collages = [];
    let photoNumber = 0;
    let currentPage = -1;
    let rotationTimer = null;
    let pointerStart = null;
    let animationFrame = null;

    function element(tagName, className, text) {
      const node = document.createElement(tagName);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function gridTracks(value) {
      return value.split(' ').map(function (track) {
        return 'minmax(0, ' + track + ')';
      }).join(' ');
    }

    function gridAreas(value) {
      return value.split('/').map(function (row) {
        return '"' + row.trim().split(/\s+/).join(' ') + '"';
      }).join(' ');
    }

    function makePhotoSlot(number, area) {
      const slot = element('div', 'slot bg-slot border border-gold grid place-items-center text-xs');
      slot.style.gridArea = area;
      slot.setAttribute('role', 'img');
      slot.setAttribute('aria-label', 'Photo ' + number);

      const image = element('img');
      image.alt = 'Photo ' + number;
      image.draggable = false;
      image.loading = number <= 3 ? 'eager' : 'lazy';
      image.decoding = 'async';
      image.addEventListener('error', function () {
        image.remove();
        slot.classList.add('is-empty');
        slot.textContent = 'Photo ' + number;
      }, { once: true });
      image.src = config.photo(number);
      slot.appendChild(image);
      return slot;
    }

    function makeHeading(text) {
      return element('h2', 'font-display text-gold text-3xl leading-tight', text);
    }

    function makePhotoPage(pageConfig, pageIndex) {
      const page = element('section', 'page flex flex-col gap-4 p-5 text-center');
      page.setAttribute('aria-label', 'Page ' + (pageIndex + 1));
      page.setAttribute('aria-hidden', 'true');

      const frame = element('div', 'photo-frame relative w-full aspect-[4/5]');
      for (let layoutIndex = 0; layoutIndex < 2; layoutIndex += 1) {
        const definition = layoutDefinitions[pageIndex * 2 + layoutIndex];
        const collage = element('div', 'collage');
        const areas = definition.areas.match(/[a-d]/g).filter(function (area, index, all) {
          return all.indexOf(area) === index;
        });

        collage.style.gridTemplateColumns = gridTracks(definition.columns);
        collage.style.gridTemplateRows = gridTracks(definition.rows);
        collage.style.gridTemplateAreas = gridAreas(definition.areas);
        collage.dataset.layout = String(layoutIndex);
        areas.forEach(function (area) {
          photoNumber += 1;
          collage.appendChild(makePhotoSlot(photoNumber, area));
        });
        frame.appendChild(collage);
        collages.push(collage);
      }

      const copy = element('div', 'page-copy');
      copy.append(makeHeading(pageConfig.title), element('p', 'mt-2 text-sm leading-relaxed', pageConfig.text));
      page.append(frame, copy);
      stage.appendChild(page);
      pages.push(page);
    }

    config.pages.forEach(makePhotoPage);

    const video = element('video', 'card-video w-full h-full object-contain');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.setAttribute('aria-label', 'New Year video message');
    video.src = config.video;
    video.poster = config.poster;

    const playButton = element('button', 'play-button absolute inset-0 m-auto w-20 h-20 rounded-full bg-gold text-navy text-2xl', '▶');
    playButton.type = 'button';
    playButton.setAttribute('aria-label', 'Play video');

    const videoFrame = element('div', 'video-frame relative w-full aspect-[4/5] border border-gold');
    videoFrame.append(video, playButton);
    function returnVideoToCard() {
      video.pause();
      cinemaStage.replaceChildren();
      videoFrame.insertBefore(video, playButton);
      playButton.hidden = false;
    }

    function openCinematicVideo() {
      if (videoModal.open) return;
      cinemaStage.appendChild(video);
      videoModal.showModal();
      enterImmersiveMode();
      const playRequest = video.play();
      if (playRequest && typeof playRequest.catch === 'function') playRequest.catch(function () {});
    }

    function enterImmersiveMode() {
      if (typeof cinemaLayout.requestFullscreen !== 'function') return;
      let fullscreenRequest;
      try {
        fullscreenRequest = cinemaLayout.requestFullscreen({ navigationUI: 'hide' });
      } catch (error) {
        return;
      }
      if (!fullscreenRequest || typeof fullscreenRequest.then !== 'function') return;
      fullscreenRequest.then(function () {
        const orientation = window.screen && window.screen.orientation;
        if (orientation && typeof orientation.lock === 'function') {
          const lockRequest = orientation.lock('landscape');
          if (lockRequest && typeof lockRequest.catch === 'function') lockRequest.catch(function () {});
        }
      }).catch(function () {});
    }

    function leaveImmersiveMode() {
      const orientation = window.screen && window.screen.orientation;
      if (orientation && typeof orientation.unlock === 'function') orientation.unlock();
      if (document.fullscreenElement && cinemaLayout.contains(document.fullscreenElement)) {
        const exitRequest = document.exitFullscreen();
        if (exitRequest && typeof exitRequest.catch === 'function') exitRequest.catch(function () {});
      }
    }

    playButton.addEventListener('click', openCinematicVideo);
    video.addEventListener('play', function () { playButton.hidden = true; });
    video.addEventListener('pause', function () { playButton.hidden = false; });
    video.addEventListener('ended', function () { playButton.hidden = false; });
    video.addEventListener('error', function () {
      const fallback = element('div', 'video-fallback', 'Add your video at ' + config.video);
      playButton.hidden = true;
      video.replaceWith(fallback);
    });
    document.getElementById('close-video-modal').addEventListener('click', function () {
      videoModal.close();
    });
    videoModal.addEventListener('click', function (event) {
      if (event.target === videoModal) videoModal.close();
    });
    videoModal.addEventListener('close', returnVideoToCard);
    videoModal.addEventListener('close', leaveImmersiveMode);
    document.addEventListener('fullscreenchange', function () {
      if (!document.fullscreenElement && videoModal.open) {
        const orientation = window.screen && window.screen.orientation;
        if (orientation && typeof orientation.unlock === 'function') orientation.unlock();
      }
    });

    const closingPage = element('section', 'page closing-page flex flex-col gap-4 p-5 text-center');
    closingPage.setAttribute('aria-label', 'Page 4');
    closingPage.setAttribute('aria-hidden', 'true');
    closingPage.append(
      makeHeading(config.closing.title),
      videoFrame,
      element('p', 'text-sm leading-relaxed', config.closing.text)
    );

    const readMoreButton = element('button', 'read-more', config.readMore.button);
    readMoreButton.type = 'button';
    readMoreButton.setAttribute('aria-haspopup', 'dialog');
    readMoreButton.setAttribute('aria-controls', 'message-modal');
    closingPage.appendChild(readMoreButton);
    stage.appendChild(closingPage);
    pages.push(closingPage);

    const openModalButton = readMoreButton;
    const modalCopy = document.getElementById('message-modal-copy');
    const modalTitle = document.getElementById('message-modal-title');
    const closeModalButtons = [document.getElementById('close-modal'), document.getElementById('done-modal')];
    modalTitle.textContent = config.readMore.title;
    modalCopy.textContent = config.readMore.text;

    function closeMessage() {
      if (modal.open) modal.close();
    }

    openModalButton.addEventListener('click', function () {
      modal.showModal();
    });
    closeModalButtons.forEach(function (button) {
      button.addEventListener('click', closeMessage);
    });
    modal.addEventListener('click', function (event) {
      if (event.target === modal) closeMessage();
    });

    function stopCollageRotation() {
      if (rotationTimer !== null) window.clearInterval(rotationTimer);
      rotationTimer = null;
    }

    function startCollageRotation() {
      stopCollageRotation();
      if (motionPreference.matches || document.hidden || currentPage >= config.pages.length) return;
      rotationTimer = window.setInterval(function () {
        const pageCollages = pages[currentPage].querySelectorAll('.collage');
        pageCollages.forEach(function (collage) {
          const nextLayout = collage.dataset.layout === '0' ? '1' : '0';
          collage.dataset.layout = nextLayout;
          collage.classList.toggle('show', nextLayout === '0');
        });
      }, Math.max(1000, Number(config.seconds) * 1000 || 5000));
    }

    function resetCollages() {
      collages.forEach(function (collage, index) {
        const isFirstLayout = index % 2 === 0;
        collage.dataset.layout = isFirstLayout ? '0' : '1';
        collage.classList.toggle('show', isFirstLayout);
      });
    }

    function navigateToPage(requestedPage) {
      const nextPage = Math.max(0, Math.min(pages.length - 1, requestedPage));
      if (nextPage === currentPage) return;

      if (currentPage === pages.length - 1) video.pause();
      currentPage = nextPage;
      resetCollages();
      pages.forEach(function (page, index) {
        const isActive = index === currentPage;
        page.classList.toggle('active', isActive);
        page.classList.toggle('before', index < currentPage);
        page.setAttribute('aria-hidden', String(!isActive));
      });
      dotsRoot.querySelectorAll('.dot').forEach(function (dot, index) {
        if (index === currentPage) dot.setAttribute('aria-current', 'page');
        else dot.removeAttribute('aria-current');
      });
      startCollageRotation();

      if (currentPage === 0 || currentPage === pages.length - 1) drawFireworks();
    }

    pages.forEach(function (_page, index) {
      const dot = element('button', 'dot');
      dot.type = 'button';
      dot.setAttribute('aria-label', 'Go to page ' + (index + 1));
      dot.appendChild(element('i'));
      dot.addEventListener('click', function () { navigateToPage(index); });
      dotsRoot.appendChild(dot);
    });

    document.getElementById('prev').addEventListener('click', function () {
      navigateToPage(currentPage - 1);
    });
    document.getElementById('next').addEventListener('click', function () {
      navigateToPage(currentPage + 1);
    });

    document.addEventListener('keydown', function (event) {
      if (modal.open || videoModal.open || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof Element && event.target.closest('button, video, input, textarea, select, [contenteditable="true"]')) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        navigateToPage(currentPage - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        navigateToPage(currentPage + 1);
      }
    });

    stage.addEventListener('pointerdown', function (event) {
      if (event.target.closest('button, video, input, textarea, select, a, [role="slider"]')) return;
      pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
    });
    window.addEventListener('pointerup', function (event) {
      if (!pointerStart || pointerStart.id !== event.pointerId) return;
      const deltaX = event.clientX - pointerStart.x;
      const deltaY = event.clientY - pointerStart.y;
      pointerStart = null;
      if (Math.abs(deltaX) > 44 && Math.abs(deltaX) > Math.abs(deltaY) * 1.15) {
        navigateToPage(currentPage + (deltaX < 0 ? 1 : -1));
      }
    });
    window.addEventListener('pointercancel', function () { pointerStart = null; });

    function drawFireworks() {
      if (motionPreference.matches) return;
      const context = canvas.getContext('2d');
      if (!context) return;

      if (animationFrame !== null) window.cancelAnimationFrame(animationFrame);
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const startedAt = performance.now();
      const bursts = [[0.22, 0.16, 0], [0.78, 0.1, 350], [0.55, 0.28, 700]];
      function draw(now) {
        const elapsed = now - startedAt;
        context.clearRect(0, 0, width, height);
        bursts.forEach(function (burst) {
          const progress = (elapsed - burst[2]) / 1200;
          if (progress < 0 || progress > 1) return;
          context.globalAlpha = 1 - progress;
          context.fillStyle = '#D9BE87';
          for (let spark = 0; spark < 28; spark += 1) {
            const angle = spark * Math.PI / 14;
            const radius = 75 * (1 - Math.pow(1 - progress, 3)) * (spark % 2 ? 0.65 : 1);
            context.beginPath();
            context.arc(
              burst[0] * width + Math.cos(angle) * radius,
              burst[1] * height + Math.sin(angle) * radius + 20 * progress * progress,
              2,
              0,
              Math.PI * 2
            );
            context.fill();
          }
        });
        context.globalAlpha = 1;
        if (elapsed < 1900) animationFrame = window.requestAnimationFrame(draw);
        else context.clearRect(0, 0, width, height);
      }
      animationFrame = window.requestAnimationFrame(draw);
    }

    function handleMotionChange() {
      if (motionPreference.matches) {
        stopCollageRotation();
        if (animationFrame !== null) window.cancelAnimationFrame(animationFrame);
        const context = canvas.getContext('2d');
        if (context) context.clearRect(0, 0, canvas.width, canvas.height);
      } else {
        startCollageRotation();
      }
    }

    if (typeof motionPreference.addEventListener === 'function') {
      motionPreference.addEventListener('change', handleMotionChange);
    } else if (typeof motionPreference.addListener === 'function') {
      motionPreference.addListener(handleMotionChange);
    }
    document.addEventListener('visibilitychange', startCollageRotation);
    navigateToPage(0);
  });
}());
