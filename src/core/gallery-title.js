import { GALLERY_TITLE_MODES } from './constants.js';

function normalizeGalleryTitleMode(value) {
	if (typeof value === 'string') {
		return GALLERY_TITLE_MODES.indexOf(value) >= 0 ? value : 'default';
	}
	if (value && typeof value === 'object') {
		var raw = value['gallery-title'];
		return GALLERY_TITLE_MODES.indexOf(raw) >= 0 ? raw : 'default';
	}
	return 'default';
}

function getGalleryDisplayTitle(item, settingOrMode) {
	var mode = normalizeGalleryTitleMode(settingOrMode);
	var source = item && typeof item === 'object' ? item : {};
	var title = source.title == null ? '' : String(source.title);
	var subtitle = source.subtitle == null ? '' : String(source.subtitle);
	if (mode === 'japanese' && subtitle.trim()) return subtitle.trim();
	return title;
}

export {
	normalizeGalleryTitleMode,
	getGalleryDisplayTitle
};
