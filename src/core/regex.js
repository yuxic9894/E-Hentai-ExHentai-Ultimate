var ehDownloadRegex = {
	imageURL: [
		/<a href="(\S+?\/fullimg(?:\.php\?|\/)\S+?)"/,
		/<img id="img" src="(\S+?)"/,
		/<\/(?:script|iframe)><a[\s\S]+?><img src="(\S+?)"/ // Sometimes preview image may not have id="img"
	],
	nl: /return nl\('([\d\w-]+)'\)/,
	fileName: /g\/l.png"\s?\/><\/a><\/div><div>([\s\S]+?) :: /,
	imageInfo: /g\/l\.png"\s?\/><\/a><\/div><div>([\s\S]+?)<\/div>/,
	resFileName: /filename=['"]?([\s\S]+?)['"]?$/m,
	dangerChars: /[:"*?|<>\/\\\n]/g,
	pagesRange: /^(!?\d*(-\d*(\/\d+)?)?\s*,\s*)*!?\d*(-\d*(\/\d+)?)?$/,
	pagesURL: /(?:<a href=").+?(?=")/gi,
	mpvKey: /var imagelist\s*=\s*(\[.+?\]);/,
	imageLimits: /You are currently at\s+(?:<[^>]+>)?([\d,]+)(?:<\/[^>]+>)?\s+towards\s+(?:your\s+)?(?:account\s+)?(?:a\s+)?limit of\s+(?:<[^>]+>)?([\d,]+)(?:<\/[^>]+>)?/i,
	pagesLength: /<table class="ptt".+>(\d+)<\/a>.+?<\/table>/,
	IPBanExpires: /The ban expires in \d+ (?:hours?|minutes?|seconds?)(?:(?:,| and)\s*\d+ (?:hours?|minutes?|seconds?))*/,
	donatorPower: /<td>Donations<\/td><td.*>([+-]?[\d\.]+)<\/td>/,
	postedTime: /<td.*?>Posted:<\/td><td.*?>(.*?)<\/td>/,
	slashOnly: /^[\\/]*$/,
	originalImagePattern: /\/fullimg(?:\.php\?|\/)/,
	imageUrlParse: {
		// /h/f867d249d46a297334a8b1afb54d81653bf130b6-107516-1017-1430-wbp/keystamp=1751874600-6639b6b877;fileindex=191805969;xres=org/000.webp
		// /om/186543244/5b344bde0f91be5d1863bbc5678efad62def7d2f-3194545-1756-2479-jpg/x/0/o2kdsmedq42cpx1pd8c/001.jpg
		// /om/191807275/82e263d92cf4b4773b35f5dc62ea8ae0c0942c66-1603232-1200-1600-png/0134c7a0b0defdd71818700e0e7556c01e610fa2-165032-1200-1600-wbp/1280/vctr3olsxn93i81pebm/33_a1.webp
		signature: /(\w{40})-(\d+)-(\d+)-(\d+)-(\w+)/,
		h: /\/h\/(.+?)\/(.+?)\/(.+$)/,
		om: /\/om\/(\d+?)\/(.+?)\/(.+?)\/(\d+)\/.+?\/(.+$)/,
	},
	pageUrlParse: /\/s\/(\w+)\/(\d+)-(\d+)/,
};

export { ehDownloadRegex };
