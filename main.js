/* =========================================================
   Naman Naitik — portfolio interactions
   - nav, reveal-on-scroll, client videos
   - hero neural-network canvas
   - Oscar interactive meeting demo
   - ML playground: from-scratch MLP + Adam, live decision boundary
   - "Ask my AI": client-side TF-IDF retrieval assistant
   ========================================================= */
(function () {
	'use strict';

	const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const $ = (s, r = document) => r.querySelector(s);
	const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
	const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

	/* ---------------- NAV ---------------- */
	const nav = $('#nav');
	const navLinks = $('#nav-links');
	const navToggle = $('.nav-toggle');

	function onScroll() {
		nav.classList.toggle('scrolled', window.scrollY > 20);
	}
	onScroll();
	window.addEventListener('scroll', onScroll, { passive: true });

	navToggle.addEventListener('click', () => {
		const open = navToggle.getAttribute('aria-expanded') === 'true';
		navToggle.setAttribute('aria-expanded', String(!open));
		navLinks.classList.toggle('open', !open);
	});
	$$('a', navLinks).forEach((a) =>
		a.addEventListener('click', () => {
			navToggle.setAttribute('aria-expanded', 'false');
			navLinks.classList.remove('open');
		})
	);

	// active section highlight
	const sectionLinks = $$('a[href^="#"]', navLinks);
	const spy = new IntersectionObserver(
		(entries) => {
			entries.forEach((e) => {
				if (!e.isIntersecting) return;
				sectionLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
			});
		},
		{ rootMargin: '-45% 0px -50% 0px' }
	);
	sectionLinks.forEach((a) => {
		const s = document.querySelector(a.getAttribute('href'));
		if (s) spy.observe(s);
	});

	/* ---------------- REVEAL ---------------- */
	const revealObs = new IntersectionObserver(
		(entries) => {
			entries.forEach((e) => {
				if (e.isIntersecting) {
					e.target.classList.add('in');
					revealObs.unobserve(e.target);
				}
			});
		},
		{ threshold: 0.12 }
	);
	$$('.reveal').forEach((el, i) => {
		el.style.transitionDelay = (i % 3) * 80 + 'ms';
		revealObs.observe(el);
	});

	/* ---------------- CLIENT VIDEOS: play only in view ---------------- */
	const vidObs = new IntersectionObserver(
		(entries) => {
			entries.forEach((e) => {
				const v = e.target;
				if (e.isIntersecting && !reduceMotion) v.play().catch(() => {});
				else v.pause();
			});
		},
		{ threshold: 0.25 }
	);
	$$('.client video').forEach((v) => vidObs.observe(v));

	/* =========================================================
	   HERO NEURAL NET
	   ========================================================= */
	(function heroNet() {
		const canvas = $('#hero-net');
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		const hero = canvas.parentElement;
		let W = 0, H = 0, dpr = 1;
		let layers = [];
		let edges = [];
		let pulses = [];
		let mouse = { x: -9999, y: -9999 };
		let running = false;
		let t0 = performance.now();

		const SHAPE = [3, 5, 7, 7, 5, 2];

		function build() {
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			W = hero.clientWidth;
			H = hero.clientHeight;
			canvas.width = W * dpr;
			canvas.height = H * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

			const wide = W > 900;
			const x0 = wide ? W * 0.52 : W * 0.08;
			const x1 = wide ? W * 0.95 : W * 0.92;
			const y0 = H * 0.16;
			const y1 = H * 0.86;
			layers = SHAPE.map((n, li) => {
				const x = x0 + ((x1 - x0) * li) / (SHAPE.length - 1);
				return Array.from({ length: n }, (_, ni) => ({
					x,
					y: y0 + ((y1 - y0) * (ni + 1)) / (n + 1),
					phase: Math.random() * Math.PI * 2,
					glow: 0,
					li,
				}));
			});
			edges = [];
			for (let l = 0; l < layers.length - 1; l++) {
				for (const a of layers[l]) for (const b of layers[l + 1]) edges.push({ a, b, w: Math.random() });
			}
			pulses = [];
			canvas.style.opacity = wide ? '1' : '0.35';
		}

		function spawn(fromNode) {
			const outs = edges.filter((e) => e.a === fromNode);
			if (!outs.length) return;
			const e = outs[(Math.random() * outs.length) | 0];
			pulses.push({ e, t: 0, speed: 0.012 + Math.random() * 0.01 });
		}

		function pos(n, time) {
			return { x: n.x + Math.sin(time * 0.0006 + n.phase) * 4, y: n.y + Math.cos(time * 0.0008 + n.phase) * 6 };
		}

		function frame(now) {
			if (!running) return;
			const time = now - t0;
			ctx.clearRect(0, 0, W, H);

			// edges
			for (const e of edges) {
				const a = pos(e.a, time), b = pos(e.b, time);
				ctx.strokeStyle = `rgba(255,255,255,${0.035 + e.w * 0.05})`;
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.moveTo(a.x, a.y);
				ctx.lineTo(b.x, b.y);
				ctx.stroke();
			}

			// pulses
			if (Math.random() < 0.18 && pulses.length < 40) {
				const inp = layers[0][(Math.random() * layers[0].length) | 0];
				spawn(inp);
			}
			for (let i = pulses.length - 1; i >= 0; i--) {
				const p = pulses[i];
				p.t += p.speed;
				const a = pos(p.e.a, time), b = pos(p.e.b, time);
				if (p.t >= 1) {
					p.e.b.glow = 1;
					pulses.splice(i, 1);
					if (Math.random() < 0.75) spawn(p.e.b);
					continue;
				}
				const x = a.x + (b.x - a.x) * p.t;
				const y = a.y + (b.y - a.y) * p.t;
				// trail
				const tx = a.x + (b.x - a.x) * Math.max(0, p.t - 0.12);
				const ty = a.y + (b.y - a.y) * Math.max(0, p.t - 0.12);
				const g = ctx.createLinearGradient(tx, ty, x, y);
				g.addColorStop(0, 'rgba(255, 86, 16,0)');
				g.addColorStop(1, 'rgba(255, 86, 16,0.9)');
				ctx.strokeStyle = g;
				ctx.lineWidth = 1.6;
				ctx.beginPath();
				ctx.moveTo(tx, ty);
				ctx.lineTo(x, y);
				ctx.stroke();
			}

			// nodes
			for (const layer of layers) {
				for (const n of layer) {
					const p = pos(n, time);
					const dm = Math.hypot(p.x - mouse.x, p.y - mouse.y);
					if (dm < 120) n.glow = Math.max(n.glow, 1 - dm / 120);
					n.glow *= 0.94;
					const r = 3.2 + n.glow * 3;
					if (n.glow > 0.05) {
						ctx.fillStyle = `rgba(255, 86, 16,${n.glow * 0.18})`;
						ctx.beginPath();
						ctx.arc(p.x, p.y, r + 10 * n.glow, 0, Math.PI * 2);
						ctx.fill();
					}
					ctx.fillStyle = n.glow > 0.05 ? `rgba(255, 86, 16,${0.5 + n.glow * 0.5})` : 'rgba(255,255,255,0.35)';
					ctx.beginPath();
					ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
					ctx.fill();
				}
			}
			requestAnimationFrame(frame);
		}

		function staticDraw() {
			running = true;
			frame(performance.now());
			running = false;
		}

		build();
		window.addEventListener('resize', () => {
			build();
			if (reduceMotion) staticDraw();
		});
		hero.addEventListener('pointermove', (e) => {
			const r = canvas.getBoundingClientRect();
			mouse.x = e.clientX - r.left;
			mouse.y = e.clientY - r.top;
		});
		hero.addEventListener('pointerleave', () => (mouse = { x: -9999, y: -9999 }));

		if (reduceMotion) {
			staticDraw();
			return;
		}
		new IntersectionObserver((entries) => {
			const vis = entries[0].isIntersecting;
			if (vis && !running) {
				running = true;
				requestAnimationFrame(frame);
			} else if (!vis) running = false;
		}).observe(hero);
	})();

	/* =========================================================
	   OSCAR DEMO
	   ========================================================= */
	(function oscarDemo() {
		const chat = $('#oscar-chat');
		const card = $('#discord-card');
		const dMsg = $('#discord-msg');
		const btns = $$('.d-btn', card);
		const minutes = $('#minutes-card');
		const minutesList = $('#minutes-list');
		const replay = $('#demo-replay');
		if (!chat) return;

		let runId = 0;
		let choiceResolver = null;

		function add(kind, who, text) {
			const m = document.createElement('div');
			m.className = 'msg ' + kind;
			if (kind === 'system') m.textContent = text;
			else m.innerHTML = `<span class="who">${who}</span><span class="bubble"></span>`;
			if (kind !== 'system') m.querySelector('.bubble').textContent = text;
			chat.appendChild(m);
			chat.scrollTop = chat.scrollHeight;
			return m;
		}

		async function oscarSays(text, id) {
			const t = document.createElement('div');
			t.className = 'msg oscar typing';
			t.innerHTML = '<span class="who">Oscar · AI</span><span class="bubble"><i></i><i></i><i></i></span>';
			chat.appendChild(t);
			chat.scrollTop = chat.scrollHeight;
			await sleep(reduceMotion ? 0 : 1100);
			t.remove();
			if (id !== runId) return;
			add('oscar', 'Oscar · AI', text);
		}

		function waitChoice(timeout) {
			return new Promise((resolve) => {
				choiceResolver = resolve;
				setTimeout(() => {
					if (choiceResolver === resolve) {
						choiceResolver = null;
						resolve({ choice: 'approve', auto: true });
					}
				}, timeout);
			});
		}

		btns.forEach((b) =>
			b.addEventListener('click', () => {
				if (!choiceResolver) return;
				const r = choiceResolver;
				choiceResolver = null;
				b.classList.add('chosen');
				r({ choice: b.dataset.choice, auto: false });
			})
		);

		function reset() {
			chat.innerHTML = '';
			card.classList.remove('alert');
			dMsg.textContent = 'Waiting for the meeting…';
			btns.forEach((b) => {
				b.disabled = true;
				b.classList.remove('chosen');
			});
			minutes.hidden = true;
			minutesList.innerHTML = '';
			choiceResolver = null;
		}

		async function run() {
			const id = ++runId;
			reset();
			const D = reduceMotion ? 0 : 1;
			const ok = () => id === runId;
			const step = async (ms) => {
				await sleep(ms * D);
				return ok();
			};

			add('system', '', 'Oscar joined the call');
			if (!(await step(500))) return;
			await oscarSays("Hi all — I'm Oscar, an AI assistant attending for Naman. I'll share his update and take notes.", id);
			if (!(await step(1300))) return;
			add('', 'Priya', 'Quick one — where is the auth migration at?');
			if (!(await step(700))) return;
			await oscarSays("From Naman's notes: migration is ~80% done, staging tests run Thursday.", id);
			if (!(await step(1300))) return;
			add('', 'Arjun', 'Can Naman pick up the login bug ticket this sprint?');
			if (!(await step(700))) return;
			await oscarSays("Yes — small tasks are pre-approved. Logged it as Naman's action item.", id);
			if (!(await step(1300))) return;
			add('', 'Rahul', 'Can we move the launch from Monday to Friday?');
			if (!(await step(700))) return;
			await oscarSays("Deadline changes need Naman's sign-off — checking with him now.", id);
			if (!ok()) return;

			card.classList.add('alert');
			dMsg.innerHTML =
				'<b>Rahul</b> asked to move the launch from <b>Monday → Friday</b>. How should I respond?' +
				'<span class="rule">rule: never agree to change a deadline</span>';
			btns.forEach((b) => (b.disabled = false));

			const { choice } = await waitChoice(12000);
			if (!ok()) return;
			btns.forEach((b) => (b.disabled = true));
			card.classList.remove('alert');

			const replies = {
				approve: ['Naman approved — Friday works for him.', 'Launch moved to <b>Friday</b> (approved by Naman)'],
				reject: ['Naman says the Monday date stays. Happy to discuss options async.', 'Launch stays <b>Monday</b> (Naman declined the change)'],
				reply: ["Naman's reply: “Friday only if QA signs off by Wednesday.”", 'Launch → <b>Friday</b>, conditional on QA sign-off by Wed'],
			};
			const [say, decision] = replies[choice];
			dMsg.innerHTML = `✓ Your answer was sent back to the meeting.`;
			await oscarSays(say, id);
			if (!(await step(1200))) return;
			add('system', '', 'Meeting ended · minutes sent to Naman');
			if (!(await step(500))) return;

			minutesList.innerHTML = [
				`<li><b>Decided:</b> ${decision}</li>`,
				'<li><b>Naman:</b> fix the login bug (agreed by Oscar)</li>',
				'<li><b>Shared:</b> auth migration ~80%, staging Thu</li>',
				'<li><b>Ready:</b> full transcript + draft follow-up email</li>',
			].join('');
			minutes.hidden = false;
		}

		replay.addEventListener('click', run);

		let started = false;
		new IntersectionObserver(
			(entries) => {
				if (entries[0].isIntersecting && !started) {
					started = true;
					run();
				}
			},
			{ threshold: 0.35 }
		).observe($('.oscar-demo'));
	})();

	/* =========================================================
	   ML PLAYGROUND — tiny MLP from scratch
	   ========================================================= */
	(function playground() {
		const canvas = $('#pg-canvas');
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		const spark = $('#pg-spark');
		const sctx = spark.getContext('2d');
		const el = {
			hidden: $('#pg-hidden'),
			hiddenVal: $('#pg-hidden-val'),
			lr: $('#pg-lr'),
			lrVal: $('#pg-lr-val'),
			train: $('#pg-train'),
			reset: $('#pg-reset'),
			epoch: $('#pg-epoch'),
			loss: $('#pg-loss'),
			acc: $('#pg-acc'),
			arch: $('#pg-arch'),
		};
		const LRS = [0.001, 0.003, 0.01, 0.03, 0.1, 0.3];
		const RANGE = 1.15; // data space is [-RANGE, RANGE]
		const G = 64; // heatmap resolution

		let data = [];
		let dataset = 'circles';
		let paintCls = 1;
		let net = null;
		let epoch = 0;
		let lossHist = [];
		let running = false;
		let visible = false;

		/* --- data --- */
		const randn = () => {
			let u = 0, v = 0;
			while (!u) u = Math.random();
			while (!v) v = Math.random();
			return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
		};

		function makeData(kind, n = 220) {
			const pts = [];
			if (kind === 'circles') {
				for (let i = 0; i < n; i++) {
					const inner = i % 2 === 0;
					const r = inner ? Math.random() * 0.42 : 0.62 + Math.random() * 0.33;
					const a = Math.random() * Math.PI * 2;
					pts.push([r * Math.cos(a) + randn() * 0.03, r * Math.sin(a) + randn() * 0.03, inner ? 1 : 0]);
				}
			} else if (kind === 'xor') {
				for (let i = 0; i < n; i++) {
					let x = Math.random() * 2 - 1, y = Math.random() * 2 - 1;
					x += x > 0 ? 0.06 : -0.06;
					y += y > 0 ? 0.06 : -0.06;
					pts.push([x * 0.95, y * 0.95, x * y > 0 ? 1 : 0]);
				}
			} else if (kind === 'moons') {
				for (let i = 0; i < n; i++) {
					const t = Math.random() * Math.PI;
					let x, y, c;
					if (i % 2 === 0) { x = Math.cos(t); y = Math.sin(t); c = 1; }
					else { x = 1 - Math.cos(t); y = 0.5 - Math.sin(t); c = 0; }
					pts.push([(x - 0.5) / 1.55 + randn() * 0.06, (y - 0.25) / 1.1 + randn() * 0.06, c]);
				}
			} else {
				const half = n / 2;
				for (let c = 0; c < 2; c++) {
					for (let i = 0; i < half; i++) {
						const r = (i / half) * 0.95 + 0.05;
						const t = (1.6 * i / half) * Math.PI * 2 + c * Math.PI;
						pts.push([r * Math.sin(t) + randn() * 0.03, r * Math.cos(t) + randn() * 0.03, c]);
					}
				}
			}
			return pts;
		}

		/* --- network: 2 → h → h → 1, tanh hidden, sigmoid out, BCE, Adam --- */
		function makeNet(h) {
			const sizes = [2, h, h, 1];
			const L = [];
			for (let l = 1; l < sizes.length; l++) {
				const nin = sizes[l - 1], nout = sizes[l];
				const W = new Float64Array(nin * nout).map(() => randn() * Math.sqrt(1 / nin));
				const b = new Float64Array(nout);
				L.push({
					nin, nout, W, b,
					gW: new Float64Array(nin * nout), gb: new Float64Array(nout),
					mW: new Float64Array(nin * nout), vW: new Float64Array(nin * nout),
					mb: new Float64Array(nout), vb: new Float64Array(nout),
					a: new Float64Array(nout), d: new Float64Array(nout),
				});
			}
			return { L, step: 0 };
		}

		function forward(x, y) {
			let input = [x, y];
			const L = net.L;
			for (let l = 0; l < L.length; l++) {
				const layer = L[l];
				const last = l === L.length - 1;
				for (let o = 0; o < layer.nout; o++) {
					let z = layer.b[o];
					const row = o * layer.nin;
					for (let i = 0; i < layer.nin; i++) z += layer.W[row + i] * input[i];
					layer.a[o] = last ? 1 / (1 + Math.exp(-z)) : Math.tanh(z);
				}
				input = layer.a;
			}
			return L[L.length - 1].a[0];
		}

		function backward(x, y, target) {
			const L = net.L;
			const out = L[L.length - 1];
			out.d[0] = out.a[0] - target; // dL/dz for sigmoid + BCE
			for (let l = L.length - 1; l >= 0; l--) {
				const layer = L[l];
				const input = l === 0 ? [x, y] : L[l - 1].a;
				for (let o = 0; o < layer.nout; o++) {
					const d = layer.d[o];
					layer.gb[o] += d;
					const row = o * layer.nin;
					for (let i = 0; i < layer.nin; i++) layer.gW[row + i] += d * input[i];
				}
				if (l > 0) {
					const prev = L[l - 1];
					for (let i = 0; i < layer.nin; i++) {
						let s = 0;
						for (let o = 0; o < layer.nout; o++) s += layer.W[o * layer.nin + i] * layer.d[o];
						prev.d[i] = s * (1 - prev.a[i] * prev.a[i]); // tanh'
					}
				}
			}
		}

		function adam(lr, bs) {
			const b1 = 0.9, b2 = 0.999, eps = 1e-8;
			net.step++;
			const c1 = 1 - Math.pow(b1, net.step), c2 = 1 - Math.pow(b2, net.step);
			for (const layer of net.L) {
				const upd = (P, G, M, V) => {
					for (let i = 0; i < P.length; i++) {
						const g = G[i] / bs;
						M[i] = b1 * M[i] + (1 - b1) * g;
						V[i] = b2 * V[i] + (1 - b2) * g * g;
						P[i] -= (lr * (M[i] / c1)) / (Math.sqrt(V[i] / c2) + eps);
						G[i] = 0;
					}
				};
				upd(layer.W, layer.gW, layer.mW, layer.vW);
				upd(layer.b, layer.gb, layer.mb, layer.vb);
			}
		}

		function trainEpoch(lr) {
			const idx = data.map((_, i) => i);
			for (let i = idx.length - 1; i > 0; i--) {
				const j = (Math.random() * (i + 1)) | 0;
				[idx[i], idx[j]] = [idx[j], idx[i]];
			}
			const BS = 16;
			for (let s = 0; s < idx.length; s += BS) {
				const end = Math.min(s + BS, idx.length);
				for (let k = s; k < end; k++) {
					const [x, y, c] = data[idx[k]];
					forward(x, y);
					backward(x, y, c);
				}
				adam(lr, end - s);
			}
			epoch++;
		}

		function evaluate() {
			if (!data.length) return { loss: 0, acc: 0 };
			let loss = 0, correct = 0;
			for (const [x, y, c] of data) {
				const p = Math.min(Math.max(forward(x, y), 1e-7), 1 - 1e-7);
				loss += -(c * Math.log(p) + (1 - c) * Math.log(1 - p));
				if ((p > 0.5 ? 1 : 0) === c) correct++;
			}
			return { loss: loss / data.length, acc: correct / data.length };
		}

		/* --- rendering --- */
		const off = document.createElement('canvas');
		off.width = off.height = G;
		const octx = off.getContext('2d');
		const img = octx.createImageData(G, G);
		const CA = [255, 122, 89], CB = [79, 179, 255];
		const isLight = () => document.documentElement.dataset.theme === 'light';
		let BG = [13, 13, 16];
		window.addEventListener('themechange', () => {
			if (!net) return;
			render();
			renderSpark();
		});

		function sizeCanvas() {
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			const s = canvas.clientWidth;
			canvas.width = canvas.height = Math.round(s * dpr);
		}

		const toPx = (v, S) => ((v + RANGE) / (2 * RANGE)) * S;

		function render() {
			BG = isLight() ? [255, 255, 255] : [13, 13, 16];
			const S = canvas.width;
			for (let j = 0; j < G; j++) {
				for (let i = 0; i < G; i++) {
					const x = -RANGE + (2 * RANGE * (i + 0.5)) / G;
					const y = RANGE - (2 * RANGE * (j + 0.5)) / G;
					const p = forward(x, y);
					const t = Math.abs(p - 0.5) * 2 * 0.32;
					const C = p > 0.5 ? CA : CB;
					const k = (j * G + i) * 4;
					img.data[k] = BG[0] + (C[0] - BG[0]) * t;
					img.data[k + 1] = BG[1] + (C[1] - BG[1]) * t;
					img.data[k + 2] = BG[2] + (C[2] - BG[2]) * t;
					img.data[k + 3] = 255;
				}
			}
			octx.putImageData(img, 0, 0);
			ctx.imageSmoothingEnabled = true;
			ctx.drawImage(off, 0, 0, S, S);

			// axes
			ctx.strokeStyle = isLight() ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(S / 2, 0); ctx.lineTo(S / 2, S);
			ctx.moveTo(0, S / 2); ctx.lineTo(S, S / 2);
			ctx.stroke();

			const r = Math.max(3, S / 110);
			for (const [x, y, c] of data) {
				ctx.beginPath();
				ctx.arc(toPx(x, S), S - toPx(y, S), r, 0, Math.PI * 2);
				ctx.fillStyle = c ? 'rgb(255,122,89)' : 'rgb(79,179,255)';
				ctx.fill();
				ctx.lineWidth = Math.max(1, S / 400);
				ctx.strokeStyle = 'rgba(255,255,255,0.9)';
				ctx.stroke();
			}
		}

		function renderSpark() {
			const w = spark.width, h = spark.height;
			sctx.clearRect(0, 0, w, h);
			if (lossHist.length < 2) return;
			const max = Math.max(...lossHist, 0.01);
			sctx.beginPath();
			lossHist.forEach((v, i) => {
				const x = (i / (lossHist.length - 1)) * (w - 8) + 4;
				const y = h - 6 - (v / max) * (h - 12);
				i ? sctx.lineTo(x, y) : sctx.moveTo(x, y);
			});
			sctx.strokeStyle = isLight() ? '#c2410c' : '#ff5610';
			sctx.lineWidth = 2;
			sctx.stroke();
		}

		function updateStats() {
			const { loss, acc } = evaluate();
			el.epoch.textContent = epoch;
			el.loss.textContent = data.length ? loss.toFixed(3) : '—';
			el.acc.textContent = data.length ? Math.round(acc * 100) + '%' : '—';
			return loss;
		}

		function loop() {
			if (!running || !visible) return;
			const lr = LRS[el.lr.value - 1];
			for (let k = 0; k < 2; k++) trainEpoch(lr);
			const loss = updateStats();
			lossHist.push(loss);
			if (lossHist.length > 240) lossHist.shift();
			render();
			renderSpark();
			requestAnimationFrame(loop);
		}

		function setRunning(on) {
			running = on;
			el.train.textContent = on ? '❚❚ Pause' : '▶ Train';
			if (on) requestAnimationFrame(loop);
		}

		function resetNet() {
			const h = +el.hidden.value;
			net = makeNet(h);
			epoch = 0;
			lossHist = [];
			el.arch.textContent = `2 → ${h} → ${h} → 1 · tanh · sigmoid · BCE · Adam`;
			updateStats();
			render();
			renderSpark();
		}

		/* --- controls --- */
		$$('#pg-dataset button').forEach((b) =>
			b.addEventListener('click', () => {
				$$('#pg-dataset button').forEach((x) => x.classList.toggle('on', x === b));
				dataset = b.dataset.ds;
				data = makeData(dataset);
				resetNet();
			})
		);
		$$('#pg-paint button').forEach((b) =>
			b.addEventListener('click', () => {
				$$('#pg-paint button').forEach((x) => x.classList.toggle('on', x === b));
				paintCls = +b.dataset.cls;
			})
		);
		el.hidden.addEventListener('input', () => {
			el.hiddenVal.textContent = el.hidden.value;
			resetNet();
		});
		el.lr.addEventListener('input', () => (el.lrVal.textContent = LRS[el.lr.value - 1]));
		el.train.addEventListener('click', () => setRunning(!running));
		el.reset.addEventListener('click', resetNet);

		canvas.addEventListener('click', (e) => {
			const r = canvas.getBoundingClientRect();
			const x = ((e.clientX - r.left) / r.width) * 2 * RANGE - RANGE;
			const y = RANGE - ((e.clientY - r.top) / r.height) * 2 * RANGE;
			data.push([x, y, paintCls]);
			updateStats();
			render();
		});

		window.addEventListener('resize', () => {
			sizeCanvas();
			render();
		});

		/* --- init --- */
		el.lrVal.textContent = LRS[el.lr.value - 1];
		el.hiddenVal.textContent = el.hidden.value;
		sizeCanvas();
		data = makeData(dataset);
		resetNet();

		let autoStarted = false;
		new IntersectionObserver(
			(entries) => {
				visible = entries[0].isIntersecting;
				if (visible) {
					if (!autoStarted && !reduceMotion) {
						autoStarted = true;
						setRunning(true);
					} else if (running) requestAnimationFrame(loop);
				}
			},
			{ threshold: 0.2 }
		).observe(canvas);
	})();

	/* =========================================================
	   ASK MY AI — TF-IDF retrieval over a portfolio knowledge base
	   ========================================================= */
	(function askAI() {
		const panel = $('#ai-panel');
		const log = $('#ai-log');
		const form = $('#ai-form');
		const input = $('#ai-q');
		const suggest = $('#ai-suggest');
		const fab = $('.ai-fab');
		if (!panel) return;

		const KB = [
			{
				id: 'intro', title: 'About Naman',
				keys: 'who are you about naman naitik introduce yourself background summary bio tell me',
				a: "I'm Naman Naitik — an AI/ML engineer and full-stack developer based in India. I started out shipping production web apps for clients in 2023 and now focus on the intelligent layer: LLM agents with guardrails, retrieval (RAG) pipelines and applied ML, plus the fast web apps around them.",
			},
			{
				id: 'oscar', title: 'Oscar',
				keys: 'oscar meeting meetings agent assistant zoom teams google meet discord minutes transcript flagship best project show up without showing up',
				a: "Oscar is my flagship project — an AI agent that attends your online meetings when you can't. Before the call you give it your agenda, updates and limits (e.g. “never agree to change a deadline”). It joins Google Meet, Zoom or Teams, introduces itself as an AI assistant, answers from your notes, gives your update, and pings you on Discord with Approve / Reject / Reply when something needs your sign-off. Afterwards you get minutes, a personal summary, the full transcript and a draft follow-up email. <a href=\"https://oscar.eastasia.cloudapp.azure.com\" target=\"_blank\" rel=\"noopener\">Visit Oscar ↗</a>",
			},
			{
				id: 'mocktopus', title: 'Mocktopus',
				keys: 'mocktopus chatbot personality persona llm chat bot',
				a: 'Mocktopus is an LLM chatbot with switchable personalities — prompt-engineered personas on a React + Node.js stack. <a href="https://mocktopus-pearl.vercel.app/" target="_blank" rel="noopener">Try it ↗</a>',
			},
			{
				id: 'buildmycv', title: 'BuildMyCV',
				keys: 'buildmycv resume cv builder ats score keyword job matching nlp',
				a: 'BuildMyCV is an AI resume builder with a live ATS compatibility score, keyword-match analysis against job titles, and job matching. Built with Next.js and Firebase. <a href="https://studio--buildmycv-x7de6.us-central1.hosted.app/" target="_blank" rel="noopener">Open it ↗</a>',
			},
			{
				id: 'datalens', title: 'DataLens',
				keys: 'datalens data analytics dashboard visualization charts d3',
				a: 'DataLens is an analytics workspace for exploring data and building dashboards, built with React and D3.js. <a href="https://datalens-nine.vercel.app/" target="_blank" rel="noopener">Open it ↗</a>',
			},
			{
				id: 'others', title: 'Other projects',
				keys: 'projects other tripwripp travel booking homify household services smart park parking iot flutter android',
				a: 'Beyond the AI work: <b>TripWripp</b> (travel booking platform), <b>Homify</b> (household service management, Flutter + Firebase) and <b>Smart Park</b> (IoT parking management). All are linked in the <a href="#work">projects section</a>.',
			},
			{
				id: 'clients', title: 'Client work',
				keys: 'client clients customers orthosaathi orthosaarthi kashipatent arp electric production websites testimonials',
				a: "I've shipped production builds for clients including <b>OrthoSaathi</b> (patient–doctor orthopaedic platform), <b>KashiPatent</b> (patent management) and <b>ARP Electric</b> (B2B industrial e-commerce). You can see them running and read client testimonials in the <a href=\"#clients\">client work section</a>.",
			},
			{
				id: 'ml', title: 'AI/ML skills',
				keys: 'ai ml machine learning deep learning skills pytorch tensorflow scikit sklearn models llm rag agents nlp data science python',
				a: 'On the AI/ML side I work with Python, PyTorch, TensorFlow and scikit-learn, and build LLM agents, RAG pipelines, prompt designs and human-in-the-loop approval flows. I evaluate models with accuracy, precision and recall and iterate on training to reduce errors.',
			},
			{
				id: 'web', title: 'Tech stack',
				keys: 'stack tech technologies frontend backend full stack web react next nextjs node typescript javascript mongodb postgresql database cloud azure aws docker vercel firebase',
				a: 'My product stack: TypeScript, React, Next.js and Node.js on the web; MongoDB and PostgreSQL for data; Azure, AWS, Vercel, Firebase, Render and Docker for deployment with CI/CD. I also build mobile apps with Flutter and Kotlin.',
			},
			{
				id: 'outlier', title: 'Experience · Outlier',
				keys: 'experience outlier ai training evaluation work history job jobs worked career employment where companies',
				a: 'From Mar to May 2025 I did freelance AI training at Outlier (code quality and debugging focus): evaluating model output on accuracy, precision and recall, running training iterations, and testing use cases across generative AI models with TensorFlow, scikit-learn and PyTorch.',
			},
			{
				id: 'freelance', title: 'Experience · Freelance & Greetree',
				keys: 'experience freelance freelancer full stack developer greetree cofounder co-founder work history years worked career employment where companies',
				a: "Since March 2023 I've been a freelance full-stack developer, building and deploying production apps with SSR, secure REST APIs and CI/CD. Since August 2023 I'm also co-founder at Greetree, leading creative direction and brand strategy.",
			},
			{
				id: 'contact', title: 'Contact & availability',
				keys: 'contact hire hiring email reach available availability open freelance role job collaborate talk connect linkedin github',
				a: "I'm open to AI/ML roles, freelance builds and collaborations. Email <a href=\"mailto:kumarnaitik7970@gmail.com\">kumarnaitik7970@gmail.com</a>, find me on <a href=\"https://linkedin.com/in/namannaitik34\" target=\"_blank\" rel=\"noopener\">LinkedIn</a> / <a href=\"https://github.com/namannaitik34\" target=\"_blank\" rel=\"noopener\">GitHub</a>, hire me on <a href=\"https://www.upwork.com/freelancers/~014d452819a80cc1ec\" target=\"_blank\" rel=\"noopener\">Upwork</a>, or use the <a href=\"#contact\">contact form</a>.",
			},
			{
				id: 'resume', title: 'Resume',
				keys: 'resume cv download pdf',
				a: 'You can view my <a href="resume.html" target="_blank">online resume</a> or <a href="https://drive.google.com/file/d/1goVhfGb--sym1_tHUAvxi9QstAC3y-ej/view?usp=sharing" target="_blank" rel="noopener">download the CV</a>.',
			},
			{
				id: 'how', title: 'How this assistant works',
				keys: 'how does this work works chatbot assistant you built rag retrieval tfidf tf-idf gpt api model playground neural network site website answer answers this-chatbot',
				a: "I'm a small retrieval system that runs entirely in your browser — no API calls. Your question is tokenised and turned into a TF-IDF vector, compared with cosine similarity against a knowledge base about Naman, and the best-matching passage is returned (the chips below each answer show the retrieved sources and their scores). The <a href=\"#playground\">playground</a> above is also hand-written: a neural network trained live with backprop and Adam.",
			},
		];

		const STOP = new Set('a an the is are was were be been do does did i me my you your yo he she it its we they them of to in on for with at by from and or but if so what which who whom how when where why can could would should will about tell show give please any some this that these those has have had there here just also more much very like into than then'.split(' '));
		const stem = (w) => w.replace(/(ing|ed|es|s)$/,'').replace(/[^a-z0-9]/g, '');
		const tok = (s) =>
			s.toLowerCase().replace(/<[^>]+>/g, ' ').split(/[^a-z0-9+#.-]+/)
				.map((w) => w.replace(/^[.-]+|[.-]+$/g, ''))
				.filter((w) => w && !STOP.has(w))
				.map(stem)
				.filter((w) => w.length > 1);

		// build TF-IDF (keys weighted ×3 so intent words dominate)
		const docsTokens = KB.map((d) => {
			const k = tok(d.keys + ' ' + d.title);
			return [...k, ...k, ...k, ...tok(d.a)];
		});
		const df = new Map();
		docsTokens.forEach((t) => new Set(t).forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
		const N = KB.length;
		const idf = (w) => Math.log((N + 1) / ((df.get(w) || 0) + 1)) + 1;
		const vec = (tokens) => {
			const tf = new Map();
			tokens.forEach((w) => tf.set(w, (tf.get(w) || 0) + 1));
			const v = new Map();
			let norm = 0;
			tf.forEach((c, w) => {
				const x = (1 + Math.log(c)) * idf(w);
				v.set(w, x);
				norm += x * x;
			});
			norm = Math.sqrt(norm) || 1;
			v.forEach((x, w) => v.set(w, x / norm));
			return v;
		};
		const docVecs = docsTokens.map(vec);
		const cos = (a, b) => {
			let s = 0;
			a.forEach((x, w) => { if (b.has(w)) s += x * b.get(w); });
			return s;
		};

		function retrieve(q) {
			const qt = tok(q);
			if (!qt.length) return [];
			const qv = vec(qt);
			return docVecs
				.map((dv, i) => ({ doc: KB[i], score: cos(qv, dv) }))
				.sort((a, b) => b.score - a.score)
				.slice(0, 3);
		}

		function addMsg(kind, html) {
			const m = document.createElement('div');
			m.className = 'ai-msg ' + kind;
			m.innerHTML = html;
			log.appendChild(m);
			log.scrollTop = log.scrollHeight;
			return m;
		}

		const escape = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

		async function answer(q) {
			addMsg('user', escape(q));
			const m = addMsg('bot', '<span class="typing"><span class="bubble" style="background:none;border:0;padding:0"><i></i><i></i><i></i></span></span>');
			await sleep(reduceMotion ? 0 : 450);

			let html, hits = [];
			if (/^\s*(hi|hey|hello|yo|hola|namaste|sup)\b/i.test(q) && q.trim().split(/\s+/).length <= 3) {
				html = "Hey! 👋 I'm Naman's portfolio assistant. Ask me about his AI projects (like Oscar), skills, experience, or how to get in touch.";
			} else {
				// questions about the assistant itself shouldn't match the Mocktopus chatbot
				const selfQ = /(this|you|your).*(chat ?bot|assistant|bot|ai).*work|how (do|does) (you|this).*work|are you (an? )?(ai|bot|gpt|llm)/i.test(q);
				hits = selfQ ? [{ doc: KB.find((d) => d.id === 'how'), score: 1 }] : retrieve(q);
				if (!hits.length || hits[0].score < 0.07) {
					html = "I couldn't find that in what I know about Naman. Try asking about <b>Oscar</b>, his <b>AI/ML skills</b>, <b>experience</b>, or <b>how to contact him</b>.";
					hits = [];
				} else {
					html = hits[0].doc.a;
				}
			}

			// stream plain text, then swap in the linked HTML
			const tmp = document.createElement('div');
			tmp.innerHTML = html;
			const plain = tmp.textContent;
			if (!reduceMotion) {
				const words = plain.split(' ');
				for (let i = 1; i <= words.length; i += 2) {
					m.textContent = words.slice(0, i).join(' ');
					log.scrollTop = log.scrollHeight;
					await sleep(18);
				}
			}
			m.innerHTML = html;
			if (hits.length) {
				const src = hits
					.filter((h) => h.score > 0.05)
					.map((h) => `<span>${h.doc.title} · ${h.score.toFixed(2)}</span>`)
					.join('');
				m.insertAdjacentHTML('beforeend', `<div class="ai-sources" title="Retrieved passages and cosine similarity">${src}</div>`);
			}
			log.scrollTop = log.scrollHeight;
		}

		const SUGGESTIONS = ['What is Oscar?', 'What are your AI/ML skills?', 'How does this chatbot work?', 'Experience?', 'How can I hire you?'];
		SUGGESTIONS.forEach((s) => {
			const b = document.createElement('button');
			b.type = 'button';
			b.textContent = s;
			b.addEventListener('click', () => answer(s));
			suggest.appendChild(b);
		});

		let greeted = false;
		function open() {
			panel.hidden = false;
			fab.classList.add('hide');
			if (!greeted) {
				greeted = true;
				addMsg('bot', "Hi! I'm a retrieval assistant trained on Naman's portfolio. Ask me anything about his work — or tap a suggestion below.");
			}
			setTimeout(() => input.focus(), 50);
		}
		function close() {
			panel.hidden = true;
			fab.classList.remove('hide');
		}

		$$('.ask-ai-trigger').forEach((b) => b.addEventListener('click', open));
		$('.ai-close', panel).addEventListener('click', close);
		document.addEventListener('keydown', (e) => {
			if (e.key === 'Escape' && !panel.hidden) close();
		});
		form.addEventListener('submit', (e) => {
			e.preventDefault();
			const q = input.value.trim();
			if (!q) return;
			input.value = '';
			answer(q);
		});
	})();
})();
