/**
 *
 * page-home.js
 *
 *
 */
(() => {

	/**
	 *
	 *
	 * .home-kv
	 *
	 *
	 */
	/**************************************************************
	 * cardSwiper
	**************************************************************/
	new intervalChange('.home-kv__slider', {
		sliderSelector: '.home-kv__slider__content',
		autoplay      : true,
		immedStart    : false,
		intervalSpeed : 5000,
		startDelay    : 0,
		put           : true,
		dots          : false,
		zIndex        : true,
		navigation    : false,
		addData       : false,
		counter       : false,
	});

















	/**
	 *
	 *
	 * .home-people
	 *
	 *
	 */
	/**************************************************************
	 * cardSwiper
	**************************************************************/
	window.addEventListener('load',() => {
		swiper = new Swiper('.home-people__carousel', {
			loop               : true,
			speed              : 700,
			slidesPerView      : 'auto',
			centeredSlides     : true,
			effect             : 'creative',
			watchSlidesProgress: true,
			creativeEffect : {
				limitProgress     : 4,
				progressMultiplier: 1,
				prev : {
					translate: ['-57.5rem', '-8.2rem', 0],
					rotate   : [0, 0, 14],
				},
				next : {
					translate: ['57.5rem', '-8.2rem', 0],
					rotate   : [0, 0, -14],
				},
			},
			pagination: {
				el               : ".home-people__dots",
				type             : 'bullets',
				bulletElement    : 'button',
				clickable        : true,
				modifierClass    : '',
				bulletClass      : '-bullets',
				bulletActiveClass: 'is-active',
				clickableClass   : '-clickable',
				horizontalClass  : '-horizontal',
				verticalClass    : '-vertical',
				renderBullet: function(index, className){
					const number = index + 1;

					return '<li class="' + className + '">' +
						 '<button type="button">'+ number +'</button>' +
						'</li>';
				}
			},
			navigation: {
				prevEl       : ".home-people__arrow button:nth-of-type(1)",
				nextEl       : ".home-people__arrow button:nth-of-type(2)",
				disabledClass: 'is-disabled',
				disabledClass          : 'is-disabled',
				hiddenClass            : 'is-hidden',
				lockClass              : 'is-look',
				navigationDisabledClass: 'is-nav-disabled',
			},
			on: {
				slideChangeTransitionEnd: function( swiper ){
					if ( swiper.slides[swiper.activeIndex].classList.contains('swiper-slide-duplicate') ){
						swiper.loopFix();
					}
				}
			}
		});
	})






})();
