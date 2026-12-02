/* Theme switch: dark (default design) ⇄ light. Remembers the visitor's choice;
   until they pick one, it follows their system setting. */
(function () {
	'use strict';
	var root = document.documentElement;
	var media = window.matchMedia('(prefers-color-scheme: light)');

	function saved() {
		try { return localStorage.getItem('theme'); } catch (e) { return null; }
	}

	function apply(t) {
		root.dataset.theme = t;
		var btns = document.querySelectorAll('.theme-toggle');
		for (var i = 0; i < btns.length; i++) {
			btns[i].setAttribute('aria-label', t === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
			btns[i].title = t === 'light' ? 'Dark mode' : 'Light mode';
		}
		window.dispatchEvent(new CustomEvent('themechange', { detail: t }));
	}

	apply(saved() || (media.matches ? 'light' : 'dark'));

	media.addEventListener('change', function () {
		if (!saved()) apply(media.matches ? 'light' : 'dark');
	});

	document.addEventListener('click', function (e) {
		var btn = e.target.closest('.theme-toggle');
		if (!btn) return;
		var next = root.dataset.theme === 'light' ? 'dark' : 'light';
		root.classList.add('theme-anim');
		apply(next);
		try { localStorage.setItem('theme', next); } catch (err) {}
		setTimeout(function () { root.classList.remove('theme-anim'); }, 350);
	});
})();
