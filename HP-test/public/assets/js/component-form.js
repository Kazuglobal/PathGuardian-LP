/**
 *
 * component-form.js
 *
 *
 */
(() => {

	/**************************************************************
	 * baseOptions
	**************************************************************/
	const easingFuncs = new getEasing({
		easing: 'easeInOutQuint',
	});

	const baseOptions = {
		controlClass: 'p-form__control',
		button      : '.p-form__button',
		submit      : '.p-form__submit a',
		check       : '.p-form__check a',

		linkageRequired: null,
		requiredStatus : false,

		stepFunctions      : null,
		agree              : '[name="f_policy"]',
		emailCheck         : true,
		emailCheckRegex    : /^[a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/,
		emailConfirm       : false,
		telCheck           : true,
		telCheckRegex      : /^[0-9]+$/,
		yubinBango         : false,
		textareaPlaceholder: false,

		animation          : true,
		animationSpeed     : 800,
		animationDifference: [150],
		animationEasing    : easingFuncs,

		errorTextClass       : ['p-form__error'],
		errorTextEmailCheck  : '正しい形式で入力してください。',
		errorTextEmailConfirm: '確認用のメールアドレスが一致していません。',
		errorTextTelCheck    : '正しい形式で入力してください。',
		errorTextRequired    : '必須項目です。',

		errorClass   : 'is-error',
		disabledClass: 'is-disabled',
		doneClass    : 'is-done',
	}



	/**************************************************************
	 * p-form--contact
	**************************************************************/
	new contactForm('.p-form--contact',{
		...baseOptions,
		required: [
			'[name="f_name"],[name="f_mail"],[name="f_message"]',
		],
	});








})();
