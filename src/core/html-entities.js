var HTML_ENTITIES = {
	"euro":"€","nbsp":" ","quot":"\"","amp":"&","lt":"<","gt":">","iexcl":"¡","cent":"¢","pound":"£","curren":"¤","yen":"¥","brvbar":"¦","sect":"§","uml":"¨","copy":"©","ordf":"ª","not":"¬","shy":"","reg":"®","macr":"¯","deg":"°","plusmn":"±","sup2":"²","sup3":"³","acute":"´","micro":"µ","para":"¶","middot":"·","cedil":"¸","sup1":"¹","ordm":"º","raquo":"»","frac14":"¼","frac12":"½","frac34":"¾","iquest":"¿","agrave":"à","aacute":"á","acirc":"â","atilde":"ã","auml":"ä","aring":"å","aelig":"æ","ccedil":"ç","egrave":"è","eacute":"é","ecirc":"ê","euml":"ë","igrave":"ì","iacute":"í","icirc":"î","iuml":"ï","eth":"ð","ntilde":"ñ","ograve":"ò","oacute":"ó","ocirc":"ô","otilde":"õ","ouml":"ö","times":"×","oslash":"ø","ugrave":"ù","uacute":"ú","ucirc":"û","uuml":"ü","yacute":"ý","thorn":"þ","szlig":"ß","divide":"÷"
};
var replaceHTMLEntites = function(str) {
	var matchEntity = function(entity) {
		if (Object.prototype.hasOwnProperty.call(HTML_ENTITIES, entity)) return HTML_ENTITIES[entity];
		else if (/#\d+/.test(entity)) {
			var charCode = entity.match(/#(\d+)/)[1] - 0;
			return charCode <= 0x10FFFF ? String.fromCodePoint(charCode) : '&' + entity + ';';
		}
		else if (/#[xX][0-9a-f]+/.test(entity)) {
			charCode = parseInt(entity.match(/#[xX]([0-9a-f]+)/)[1], 16);
			return charCode <= 0x10FFFF ? String.fromCodePoint(charCode) : '&' + entity + ';';
		}
		else return '&' + entity + ';';
	};
	var result = (str || '').replace(/&(#[xX]?[0-9a-fA-F]+|[a-zA-Z]+);/g, function(match, entity) {
		return matchEntity(entity.toLowerCase());
	});
	return result;
};
function escapeHTML(str) {
	return String(str == null ? '' : str)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

export { replaceHTMLEntites, escapeHTML };
