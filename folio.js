/* Folio layout helpers: intro video (desktop/mobile source, play + sound controls) and the IST clock. */
(function () {
	'use strict';

	/* ---------- intro video ---------- */
	var video = document.getElementById('reel-video');
	if (video) {
		var reel = video.closest('.reel');
		var playBtn = document.getElementById('reel-play');
		var soundBtn = document.getElementById('reel-sound');
		var soundLabel = soundBtn.querySelector('span');
		// portrait phones/tablets get the vertical cut
		var mobileMq = window.matchMedia('(max-width: 1023px) and (orientation: portrait), (max-width: 640px)');
		var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		var userPaused = reduceMotion;
		var inView = true;

		function pickSource() {
			var src = mobileMq.matches ? video.dataset.mobile : video.dataset.desktop;
			if (video.getAttribute('src') === src) return;
			var t = video.currentTime || 0;
			video.src = src;
			video.addEventListener('loadedmetadata', function once() {
				video.removeEventListener('loadedmetadata', once);
				if (t) video.currentTime = Math.min(t, video.duration || t);
				sync();
			});
		}

		function sync() {
			if (!userPaused && inView) video.play().catch(function () {});
			else video.pause();
		}

		function paintState() {
			var paused = video.paused;
			reel.classList.toggle('is-paused', paused);
			playBtn.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
			reel.classList.toggle('is-muted', video.muted);
			soundBtn.setAttribute('aria-pressed', String(!video.muted));
			soundLabel.textContent = video.muted ? 'Sound on' : 'Mute';
		}

		video.addEventListener('play', paintState);
		video.addEventListener('pause', paintState);
		video.addEventListener('volumechange', paintState);

		playBtn.addEventListener('click', function () {
			userPaused = !video.paused;
			sync();
		});

		soundBtn.addEventListener('click', function () {
			video.muted = !video.muted;
			if (!video.muted) {
				userPaused = false;
				sync();
			}
		});

		// clicking the video itself toggles sound (most visitors try that first)
		video.addEventListener('click', function () { soundBtn.click(); });

		new IntersectionObserver(function (entries) {
			inView = entries[0].isIntersecting;
			sync();
		}, { threshold: 0.2 }).observe(reel);

		if (mobileMq.addEventListener) mobileMq.addEventListener('change', pickSource);
		pickSource();
		paintState();
	}

	/* ---------- mobile menu: tap outside to close ---------- */
	var menu = document.getElementById('nav-links');
	var menuBtn = document.querySelector('.side .nav-toggle');
	if (menu && menuBtn) {
		document.addEventListener('click', function (e) {
			if (!menu.classList.contains('open')) return;
			if (menu.contains(e.target) || menuBtn.contains(e.target)) return;
			menu.classList.remove('open');
			menuBtn.setAttribute('aria-expanded', 'false');
		});
	}

	/* ---------- IST clock ---------- */
	var clock = document.getElementById('side-clock');
	if (clock) {
		var fmt = new Intl.DateTimeFormat('en-GB', {
			timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
		});
		var tick = function () { clock.textContent = fmt.format(new Date()); };
		tick();
		setInterval(tick, 1000);
	}
})();
