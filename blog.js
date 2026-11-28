/* Blog page interactions: nav, reveal-on-scroll, story highlights viewer */
(function () {
	'use strict';
	const $ = (s, r = document) => r.querySelector(s);
	const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

	/* nav */
	const nav = $('#nav');
	const links = $('#nav-links');
	const toggle = $('.nav-toggle');
	const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
	onScroll();
	window.addEventListener('scroll', onScroll, { passive: true });
	toggle.addEventListener('click', () => {
		const open = toggle.getAttribute('aria-expanded') === 'true';
		toggle.setAttribute('aria-expanded', String(!open));
		links.classList.toggle('open', !open);
	});
	$$('a', links).forEach((a) =>
		a.addEventListener('click', () => {
			toggle.setAttribute('aria-expanded', 'false');
			links.classList.remove('open');
		})
	);

	/* reveal */
	const io = new IntersectionObserver(
		(entries) =>
			entries.forEach((e) => {
				if (e.isIntersecting) {
					e.target.classList.add('in');
					io.unobserve(e.target);
				}
			}),
		{ threshold: 0.12 }
	);
	$$('.reveal').forEach((el, i) => {
		el.style.transitionDelay = (i % 3) * 80 + 'ms';
		io.observe(el);
	});
	$$('.week i').forEach((bar, i) => (bar.style.transitionDelay = 200 + i * 70 + 'ms'));

	/* drag-to-scroll highlights */
	const track = $('#highlights');
	let down = false, startX = 0, startLeft = 0, dragged = false;
	track.addEventListener('pointerdown', (e) => {
		if (e.pointerType !== 'mouse') return;
		down = true;
		dragged = false;
		startX = e.clientX;
		startLeft = track.scrollLeft;
	});
	window.addEventListener('pointerup', () => (down = false));
	track.addEventListener('pointermove', (e) => {
		if (!down) return;
		const dx = e.clientX - startX;
		if (Math.abs(dx) > 4) dragged = true;
		track.scrollLeft = startLeft - dx;
	});

	/* story viewer */
	const items = $$('.hl', track);
	const story = $('#story');
	const img = $('#story-img');
	const label = $('#story-label');
	const bar = $('#story-progress');
	const prev = $('.story-nav.prev', story);
	const next = $('.story-nav.next', story);
	let idx = 0, timer = null, lastFocus = null;

	function show(i) {
		idx = i;
		const it = items[i];
		img.src = it.dataset.src;
		img.alt = it.textContent.trim();
		label.textContent = it.textContent.trim();
		it.classList.add('seen');
		prev.disabled = i === 0;
		next.disabled = i === items.length - 1;
		bar.classList.remove('run');
		void bar.offsetWidth;
		bar.classList.add('run');
		clearTimeout(timer);
		timer = setTimeout(() => (i < items.length - 1 ? show(i + 1) : close()), 5000);
	}
	function open(i) {
		lastFocus = document.activeElement;
		story.hidden = false;
		document.documentElement.style.overflow = 'hidden';
		show(i);
		$('.story-x', story).focus();
	}
	function close() {
		story.hidden = true;
		clearTimeout(timer);
		document.documentElement.style.overflow = '';
		if (lastFocus) lastFocus.focus();
	}

	items.forEach((it, i) =>
		it.addEventListener('click', (e) => {
			if (dragged) {
				e.preventDefault();
				dragged = false;
				return;
			}
			open(i);
		})
	);
	prev.addEventListener('click', () => idx > 0 && show(idx - 1));
	next.addEventListener('click', () => idx < items.length - 1 && show(idx + 1));
	$('.story-x', story).addEventListener('click', close);
	story.addEventListener('click', (e) => e.target === story && close());
	document.addEventListener('keydown', (e) => {
		if (story.hidden) return;
		if (e.key === 'Escape') close();
		if (e.key === 'ArrowLeft' && idx > 0) show(idx - 1);
		if (e.key === 'ArrowRight' && idx < items.length - 1) show(idx + 1);
	});
})();
