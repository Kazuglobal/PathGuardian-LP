/**
 *
 * page-spotlight.js
 *
 *
 */
(() => {


	/**
	 *
	 *
	 * Variable
	 *
	 *
	 */
	/**************************************************************
	 * global
	**************************************************************/
	const root = document.body.dataset.root;
	// const mqUpLg = getComputedStyle(document.documentElement).getPropertyValue('--mqUp-lg');







	/**
	 *
	 *
	 * .spotlight-kv
	 *
	 *
	 */
	/**************************************************************
	 * SpotlightKvScrollLink
	**************************************************************/
	class SpotlightKvScrollLink {
		constructor(rootSelector, options){
			const defaults = {
				topOffset   : 0,
				showAfter   : 300,
				activeClass : 'is-active',
				shownClass  : 'is-shown',
				defaultIndex: 0,
			};
			this.options = Object.assign({}, defaults, options || {});

			this.root = document.querySelector(rootSelector);
			if (!this.root) return;

			this.items = [];
			this.currentIndex = this.options.defaultIndex;
			this._ticking = false;
			this._resizeTimer = null;

			this.collect();
			this.updatePositions();
			this.applyActive(this.currentIndex);
			this.update();
			this.bindEvents();
		}

		resolveOption(key){
			const v = this.options[key];
			if (typeof v === 'function') return v();
			return v;
		}

		isVisible(el){
			const style = window.getComputedStyle(el);
			if (style.display === 'none' || style.visibility === 'hidden') return false;
			const rect = el.getBoundingClientRect();
			if (rect.width === 0 && rect.height === 0) return false;
			return true;
		}

		collect(){
			const areasAll  = this.root.querySelectorAll('.spotlight-kv__area');
			const slidesAll = this.root.querySelectorAll('.spotlight-kv__sticky__inner figure li');

			this.areas = [];
			for (let i = 0; i < areasAll.length; i++){
				if (this.isVisible(areasAll[i])) this.areas.push(areasAll[i]);
			}

			this.slides = [];
			for (let i = 0; i < slidesAll.length; i++){
				if (this.isVisible(slidesAll[i])) this.slides.push(slidesAll[i]);
			}

			this.items = [];
			for (let i = 0; i < this.areas.length; i++){
				this.items[i] = {
					area : this.areas[i],
					txt  : this.areas[i].querySelector('.spotlight-kv__area__txt') || null,
					catch: this.areas[i].querySelector('.spotlight-kv__area__catch') || null,
					start: 0,
				};
			}

			if (this.currentIndex >= this.items.length) this.currentIndex = this.options.defaultIndex;
		}

		refresh(){
			this.collect();
			this.updatePositions();
			this.applyActive(this.currentIndex);
			this.update();
		}

		bindEvents(){
			const _this = this;

			window.addEventListener('scroll', function(){
				if (_this._ticking) return;
				_this._ticking = true;

				window.requestAnimationFrame(function(){
					_this.update();
					_this._ticking = false;
				});
			}, { passive: true });

			window.addEventListener('resize', function(){
				clearTimeout(_this._resizeTimer);
				_this._resizeTimer = setTimeout(function(){
					_this.refresh();
				}, 150);
			});

			window.addEventListener('load', function(){
				_this.refresh();
			});
		}

		updatePositions(){
			const scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;

			for (let i = 0; i < this.items.length; i++){
				const rect = this.items[i].area.getBoundingClientRect();
				this.items[i].start = rect.top + scrollY;
			}
		}

		applyActive(index){
			for (let i = 0; i < this.slides.length; i++){
				this.slides[i].classList.remove(this.options.activeClass);
			}
			if (index >= 0 && index < this.slides.length){
				this.slides[index].classList.add(this.options.activeClass);
			}
		}

		update(){
			const y = window.pageYOffset || document.documentElement.scrollTop || 0;

			const topOffset = this.resolveOption('topOffset');
			const showAfter = this.resolveOption('showAfter');

			const topLine = y + topOffset;

			let index = -1;
			for (let i = this.items.length - 1; i >= 0; i--){
				if (topLine >= this.items[i].start){
					index = i;
					break;
				}
			}

			if (index < 0) index = this.options.defaultIndex;

			if (index !== this.currentIndex){
				this.currentIndex = index;
				this.applyActive(index);
			}

			for (let i = 0; i < this.items.length; i++){
				if (!this.items[i].txt) continue;

				const shouldShow = (topLine >= (this.items[i].start + showAfter));
				if (shouldShow){
					this.items[i].txt.classList.add(this.options.shownClass);
				} else {
					this.items[i].txt.classList.remove(this.options.shownClass);
				}
			}
		}
	}

	new SpotlightKvScrollLink('.spotlight-kv__main', {
		defaultIndex: 0,
		showAfter: function(){
			return window.matchMedia('(max-width: 767px)').matches ? 180 : 300;
		},
		topOffset: function(){
			const header = document.querySelector('.l-header');
			return header ? header.offsetHeight : 0;
		},
	});






	/**
	 *
	 *
	 * .spotlight-setlist
	 *
	 *
	 */
	/**************************************************************
	 * cursor
	**************************************************************/
	new cursor({
		cursorClass   : ['js-cursor'],
		firstClass    : ['js-cursor__setlist'],
		firstSpeed    : 0.15,
		firstInnerHTML: `
			<img src="`+ root + `assets/img/spotlight/setlist_1_hover.webp" alt="">
			<img src="`+ root + `assets/img/spotlight/setlist_2_hover.webp" alt="">
			<img src="`+ root + `assets/img/spotlight/setlist_3_hover.webp" alt="">
			<img src="`+ root + `assets/img/spotlight/setlist_4_hover.webp" alt="">
			<img src="`+ root + `assets/img/spotlight/setlist_5_hover.webp" alt="">
			<img src="`+ root + `assets/img/spotlight/setlist_6_hover.webp" alt="">
			<img src="`+ root + `assets/img/spotlight/setlist_7_hover.webp" alt="">
			<img src="`+ root + `assets/img/spotlight/setlist_8_hover.webp" alt="">
			<img src="`+ root + `assets/img/spotlight/setlist_9_hover.webp" alt="">
			<img src="`+ root + `assets/img/spotlight/setlist_10_hover.webp" alt="">
			<img src="`+ root + `assets/img/spotlight/setlist_11_hover.webp" alt="">
		`,
		addStyle      : true,
		zindexBase    : 2147483648, // 最大値 + 1
		position      : '.l-wrapper',
		hovers :[
			['.spotlight-setlist__cell:nth-of-type(1) button','is-view-1'],
			['.spotlight-setlist__cell:nth-of-type(2) button','is-view-2'],
			['.spotlight-setlist__cell:nth-of-type(3) button','is-view-3'],
			['.spotlight-setlist__cell:nth-of-type(4) button','is-view-4'],
			['.spotlight-setlist__cell:nth-of-type(5) button','is-view-5'],
			['.spotlight-setlist__cell:nth-of-type(6) button','is-view-6'],
			['.spotlight-setlist__cell:nth-of-type(7) button','is-view-7'],
			['.spotlight-setlist__cell:nth-of-type(8) button','is-view-8'],
			['.spotlight-setlist__cell:nth-of-type(9) button','is-view-9'],
			['.spotlight-setlist__cell:nth-of-type(10) button','is-view-10'],
			['.spotlight-setlist__cell:nth-of-type(11) button','is-view-11'],
		],
	});






	/**
	 *
	 *
	 * .spotlight-mc
	 *
	 *
	 */
	/**************************************************************
	 * cssVariable
	**************************************************************/
	new cssVariable('.spotlight-mc__txt',{
		thisHeight              : true,
		thisHeightVarName       : '--height',
		thisHeightUnit          : 'px',
		thisHeightTargetSelector: '.c-txts',
		thisHeightDelay         : 0,
		thisHeightEvent         : null,
	});







})();
