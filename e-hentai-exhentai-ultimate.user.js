// ==UserScript==
// @name         E-Hentai / ExHentai Ultimate
// @name:zh-CN   E-Hentai / ExHentai Ultimate
// @namespace    https://github.com/yuxic9894/e-hentai-exhentai-ultimate
// @homepageURL  https://github.com/yuxic9894/e-hentai-exhentai-ultimate
// @supportURL   https://github.com/yuxic9894/e-hentai-exhentai-ultimate/issues
// @version      2.0.41
// @icon         https://e-hentai.org/favicon.ico
// @updateURL    https://raw.githubusercontent.com/yuxic9894/e-hentai-exhentai-ultimate/main/e-hentai-exhentai-ultimate.user.js
// @downloadURL  https://raw.githubusercontent.com/yuxic9894/e-hentai-exhentai-ultimate/main/e-hentai-exhentai-ultimate.user.js
// @description  All-in-one enhancement suite for E-Hentai and ExHentai: manga reader, image manager and smart download manager.
// @description:zh-CN  E-Hentai / ExHentai 一站式增强套件：漫画阅读器、图片管理与智能下载管理。
// @compatible   safari
// @author       yuxic9894
// @license      GPL-3.0
// @include      http://exhentai.org/*
// @include      http://e-hentai.org/*
// @include      http://g.e-hentai.org/*
// @include      http://r.e-hentai.org/*
// @include      http://exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion/*
// @include      https://exhentai.org/*
// @include      https://e-hentai.org/*
// @include      https://g.e-hentai.org/*
// @include      https://r.e-hentai.org/*
// @connect      e-hentai.org
// @connect      *.e-hentai.org
// @connect      exhentai.org
// @connect      *.exhentai.org
// @connect      hath.network
// @connect      *.hath.network
// @connect      exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        GM_info
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.xmlHttpRequest
// @grant        GM.info
// ==/UserScript==

// Based on E-Hentai Downloader by 864907600cc (https://github.com/ccloli/E-Hentai-Downloader), licensed under GPL-3.0.
// Modified by yuxic9894 (https://github.com/yuxic9894/e-hentai-exhentai-ultimate): Chinese localization / i18n, Safari compatibility, streaming save, security fixes and modular refactor.

// This script uses JSZip.

"use strict";
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var __commonJS = (cb, mod) => function __require2() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // node_modules/jszip/dist/jszip.js
  var require_jszip = __commonJS({
    "node_modules/jszip/dist/jszip.js"(exports, module) {
      /*!
      
      JSZip v3.10.2 - A JavaScript class for generating and reading zip files
      <http://stuartk.com/jszip>
      
      (c) 2009-2016 Stuart Knightley <stuart [at] stuartk.com>
      Dual licenced under the MIT license or GPLv3. See https://raw.github.com/Stuk/jszip/main/LICENSE.markdown.
      
      JSZip uses the library pako released under the MIT license :
      https://github.com/nodeca/pako/blob/main/LICENSE
      */
      (function(f) {
        if (typeof exports === "object" && typeof module !== "undefined") {
          module.exports = f();
        } else if (typeof define === "function" && define.amd) {
          define([], f);
        } else {
          var g;
          if (typeof window !== "undefined") {
            g = window;
          } else if (typeof global !== "undefined") {
            g = global;
          } else if (typeof self !== "undefined") {
            g = self;
          } else {
            g = this;
          }
          g.JSZip = f();
        }
      })(function() {
        var define2, module2, exports2;
        return (function e(t2, n, r) {
          function s(o2, u) {
            if (!n[o2]) {
              if (!t2[o2]) {
                var a = typeof __require == "function" && __require;
                if (!u && a) return a(o2, true);
                if (i) return i(o2, true);
                var f = new Error("Cannot find module '" + o2 + "'");
                throw f.code = "MODULE_NOT_FOUND", f;
              }
              var l = n[o2] = { exports: {} };
              t2[o2][0].call(l.exports, function(e2) {
                var n2 = t2[o2][1][e2];
                return s(n2 ? n2 : e2);
              }, l, l.exports, e, t2, n, r);
            }
            return n[o2].exports;
          }
          var i = typeof __require == "function" && __require;
          for (var o = 0; o < r.length; o++) s(r[o]);
          return s;
        })({ 1: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("./utils");
          var support = require2("./support");
          var _keyStr = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
          exports3.encode = function(input) {
            var output = [];
            var chr1, chr2, chr3, enc1, enc2, enc3, enc4;
            var i = 0, len = input.length, remainingBytes = len;
            var isArray = utils.getTypeOf(input) !== "string";
            while (i < input.length) {
              remainingBytes = len - i;
              if (!isArray) {
                chr1 = input.charCodeAt(i++);
                chr2 = i < len ? input.charCodeAt(i++) : 0;
                chr3 = i < len ? input.charCodeAt(i++) : 0;
              } else {
                chr1 = input[i++];
                chr2 = i < len ? input[i++] : 0;
                chr3 = i < len ? input[i++] : 0;
              }
              enc1 = chr1 >> 2;
              enc2 = (chr1 & 3) << 4 | chr2 >> 4;
              enc3 = remainingBytes > 1 ? (chr2 & 15) << 2 | chr3 >> 6 : 64;
              enc4 = remainingBytes > 2 ? chr3 & 63 : 64;
              output.push(_keyStr.charAt(enc1) + _keyStr.charAt(enc2) + _keyStr.charAt(enc3) + _keyStr.charAt(enc4));
            }
            return output.join("");
          };
          exports3.decode = function(input) {
            var chr1, chr2, chr3;
            var enc1, enc2, enc3, enc4;
            var i = 0, resultIndex = 0;
            var dataUrlPrefix = "data:";
            if (input.substr(0, dataUrlPrefix.length) === dataUrlPrefix) {
              throw new Error("Invalid base64 input, it looks like a data url.");
            }
            input = input.replace(/[^A-Za-z0-9+/=]/g, "");
            var totalLength = input.length * 3 / 4;
            if (input.charAt(input.length - 1) === _keyStr.charAt(64)) {
              totalLength--;
            }
            if (input.charAt(input.length - 2) === _keyStr.charAt(64)) {
              totalLength--;
            }
            if (totalLength % 1 !== 0) {
              throw new Error("Invalid base64 input, bad content length.");
            }
            var output;
            if (support.uint8array) {
              output = new Uint8Array(totalLength | 0);
            } else {
              output = new Array(totalLength | 0);
            }
            while (i < input.length) {
              enc1 = _keyStr.indexOf(input.charAt(i++));
              enc2 = _keyStr.indexOf(input.charAt(i++));
              enc3 = _keyStr.indexOf(input.charAt(i++));
              enc4 = _keyStr.indexOf(input.charAt(i++));
              chr1 = enc1 << 2 | enc2 >> 4;
              chr2 = (enc2 & 15) << 4 | enc3 >> 2;
              chr3 = (enc3 & 3) << 6 | enc4;
              output[resultIndex++] = chr1;
              if (enc3 !== 64) {
                output[resultIndex++] = chr2;
              }
              if (enc4 !== 64) {
                output[resultIndex++] = chr3;
              }
            }
            return output;
          };
        }, { "./support": 30, "./utils": 32 }], 2: [function(require2, module3, exports3) {
          "use strict";
          var external = require2("./external");
          var DataWorker = require2("./stream/DataWorker");
          var Crc32Probe = require2("./stream/Crc32Probe");
          var DataLengthProbe = require2("./stream/DataLengthProbe");
          function CompressedObject(compressedSize, uncompressedSize, crc322, compression, data) {
            this.compressedSize = compressedSize;
            this.uncompressedSize = uncompressedSize;
            this.crc32 = crc322;
            this.compression = compression;
            this.compressedContent = data;
          }
          CompressedObject.prototype = {
            /**
             * Create a worker to get the uncompressed content.
             * @return {GenericWorker} the worker.
             */
            getContentWorker: function() {
              var worker = new DataWorker(external.Promise.resolve(this.compressedContent)).pipe(this.compression.uncompressWorker()).pipe(new DataLengthProbe("data_length"));
              var that = this;
              worker.on("end", function() {
                if (this.streamInfo["data_length"] !== that.uncompressedSize) {
                  throw new Error("Bug : uncompressed data size mismatch");
                }
              });
              return worker;
            },
            /**
             * Create a worker to get the compressed content.
             * @return {GenericWorker} the worker.
             */
            getCompressedWorker: function() {
              return new DataWorker(external.Promise.resolve(this.compressedContent)).withStreamInfo("compressedSize", this.compressedSize).withStreamInfo("uncompressedSize", this.uncompressedSize).withStreamInfo("crc32", this.crc32).withStreamInfo("compression", this.compression);
            }
          };
          CompressedObject.createWorkerFrom = function(uncompressedWorker, compression, compressionOptions) {
            return uncompressedWorker.pipe(new Crc32Probe()).pipe(new DataLengthProbe("uncompressedSize")).pipe(compression.compressWorker(compressionOptions)).pipe(new DataLengthProbe("compressedSize")).withStreamInfo("compression", compression);
          };
          module3.exports = CompressedObject;
        }, { "./external": 6, "./stream/Crc32Probe": 25, "./stream/DataLengthProbe": 26, "./stream/DataWorker": 27 }], 3: [function(require2, module3, exports3) {
          "use strict";
          var GenericWorker = require2("./stream/GenericWorker");
          exports3.STORE = {
            magic: "\0\0",
            compressWorker: function() {
              return new GenericWorker("STORE compression");
            },
            uncompressWorker: function() {
              return new GenericWorker("STORE decompression");
            }
          };
          exports3.DEFLATE = require2("./flate");
        }, { "./flate": 7, "./stream/GenericWorker": 28 }], 4: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("./utils");
          function makeTable() {
            var c, table = [];
            for (var n = 0; n < 256; n++) {
              c = n;
              for (var k = 0; k < 8; k++) {
                c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
              }
              table[n] = c;
            }
            return table;
          }
          var crcTable = makeTable();
          function crc322(crc, buf, len, pos) {
            var t2 = crcTable, end = pos + len;
            crc = crc ^ -1;
            for (var i = pos; i < end; i++) {
              crc = crc >>> 8 ^ t2[(crc ^ buf[i]) & 255];
            }
            return crc ^ -1;
          }
          function crc32str(crc, str, len, pos) {
            var t2 = crcTable, end = pos + len;
            crc = crc ^ -1;
            for (var i = pos; i < end; i++) {
              crc = crc >>> 8 ^ t2[(crc ^ str.charCodeAt(i)) & 255];
            }
            return crc ^ -1;
          }
          module3.exports = function crc32wrapper(input, crc) {
            if (typeof input === "undefined" || !input.length) {
              return 0;
            }
            var isArray = utils.getTypeOf(input) !== "string";
            if (isArray) {
              return crc322(crc | 0, input, input.length, 0);
            } else {
              return crc32str(crc | 0, input, input.length, 0);
            }
          };
        }, { "./utils": 32 }], 5: [function(require2, module3, exports3) {
          "use strict";
          exports3.base64 = false;
          exports3.binary = false;
          exports3.dir = false;
          exports3.createFolders = true;
          exports3.date = null;
          exports3.compression = null;
          exports3.compressionOptions = null;
          exports3.comment = null;
          exports3.unixPermissions = null;
          exports3.dosPermissions = null;
        }, {}], 6: [function(require2, module3, exports3) {
          "use strict";
          var ES6Promise = null;
          if (typeof Promise !== "undefined") {
            ES6Promise = Promise;
          } else {
            ES6Promise = require2("lie");
          }
          module3.exports = {
            Promise: ES6Promise
          };
        }, { "lie": 37 }], 7: [function(require2, module3, exports3) {
          "use strict";
          var USE_TYPEDARRAY = typeof Uint8Array !== "undefined" && typeof Uint16Array !== "undefined" && typeof Uint32Array !== "undefined";
          var pako = require2("pako");
          var utils = require2("./utils");
          var GenericWorker = require2("./stream/GenericWorker");
          var ARRAY_TYPE = USE_TYPEDARRAY ? "uint8array" : "array";
          exports3.magic = "\b\0";
          function FlateWorker(action, options) {
            GenericWorker.call(this, "FlateWorker/" + action);
            this._pako = null;
            this._pakoAction = action;
            this._pakoOptions = options;
            this.meta = {};
          }
          utils.inherits(FlateWorker, GenericWorker);
          FlateWorker.prototype.processChunk = function(chunk) {
            this.meta = chunk.meta;
            if (this._pako === null) {
              this._createPako();
            }
            this._pako.push(utils.transformTo(ARRAY_TYPE, chunk.data), false);
          };
          FlateWorker.prototype.flush = function() {
            GenericWorker.prototype.flush.call(this);
            if (this._pako === null) {
              this._createPako();
            }
            this._pako.push([], true);
          };
          FlateWorker.prototype.cleanUp = function() {
            GenericWorker.prototype.cleanUp.call(this);
            this._pako = null;
          };
          FlateWorker.prototype._createPako = function() {
            this._pako = new pako[this._pakoAction]({
              raw: true,
              level: this._pakoOptions.level || -1
              // default compression
            });
            var self2 = this;
            this._pako.onData = function(data) {
              self2.push({
                data,
                meta: self2.meta
              });
            };
          };
          exports3.compressWorker = function(compressionOptions) {
            return new FlateWorker("Deflate", compressionOptions);
          };
          exports3.uncompressWorker = function() {
            return new FlateWorker("Inflate", {});
          };
        }, { "./stream/GenericWorker": 28, "./utils": 32, "pako": 38 }], 8: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("../utils");
          var GenericWorker = require2("../stream/GenericWorker");
          var utf8 = require2("../utf8");
          var crc322 = require2("../crc32");
          var signature = require2("../signature");
          var decToHex = function(dec, bytes) {
            var hex = "", i;
            for (i = 0; i < bytes; i++) {
              hex += String.fromCharCode(dec & 255);
              dec = dec >>> 8;
            }
            return hex;
          };
          var generateUnixExternalFileAttr = function(unixPermissions, isDir) {
            var result = unixPermissions;
            if (!unixPermissions) {
              result = isDir ? 16893 : 33204;
            }
            return (result & 65535) << 16;
          };
          var generateDosExternalFileAttr = function(dosPermissions) {
            return (dosPermissions || 0) & 63;
          };
          var generateZipParts = function(streamInfo, streamedContent, streamingEnded, offset, platform, encodeFileName) {
            var file = streamInfo["file"], compression = streamInfo["compression"], useCustomEncoding = encodeFileName !== utf8.utf8encode, encodedFileName = utils.transformTo("string", encodeFileName(file.name)), utfEncodedFileName = utils.transformTo("string", utf8.utf8encode(file.name)), comment = file.comment, encodedComment = utils.transformTo("string", encodeFileName(comment)), utfEncodedComment = utils.transformTo("string", utf8.utf8encode(comment)), useUTF8ForFileName = utfEncodedFileName.length !== file.name.length, useUTF8ForComment = utfEncodedComment.length !== comment.length, dosTime, dosDate, extraFields = "", unicodePathExtraField = "", unicodeCommentExtraField = "", dir = file.dir, date = file.date;
            var dataInfo = {
              crc32: 0,
              compressedSize: 0,
              uncompressedSize: 0
            };
            if (!streamedContent || streamingEnded) {
              dataInfo.crc32 = streamInfo["crc32"];
              dataInfo.compressedSize = streamInfo["compressedSize"];
              dataInfo.uncompressedSize = streamInfo["uncompressedSize"];
            }
            var bitflag = 0;
            if (streamedContent) {
              bitflag |= 8;
            }
            if (!useCustomEncoding && (useUTF8ForFileName || useUTF8ForComment)) {
              bitflag |= 2048;
            }
            var extFileAttr = 0;
            var versionMadeBy = 0;
            if (dir) {
              extFileAttr |= 16;
            }
            if (platform === "UNIX") {
              versionMadeBy = 798;
              extFileAttr |= generateUnixExternalFileAttr(file.unixPermissions, dir);
            } else {
              versionMadeBy = 20;
              extFileAttr |= generateDosExternalFileAttr(file.dosPermissions, dir);
            }
            dosTime = date.getUTCHours();
            dosTime = dosTime << 6;
            dosTime = dosTime | date.getUTCMinutes();
            dosTime = dosTime << 5;
            dosTime = dosTime | date.getUTCSeconds() / 2;
            dosDate = date.getUTCFullYear() - 1980;
            dosDate = dosDate << 4;
            dosDate = dosDate | date.getUTCMonth() + 1;
            dosDate = dosDate << 5;
            dosDate = dosDate | date.getUTCDate();
            if (useUTF8ForFileName) {
              unicodePathExtraField = // Version
              decToHex(1, 1) + // NameCRC32
              decToHex(crc322(encodedFileName), 4) + // UnicodeName
              utfEncodedFileName;
              extraFields += // Info-ZIP Unicode Path Extra Field
              "up" + // size
              decToHex(unicodePathExtraField.length, 2) + // content
              unicodePathExtraField;
            }
            if (useUTF8ForComment) {
              unicodeCommentExtraField = // Version
              decToHex(1, 1) + // CommentCRC32
              decToHex(crc322(encodedComment), 4) + // UnicodeName
              utfEncodedComment;
              extraFields += // Info-ZIP Unicode Path Extra Field
              "uc" + // size
              decToHex(unicodeCommentExtraField.length, 2) + // content
              unicodeCommentExtraField;
            }
            var header = "";
            header += "\n\0";
            header += decToHex(bitflag, 2);
            header += compression.magic;
            header += decToHex(dosTime, 2);
            header += decToHex(dosDate, 2);
            header += decToHex(dataInfo.crc32, 4);
            header += decToHex(dataInfo.compressedSize, 4);
            header += decToHex(dataInfo.uncompressedSize, 4);
            header += decToHex(encodedFileName.length, 2);
            header += decToHex(extraFields.length, 2);
            var fileRecord = signature.LOCAL_FILE_HEADER + header + encodedFileName + extraFields;
            var dirRecord = signature.CENTRAL_FILE_HEADER + // version made by (00: DOS)
            decToHex(versionMadeBy, 2) + // file header (common to file and central directory)
            header + // file comment length
            decToHex(encodedComment.length, 2) + // disk number start
            "\0\0\0\0" + // external file attributes
            decToHex(extFileAttr, 4) + // relative offset of local header
            decToHex(offset, 4) + // file name
            encodedFileName + // extra field
            extraFields + // file comment
            encodedComment;
            return {
              fileRecord,
              dirRecord
            };
          };
          var generateCentralDirectoryEnd = function(entriesCount, centralDirLength, localDirLength, comment, encodeFileName) {
            var dirEnd = "";
            var encodedComment = utils.transformTo("string", encodeFileName(comment));
            dirEnd = signature.CENTRAL_DIRECTORY_END + // number of this disk
            "\0\0\0\0" + // total number of entries in the central directory on this disk
            decToHex(entriesCount, 2) + // total number of entries in the central directory
            decToHex(entriesCount, 2) + // size of the central directory   4 bytes
            decToHex(centralDirLength, 4) + // offset of start of central directory with respect to the starting disk number
            decToHex(localDirLength, 4) + // .ZIP file comment length
            decToHex(encodedComment.length, 2) + // .ZIP file comment
            encodedComment;
            return dirEnd;
          };
          var generateDataDescriptors = function(streamInfo) {
            var descriptor = "";
            descriptor = signature.DATA_DESCRIPTOR + // crc-32                          4 bytes
            decToHex(streamInfo["crc32"], 4) + // compressed size                 4 bytes
            decToHex(streamInfo["compressedSize"], 4) + // uncompressed size               4 bytes
            decToHex(streamInfo["uncompressedSize"], 4);
            return descriptor;
          };
          function ZipFileWorker(streamFiles, comment, platform, encodeFileName) {
            GenericWorker.call(this, "ZipFileWorker");
            this.bytesWritten = 0;
            this.zipComment = comment;
            this.zipPlatform = platform;
            this.encodeFileName = encodeFileName;
            this.streamFiles = streamFiles;
            this.accumulate = false;
            this.contentBuffer = [];
            this.dirRecords = [];
            this.currentSourceOffset = 0;
            this.entriesCount = 0;
            this.currentFile = null;
            this._sources = [];
          }
          utils.inherits(ZipFileWorker, GenericWorker);
          ZipFileWorker.prototype.push = function(chunk) {
            var currentFilePercent = chunk.meta.percent || 0;
            var entriesCount = this.entriesCount;
            var remainingFiles = this._sources.length;
            if (this.accumulate) {
              this.contentBuffer.push(chunk);
            } else {
              this.bytesWritten += chunk.data.length;
              GenericWorker.prototype.push.call(this, {
                data: chunk.data,
                meta: {
                  currentFile: this.currentFile,
                  percent: entriesCount ? (currentFilePercent + 100 * (entriesCount - remainingFiles - 1)) / entriesCount : 100
                }
              });
            }
          };
          ZipFileWorker.prototype.openedSource = function(streamInfo) {
            this.currentSourceOffset = this.bytesWritten;
            this.currentFile = streamInfo["file"].name;
            var streamedContent = this.streamFiles && !streamInfo["file"].dir;
            if (streamedContent) {
              var record = generateZipParts(streamInfo, streamedContent, false, this.currentSourceOffset, this.zipPlatform, this.encodeFileName);
              this.push({
                data: record.fileRecord,
                meta: { percent: 0 }
              });
            } else {
              this.accumulate = true;
            }
          };
          ZipFileWorker.prototype.closedSource = function(streamInfo) {
            this.accumulate = false;
            var streamedContent = this.streamFiles && !streamInfo["file"].dir;
            var record = generateZipParts(streamInfo, streamedContent, true, this.currentSourceOffset, this.zipPlatform, this.encodeFileName);
            this.dirRecords.push(record.dirRecord);
            if (streamedContent) {
              this.push({
                data: generateDataDescriptors(streamInfo),
                meta: { percent: 100 }
              });
            } else {
              this.push({
                data: record.fileRecord,
                meta: { percent: 0 }
              });
              while (this.contentBuffer.length) {
                this.push(this.contentBuffer.shift());
              }
            }
            this.currentFile = null;
          };
          ZipFileWorker.prototype.flush = function() {
            var localDirLength = this.bytesWritten;
            for (var i = 0; i < this.dirRecords.length; i++) {
              this.push({
                data: this.dirRecords[i],
                meta: { percent: 100 }
              });
            }
            var centralDirLength = this.bytesWritten - localDirLength;
            var dirEnd = generateCentralDirectoryEnd(this.dirRecords.length, centralDirLength, localDirLength, this.zipComment, this.encodeFileName);
            this.push({
              data: dirEnd,
              meta: { percent: 100 }
            });
          };
          ZipFileWorker.prototype.prepareNextSource = function() {
            this.previous = this._sources.shift();
            this.openedSource(this.previous.streamInfo);
            if (this.isPaused) {
              this.previous.pause();
            } else {
              this.previous.resume();
            }
          };
          ZipFileWorker.prototype.registerPrevious = function(previous) {
            this._sources.push(previous);
            var self2 = this;
            previous.on("data", function(chunk) {
              self2.processChunk(chunk);
            });
            previous.on("end", function() {
              self2.closedSource(self2.previous.streamInfo);
              if (self2._sources.length) {
                self2.prepareNextSource();
              } else {
                self2.end();
              }
            });
            previous.on("error", function(e) {
              self2.error(e);
            });
            return this;
          };
          ZipFileWorker.prototype.resume = function() {
            if (!GenericWorker.prototype.resume.call(this)) {
              return false;
            }
            if (!this.previous && this._sources.length) {
              this.prepareNextSource();
              return true;
            }
            if (!this.previous && !this._sources.length && !this.generatedError) {
              this.end();
              return true;
            }
          };
          ZipFileWorker.prototype.error = function(e) {
            var sources = this._sources;
            if (!GenericWorker.prototype.error.call(this, e)) {
              return false;
            }
            for (var i = 0; i < sources.length; i++) {
              try {
                sources[i].error(e);
              } catch (e2) {
              }
            }
            return true;
          };
          ZipFileWorker.prototype.lock = function() {
            GenericWorker.prototype.lock.call(this);
            var sources = this._sources;
            for (var i = 0; i < sources.length; i++) {
              sources[i].lock();
            }
          };
          module3.exports = ZipFileWorker;
        }, { "../crc32": 4, "../signature": 23, "../stream/GenericWorker": 28, "../utf8": 31, "../utils": 32 }], 9: [function(require2, module3, exports3) {
          "use strict";
          var compressions = require2("../compressions");
          var ZipFileWorker = require2("./ZipFileWorker");
          var getCompression = function(fileCompression, zipCompression) {
            var compressionName = fileCompression || zipCompression;
            var compression = compressions[compressionName];
            if (!compression) {
              throw new Error(compressionName + " is not a valid compression method !");
            }
            return compression;
          };
          exports3.generateWorker = function(zip, options, comment) {
            var zipFileWorker = new ZipFileWorker(options.streamFiles, comment, options.platform, options.encodeFileName);
            var entriesCount = 0;
            try {
              zip.forEach(function(relativePath, file) {
                entriesCount++;
                var compression = getCompression(file.options.compression, options.compression);
                var compressionOptions = file.options.compressionOptions || options.compressionOptions || {};
                var dir = file.dir, date = file.date;
                file._compressWorker(compression, compressionOptions).withStreamInfo("file", {
                  name: relativePath,
                  dir,
                  date,
                  comment: file.comment || "",
                  unixPermissions: file.unixPermissions,
                  dosPermissions: file.dosPermissions
                }).pipe(zipFileWorker);
              });
              zipFileWorker.entriesCount = entriesCount;
            } catch (e) {
              zipFileWorker.error(e);
            }
            return zipFileWorker;
          };
        }, { "../compressions": 3, "./ZipFileWorker": 8 }], 10: [function(require2, module3, exports3) {
          "use strict";
          function JSZip4() {
            if (!(this instanceof JSZip4)) {
              return new JSZip4();
            }
            if (arguments.length) {
              throw new Error("The constructor with parameters has been removed in JSZip 3.0, please check the upgrade guide.");
            }
            this.files = /* @__PURE__ */ Object.create(null);
            this.comment = null;
            this.root = "";
            this.clone = function() {
              var newObj = new JSZip4();
              for (var i in this) {
                if (typeof this[i] !== "function") {
                  newObj[i] = this[i];
                }
              }
              return newObj;
            };
          }
          JSZip4.prototype = require2("./object");
          JSZip4.prototype.loadAsync = require2("./load");
          JSZip4.support = require2("./support");
          JSZip4.defaults = require2("./defaults");
          JSZip4.version = "3.10.2";
          JSZip4.loadAsync = function(content, options) {
            return new JSZip4().loadAsync(content, options);
          };
          JSZip4.external = require2("./external");
          module3.exports = JSZip4;
        }, { "./defaults": 5, "./external": 6, "./load": 11, "./object": 15, "./support": 30 }], 11: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("./utils");
          var external = require2("./external");
          var utf8 = require2("./utf8");
          var ZipEntries = require2("./zipEntries");
          var Crc32Probe = require2("./stream/Crc32Probe");
          var nodejsUtils = require2("./nodejsUtils");
          function checkEntryCRC32(zipEntry) {
            return new external.Promise(function(resolve, reject) {
              var worker = zipEntry.decompressed.getContentWorker().pipe(new Crc32Probe());
              worker.on("error", function(e) {
                reject(e);
              }).on("end", function() {
                if (worker.streamInfo.crc32 !== zipEntry.decompressed.crc32) {
                  reject(new Error("Corrupted zip : CRC32 mismatch"));
                } else {
                  resolve();
                }
              }).resume();
            });
          }
          module3.exports = function(data, options) {
            var zip = this;
            options = utils.extend(options || {}, {
              base64: false,
              checkCRC32: false,
              optimizedBinaryString: false,
              createFolders: false,
              decodeFileName: utf8.utf8decode
            });
            if (nodejsUtils.isNode && nodejsUtils.isStream(data)) {
              return external.Promise.reject(new Error("JSZip can't accept a stream when loading a zip file."));
            }
            return utils.prepareContent("the loaded zip file", data, true, options.optimizedBinaryString, options.base64).then(function(data2) {
              var zipEntries = new ZipEntries(options);
              zipEntries.load(data2);
              return zipEntries;
            }).then(function checkCRC32(zipEntries) {
              var promises = [external.Promise.resolve(zipEntries)];
              var files = zipEntries.files;
              if (options.checkCRC32) {
                for (var i = 0; i < files.length; i++) {
                  promises.push(checkEntryCRC32(files[i]));
                }
              }
              return external.Promise.all(promises);
            }).then(function addFiles(results) {
              var zipEntries = results.shift();
              var files = zipEntries.files;
              for (var i = 0; i < files.length; i++) {
                var input = files[i];
                var unsafeName = input.fileNameStr;
                var safeName = utils.resolve(input.fileNameStr);
                zip.file(safeName, input.decompressed, {
                  binary: true,
                  optimizedBinaryString: true,
                  date: input.date,
                  dir: input.dir,
                  comment: input.fileCommentStr.length ? input.fileCommentStr : null,
                  unixPermissions: input.unixPermissions,
                  dosPermissions: input.dosPermissions,
                  createFolders: options.createFolders
                });
                if (!input.dir) {
                  zip.file(safeName).unsafeOriginalName = unsafeName;
                }
              }
              if (zipEntries.zipComment.length) {
                zip.comment = zipEntries.zipComment;
              }
              return zip;
            });
          };
        }, { "./external": 6, "./nodejsUtils": 14, "./stream/Crc32Probe": 25, "./utf8": 31, "./utils": 32, "./zipEntries": 33 }], 12: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("../utils");
          var GenericWorker = require2("../stream/GenericWorker");
          function NodejsStreamInputAdapter(filename, stream) {
            GenericWorker.call(this, "Nodejs stream input adapter for " + filename);
            this._upstreamEnded = false;
            this._bindStream(stream);
          }
          utils.inherits(NodejsStreamInputAdapter, GenericWorker);
          NodejsStreamInputAdapter.prototype._bindStream = function(stream) {
            var self2 = this;
            this._stream = stream;
            stream.pause();
            stream.on("data", function(chunk) {
              self2.push({
                data: chunk,
                meta: {
                  percent: 0
                }
              });
            }).on("error", function(e) {
              if (self2.isPaused) {
                this.generatedError = e;
              } else {
                self2.error(e);
              }
            }).on("end", function() {
              if (self2.isPaused) {
                self2._upstreamEnded = true;
              } else {
                self2.end();
              }
            });
          };
          NodejsStreamInputAdapter.prototype.pause = function() {
            if (!GenericWorker.prototype.pause.call(this)) {
              return false;
            }
            this._stream.pause();
            return true;
          };
          NodejsStreamInputAdapter.prototype.resume = function() {
            if (!GenericWorker.prototype.resume.call(this)) {
              return false;
            }
            if (this._upstreamEnded) {
              this.end();
            } else {
              this._stream.resume();
            }
            return true;
          };
          module3.exports = NodejsStreamInputAdapter;
        }, { "../stream/GenericWorker": 28, "../utils": 32 }], 13: [function(require2, module3, exports3) {
          "use strict";
          var Readable = require2("readable-stream").Readable;
          var utils = require2("../utils");
          utils.inherits(NodejsStreamOutputAdapter, Readable);
          function NodejsStreamOutputAdapter(helper, options, updateCb) {
            Readable.call(this, options);
            this._helper = helper;
            var self2 = this;
            helper.on("data", function(data, meta) {
              if (!self2.push(data)) {
                self2._helper.pause();
              }
              if (updateCb) {
                updateCb(meta);
              }
            }).on("error", function(e) {
              self2.emit("error", e);
            }).on("end", function() {
              self2.push(null);
            });
          }
          NodejsStreamOutputAdapter.prototype._read = function() {
            this._helper.resume();
          };
          module3.exports = NodejsStreamOutputAdapter;
        }, { "../utils": 32, "readable-stream": 16 }], 14: [function(require2, module3, exports3) {
          "use strict";
          module3.exports = {
            /**
             * True if this is running in Nodejs, will be undefined in a browser.
             * In a browser, browserify won't include this file and the whole module
             * will be resolved an empty object.
             */
            isNode: typeof Buffer !== "undefined",
            /**
             * Create a new nodejs Buffer from an existing content.
             * @param {Object} data the data to pass to the constructor.
             * @param {String} encoding the encoding to use.
             * @return {Buffer} a new Buffer.
             */
            newBufferFrom: function(data, encoding) {
              if (Buffer.from && Buffer.from !== Uint8Array.from) {
                return Buffer.from(data, encoding);
              } else {
                if (typeof data === "number") {
                  throw new Error('The "data" argument must not be a number');
                }
                return new Buffer(data, encoding);
              }
            },
            /**
             * Create a new nodejs Buffer with the specified size.
             * @param {Integer} size the size of the buffer.
             * @return {Buffer} a new Buffer.
             */
            allocBuffer: function(size) {
              if (Buffer.alloc) {
                return Buffer.alloc(size);
              } else {
                var buf = new Buffer(size);
                buf.fill(0);
                return buf;
              }
            },
            /**
             * Find out if an object is a Buffer.
             * @param {Object} b the object to test.
             * @return {Boolean} true if the object is a Buffer, false otherwise.
             */
            isBuffer: function(b) {
              return Buffer.isBuffer(b);
            },
            isStream: function(obj) {
              return obj && typeof obj.on === "function" && typeof obj.pause === "function" && typeof obj.resume === "function";
            }
          };
        }, {}], 15: [function(require2, module3, exports3) {
          "use strict";
          var utf8 = require2("./utf8");
          var utils = require2("./utils");
          var GenericWorker = require2("./stream/GenericWorker");
          var StreamHelper = require2("./stream/StreamHelper");
          var defaults = require2("./defaults");
          var CompressedObject = require2("./compressedObject");
          var ZipObject = require2("./zipObject");
          var generate = require2("./generate");
          var nodejsUtils = require2("./nodejsUtils");
          var NodejsStreamInputAdapter = require2("./nodejs/NodejsStreamInputAdapter");
          var fileAdd = function(name, data, originalOptions) {
            var dataType = utils.getTypeOf(data), parent;
            var o = utils.extend(originalOptions || {}, defaults);
            o.date = o.date || /* @__PURE__ */ new Date();
            if (o.compression !== null) {
              o.compression = o.compression.toUpperCase();
            }
            if (typeof o.unixPermissions === "string") {
              o.unixPermissions = parseInt(o.unixPermissions, 8);
            }
            if (o.unixPermissions && o.unixPermissions & 16384) {
              o.dir = true;
            }
            if (o.dosPermissions && o.dosPermissions & 16) {
              o.dir = true;
            }
            if (o.dir) {
              name = forceTrailingSlash(name);
            }
            if (o.createFolders && (parent = parentFolder(name))) {
              folderAdd.call(this, parent, true);
            }
            var isUnicodeString = dataType === "string" && o.binary === false && o.base64 === false;
            if (!originalOptions || typeof originalOptions.binary === "undefined") {
              o.binary = !isUnicodeString;
            }
            var isCompressedEmpty = data instanceof CompressedObject && data.uncompressedSize === 0;
            if (isCompressedEmpty || o.dir || !data || data.length === 0) {
              o.base64 = false;
              o.binary = true;
              data = "";
              o.compression = "STORE";
              dataType = "string";
            }
            var zipObjectContent = null;
            if (data instanceof CompressedObject || data instanceof GenericWorker) {
              zipObjectContent = data;
            } else if (nodejsUtils.isNode && nodejsUtils.isStream(data)) {
              zipObjectContent = new NodejsStreamInputAdapter(name, data);
            } else {
              zipObjectContent = utils.prepareContent(name, data, o.binary, o.optimizedBinaryString, o.base64);
            }
            var object = new ZipObject(name, zipObjectContent, o);
            this.files[name] = object;
          };
          var parentFolder = function(path) {
            if (path.slice(-1) === "/") {
              path = path.substring(0, path.length - 1);
            }
            var lastSlash = path.lastIndexOf("/");
            return lastSlash > 0 ? path.substring(0, lastSlash) : "";
          };
          var forceTrailingSlash = function(path) {
            if (path.slice(-1) !== "/") {
              path += "/";
            }
            return path;
          };
          var folderAdd = function(name, createFolders) {
            createFolders = typeof createFolders !== "undefined" ? createFolders : defaults.createFolders;
            name = forceTrailingSlash(name);
            if (!this.files[name]) {
              fileAdd.call(this, name, null, {
                dir: true,
                createFolders
              });
            }
            return this.files[name];
          };
          function isRegExp(object) {
            return Object.prototype.toString.call(object) === "[object RegExp]";
          }
          var out = {
            /**
             * @see loadAsync
             */
            load: function() {
              throw new Error("This method has been removed in JSZip 3.0, please check the upgrade guide.");
            },
            /**
             * Call a callback function for each entry at this folder level.
             * @param {Function} cb the callback function:
             * function (relativePath, file) {...}
             * It takes 2 arguments : the relative path and the file.
             */
            forEach: function(cb) {
              var filename, relativePath, file;
              for (filename in this.files) {
                file = this.files[filename];
                relativePath = filename.slice(this.root.length, filename.length);
                if (relativePath && filename.slice(0, this.root.length) === this.root) {
                  cb(relativePath, file);
                }
              }
            },
            /**
             * Filter nested files/folders with the specified function.
             * @param {Function} search the predicate to use :
             * function (relativePath, file) {...}
             * It takes 2 arguments : the relative path and the file.
             * @return {Array} An array of matching elements.
             */
            filter: function(search) {
              var result = [];
              this.forEach(function(relativePath, entry) {
                if (search(relativePath, entry)) {
                  result.push(entry);
                }
              });
              return result;
            },
            /**
             * Add a file to the zip file, or search a file.
             * @param   {string|RegExp} name The name of the file to add (if data is defined),
             * the name of the file to find (if no data) or a regex to match files.
             * @param   {String|ArrayBuffer|Uint8Array|Buffer} data  The file data, either raw or base64 encoded
             * @param   {Object} o     File options
             * @return  {JSZip|Object|Array} this JSZip object (when adding a file),
             * a file (when searching by string) or an array of files (when searching by regex).
             */
            file: function(name, data, o) {
              if (arguments.length === 1) {
                if (isRegExp(name)) {
                  var regexp = name;
                  return this.filter(function(relativePath, file) {
                    return !file.dir && regexp.test(relativePath);
                  });
                } else {
                  var obj = this.files[this.root + name];
                  if (obj && !obj.dir) {
                    return obj;
                  } else {
                    return null;
                  }
                }
              } else {
                name = this.root + name;
                fileAdd.call(this, name, data, o);
              }
              return this;
            },
            /**
             * Add a directory to the zip file, or search.
             * @param   {String|RegExp} arg The name of the directory to add, or a regex to search folders.
             * @return  {JSZip} an object with the new directory as the root, or an array containing matching folders.
             */
            folder: function(arg) {
              if (!arg) {
                return this;
              }
              if (isRegExp(arg)) {
                return this.filter(function(relativePath, file) {
                  return file.dir && arg.test(relativePath);
                });
              }
              var name = this.root + arg;
              var newFolder = folderAdd.call(this, name);
              var ret = this.clone();
              ret.root = newFolder.name;
              return ret;
            },
            /**
             * Delete a file, or a directory and all sub-files, from the zip
             * @param {string} name the name of the file to delete
             * @return {JSZip} this JSZip object
             */
            remove: function(name) {
              name = this.root + name;
              var file = this.files[name];
              if (!file) {
                if (name.slice(-1) !== "/") {
                  name += "/";
                }
                file = this.files[name];
              }
              if (file && !file.dir) {
                delete this.files[name];
              } else {
                var kids = this.filter(function(relativePath, file2) {
                  return file2.name.slice(0, name.length) === name;
                });
                for (var i = 0; i < kids.length; i++) {
                  delete this.files[kids[i].name];
                }
              }
              return this;
            },
            /**
             * @deprecated This method has been removed in JSZip 3.0, please check the upgrade guide.
             */
            generate: function() {
              throw new Error("This method has been removed in JSZip 3.0, please check the upgrade guide.");
            },
            /**
             * Generate the complete zip file as an internal stream.
             * @param {Object} options the options to generate the zip file :
             * - compression, "STORE" by default.
             * - type, "base64" by default. Values are : string, base64, uint8array, arraybuffer, blob.
             * @return {StreamHelper} the streamed zip file.
             */
            generateInternalStream: function(options) {
              var worker, opts = {};
              try {
                opts = utils.extend(options || {}, {
                  streamFiles: false,
                  compression: "STORE",
                  compressionOptions: null,
                  type: "",
                  platform: "DOS",
                  comment: null,
                  mimeType: "application/zip",
                  encodeFileName: utf8.utf8encode
                });
                opts.type = opts.type.toLowerCase();
                opts.compression = opts.compression.toUpperCase();
                if (opts.type === "binarystring") {
                  opts.type = "string";
                }
                if (!opts.type) {
                  throw new Error("No output type specified.");
                }
                utils.checkSupport(opts.type);
                if (opts.platform === "darwin" || opts.platform === "freebsd" || opts.platform === "linux" || opts.platform === "sunos") {
                  opts.platform = "UNIX";
                }
                if (opts.platform === "win32") {
                  opts.platform = "DOS";
                }
                var comment = opts.comment || this.comment || "";
                worker = generate.generateWorker(this, opts, comment);
              } catch (e) {
                worker = new GenericWorker("error");
                worker.error(e);
              }
              return new StreamHelper(worker, opts.type || "string", opts.mimeType);
            },
            /**
             * Generate the complete zip file asynchronously.
             * @see generateInternalStream
             */
            generateAsync: function(options, onUpdate) {
              return this.generateInternalStream(options).accumulate(onUpdate);
            },
            /**
             * Generate the complete zip file asynchronously.
             * @see generateInternalStream
             */
            generateNodeStream: function(options, onUpdate) {
              options = options || {};
              if (!options.type) {
                options.type = "nodebuffer";
              }
              return this.generateInternalStream(options).toNodejsStream(onUpdate);
            }
          };
          module3.exports = out;
        }, { "./compressedObject": 2, "./defaults": 5, "./generate": 9, "./nodejs/NodejsStreamInputAdapter": 12, "./nodejsUtils": 14, "./stream/GenericWorker": 28, "./stream/StreamHelper": 29, "./utf8": 31, "./utils": 32, "./zipObject": 35 }], 16: [function(require2, module3, exports3) {
          "use strict";
          module3.exports = require2("stream");
        }, { "stream": void 0 }], 17: [function(require2, module3, exports3) {
          "use strict";
          var DataReader = require2("./DataReader");
          var utils = require2("../utils");
          function ArrayReader(data) {
            DataReader.call(this, data);
            for (var i = 0; i < this.data.length; i++) {
              data[i] = data[i] & 255;
            }
          }
          utils.inherits(ArrayReader, DataReader);
          ArrayReader.prototype.byteAt = function(i) {
            return this.data[this.zero + i];
          };
          ArrayReader.prototype.lastIndexOfSignature = function(sig) {
            var sig0 = sig.charCodeAt(0), sig1 = sig.charCodeAt(1), sig2 = sig.charCodeAt(2), sig3 = sig.charCodeAt(3);
            for (var i = this.length - 4; i >= 0; --i) {
              if (this.data[i] === sig0 && this.data[i + 1] === sig1 && this.data[i + 2] === sig2 && this.data[i + 3] === sig3) {
                return i - this.zero;
              }
            }
            return -1;
          };
          ArrayReader.prototype.readAndCheckSignature = function(sig) {
            var sig0 = sig.charCodeAt(0), sig1 = sig.charCodeAt(1), sig2 = sig.charCodeAt(2), sig3 = sig.charCodeAt(3), data = this.readData(4);
            return sig0 === data[0] && sig1 === data[1] && sig2 === data[2] && sig3 === data[3];
          };
          ArrayReader.prototype.readData = function(size) {
            this.checkOffset(size);
            if (size === 0) {
              return [];
            }
            var result = this.data.slice(this.zero + this.index, this.zero + this.index + size);
            this.index += size;
            return result;
          };
          module3.exports = ArrayReader;
        }, { "../utils": 32, "./DataReader": 18 }], 18: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("../utils");
          function DataReader(data) {
            this.data = data;
            this.length = data.length;
            this.index = 0;
            this.zero = 0;
          }
          DataReader.prototype = {
            /**
             * Check that the offset will not go too far.
             * @param {string} offset the additional offset to check.
             * @throws {Error} an Error if the offset is out of bounds.
             */
            checkOffset: function(offset) {
              this.checkIndex(this.index + offset);
            },
            /**
             * Check that the specified index will not be too far.
             * @param {string} newIndex the index to check.
             * @throws {Error} an Error if the index is out of bounds.
             */
            checkIndex: function(newIndex) {
              if (this.length < this.zero + newIndex || newIndex < 0) {
                throw new Error("End of data reached (data length = " + this.length + ", asked index = " + newIndex + "). Corrupted zip ?");
              }
            },
            /**
             * Change the index.
             * @param {number} newIndex The new index.
             * @throws {Error} if the new index is out of the data.
             */
            setIndex: function(newIndex) {
              this.checkIndex(newIndex);
              this.index = newIndex;
            },
            /**
             * Skip the next n bytes.
             * @param {number} n the number of bytes to skip.
             * @throws {Error} if the new index is out of the data.
             */
            skip: function(n) {
              this.setIndex(this.index + n);
            },
            /**
             * Get the byte at the specified index.
             * @param {number} i the index to use.
             * @return {number} a byte.
             */
            byteAt: function() {
            },
            /**
             * Get the next number with a given byte size.
             * @param {number} size the number of bytes to read.
             * @return {number} the corresponding number.
             */
            readInt: function(size) {
              var result = 0, i;
              this.checkOffset(size);
              for (i = this.index + size - 1; i >= this.index; i--) {
                result = (result << 8) + this.byteAt(i);
              }
              this.index += size;
              return result;
            },
            /**
             * Get the next string with a given byte size.
             * @param {number} size the number of bytes to read.
             * @return {string} the corresponding string.
             */
            readString: function(size) {
              return utils.transformTo("string", this.readData(size));
            },
            /**
             * Get raw data without conversion, <size> bytes.
             * @param {number} size the number of bytes to read.
             * @return {Object} the raw data, implementation specific.
             */
            readData: function() {
            },
            /**
             * Find the last occurrence of a zip signature (4 bytes).
             * @param {string} sig the signature to find.
             * @return {number} the index of the last occurrence, -1 if not found.
             */
            lastIndexOfSignature: function() {
            },
            /**
             * Read the signature (4 bytes) at the current position and compare it with sig.
             * @param {string} sig the expected signature
             * @return {boolean} true if the signature matches, false otherwise.
             */
            readAndCheckSignature: function() {
            },
            /**
             * Get the next date.
             * @return {Date} the date.
             */
            readDate: function() {
              var dostime = this.readInt(4);
              return new Date(Date.UTC(
                (dostime >> 25 & 127) + 1980,
                // year
                (dostime >> 21 & 15) - 1,
                // month
                dostime >> 16 & 31,
                // day
                dostime >> 11 & 31,
                // hour
                dostime >> 5 & 63,
                // minute
                (dostime & 31) << 1
              ));
            }
          };
          module3.exports = DataReader;
        }, { "../utils": 32 }], 19: [function(require2, module3, exports3) {
          "use strict";
          var Uint8ArrayReader = require2("./Uint8ArrayReader");
          var utils = require2("../utils");
          function NodeBufferReader(data) {
            Uint8ArrayReader.call(this, data);
          }
          utils.inherits(NodeBufferReader, Uint8ArrayReader);
          NodeBufferReader.prototype.readData = function(size) {
            this.checkOffset(size);
            var result = this.data.slice(this.zero + this.index, this.zero + this.index + size);
            this.index += size;
            return result;
          };
          module3.exports = NodeBufferReader;
        }, { "../utils": 32, "./Uint8ArrayReader": 21 }], 20: [function(require2, module3, exports3) {
          "use strict";
          var DataReader = require2("./DataReader");
          var utils = require2("../utils");
          function StringReader(data) {
            DataReader.call(this, data);
          }
          utils.inherits(StringReader, DataReader);
          StringReader.prototype.byteAt = function(i) {
            return this.data.charCodeAt(this.zero + i);
          };
          StringReader.prototype.lastIndexOfSignature = function(sig) {
            return this.data.lastIndexOf(sig) - this.zero;
          };
          StringReader.prototype.readAndCheckSignature = function(sig) {
            var data = this.readData(4);
            return sig === data;
          };
          StringReader.prototype.readData = function(size) {
            this.checkOffset(size);
            var result = this.data.slice(this.zero + this.index, this.zero + this.index + size);
            this.index += size;
            return result;
          };
          module3.exports = StringReader;
        }, { "../utils": 32, "./DataReader": 18 }], 21: [function(require2, module3, exports3) {
          "use strict";
          var ArrayReader = require2("./ArrayReader");
          var utils = require2("../utils");
          function Uint8ArrayReader(data) {
            ArrayReader.call(this, data);
          }
          utils.inherits(Uint8ArrayReader, ArrayReader);
          Uint8ArrayReader.prototype.readData = function(size) {
            this.checkOffset(size);
            if (size === 0) {
              return new Uint8Array(0);
            }
            var result = this.data.subarray(this.zero + this.index, this.zero + this.index + size);
            this.index += size;
            return result;
          };
          module3.exports = Uint8ArrayReader;
        }, { "../utils": 32, "./ArrayReader": 17 }], 22: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("../utils");
          var support = require2("../support");
          var ArrayReader = require2("./ArrayReader");
          var StringReader = require2("./StringReader");
          var NodeBufferReader = require2("./NodeBufferReader");
          var Uint8ArrayReader = require2("./Uint8ArrayReader");
          module3.exports = function(data) {
            var type = utils.getTypeOf(data);
            utils.checkSupport(type);
            if (type === "string" && !support.uint8array) {
              return new StringReader(data);
            }
            if (type === "nodebuffer") {
              return new NodeBufferReader(data);
            }
            if (support.uint8array) {
              return new Uint8ArrayReader(utils.transformTo("uint8array", data));
            }
            return new ArrayReader(utils.transformTo("array", data));
          };
        }, { "../support": 30, "../utils": 32, "./ArrayReader": 17, "./NodeBufferReader": 19, "./StringReader": 20, "./Uint8ArrayReader": 21 }], 23: [function(require2, module3, exports3) {
          "use strict";
          exports3.LOCAL_FILE_HEADER = "PK";
          exports3.CENTRAL_FILE_HEADER = "PK";
          exports3.CENTRAL_DIRECTORY_END = "PK";
          exports3.ZIP64_CENTRAL_DIRECTORY_LOCATOR = "PK\x07";
          exports3.ZIP64_CENTRAL_DIRECTORY_END = "PK";
          exports3.DATA_DESCRIPTOR = "PK\x07\b";
        }, {}], 24: [function(require2, module3, exports3) {
          "use strict";
          var GenericWorker = require2("./GenericWorker");
          var utils = require2("../utils");
          function ConvertWorker(destType) {
            GenericWorker.call(this, "ConvertWorker to " + destType);
            this.destType = destType;
          }
          utils.inherits(ConvertWorker, GenericWorker);
          ConvertWorker.prototype.processChunk = function(chunk) {
            this.push({
              data: utils.transformTo(this.destType, chunk.data),
              meta: chunk.meta
            });
          };
          module3.exports = ConvertWorker;
        }, { "../utils": 32, "./GenericWorker": 28 }], 25: [function(require2, module3, exports3) {
          "use strict";
          var GenericWorker = require2("./GenericWorker");
          var crc322 = require2("../crc32");
          var utils = require2("../utils");
          function Crc32Probe() {
            GenericWorker.call(this, "Crc32Probe");
            this.withStreamInfo("crc32", 0);
          }
          utils.inherits(Crc32Probe, GenericWorker);
          Crc32Probe.prototype.processChunk = function(chunk) {
            this.streamInfo.crc32 = crc322(chunk.data, this.streamInfo.crc32 || 0);
            this.push(chunk);
          };
          module3.exports = Crc32Probe;
        }, { "../crc32": 4, "../utils": 32, "./GenericWorker": 28 }], 26: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("../utils");
          var GenericWorker = require2("./GenericWorker");
          function DataLengthProbe(propName) {
            GenericWorker.call(this, "DataLengthProbe for " + propName);
            this.propName = propName;
            this.withStreamInfo(propName, 0);
          }
          utils.inherits(DataLengthProbe, GenericWorker);
          DataLengthProbe.prototype.processChunk = function(chunk) {
            if (chunk) {
              var length = this.streamInfo[this.propName] || 0;
              this.streamInfo[this.propName] = length + chunk.data.length;
            }
            GenericWorker.prototype.processChunk.call(this, chunk);
          };
          module3.exports = DataLengthProbe;
        }, { "../utils": 32, "./GenericWorker": 28 }], 27: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("../utils");
          var GenericWorker = require2("./GenericWorker");
          var DEFAULT_BLOCK_SIZE = 16 * 1024;
          function DataWorker(dataP) {
            GenericWorker.call(this, "DataWorker");
            var self2 = this;
            this.dataIsReady = false;
            this.index = 0;
            this.max = 0;
            this.data = null;
            this.type = "";
            this._tickScheduled = false;
            dataP.then(function(data) {
              self2.dataIsReady = true;
              self2.data = data;
              self2.max = data && data.length || 0;
              self2.type = utils.getTypeOf(data);
              if (!self2.isPaused) {
                self2._tickAndRepeat();
              }
            }, function(e) {
              self2.error(e);
            });
          }
          utils.inherits(DataWorker, GenericWorker);
          DataWorker.prototype.cleanUp = function() {
            GenericWorker.prototype.cleanUp.call(this);
            this.data = null;
          };
          DataWorker.prototype.resume = function() {
            if (!GenericWorker.prototype.resume.call(this)) {
              return false;
            }
            if (!this._tickScheduled && this.dataIsReady) {
              this._tickScheduled = true;
              utils.delay(this._tickAndRepeat, [], this);
            }
            return true;
          };
          DataWorker.prototype._tickAndRepeat = function() {
            this._tickScheduled = false;
            if (this.isPaused || this.isFinished) {
              return;
            }
            this._tick();
            if (!this.isFinished) {
              utils.delay(this._tickAndRepeat, [], this);
              this._tickScheduled = true;
            }
          };
          DataWorker.prototype._tick = function() {
            if (this.isPaused || this.isFinished) {
              return false;
            }
            var size = DEFAULT_BLOCK_SIZE;
            var data = null, nextIndex = Math.min(this.max, this.index + size);
            if (this.index >= this.max) {
              return this.end();
            } else {
              switch (this.type) {
                case "string":
                  data = this.data.substring(this.index, nextIndex);
                  break;
                case "uint8array":
                  data = this.data.subarray(this.index, nextIndex);
                  break;
                case "array":
                case "nodebuffer":
                  data = this.data.slice(this.index, nextIndex);
                  break;
              }
              this.index = nextIndex;
              return this.push({
                data,
                meta: {
                  percent: this.max ? this.index / this.max * 100 : 0
                }
              });
            }
          };
          module3.exports = DataWorker;
        }, { "../utils": 32, "./GenericWorker": 28 }], 28: [function(require2, module3, exports3) {
          "use strict";
          function GenericWorker(name) {
            this.name = name || "default";
            this.streamInfo = {};
            this.generatedError = null;
            this.extraStreamInfo = {};
            this.isPaused = true;
            this.isFinished = false;
            this.isLocked = false;
            this._listeners = {
              "data": [],
              "end": [],
              "error": []
            };
            this.previous = null;
          }
          GenericWorker.prototype = {
            /**
             * Push a chunk to the next workers.
             * @param {Object} chunk the chunk to push
             */
            push: function(chunk) {
              this.emit("data", chunk);
            },
            /**
             * End the stream.
             * @return {Boolean} true if this call ended the worker, false otherwise.
             */
            end: function() {
              if (this.isFinished) {
                return false;
              }
              this.flush();
              try {
                this.emit("end");
                this.cleanUp();
                this.isFinished = true;
              } catch (e) {
                this.emit("error", e);
              }
              return true;
            },
            /**
             * End the stream with an error.
             * @param {Error} e the error which caused the premature end.
             * @return {Boolean} true if this call ended the worker with an error, false otherwise.
             */
            error: function(e) {
              if (this.isFinished) {
                return false;
              }
              if (this.isPaused) {
                this.generatedError = e;
              } else {
                this.isFinished = true;
                this.emit("error", e);
                if (this.previous) {
                  this.previous.error(e);
                }
                this.cleanUp();
              }
              return true;
            },
            /**
             * Add a callback on an event.
             * @param {String} name the name of the event (data, end, error)
             * @param {Function} listener the function to call when the event is triggered
             * @return {GenericWorker} the current object for chainability
             */
            on: function(name, listener) {
              this._listeners[name].push(listener);
              return this;
            },
            /**
             * Clean any references when a worker is ending.
             */
            cleanUp: function() {
              this.streamInfo = this.generatedError = this.extraStreamInfo = null;
              this._listeners = [];
            },
            /**
             * Trigger an event. This will call registered callback with the provided arg.
             * @param {String} name the name of the event (data, end, error)
             * @param {Object} arg the argument to call the callback with.
             */
            emit: function(name, arg) {
              if (this._listeners[name]) {
                for (var i = 0; i < this._listeners[name].length; i++) {
                  this._listeners[name][i].call(this, arg);
                }
              }
            },
            /**
             * Chain a worker with an other.
             * @param {Worker} next the worker receiving events from the current one.
             * @return {worker} the next worker for chainability
             */
            pipe: function(next) {
              return next.registerPrevious(this);
            },
            /**
             * Same as `pipe` in the other direction.
             * Using an API with `pipe(next)` is very easy.
             * Implementing the API with the point of view of the next one registering
             * a source is easier, see the ZipFileWorker.
             * @param {Worker} previous the previous worker, sending events to this one
             * @return {Worker} the current worker for chainability
             */
            registerPrevious: function(previous) {
              if (this.isLocked) {
                throw new Error("The stream '" + this + "' has already been used.");
              }
              this.streamInfo = previous.streamInfo;
              this.mergeStreamInfo();
              this.previous = previous;
              var self2 = this;
              previous.on("data", function(chunk) {
                self2.processChunk(chunk);
              });
              previous.on("end", function() {
                self2.end();
              });
              previous.on("error", function(e) {
                self2.error(e);
              });
              return this;
            },
            /**
             * Pause the stream so it doesn't send events anymore.
             * @return {Boolean} true if this call paused the worker, false otherwise.
             */
            pause: function() {
              if (this.isPaused || this.isFinished) {
                return false;
              }
              this.isPaused = true;
              if (this.previous) {
                this.previous.pause();
              }
              return true;
            },
            /**
             * Resume a paused stream.
             * @return {Boolean} true if this call resumed the worker, false otherwise.
             */
            resume: function() {
              if (!this.isPaused || this.isFinished) {
                return false;
              }
              this.isPaused = false;
              var withError = false;
              if (this.generatedError) {
                this.error(this.generatedError);
                withError = true;
              }
              if (this.previous) {
                this.previous.resume();
              }
              return !withError;
            },
            /**
             * Flush any remaining bytes as the stream is ending.
             */
            flush: function() {
            },
            /**
             * Process a chunk. This is usually the method overridden.
             * @param {Object} chunk the chunk to process.
             */
            processChunk: function(chunk) {
              this.push(chunk);
            },
            /**
             * Add a key/value to be added in the workers chain streamInfo once activated.
             * @param {String} key the key to use
             * @param {Object} value the associated value
             * @return {Worker} the current worker for chainability
             */
            withStreamInfo: function(key, value) {
              this.extraStreamInfo[key] = value;
              this.mergeStreamInfo();
              return this;
            },
            /**
             * Merge this worker's streamInfo into the chain's streamInfo.
             */
            mergeStreamInfo: function() {
              for (var key in this.extraStreamInfo) {
                if (!Object.prototype.hasOwnProperty.call(this.extraStreamInfo, key)) {
                  continue;
                }
                this.streamInfo[key] = this.extraStreamInfo[key];
              }
            },
            /**
             * Lock the stream to prevent further updates on the workers chain.
             * After calling this method, all calls to pipe will fail.
             */
            lock: function() {
              if (this.isLocked) {
                throw new Error("The stream '" + this + "' has already been used.");
              }
              this.isLocked = true;
              if (this.previous) {
                this.previous.lock();
              }
            },
            /**
             *
             * Pretty print the workers chain.
             */
            toString: function() {
              var me = "Worker " + this.name;
              if (this.previous) {
                return this.previous + " -> " + me;
              } else {
                return me;
              }
            }
          };
          module3.exports = GenericWorker;
        }, {}], 29: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("../utils");
          var ConvertWorker = require2("./ConvertWorker");
          var GenericWorker = require2("./GenericWorker");
          var base64 = require2("../base64");
          var support = require2("../support");
          var external = require2("../external");
          var NodejsStreamOutputAdapter = null;
          if (support.nodestream) {
            try {
              NodejsStreamOutputAdapter = require2("../nodejs/NodejsStreamOutputAdapter");
            } catch (e) {
            }
          }
          function transformZipOutput(type, content, mimeType) {
            switch (type) {
              case "blob":
                return utils.newBlob(utils.transformTo("arraybuffer", content), mimeType);
              case "base64":
                return base64.encode(content);
              default:
                return utils.transformTo(type, content);
            }
          }
          function concat(type, dataArray) {
            var i, index = 0, res = null, totalLength = 0;
            for (i = 0; i < dataArray.length; i++) {
              totalLength += dataArray[i].length;
            }
            switch (type) {
              case "string":
                return dataArray.join("");
              case "array":
                return Array.prototype.concat.apply([], dataArray);
              case "uint8array":
                res = new Uint8Array(totalLength);
                for (i = 0; i < dataArray.length; i++) {
                  res.set(dataArray[i], index);
                  index += dataArray[i].length;
                }
                return res;
              case "nodebuffer":
                return Buffer.concat(dataArray);
              default:
                throw new Error("concat : unsupported type '" + type + "'");
            }
          }
          function accumulate(helper, updateCallback) {
            return new external.Promise(function(resolve, reject) {
              var dataArray = [];
              var chunkType = helper._internalType, resultType = helper._outputType, mimeType = helper._mimeType;
              helper.on("data", function(data, meta) {
                dataArray.push(data);
                if (updateCallback) {
                  updateCallback(meta);
                }
              }).on("error", function(err) {
                dataArray = [];
                reject(err);
              }).on("end", function() {
                try {
                  var result = transformZipOutput(resultType, concat(chunkType, dataArray), mimeType);
                  resolve(result);
                } catch (e) {
                  reject(e);
                }
                dataArray = [];
              }).resume();
            });
          }
          function StreamHelper(worker, outputType, mimeType) {
            var internalType = outputType;
            switch (outputType) {
              case "blob":
              case "arraybuffer":
                internalType = "uint8array";
                break;
              case "base64":
                internalType = "string";
                break;
            }
            try {
              this._internalType = internalType;
              this._outputType = outputType;
              this._mimeType = mimeType;
              utils.checkSupport(internalType);
              this._worker = worker.pipe(new ConvertWorker(internalType));
              worker.lock();
            } catch (e) {
              this._worker = new GenericWorker("error");
              this._worker.error(e);
            }
          }
          StreamHelper.prototype = {
            /**
             * Listen a StreamHelper, accumulate its content and concatenate it into a
             * complete block.
             * @param {Function} updateCb the update callback.
             * @return Promise the promise for the accumulation.
             */
            accumulate: function(updateCb) {
              return accumulate(this, updateCb);
            },
            /**
             * Add a listener on an event triggered on a stream.
             * @param {String} evt the name of the event
             * @param {Function} fn the listener
             * @return {StreamHelper} the current helper.
             */
            on: function(evt, fn) {
              var self2 = this;
              if (evt === "data") {
                this._worker.on(evt, function(chunk) {
                  fn.call(self2, chunk.data, chunk.meta);
                });
              } else {
                this._worker.on(evt, function() {
                  utils.delay(fn, arguments, self2);
                });
              }
              return this;
            },
            /**
             * Resume the flow of chunks.
             * @return {StreamHelper} the current helper.
             */
            resume: function() {
              utils.delay(this._worker.resume, [], this._worker);
              return this;
            },
            /**
             * Pause the flow of chunks.
             * @return {StreamHelper} the current helper.
             */
            pause: function() {
              this._worker.pause();
              return this;
            },
            /**
             * Return a nodejs stream for this helper.
             * @param {Function} updateCb the update callback.
             * @return {NodejsStreamOutputAdapter} the nodejs stream.
             */
            toNodejsStream: function(updateCb) {
              utils.checkSupport("nodestream");
              if (this._outputType !== "nodebuffer") {
                throw new Error(this._outputType + " is not supported by this method");
              }
              return new NodejsStreamOutputAdapter(this, {
                objectMode: this._outputType !== "nodebuffer"
              }, updateCb);
            }
          };
          module3.exports = StreamHelper;
        }, { "../base64": 1, "../external": 6, "../nodejs/NodejsStreamOutputAdapter": 13, "../support": 30, "../utils": 32, "./ConvertWorker": 24, "./GenericWorker": 28 }], 30: [function(require2, module3, exports3) {
          "use strict";
          exports3.base64 = true;
          exports3.array = true;
          exports3.string = true;
          exports3.arraybuffer = typeof ArrayBuffer !== "undefined" && typeof Uint8Array !== "undefined";
          exports3.nodebuffer = typeof Buffer !== "undefined";
          exports3.uint8array = typeof Uint8Array !== "undefined";
          if (typeof ArrayBuffer === "undefined") {
            exports3.blob = false;
          } else {
            var buffer = new ArrayBuffer(0);
            try {
              exports3.blob = new Blob([buffer], {
                type: "application/zip"
              }).size === 0;
            } catch (e) {
              try {
                var Builder = self.BlobBuilder || self.WebKitBlobBuilder || self.MozBlobBuilder || self.MSBlobBuilder;
                var builder = new Builder();
                builder.append(buffer);
                exports3.blob = builder.getBlob("application/zip").size === 0;
              } catch (e2) {
                exports3.blob = false;
              }
            }
          }
          try {
            exports3.nodestream = !!require2("readable-stream").Readable;
          } catch (e) {
            exports3.nodestream = false;
          }
        }, { "readable-stream": 16 }], 31: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("./utils");
          var support = require2("./support");
          var nodejsUtils = require2("./nodejsUtils");
          var GenericWorker = require2("./stream/GenericWorker");
          var _utf8len = new Array(256);
          for (var i = 0; i < 256; i++) {
            _utf8len[i] = i >= 252 ? 6 : i >= 248 ? 5 : i >= 240 ? 4 : i >= 224 ? 3 : i >= 192 ? 2 : 1;
          }
          _utf8len[254] = _utf8len[254] = 1;
          var string2buf = function(str) {
            var buf, c, c2, m_pos, i2, str_len = str.length, buf_len = 0;
            for (m_pos = 0; m_pos < str_len; m_pos++) {
              c = str.charCodeAt(m_pos);
              if ((c & 64512) === 55296 && m_pos + 1 < str_len) {
                c2 = str.charCodeAt(m_pos + 1);
                if ((c2 & 64512) === 56320) {
                  c = 65536 + (c - 55296 << 10) + (c2 - 56320);
                  m_pos++;
                }
              }
              buf_len += c < 128 ? 1 : c < 2048 ? 2 : c < 65536 ? 3 : 4;
            }
            if (support.uint8array) {
              buf = new Uint8Array(buf_len);
            } else {
              buf = new Array(buf_len);
            }
            for (i2 = 0, m_pos = 0; i2 < buf_len; m_pos++) {
              c = str.charCodeAt(m_pos);
              if ((c & 64512) === 55296 && m_pos + 1 < str_len) {
                c2 = str.charCodeAt(m_pos + 1);
                if ((c2 & 64512) === 56320) {
                  c = 65536 + (c - 55296 << 10) + (c2 - 56320);
                  m_pos++;
                }
              }
              if (c < 128) {
                buf[i2++] = c;
              } else if (c < 2048) {
                buf[i2++] = 192 | c >>> 6;
                buf[i2++] = 128 | c & 63;
              } else if (c < 65536) {
                buf[i2++] = 224 | c >>> 12;
                buf[i2++] = 128 | c >>> 6 & 63;
                buf[i2++] = 128 | c & 63;
              } else {
                buf[i2++] = 240 | c >>> 18;
                buf[i2++] = 128 | c >>> 12 & 63;
                buf[i2++] = 128 | c >>> 6 & 63;
                buf[i2++] = 128 | c & 63;
              }
            }
            return buf;
          };
          var utf8border = function(buf, max) {
            var pos;
            max = max || buf.length;
            if (max > buf.length) {
              max = buf.length;
            }
            pos = max - 1;
            while (pos >= 0 && (buf[pos] & 192) === 128) {
              pos--;
            }
            if (pos < 0) {
              return max;
            }
            if (pos === 0) {
              return max;
            }
            return pos + _utf8len[buf[pos]] > max ? pos : max;
          };
          var buf2string = function(buf) {
            var i2, out, c, c_len;
            var len = buf.length;
            var utf16buf = new Array(len * 2);
            for (out = 0, i2 = 0; i2 < len; ) {
              c = buf[i2++];
              if (c < 128) {
                utf16buf[out++] = c;
                continue;
              }
              c_len = _utf8len[c];
              if (c_len > 4) {
                utf16buf[out++] = 65533;
                i2 += c_len - 1;
                continue;
              }
              c &= c_len === 2 ? 31 : c_len === 3 ? 15 : 7;
              while (c_len > 1 && i2 < len) {
                c = c << 6 | buf[i2++] & 63;
                c_len--;
              }
              if (c_len > 1) {
                utf16buf[out++] = 65533;
                continue;
              }
              if (c < 65536) {
                utf16buf[out++] = c;
              } else {
                c -= 65536;
                utf16buf[out++] = 55296 | c >> 10 & 1023;
                utf16buf[out++] = 56320 | c & 1023;
              }
            }
            if (utf16buf.length !== out) {
              if (utf16buf.subarray) {
                utf16buf = utf16buf.subarray(0, out);
              } else {
                utf16buf.length = out;
              }
            }
            return utils.applyFromCharCode(utf16buf);
          };
          exports3.utf8encode = function utf8encode(str) {
            if (support.nodebuffer) {
              return nodejsUtils.newBufferFrom(str, "utf-8");
            }
            return string2buf(str);
          };
          exports3.utf8decode = function utf8decode(buf) {
            if (support.nodebuffer) {
              return utils.transformTo("nodebuffer", buf).toString("utf-8");
            }
            buf = utils.transformTo(support.uint8array ? "uint8array" : "array", buf);
            return buf2string(buf);
          };
          function Utf8DecodeWorker() {
            GenericWorker.call(this, "utf-8 decode");
            this.leftOver = null;
          }
          utils.inherits(Utf8DecodeWorker, GenericWorker);
          Utf8DecodeWorker.prototype.processChunk = function(chunk) {
            var data = utils.transformTo(support.uint8array ? "uint8array" : "array", chunk.data);
            if (this.leftOver && this.leftOver.length) {
              if (support.uint8array) {
                var previousData = data;
                data = new Uint8Array(previousData.length + this.leftOver.length);
                data.set(this.leftOver, 0);
                data.set(previousData, this.leftOver.length);
              } else {
                data = this.leftOver.concat(data);
              }
              this.leftOver = null;
            }
            var nextBoundary = utf8border(data);
            var usableData = data;
            if (nextBoundary !== data.length) {
              if (support.uint8array) {
                usableData = data.subarray(0, nextBoundary);
                this.leftOver = data.subarray(nextBoundary, data.length);
              } else {
                usableData = data.slice(0, nextBoundary);
                this.leftOver = data.slice(nextBoundary, data.length);
              }
            }
            this.push({
              data: exports3.utf8decode(usableData),
              meta: chunk.meta
            });
          };
          Utf8DecodeWorker.prototype.flush = function() {
            if (this.leftOver && this.leftOver.length) {
              this.push({
                data: exports3.utf8decode(this.leftOver),
                meta: {}
              });
              this.leftOver = null;
            }
          };
          exports3.Utf8DecodeWorker = Utf8DecodeWorker;
          function Utf8EncodeWorker() {
            GenericWorker.call(this, "utf-8 encode");
          }
          utils.inherits(Utf8EncodeWorker, GenericWorker);
          Utf8EncodeWorker.prototype.processChunk = function(chunk) {
            this.push({
              data: exports3.utf8encode(chunk.data),
              meta: chunk.meta
            });
          };
          exports3.Utf8EncodeWorker = Utf8EncodeWorker;
        }, { "./nodejsUtils": 14, "./stream/GenericWorker": 28, "./support": 30, "./utils": 32 }], 32: [function(require2, module3, exports3) {
          "use strict";
          var support = require2("./support");
          var base64 = require2("./base64");
          var nodejsUtils = require2("./nodejsUtils");
          var external = require2("./external");
          require2("setimmediate");
          function string2binary(str) {
            var result = null;
            if (support.uint8array) {
              result = new Uint8Array(str.length);
            } else {
              result = new Array(str.length);
            }
            return stringToArrayLike(str, result);
          }
          exports3.newBlob = function(part, type) {
            exports3.checkSupport("blob");
            try {
              return new Blob([part], {
                type
              });
            } catch (e) {
              try {
                var Builder = self.BlobBuilder || self.WebKitBlobBuilder || self.MozBlobBuilder || self.MSBlobBuilder;
                var builder = new Builder();
                builder.append(part);
                return builder.getBlob(type);
              } catch (e2) {
                throw new Error("Bug : can't construct the Blob.");
              }
            }
          };
          function identity(input) {
            return input;
          }
          function stringToArrayLike(str, array) {
            for (var i = 0; i < str.length; ++i) {
              array[i] = str.charCodeAt(i) & 255;
            }
            return array;
          }
          var arrayToStringHelper = {
            /**
             * Transform an array of int into a string, chunk by chunk.
             * See the performances notes on arrayLikeToString.
             * @param {Array|ArrayBuffer|Uint8Array|Buffer} array the array to transform.
             * @param {String} type the type of the array.
             * @param {Integer} chunk the chunk size.
             * @return {String} the resulting string.
             * @throws Error if the chunk is too big for the stack.
             */
            stringifyByChunk: function(array, type, chunk) {
              var result = [], k = 0, len = array.length;
              if (len <= chunk) {
                return String.fromCharCode.apply(null, array);
              }
              while (k < len) {
                if (type === "array" || type === "nodebuffer") {
                  result.push(String.fromCharCode.apply(null, array.slice(k, Math.min(k + chunk, len))));
                } else {
                  result.push(String.fromCharCode.apply(null, array.subarray(k, Math.min(k + chunk, len))));
                }
                k += chunk;
              }
              return result.join("");
            },
            /**
             * Call String.fromCharCode on every item in the array.
             * This is the naive implementation, which generate A LOT of intermediate string.
             * This should be used when everything else fail.
             * @param {Array|ArrayBuffer|Uint8Array|Buffer} array the array to transform.
             * @return {String} the result.
             */
            stringifyByChar: function(array) {
              var resultStr = "";
              for (var i = 0; i < array.length; i++) {
                resultStr += String.fromCharCode(array[i]);
              }
              return resultStr;
            },
            applyCanBeUsed: {
              /**
               * true if the browser accepts to use String.fromCharCode on Uint8Array
               */
              uint8array: (function() {
                try {
                  return support.uint8array && String.fromCharCode.apply(null, new Uint8Array(1)).length === 1;
                } catch (e) {
                  return false;
                }
              })(),
              /**
               * true if the browser accepts to use String.fromCharCode on nodejs Buffer.
               */
              nodebuffer: (function() {
                try {
                  return support.nodebuffer && String.fromCharCode.apply(null, nodejsUtils.allocBuffer(1)).length === 1;
                } catch (e) {
                  return false;
                }
              })()
            }
          };
          function arrayLikeToString(array) {
            var chunk = 65536, type = exports3.getTypeOf(array), canUseApply = true;
            if (type === "uint8array") {
              canUseApply = arrayToStringHelper.applyCanBeUsed.uint8array;
            } else if (type === "nodebuffer") {
              canUseApply = arrayToStringHelper.applyCanBeUsed.nodebuffer;
            }
            if (canUseApply) {
              while (chunk > 1) {
                try {
                  return arrayToStringHelper.stringifyByChunk(array, type, chunk);
                } catch (e) {
                  chunk = Math.floor(chunk / 2);
                }
              }
            }
            return arrayToStringHelper.stringifyByChar(array);
          }
          exports3.applyFromCharCode = arrayLikeToString;
          function arrayLikeToArrayLike(arrayFrom, arrayTo) {
            for (var i = 0; i < arrayFrom.length; i++) {
              arrayTo[i] = arrayFrom[i];
            }
            return arrayTo;
          }
          var transform = {};
          transform["string"] = {
            "string": identity,
            "array": function(input) {
              return stringToArrayLike(input, new Array(input.length));
            },
            "arraybuffer": function(input) {
              return transform["string"]["uint8array"](input).buffer;
            },
            "uint8array": function(input) {
              return stringToArrayLike(input, new Uint8Array(input.length));
            },
            "nodebuffer": function(input) {
              return stringToArrayLike(input, nodejsUtils.allocBuffer(input.length));
            }
          };
          transform["array"] = {
            "string": arrayLikeToString,
            "array": identity,
            "arraybuffer": function(input) {
              return new Uint8Array(input).buffer;
            },
            "uint8array": function(input) {
              return new Uint8Array(input);
            },
            "nodebuffer": function(input) {
              return nodejsUtils.newBufferFrom(input);
            }
          };
          transform["arraybuffer"] = {
            "string": function(input) {
              return arrayLikeToString(new Uint8Array(input));
            },
            "array": function(input) {
              return arrayLikeToArrayLike(new Uint8Array(input), new Array(input.byteLength));
            },
            "arraybuffer": identity,
            "uint8array": function(input) {
              return new Uint8Array(input);
            },
            "nodebuffer": function(input) {
              return nodejsUtils.newBufferFrom(new Uint8Array(input));
            }
          };
          transform["uint8array"] = {
            "string": arrayLikeToString,
            "array": function(input) {
              return arrayLikeToArrayLike(input, new Array(input.length));
            },
            "arraybuffer": function(input) {
              return input.buffer;
            },
            "uint8array": identity,
            "nodebuffer": function(input) {
              return nodejsUtils.newBufferFrom(input);
            }
          };
          transform["nodebuffer"] = {
            "string": arrayLikeToString,
            "array": function(input) {
              return arrayLikeToArrayLike(input, new Array(input.length));
            },
            "arraybuffer": function(input) {
              return transform["nodebuffer"]["uint8array"](input).buffer;
            },
            "uint8array": function(input) {
              return arrayLikeToArrayLike(input, new Uint8Array(input.length));
            },
            "nodebuffer": identity
          };
          exports3.transformTo = function(outputType, input) {
            if (!input) {
              input = "";
            }
            if (!outputType) {
              return input;
            }
            exports3.checkSupport(outputType);
            var inputType = exports3.getTypeOf(input);
            var result = transform[inputType][outputType](input);
            return result;
          };
          exports3.resolve = function(path) {
            var parts = path.split("/");
            var result = [];
            for (var index = 0; index < parts.length; index++) {
              var part = parts[index];
              if (part === "." || part === "" && index !== 0 && index !== parts.length - 1) {
                continue;
              } else if (part === "..") {
                result.pop();
              } else {
                result.push(part);
              }
            }
            return result.join("/");
          };
          exports3.getTypeOf = function(input) {
            if (typeof input === "string") {
              return "string";
            }
            var proto = Object.prototype.toString.call(input);
            if (proto === "[object Array]") {
              return "array";
            }
            if (support.nodebuffer && nodejsUtils.isBuffer(input)) {
              return "nodebuffer";
            }
            if (support.uint8array && proto === "[object Uint8Array]") {
              return "uint8array";
            }
            if (support.arraybuffer && proto === "[object ArrayBuffer]") {
              return "arraybuffer";
            }
          };
          exports3.checkSupport = function(type) {
            var supported = support[type.toLowerCase()];
            if (!supported) {
              throw new Error(type + " is not supported by this platform");
            }
          };
          exports3.MAX_VALUE_16BITS = 65535;
          exports3.MAX_VALUE_32BITS = -1;
          exports3.pretty = function(str) {
            var res = "", code, i;
            for (i = 0; i < (str || "").length; i++) {
              code = str.charCodeAt(i);
              res += "\\x" + (code < 16 ? "0" : "") + code.toString(16).toUpperCase();
            }
            return res;
          };
          exports3.delay = function(callback, args, self2) {
            setImmediate(function() {
              callback.apply(self2 || null, args || []);
            });
          };
          exports3.inherits = function(ctor, superCtor) {
            var Obj = function() {
            };
            Obj.prototype = superCtor.prototype;
            ctor.prototype = new Obj();
          };
          exports3.extend = function() {
            var result = {}, i, attr;
            for (i = 0; i < arguments.length; i++) {
              for (attr in arguments[i]) {
                if (Object.prototype.hasOwnProperty.call(arguments[i], attr) && typeof result[attr] === "undefined") {
                  result[attr] = arguments[i][attr];
                }
              }
            }
            return result;
          };
          exports3.prepareContent = function(name, inputData, isBinary, isOptimizedBinaryString, isBase64) {
            var promise = external.Promise.resolve(inputData).then(function(data) {
              var isBlob = support.blob && (data instanceof Blob || ["[object File]", "[object Blob]"].indexOf(Object.prototype.toString.call(data)) !== -1);
              if (isBlob) {
                if (typeof Blob.prototype.arrayBuffer !== "undefined") {
                  return data.arrayBuffer();
                } else if (typeof FileReader !== "undefined") {
                  return new external.Promise(function(resolve, reject) {
                    var reader = new FileReader();
                    reader.onload = function(e) {
                      resolve(e.target.result);
                    };
                    reader.onerror = function(e) {
                      reject(e.target.error);
                    };
                    reader.readAsArrayBuffer(data);
                  });
                } else {
                  return external.Promise.reject(
                    new Error(name + " is a Blob, but we have no way of reading it.")
                  );
                }
              }
              return data;
            });
            return promise.then(function(data) {
              var dataType = exports3.getTypeOf(data);
              if (!dataType) {
                return external.Promise.reject(
                  new Error("Can't read the data of '" + name + "'. Is it in a supported JavaScript type (String, Blob, ArrayBuffer, etc) ?")
                );
              }
              if (dataType === "arraybuffer") {
                data = exports3.transformTo("uint8array", data);
              } else if (dataType === "string") {
                if (isBase64) {
                  data = base64.decode(data);
                } else if (isBinary) {
                  if (isOptimizedBinaryString !== true) {
                    data = string2binary(data);
                  }
                }
              }
              return data;
            });
          };
        }, { "./base64": 1, "./external": 6, "./nodejsUtils": 14, "./support": 30, "setimmediate": 54 }], 33: [function(require2, module3, exports3) {
          "use strict";
          var readerFor = require2("./reader/readerFor");
          var utils = require2("./utils");
          var sig = require2("./signature");
          var ZipEntry = require2("./zipEntry");
          var support = require2("./support");
          function ZipEntries(loadOptions) {
            this.files = [];
            this.loadOptions = loadOptions;
          }
          ZipEntries.prototype = {
            /**
             * Check that the reader is on the specified signature.
             * @param {string} expectedSignature the expected signature.
             * @throws {Error} if it is an other signature.
             */
            checkSignature: function(expectedSignature) {
              if (!this.reader.readAndCheckSignature(expectedSignature)) {
                this.reader.index -= 4;
                var signature = this.reader.readString(4);
                throw new Error("Corrupted zip or bug: unexpected signature (" + utils.pretty(signature) + ", expected " + utils.pretty(expectedSignature) + ")");
              }
            },
            /**
             * Check if the given signature is at the given index.
             * @param {number} askedIndex the index to check.
             * @param {string} expectedSignature the signature to expect.
             * @return {boolean} true if the signature is here, false otherwise.
             */
            isSignature: function(askedIndex, expectedSignature) {
              var currentIndex = this.reader.index;
              this.reader.setIndex(askedIndex);
              var signature = this.reader.readString(4);
              var result = signature === expectedSignature;
              this.reader.setIndex(currentIndex);
              return result;
            },
            /**
             * Read the end of the central directory.
             */
            readBlockEndOfCentral: function() {
              this.diskNumber = this.reader.readInt(2);
              this.diskWithCentralDirStart = this.reader.readInt(2);
              this.centralDirRecordsOnThisDisk = this.reader.readInt(2);
              this.centralDirRecords = this.reader.readInt(2);
              this.centralDirSize = this.reader.readInt(4);
              this.centralDirOffset = this.reader.readInt(4);
              this.zipCommentLength = this.reader.readInt(2);
              var zipComment = this.reader.readData(this.zipCommentLength);
              var decodeParamType = support.uint8array ? "uint8array" : "array";
              var decodeContent = utils.transformTo(decodeParamType, zipComment);
              this.zipComment = this.loadOptions.decodeFileName(decodeContent);
            },
            /**
             * Read the end of the Zip 64 central directory.
             * Not merged with the method readEndOfCentral :
             * The end of central can coexist with its Zip64 brother,
             * I don't want to read the wrong number of bytes !
             */
            readBlockZip64EndOfCentral: function() {
              this.zip64EndOfCentralSize = this.reader.readInt(8);
              this.reader.skip(4);
              this.diskNumber = this.reader.readInt(4);
              this.diskWithCentralDirStart = this.reader.readInt(4);
              this.centralDirRecordsOnThisDisk = this.reader.readInt(8);
              this.centralDirRecords = this.reader.readInt(8);
              this.centralDirSize = this.reader.readInt(8);
              this.centralDirOffset = this.reader.readInt(8);
              this.zip64ExtensibleData = {};
              var extraDataSize = this.zip64EndOfCentralSize - 44, index = 0, extraFieldId, extraFieldLength, extraFieldValue;
              while (index < extraDataSize) {
                extraFieldId = this.reader.readInt(2);
                extraFieldLength = this.reader.readInt(4);
                extraFieldValue = this.reader.readData(extraFieldLength);
                this.zip64ExtensibleData[extraFieldId] = {
                  id: extraFieldId,
                  length: extraFieldLength,
                  value: extraFieldValue
                };
              }
            },
            /**
             * Read the end of the Zip 64 central directory locator.
             */
            readBlockZip64EndOfCentralLocator: function() {
              this.diskWithZip64CentralDirStart = this.reader.readInt(4);
              this.relativeOffsetEndOfZip64CentralDir = this.reader.readInt(8);
              this.disksCount = this.reader.readInt(4);
              if (this.disksCount > 1) {
                throw new Error("Multi-volumes zip are not supported");
              }
            },
            /**
             * Read the local files, based on the offset read in the central part.
             */
            readLocalFiles: function() {
              var i, file;
              for (i = 0; i < this.files.length; i++) {
                file = this.files[i];
                this.reader.setIndex(file.localHeaderOffset);
                this.checkSignature(sig.LOCAL_FILE_HEADER);
                file.readLocalPart(this.reader);
                file.handleUTF8();
                file.processAttributes();
              }
            },
            /**
             * Read the central directory.
             */
            readCentralDir: function() {
              var file;
              this.reader.setIndex(this.centralDirOffset);
              while (this.reader.readAndCheckSignature(sig.CENTRAL_FILE_HEADER)) {
                file = new ZipEntry({
                  zip64: this.zip64
                }, this.loadOptions);
                file.readCentralPart(this.reader);
                this.files.push(file);
              }
              if (this.centralDirRecords !== this.files.length) {
                if (this.centralDirRecords !== 0 && this.files.length === 0) {
                  throw new Error("Corrupted zip or bug: expected " + this.centralDirRecords + " records in central dir, got " + this.files.length);
                } else {
                }
              }
            },
            /**
             * Read the end of central directory.
             */
            readEndOfCentral: function() {
              var offset = this.reader.lastIndexOfSignature(sig.CENTRAL_DIRECTORY_END);
              if (offset < 0) {
                var isGarbage = !this.isSignature(0, sig.LOCAL_FILE_HEADER);
                if (isGarbage) {
                  throw new Error("Can't find end of central directory : is this a zip file ? If it is, see https://stuk.github.io/jszip/documentation/howto/read_zip.html");
                } else {
                  throw new Error("Corrupted zip: can't find end of central directory");
                }
              }
              this.reader.setIndex(offset);
              var endOfCentralDirOffset = offset;
              this.checkSignature(sig.CENTRAL_DIRECTORY_END);
              this.readBlockEndOfCentral();
              if (this.diskNumber === utils.MAX_VALUE_16BITS || this.diskWithCentralDirStart === utils.MAX_VALUE_16BITS || this.centralDirRecordsOnThisDisk === utils.MAX_VALUE_16BITS || this.centralDirRecords === utils.MAX_VALUE_16BITS || this.centralDirSize === utils.MAX_VALUE_32BITS || this.centralDirOffset === utils.MAX_VALUE_32BITS) {
                this.zip64 = true;
                offset = this.reader.lastIndexOfSignature(sig.ZIP64_CENTRAL_DIRECTORY_LOCATOR);
                if (offset < 0) {
                  throw new Error("Corrupted zip: can't find the ZIP64 end of central directory locator");
                }
                this.reader.setIndex(offset);
                this.checkSignature(sig.ZIP64_CENTRAL_DIRECTORY_LOCATOR);
                this.readBlockZip64EndOfCentralLocator();
                if (!this.isSignature(this.relativeOffsetEndOfZip64CentralDir, sig.ZIP64_CENTRAL_DIRECTORY_END)) {
                  this.relativeOffsetEndOfZip64CentralDir = this.reader.lastIndexOfSignature(sig.ZIP64_CENTRAL_DIRECTORY_END);
                  if (this.relativeOffsetEndOfZip64CentralDir < 0) {
                    throw new Error("Corrupted zip: can't find the ZIP64 end of central directory");
                  }
                }
                this.reader.setIndex(this.relativeOffsetEndOfZip64CentralDir);
                this.checkSignature(sig.ZIP64_CENTRAL_DIRECTORY_END);
                this.readBlockZip64EndOfCentral();
              }
              var expectedEndOfCentralDirOffset = this.centralDirOffset + this.centralDirSize;
              if (this.zip64) {
                expectedEndOfCentralDirOffset += 20;
                expectedEndOfCentralDirOffset += 12 + this.zip64EndOfCentralSize;
              }
              var extraBytes = endOfCentralDirOffset - expectedEndOfCentralDirOffset;
              if (extraBytes > 0) {
                if (this.isSignature(endOfCentralDirOffset, sig.CENTRAL_FILE_HEADER)) {
                } else {
                  this.reader.zero = extraBytes;
                }
              } else if (extraBytes < 0) {
                throw new Error("Corrupted zip: missing " + Math.abs(extraBytes) + " bytes.");
              }
            },
            prepareReader: function(data) {
              this.reader = readerFor(data);
            },
            /**
             * Read a zip file and create ZipEntries.
             * @param {String|ArrayBuffer|Uint8Array|Buffer} data the binary string representing a zip file.
             */
            load: function(data) {
              this.prepareReader(data);
              this.readEndOfCentral();
              this.readCentralDir();
              this.readLocalFiles();
            }
          };
          module3.exports = ZipEntries;
        }, { "./reader/readerFor": 22, "./signature": 23, "./support": 30, "./utils": 32, "./zipEntry": 34 }], 34: [function(require2, module3, exports3) {
          "use strict";
          var readerFor = require2("./reader/readerFor");
          var utils = require2("./utils");
          var CompressedObject = require2("./compressedObject");
          var crc32fn = require2("./crc32");
          var utf8 = require2("./utf8");
          var compressions = require2("./compressions");
          var support = require2("./support");
          var MADE_BY_DOS = 0;
          var MADE_BY_UNIX = 3;
          var findCompression = function(compressionMethod) {
            for (var method in compressions) {
              if (!Object.prototype.hasOwnProperty.call(compressions, method)) {
                continue;
              }
              if (compressions[method].magic === compressionMethod) {
                return compressions[method];
              }
            }
            return null;
          };
          function ZipEntry(options, loadOptions) {
            this.options = options;
            this.loadOptions = loadOptions;
          }
          ZipEntry.prototype = {
            /**
             * say if the file is encrypted.
             * @return {boolean} true if the file is encrypted, false otherwise.
             */
            isEncrypted: function() {
              return (this.bitFlag & 1) === 1;
            },
            /**
             * say if the file has utf-8 filename/comment.
             * @return {boolean} true if the filename/comment is in utf-8, false otherwise.
             */
            useUTF8: function() {
              return (this.bitFlag & 2048) === 2048;
            },
            /**
             * Read the local part of a zip file and add the info in this object.
             * @param {DataReader} reader the reader to use.
             */
            readLocalPart: function(reader) {
              var compression, localExtraFieldsLength;
              reader.skip(22);
              this.fileNameLength = reader.readInt(2);
              localExtraFieldsLength = reader.readInt(2);
              this.fileName = reader.readData(this.fileNameLength);
              reader.skip(localExtraFieldsLength);
              if (this.compressedSize === -1 || this.uncompressedSize === -1) {
                throw new Error("Bug or corrupted zip : didn't get enough information from the central directory (compressedSize === -1 || uncompressedSize === -1)");
              }
              compression = findCompression(this.compressionMethod);
              if (compression === null) {
                throw new Error("Corrupted zip : compression " + utils.pretty(this.compressionMethod) + " unknown (inner file : " + utils.transformTo("string", this.fileName) + ")");
              }
              this.decompressed = new CompressedObject(this.compressedSize, this.uncompressedSize, this.crc32, compression, reader.readData(this.compressedSize));
            },
            /**
             * Read the central part of a zip file and add the info in this object.
             * @param {DataReader} reader the reader to use.
             */
            readCentralPart: function(reader) {
              this.versionMadeBy = reader.readInt(2);
              reader.skip(2);
              this.bitFlag = reader.readInt(2);
              this.compressionMethod = reader.readString(2);
              this.date = reader.readDate();
              this.crc32 = reader.readInt(4);
              this.compressedSize = reader.readInt(4);
              this.uncompressedSize = reader.readInt(4);
              var fileNameLength = reader.readInt(2);
              this.extraFieldsLength = reader.readInt(2);
              this.fileCommentLength = reader.readInt(2);
              this.diskNumberStart = reader.readInt(2);
              this.internalFileAttributes = reader.readInt(2);
              this.externalFileAttributes = reader.readInt(4);
              this.localHeaderOffset = reader.readInt(4);
              if (this.isEncrypted()) {
                throw new Error("Encrypted zip are not supported");
              }
              reader.skip(fileNameLength);
              this.readExtraFields(reader);
              this.parseZIP64ExtraField(reader);
              this.fileComment = reader.readData(this.fileCommentLength);
            },
            /**
             * Parse the external file attributes and get the unix/dos permissions.
             */
            processAttributes: function() {
              this.unixPermissions = null;
              this.dosPermissions = null;
              var madeBy = this.versionMadeBy >> 8;
              this.dir = this.externalFileAttributes & 16 ? true : false;
              if (madeBy === MADE_BY_DOS) {
                this.dosPermissions = this.externalFileAttributes & 63;
              }
              if (madeBy === MADE_BY_UNIX) {
                this.unixPermissions = this.externalFileAttributes >> 16 & 65535;
              }
              if (!this.dir && this.fileNameStr.slice(-1) === "/") {
                this.dir = true;
              }
            },
            /**
             * Parse the ZIP64 extra field and merge the info in the current ZipEntry.
             * @param {DataReader} reader the reader to use.
             */
            parseZIP64ExtraField: function() {
              if (!this.extraFields[1]) {
                return;
              }
              var extraReader = readerFor(this.extraFields[1].value);
              if (this.uncompressedSize === utils.MAX_VALUE_32BITS) {
                this.uncompressedSize = extraReader.readInt(8);
              }
              if (this.compressedSize === utils.MAX_VALUE_32BITS) {
                this.compressedSize = extraReader.readInt(8);
              }
              if (this.localHeaderOffset === utils.MAX_VALUE_32BITS) {
                this.localHeaderOffset = extraReader.readInt(8);
              }
              if (this.diskNumberStart === utils.MAX_VALUE_32BITS) {
                this.diskNumberStart = extraReader.readInt(4);
              }
            },
            /**
             * Read the central part of a zip file and add the info in this object.
             * @param {DataReader} reader the reader to use.
             */
            readExtraFields: function(reader) {
              var end = reader.index + this.extraFieldsLength, extraFieldId, extraFieldLength, extraFieldValue;
              if (!this.extraFields) {
                this.extraFields = {};
              }
              while (reader.index + 4 < end) {
                extraFieldId = reader.readInt(2);
                extraFieldLength = reader.readInt(2);
                extraFieldValue = reader.readData(extraFieldLength);
                this.extraFields[extraFieldId] = {
                  id: extraFieldId,
                  length: extraFieldLength,
                  value: extraFieldValue
                };
              }
              reader.setIndex(end);
            },
            /**
             * Apply an UTF8 transformation if needed.
             */
            handleUTF8: function() {
              var decodeParamType = support.uint8array ? "uint8array" : "array";
              if (this.useUTF8()) {
                this.fileNameStr = utf8.utf8decode(this.fileName);
                this.fileCommentStr = utf8.utf8decode(this.fileComment);
              } else {
                var upath = this.findExtraFieldUnicodePath();
                if (upath !== null) {
                  this.fileNameStr = upath;
                } else {
                  var fileNameByteArray = utils.transformTo(decodeParamType, this.fileName);
                  this.fileNameStr = this.loadOptions.decodeFileName(fileNameByteArray);
                }
                var ucomment = this.findExtraFieldUnicodeComment();
                if (ucomment !== null) {
                  this.fileCommentStr = ucomment;
                } else {
                  var commentByteArray = utils.transformTo(decodeParamType, this.fileComment);
                  this.fileCommentStr = this.loadOptions.decodeFileName(commentByteArray);
                }
              }
            },
            /**
             * Find the unicode path declared in the extra field, if any.
             * @return {String} the unicode path, null otherwise.
             */
            findExtraFieldUnicodePath: function() {
              var upathField = this.extraFields[28789];
              if (upathField) {
                var extraReader = readerFor(upathField.value);
                if (extraReader.readInt(1) !== 1) {
                  return null;
                }
                if (crc32fn(this.fileName) !== extraReader.readInt(4)) {
                  return null;
                }
                return utf8.utf8decode(extraReader.readData(upathField.length - 5));
              }
              return null;
            },
            /**
             * Find the unicode comment declared in the extra field, if any.
             * @return {String} the unicode comment, null otherwise.
             */
            findExtraFieldUnicodeComment: function() {
              var ucommentField = this.extraFields[25461];
              if (ucommentField) {
                var extraReader = readerFor(ucommentField.value);
                if (extraReader.readInt(1) !== 1) {
                  return null;
                }
                if (crc32fn(this.fileComment) !== extraReader.readInt(4)) {
                  return null;
                }
                return utf8.utf8decode(extraReader.readData(ucommentField.length - 5));
              }
              return null;
            }
          };
          module3.exports = ZipEntry;
        }, { "./compressedObject": 2, "./compressions": 3, "./crc32": 4, "./reader/readerFor": 22, "./support": 30, "./utf8": 31, "./utils": 32 }], 35: [function(require2, module3, exports3) {
          "use strict";
          var StreamHelper = require2("./stream/StreamHelper");
          var DataWorker = require2("./stream/DataWorker");
          var utf8 = require2("./utf8");
          var CompressedObject = require2("./compressedObject");
          var GenericWorker = require2("./stream/GenericWorker");
          var ZipObject = function(name, data, options) {
            this.name = name;
            this.dir = options.dir;
            this.date = options.date;
            this.comment = options.comment;
            this.unixPermissions = options.unixPermissions;
            this.dosPermissions = options.dosPermissions;
            this._data = data;
            this._dataBinary = options.binary;
            this.options = {
              compression: options.compression,
              compressionOptions: options.compressionOptions
            };
          };
          ZipObject.prototype = {
            /**
             * Create an internal stream for the content of this object.
             * @param {String} type the type of each chunk.
             * @return StreamHelper the stream.
             */
            internalStream: function(type) {
              var result = null, outputType = "string";
              try {
                if (!type) {
                  throw new Error("No output type specified.");
                }
                outputType = type.toLowerCase();
                var askUnicodeString = outputType === "string" || outputType === "text";
                if (outputType === "binarystring" || outputType === "text") {
                  outputType = "string";
                }
                result = this._decompressWorker();
                var isUnicodeString = !this._dataBinary;
                if (isUnicodeString && !askUnicodeString) {
                  result = result.pipe(new utf8.Utf8EncodeWorker());
                }
                if (!isUnicodeString && askUnicodeString) {
                  result = result.pipe(new utf8.Utf8DecodeWorker());
                }
              } catch (e) {
                result = new GenericWorker("error");
                result.error(e);
              }
              return new StreamHelper(result, outputType, "");
            },
            /**
             * Prepare the content in the asked type.
             * @param {String} type the type of the result.
             * @param {Function} onUpdate a function to call on each internal update.
             * @return Promise the promise of the result.
             */
            async: function(type, onUpdate) {
              return this.internalStream(type).accumulate(onUpdate);
            },
            /**
             * Prepare the content as a nodejs stream.
             * @param {String} type the type of each chunk.
             * @param {Function} onUpdate a function to call on each internal update.
             * @return Stream the stream.
             */
            nodeStream: function(type, onUpdate) {
              return this.internalStream(type || "nodebuffer").toNodejsStream(onUpdate);
            },
            /**
             * Return a worker for the compressed content.
             * @private
             * @param {Object} compression the compression object to use.
             * @param {Object} compressionOptions the options to use when compressing.
             * @return Worker the worker.
             */
            _compressWorker: function(compression, compressionOptions) {
              if (this._data instanceof CompressedObject && this._data.compression.magic === compression.magic) {
                return this._data.getCompressedWorker();
              } else {
                var result = this._decompressWorker();
                if (!this._dataBinary) {
                  result = result.pipe(new utf8.Utf8EncodeWorker());
                }
                return CompressedObject.createWorkerFrom(result, compression, compressionOptions);
              }
            },
            /**
             * Return a worker for the decompressed content.
             * @private
             * @return Worker the worker.
             */
            _decompressWorker: function() {
              if (this._data instanceof CompressedObject) {
                return this._data.getContentWorker();
              } else if (this._data instanceof GenericWorker) {
                return this._data;
              } else {
                return new DataWorker(this._data);
              }
            }
          };
          var removedMethods = ["asText", "asBinary", "asNodeBuffer", "asUint8Array", "asArrayBuffer"];
          var removedFn = function() {
            throw new Error("This method has been removed in JSZip 3.0, please check the upgrade guide.");
          };
          for (var i = 0; i < removedMethods.length; i++) {
            ZipObject.prototype[removedMethods[i]] = removedFn;
          }
          module3.exports = ZipObject;
        }, { "./compressedObject": 2, "./stream/DataWorker": 27, "./stream/GenericWorker": 28, "./stream/StreamHelper": 29, "./utf8": 31 }], 36: [function(require2, module3, exports3) {
          (function(global2) {
            "use strict";
            var Mutation = global2.MutationObserver || global2.WebKitMutationObserver;
            var scheduleDrain;
            {
              if (Mutation) {
                var called = 0;
                var observer = new Mutation(nextTick);
                var element = global2.document.createTextNode("");
                observer.observe(element, {
                  characterData: true
                });
                scheduleDrain = function() {
                  element.data = called = ++called % 2;
                };
              } else if (!global2.setImmediate && typeof global2.MessageChannel !== "undefined") {
                var channel = new global2.MessageChannel();
                channel.port1.onmessage = nextTick;
                scheduleDrain = function() {
                  channel.port2.postMessage(0);
                };
              } else if ("document" in global2 && "onreadystatechange" in global2.document.createElement("script")) {
                scheduleDrain = function() {
                  var scriptEl = global2.document.createElement("script");
                  scriptEl.onreadystatechange = function() {
                    nextTick();
                    scriptEl.onreadystatechange = null;
                    scriptEl.parentNode.removeChild(scriptEl);
                    scriptEl = null;
                  };
                  global2.document.documentElement.appendChild(scriptEl);
                };
              } else {
                scheduleDrain = function() {
                  setTimeout(nextTick, 0);
                };
              }
            }
            var draining;
            var queue = [];
            function nextTick() {
              draining = true;
              var i, oldQueue;
              var len = queue.length;
              while (len) {
                oldQueue = queue;
                queue = [];
                i = -1;
                while (++i < len) {
                  oldQueue[i]();
                }
                len = queue.length;
              }
              draining = false;
            }
            module3.exports = immediate;
            function immediate(task) {
              if (queue.push(task) === 1 && !draining) {
                scheduleDrain();
              }
            }
          }).call(this, typeof global !== "undefined" ? global : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : {});
        }, {}], 37: [function(require2, module3, exports3) {
          "use strict";
          var immediate = require2("immediate");
          function INTERNAL() {
          }
          var handlers = {};
          var REJECTED = ["REJECTED"];
          var FULFILLED = ["FULFILLED"];
          var PENDING = ["PENDING"];
          module3.exports = Promise2;
          function Promise2(resolver) {
            if (typeof resolver !== "function") {
              throw new TypeError("resolver must be a function");
            }
            this.state = PENDING;
            this.queue = [];
            this.outcome = void 0;
            if (resolver !== INTERNAL) {
              safelyResolveThenable(this, resolver);
            }
          }
          Promise2.prototype["finally"] = function(callback) {
            if (typeof callback !== "function") {
              return this;
            }
            var p = this.constructor;
            return this.then(resolve2, reject2);
            function resolve2(value) {
              function yes() {
                return value;
              }
              return p.resolve(callback()).then(yes);
            }
            function reject2(reason) {
              function no() {
                throw reason;
              }
              return p.resolve(callback()).then(no);
            }
          };
          Promise2.prototype["catch"] = function(onRejected) {
            return this.then(null, onRejected);
          };
          Promise2.prototype.then = function(onFulfilled, onRejected) {
            if (typeof onFulfilled !== "function" && this.state === FULFILLED || typeof onRejected !== "function" && this.state === REJECTED) {
              return this;
            }
            var promise = new this.constructor(INTERNAL);
            if (this.state !== PENDING) {
              var resolver = this.state === FULFILLED ? onFulfilled : onRejected;
              unwrap(promise, resolver, this.outcome);
            } else {
              this.queue.push(new QueueItem(promise, onFulfilled, onRejected));
            }
            return promise;
          };
          function QueueItem(promise, onFulfilled, onRejected) {
            this.promise = promise;
            if (typeof onFulfilled === "function") {
              this.onFulfilled = onFulfilled;
              this.callFulfilled = this.otherCallFulfilled;
            }
            if (typeof onRejected === "function") {
              this.onRejected = onRejected;
              this.callRejected = this.otherCallRejected;
            }
          }
          QueueItem.prototype.callFulfilled = function(value) {
            handlers.resolve(this.promise, value);
          };
          QueueItem.prototype.otherCallFulfilled = function(value) {
            unwrap(this.promise, this.onFulfilled, value);
          };
          QueueItem.prototype.callRejected = function(value) {
            handlers.reject(this.promise, value);
          };
          QueueItem.prototype.otherCallRejected = function(value) {
            unwrap(this.promise, this.onRejected, value);
          };
          function unwrap(promise, func, value) {
            immediate(function() {
              var returnValue;
              try {
                returnValue = func(value);
              } catch (e) {
                return handlers.reject(promise, e);
              }
              if (returnValue === promise) {
                handlers.reject(promise, new TypeError("Cannot resolve promise with itself"));
              } else {
                handlers.resolve(promise, returnValue);
              }
            });
          }
          handlers.resolve = function(self2, value) {
            var result = tryCatch(getThen, value);
            if (result.status === "error") {
              return handlers.reject(self2, result.value);
            }
            var thenable = result.value;
            if (thenable) {
              safelyResolveThenable(self2, thenable);
            } else {
              self2.state = FULFILLED;
              self2.outcome = value;
              var i = -1;
              var len = self2.queue.length;
              while (++i < len) {
                self2.queue[i].callFulfilled(value);
              }
            }
            return self2;
          };
          handlers.reject = function(self2, error) {
            self2.state = REJECTED;
            self2.outcome = error;
            var i = -1;
            var len = self2.queue.length;
            while (++i < len) {
              self2.queue[i].callRejected(error);
            }
            return self2;
          };
          function getThen(obj) {
            var then = obj && obj.then;
            if (obj && (typeof obj === "object" || typeof obj === "function") && typeof then === "function") {
              return function appyThen() {
                then.apply(obj, arguments);
              };
            }
          }
          function safelyResolveThenable(self2, thenable) {
            var called = false;
            function onError(value) {
              if (called) {
                return;
              }
              called = true;
              handlers.reject(self2, value);
            }
            function onSuccess(value) {
              if (called) {
                return;
              }
              called = true;
              handlers.resolve(self2, value);
            }
            function tryToUnwrap() {
              thenable(onSuccess, onError);
            }
            var result = tryCatch(tryToUnwrap);
            if (result.status === "error") {
              onError(result.value);
            }
          }
          function tryCatch(func, value) {
            var out = {};
            try {
              out.value = func(value);
              out.status = "success";
            } catch (e) {
              out.status = "error";
              out.value = e;
            }
            return out;
          }
          Promise2.resolve = resolve;
          function resolve(value) {
            if (value instanceof this) {
              return value;
            }
            return handlers.resolve(new this(INTERNAL), value);
          }
          Promise2.reject = reject;
          function reject(reason) {
            var promise = new this(INTERNAL);
            return handlers.reject(promise, reason);
          }
          Promise2.all = all;
          function all(iterable) {
            var self2 = this;
            if (Object.prototype.toString.call(iterable) !== "[object Array]") {
              return this.reject(new TypeError("must be an array"));
            }
            var len = iterable.length;
            var called = false;
            if (!len) {
              return this.resolve([]);
            }
            var values = new Array(len);
            var resolved = 0;
            var i = -1;
            var promise = new this(INTERNAL);
            while (++i < len) {
              allResolver(iterable[i], i);
            }
            return promise;
            function allResolver(value, i2) {
              self2.resolve(value).then(resolveFromAll, function(error) {
                if (!called) {
                  called = true;
                  handlers.reject(promise, error);
                }
              });
              function resolveFromAll(outValue) {
                values[i2] = outValue;
                if (++resolved === len && !called) {
                  called = true;
                  handlers.resolve(promise, values);
                }
              }
            }
          }
          Promise2.race = race;
          function race(iterable) {
            var self2 = this;
            if (Object.prototype.toString.call(iterable) !== "[object Array]") {
              return this.reject(new TypeError("must be an array"));
            }
            var len = iterable.length;
            var called = false;
            if (!len) {
              return this.resolve([]);
            }
            var i = -1;
            var promise = new this(INTERNAL);
            while (++i < len) {
              resolver(iterable[i]);
            }
            return promise;
            function resolver(value) {
              self2.resolve(value).then(function(response) {
                if (!called) {
                  called = true;
                  handlers.resolve(promise, response);
                }
              }, function(error) {
                if (!called) {
                  called = true;
                  handlers.reject(promise, error);
                }
              });
            }
          }
        }, { "immediate": 36 }], 38: [function(require2, module3, exports3) {
          "use strict";
          var assign = require2("./lib/utils/common").assign;
          var deflate = require2("./lib/deflate");
          var inflate = require2("./lib/inflate");
          var constants = require2("./lib/zlib/constants");
          var pako = {};
          assign(pako, deflate, inflate, constants);
          module3.exports = pako;
        }, { "./lib/deflate": 39, "./lib/inflate": 40, "./lib/utils/common": 41, "./lib/zlib/constants": 44 }], 39: [function(require2, module3, exports3) {
          "use strict";
          var zlib_deflate = require2("./zlib/deflate");
          var utils = require2("./utils/common");
          var strings = require2("./utils/strings");
          var msg = require2("./zlib/messages");
          var ZStream = require2("./zlib/zstream");
          var toString = Object.prototype.toString;
          var Z_NO_FLUSH = 0;
          var Z_FINISH = 4;
          var Z_OK = 0;
          var Z_STREAM_END = 1;
          var Z_SYNC_FLUSH = 2;
          var Z_DEFAULT_COMPRESSION = -1;
          var Z_DEFAULT_STRATEGY = 0;
          var Z_DEFLATED = 8;
          function Deflate(options) {
            if (!(this instanceof Deflate)) return new Deflate(options);
            this.options = utils.assign({
              level: Z_DEFAULT_COMPRESSION,
              method: Z_DEFLATED,
              chunkSize: 16384,
              windowBits: 15,
              memLevel: 8,
              strategy: Z_DEFAULT_STRATEGY,
              to: ""
            }, options || {});
            var opt = this.options;
            if (opt.raw && opt.windowBits > 0) {
              opt.windowBits = -opt.windowBits;
            } else if (opt.gzip && opt.windowBits > 0 && opt.windowBits < 16) {
              opt.windowBits += 16;
            }
            this.err = 0;
            this.msg = "";
            this.ended = false;
            this.chunks = [];
            this.strm = new ZStream();
            this.strm.avail_out = 0;
            var status = zlib_deflate.deflateInit2(
              this.strm,
              opt.level,
              opt.method,
              opt.windowBits,
              opt.memLevel,
              opt.strategy
            );
            if (status !== Z_OK) {
              throw new Error(msg[status]);
            }
            if (opt.header) {
              zlib_deflate.deflateSetHeader(this.strm, opt.header);
            }
            if (opt.dictionary) {
              var dict;
              if (typeof opt.dictionary === "string") {
                dict = strings.string2buf(opt.dictionary);
              } else if (toString.call(opt.dictionary) === "[object ArrayBuffer]") {
                dict = new Uint8Array(opt.dictionary);
              } else {
                dict = opt.dictionary;
              }
              status = zlib_deflate.deflateSetDictionary(this.strm, dict);
              if (status !== Z_OK) {
                throw new Error(msg[status]);
              }
              this._dict_set = true;
            }
          }
          Deflate.prototype.push = function(data, mode) {
            var strm = this.strm;
            var chunkSize = this.options.chunkSize;
            var status, _mode;
            if (this.ended) {
              return false;
            }
            _mode = mode === ~~mode ? mode : mode === true ? Z_FINISH : Z_NO_FLUSH;
            if (typeof data === "string") {
              strm.input = strings.string2buf(data);
            } else if (toString.call(data) === "[object ArrayBuffer]") {
              strm.input = new Uint8Array(data);
            } else {
              strm.input = data;
            }
            strm.next_in = 0;
            strm.avail_in = strm.input.length;
            do {
              if (strm.avail_out === 0) {
                strm.output = new utils.Buf8(chunkSize);
                strm.next_out = 0;
                strm.avail_out = chunkSize;
              }
              status = zlib_deflate.deflate(strm, _mode);
              if (status !== Z_STREAM_END && status !== Z_OK) {
                this.onEnd(status);
                this.ended = true;
                return false;
              }
              if (strm.avail_out === 0 || strm.avail_in === 0 && (_mode === Z_FINISH || _mode === Z_SYNC_FLUSH)) {
                if (this.options.to === "string") {
                  this.onData(strings.buf2binstring(utils.shrinkBuf(strm.output, strm.next_out)));
                } else {
                  this.onData(utils.shrinkBuf(strm.output, strm.next_out));
                }
              }
            } while ((strm.avail_in > 0 || strm.avail_out === 0) && status !== Z_STREAM_END);
            if (_mode === Z_FINISH) {
              status = zlib_deflate.deflateEnd(this.strm);
              this.onEnd(status);
              this.ended = true;
              return status === Z_OK;
            }
            if (_mode === Z_SYNC_FLUSH) {
              this.onEnd(Z_OK);
              strm.avail_out = 0;
              return true;
            }
            return true;
          };
          Deflate.prototype.onData = function(chunk) {
            this.chunks.push(chunk);
          };
          Deflate.prototype.onEnd = function(status) {
            if (status === Z_OK) {
              if (this.options.to === "string") {
                this.result = this.chunks.join("");
              } else {
                this.result = utils.flattenChunks(this.chunks);
              }
            }
            this.chunks = [];
            this.err = status;
            this.msg = this.strm.msg;
          };
          function deflate(input, options) {
            var deflator = new Deflate(options);
            deflator.push(input, true);
            if (deflator.err) {
              throw deflator.msg || msg[deflator.err];
            }
            return deflator.result;
          }
          function deflateRaw(input, options) {
            options = options || {};
            options.raw = true;
            return deflate(input, options);
          }
          function gzip(input, options) {
            options = options || {};
            options.gzip = true;
            return deflate(input, options);
          }
          exports3.Deflate = Deflate;
          exports3.deflate = deflate;
          exports3.deflateRaw = deflateRaw;
          exports3.gzip = gzip;
        }, { "./utils/common": 41, "./utils/strings": 42, "./zlib/deflate": 46, "./zlib/messages": 51, "./zlib/zstream": 53 }], 40: [function(require2, module3, exports3) {
          "use strict";
          var zlib_inflate = require2("./zlib/inflate");
          var utils = require2("./utils/common");
          var strings = require2("./utils/strings");
          var c = require2("./zlib/constants");
          var msg = require2("./zlib/messages");
          var ZStream = require2("./zlib/zstream");
          var GZheader = require2("./zlib/gzheader");
          var toString = Object.prototype.toString;
          function Inflate(options) {
            if (!(this instanceof Inflate)) return new Inflate(options);
            this.options = utils.assign({
              chunkSize: 16384,
              windowBits: 0,
              to: ""
            }, options || {});
            var opt = this.options;
            if (opt.raw && opt.windowBits >= 0 && opt.windowBits < 16) {
              opt.windowBits = -opt.windowBits;
              if (opt.windowBits === 0) {
                opt.windowBits = -15;
              }
            }
            if (opt.windowBits >= 0 && opt.windowBits < 16 && !(options && options.windowBits)) {
              opt.windowBits += 32;
            }
            if (opt.windowBits > 15 && opt.windowBits < 48) {
              if ((opt.windowBits & 15) === 0) {
                opt.windowBits |= 15;
              }
            }
            this.err = 0;
            this.msg = "";
            this.ended = false;
            this.chunks = [];
            this.strm = new ZStream();
            this.strm.avail_out = 0;
            var status = zlib_inflate.inflateInit2(
              this.strm,
              opt.windowBits
            );
            if (status !== c.Z_OK) {
              throw new Error(msg[status]);
            }
            this.header = new GZheader();
            zlib_inflate.inflateGetHeader(this.strm, this.header);
          }
          Inflate.prototype.push = function(data, mode) {
            var strm = this.strm;
            var chunkSize = this.options.chunkSize;
            var dictionary = this.options.dictionary;
            var status, _mode;
            var next_out_utf8, tail, utf8str;
            var dict;
            var allowBufError = false;
            if (this.ended) {
              return false;
            }
            _mode = mode === ~~mode ? mode : mode === true ? c.Z_FINISH : c.Z_NO_FLUSH;
            if (typeof data === "string") {
              strm.input = strings.binstring2buf(data);
            } else if (toString.call(data) === "[object ArrayBuffer]") {
              strm.input = new Uint8Array(data);
            } else {
              strm.input = data;
            }
            strm.next_in = 0;
            strm.avail_in = strm.input.length;
            do {
              if (strm.avail_out === 0) {
                strm.output = new utils.Buf8(chunkSize);
                strm.next_out = 0;
                strm.avail_out = chunkSize;
              }
              status = zlib_inflate.inflate(strm, c.Z_NO_FLUSH);
              if (status === c.Z_NEED_DICT && dictionary) {
                if (typeof dictionary === "string") {
                  dict = strings.string2buf(dictionary);
                } else if (toString.call(dictionary) === "[object ArrayBuffer]") {
                  dict = new Uint8Array(dictionary);
                } else {
                  dict = dictionary;
                }
                status = zlib_inflate.inflateSetDictionary(this.strm, dict);
              }
              if (status === c.Z_BUF_ERROR && allowBufError === true) {
                status = c.Z_OK;
                allowBufError = false;
              }
              if (status !== c.Z_STREAM_END && status !== c.Z_OK) {
                this.onEnd(status);
                this.ended = true;
                return false;
              }
              if (strm.next_out) {
                if (strm.avail_out === 0 || status === c.Z_STREAM_END || strm.avail_in === 0 && (_mode === c.Z_FINISH || _mode === c.Z_SYNC_FLUSH)) {
                  if (this.options.to === "string") {
                    next_out_utf8 = strings.utf8border(strm.output, strm.next_out);
                    tail = strm.next_out - next_out_utf8;
                    utf8str = strings.buf2string(strm.output, next_out_utf8);
                    strm.next_out = tail;
                    strm.avail_out = chunkSize - tail;
                    if (tail) {
                      utils.arraySet(strm.output, strm.output, next_out_utf8, tail, 0);
                    }
                    this.onData(utf8str);
                  } else {
                    this.onData(utils.shrinkBuf(strm.output, strm.next_out));
                  }
                }
              }
              if (strm.avail_in === 0 && strm.avail_out === 0) {
                allowBufError = true;
              }
            } while ((strm.avail_in > 0 || strm.avail_out === 0) && status !== c.Z_STREAM_END);
            if (status === c.Z_STREAM_END) {
              _mode = c.Z_FINISH;
            }
            if (_mode === c.Z_FINISH) {
              status = zlib_inflate.inflateEnd(this.strm);
              this.onEnd(status);
              this.ended = true;
              return status === c.Z_OK;
            }
            if (_mode === c.Z_SYNC_FLUSH) {
              this.onEnd(c.Z_OK);
              strm.avail_out = 0;
              return true;
            }
            return true;
          };
          Inflate.prototype.onData = function(chunk) {
            this.chunks.push(chunk);
          };
          Inflate.prototype.onEnd = function(status) {
            if (status === c.Z_OK) {
              if (this.options.to === "string") {
                this.result = this.chunks.join("");
              } else {
                this.result = utils.flattenChunks(this.chunks);
              }
            }
            this.chunks = [];
            this.err = status;
            this.msg = this.strm.msg;
          };
          function inflate(input, options) {
            var inflator = new Inflate(options);
            inflator.push(input, true);
            if (inflator.err) {
              throw inflator.msg || msg[inflator.err];
            }
            return inflator.result;
          }
          function inflateRaw(input, options) {
            options = options || {};
            options.raw = true;
            return inflate(input, options);
          }
          exports3.Inflate = Inflate;
          exports3.inflate = inflate;
          exports3.inflateRaw = inflateRaw;
          exports3.ungzip = inflate;
        }, { "./utils/common": 41, "./utils/strings": 42, "./zlib/constants": 44, "./zlib/gzheader": 47, "./zlib/inflate": 49, "./zlib/messages": 51, "./zlib/zstream": 53 }], 41: [function(require2, module3, exports3) {
          "use strict";
          var TYPED_OK = typeof Uint8Array !== "undefined" && typeof Uint16Array !== "undefined" && typeof Int32Array !== "undefined";
          exports3.assign = function(obj) {
            var sources = Array.prototype.slice.call(arguments, 1);
            while (sources.length) {
              var source = sources.shift();
              if (!source) {
                continue;
              }
              if (typeof source !== "object") {
                throw new TypeError(source + "must be non-object");
              }
              for (var p in source) {
                if (source.hasOwnProperty(p)) {
                  obj[p] = source[p];
                }
              }
            }
            return obj;
          };
          exports3.shrinkBuf = function(buf, size) {
            if (buf.length === size) {
              return buf;
            }
            if (buf.subarray) {
              return buf.subarray(0, size);
            }
            buf.length = size;
            return buf;
          };
          var fnTyped = {
            arraySet: function(dest, src, src_offs, len, dest_offs) {
              if (src.subarray && dest.subarray) {
                dest.set(src.subarray(src_offs, src_offs + len), dest_offs);
                return;
              }
              for (var i = 0; i < len; i++) {
                dest[dest_offs + i] = src[src_offs + i];
              }
            },
            // Join array of chunks to single array.
            flattenChunks: function(chunks) {
              var i, l, len, pos, chunk, result;
              len = 0;
              for (i = 0, l = chunks.length; i < l; i++) {
                len += chunks[i].length;
              }
              result = new Uint8Array(len);
              pos = 0;
              for (i = 0, l = chunks.length; i < l; i++) {
                chunk = chunks[i];
                result.set(chunk, pos);
                pos += chunk.length;
              }
              return result;
            }
          };
          var fnUntyped = {
            arraySet: function(dest, src, src_offs, len, dest_offs) {
              for (var i = 0; i < len; i++) {
                dest[dest_offs + i] = src[src_offs + i];
              }
            },
            // Join array of chunks to single array.
            flattenChunks: function(chunks) {
              return [].concat.apply([], chunks);
            }
          };
          exports3.setTyped = function(on) {
            if (on) {
              exports3.Buf8 = Uint8Array;
              exports3.Buf16 = Uint16Array;
              exports3.Buf32 = Int32Array;
              exports3.assign(exports3, fnTyped);
            } else {
              exports3.Buf8 = Array;
              exports3.Buf16 = Array;
              exports3.Buf32 = Array;
              exports3.assign(exports3, fnUntyped);
            }
          };
          exports3.setTyped(TYPED_OK);
        }, {}], 42: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("./common");
          var STR_APPLY_OK = true;
          var STR_APPLY_UIA_OK = true;
          try {
            String.fromCharCode.apply(null, [0]);
          } catch (__) {
            STR_APPLY_OK = false;
          }
          try {
            String.fromCharCode.apply(null, new Uint8Array(1));
          } catch (__) {
            STR_APPLY_UIA_OK = false;
          }
          var _utf8len = new utils.Buf8(256);
          for (var q = 0; q < 256; q++) {
            _utf8len[q] = q >= 252 ? 6 : q >= 248 ? 5 : q >= 240 ? 4 : q >= 224 ? 3 : q >= 192 ? 2 : 1;
          }
          _utf8len[254] = _utf8len[254] = 1;
          exports3.string2buf = function(str) {
            var buf, c, c2, m_pos, i, str_len = str.length, buf_len = 0;
            for (m_pos = 0; m_pos < str_len; m_pos++) {
              c = str.charCodeAt(m_pos);
              if ((c & 64512) === 55296 && m_pos + 1 < str_len) {
                c2 = str.charCodeAt(m_pos + 1);
                if ((c2 & 64512) === 56320) {
                  c = 65536 + (c - 55296 << 10) + (c2 - 56320);
                  m_pos++;
                }
              }
              buf_len += c < 128 ? 1 : c < 2048 ? 2 : c < 65536 ? 3 : 4;
            }
            buf = new utils.Buf8(buf_len);
            for (i = 0, m_pos = 0; i < buf_len; m_pos++) {
              c = str.charCodeAt(m_pos);
              if ((c & 64512) === 55296 && m_pos + 1 < str_len) {
                c2 = str.charCodeAt(m_pos + 1);
                if ((c2 & 64512) === 56320) {
                  c = 65536 + (c - 55296 << 10) + (c2 - 56320);
                  m_pos++;
                }
              }
              if (c < 128) {
                buf[i++] = c;
              } else if (c < 2048) {
                buf[i++] = 192 | c >>> 6;
                buf[i++] = 128 | c & 63;
              } else if (c < 65536) {
                buf[i++] = 224 | c >>> 12;
                buf[i++] = 128 | c >>> 6 & 63;
                buf[i++] = 128 | c & 63;
              } else {
                buf[i++] = 240 | c >>> 18;
                buf[i++] = 128 | c >>> 12 & 63;
                buf[i++] = 128 | c >>> 6 & 63;
                buf[i++] = 128 | c & 63;
              }
            }
            return buf;
          };
          function buf2binstring(buf, len) {
            if (len < 65537) {
              if (buf.subarray && STR_APPLY_UIA_OK || !buf.subarray && STR_APPLY_OK) {
                return String.fromCharCode.apply(null, utils.shrinkBuf(buf, len));
              }
            }
            var result = "";
            for (var i = 0; i < len; i++) {
              result += String.fromCharCode(buf[i]);
            }
            return result;
          }
          exports3.buf2binstring = function(buf) {
            return buf2binstring(buf, buf.length);
          };
          exports3.binstring2buf = function(str) {
            var buf = new utils.Buf8(str.length);
            for (var i = 0, len = buf.length; i < len; i++) {
              buf[i] = str.charCodeAt(i);
            }
            return buf;
          };
          exports3.buf2string = function(buf, max) {
            var i, out, c, c_len;
            var len = max || buf.length;
            var utf16buf = new Array(len * 2);
            for (out = 0, i = 0; i < len; ) {
              c = buf[i++];
              if (c < 128) {
                utf16buf[out++] = c;
                continue;
              }
              c_len = _utf8len[c];
              if (c_len > 4) {
                utf16buf[out++] = 65533;
                i += c_len - 1;
                continue;
              }
              c &= c_len === 2 ? 31 : c_len === 3 ? 15 : 7;
              while (c_len > 1 && i < len) {
                c = c << 6 | buf[i++] & 63;
                c_len--;
              }
              if (c_len > 1) {
                utf16buf[out++] = 65533;
                continue;
              }
              if (c < 65536) {
                utf16buf[out++] = c;
              } else {
                c -= 65536;
                utf16buf[out++] = 55296 | c >> 10 & 1023;
                utf16buf[out++] = 56320 | c & 1023;
              }
            }
            return buf2binstring(utf16buf, out);
          };
          exports3.utf8border = function(buf, max) {
            var pos;
            max = max || buf.length;
            if (max > buf.length) {
              max = buf.length;
            }
            pos = max - 1;
            while (pos >= 0 && (buf[pos] & 192) === 128) {
              pos--;
            }
            if (pos < 0) {
              return max;
            }
            if (pos === 0) {
              return max;
            }
            return pos + _utf8len[buf[pos]] > max ? pos : max;
          };
        }, { "./common": 41 }], 43: [function(require2, module3, exports3) {
          "use strict";
          function adler32(adler, buf, len, pos) {
            var s1 = adler & 65535 | 0, s2 = adler >>> 16 & 65535 | 0, n = 0;
            while (len !== 0) {
              n = len > 2e3 ? 2e3 : len;
              len -= n;
              do {
                s1 = s1 + buf[pos++] | 0;
                s2 = s2 + s1 | 0;
              } while (--n);
              s1 %= 65521;
              s2 %= 65521;
            }
            return s1 | s2 << 16 | 0;
          }
          module3.exports = adler32;
        }, {}], 44: [function(require2, module3, exports3) {
          "use strict";
          module3.exports = {
            /* Allowed flush values; see deflate() and inflate() below for details */
            Z_NO_FLUSH: 0,
            Z_PARTIAL_FLUSH: 1,
            Z_SYNC_FLUSH: 2,
            Z_FULL_FLUSH: 3,
            Z_FINISH: 4,
            Z_BLOCK: 5,
            Z_TREES: 6,
            /* Return codes for the compression/decompression functions. Negative values
            * are errors, positive values are used for special but normal events.
            */
            Z_OK: 0,
            Z_STREAM_END: 1,
            Z_NEED_DICT: 2,
            Z_ERRNO: -1,
            Z_STREAM_ERROR: -2,
            Z_DATA_ERROR: -3,
            //Z_MEM_ERROR:     -4,
            Z_BUF_ERROR: -5,
            //Z_VERSION_ERROR: -6,
            /* compression levels */
            Z_NO_COMPRESSION: 0,
            Z_BEST_SPEED: 1,
            Z_BEST_COMPRESSION: 9,
            Z_DEFAULT_COMPRESSION: -1,
            Z_FILTERED: 1,
            Z_HUFFMAN_ONLY: 2,
            Z_RLE: 3,
            Z_FIXED: 4,
            Z_DEFAULT_STRATEGY: 0,
            /* Possible values of the data_type field (though see inflate()) */
            Z_BINARY: 0,
            Z_TEXT: 1,
            //Z_ASCII:                1, // = Z_TEXT (deprecated)
            Z_UNKNOWN: 2,
            /* The deflate compression method */
            Z_DEFLATED: 8
            //Z_NULL:                 null // Use -1 or null inline, depending on var type
          };
        }, {}], 45: [function(require2, module3, exports3) {
          "use strict";
          function makeTable() {
            var c, table = [];
            for (var n = 0; n < 256; n++) {
              c = n;
              for (var k = 0; k < 8; k++) {
                c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
              }
              table[n] = c;
            }
            return table;
          }
          var crcTable = makeTable();
          function crc322(crc, buf, len, pos) {
            var t2 = crcTable, end = pos + len;
            crc ^= -1;
            for (var i = pos; i < end; i++) {
              crc = crc >>> 8 ^ t2[(crc ^ buf[i]) & 255];
            }
            return crc ^ -1;
          }
          module3.exports = crc322;
        }, {}], 46: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("../utils/common");
          var trees = require2("./trees");
          var adler32 = require2("./adler32");
          var crc322 = require2("./crc32");
          var msg = require2("./messages");
          var Z_NO_FLUSH = 0;
          var Z_PARTIAL_FLUSH = 1;
          var Z_FULL_FLUSH = 3;
          var Z_FINISH = 4;
          var Z_BLOCK = 5;
          var Z_OK = 0;
          var Z_STREAM_END = 1;
          var Z_STREAM_ERROR = -2;
          var Z_DATA_ERROR = -3;
          var Z_BUF_ERROR = -5;
          var Z_DEFAULT_COMPRESSION = -1;
          var Z_FILTERED = 1;
          var Z_HUFFMAN_ONLY = 2;
          var Z_RLE = 3;
          var Z_FIXED = 4;
          var Z_DEFAULT_STRATEGY = 0;
          var Z_UNKNOWN = 2;
          var Z_DEFLATED = 8;
          var MAX_MEM_LEVEL = 9;
          var MAX_WBITS = 15;
          var DEF_MEM_LEVEL = 8;
          var LENGTH_CODES = 29;
          var LITERALS = 256;
          var L_CODES = LITERALS + 1 + LENGTH_CODES;
          var D_CODES = 30;
          var BL_CODES = 19;
          var HEAP_SIZE = 2 * L_CODES + 1;
          var MAX_BITS = 15;
          var MIN_MATCH = 3;
          var MAX_MATCH = 258;
          var MIN_LOOKAHEAD = MAX_MATCH + MIN_MATCH + 1;
          var PRESET_DICT = 32;
          var INIT_STATE = 42;
          var EXTRA_STATE = 69;
          var NAME_STATE = 73;
          var COMMENT_STATE = 91;
          var HCRC_STATE = 103;
          var BUSY_STATE = 113;
          var FINISH_STATE = 666;
          var BS_NEED_MORE = 1;
          var BS_BLOCK_DONE = 2;
          var BS_FINISH_STARTED = 3;
          var BS_FINISH_DONE = 4;
          var OS_CODE = 3;
          function err(strm, errorCode) {
            strm.msg = msg[errorCode];
            return errorCode;
          }
          function rank(f) {
            return (f << 1) - (f > 4 ? 9 : 0);
          }
          function zero(buf) {
            var len = buf.length;
            while (--len >= 0) {
              buf[len] = 0;
            }
          }
          function flush_pending(strm) {
            var s = strm.state;
            var len = s.pending;
            if (len > strm.avail_out) {
              len = strm.avail_out;
            }
            if (len === 0) {
              return;
            }
            utils.arraySet(strm.output, s.pending_buf, s.pending_out, len, strm.next_out);
            strm.next_out += len;
            s.pending_out += len;
            strm.total_out += len;
            strm.avail_out -= len;
            s.pending -= len;
            if (s.pending === 0) {
              s.pending_out = 0;
            }
          }
          function flush_block_only(s, last) {
            trees._tr_flush_block(s, s.block_start >= 0 ? s.block_start : -1, s.strstart - s.block_start, last);
            s.block_start = s.strstart;
            flush_pending(s.strm);
          }
          function put_byte(s, b) {
            s.pending_buf[s.pending++] = b;
          }
          function putShortMSB(s, b) {
            s.pending_buf[s.pending++] = b >>> 8 & 255;
            s.pending_buf[s.pending++] = b & 255;
          }
          function read_buf(strm, buf, start, size) {
            var len = strm.avail_in;
            if (len > size) {
              len = size;
            }
            if (len === 0) {
              return 0;
            }
            strm.avail_in -= len;
            utils.arraySet(buf, strm.input, strm.next_in, len, start);
            if (strm.state.wrap === 1) {
              strm.adler = adler32(strm.adler, buf, len, start);
            } else if (strm.state.wrap === 2) {
              strm.adler = crc322(strm.adler, buf, len, start);
            }
            strm.next_in += len;
            strm.total_in += len;
            return len;
          }
          function longest_match(s, cur_match) {
            var chain_length = s.max_chain_length;
            var scan = s.strstart;
            var match;
            var len;
            var best_len = s.prev_length;
            var nice_match = s.nice_match;
            var limit = s.strstart > s.w_size - MIN_LOOKAHEAD ? s.strstart - (s.w_size - MIN_LOOKAHEAD) : 0;
            var _win = s.window;
            var wmask = s.w_mask;
            var prev = s.prev;
            var strend = s.strstart + MAX_MATCH;
            var scan_end1 = _win[scan + best_len - 1];
            var scan_end = _win[scan + best_len];
            if (s.prev_length >= s.good_match) {
              chain_length >>= 2;
            }
            if (nice_match > s.lookahead) {
              nice_match = s.lookahead;
            }
            do {
              match = cur_match;
              if (_win[match + best_len] !== scan_end || _win[match + best_len - 1] !== scan_end1 || _win[match] !== _win[scan] || _win[++match] !== _win[scan + 1]) {
                continue;
              }
              scan += 2;
              match++;
              do {
              } while (_win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && scan < strend);
              len = MAX_MATCH - (strend - scan);
              scan = strend - MAX_MATCH;
              if (len > best_len) {
                s.match_start = cur_match;
                best_len = len;
                if (len >= nice_match) {
                  break;
                }
                scan_end1 = _win[scan + best_len - 1];
                scan_end = _win[scan + best_len];
              }
            } while ((cur_match = prev[cur_match & wmask]) > limit && --chain_length !== 0);
            if (best_len <= s.lookahead) {
              return best_len;
            }
            return s.lookahead;
          }
          function fill_window(s) {
            var _w_size = s.w_size;
            var p, n, m, more, str;
            do {
              more = s.window_size - s.lookahead - s.strstart;
              if (s.strstart >= _w_size + (_w_size - MIN_LOOKAHEAD)) {
                utils.arraySet(s.window, s.window, _w_size, _w_size, 0);
                s.match_start -= _w_size;
                s.strstart -= _w_size;
                s.block_start -= _w_size;
                n = s.hash_size;
                p = n;
                do {
                  m = s.head[--p];
                  s.head[p] = m >= _w_size ? m - _w_size : 0;
                } while (--n);
                n = _w_size;
                p = n;
                do {
                  m = s.prev[--p];
                  s.prev[p] = m >= _w_size ? m - _w_size : 0;
                } while (--n);
                more += _w_size;
              }
              if (s.strm.avail_in === 0) {
                break;
              }
              n = read_buf(s.strm, s.window, s.strstart + s.lookahead, more);
              s.lookahead += n;
              if (s.lookahead + s.insert >= MIN_MATCH) {
                str = s.strstart - s.insert;
                s.ins_h = s.window[str];
                s.ins_h = (s.ins_h << s.hash_shift ^ s.window[str + 1]) & s.hash_mask;
                while (s.insert) {
                  s.ins_h = (s.ins_h << s.hash_shift ^ s.window[str + MIN_MATCH - 1]) & s.hash_mask;
                  s.prev[str & s.w_mask] = s.head[s.ins_h];
                  s.head[s.ins_h] = str;
                  str++;
                  s.insert--;
                  if (s.lookahead + s.insert < MIN_MATCH) {
                    break;
                  }
                }
              }
            } while (s.lookahead < MIN_LOOKAHEAD && s.strm.avail_in !== 0);
          }
          function deflate_stored(s, flush) {
            var max_block_size = 65535;
            if (max_block_size > s.pending_buf_size - 5) {
              max_block_size = s.pending_buf_size - 5;
            }
            for (; ; ) {
              if (s.lookahead <= 1) {
                fill_window(s);
                if (s.lookahead === 0 && flush === Z_NO_FLUSH) {
                  return BS_NEED_MORE;
                }
                if (s.lookahead === 0) {
                  break;
                }
              }
              s.strstart += s.lookahead;
              s.lookahead = 0;
              var max_start = s.block_start + max_block_size;
              if (s.strstart === 0 || s.strstart >= max_start) {
                s.lookahead = s.strstart - max_start;
                s.strstart = max_start;
                flush_block_only(s, false);
                if (s.strm.avail_out === 0) {
                  return BS_NEED_MORE;
                }
              }
              if (s.strstart - s.block_start >= s.w_size - MIN_LOOKAHEAD) {
                flush_block_only(s, false);
                if (s.strm.avail_out === 0) {
                  return BS_NEED_MORE;
                }
              }
            }
            s.insert = 0;
            if (flush === Z_FINISH) {
              flush_block_only(s, true);
              if (s.strm.avail_out === 0) {
                return BS_FINISH_STARTED;
              }
              return BS_FINISH_DONE;
            }
            if (s.strstart > s.block_start) {
              flush_block_only(s, false);
              if (s.strm.avail_out === 0) {
                return BS_NEED_MORE;
              }
            }
            return BS_NEED_MORE;
          }
          function deflate_fast(s, flush) {
            var hash_head;
            var bflush;
            for (; ; ) {
              if (s.lookahead < MIN_LOOKAHEAD) {
                fill_window(s);
                if (s.lookahead < MIN_LOOKAHEAD && flush === Z_NO_FLUSH) {
                  return BS_NEED_MORE;
                }
                if (s.lookahead === 0) {
                  break;
                }
              }
              hash_head = 0;
              if (s.lookahead >= MIN_MATCH) {
                s.ins_h = (s.ins_h << s.hash_shift ^ s.window[s.strstart + MIN_MATCH - 1]) & s.hash_mask;
                hash_head = s.prev[s.strstart & s.w_mask] = s.head[s.ins_h];
                s.head[s.ins_h] = s.strstart;
              }
              if (hash_head !== 0 && s.strstart - hash_head <= s.w_size - MIN_LOOKAHEAD) {
                s.match_length = longest_match(s, hash_head);
              }
              if (s.match_length >= MIN_MATCH) {
                bflush = trees._tr_tally(s, s.strstart - s.match_start, s.match_length - MIN_MATCH);
                s.lookahead -= s.match_length;
                if (s.match_length <= s.max_lazy_match && s.lookahead >= MIN_MATCH) {
                  s.match_length--;
                  do {
                    s.strstart++;
                    s.ins_h = (s.ins_h << s.hash_shift ^ s.window[s.strstart + MIN_MATCH - 1]) & s.hash_mask;
                    hash_head = s.prev[s.strstart & s.w_mask] = s.head[s.ins_h];
                    s.head[s.ins_h] = s.strstart;
                  } while (--s.match_length !== 0);
                  s.strstart++;
                } else {
                  s.strstart += s.match_length;
                  s.match_length = 0;
                  s.ins_h = s.window[s.strstart];
                  s.ins_h = (s.ins_h << s.hash_shift ^ s.window[s.strstart + 1]) & s.hash_mask;
                }
              } else {
                bflush = trees._tr_tally(s, 0, s.window[s.strstart]);
                s.lookahead--;
                s.strstart++;
              }
              if (bflush) {
                flush_block_only(s, false);
                if (s.strm.avail_out === 0) {
                  return BS_NEED_MORE;
                }
              }
            }
            s.insert = s.strstart < MIN_MATCH - 1 ? s.strstart : MIN_MATCH - 1;
            if (flush === Z_FINISH) {
              flush_block_only(s, true);
              if (s.strm.avail_out === 0) {
                return BS_FINISH_STARTED;
              }
              return BS_FINISH_DONE;
            }
            if (s.last_lit) {
              flush_block_only(s, false);
              if (s.strm.avail_out === 0) {
                return BS_NEED_MORE;
              }
            }
            return BS_BLOCK_DONE;
          }
          function deflate_slow(s, flush) {
            var hash_head;
            var bflush;
            var max_insert;
            for (; ; ) {
              if (s.lookahead < MIN_LOOKAHEAD) {
                fill_window(s);
                if (s.lookahead < MIN_LOOKAHEAD && flush === Z_NO_FLUSH) {
                  return BS_NEED_MORE;
                }
                if (s.lookahead === 0) {
                  break;
                }
              }
              hash_head = 0;
              if (s.lookahead >= MIN_MATCH) {
                s.ins_h = (s.ins_h << s.hash_shift ^ s.window[s.strstart + MIN_MATCH - 1]) & s.hash_mask;
                hash_head = s.prev[s.strstart & s.w_mask] = s.head[s.ins_h];
                s.head[s.ins_h] = s.strstart;
              }
              s.prev_length = s.match_length;
              s.prev_match = s.match_start;
              s.match_length = MIN_MATCH - 1;
              if (hash_head !== 0 && s.prev_length < s.max_lazy_match && s.strstart - hash_head <= s.w_size - MIN_LOOKAHEAD) {
                s.match_length = longest_match(s, hash_head);
                if (s.match_length <= 5 && (s.strategy === Z_FILTERED || s.match_length === MIN_MATCH && s.strstart - s.match_start > 4096)) {
                  s.match_length = MIN_MATCH - 1;
                }
              }
              if (s.prev_length >= MIN_MATCH && s.match_length <= s.prev_length) {
                max_insert = s.strstart + s.lookahead - MIN_MATCH;
                bflush = trees._tr_tally(s, s.strstart - 1 - s.prev_match, s.prev_length - MIN_MATCH);
                s.lookahead -= s.prev_length - 1;
                s.prev_length -= 2;
                do {
                  if (++s.strstart <= max_insert) {
                    s.ins_h = (s.ins_h << s.hash_shift ^ s.window[s.strstart + MIN_MATCH - 1]) & s.hash_mask;
                    hash_head = s.prev[s.strstart & s.w_mask] = s.head[s.ins_h];
                    s.head[s.ins_h] = s.strstart;
                  }
                } while (--s.prev_length !== 0);
                s.match_available = 0;
                s.match_length = MIN_MATCH - 1;
                s.strstart++;
                if (bflush) {
                  flush_block_only(s, false);
                  if (s.strm.avail_out === 0) {
                    return BS_NEED_MORE;
                  }
                }
              } else if (s.match_available) {
                bflush = trees._tr_tally(s, 0, s.window[s.strstart - 1]);
                if (bflush) {
                  flush_block_only(s, false);
                }
                s.strstart++;
                s.lookahead--;
                if (s.strm.avail_out === 0) {
                  return BS_NEED_MORE;
                }
              } else {
                s.match_available = 1;
                s.strstart++;
                s.lookahead--;
              }
            }
            if (s.match_available) {
              bflush = trees._tr_tally(s, 0, s.window[s.strstart - 1]);
              s.match_available = 0;
            }
            s.insert = s.strstart < MIN_MATCH - 1 ? s.strstart : MIN_MATCH - 1;
            if (flush === Z_FINISH) {
              flush_block_only(s, true);
              if (s.strm.avail_out === 0) {
                return BS_FINISH_STARTED;
              }
              return BS_FINISH_DONE;
            }
            if (s.last_lit) {
              flush_block_only(s, false);
              if (s.strm.avail_out === 0) {
                return BS_NEED_MORE;
              }
            }
            return BS_BLOCK_DONE;
          }
          function deflate_rle(s, flush) {
            var bflush;
            var prev;
            var scan, strend;
            var _win = s.window;
            for (; ; ) {
              if (s.lookahead <= MAX_MATCH) {
                fill_window(s);
                if (s.lookahead <= MAX_MATCH && flush === Z_NO_FLUSH) {
                  return BS_NEED_MORE;
                }
                if (s.lookahead === 0) {
                  break;
                }
              }
              s.match_length = 0;
              if (s.lookahead >= MIN_MATCH && s.strstart > 0) {
                scan = s.strstart - 1;
                prev = _win[scan];
                if (prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan]) {
                  strend = s.strstart + MAX_MATCH;
                  do {
                  } while (prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && scan < strend);
                  s.match_length = MAX_MATCH - (strend - scan);
                  if (s.match_length > s.lookahead) {
                    s.match_length = s.lookahead;
                  }
                }
              }
              if (s.match_length >= MIN_MATCH) {
                bflush = trees._tr_tally(s, 1, s.match_length - MIN_MATCH);
                s.lookahead -= s.match_length;
                s.strstart += s.match_length;
                s.match_length = 0;
              } else {
                bflush = trees._tr_tally(s, 0, s.window[s.strstart]);
                s.lookahead--;
                s.strstart++;
              }
              if (bflush) {
                flush_block_only(s, false);
                if (s.strm.avail_out === 0) {
                  return BS_NEED_MORE;
                }
              }
            }
            s.insert = 0;
            if (flush === Z_FINISH) {
              flush_block_only(s, true);
              if (s.strm.avail_out === 0) {
                return BS_FINISH_STARTED;
              }
              return BS_FINISH_DONE;
            }
            if (s.last_lit) {
              flush_block_only(s, false);
              if (s.strm.avail_out === 0) {
                return BS_NEED_MORE;
              }
            }
            return BS_BLOCK_DONE;
          }
          function deflate_huff(s, flush) {
            var bflush;
            for (; ; ) {
              if (s.lookahead === 0) {
                fill_window(s);
                if (s.lookahead === 0) {
                  if (flush === Z_NO_FLUSH) {
                    return BS_NEED_MORE;
                  }
                  break;
                }
              }
              s.match_length = 0;
              bflush = trees._tr_tally(s, 0, s.window[s.strstart]);
              s.lookahead--;
              s.strstart++;
              if (bflush) {
                flush_block_only(s, false);
                if (s.strm.avail_out === 0) {
                  return BS_NEED_MORE;
                }
              }
            }
            s.insert = 0;
            if (flush === Z_FINISH) {
              flush_block_only(s, true);
              if (s.strm.avail_out === 0) {
                return BS_FINISH_STARTED;
              }
              return BS_FINISH_DONE;
            }
            if (s.last_lit) {
              flush_block_only(s, false);
              if (s.strm.avail_out === 0) {
                return BS_NEED_MORE;
              }
            }
            return BS_BLOCK_DONE;
          }
          function Config(good_length, max_lazy, nice_length, max_chain, func) {
            this.good_length = good_length;
            this.max_lazy = max_lazy;
            this.nice_length = nice_length;
            this.max_chain = max_chain;
            this.func = func;
          }
          var configuration_table;
          configuration_table = [
            /*      good lazy nice chain */
            new Config(0, 0, 0, 0, deflate_stored),
            /* 0 store only */
            new Config(4, 4, 8, 4, deflate_fast),
            /* 1 max speed, no lazy matches */
            new Config(4, 5, 16, 8, deflate_fast),
            /* 2 */
            new Config(4, 6, 32, 32, deflate_fast),
            /* 3 */
            new Config(4, 4, 16, 16, deflate_slow),
            /* 4 lazy matches */
            new Config(8, 16, 32, 32, deflate_slow),
            /* 5 */
            new Config(8, 16, 128, 128, deflate_slow),
            /* 6 */
            new Config(8, 32, 128, 256, deflate_slow),
            /* 7 */
            new Config(32, 128, 258, 1024, deflate_slow),
            /* 8 */
            new Config(32, 258, 258, 4096, deflate_slow)
            /* 9 max compression */
          ];
          function lm_init(s) {
            s.window_size = 2 * s.w_size;
            zero(s.head);
            s.max_lazy_match = configuration_table[s.level].max_lazy;
            s.good_match = configuration_table[s.level].good_length;
            s.nice_match = configuration_table[s.level].nice_length;
            s.max_chain_length = configuration_table[s.level].max_chain;
            s.strstart = 0;
            s.block_start = 0;
            s.lookahead = 0;
            s.insert = 0;
            s.match_length = s.prev_length = MIN_MATCH - 1;
            s.match_available = 0;
            s.ins_h = 0;
          }
          function DeflateState() {
            this.strm = null;
            this.status = 0;
            this.pending_buf = null;
            this.pending_buf_size = 0;
            this.pending_out = 0;
            this.pending = 0;
            this.wrap = 0;
            this.gzhead = null;
            this.gzindex = 0;
            this.method = Z_DEFLATED;
            this.last_flush = -1;
            this.w_size = 0;
            this.w_bits = 0;
            this.w_mask = 0;
            this.window = null;
            this.window_size = 0;
            this.prev = null;
            this.head = null;
            this.ins_h = 0;
            this.hash_size = 0;
            this.hash_bits = 0;
            this.hash_mask = 0;
            this.hash_shift = 0;
            this.block_start = 0;
            this.match_length = 0;
            this.prev_match = 0;
            this.match_available = 0;
            this.strstart = 0;
            this.match_start = 0;
            this.lookahead = 0;
            this.prev_length = 0;
            this.max_chain_length = 0;
            this.max_lazy_match = 0;
            this.level = 0;
            this.strategy = 0;
            this.good_match = 0;
            this.nice_match = 0;
            this.dyn_ltree = new utils.Buf16(HEAP_SIZE * 2);
            this.dyn_dtree = new utils.Buf16((2 * D_CODES + 1) * 2);
            this.bl_tree = new utils.Buf16((2 * BL_CODES + 1) * 2);
            zero(this.dyn_ltree);
            zero(this.dyn_dtree);
            zero(this.bl_tree);
            this.l_desc = null;
            this.d_desc = null;
            this.bl_desc = null;
            this.bl_count = new utils.Buf16(MAX_BITS + 1);
            this.heap = new utils.Buf16(2 * L_CODES + 1);
            zero(this.heap);
            this.heap_len = 0;
            this.heap_max = 0;
            this.depth = new utils.Buf16(2 * L_CODES + 1);
            zero(this.depth);
            this.l_buf = 0;
            this.lit_bufsize = 0;
            this.last_lit = 0;
            this.d_buf = 0;
            this.opt_len = 0;
            this.static_len = 0;
            this.matches = 0;
            this.insert = 0;
            this.bi_buf = 0;
            this.bi_valid = 0;
          }
          function deflateResetKeep(strm) {
            var s;
            if (!strm || !strm.state) {
              return err(strm, Z_STREAM_ERROR);
            }
            strm.total_in = strm.total_out = 0;
            strm.data_type = Z_UNKNOWN;
            s = strm.state;
            s.pending = 0;
            s.pending_out = 0;
            if (s.wrap < 0) {
              s.wrap = -s.wrap;
            }
            s.status = s.wrap ? INIT_STATE : BUSY_STATE;
            strm.adler = s.wrap === 2 ? 0 : 1;
            s.last_flush = Z_NO_FLUSH;
            trees._tr_init(s);
            return Z_OK;
          }
          function deflateReset(strm) {
            var ret = deflateResetKeep(strm);
            if (ret === Z_OK) {
              lm_init(strm.state);
            }
            return ret;
          }
          function deflateSetHeader(strm, head) {
            if (!strm || !strm.state) {
              return Z_STREAM_ERROR;
            }
            if (strm.state.wrap !== 2) {
              return Z_STREAM_ERROR;
            }
            strm.state.gzhead = head;
            return Z_OK;
          }
          function deflateInit2(strm, level, method, windowBits, memLevel, strategy) {
            if (!strm) {
              return Z_STREAM_ERROR;
            }
            var wrap = 1;
            if (level === Z_DEFAULT_COMPRESSION) {
              level = 6;
            }
            if (windowBits < 0) {
              wrap = 0;
              windowBits = -windowBits;
            } else if (windowBits > 15) {
              wrap = 2;
              windowBits -= 16;
            }
            if (memLevel < 1 || memLevel > MAX_MEM_LEVEL || method !== Z_DEFLATED || windowBits < 8 || windowBits > 15 || level < 0 || level > 9 || strategy < 0 || strategy > Z_FIXED) {
              return err(strm, Z_STREAM_ERROR);
            }
            if (windowBits === 8) {
              windowBits = 9;
            }
            var s = new DeflateState();
            strm.state = s;
            s.strm = strm;
            s.wrap = wrap;
            s.gzhead = null;
            s.w_bits = windowBits;
            s.w_size = 1 << s.w_bits;
            s.w_mask = s.w_size - 1;
            s.hash_bits = memLevel + 7;
            s.hash_size = 1 << s.hash_bits;
            s.hash_mask = s.hash_size - 1;
            s.hash_shift = ~~((s.hash_bits + MIN_MATCH - 1) / MIN_MATCH);
            s.window = new utils.Buf8(s.w_size * 2);
            s.head = new utils.Buf16(s.hash_size);
            s.prev = new utils.Buf16(s.w_size);
            s.lit_bufsize = 1 << memLevel + 6;
            s.pending_buf_size = s.lit_bufsize * 4;
            s.pending_buf = new utils.Buf8(s.pending_buf_size);
            s.d_buf = 1 * s.lit_bufsize;
            s.l_buf = (1 + 2) * s.lit_bufsize;
            s.level = level;
            s.strategy = strategy;
            s.method = method;
            return deflateReset(strm);
          }
          function deflateInit(strm, level) {
            return deflateInit2(strm, level, Z_DEFLATED, MAX_WBITS, DEF_MEM_LEVEL, Z_DEFAULT_STRATEGY);
          }
          function deflate(strm, flush) {
            var old_flush, s;
            var beg, val;
            if (!strm || !strm.state || flush > Z_BLOCK || flush < 0) {
              return strm ? err(strm, Z_STREAM_ERROR) : Z_STREAM_ERROR;
            }
            s = strm.state;
            if (!strm.output || !strm.input && strm.avail_in !== 0 || s.status === FINISH_STATE && flush !== Z_FINISH) {
              return err(strm, strm.avail_out === 0 ? Z_BUF_ERROR : Z_STREAM_ERROR);
            }
            s.strm = strm;
            old_flush = s.last_flush;
            s.last_flush = flush;
            if (s.status === INIT_STATE) {
              if (s.wrap === 2) {
                strm.adler = 0;
                put_byte(s, 31);
                put_byte(s, 139);
                put_byte(s, 8);
                if (!s.gzhead) {
                  put_byte(s, 0);
                  put_byte(s, 0);
                  put_byte(s, 0);
                  put_byte(s, 0);
                  put_byte(s, 0);
                  put_byte(s, s.level === 9 ? 2 : s.strategy >= Z_HUFFMAN_ONLY || s.level < 2 ? 4 : 0);
                  put_byte(s, OS_CODE);
                  s.status = BUSY_STATE;
                } else {
                  put_byte(
                    s,
                    (s.gzhead.text ? 1 : 0) + (s.gzhead.hcrc ? 2 : 0) + (!s.gzhead.extra ? 0 : 4) + (!s.gzhead.name ? 0 : 8) + (!s.gzhead.comment ? 0 : 16)
                  );
                  put_byte(s, s.gzhead.time & 255);
                  put_byte(s, s.gzhead.time >> 8 & 255);
                  put_byte(s, s.gzhead.time >> 16 & 255);
                  put_byte(s, s.gzhead.time >> 24 & 255);
                  put_byte(s, s.level === 9 ? 2 : s.strategy >= Z_HUFFMAN_ONLY || s.level < 2 ? 4 : 0);
                  put_byte(s, s.gzhead.os & 255);
                  if (s.gzhead.extra && s.gzhead.extra.length) {
                    put_byte(s, s.gzhead.extra.length & 255);
                    put_byte(s, s.gzhead.extra.length >> 8 & 255);
                  }
                  if (s.gzhead.hcrc) {
                    strm.adler = crc322(strm.adler, s.pending_buf, s.pending, 0);
                  }
                  s.gzindex = 0;
                  s.status = EXTRA_STATE;
                }
              } else {
                var header = Z_DEFLATED + (s.w_bits - 8 << 4) << 8;
                var level_flags = -1;
                if (s.strategy >= Z_HUFFMAN_ONLY || s.level < 2) {
                  level_flags = 0;
                } else if (s.level < 6) {
                  level_flags = 1;
                } else if (s.level === 6) {
                  level_flags = 2;
                } else {
                  level_flags = 3;
                }
                header |= level_flags << 6;
                if (s.strstart !== 0) {
                  header |= PRESET_DICT;
                }
                header += 31 - header % 31;
                s.status = BUSY_STATE;
                putShortMSB(s, header);
                if (s.strstart !== 0) {
                  putShortMSB(s, strm.adler >>> 16);
                  putShortMSB(s, strm.adler & 65535);
                }
                strm.adler = 1;
              }
            }
            if (s.status === EXTRA_STATE) {
              if (s.gzhead.extra) {
                beg = s.pending;
                while (s.gzindex < (s.gzhead.extra.length & 65535)) {
                  if (s.pending === s.pending_buf_size) {
                    if (s.gzhead.hcrc && s.pending > beg) {
                      strm.adler = crc322(strm.adler, s.pending_buf, s.pending - beg, beg);
                    }
                    flush_pending(strm);
                    beg = s.pending;
                    if (s.pending === s.pending_buf_size) {
                      break;
                    }
                  }
                  put_byte(s, s.gzhead.extra[s.gzindex] & 255);
                  s.gzindex++;
                }
                if (s.gzhead.hcrc && s.pending > beg) {
                  strm.adler = crc322(strm.adler, s.pending_buf, s.pending - beg, beg);
                }
                if (s.gzindex === s.gzhead.extra.length) {
                  s.gzindex = 0;
                  s.status = NAME_STATE;
                }
              } else {
                s.status = NAME_STATE;
              }
            }
            if (s.status === NAME_STATE) {
              if (s.gzhead.name) {
                beg = s.pending;
                do {
                  if (s.pending === s.pending_buf_size) {
                    if (s.gzhead.hcrc && s.pending > beg) {
                      strm.adler = crc322(strm.adler, s.pending_buf, s.pending - beg, beg);
                    }
                    flush_pending(strm);
                    beg = s.pending;
                    if (s.pending === s.pending_buf_size) {
                      val = 1;
                      break;
                    }
                  }
                  if (s.gzindex < s.gzhead.name.length) {
                    val = s.gzhead.name.charCodeAt(s.gzindex++) & 255;
                  } else {
                    val = 0;
                  }
                  put_byte(s, val);
                } while (val !== 0);
                if (s.gzhead.hcrc && s.pending > beg) {
                  strm.adler = crc322(strm.adler, s.pending_buf, s.pending - beg, beg);
                }
                if (val === 0) {
                  s.gzindex = 0;
                  s.status = COMMENT_STATE;
                }
              } else {
                s.status = COMMENT_STATE;
              }
            }
            if (s.status === COMMENT_STATE) {
              if (s.gzhead.comment) {
                beg = s.pending;
                do {
                  if (s.pending === s.pending_buf_size) {
                    if (s.gzhead.hcrc && s.pending > beg) {
                      strm.adler = crc322(strm.adler, s.pending_buf, s.pending - beg, beg);
                    }
                    flush_pending(strm);
                    beg = s.pending;
                    if (s.pending === s.pending_buf_size) {
                      val = 1;
                      break;
                    }
                  }
                  if (s.gzindex < s.gzhead.comment.length) {
                    val = s.gzhead.comment.charCodeAt(s.gzindex++) & 255;
                  } else {
                    val = 0;
                  }
                  put_byte(s, val);
                } while (val !== 0);
                if (s.gzhead.hcrc && s.pending > beg) {
                  strm.adler = crc322(strm.adler, s.pending_buf, s.pending - beg, beg);
                }
                if (val === 0) {
                  s.status = HCRC_STATE;
                }
              } else {
                s.status = HCRC_STATE;
              }
            }
            if (s.status === HCRC_STATE) {
              if (s.gzhead.hcrc) {
                if (s.pending + 2 > s.pending_buf_size) {
                  flush_pending(strm);
                }
                if (s.pending + 2 <= s.pending_buf_size) {
                  put_byte(s, strm.adler & 255);
                  put_byte(s, strm.adler >> 8 & 255);
                  strm.adler = 0;
                  s.status = BUSY_STATE;
                }
              } else {
                s.status = BUSY_STATE;
              }
            }
            if (s.pending !== 0) {
              flush_pending(strm);
              if (strm.avail_out === 0) {
                s.last_flush = -1;
                return Z_OK;
              }
            } else if (strm.avail_in === 0 && rank(flush) <= rank(old_flush) && flush !== Z_FINISH) {
              return err(strm, Z_BUF_ERROR);
            }
            if (s.status === FINISH_STATE && strm.avail_in !== 0) {
              return err(strm, Z_BUF_ERROR);
            }
            if (strm.avail_in !== 0 || s.lookahead !== 0 || flush !== Z_NO_FLUSH && s.status !== FINISH_STATE) {
              var bstate = s.strategy === Z_HUFFMAN_ONLY ? deflate_huff(s, flush) : s.strategy === Z_RLE ? deflate_rle(s, flush) : configuration_table[s.level].func(s, flush);
              if (bstate === BS_FINISH_STARTED || bstate === BS_FINISH_DONE) {
                s.status = FINISH_STATE;
              }
              if (bstate === BS_NEED_MORE || bstate === BS_FINISH_STARTED) {
                if (strm.avail_out === 0) {
                  s.last_flush = -1;
                }
                return Z_OK;
              }
              if (bstate === BS_BLOCK_DONE) {
                if (flush === Z_PARTIAL_FLUSH) {
                  trees._tr_align(s);
                } else if (flush !== Z_BLOCK) {
                  trees._tr_stored_block(s, 0, 0, false);
                  if (flush === Z_FULL_FLUSH) {
                    zero(s.head);
                    if (s.lookahead === 0) {
                      s.strstart = 0;
                      s.block_start = 0;
                      s.insert = 0;
                    }
                  }
                }
                flush_pending(strm);
                if (strm.avail_out === 0) {
                  s.last_flush = -1;
                  return Z_OK;
                }
              }
            }
            if (flush !== Z_FINISH) {
              return Z_OK;
            }
            if (s.wrap <= 0) {
              return Z_STREAM_END;
            }
            if (s.wrap === 2) {
              put_byte(s, strm.adler & 255);
              put_byte(s, strm.adler >> 8 & 255);
              put_byte(s, strm.adler >> 16 & 255);
              put_byte(s, strm.adler >> 24 & 255);
              put_byte(s, strm.total_in & 255);
              put_byte(s, strm.total_in >> 8 & 255);
              put_byte(s, strm.total_in >> 16 & 255);
              put_byte(s, strm.total_in >> 24 & 255);
            } else {
              putShortMSB(s, strm.adler >>> 16);
              putShortMSB(s, strm.adler & 65535);
            }
            flush_pending(strm);
            if (s.wrap > 0) {
              s.wrap = -s.wrap;
            }
            return s.pending !== 0 ? Z_OK : Z_STREAM_END;
          }
          function deflateEnd(strm) {
            var status;
            if (!strm || !strm.state) {
              return Z_STREAM_ERROR;
            }
            status = strm.state.status;
            if (status !== INIT_STATE && status !== EXTRA_STATE && status !== NAME_STATE && status !== COMMENT_STATE && status !== HCRC_STATE && status !== BUSY_STATE && status !== FINISH_STATE) {
              return err(strm, Z_STREAM_ERROR);
            }
            strm.state = null;
            return status === BUSY_STATE ? err(strm, Z_DATA_ERROR) : Z_OK;
          }
          function deflateSetDictionary(strm, dictionary) {
            var dictLength = dictionary.length;
            var s;
            var str, n;
            var wrap;
            var avail;
            var next;
            var input;
            var tmpDict;
            if (!strm || !strm.state) {
              return Z_STREAM_ERROR;
            }
            s = strm.state;
            wrap = s.wrap;
            if (wrap === 2 || wrap === 1 && s.status !== INIT_STATE || s.lookahead) {
              return Z_STREAM_ERROR;
            }
            if (wrap === 1) {
              strm.adler = adler32(strm.adler, dictionary, dictLength, 0);
            }
            s.wrap = 0;
            if (dictLength >= s.w_size) {
              if (wrap === 0) {
                zero(s.head);
                s.strstart = 0;
                s.block_start = 0;
                s.insert = 0;
              }
              tmpDict = new utils.Buf8(s.w_size);
              utils.arraySet(tmpDict, dictionary, dictLength - s.w_size, s.w_size, 0);
              dictionary = tmpDict;
              dictLength = s.w_size;
            }
            avail = strm.avail_in;
            next = strm.next_in;
            input = strm.input;
            strm.avail_in = dictLength;
            strm.next_in = 0;
            strm.input = dictionary;
            fill_window(s);
            while (s.lookahead >= MIN_MATCH) {
              str = s.strstart;
              n = s.lookahead - (MIN_MATCH - 1);
              do {
                s.ins_h = (s.ins_h << s.hash_shift ^ s.window[str + MIN_MATCH - 1]) & s.hash_mask;
                s.prev[str & s.w_mask] = s.head[s.ins_h];
                s.head[s.ins_h] = str;
                str++;
              } while (--n);
              s.strstart = str;
              s.lookahead = MIN_MATCH - 1;
              fill_window(s);
            }
            s.strstart += s.lookahead;
            s.block_start = s.strstart;
            s.insert = s.lookahead;
            s.lookahead = 0;
            s.match_length = s.prev_length = MIN_MATCH - 1;
            s.match_available = 0;
            strm.next_in = next;
            strm.input = input;
            strm.avail_in = avail;
            s.wrap = wrap;
            return Z_OK;
          }
          exports3.deflateInit = deflateInit;
          exports3.deflateInit2 = deflateInit2;
          exports3.deflateReset = deflateReset;
          exports3.deflateResetKeep = deflateResetKeep;
          exports3.deflateSetHeader = deflateSetHeader;
          exports3.deflate = deflate;
          exports3.deflateEnd = deflateEnd;
          exports3.deflateSetDictionary = deflateSetDictionary;
          exports3.deflateInfo = "pako deflate (from Nodeca project)";
        }, { "../utils/common": 41, "./adler32": 43, "./crc32": 45, "./messages": 51, "./trees": 52 }], 47: [function(require2, module3, exports3) {
          "use strict";
          function GZheader() {
            this.text = 0;
            this.time = 0;
            this.xflags = 0;
            this.os = 0;
            this.extra = null;
            this.extra_len = 0;
            this.name = "";
            this.comment = "";
            this.hcrc = 0;
            this.done = false;
          }
          module3.exports = GZheader;
        }, {}], 48: [function(require2, module3, exports3) {
          "use strict";
          var BAD = 30;
          var TYPE = 12;
          module3.exports = function inflate_fast(strm, start) {
            var state2;
            var _in;
            var last;
            var _out;
            var beg;
            var end;
            var dmax;
            var wsize;
            var whave;
            var wnext;
            var s_window;
            var hold;
            var bits;
            var lcode;
            var dcode;
            var lmask;
            var dmask;
            var here;
            var op;
            var len;
            var dist;
            var from;
            var from_source;
            var input, output;
            state2 = strm.state;
            _in = strm.next_in;
            input = strm.input;
            last = _in + (strm.avail_in - 5);
            _out = strm.next_out;
            output = strm.output;
            beg = _out - (start - strm.avail_out);
            end = _out + (strm.avail_out - 257);
            dmax = state2.dmax;
            wsize = state2.wsize;
            whave = state2.whave;
            wnext = state2.wnext;
            s_window = state2.window;
            hold = state2.hold;
            bits = state2.bits;
            lcode = state2.lencode;
            dcode = state2.distcode;
            lmask = (1 << state2.lenbits) - 1;
            dmask = (1 << state2.distbits) - 1;
            top:
              do {
                if (bits < 15) {
                  hold += input[_in++] << bits;
                  bits += 8;
                  hold += input[_in++] << bits;
                  bits += 8;
                }
                here = lcode[hold & lmask];
                dolen:
                  for (; ; ) {
                    op = here >>> 24;
                    hold >>>= op;
                    bits -= op;
                    op = here >>> 16 & 255;
                    if (op === 0) {
                      output[_out++] = here & 65535;
                    } else if (op & 16) {
                      len = here & 65535;
                      op &= 15;
                      if (op) {
                        if (bits < op) {
                          hold += input[_in++] << bits;
                          bits += 8;
                        }
                        len += hold & (1 << op) - 1;
                        hold >>>= op;
                        bits -= op;
                      }
                      if (bits < 15) {
                        hold += input[_in++] << bits;
                        bits += 8;
                        hold += input[_in++] << bits;
                        bits += 8;
                      }
                      here = dcode[hold & dmask];
                      dodist:
                        for (; ; ) {
                          op = here >>> 24;
                          hold >>>= op;
                          bits -= op;
                          op = here >>> 16 & 255;
                          if (op & 16) {
                            dist = here & 65535;
                            op &= 15;
                            if (bits < op) {
                              hold += input[_in++] << bits;
                              bits += 8;
                              if (bits < op) {
                                hold += input[_in++] << bits;
                                bits += 8;
                              }
                            }
                            dist += hold & (1 << op) - 1;
                            if (dist > dmax) {
                              strm.msg = "invalid distance too far back";
                              state2.mode = BAD;
                              break top;
                            }
                            hold >>>= op;
                            bits -= op;
                            op = _out - beg;
                            if (dist > op) {
                              op = dist - op;
                              if (op > whave) {
                                if (state2.sane) {
                                  strm.msg = "invalid distance too far back";
                                  state2.mode = BAD;
                                  break top;
                                }
                              }
                              from = 0;
                              from_source = s_window;
                              if (wnext === 0) {
                                from += wsize - op;
                                if (op < len) {
                                  len -= op;
                                  do {
                                    output[_out++] = s_window[from++];
                                  } while (--op);
                                  from = _out - dist;
                                  from_source = output;
                                }
                              } else if (wnext < op) {
                                from += wsize + wnext - op;
                                op -= wnext;
                                if (op < len) {
                                  len -= op;
                                  do {
                                    output[_out++] = s_window[from++];
                                  } while (--op);
                                  from = 0;
                                  if (wnext < len) {
                                    op = wnext;
                                    len -= op;
                                    do {
                                      output[_out++] = s_window[from++];
                                    } while (--op);
                                    from = _out - dist;
                                    from_source = output;
                                  }
                                }
                              } else {
                                from += wnext - op;
                                if (op < len) {
                                  len -= op;
                                  do {
                                    output[_out++] = s_window[from++];
                                  } while (--op);
                                  from = _out - dist;
                                  from_source = output;
                                }
                              }
                              while (len > 2) {
                                output[_out++] = from_source[from++];
                                output[_out++] = from_source[from++];
                                output[_out++] = from_source[from++];
                                len -= 3;
                              }
                              if (len) {
                                output[_out++] = from_source[from++];
                                if (len > 1) {
                                  output[_out++] = from_source[from++];
                                }
                              }
                            } else {
                              from = _out - dist;
                              do {
                                output[_out++] = output[from++];
                                output[_out++] = output[from++];
                                output[_out++] = output[from++];
                                len -= 3;
                              } while (len > 2);
                              if (len) {
                                output[_out++] = output[from++];
                                if (len > 1) {
                                  output[_out++] = output[from++];
                                }
                              }
                            }
                          } else if ((op & 64) === 0) {
                            here = dcode[(here & 65535) + (hold & (1 << op) - 1)];
                            continue dodist;
                          } else {
                            strm.msg = "invalid distance code";
                            state2.mode = BAD;
                            break top;
                          }
                          break;
                        }
                    } else if ((op & 64) === 0) {
                      here = lcode[(here & 65535) + (hold & (1 << op) - 1)];
                      continue dolen;
                    } else if (op & 32) {
                      state2.mode = TYPE;
                      break top;
                    } else {
                      strm.msg = "invalid literal/length code";
                      state2.mode = BAD;
                      break top;
                    }
                    break;
                  }
              } while (_in < last && _out < end);
            len = bits >> 3;
            _in -= len;
            bits -= len << 3;
            hold &= (1 << bits) - 1;
            strm.next_in = _in;
            strm.next_out = _out;
            strm.avail_in = _in < last ? 5 + (last - _in) : 5 - (_in - last);
            strm.avail_out = _out < end ? 257 + (end - _out) : 257 - (_out - end);
            state2.hold = hold;
            state2.bits = bits;
            return;
          };
        }, {}], 49: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("../utils/common");
          var adler32 = require2("./adler32");
          var crc322 = require2("./crc32");
          var inflate_fast = require2("./inffast");
          var inflate_table = require2("./inftrees");
          var CODES = 0;
          var LENS = 1;
          var DISTS = 2;
          var Z_FINISH = 4;
          var Z_BLOCK = 5;
          var Z_TREES = 6;
          var Z_OK = 0;
          var Z_STREAM_END = 1;
          var Z_NEED_DICT = 2;
          var Z_STREAM_ERROR = -2;
          var Z_DATA_ERROR = -3;
          var Z_MEM_ERROR = -4;
          var Z_BUF_ERROR = -5;
          var Z_DEFLATED = 8;
          var HEAD = 1;
          var FLAGS = 2;
          var TIME = 3;
          var OS = 4;
          var EXLEN = 5;
          var EXTRA = 6;
          var NAME = 7;
          var COMMENT = 8;
          var HCRC = 9;
          var DICTID = 10;
          var DICT = 11;
          var TYPE = 12;
          var TYPEDO = 13;
          var STORED = 14;
          var COPY_ = 15;
          var COPY = 16;
          var TABLE = 17;
          var LENLENS = 18;
          var CODELENS = 19;
          var LEN_ = 20;
          var LEN = 21;
          var LENEXT = 22;
          var DIST = 23;
          var DISTEXT = 24;
          var MATCH = 25;
          var LIT = 26;
          var CHECK = 27;
          var LENGTH = 28;
          var DONE = 29;
          var BAD = 30;
          var MEM = 31;
          var SYNC = 32;
          var ENOUGH_LENS = 852;
          var ENOUGH_DISTS = 592;
          var MAX_WBITS = 15;
          var DEF_WBITS = MAX_WBITS;
          function zswap32(q) {
            return (q >>> 24 & 255) + (q >>> 8 & 65280) + ((q & 65280) << 8) + ((q & 255) << 24);
          }
          function InflateState() {
            this.mode = 0;
            this.last = false;
            this.wrap = 0;
            this.havedict = false;
            this.flags = 0;
            this.dmax = 0;
            this.check = 0;
            this.total = 0;
            this.head = null;
            this.wbits = 0;
            this.wsize = 0;
            this.whave = 0;
            this.wnext = 0;
            this.window = null;
            this.hold = 0;
            this.bits = 0;
            this.length = 0;
            this.offset = 0;
            this.extra = 0;
            this.lencode = null;
            this.distcode = null;
            this.lenbits = 0;
            this.distbits = 0;
            this.ncode = 0;
            this.nlen = 0;
            this.ndist = 0;
            this.have = 0;
            this.next = null;
            this.lens = new utils.Buf16(320);
            this.work = new utils.Buf16(288);
            this.lendyn = null;
            this.distdyn = null;
            this.sane = 0;
            this.back = 0;
            this.was = 0;
          }
          function inflateResetKeep(strm) {
            var state2;
            if (!strm || !strm.state) {
              return Z_STREAM_ERROR;
            }
            state2 = strm.state;
            strm.total_in = strm.total_out = state2.total = 0;
            strm.msg = "";
            if (state2.wrap) {
              strm.adler = state2.wrap & 1;
            }
            state2.mode = HEAD;
            state2.last = 0;
            state2.havedict = 0;
            state2.dmax = 32768;
            state2.head = null;
            state2.hold = 0;
            state2.bits = 0;
            state2.lencode = state2.lendyn = new utils.Buf32(ENOUGH_LENS);
            state2.distcode = state2.distdyn = new utils.Buf32(ENOUGH_DISTS);
            state2.sane = 1;
            state2.back = -1;
            return Z_OK;
          }
          function inflateReset(strm) {
            var state2;
            if (!strm || !strm.state) {
              return Z_STREAM_ERROR;
            }
            state2 = strm.state;
            state2.wsize = 0;
            state2.whave = 0;
            state2.wnext = 0;
            return inflateResetKeep(strm);
          }
          function inflateReset2(strm, windowBits) {
            var wrap;
            var state2;
            if (!strm || !strm.state) {
              return Z_STREAM_ERROR;
            }
            state2 = strm.state;
            if (windowBits < 0) {
              wrap = 0;
              windowBits = -windowBits;
            } else {
              wrap = (windowBits >> 4) + 1;
              if (windowBits < 48) {
                windowBits &= 15;
              }
            }
            if (windowBits && (windowBits < 8 || windowBits > 15)) {
              return Z_STREAM_ERROR;
            }
            if (state2.window !== null && state2.wbits !== windowBits) {
              state2.window = null;
            }
            state2.wrap = wrap;
            state2.wbits = windowBits;
            return inflateReset(strm);
          }
          function inflateInit2(strm, windowBits) {
            var ret;
            var state2;
            if (!strm) {
              return Z_STREAM_ERROR;
            }
            state2 = new InflateState();
            strm.state = state2;
            state2.window = null;
            ret = inflateReset2(strm, windowBits);
            if (ret !== Z_OK) {
              strm.state = null;
            }
            return ret;
          }
          function inflateInit(strm) {
            return inflateInit2(strm, DEF_WBITS);
          }
          var virgin = true;
          var lenfix, distfix;
          function fixedtables(state2) {
            if (virgin) {
              var sym;
              lenfix = new utils.Buf32(512);
              distfix = new utils.Buf32(32);
              sym = 0;
              while (sym < 144) {
                state2.lens[sym++] = 8;
              }
              while (sym < 256) {
                state2.lens[sym++] = 9;
              }
              while (sym < 280) {
                state2.lens[sym++] = 7;
              }
              while (sym < 288) {
                state2.lens[sym++] = 8;
              }
              inflate_table(LENS, state2.lens, 0, 288, lenfix, 0, state2.work, { bits: 9 });
              sym = 0;
              while (sym < 32) {
                state2.lens[sym++] = 5;
              }
              inflate_table(DISTS, state2.lens, 0, 32, distfix, 0, state2.work, { bits: 5 });
              virgin = false;
            }
            state2.lencode = lenfix;
            state2.lenbits = 9;
            state2.distcode = distfix;
            state2.distbits = 5;
          }
          function updatewindow(strm, src, end, copy) {
            var dist;
            var state2 = strm.state;
            if (state2.window === null) {
              state2.wsize = 1 << state2.wbits;
              state2.wnext = 0;
              state2.whave = 0;
              state2.window = new utils.Buf8(state2.wsize);
            }
            if (copy >= state2.wsize) {
              utils.arraySet(state2.window, src, end - state2.wsize, state2.wsize, 0);
              state2.wnext = 0;
              state2.whave = state2.wsize;
            } else {
              dist = state2.wsize - state2.wnext;
              if (dist > copy) {
                dist = copy;
              }
              utils.arraySet(state2.window, src, end - copy, dist, state2.wnext);
              copy -= dist;
              if (copy) {
                utils.arraySet(state2.window, src, end - copy, copy, 0);
                state2.wnext = copy;
                state2.whave = state2.wsize;
              } else {
                state2.wnext += dist;
                if (state2.wnext === state2.wsize) {
                  state2.wnext = 0;
                }
                if (state2.whave < state2.wsize) {
                  state2.whave += dist;
                }
              }
            }
            return 0;
          }
          function inflate(strm, flush) {
            var state2;
            var input, output;
            var next;
            var put;
            var have, left;
            var hold;
            var bits;
            var _in, _out;
            var copy;
            var from;
            var from_source;
            var here = 0;
            var here_bits, here_op, here_val;
            var last_bits, last_op, last_val;
            var len;
            var ret;
            var hbuf = new utils.Buf8(4);
            var opts;
            var n;
            var order = (
              /* permutation of code lengths */
              [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]
            );
            if (!strm || !strm.state || !strm.output || !strm.input && strm.avail_in !== 0) {
              return Z_STREAM_ERROR;
            }
            state2 = strm.state;
            if (state2.mode === TYPE) {
              state2.mode = TYPEDO;
            }
            put = strm.next_out;
            output = strm.output;
            left = strm.avail_out;
            next = strm.next_in;
            input = strm.input;
            have = strm.avail_in;
            hold = state2.hold;
            bits = state2.bits;
            _in = have;
            _out = left;
            ret = Z_OK;
            inf_leave:
              for (; ; ) {
                switch (state2.mode) {
                  case HEAD:
                    if (state2.wrap === 0) {
                      state2.mode = TYPEDO;
                      break;
                    }
                    while (bits < 16) {
                      if (have === 0) {
                        break inf_leave;
                      }
                      have--;
                      hold += input[next++] << bits;
                      bits += 8;
                    }
                    if (state2.wrap & 2 && hold === 35615) {
                      state2.check = 0;
                      hbuf[0] = hold & 255;
                      hbuf[1] = hold >>> 8 & 255;
                      state2.check = crc322(state2.check, hbuf, 2, 0);
                      hold = 0;
                      bits = 0;
                      state2.mode = FLAGS;
                      break;
                    }
                    state2.flags = 0;
                    if (state2.head) {
                      state2.head.done = false;
                    }
                    if (!(state2.wrap & 1) || /* check if zlib header allowed */
                    (((hold & 255) << 8) + (hold >> 8)) % 31) {
                      strm.msg = "incorrect header check";
                      state2.mode = BAD;
                      break;
                    }
                    if ((hold & 15) !== Z_DEFLATED) {
                      strm.msg = "unknown compression method";
                      state2.mode = BAD;
                      break;
                    }
                    hold >>>= 4;
                    bits -= 4;
                    len = (hold & 15) + 8;
                    if (state2.wbits === 0) {
                      state2.wbits = len;
                    } else if (len > state2.wbits) {
                      strm.msg = "invalid window size";
                      state2.mode = BAD;
                      break;
                    }
                    state2.dmax = 1 << len;
                    strm.adler = state2.check = 1;
                    state2.mode = hold & 512 ? DICTID : TYPE;
                    hold = 0;
                    bits = 0;
                    break;
                  case FLAGS:
                    while (bits < 16) {
                      if (have === 0) {
                        break inf_leave;
                      }
                      have--;
                      hold += input[next++] << bits;
                      bits += 8;
                    }
                    state2.flags = hold;
                    if ((state2.flags & 255) !== Z_DEFLATED) {
                      strm.msg = "unknown compression method";
                      state2.mode = BAD;
                      break;
                    }
                    if (state2.flags & 57344) {
                      strm.msg = "unknown header flags set";
                      state2.mode = BAD;
                      break;
                    }
                    if (state2.head) {
                      state2.head.text = hold >> 8 & 1;
                    }
                    if (state2.flags & 512) {
                      hbuf[0] = hold & 255;
                      hbuf[1] = hold >>> 8 & 255;
                      state2.check = crc322(state2.check, hbuf, 2, 0);
                    }
                    hold = 0;
                    bits = 0;
                    state2.mode = TIME;
                  /* falls through */
                  case TIME:
                    while (bits < 32) {
                      if (have === 0) {
                        break inf_leave;
                      }
                      have--;
                      hold += input[next++] << bits;
                      bits += 8;
                    }
                    if (state2.head) {
                      state2.head.time = hold;
                    }
                    if (state2.flags & 512) {
                      hbuf[0] = hold & 255;
                      hbuf[1] = hold >>> 8 & 255;
                      hbuf[2] = hold >>> 16 & 255;
                      hbuf[3] = hold >>> 24 & 255;
                      state2.check = crc322(state2.check, hbuf, 4, 0);
                    }
                    hold = 0;
                    bits = 0;
                    state2.mode = OS;
                  /* falls through */
                  case OS:
                    while (bits < 16) {
                      if (have === 0) {
                        break inf_leave;
                      }
                      have--;
                      hold += input[next++] << bits;
                      bits += 8;
                    }
                    if (state2.head) {
                      state2.head.xflags = hold & 255;
                      state2.head.os = hold >> 8;
                    }
                    if (state2.flags & 512) {
                      hbuf[0] = hold & 255;
                      hbuf[1] = hold >>> 8 & 255;
                      state2.check = crc322(state2.check, hbuf, 2, 0);
                    }
                    hold = 0;
                    bits = 0;
                    state2.mode = EXLEN;
                  /* falls through */
                  case EXLEN:
                    if (state2.flags & 1024) {
                      while (bits < 16) {
                        if (have === 0) {
                          break inf_leave;
                        }
                        have--;
                        hold += input[next++] << bits;
                        bits += 8;
                      }
                      state2.length = hold;
                      if (state2.head) {
                        state2.head.extra_len = hold;
                      }
                      if (state2.flags & 512) {
                        hbuf[0] = hold & 255;
                        hbuf[1] = hold >>> 8 & 255;
                        state2.check = crc322(state2.check, hbuf, 2, 0);
                      }
                      hold = 0;
                      bits = 0;
                    } else if (state2.head) {
                      state2.head.extra = null;
                    }
                    state2.mode = EXTRA;
                  /* falls through */
                  case EXTRA:
                    if (state2.flags & 1024) {
                      copy = state2.length;
                      if (copy > have) {
                        copy = have;
                      }
                      if (copy) {
                        if (state2.head) {
                          len = state2.head.extra_len - state2.length;
                          if (!state2.head.extra) {
                            state2.head.extra = new Array(state2.head.extra_len);
                          }
                          utils.arraySet(
                            state2.head.extra,
                            input,
                            next,
                            // extra field is limited to 65536 bytes
                            // - no need for additional size check
                            copy,
                            /*len + copy > state.head.extra_max - len ? state.head.extra_max : copy,*/
                            len
                          );
                        }
                        if (state2.flags & 512) {
                          state2.check = crc322(state2.check, input, copy, next);
                        }
                        have -= copy;
                        next += copy;
                        state2.length -= copy;
                      }
                      if (state2.length) {
                        break inf_leave;
                      }
                    }
                    state2.length = 0;
                    state2.mode = NAME;
                  /* falls through */
                  case NAME:
                    if (state2.flags & 2048) {
                      if (have === 0) {
                        break inf_leave;
                      }
                      copy = 0;
                      do {
                        len = input[next + copy++];
                        if (state2.head && len && state2.length < 65536) {
                          state2.head.name += String.fromCharCode(len);
                        }
                      } while (len && copy < have);
                      if (state2.flags & 512) {
                        state2.check = crc322(state2.check, input, copy, next);
                      }
                      have -= copy;
                      next += copy;
                      if (len) {
                        break inf_leave;
                      }
                    } else if (state2.head) {
                      state2.head.name = null;
                    }
                    state2.length = 0;
                    state2.mode = COMMENT;
                  /* falls through */
                  case COMMENT:
                    if (state2.flags & 4096) {
                      if (have === 0) {
                        break inf_leave;
                      }
                      copy = 0;
                      do {
                        len = input[next + copy++];
                        if (state2.head && len && state2.length < 65536) {
                          state2.head.comment += String.fromCharCode(len);
                        }
                      } while (len && copy < have);
                      if (state2.flags & 512) {
                        state2.check = crc322(state2.check, input, copy, next);
                      }
                      have -= copy;
                      next += copy;
                      if (len) {
                        break inf_leave;
                      }
                    } else if (state2.head) {
                      state2.head.comment = null;
                    }
                    state2.mode = HCRC;
                  /* falls through */
                  case HCRC:
                    if (state2.flags & 512) {
                      while (bits < 16) {
                        if (have === 0) {
                          break inf_leave;
                        }
                        have--;
                        hold += input[next++] << bits;
                        bits += 8;
                      }
                      if (hold !== (state2.check & 65535)) {
                        strm.msg = "header crc mismatch";
                        state2.mode = BAD;
                        break;
                      }
                      hold = 0;
                      bits = 0;
                    }
                    if (state2.head) {
                      state2.head.hcrc = state2.flags >> 9 & 1;
                      state2.head.done = true;
                    }
                    strm.adler = state2.check = 0;
                    state2.mode = TYPE;
                    break;
                  case DICTID:
                    while (bits < 32) {
                      if (have === 0) {
                        break inf_leave;
                      }
                      have--;
                      hold += input[next++] << bits;
                      bits += 8;
                    }
                    strm.adler = state2.check = zswap32(hold);
                    hold = 0;
                    bits = 0;
                    state2.mode = DICT;
                  /* falls through */
                  case DICT:
                    if (state2.havedict === 0) {
                      strm.next_out = put;
                      strm.avail_out = left;
                      strm.next_in = next;
                      strm.avail_in = have;
                      state2.hold = hold;
                      state2.bits = bits;
                      return Z_NEED_DICT;
                    }
                    strm.adler = state2.check = 1;
                    state2.mode = TYPE;
                  /* falls through */
                  case TYPE:
                    if (flush === Z_BLOCK || flush === Z_TREES) {
                      break inf_leave;
                    }
                  /* falls through */
                  case TYPEDO:
                    if (state2.last) {
                      hold >>>= bits & 7;
                      bits -= bits & 7;
                      state2.mode = CHECK;
                      break;
                    }
                    while (bits < 3) {
                      if (have === 0) {
                        break inf_leave;
                      }
                      have--;
                      hold += input[next++] << bits;
                      bits += 8;
                    }
                    state2.last = hold & 1;
                    hold >>>= 1;
                    bits -= 1;
                    switch (hold & 3) {
                      case 0:
                        state2.mode = STORED;
                        break;
                      case 1:
                        fixedtables(state2);
                        state2.mode = LEN_;
                        if (flush === Z_TREES) {
                          hold >>>= 2;
                          bits -= 2;
                          break inf_leave;
                        }
                        break;
                      case 2:
                        state2.mode = TABLE;
                        break;
                      case 3:
                        strm.msg = "invalid block type";
                        state2.mode = BAD;
                    }
                    hold >>>= 2;
                    bits -= 2;
                    break;
                  case STORED:
                    hold >>>= bits & 7;
                    bits -= bits & 7;
                    while (bits < 32) {
                      if (have === 0) {
                        break inf_leave;
                      }
                      have--;
                      hold += input[next++] << bits;
                      bits += 8;
                    }
                    if ((hold & 65535) !== (hold >>> 16 ^ 65535)) {
                      strm.msg = "invalid stored block lengths";
                      state2.mode = BAD;
                      break;
                    }
                    state2.length = hold & 65535;
                    hold = 0;
                    bits = 0;
                    state2.mode = COPY_;
                    if (flush === Z_TREES) {
                      break inf_leave;
                    }
                  /* falls through */
                  case COPY_:
                    state2.mode = COPY;
                  /* falls through */
                  case COPY:
                    copy = state2.length;
                    if (copy) {
                      if (copy > have) {
                        copy = have;
                      }
                      if (copy > left) {
                        copy = left;
                      }
                      if (copy === 0) {
                        break inf_leave;
                      }
                      utils.arraySet(output, input, next, copy, put);
                      have -= copy;
                      next += copy;
                      left -= copy;
                      put += copy;
                      state2.length -= copy;
                      break;
                    }
                    state2.mode = TYPE;
                    break;
                  case TABLE:
                    while (bits < 14) {
                      if (have === 0) {
                        break inf_leave;
                      }
                      have--;
                      hold += input[next++] << bits;
                      bits += 8;
                    }
                    state2.nlen = (hold & 31) + 257;
                    hold >>>= 5;
                    bits -= 5;
                    state2.ndist = (hold & 31) + 1;
                    hold >>>= 5;
                    bits -= 5;
                    state2.ncode = (hold & 15) + 4;
                    hold >>>= 4;
                    bits -= 4;
                    if (state2.nlen > 286 || state2.ndist > 30) {
                      strm.msg = "too many length or distance symbols";
                      state2.mode = BAD;
                      break;
                    }
                    state2.have = 0;
                    state2.mode = LENLENS;
                  /* falls through */
                  case LENLENS:
                    while (state2.have < state2.ncode) {
                      while (bits < 3) {
                        if (have === 0) {
                          break inf_leave;
                        }
                        have--;
                        hold += input[next++] << bits;
                        bits += 8;
                      }
                      state2.lens[order[state2.have++]] = hold & 7;
                      hold >>>= 3;
                      bits -= 3;
                    }
                    while (state2.have < 19) {
                      state2.lens[order[state2.have++]] = 0;
                    }
                    state2.lencode = state2.lendyn;
                    state2.lenbits = 7;
                    opts = { bits: state2.lenbits };
                    ret = inflate_table(CODES, state2.lens, 0, 19, state2.lencode, 0, state2.work, opts);
                    state2.lenbits = opts.bits;
                    if (ret) {
                      strm.msg = "invalid code lengths set";
                      state2.mode = BAD;
                      break;
                    }
                    state2.have = 0;
                    state2.mode = CODELENS;
                  /* falls through */
                  case CODELENS:
                    while (state2.have < state2.nlen + state2.ndist) {
                      for (; ; ) {
                        here = state2.lencode[hold & (1 << state2.lenbits) - 1];
                        here_bits = here >>> 24;
                        here_op = here >>> 16 & 255;
                        here_val = here & 65535;
                        if (here_bits <= bits) {
                          break;
                        }
                        if (have === 0) {
                          break inf_leave;
                        }
                        have--;
                        hold += input[next++] << bits;
                        bits += 8;
                      }
                      if (here_val < 16) {
                        hold >>>= here_bits;
                        bits -= here_bits;
                        state2.lens[state2.have++] = here_val;
                      } else {
                        if (here_val === 16) {
                          n = here_bits + 2;
                          while (bits < n) {
                            if (have === 0) {
                              break inf_leave;
                            }
                            have--;
                            hold += input[next++] << bits;
                            bits += 8;
                          }
                          hold >>>= here_bits;
                          bits -= here_bits;
                          if (state2.have === 0) {
                            strm.msg = "invalid bit length repeat";
                            state2.mode = BAD;
                            break;
                          }
                          len = state2.lens[state2.have - 1];
                          copy = 3 + (hold & 3);
                          hold >>>= 2;
                          bits -= 2;
                        } else if (here_val === 17) {
                          n = here_bits + 3;
                          while (bits < n) {
                            if (have === 0) {
                              break inf_leave;
                            }
                            have--;
                            hold += input[next++] << bits;
                            bits += 8;
                          }
                          hold >>>= here_bits;
                          bits -= here_bits;
                          len = 0;
                          copy = 3 + (hold & 7);
                          hold >>>= 3;
                          bits -= 3;
                        } else {
                          n = here_bits + 7;
                          while (bits < n) {
                            if (have === 0) {
                              break inf_leave;
                            }
                            have--;
                            hold += input[next++] << bits;
                            bits += 8;
                          }
                          hold >>>= here_bits;
                          bits -= here_bits;
                          len = 0;
                          copy = 11 + (hold & 127);
                          hold >>>= 7;
                          bits -= 7;
                        }
                        if (state2.have + copy > state2.nlen + state2.ndist) {
                          strm.msg = "invalid bit length repeat";
                          state2.mode = BAD;
                          break;
                        }
                        while (copy--) {
                          state2.lens[state2.have++] = len;
                        }
                      }
                    }
                    if (state2.mode === BAD) {
                      break;
                    }
                    if (state2.lens[256] === 0) {
                      strm.msg = "invalid code -- missing end-of-block";
                      state2.mode = BAD;
                      break;
                    }
                    state2.lenbits = 9;
                    opts = { bits: state2.lenbits };
                    ret = inflate_table(LENS, state2.lens, 0, state2.nlen, state2.lencode, 0, state2.work, opts);
                    state2.lenbits = opts.bits;
                    if (ret) {
                      strm.msg = "invalid literal/lengths set";
                      state2.mode = BAD;
                      break;
                    }
                    state2.distbits = 6;
                    state2.distcode = state2.distdyn;
                    opts = { bits: state2.distbits };
                    ret = inflate_table(DISTS, state2.lens, state2.nlen, state2.ndist, state2.distcode, 0, state2.work, opts);
                    state2.distbits = opts.bits;
                    if (ret) {
                      strm.msg = "invalid distances set";
                      state2.mode = BAD;
                      break;
                    }
                    state2.mode = LEN_;
                    if (flush === Z_TREES) {
                      break inf_leave;
                    }
                  /* falls through */
                  case LEN_:
                    state2.mode = LEN;
                  /* falls through */
                  case LEN:
                    if (have >= 6 && left >= 258) {
                      strm.next_out = put;
                      strm.avail_out = left;
                      strm.next_in = next;
                      strm.avail_in = have;
                      state2.hold = hold;
                      state2.bits = bits;
                      inflate_fast(strm, _out);
                      put = strm.next_out;
                      output = strm.output;
                      left = strm.avail_out;
                      next = strm.next_in;
                      input = strm.input;
                      have = strm.avail_in;
                      hold = state2.hold;
                      bits = state2.bits;
                      if (state2.mode === TYPE) {
                        state2.back = -1;
                      }
                      break;
                    }
                    state2.back = 0;
                    for (; ; ) {
                      here = state2.lencode[hold & (1 << state2.lenbits) - 1];
                      here_bits = here >>> 24;
                      here_op = here >>> 16 & 255;
                      here_val = here & 65535;
                      if (here_bits <= bits) {
                        break;
                      }
                      if (have === 0) {
                        break inf_leave;
                      }
                      have--;
                      hold += input[next++] << bits;
                      bits += 8;
                    }
                    if (here_op && (here_op & 240) === 0) {
                      last_bits = here_bits;
                      last_op = here_op;
                      last_val = here_val;
                      for (; ; ) {
                        here = state2.lencode[last_val + ((hold & (1 << last_bits + last_op) - 1) >> last_bits)];
                        here_bits = here >>> 24;
                        here_op = here >>> 16 & 255;
                        here_val = here & 65535;
                        if (last_bits + here_bits <= bits) {
                          break;
                        }
                        if (have === 0) {
                          break inf_leave;
                        }
                        have--;
                        hold += input[next++] << bits;
                        bits += 8;
                      }
                      hold >>>= last_bits;
                      bits -= last_bits;
                      state2.back += last_bits;
                    }
                    hold >>>= here_bits;
                    bits -= here_bits;
                    state2.back += here_bits;
                    state2.length = here_val;
                    if (here_op === 0) {
                      state2.mode = LIT;
                      break;
                    }
                    if (here_op & 32) {
                      state2.back = -1;
                      state2.mode = TYPE;
                      break;
                    }
                    if (here_op & 64) {
                      strm.msg = "invalid literal/length code";
                      state2.mode = BAD;
                      break;
                    }
                    state2.extra = here_op & 15;
                    state2.mode = LENEXT;
                  /* falls through */
                  case LENEXT:
                    if (state2.extra) {
                      n = state2.extra;
                      while (bits < n) {
                        if (have === 0) {
                          break inf_leave;
                        }
                        have--;
                        hold += input[next++] << bits;
                        bits += 8;
                      }
                      state2.length += hold & (1 << state2.extra) - 1;
                      hold >>>= state2.extra;
                      bits -= state2.extra;
                      state2.back += state2.extra;
                    }
                    state2.was = state2.length;
                    state2.mode = DIST;
                  /* falls through */
                  case DIST:
                    for (; ; ) {
                      here = state2.distcode[hold & (1 << state2.distbits) - 1];
                      here_bits = here >>> 24;
                      here_op = here >>> 16 & 255;
                      here_val = here & 65535;
                      if (here_bits <= bits) {
                        break;
                      }
                      if (have === 0) {
                        break inf_leave;
                      }
                      have--;
                      hold += input[next++] << bits;
                      bits += 8;
                    }
                    if ((here_op & 240) === 0) {
                      last_bits = here_bits;
                      last_op = here_op;
                      last_val = here_val;
                      for (; ; ) {
                        here = state2.distcode[last_val + ((hold & (1 << last_bits + last_op) - 1) >> last_bits)];
                        here_bits = here >>> 24;
                        here_op = here >>> 16 & 255;
                        here_val = here & 65535;
                        if (last_bits + here_bits <= bits) {
                          break;
                        }
                        if (have === 0) {
                          break inf_leave;
                        }
                        have--;
                        hold += input[next++] << bits;
                        bits += 8;
                      }
                      hold >>>= last_bits;
                      bits -= last_bits;
                      state2.back += last_bits;
                    }
                    hold >>>= here_bits;
                    bits -= here_bits;
                    state2.back += here_bits;
                    if (here_op & 64) {
                      strm.msg = "invalid distance code";
                      state2.mode = BAD;
                      break;
                    }
                    state2.offset = here_val;
                    state2.extra = here_op & 15;
                    state2.mode = DISTEXT;
                  /* falls through */
                  case DISTEXT:
                    if (state2.extra) {
                      n = state2.extra;
                      while (bits < n) {
                        if (have === 0) {
                          break inf_leave;
                        }
                        have--;
                        hold += input[next++] << bits;
                        bits += 8;
                      }
                      state2.offset += hold & (1 << state2.extra) - 1;
                      hold >>>= state2.extra;
                      bits -= state2.extra;
                      state2.back += state2.extra;
                    }
                    if (state2.offset > state2.dmax) {
                      strm.msg = "invalid distance too far back";
                      state2.mode = BAD;
                      break;
                    }
                    state2.mode = MATCH;
                  /* falls through */
                  case MATCH:
                    if (left === 0) {
                      break inf_leave;
                    }
                    copy = _out - left;
                    if (state2.offset > copy) {
                      copy = state2.offset - copy;
                      if (copy > state2.whave) {
                        if (state2.sane) {
                          strm.msg = "invalid distance too far back";
                          state2.mode = BAD;
                          break;
                        }
                      }
                      if (copy > state2.wnext) {
                        copy -= state2.wnext;
                        from = state2.wsize - copy;
                      } else {
                        from = state2.wnext - copy;
                      }
                      if (copy > state2.length) {
                        copy = state2.length;
                      }
                      from_source = state2.window;
                    } else {
                      from_source = output;
                      from = put - state2.offset;
                      copy = state2.length;
                    }
                    if (copy > left) {
                      copy = left;
                    }
                    left -= copy;
                    state2.length -= copy;
                    do {
                      output[put++] = from_source[from++];
                    } while (--copy);
                    if (state2.length === 0) {
                      state2.mode = LEN;
                    }
                    break;
                  case LIT:
                    if (left === 0) {
                      break inf_leave;
                    }
                    output[put++] = state2.length;
                    left--;
                    state2.mode = LEN;
                    break;
                  case CHECK:
                    if (state2.wrap) {
                      while (bits < 32) {
                        if (have === 0) {
                          break inf_leave;
                        }
                        have--;
                        hold |= input[next++] << bits;
                        bits += 8;
                      }
                      _out -= left;
                      strm.total_out += _out;
                      state2.total += _out;
                      if (_out) {
                        strm.adler = state2.check = /*UPDATE(state.check, put - _out, _out);*/
                        state2.flags ? crc322(state2.check, output, _out, put - _out) : adler32(state2.check, output, _out, put - _out);
                      }
                      _out = left;
                      if ((state2.flags ? hold : zswap32(hold)) !== state2.check) {
                        strm.msg = "incorrect data check";
                        state2.mode = BAD;
                        break;
                      }
                      hold = 0;
                      bits = 0;
                    }
                    state2.mode = LENGTH;
                  /* falls through */
                  case LENGTH:
                    if (state2.wrap && state2.flags) {
                      while (bits < 32) {
                        if (have === 0) {
                          break inf_leave;
                        }
                        have--;
                        hold += input[next++] << bits;
                        bits += 8;
                      }
                      if (hold !== (state2.total & 4294967295)) {
                        strm.msg = "incorrect length check";
                        state2.mode = BAD;
                        break;
                      }
                      hold = 0;
                      bits = 0;
                    }
                    state2.mode = DONE;
                  /* falls through */
                  case DONE:
                    ret = Z_STREAM_END;
                    break inf_leave;
                  case BAD:
                    ret = Z_DATA_ERROR;
                    break inf_leave;
                  case MEM:
                    return Z_MEM_ERROR;
                  case SYNC:
                  /* falls through */
                  default:
                    return Z_STREAM_ERROR;
                }
              }
            strm.next_out = put;
            strm.avail_out = left;
            strm.next_in = next;
            strm.avail_in = have;
            state2.hold = hold;
            state2.bits = bits;
            if (state2.wsize || _out !== strm.avail_out && state2.mode < BAD && (state2.mode < CHECK || flush !== Z_FINISH)) {
              if (updatewindow(strm, strm.output, strm.next_out, _out - strm.avail_out)) {
                state2.mode = MEM;
                return Z_MEM_ERROR;
              }
            }
            _in -= strm.avail_in;
            _out -= strm.avail_out;
            strm.total_in += _in;
            strm.total_out += _out;
            state2.total += _out;
            if (state2.wrap && _out) {
              strm.adler = state2.check = /*UPDATE(state.check, strm.next_out - _out, _out);*/
              state2.flags ? crc322(state2.check, output, _out, strm.next_out - _out) : adler32(state2.check, output, _out, strm.next_out - _out);
            }
            strm.data_type = state2.bits + (state2.last ? 64 : 0) + (state2.mode === TYPE ? 128 : 0) + (state2.mode === LEN_ || state2.mode === COPY_ ? 256 : 0);
            if ((_in === 0 && _out === 0 || flush === Z_FINISH) && ret === Z_OK) {
              ret = Z_BUF_ERROR;
            }
            return ret;
          }
          function inflateEnd(strm) {
            if (!strm || !strm.state) {
              return Z_STREAM_ERROR;
            }
            var state2 = strm.state;
            if (state2.window) {
              state2.window = null;
            }
            strm.state = null;
            return Z_OK;
          }
          function inflateGetHeader(strm, head) {
            var state2;
            if (!strm || !strm.state) {
              return Z_STREAM_ERROR;
            }
            state2 = strm.state;
            if ((state2.wrap & 2) === 0) {
              return Z_STREAM_ERROR;
            }
            state2.head = head;
            head.done = false;
            return Z_OK;
          }
          function inflateSetDictionary(strm, dictionary) {
            var dictLength = dictionary.length;
            var state2;
            var dictid;
            var ret;
            if (!strm || !strm.state) {
              return Z_STREAM_ERROR;
            }
            state2 = strm.state;
            if (state2.wrap !== 0 && state2.mode !== DICT) {
              return Z_STREAM_ERROR;
            }
            if (state2.mode === DICT) {
              dictid = 1;
              dictid = adler32(dictid, dictionary, dictLength, 0);
              if (dictid !== state2.check) {
                return Z_DATA_ERROR;
              }
            }
            ret = updatewindow(strm, dictionary, dictLength, dictLength);
            if (ret) {
              state2.mode = MEM;
              return Z_MEM_ERROR;
            }
            state2.havedict = 1;
            return Z_OK;
          }
          exports3.inflateReset = inflateReset;
          exports3.inflateReset2 = inflateReset2;
          exports3.inflateResetKeep = inflateResetKeep;
          exports3.inflateInit = inflateInit;
          exports3.inflateInit2 = inflateInit2;
          exports3.inflate = inflate;
          exports3.inflateEnd = inflateEnd;
          exports3.inflateGetHeader = inflateGetHeader;
          exports3.inflateSetDictionary = inflateSetDictionary;
          exports3.inflateInfo = "pako inflate (from Nodeca project)";
        }, { "../utils/common": 41, "./adler32": 43, "./crc32": 45, "./inffast": 48, "./inftrees": 50 }], 50: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("../utils/common");
          var MAXBITS = 15;
          var ENOUGH_LENS = 852;
          var ENOUGH_DISTS = 592;
          var CODES = 0;
          var LENS = 1;
          var DISTS = 2;
          var lbase = [
            /* Length codes 257..285 base */
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            13,
            15,
            17,
            19,
            23,
            27,
            31,
            35,
            43,
            51,
            59,
            67,
            83,
            99,
            115,
            131,
            163,
            195,
            227,
            258,
            0,
            0
          ];
          var lext = [
            /* Length codes 257..285 extra */
            16,
            16,
            16,
            16,
            16,
            16,
            16,
            16,
            17,
            17,
            17,
            17,
            18,
            18,
            18,
            18,
            19,
            19,
            19,
            19,
            20,
            20,
            20,
            20,
            21,
            21,
            21,
            21,
            16,
            72,
            78
          ];
          var dbase = [
            /* Distance codes 0..29 base */
            1,
            2,
            3,
            4,
            5,
            7,
            9,
            13,
            17,
            25,
            33,
            49,
            65,
            97,
            129,
            193,
            257,
            385,
            513,
            769,
            1025,
            1537,
            2049,
            3073,
            4097,
            6145,
            8193,
            12289,
            16385,
            24577,
            0,
            0
          ];
          var dext = [
            /* Distance codes 0..29 extra */
            16,
            16,
            16,
            16,
            17,
            17,
            18,
            18,
            19,
            19,
            20,
            20,
            21,
            21,
            22,
            22,
            23,
            23,
            24,
            24,
            25,
            25,
            26,
            26,
            27,
            27,
            28,
            28,
            29,
            29,
            64,
            64
          ];
          module3.exports = function inflate_table(type, lens, lens_index, codes, table, table_index, work, opts) {
            var bits = opts.bits;
            var len = 0;
            var sym = 0;
            var min = 0, max = 0;
            var root = 0;
            var curr = 0;
            var drop = 0;
            var left = 0;
            var used = 0;
            var huff = 0;
            var incr;
            var fill;
            var low;
            var mask;
            var next;
            var base = null;
            var base_index = 0;
            var end;
            var count = new utils.Buf16(MAXBITS + 1);
            var offs = new utils.Buf16(MAXBITS + 1);
            var extra = null;
            var extra_index = 0;
            var here_bits, here_op, here_val;
            for (len = 0; len <= MAXBITS; len++) {
              count[len] = 0;
            }
            for (sym = 0; sym < codes; sym++) {
              count[lens[lens_index + sym]]++;
            }
            root = bits;
            for (max = MAXBITS; max >= 1; max--) {
              if (count[max] !== 0) {
                break;
              }
            }
            if (root > max) {
              root = max;
            }
            if (max === 0) {
              table[table_index++] = 1 << 24 | 64 << 16 | 0;
              table[table_index++] = 1 << 24 | 64 << 16 | 0;
              opts.bits = 1;
              return 0;
            }
            for (min = 1; min < max; min++) {
              if (count[min] !== 0) {
                break;
              }
            }
            if (root < min) {
              root = min;
            }
            left = 1;
            for (len = 1; len <= MAXBITS; len++) {
              left <<= 1;
              left -= count[len];
              if (left < 0) {
                return -1;
              }
            }
            if (left > 0 && (type === CODES || max !== 1)) {
              return -1;
            }
            offs[1] = 0;
            for (len = 1; len < MAXBITS; len++) {
              offs[len + 1] = offs[len] + count[len];
            }
            for (sym = 0; sym < codes; sym++) {
              if (lens[lens_index + sym] !== 0) {
                work[offs[lens[lens_index + sym]]++] = sym;
              }
            }
            if (type === CODES) {
              base = extra = work;
              end = 19;
            } else if (type === LENS) {
              base = lbase;
              base_index -= 257;
              extra = lext;
              extra_index -= 257;
              end = 256;
            } else {
              base = dbase;
              extra = dext;
              end = -1;
            }
            huff = 0;
            sym = 0;
            len = min;
            next = table_index;
            curr = root;
            drop = 0;
            low = -1;
            used = 1 << root;
            mask = used - 1;
            if (type === LENS && used > ENOUGH_LENS || type === DISTS && used > ENOUGH_DISTS) {
              return 1;
            }
            for (; ; ) {
              here_bits = len - drop;
              if (work[sym] < end) {
                here_op = 0;
                here_val = work[sym];
              } else if (work[sym] > end) {
                here_op = extra[extra_index + work[sym]];
                here_val = base[base_index + work[sym]];
              } else {
                here_op = 32 + 64;
                here_val = 0;
              }
              incr = 1 << len - drop;
              fill = 1 << curr;
              min = fill;
              do {
                fill -= incr;
                table[next + (huff >> drop) + fill] = here_bits << 24 | here_op << 16 | here_val | 0;
              } while (fill !== 0);
              incr = 1 << len - 1;
              while (huff & incr) {
                incr >>= 1;
              }
              if (incr !== 0) {
                huff &= incr - 1;
                huff += incr;
              } else {
                huff = 0;
              }
              sym++;
              if (--count[len] === 0) {
                if (len === max) {
                  break;
                }
                len = lens[lens_index + work[sym]];
              }
              if (len > root && (huff & mask) !== low) {
                if (drop === 0) {
                  drop = root;
                }
                next += min;
                curr = len - drop;
                left = 1 << curr;
                while (curr + drop < max) {
                  left -= count[curr + drop];
                  if (left <= 0) {
                    break;
                  }
                  curr++;
                  left <<= 1;
                }
                used += 1 << curr;
                if (type === LENS && used > ENOUGH_LENS || type === DISTS && used > ENOUGH_DISTS) {
                  return 1;
                }
                low = huff & mask;
                table[low] = root << 24 | curr << 16 | next - table_index | 0;
              }
            }
            if (huff !== 0) {
              table[next + huff] = len - drop << 24 | 64 << 16 | 0;
            }
            opts.bits = root;
            return 0;
          };
        }, { "../utils/common": 41 }], 51: [function(require2, module3, exports3) {
          "use strict";
          module3.exports = {
            2: "need dictionary",
            /* Z_NEED_DICT       2  */
            1: "stream end",
            /* Z_STREAM_END      1  */
            0: "",
            /* Z_OK              0  */
            "-1": "file error",
            /* Z_ERRNO         (-1) */
            "-2": "stream error",
            /* Z_STREAM_ERROR  (-2) */
            "-3": "data error",
            /* Z_DATA_ERROR    (-3) */
            "-4": "insufficient memory",
            /* Z_MEM_ERROR     (-4) */
            "-5": "buffer error",
            /* Z_BUF_ERROR     (-5) */
            "-6": "incompatible version"
            /* Z_VERSION_ERROR (-6) */
          };
        }, {}], 52: [function(require2, module3, exports3) {
          "use strict";
          var utils = require2("../utils/common");
          var Z_FIXED = 4;
          var Z_BINARY = 0;
          var Z_TEXT = 1;
          var Z_UNKNOWN = 2;
          function zero(buf) {
            var len = buf.length;
            while (--len >= 0) {
              buf[len] = 0;
            }
          }
          var STORED_BLOCK = 0;
          var STATIC_TREES = 1;
          var DYN_TREES = 2;
          var MIN_MATCH = 3;
          var MAX_MATCH = 258;
          var LENGTH_CODES = 29;
          var LITERALS = 256;
          var L_CODES = LITERALS + 1 + LENGTH_CODES;
          var D_CODES = 30;
          var BL_CODES = 19;
          var HEAP_SIZE = 2 * L_CODES + 1;
          var MAX_BITS = 15;
          var Buf_size = 16;
          var MAX_BL_BITS = 7;
          var END_BLOCK = 256;
          var REP_3_6 = 16;
          var REPZ_3_10 = 17;
          var REPZ_11_138 = 18;
          var extra_lbits = (
            /* extra bits for each length code */
            [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0]
          );
          var extra_dbits = (
            /* extra bits for each distance code */
            [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13]
          );
          var extra_blbits = (
            /* extra bits for each bit length code */
            [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 7]
          );
          var bl_order = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
          var DIST_CODE_LEN = 512;
          var static_ltree = new Array((L_CODES + 2) * 2);
          zero(static_ltree);
          var static_dtree = new Array(D_CODES * 2);
          zero(static_dtree);
          var _dist_code = new Array(DIST_CODE_LEN);
          zero(_dist_code);
          var _length_code = new Array(MAX_MATCH - MIN_MATCH + 1);
          zero(_length_code);
          var base_length = new Array(LENGTH_CODES);
          zero(base_length);
          var base_dist = new Array(D_CODES);
          zero(base_dist);
          function StaticTreeDesc(static_tree, extra_bits, extra_base, elems, max_length) {
            this.static_tree = static_tree;
            this.extra_bits = extra_bits;
            this.extra_base = extra_base;
            this.elems = elems;
            this.max_length = max_length;
            this.has_stree = static_tree && static_tree.length;
          }
          var static_l_desc;
          var static_d_desc;
          var static_bl_desc;
          function TreeDesc(dyn_tree, stat_desc) {
            this.dyn_tree = dyn_tree;
            this.max_code = 0;
            this.stat_desc = stat_desc;
          }
          function d_code(dist) {
            return dist < 256 ? _dist_code[dist] : _dist_code[256 + (dist >>> 7)];
          }
          function put_short(s, w) {
            s.pending_buf[s.pending++] = w & 255;
            s.pending_buf[s.pending++] = w >>> 8 & 255;
          }
          function send_bits(s, value, length) {
            if (s.bi_valid > Buf_size - length) {
              s.bi_buf |= value << s.bi_valid & 65535;
              put_short(s, s.bi_buf);
              s.bi_buf = value >> Buf_size - s.bi_valid;
              s.bi_valid += length - Buf_size;
            } else {
              s.bi_buf |= value << s.bi_valid & 65535;
              s.bi_valid += length;
            }
          }
          function send_code(s, c, tree) {
            send_bits(
              s,
              tree[c * 2],
              tree[c * 2 + 1]
              /*.Len*/
            );
          }
          function bi_reverse(code, len) {
            var res = 0;
            do {
              res |= code & 1;
              code >>>= 1;
              res <<= 1;
            } while (--len > 0);
            return res >>> 1;
          }
          function bi_flush(s) {
            if (s.bi_valid === 16) {
              put_short(s, s.bi_buf);
              s.bi_buf = 0;
              s.bi_valid = 0;
            } else if (s.bi_valid >= 8) {
              s.pending_buf[s.pending++] = s.bi_buf & 255;
              s.bi_buf >>= 8;
              s.bi_valid -= 8;
            }
          }
          function gen_bitlen(s, desc) {
            var tree = desc.dyn_tree;
            var max_code = desc.max_code;
            var stree = desc.stat_desc.static_tree;
            var has_stree = desc.stat_desc.has_stree;
            var extra = desc.stat_desc.extra_bits;
            var base = desc.stat_desc.extra_base;
            var max_length = desc.stat_desc.max_length;
            var h;
            var n, m;
            var bits;
            var xbits;
            var f;
            var overflow = 0;
            for (bits = 0; bits <= MAX_BITS; bits++) {
              s.bl_count[bits] = 0;
            }
            tree[s.heap[s.heap_max] * 2 + 1] = 0;
            for (h = s.heap_max + 1; h < HEAP_SIZE; h++) {
              n = s.heap[h];
              bits = tree[tree[n * 2 + 1] * 2 + 1] + 1;
              if (bits > max_length) {
                bits = max_length;
                overflow++;
              }
              tree[n * 2 + 1] = bits;
              if (n > max_code) {
                continue;
              }
              s.bl_count[bits]++;
              xbits = 0;
              if (n >= base) {
                xbits = extra[n - base];
              }
              f = tree[n * 2];
              s.opt_len += f * (bits + xbits);
              if (has_stree) {
                s.static_len += f * (stree[n * 2 + 1] + xbits);
              }
            }
            if (overflow === 0) {
              return;
            }
            do {
              bits = max_length - 1;
              while (s.bl_count[bits] === 0) {
                bits--;
              }
              s.bl_count[bits]--;
              s.bl_count[bits + 1] += 2;
              s.bl_count[max_length]--;
              overflow -= 2;
            } while (overflow > 0);
            for (bits = max_length; bits !== 0; bits--) {
              n = s.bl_count[bits];
              while (n !== 0) {
                m = s.heap[--h];
                if (m > max_code) {
                  continue;
                }
                if (tree[m * 2 + 1] !== bits) {
                  s.opt_len += (bits - tree[m * 2 + 1]) * tree[m * 2];
                  tree[m * 2 + 1] = bits;
                }
                n--;
              }
            }
          }
          function gen_codes(tree, max_code, bl_count) {
            var next_code = new Array(MAX_BITS + 1);
            var code = 0;
            var bits;
            var n;
            for (bits = 1; bits <= MAX_BITS; bits++) {
              next_code[bits] = code = code + bl_count[bits - 1] << 1;
            }
            for (n = 0; n <= max_code; n++) {
              var len = tree[n * 2 + 1];
              if (len === 0) {
                continue;
              }
              tree[n * 2] = bi_reverse(next_code[len]++, len);
            }
          }
          function tr_static_init() {
            var n;
            var bits;
            var length;
            var code;
            var dist;
            var bl_count = new Array(MAX_BITS + 1);
            length = 0;
            for (code = 0; code < LENGTH_CODES - 1; code++) {
              base_length[code] = length;
              for (n = 0; n < 1 << extra_lbits[code]; n++) {
                _length_code[length++] = code;
              }
            }
            _length_code[length - 1] = code;
            dist = 0;
            for (code = 0; code < 16; code++) {
              base_dist[code] = dist;
              for (n = 0; n < 1 << extra_dbits[code]; n++) {
                _dist_code[dist++] = code;
              }
            }
            dist >>= 7;
            for (; code < D_CODES; code++) {
              base_dist[code] = dist << 7;
              for (n = 0; n < 1 << extra_dbits[code] - 7; n++) {
                _dist_code[256 + dist++] = code;
              }
            }
            for (bits = 0; bits <= MAX_BITS; bits++) {
              bl_count[bits] = 0;
            }
            n = 0;
            while (n <= 143) {
              static_ltree[n * 2 + 1] = 8;
              n++;
              bl_count[8]++;
            }
            while (n <= 255) {
              static_ltree[n * 2 + 1] = 9;
              n++;
              bl_count[9]++;
            }
            while (n <= 279) {
              static_ltree[n * 2 + 1] = 7;
              n++;
              bl_count[7]++;
            }
            while (n <= 287) {
              static_ltree[n * 2 + 1] = 8;
              n++;
              bl_count[8]++;
            }
            gen_codes(static_ltree, L_CODES + 1, bl_count);
            for (n = 0; n < D_CODES; n++) {
              static_dtree[n * 2 + 1] = 5;
              static_dtree[n * 2] = bi_reverse(n, 5);
            }
            static_l_desc = new StaticTreeDesc(static_ltree, extra_lbits, LITERALS + 1, L_CODES, MAX_BITS);
            static_d_desc = new StaticTreeDesc(static_dtree, extra_dbits, 0, D_CODES, MAX_BITS);
            static_bl_desc = new StaticTreeDesc(new Array(0), extra_blbits, 0, BL_CODES, MAX_BL_BITS);
          }
          function init_block(s) {
            var n;
            for (n = 0; n < L_CODES; n++) {
              s.dyn_ltree[n * 2] = 0;
            }
            for (n = 0; n < D_CODES; n++) {
              s.dyn_dtree[n * 2] = 0;
            }
            for (n = 0; n < BL_CODES; n++) {
              s.bl_tree[n * 2] = 0;
            }
            s.dyn_ltree[END_BLOCK * 2] = 1;
            s.opt_len = s.static_len = 0;
            s.last_lit = s.matches = 0;
          }
          function bi_windup(s) {
            if (s.bi_valid > 8) {
              put_short(s, s.bi_buf);
            } else if (s.bi_valid > 0) {
              s.pending_buf[s.pending++] = s.bi_buf;
            }
            s.bi_buf = 0;
            s.bi_valid = 0;
          }
          function copy_block(s, buf, len, header) {
            bi_windup(s);
            if (header) {
              put_short(s, len);
              put_short(s, ~len);
            }
            utils.arraySet(s.pending_buf, s.window, buf, len, s.pending);
            s.pending += len;
          }
          function smaller(tree, n, m, depth) {
            var _n2 = n * 2;
            var _m2 = m * 2;
            return tree[_n2] < tree[_m2] || tree[_n2] === tree[_m2] && depth[n] <= depth[m];
          }
          function pqdownheap(s, tree, k) {
            var v = s.heap[k];
            var j = k << 1;
            while (j <= s.heap_len) {
              if (j < s.heap_len && smaller(tree, s.heap[j + 1], s.heap[j], s.depth)) {
                j++;
              }
              if (smaller(tree, v, s.heap[j], s.depth)) {
                break;
              }
              s.heap[k] = s.heap[j];
              k = j;
              j <<= 1;
            }
            s.heap[k] = v;
          }
          function compress_block(s, ltree, dtree) {
            var dist;
            var lc;
            var lx = 0;
            var code;
            var extra;
            if (s.last_lit !== 0) {
              do {
                dist = s.pending_buf[s.d_buf + lx * 2] << 8 | s.pending_buf[s.d_buf + lx * 2 + 1];
                lc = s.pending_buf[s.l_buf + lx];
                lx++;
                if (dist === 0) {
                  send_code(s, lc, ltree);
                } else {
                  code = _length_code[lc];
                  send_code(s, code + LITERALS + 1, ltree);
                  extra = extra_lbits[code];
                  if (extra !== 0) {
                    lc -= base_length[code];
                    send_bits(s, lc, extra);
                  }
                  dist--;
                  code = d_code(dist);
                  send_code(s, code, dtree);
                  extra = extra_dbits[code];
                  if (extra !== 0) {
                    dist -= base_dist[code];
                    send_bits(s, dist, extra);
                  }
                }
              } while (lx < s.last_lit);
            }
            send_code(s, END_BLOCK, ltree);
          }
          function build_tree(s, desc) {
            var tree = desc.dyn_tree;
            var stree = desc.stat_desc.static_tree;
            var has_stree = desc.stat_desc.has_stree;
            var elems = desc.stat_desc.elems;
            var n, m;
            var max_code = -1;
            var node;
            s.heap_len = 0;
            s.heap_max = HEAP_SIZE;
            for (n = 0; n < elems; n++) {
              if (tree[n * 2] !== 0) {
                s.heap[++s.heap_len] = max_code = n;
                s.depth[n] = 0;
              } else {
                tree[n * 2 + 1] = 0;
              }
            }
            while (s.heap_len < 2) {
              node = s.heap[++s.heap_len] = max_code < 2 ? ++max_code : 0;
              tree[node * 2] = 1;
              s.depth[node] = 0;
              s.opt_len--;
              if (has_stree) {
                s.static_len -= stree[node * 2 + 1];
              }
            }
            desc.max_code = max_code;
            for (n = s.heap_len >> 1; n >= 1; n--) {
              pqdownheap(s, tree, n);
            }
            node = elems;
            do {
              n = s.heap[
                1
                /*SMALLEST*/
              ];
              s.heap[
                1
                /*SMALLEST*/
              ] = s.heap[s.heap_len--];
              pqdownheap(
                s,
                tree,
                1
                /*SMALLEST*/
              );
              m = s.heap[
                1
                /*SMALLEST*/
              ];
              s.heap[--s.heap_max] = n;
              s.heap[--s.heap_max] = m;
              tree[node * 2] = tree[n * 2] + tree[m * 2];
              s.depth[node] = (s.depth[n] >= s.depth[m] ? s.depth[n] : s.depth[m]) + 1;
              tree[n * 2 + 1] = tree[m * 2 + 1] = node;
              s.heap[
                1
                /*SMALLEST*/
              ] = node++;
              pqdownheap(
                s,
                tree,
                1
                /*SMALLEST*/
              );
            } while (s.heap_len >= 2);
            s.heap[--s.heap_max] = s.heap[
              1
              /*SMALLEST*/
            ];
            gen_bitlen(s, desc);
            gen_codes(tree, max_code, s.bl_count);
          }
          function scan_tree(s, tree, max_code) {
            var n;
            var prevlen = -1;
            var curlen;
            var nextlen = tree[0 * 2 + 1];
            var count = 0;
            var max_count = 7;
            var min_count = 4;
            if (nextlen === 0) {
              max_count = 138;
              min_count = 3;
            }
            tree[(max_code + 1) * 2 + 1] = 65535;
            for (n = 0; n <= max_code; n++) {
              curlen = nextlen;
              nextlen = tree[(n + 1) * 2 + 1];
              if (++count < max_count && curlen === nextlen) {
                continue;
              } else if (count < min_count) {
                s.bl_tree[curlen * 2] += count;
              } else if (curlen !== 0) {
                if (curlen !== prevlen) {
                  s.bl_tree[curlen * 2]++;
                }
                s.bl_tree[REP_3_6 * 2]++;
              } else if (count <= 10) {
                s.bl_tree[REPZ_3_10 * 2]++;
              } else {
                s.bl_tree[REPZ_11_138 * 2]++;
              }
              count = 0;
              prevlen = curlen;
              if (nextlen === 0) {
                max_count = 138;
                min_count = 3;
              } else if (curlen === nextlen) {
                max_count = 6;
                min_count = 3;
              } else {
                max_count = 7;
                min_count = 4;
              }
            }
          }
          function send_tree(s, tree, max_code) {
            var n;
            var prevlen = -1;
            var curlen;
            var nextlen = tree[0 * 2 + 1];
            var count = 0;
            var max_count = 7;
            var min_count = 4;
            if (nextlen === 0) {
              max_count = 138;
              min_count = 3;
            }
            for (n = 0; n <= max_code; n++) {
              curlen = nextlen;
              nextlen = tree[(n + 1) * 2 + 1];
              if (++count < max_count && curlen === nextlen) {
                continue;
              } else if (count < min_count) {
                do {
                  send_code(s, curlen, s.bl_tree);
                } while (--count !== 0);
              } else if (curlen !== 0) {
                if (curlen !== prevlen) {
                  send_code(s, curlen, s.bl_tree);
                  count--;
                }
                send_code(s, REP_3_6, s.bl_tree);
                send_bits(s, count - 3, 2);
              } else if (count <= 10) {
                send_code(s, REPZ_3_10, s.bl_tree);
                send_bits(s, count - 3, 3);
              } else {
                send_code(s, REPZ_11_138, s.bl_tree);
                send_bits(s, count - 11, 7);
              }
              count = 0;
              prevlen = curlen;
              if (nextlen === 0) {
                max_count = 138;
                min_count = 3;
              } else if (curlen === nextlen) {
                max_count = 6;
                min_count = 3;
              } else {
                max_count = 7;
                min_count = 4;
              }
            }
          }
          function build_bl_tree(s) {
            var max_blindex;
            scan_tree(s, s.dyn_ltree, s.l_desc.max_code);
            scan_tree(s, s.dyn_dtree, s.d_desc.max_code);
            build_tree(s, s.bl_desc);
            for (max_blindex = BL_CODES - 1; max_blindex >= 3; max_blindex--) {
              if (s.bl_tree[bl_order[max_blindex] * 2 + 1] !== 0) {
                break;
              }
            }
            s.opt_len += 3 * (max_blindex + 1) + 5 + 5 + 4;
            return max_blindex;
          }
          function send_all_trees(s, lcodes, dcodes, blcodes) {
            var rank;
            send_bits(s, lcodes - 257, 5);
            send_bits(s, dcodes - 1, 5);
            send_bits(s, blcodes - 4, 4);
            for (rank = 0; rank < blcodes; rank++) {
              send_bits(s, s.bl_tree[bl_order[rank] * 2 + 1], 3);
            }
            send_tree(s, s.dyn_ltree, lcodes - 1);
            send_tree(s, s.dyn_dtree, dcodes - 1);
          }
          function detect_data_type(s) {
            var black_mask = 4093624447;
            var n;
            for (n = 0; n <= 31; n++, black_mask >>>= 1) {
              if (black_mask & 1 && s.dyn_ltree[n * 2] !== 0) {
                return Z_BINARY;
              }
            }
            if (s.dyn_ltree[9 * 2] !== 0 || s.dyn_ltree[10 * 2] !== 0 || s.dyn_ltree[13 * 2] !== 0) {
              return Z_TEXT;
            }
            for (n = 32; n < LITERALS; n++) {
              if (s.dyn_ltree[n * 2] !== 0) {
                return Z_TEXT;
              }
            }
            return Z_BINARY;
          }
          var static_init_done = false;
          function _tr_init(s) {
            if (!static_init_done) {
              tr_static_init();
              static_init_done = true;
            }
            s.l_desc = new TreeDesc(s.dyn_ltree, static_l_desc);
            s.d_desc = new TreeDesc(s.dyn_dtree, static_d_desc);
            s.bl_desc = new TreeDesc(s.bl_tree, static_bl_desc);
            s.bi_buf = 0;
            s.bi_valid = 0;
            init_block(s);
          }
          function _tr_stored_block(s, buf, stored_len, last) {
            send_bits(s, (STORED_BLOCK << 1) + (last ? 1 : 0), 3);
            copy_block(s, buf, stored_len, true);
          }
          function _tr_align(s) {
            send_bits(s, STATIC_TREES << 1, 3);
            send_code(s, END_BLOCK, static_ltree);
            bi_flush(s);
          }
          function _tr_flush_block(s, buf, stored_len, last) {
            var opt_lenb, static_lenb;
            var max_blindex = 0;
            if (s.level > 0) {
              if (s.strm.data_type === Z_UNKNOWN) {
                s.strm.data_type = detect_data_type(s);
              }
              build_tree(s, s.l_desc);
              build_tree(s, s.d_desc);
              max_blindex = build_bl_tree(s);
              opt_lenb = s.opt_len + 3 + 7 >>> 3;
              static_lenb = s.static_len + 3 + 7 >>> 3;
              if (static_lenb <= opt_lenb) {
                opt_lenb = static_lenb;
              }
            } else {
              opt_lenb = static_lenb = stored_len + 5;
            }
            if (stored_len + 4 <= opt_lenb && buf !== -1) {
              _tr_stored_block(s, buf, stored_len, last);
            } else if (s.strategy === Z_FIXED || static_lenb === opt_lenb) {
              send_bits(s, (STATIC_TREES << 1) + (last ? 1 : 0), 3);
              compress_block(s, static_ltree, static_dtree);
            } else {
              send_bits(s, (DYN_TREES << 1) + (last ? 1 : 0), 3);
              send_all_trees(s, s.l_desc.max_code + 1, s.d_desc.max_code + 1, max_blindex + 1);
              compress_block(s, s.dyn_ltree, s.dyn_dtree);
            }
            init_block(s);
            if (last) {
              bi_windup(s);
            }
          }
          function _tr_tally(s, dist, lc) {
            s.pending_buf[s.d_buf + s.last_lit * 2] = dist >>> 8 & 255;
            s.pending_buf[s.d_buf + s.last_lit * 2 + 1] = dist & 255;
            s.pending_buf[s.l_buf + s.last_lit] = lc & 255;
            s.last_lit++;
            if (dist === 0) {
              s.dyn_ltree[lc * 2]++;
            } else {
              s.matches++;
              dist--;
              s.dyn_ltree[(_length_code[lc] + LITERALS + 1) * 2]++;
              s.dyn_dtree[d_code(dist) * 2]++;
            }
            return s.last_lit === s.lit_bufsize - 1;
          }
          exports3._tr_init = _tr_init;
          exports3._tr_stored_block = _tr_stored_block;
          exports3._tr_flush_block = _tr_flush_block;
          exports3._tr_tally = _tr_tally;
          exports3._tr_align = _tr_align;
        }, { "../utils/common": 41 }], 53: [function(require2, module3, exports3) {
          "use strict";
          function ZStream() {
            this.input = null;
            this.next_in = 0;
            this.avail_in = 0;
            this.total_in = 0;
            this.output = null;
            this.next_out = 0;
            this.avail_out = 0;
            this.total_out = 0;
            this.msg = "";
            this.state = null;
            this.data_type = 2;
            this.adler = 0;
          }
          module3.exports = ZStream;
        }, {}], 54: [function(require2, module3, exports3) {
          (function(global2) {
            (function(global3, undefined2) {
              "use strict";
              if (global3.setImmediate) {
                return;
              }
              var nextHandle = 1;
              var tasksByHandle = {};
              var currentlyRunningATask = false;
              var doc = global3.document;
              var registerImmediate;
              function setImmediate2(callback) {
                if (typeof callback !== "function") {
                  callback = new Function("" + callback);
                }
                var args = new Array(arguments.length - 1);
                for (var i = 0; i < args.length; i++) {
                  args[i] = arguments[i + 1];
                }
                var task = { callback, args };
                tasksByHandle[nextHandle] = task;
                registerImmediate(nextHandle);
                return nextHandle++;
              }
              function clearImmediate(handle) {
                delete tasksByHandle[handle];
              }
              function run(task) {
                var callback = task.callback;
                var args = task.args;
                switch (args.length) {
                  case 0:
                    callback();
                    break;
                  case 1:
                    callback(args[0]);
                    break;
                  case 2:
                    callback(args[0], args[1]);
                    break;
                  case 3:
                    callback(args[0], args[1], args[2]);
                    break;
                  default:
                    callback.apply(undefined2, args);
                    break;
                }
              }
              function runIfPresent(handle) {
                if (currentlyRunningATask) {
                  setTimeout(runIfPresent, 0, handle);
                } else {
                  var task = tasksByHandle[handle];
                  if (task) {
                    currentlyRunningATask = true;
                    try {
                      run(task);
                    } finally {
                      clearImmediate(handle);
                      currentlyRunningATask = false;
                    }
                  }
                }
              }
              function installNextTickImplementation() {
                registerImmediate = function(handle) {
                  process.nextTick(function() {
                    runIfPresent(handle);
                  });
                };
              }
              function canUsePostMessage() {
                if (global3.postMessage && !global3.importScripts) {
                  var postMessageIsAsynchronous = true;
                  var oldOnMessage = global3.onmessage;
                  global3.onmessage = function() {
                    postMessageIsAsynchronous = false;
                  };
                  global3.postMessage("", "*");
                  global3.onmessage = oldOnMessage;
                  return postMessageIsAsynchronous;
                }
              }
              function installPostMessageImplementation() {
                var messagePrefix = "setImmediate$" + Math.random() + "$";
                var onGlobalMessage = function(event) {
                  if (event.source === global3 && typeof event.data === "string" && event.data.indexOf(messagePrefix) === 0) {
                    runIfPresent(+event.data.slice(messagePrefix.length));
                  }
                };
                if (global3.addEventListener) {
                  global3.addEventListener("message", onGlobalMessage, false);
                } else {
                  global3.attachEvent("onmessage", onGlobalMessage);
                }
                registerImmediate = function(handle) {
                  global3.postMessage(messagePrefix + handle, "*");
                };
              }
              function installMessageChannelImplementation() {
                var channel = new MessageChannel();
                channel.port1.onmessage = function(event) {
                  var handle = event.data;
                  runIfPresent(handle);
                };
                registerImmediate = function(handle) {
                  channel.port2.postMessage(handle);
                };
              }
              function installReadyStateChangeImplementation() {
                var html = doc.documentElement;
                registerImmediate = function(handle) {
                  var script = doc.createElement("script");
                  script.onreadystatechange = function() {
                    runIfPresent(handle);
                    script.onreadystatechange = null;
                    html.removeChild(script);
                    script = null;
                  };
                  html.appendChild(script);
                };
              }
              function installSetTimeoutImplementation() {
                registerImmediate = function(handle) {
                  setTimeout(runIfPresent, 0, handle);
                };
              }
              var attachTo = Object.getPrototypeOf && Object.getPrototypeOf(global3);
              attachTo = attachTo && attachTo.setTimeout ? attachTo : global3;
              if ({}.toString.call(global3.process) === "[object process]") {
                installNextTickImplementation();
              } else if (canUsePostMessage()) {
                installPostMessageImplementation();
              } else if (global3.MessageChannel) {
                installMessageChannelImplementation();
              } else if (doc && "onreadystatechange" in doc.createElement("script")) {
                installReadyStateChangeImplementation();
              } else {
                installSetTimeoutImplementation();
              }
              attachTo.setImmediate = setImmediate2;
              attachTo.clearImmediate = clearImmediate;
            })(typeof self === "undefined" ? typeof global2 === "undefined" ? this : global2 : self);
          }).call(this, typeof global !== "undefined" ? global : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : {});
        }, {}] }, {}, [10])(10);
      });
    }
  });

  // src/core/set-immediate-shim.js
  (function() {
    var targets = [];
    if (typeof window !== "undefined") targets.push(window);
    if (typeof self !== "undefined" && self !== window) targets.push(self);
    targets = targets.filter(function(target) {
      return typeof target.setImmediate !== "function";
    });
    if (!targets.length) return;
    var setImmediateImpl;
    var clearImmediateImpl;
    if (typeof MessageChannel === "function") {
      var channel = new MessageChannel();
      var tasks = /* @__PURE__ */ new Map();
      var nextHandle = 1;
      channel.port1.onmessage = function(event) {
        var handle = event.data;
        var task = tasks.get(handle);
        if (task) {
          tasks.delete(handle);
          task();
        }
      };
      setImmediateImpl = function(callback) {
        var args = Array.prototype.slice.call(arguments, 1);
        var handle = nextHandle++;
        tasks.set(handle, function() {
          callback.apply(null, args);
        });
        channel.port2.postMessage(handle);
        return handle;
      };
      clearImmediateImpl = function(handle) {
        tasks.delete(handle);
      };
    } else {
      setImmediateImpl = function(callback) {
        var args = Array.prototype.slice.call(arguments, 1);
        return setTimeout(function() {
          callback.apply(null, args);
        }, 0);
      };
      clearImmediateImpl = function(handle) {
        clearTimeout(handle);
      };
    }
    targets.forEach(function(target) {
      target.setImmediate = setImmediateImpl;
      target.clearImmediate = clearImmediateImpl;
    });
  })();

  // src/main.js
  var import_jszip3 = __toESM(require_jszip(), 1);

  // src/vendor/tm-patch.js
  /*!
   * Tampermonkey gh_2215_make_GM_xhr_more_parallel_again.js
   * Source: https://github.com/Tampermonkey/utils/blob/main/requires/gh_2215_make_GM_xhr_more_parallel_again.js
   * Synced: 2026-12-27 (from the 1.36.2.2 inline copy)
   */
  var tmPatch = (function() {
    function compareVersions2(v1, v2) {
      var parts1 = v1.split(".").map(Number);
      var parts2 = v2.split(".").map(Number);
      var length = Math.max(parts1.length, parts2.length);
      for (var i = 0; i < length; i++) {
        var num1 = parts1[i] || 0;
        var num2 = parts2[i] || 0;
        if (num1 > num2) return 1;
        if (num1 < num2) return -1;
      }
      return 0;
    }
    var patchTMSerializedGMXhr2 = (function() {
      if (typeof GM_info === "undefined") {
        return true;
      }
      var _excluded = ["onload", "onloadend", "onerror", "onabort", "ontimeout"], _excluded2 = ["onload", "ontimeout", "onerror"];
      function ownKeys(e, r) {
        var t2 = Object.keys(e);
        if (Object.getOwnPropertySymbols) {
          var o = Object.getOwnPropertySymbols(e);
          r && (o = o.filter(function(r2) {
            return Object.getOwnPropertyDescriptor(e, r2).enumerable;
          })), t2.push.apply(t2, o);
        }
        return t2;
      }
      function _objectSpread(e) {
        for (var r = 1; r < arguments.length; r++) {
          var t2 = null != arguments[r] ? arguments[r] : {};
          r % 2 ? ownKeys(Object(t2), true).forEach(function(r2) {
            _defineProperty(e, r2, t2[r2]);
          }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t2)) : ownKeys(Object(t2)).forEach(function(r2) {
            Object.defineProperty(e, r2, Object.getOwnPropertyDescriptor(t2, r2));
          });
        }
        return e;
      }
      function _defineProperty(e, r, t2) {
        return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t2, enumerable: true, configurable: true, writable: true }) : e[r] = t2, e;
      }
      function _toPropertyKey(t2) {
        var i = _toPrimitive(t2, "string");
        return "symbol" == typeof i ? i : i + "";
      }
      function _toPrimitive(t2, r) {
        if ("object" != typeof t2 || !t2) return t2;
        var e = t2[Symbol.toPrimitive];
        if (void 0 !== e) {
          var i = e.call(t2, r || "default");
          if ("object" != typeof i) return i;
          throw new TypeError("@@toPrimitive must return a primitive value.");
        }
        return ("string" === r ? String : Number)(t2);
      }
      function _objectWithoutProperties(e, t2) {
        if (null == e) return {};
        var o, r, i = _objectWithoutPropertiesLoose(e, t2);
        if (Object.getOwnPropertySymbols) {
          var n = Object.getOwnPropertySymbols(e);
          for (r = 0; r < n.length; r++) o = n[r], -1 === t2.indexOf(o) && {}.propertyIsEnumerable.call(e, o) && (i[o] = e[o]);
        }
        return i;
      }
      function _objectWithoutPropertiesLoose(r, e) {
        if (null == r) return {};
        var t2 = {};
        for (var n in r) if ({}.hasOwnProperty.call(r, n)) {
          if (-1 !== e.indexOf(n)) continue;
          t2[n] = r[n];
        }
        return t2;
      }
      /*!
       * https://github.com/Tampermonkey/tampermonkey/issues/2215
       *
       * This script provides a workaround for a Chrome MV3 issue (https://github.com/w3c/webextensions/issues/694)
       * where extensions can't set/delete headers that are preserved over redirects.
       *
       * By setting `redirect: 'manual'` and following redirects manually, this script ensures request redirects work
       * as intended and requests to different URLs are made in parallel (again).
       *
       * Userscript authors should include this as a `@require` when they need to make parallel requests with GM_xmlhttpRequest,
       * especially if requests might take a long time to complete.
       *
       * Including this script will modify the behavior of GM_xmlhttpRequest and GM.xmlHttpRequest in Tampermonkey only.
       *
       * Usage:
       *
       * Add this to the metadata block of your userscript:
       *
       * // @grant     GM_xmlhttpRequest
       * // @require   https://raw.githubusercontent.com/Tampermonkey/utils/refs/heads/main/requires/gh_2215_make_GM_xhr_more_parallel_again.js
       *
      **/
      var HAS_GM = typeof GM !== "undefined";
      var NEW_GM = (function(scope, GM2) {
        if (GM_info.scriptHandler !== "Tampermonkey" || compareVersions2(GM_info.version, "5.3.2") < 0) return;
        var GM_xmlhttpRequestOrig = GM_xmlhttpRequest;
        var GM_xmlHttpRequestOrig = GM2.xmlHttpRequest;
        function GM_xmlhttpRequestWrapper(odetails) {
          if (odetails.redirect !== void 0) {
            return GM_xmlhttpRequestOrig(odetails);
          }
          if (odetails.onprogress || odetails.fetch === false) {
            console.warn("Fetch mode does not support onprogress in the background.");
          }
          var _onload = odetails.onload, onloadend = odetails.onloadend, _onerror = odetails.onerror, _onabort = odetails.onabort, _ontimeout = odetails.ontimeout, details = _objectWithoutProperties(odetails, _excluded);
          var _handleRedirects = function handleRedirects(initialDetails) {
            var request = GM_xmlhttpRequestOrig(_objectSpread(_objectSpread({}, initialDetails), {}, {
              redirect: "manual",
              onload: function onload(response) {
                if (response.status >= 300 && response.status < 400) {
                  var m = response.responseHeaders.match(/Location:\s*(\S+)/i);
                  var redirectUrl = m && m[1];
                  if (redirectUrl) {
                    var absoluteUrl = new URL(redirectUrl, initialDetails.url).href;
                    _handleRedirects(_objectSpread(_objectSpread({}, initialDetails), {}, {
                      url: absoluteUrl
                    }));
                    return;
                  }
                }
                if (_onload) _onload.call(this, response);
                if (onloadend) onloadend.call(this, response);
              },
              onerror: function onerror(response) {
                if (_onerror) _onerror.call(this, response);
                if (onloadend) onloadend.call(this, response);
              },
              onabort: function onabort(response) {
                if (_onabort) _onabort.call(this, response);
                if (onloadend) onloadend.call(this, response);
              },
              ontimeout: function ontimeout(response) {
                if (_ontimeout) _ontimeout.call(this, response);
                if (onloadend) onloadend.call(this, response);
              }
            }));
            return request;
          };
          return _handleRedirects(details);
        }
        function GM_xmlHttpRequestWrapper(odetails) {
          var abort;
          var p = new Promise(function(resolve, reject) {
            var onload = odetails.onload, ontimeout = odetails.ontimeout, onerror = odetails.onerror, send = _objectWithoutProperties(odetails, _excluded2);
            send.onerror = function(r) {
              if (onerror) {
                resolve(r);
                onerror.call(this, r);
              } else {
                reject(r);
              }
            };
            send.ontimeout = function(r) {
              if (ontimeout) {
                resolve(r);
                ontimeout.call(this, r);
              } else {
                reject(r);
              }
            };
            send.onload = function(r) {
              resolve(r);
              if (onload) onload.call(this, r);
            };
            var a = GM_xmlhttpRequestWrapper(send).abort;
            if (abort === true) {
              a();
            } else {
              abort = a;
            }
          });
          p.abort = function() {
            if (typeof abort === "function") {
              abort();
            } else {
              abort = true;
            }
          };
          return p;
        }
        GM_xmlhttpRequest = GM_xmlhttpRequestWrapper;
        scope.GM_xmlhttpRequestOrig = GM_xmlhttpRequestOrig;
        var gopd = Object.getOwnPropertyDescriptor(GM2, "xmlHttpRequest");
        if (gopd && gopd.configurable === false) {
          return {
            __proto__: GM2,
            xmlHttpRequest: GM_xmlHttpRequestWrapper,
            xmlHttpRequestOrig: GM_xmlHttpRequestOrig
          };
        } else {
          GM2.xmlHttpRequest = GM_xmlHttpRequestWrapper;
          GM2.xmlHttpRequestOrig = GM_xmlHttpRequestOrig;
        }
      })(this, HAS_GM ? GM : {});
      if (HAS_GM && NEW_GM) GM = NEW_GM;
      var result = !!this.GM_xmlhttpRequestOrig || !!(GM || {}).xmlHttpRequestOrig;
      console.info("[EHD] Patch GM_xhr >", result);
      return result;
    }).bind(this);
    var revertTMSerializedGMXhrPatch2 = (function() {
      try {
        var GM_xmlhttpRequestOrig = this.GM_xmlhttpRequestOrig;
        var GM_xmlHttpRequestOrig = (GM || {}).xmlHttpRequestOrig;
        if (GM_xmlhttpRequestOrig) {
          GM_xmlhttpRequest = GM_xmlhttpRequestOrig;
        }
        if (GM_xmlHttpRequestOrig) {
          if (typeof GM !== "undefined") {
            const gopd = Object.getOwnPropertyDescriptor(GM, "xmlHttpRequest");
            if (gopd && gopd.configurable === false) {
              GM = {
                __proto__: GM,
                xmlHttpRequest: GM_xmlHttpRequestOrig
              };
            } else {
              GM.xmlHttpRequest = GM_xmlHttpRequestOrig;
            }
          }
        }
        console.info("[EHD] Patch GM_xhr >", false);
        return true;
      } catch (err) {
        console.warn("[EHD] Failed to revert GM_xhr patch");
      }
      return false;
    }).bind(this);
    return {
      compareVersions: compareVersions2,
      patchTMSerializedGMXhr: patchTMSerializedGMXhr2,
      revertTMSerializedGMXhrPatch: revertTMSerializedGMXhrPatch2
    };
  }).call(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : void 0);
  var compareVersions = tmPatch.compareVersions;
  var patchTMSerializedGMXhr = tmPatch.patchTMSerializedGMXhr;
  var revertTMSerializedGMXhrPatch = tmPatch.revertTMSerializedGMXhrPatch;

  // src/core/regex.js
  var ehDownloadRegex = {
    imageURL: [
      /<a href="(\S+?\/fullimg(?:\.php\?|\/)\S+?)"/,
      /<img id="img" src="(\S+?)"/,
      /<\/(?:script|iframe)><a[\s\S]+?><img src="(\S+?)"/
      // Sometimes preview image may not have id="img"
    ],
    nl: /return nl\('([\d\w-]+)'\)/,
    fileName: /g\/l.png"\s?\/><\/a><\/div><div>([\s\S]+?) :: /,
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
      om: /\/om\/(\d+?)\/(.+?)\/(.+?)\/(\d+)\/.+?\/(.+$)/
    },
    pageUrlParse: /\/s\/(\w+)\/(\d+)-(\d+)/
  };

  // src/core/html-entities.js
  var HTML_ENTITIES = {
    "euro": "€",
    "nbsp": " ",
    "quot": '"',
    "amp": "&",
    "lt": "<",
    "gt": ">",
    "iexcl": "¡",
    "cent": "¢",
    "pound": "£",
    "curren": "¤",
    "yen": "¥",
    "brvbar": "¦",
    "sect": "§",
    "uml": "¨",
    "copy": "©",
    "ordf": "ª",
    "not": "¬",
    "shy": "",
    "reg": "®",
    "macr": "¯",
    "deg": "°",
    "plusmn": "±",
    "sup2": "²",
    "sup3": "³",
    "acute": "´",
    "micro": "µ",
    "para": "¶",
    "middot": "·",
    "cedil": "¸",
    "sup1": "¹",
    "ordm": "º",
    "raquo": "»",
    "frac14": "¼",
    "frac12": "½",
    "frac34": "¾",
    "iquest": "¿",
    "agrave": "à",
    "aacute": "á",
    "acirc": "â",
    "atilde": "ã",
    "auml": "ä",
    "aring": "å",
    "aelig": "æ",
    "ccedil": "ç",
    "egrave": "è",
    "eacute": "é",
    "ecirc": "ê",
    "euml": "ë",
    "igrave": "ì",
    "iacute": "í",
    "icirc": "î",
    "iuml": "ï",
    "eth": "ð",
    "ntilde": "ñ",
    "ograve": "ò",
    "oacute": "ó",
    "ocirc": "ô",
    "otilde": "õ",
    "ouml": "ö",
    "times": "×",
    "oslash": "ø",
    "ugrave": "ù",
    "uacute": "ú",
    "ucirc": "û",
    "uuml": "ü",
    "yacute": "ý",
    "thorn": "þ",
    "szlig": "ß",
    "divide": "÷"
  };
  var replaceHTMLEntites = function(str) {
    var matchEntity = function(entity) {
      if (Object.prototype.hasOwnProperty.call(HTML_ENTITIES, entity)) return HTML_ENTITIES[entity];
      else if (/#\d+/.test(entity)) {
        var charCode = entity.match(/#(\d+)/)[1] - 0;
        return charCode <= 1114111 ? String.fromCodePoint(charCode) : "&" + entity + ";";
      } else if (/#[xX][0-9a-f]+/.test(entity)) {
        charCode = parseInt(entity.match(/#[xX]([0-9a-f]+)/)[1], 16);
        return charCode <= 1114111 ? String.fromCodePoint(charCode) : "&" + entity + ";";
      } else return "&" + entity + ";";
    };
    var result = (str || "").replace(/&(#[xX]?[0-9a-fA-F]+|[a-zA-Z]+);/g, function(match, entity) {
      return matchEntity(entity.toLowerCase());
    });
    return result;
  };

  // src/core/constants.js
  var DEFAULT_SETTINGS = {
    "thread-count": 5,
    "timeout": 300,
    "speed-detect": false,
    "speed-expired": 30,
    "speed-min": 5,
    "retry-count": 3,
    "number-images": false,
    "number-separator": "",
    "dir-name": "{subtitle} ",
    "file-name": "{subtitle} ",
    "compression-level": 0,
    "store-in-fs": false,
    "theme": "auto",
    "language": "auto",
    "viewer-image": "sprite",
    "viewer-batch": 5,
    "download-image": "original"
  };
  var SETTINGS_VERSION = 2;
  var NUMERIC_SETTING_LIMITS = {
    "thread-count": { min: 1 },
    "timeout": { min: 0 },
    "speed-expired": { min: 1 },
    "speed-min": { min: 0 },
    "retry-count": { min: 1 },
    "compression-level": { min: 0, max: 9 },
    "viewer-batch": { min: 1, max: 10 }
  };
  var DOWNLOAD_LIST_KEY = "ehD-download-list";
  var DOWNLOAD_LIST_VERSION = 1;
  var DOWNLOAD_LIST_MAX_ITEMS = 200;
  var DOWNLOAD_LIST_WRITE_THROTTLE = 250;
  var PAGE_LIST_WINDOW_ROWS = 40;
  var SPLIT_PAGE_WINDOW = 150;
  var VIEWER_STRIP_WINDOW = 20;
  var VIEWER_STRIP_ALL_LIMIT = 300;
  var VIEWER_STRIP_LAZY_NEIGHBORS = 2;
  var VIEWER_IMAGE_MODES = ["sprite", "resample", "full"];
  var DOWNLOAD_IMAGE_MODES = ["resample", "original"];
  var VIEWER_IMAGE_CACHE_MAX_ENTRIES = 40;
  var VIEWER_IMAGE_CACHE_MAX_BYTES = 100 * 1024 * 1024;
  var ACCOUNT_STRIP_AUTO_HIDE_MS = 5e3;
  var FS_STREAM_THRESHOLD_MB = 200;
  var LARGE_GALLERY_WARN_MB = 300;
  var LARGE_GALLERY_WARN_PAGES = 500;
  var ESTIMATED_PAGE_SIZE_MB = 2.5;
  var ZIP_PART_MAX_BYTES = 768 * 1024 * 1024;
  var ZIP_PART_URL_REVOKE_MS = 5e3;
  var PAGE_LIST_CACHE_MAX_ENTRIES = 40;
  var PAGE_THUMB_LOAD_DELAY_MS = 2e3;
  var IMAGE_MIME_PREFIXES = /* @__PURE__ */ new Set(["image", "jpg", "jpeg", "gif", "png", "bmp", "tif", "tiff", "webp", "apng"]);
  var FORBIDDEN_RESPONSE_BYTES = /* @__PURE__ */ new Set([925, 28]);
  var QUOTA_RESPONSE_BYTES = /* @__PURE__ */ new Set([142, 144, 28658, 102, 93]);
  var QUOTA_RESPONSE_PATTERNS = [
    "You have exceeded your image viewing limits",
    "do not have sufficient GP to buy",
    "requires GP, and you do not have enough"
  ];
  var IP_BAN_PATTERN = "Your IP address has been temporarily banned";
  var ACCOUNT_SUSPENDED_PATTERN = "as your account has been suspended";
  var RESOLUTION_COST = {
    0: 1,
    1: 1,
    2: 1,
    3: 1,
    4: 3,
    5: 5
  };
  var DAY_MS = 24 * 60 * 60 * 1e3;
  var RECENT_GALLERY_DAYS = 90;
  var ANCIENT_GALLERY_DAYS = 365;
  var LIMITS_CACHE_TTL = 3e4;
  var LIMITS_MAX_RETRIES = 1;
  var RESOLUTION_CACHE_TTL = 36e5;
  var RESOLUTION_MAX_RETRIES = 1;

  // src/core/parse/pages-range.js
  function parsePagesRange(text, lastPage) {
    var normalized = String(text || "").replace(/，/g, ",").trim();
    if (!normalized) return { pages: [], error: null };
    if (!ehDownloadRegex.pagesRange.test(normalized)) return { pages: [], error: "页码范围格式不正确。" };
    if (normalized[0] === "!") normalized = "1-," + normalized;
    var result = [];
    var re = /!?(?:(\d*)-(\d*))(?:\/(\d+))?|!?(\d+)/g;
    var m;
    while (m = re.exec(normalized)) {
      var selected = [];
      var single = Number(m[4]);
      if (!isNaN(single)) selected.push(single);
      else {
        var begin = Number(m[1]) || 1;
        var openEnded = m[2] === "";
        var end = openEnded ? lastPage || begin : Number(m[2]) || begin;
        if (!end || end < 1) end = begin;
        if (openEnded && lastPage && begin > lastPage) {
          selected = [];
        } else {
          if (begin > end) {
            var t2 = begin;
            begin = end;
            end = t2;
          }
          var step = Number(m[3]) || 1;
          for (var i = begin; i <= end; i += step) selected.push(i);
        }
      }
      if (m[0][0] === "!") {
        var exclude = new Set(selected);
        result = result.filter(function(e) {
          return !exclude.has(e);
        });
      } else {
        for (var k = 0; k < selected.length; k++) result.push(selected[k]);
      }
    }
    return { pages: Array.from(new Set(result)).sort(function(a, b) {
      return a - b;
    }), error: null };
  }

  // src/core/download-list.js
  var ITEM_STATUSES = ["queued", "downloading", "paused", "done", "failed"];
  function hostOf(url) {
    try {
      return new URL(url).hostname;
    } catch (e) {
      return "";
    }
  }
  function normalizeOptions(raw) {
    raw = raw && typeof raw === "object" ? raw : {};
    var excluded = [];
    if (Array.isArray(raw.excludedPages)) {
      var seen = {};
      raw.excludedPages.forEach(function(value) {
        var num = Number(value);
        if (!isFinite(num) || num < 1 || Math.floor(num) !== num) return;
        if (seen[num]) return;
        seen[num] = true;
        excluded.push(num);
      });
      excluded.sort(function(a, b) {
        return a - b;
      });
    }
    return {
      range: typeof raw.range === "string" ? raw.range : "",
      numberImages: typeof raw.numberImages === "boolean" ? raw.numberImages : null,
      fileName: typeof raw.fileName === "string" ? raw.fileName : "",
      dirName: typeof raw.dirName === "string" ? raw.dirName : "",
      excludedPages: excluded
    };
  }
  function normalizeSprite(raw) {
    if (!raw || typeof raw !== "object") return null;
    var x = Number(raw.x);
    var y = Number(raw.y);
    var w = Number(raw.w);
    var h = Number(raw.h);
    if (!isFinite(x) || !isFinite(y) || !isFinite(w) || !isFinite(h)) return null;
    if (w <= 0 || h <= 0) return null;
    return { x: Math.max(0, x), y: Math.max(0, y), w, h };
  }
  function normalizeItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    var gid = raw.gid != null ? String(raw.gid) : "";
    var token = raw.token != null ? String(raw.token).toLowerCase() : "";
    var url = typeof raw.url === "string" ? raw.url : "";
    if (!gid || !token || !url) return null;
    var status = ITEM_STATUSES.indexOf(raw.status) >= 0 ? raw.status : "queued";
    if (status === "downloading") status = "paused";
    var progress = Number(raw.progress);
    if (!isFinite(progress)) progress = 0;
    progress = Math.max(0, Math.min(100, Math.round(progress)));
    var pages = raw.pages === null || raw.pages === void 0 || raw.pages === "" ? null : Number(raw.pages);
    if (pages !== null && (!isFinite(pages) || pages < 0)) pages = null;
    var totalPages = Number(raw.totalPages);
    if (!isFinite(totalPages) || totalPages < 0) totalPages = pages || 0;
    if (pages && totalPages < pages) totalPages = pages;
    var selectedPages = Number(raw.selectedPages);
    if (!isFinite(selectedPages) || selectedPages < 0) selectedPages = 0;
    var sizeKB = Number(raw.sizeKB);
    if (!isFinite(sizeKB) || sizeKB < 0) sizeKB = 0;
    return {
      id: gid + "_" + token,
      gid,
      token,
      url,
      host: typeof raw.host === "string" && raw.host ? raw.host : hostOf(url),
      title: typeof raw.title === "string" ? raw.title : "",
      subtitle: typeof raw.subtitle === "string" ? raw.subtitle : "",
      category: typeof raw.category === "string" ? raw.category : "",
      uploader: typeof raw.uploader === "string" ? raw.uploader : "",
      pages,
      thumb: typeof raw.thumb === "string" ? raw.thumb : "",
      thumbSprite: normalizeSprite(raw.thumbSprite),
      addedAt: Number(raw.addedAt) || 0,
      status,
      progress,
      downloaded: Math.max(0, Number(raw.downloaded) || 0),
      failed: Math.max(0, Number(raw.failed) || 0),
      totalPages,
      selectedPages,
      sizeKB,
      posted: typeof raw.posted === "string" ? raw.posted : "",
      sizeMB: Math.max(0, Number(raw.sizeMB) || 0),
      speed: typeof raw.speed === "string" ? raw.speed : "",
      error: typeof raw.error === "string" ? raw.error : "",
      startedAt: Number(raw.startedAt) || 0,
      finishedAt: Number(raw.finishedAt) || 0,
      options: normalizeOptions(raw.options)
    };
  }
  function normalizeList(raw) {
    var data = raw;
    if (typeof data === "string") {
      try {
        data = JSON.parse(data);
      } catch (e) {
        data = null;
      }
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { version: DOWNLOAD_LIST_VERSION, activeId: null, queuePaused: false, updatedAt: 0, items: [] };
    }
    var items = [];
    var seen = {};
    if (Array.isArray(data.items)) {
      data.items.forEach(function(entry) {
        var item = normalizeItem(entry);
        if (!item || seen[item.id]) return;
        seen[item.id] = true;
        items.push(item);
      });
    }
    if (items.length > DOWNLOAD_LIST_MAX_ITEMS) items = items.slice(0, DOWNLOAD_LIST_MAX_ITEMS);
    var activeId = typeof data.activeId === "string" && seen[data.activeId] ? data.activeId : null;
    return {
      version: DOWNLOAD_LIST_VERSION,
      activeId,
      queuePaused: !!data.queuePaused,
      updatedAt: Number(data.updatedAt) || 0,
      items
    };
  }
  function allPages(total) {
    var out = [];
    for (var i = 1; i <= total; i++) out.push(i);
    return out;
  }
  function resolveSelectedPages(options, totalPages) {
    var total = Number(totalPages) || 0;
    if (total <= 0) return [];
    var excluded = new Set(options && Array.isArray(options.excludedPages) ? options.excludedPages : []);
    var base;
    if (options && options.range) {
      var parsed = parsePagesRange(options.range, total);
      if (parsed.error) base = allPages(total);
      else base = parsed.pages.filter(function(page) {
        return page >= 1 && page <= total;
      });
    } else {
      base = allPages(total);
    }
    return base.filter(function(page) {
      return !excluded.has(page);
    });
  }
  function countSelectedPages(options, totalPages) {
    var total = Number(totalPages) || 0;
    if (total <= 0) return 0;
    var excludedList = options && Array.isArray(options.excludedPages) ? options.excludedPages : null;
    var excluded = excludedList && excludedList.length ? new Set(excludedList) : null;
    if (options && options.range) {
      var parsed = parsePagesRange(options.range, total);
      if (!parsed.error) {
        var count = 0;
        for (var i = 0; i < parsed.pages.length; i++) {
          var page = parsed.pages[i];
          if (page >= 1 && page <= total && (!excluded || !excluded.has(page))) count++;
        }
        return count;
      }
    }
    if (!excluded) return total;
    var selected = 0;
    for (var p = 1; p <= total; p++) {
      if (!excluded.has(p)) selected++;
    }
    return selected;
  }
  function togglePageSelection(options, page, totalPages) {
    var total = Number(totalPages) || 0;
    var selected = new Set(resolveSelectedPages(options, total));
    if (selected.has(page)) selected.delete(page);
    else selected.add(page);
    var excluded = allPages(total).filter(function(p) {
      return !selected.has(p);
    });
    return { range: "", excludedPages: excluded };
  }
  function applyRangeSelection(options, rangeText, totalPages) {
    var total = Number(totalPages) || 0;
    var text = String(rangeText == null ? "" : rangeText).trim();
    if (!text) return { range: "", excludedPages: [] };
    var parsed = parsePagesRange(text, total);
    if (parsed.error) return { error: parsed.error };
    if (total <= 0) return { error: "empty" };
    var resolved = parsed.pages.filter(function(page) {
      return page >= 1 && page <= total;
    });
    if (!resolved.length) return { error: "empty" };
    return { range: text, excludedPages: [] };
  }
  function createDefaultStorage() {
    return {
      get: function(key) {
        try {
          if (typeof GM_getValue === "function") return GM_getValue(key);
          if (typeof GM !== "undefined" && GM && typeof GM.getValue === "function") return GM.getValue(key);
          return localStorage.getItem(key);
        } catch (e) {
          return null;
        }
      },
      set: function(key, value) {
        try {
          if (typeof GM_setValue === "function") return GM_setValue(key, value);
          if (typeof GM !== "undefined" && GM && typeof GM.setValue === "function") return GM.setValue(key, value);
          localStorage.setItem(key, value);
        } catch (e) {
          return null;
        }
      }
    };
  }
  function createDownloadList(deps) {
    deps = deps || {};
    var storage = deps.storage || createDefaultStorage();
    var now = deps.now || function() {
      return Date.now();
    };
    var throttleMs = deps.throttleMs === void 0 ? DOWNLOAD_LIST_WRITE_THROTTLE : deps.throttleMs;
    var key = deps.key || DOWNLOAD_LIST_KEY;
    var state2 = normalizeList(null);
    var listeners = [];
    var writeTimer = null;
    var pendingWrite = false;
    var dirty = false;
    var loaded = false;
    function emit(event) {
      listeners.slice().forEach(function(fn) {
        try {
          fn(event);
        } catch (e) {
          console.error("[EHD] Download list listener error.", e);
        }
      });
    }
    function serialize() {
      return JSON.stringify({
        version: DOWNLOAD_LIST_VERSION,
        activeId: state2.activeId,
        queuePaused: state2.queuePaused,
        updatedAt: state2.updatedAt,
        items: state2.items
      });
    }
    function touch() {
      state2.updatedAt = now();
      dirty = true;
    }
    function hasLocalActiveDownload() {
      return state2.items.some(function(item) {
        return item.status === "downloading";
      });
    }
    function applyStoredIfNewer(raw) {
      var stored = normalizeList(raw);
      if (stored.updatedAt > state2.updatedAt) {
        state2 = stored;
        emit({ type: "loaded" });
        return true;
      }
      return false;
    }
    function writeSerialized() {
      if (!state2.updatedAt) state2.updatedAt = now();
      dirty = false;
      try {
        var result = storage.set(key, serialize());
        if (result && typeof result.then === "function") {
          result.catch(function(e) {
            console.error("[EHD] Failed to save download list.", e);
          });
        }
      } catch (e) {
        console.error("[EHD] Failed to save download list.", e);
      }
    }
    function writeNow() {
      if (writeTimer !== null) {
        clearTimeout(writeTimer);
        writeTimer = null;
      }
      pendingWrite = false;
      var raw;
      try {
        raw = storage.get(key);
      } catch (e) {
        raw = null;
      }
      if (raw && typeof raw.then === "function") {
        raw.then(function(value) {
          if (!hasLocalActiveDownload()) applyStoredIfNewer(value);
          writeSerialized();
        }, function() {
          writeSerialized();
        });
        return;
      }
      if (!hasLocalActiveDownload()) applyStoredIfNewer(raw);
      writeSerialized();
    }
    function save(immediate) {
      if (immediate === false) {
        pendingWrite = true;
        if (writeTimer === null) {
          writeTimer = setTimeout(function() {
            writeTimer = null;
            if (pendingWrite) writeNow();
          }, throttleMs);
        }
        return;
      }
      writeNow();
    }
    function flush() {
      if (pendingWrite || writeTimer !== null || dirty) writeNow();
    }
    function load() {
      var raw;
      try {
        raw = storage.get(key);
      } catch (e) {
        raw = null;
      }
      return Promise.resolve(raw).then(function(value) {
        var incoming = normalizeList(value);
        if (loaded && hasLocalActiveDownload()) {
          writeNow();
          return state2;
        }
        if (!loaded || incoming.updatedAt >= state2.updatedAt) {
          state2 = incoming;
          dirty = false;
        }
        loaded = true;
        emit({ type: "loaded" });
        return state2;
      }, function() {
        loaded = true;
        return state2;
      });
    }
    function getState() {
      return state2;
    }
    function getItem(id) {
      for (var i = 0; i < state2.items.length; i++) {
        if (state2.items[i].id === id) return state2.items[i];
      }
      return null;
    }
    function findByGid(gid) {
      var target = String(gid);
      for (var i = 0; i < state2.items.length; i++) {
        if (state2.items[i].gid === target) return state2.items[i];
      }
      return null;
    }
    function has(id) {
      return !!getItem(id);
    }
    function count() {
      return state2.items.length;
    }
    function add(ref) {
      if (!ref || !ref.gid || !ref.token || !ref.url) return { ok: false, reason: "invalid" };
      var id = String(ref.gid) + "_" + String(ref.token).toLowerCase();
      var existing = getItem(id);
      if (existing) return { ok: false, reason: "duplicate", item: existing };
      if (state2.items.length >= DOWNLOAD_LIST_MAX_ITEMS) return { ok: false, reason: "limit" };
      var item = normalizeItem({
        gid: ref.gid,
        token: ref.token,
        url: ref.url,
        host: ref.host,
        title: ref.title,
        subtitle: ref.subtitle,
        category: ref.category,
        uploader: ref.uploader,
        pages: ref.pages,
        selectedPages: ref.selectedPages,
        thumb: ref.thumb,
        thumbSprite: ref.thumbSprite,
        sizeKB: ref.sizeKB,
        posted: ref.posted,
        addedAt: now(),
        status: "queued",
        options: ref.options
      });
      if (!item) return { ok: false, reason: "invalid" };
      state2.items.push(item);
      touch();
      save(true);
      emit({ type: "item:added", item, id: item.id });
      return { ok: true, item };
    }
    function remove(id) {
      var index = -1;
      for (var i = 0; i < state2.items.length; i++) {
        if (state2.items[i].id === id) {
          index = i;
          break;
        }
      }
      if (index < 0) return null;
      var item = state2.items[index];
      state2.items.splice(index, 1);
      if (state2.activeId === id) state2.activeId = null;
      touch();
      save(true);
      emit({ type: "item:removed", item, id });
      return item;
    }
    function update(id, patch, opts) {
      var item = getItem(id);
      if (!item) return null;
      if (patch && typeof patch === "object") {
        Object.keys(patch).forEach(function(field) {
          if (field === "id" || field === "gid" || field === "token") return;
          if (field === "options") {
            item.options = normalizeOptions(Object.assign({}, item.options, patch.options));
            return;
          }
          if (field === "progress") {
            var progress = Number(patch.progress);
            if (isFinite(progress)) item.progress = Math.max(0, Math.min(100, Math.round(progress)));
            return;
          }
          if (field === "status") {
            if (ITEM_STATUSES.indexOf(patch.status) >= 0) item.status = patch.status;
            return;
          }
          if (field === "pages") {
            item.pages = patch.pages === null || patch.pages === void 0 ? null : Number(patch.pages);
            if (item.pages !== null && !isFinite(item.pages)) item.pages = null;
            return;
          }
          if (field === "excludedPages") return;
          if (field === "thumbSprite") {
            item.thumbSprite = normalizeSprite(patch.thumbSprite);
            return;
          }
          if (field === "sizeKB") {
            var sizeKB = Number(patch.sizeKB);
            item.sizeKB = isFinite(sizeKB) && sizeKB > 0 ? sizeKB : 0;
            return;
          }
          if (field === "posted") {
            item.posted = typeof patch.posted === "string" ? patch.posted : "";
            return;
          }
          item[field] = patch[field];
        });
      }
      var immediate = !opts || opts.immediate !== false;
      touch();
      save(immediate);
      emit({ type: "item:updated", item, id, patch });
      return item;
    }
    function clearDone() {
      var before = state2.items.length;
      state2.items = state2.items.filter(function(item) {
        return item.status !== "done";
      });
      var removed = before - state2.items.length;
      if (removed > 0) {
        touch();
        save(true);
        emit({ type: "queue:cleared-done", removed });
      }
      return removed;
    }
    function clearAll() {
      var removed = state2.items.length;
      state2.items = [];
      state2.activeId = null;
      state2.queuePaused = false;
      touch();
      save(true);
      emit({ type: "queue:cleared", removed });
      return removed;
    }
    function setActive(id) {
      var next = id && getItem(id) ? id : null;
      if (state2.activeId === next) return;
      state2.activeId = next;
      touch();
      save(true);
      emit({ type: "active:changed", id: next });
    }
    function setQueuePaused(paused) {
      var next = !!paused;
      if (state2.queuePaused === next) return;
      state2.queuePaused = next;
      touch();
      save(true);
      emit({ type: "queue:paused", paused: next });
    }
    function subscribe(fn) {
      if (typeof fn !== "function") return function() {
      };
      listeners.push(fn);
      return function() {
        var index = listeners.indexOf(fn);
        if (index >= 0) listeners.splice(index, 1);
      };
    }
    return {
      load,
      save,
      flush,
      getState,
      getItem,
      findByGid,
      has,
      count,
      add,
      remove,
      update,
      clearDone,
      clearAll,
      setActive,
      setQueuePaused,
      subscribe
    };
  }

  // src/core/zip/part-policy.js
  var ZIP_PART_LOW_MEMORY_BYTES = 384 * 1024 * 1024;
  var ZIP_PART_MEDIUM_MEMORY_BYTES = 512 * 1024 * 1024;
  var ZIP_PART_HIGH_MEMORY_BYTES = 1024 * 1024 * 1024;
  function resolveZipPartBudgetBytes(deviceMemory) {
    var dm = Number(deviceMemory);
    if (!isFinite(dm) || dm <= 0) return ZIP_PART_MAX_BYTES;
    if (dm <= 2) return ZIP_PART_LOW_MEMORY_BYTES;
    if (dm <= 4) return ZIP_PART_MEDIUM_MEMORY_BYTES;
    if (dm >= 8) return ZIP_PART_HIGH_MEMORY_BYTES;
    return ZIP_PART_MAX_BYTES;
  }
  function estimateZipPartCount(estimatedBytes, budgetBytes) {
    var bytes = Number(estimatedBytes) || 0;
    var budget = Number(budgetBytes) > 0 ? Number(budgetBytes) : ZIP_PART_MAX_BYTES;
    if (bytes <= budget) return 1;
    return Math.ceil(bytes / budget);
  }
  function formatZipPartName(fileName, partNumber) {
    return fileName + ".part" + partNumber + ".zip";
  }

  // src/core/filename.js
  var FULL_WIDTH_REPLACEMENTS = {
    ":": "：",
    '"': "＂",
    "*": "＊",
    "?": "？",
    "|": "｜",
    "<": "＜",
    ">": "＞",
    "/": "／",
    "\\": "＼",
    "~": "～",
    "\n": "-"
  };
  function getSafeName(str, ignoreSlash, useFullWidth) {
    return String(str == null ? "" : str).trim().replace(ehDownloadRegex.dangerChars, function(match) {
      if (ignoreSlash && (match === "/" || match === "\\")) {
        return match;
      }
      return useFullWidth ? FULL_WIDTH_REPLACEMENTS[match] : "-";
    });
  }
  function getReplacedName(str, meta) {
    meta = meta || {};
    var title = meta.title || "";
    var subtitle = meta.subtitle || "";
    var category = (meta.category || "").trim().toUpperCase();
    var safeTitle = getSafeName(title, false, meta.useFullWidth);
    var replacements = {
      gid: meta.gid || "",
      token: meta.token || "",
      title: safeTitle,
      subtitle: subtitle ? getSafeName(subtitle, false, meta.useFullWidth) : safeTitle,
      category,
      uploader: getSafeName(meta.uploader || "", false, meta.useFullWidth)
    };
    return replaceHTMLEntites(String(str || "").replace(/\{(gid|token|title|subtitle|category|uploader)\}/gi, function(match, key) {
      return replacements[key.toLowerCase()];
    }));
  }
  function allocateImageName(elem, seen, opts) {
    if (!elem) return;
    var base = elem._imageName != null ? elem._imageName : elem.imageName;
    if (opts.needNumberImages) {
      elem.imageName = elem.imageNumber + (opts.numberSeparator || "") + base;
      return;
    }
    var key = base.toLowerCase();
    var entry = seen.get(key);
    if (!entry) {
      seen.set(key, { count: 1 });
      elem.imageName = base;
      return;
    }
    entry.count++;
    var dot = base.lastIndexOf(".");
    elem.imageName = dot > 0 ? base.slice(0, dot) + " (" + entry.count + ")" + base.slice(dot) : base + " (" + entry.count + ")";
  }
  function renameImages(imageList, opts) {
    var seen = /* @__PURE__ */ new Map();
    imageList.forEach(function(elem) {
      allocateImageName(elem, seen, opts);
    });
  }
  function formatImageNumber(opts) {
    if (!opts.enabled) return "";
    var useRange = !opts.numberRealIndex && opts.pagesRangeLength > 0;
    var len = (useRange ? opts.pagesRangeLength : opts.pageURLsLength).toString().length;
    var padding = new Array(len < 3 ? len + 1 : len).join("0");
    var value = useRange ? opts.index + 1 : opts.realIndex;
    return (padding + value).slice(0 - len);
  }
  function sanitizeZipPath(dirName) {
    var raw = String(dirName == null ? "" : dirName).replace(/\\/g, "/");
    var segments = raw.split("/").filter(function(segment) {
      return segment !== "" && segment !== "." && segment !== "..";
    }).map(function(segment) {
      return getSafeName(segment);
    }).filter(function(segment) {
      return segment !== "";
    });
    return segments.join("/");
  }
  function sanitizeZipFileName(fileName) {
    var path = sanitizeZipPath(fileName);
    if (!path) return "";
    return path.split("/").join("-");
  }
  function estimateOutputPartCount(meta, options) {
    var totalPages = Number(meta.totalPages || meta.pages) || 0;
    var sizeKB = Number(meta.sizeKB != null ? meta.sizeKB : meta.fileSizeKB) || 0;
    var selectedPages = totalPages > 0 ? countSelectedPages(options, totalPages) : 0;
    var estimatedBytes;
    if (sizeKB > 0) {
      var ratio = totalPages > 0 && selectedPages > 0 && selectedPages < totalPages ? selectedPages / totalPages : 1;
      estimatedBytes = sizeKB * 1024 * ratio;
    } else {
      estimatedBytes = (selectedPages || totalPages) * ESTIMATED_PAGE_SIZE_MB * 1024 * 1024;
    }
    var deviceMemory = typeof navigator !== "undefined" && navigator ? navigator.deviceMemory : void 0;
    return estimateZipPartCount(estimatedBytes, resolveZipPartBudgetBytes(deviceMemory));
  }
  function computeOutputName(meta, options, setting2) {
    meta = meta || {};
    options = options || {};
    setting2 = setting2 || {};
    var fileNameTemplate = options.fileName || setting2["file-name"] || "{title}";
    var dirNameTemplate = options.dirName || setting2["dir-name"] || "{gid}_{token}";
    var replacements = {
      gid: meta.gid || "",
      token: meta.token || "",
      title: meta.title || "",
      subtitle: meta.subtitle || "",
      category: meta.category || "",
      uploader: meta.uploader || "",
      useFullWidth: false
    };
    var dirName = sanitizeZipPath(getReplacedName(dirNameTemplate, replacements));
    var fileName = sanitizeZipFileName(getReplacedName(fileNameTemplate, replacements));
    if (!fileName) fileName = sanitizeZipFileName((meta.gid || "") + "_" + (meta.token || "")) || "archive";
    var prefix = dirName ? dirName + "/" : "";
    var partCount = estimateOutputPartCount(meta, options);
    var outputName = partCount > 1 ? prefix + formatZipPartName(fileName, 1) + " … " + formatZipPartName(fileName, partCount) : prefix + fileName + ".zip";
    return { dirName, fileName, outputName };
  }

  // src/core/parse/image-page.js
  function appendNL(imageURL, opts) {
    if (ehDownloadRegex.originalImagePattern.test(imageURL)) {
      imageURL = imageURL + (opts.prevNextNL && !opts.neverSendNL ? (imageURL.indexOf("?") >= 0 ? "&" : "?") + "nl=" + opts.prevNextNL : "");
    }
    return imageURL;
  }
  function findOriginalImageLink(doc) {
    var links = doc.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute("href");
      if (href && !/\s/.test(href) && ehDownloadRegex.originalImagePattern.test(href)) return href;
    }
    return null;
  }
  function findPreviewImageLink(doc) {
    var img = doc.getElementById("img");
    if (!img) return null;
    var src = img.getAttribute("src");
    if (!src || /\s/.test(src)) return null;
    return src;
  }
  function findFileName(doc) {
    var containers = [doc.getElementById("i6"), doc.getElementById("i3")];
    for (var i = 0; i < containers.length; i++) {
      var container = containers[i];
      if (!container) continue;
      var info = container.nextElementSibling;
      if (!info) continue;
      var html = info.innerHTML || "";
      var index = html.indexOf(" :: ");
      if (index > 0) return html.slice(0, index);
    }
    return null;
  }
  function findNextNL(doc) {
    var scripts = doc.querySelectorAll("script");
    for (var i = 0; i < scripts.length; i++) {
      var match = (scripts[i].textContent || "").match(ehDownloadRegex.nl);
      if (match) return match[1];
    }
    return null;
  }
  function parseImagePageWithDom(html, opts) {
    opts = opts || {};
    if (typeof DOMParser === "undefined") return null;
    var doc;
    try {
      doc = new DOMParser().parseFromString(html, "text/html");
    } catch (error) {
      return null;
    }
    if (!doc) return null;
    var imageURL = null;
    if ((opts.isLoggedIn || opts.forceAsLogin) && !opts.forceResized) {
      imageURL = findOriginalImageLink(doc);
    }
    if (!imageURL) imageURL = findPreviewImageLink(doc);
    if (!imageURL) return null;
    imageURL = appendNL(replaceHTMLEntites(imageURL), opts);
    var fileName = findFileName(doc);
    if (fileName === null) return null;
    fileName = replaceHTMLEntites(fileName);
    var nextNL = findNextNL(doc);
    if (nextNL === null) {
      nextNL = ehDownloadRegex.nl.test(html) ? html.match(ehDownloadRegex.nl)[1] : null;
    }
    return { imageURL, fileName, nextNL };
  }
  function parseImagePageWithRegex(html, opts) {
    opts = opts || {};
    var responseText = html;
    var imageURL = replaceHTMLEntites(
      (opts.isLoggedIn || opts.forceAsLogin) && ehDownloadRegex.imageURL[0].test(responseText) && !opts.forceResized ? responseText.match(ehDownloadRegex.imageURL[0])[1] : responseText.indexOf('id="img"') > -1 ? responseText.match(ehDownloadRegex.imageURL[1])[1] : responseText.match(ehDownloadRegex.imageURL[2])[1]
    );
    imageURL = appendNL(imageURL, opts);
    var fileName = replaceHTMLEntites(responseText.match(ehDownloadRegex.fileName)[1]);
    var nextNL = ehDownloadRegex.nl.test(responseText) ? responseText.match(ehDownloadRegex.nl)[1] : null;
    return { imageURL, fileName, nextNL };
  }
  function parseImagePage(html, opts) {
    opts = opts || {};
    return parseImagePageWithDom(html, opts) || parseImagePageWithRegex(html, opts);
  }

  // src/core/parse/response.js
  function classifyImageResponse(res, responseText, mime) {
    var response = res && res.response;
    if (!response) return { kind: "empty" };
    var byteLength = response.byteLength;
    if (FORBIDDEN_RESPONSE_BYTES.has(byteLength)) {
      return {
        kind: "forbidden",
        reason: byteLength === 925 ? "access-denied" : "error-403"
      };
    }
    var isText = !!(mime && mime[0] === "text");
    var text = responseText || "";
    if (QUOTA_RESPONSE_BYTES.has(byteLength) || isText && QUOTA_RESPONSE_PATTERNS.some(function(pattern) {
      return text.indexOf(pattern) >= 0;
    })) {
      return { kind: "quota" };
    }
    if (isText && text.indexOf(IP_BAN_PATTERN) >= 0) {
      return { kind: "ip-banned", expires: text.match(ehDownloadRegex.IPBanExpires) };
    }
    if (isText && text.indexOf(ACCOUNT_SUSPENDED_PATTERN) >= 0) {
      return { kind: "suspended" };
    }
    if (res.status !== 200) {
      return { kind: "bad-status", status: res.status };
    }
    if (!IMAGE_MIME_PREFIXES.has(mime && mime[0])) {
      return { kind: "bad-mime" };
    }
    return { kind: "ok" };
  }

  // src/core/parse/mpv.js
  function parseMpvResponse(text) {
    var listMatch = String(text || "").match(ehDownloadRegex.mpvKey);
    if (!listMatch) return { list: null, error: "no-match", jsonError: null };
    var list;
    var jsonError = null;
    try {
      list = JSON.parse(listMatch[1]);
    } catch (e) {
      jsonError = e;
      list = [];
      var kRegex = /["']k["']\s*:\s*(?:"([^"]+)"|'([^']+)')/g;
      var kMatch;
      while ((kMatch = kRegex.exec(listMatch[1])) !== null) {
        list.push({ k: kMatch[1] !== void 0 ? kMatch[1] : kMatch[2] });
      }
    }
    if (!Array.isArray(list) || list.length === 0) {
      return { list: null, error: "empty", jsonError };
    }
    return { list, error: null, jsonError };
  }

  // src/core/parse/limits.js
  function parseBanExpirySeconds(text) {
    var raw = String(text || "");
    var match = raw.match(ehDownloadRegex.IPBanExpires);
    if (match) {
      var parts = match[0].match(/\d+\s*(?:hours?|minutes?|seconds?)/gi) || [];
      var total = 0;
      parts.forEach(function(part) {
        var m = part.match(/(\d+)\s*(hours?|minutes?|seconds?)/i);
        if (!m) return;
        var n = Number(m[1]) || 0;
        var unit = m[2].toLowerCase();
        if (unit.indexOf("hour") === 0) total += n * 3600;
        else if (unit.indexOf("minute") === 0) total += n * 60;
        else total += n;
      });
      return total > 0 ? total : null;
    }
    var localized = raw.match(/(\d+)\s*(?:小时|小時|时|時|時間|分钟|分鐘|分|秒)/g);
    if (!localized) return null;
    var localizedTotal = 0;
    localized.forEach(function(part) {
      var m = part.match(/(\d+)\s*(小时|小時|时|時|時間|分钟|分鐘|分|秒)/);
      if (!m) return;
      var n = Number(m[1]) || 0;
      var unit = m[2];
      if (unit === "小时" || unit === "小時" || unit === "时" || unit === "時" || unit === "時間") localizedTotal += n * 3600;
      else if (unit === "分钟" || unit === "分鐘" || unit === "分") localizedTotal += n * 60;
      else localizedTotal += n;
    });
    return localizedTotal > 0 ? localizedTotal : null;
  }
  function parseDonatorPower(text) {
    var raw = String(text || "");
    var match = raw.match(ehDownloadRegex.donatorPower) || raw.match(/<td[^>]*>[^<]*(?:Donations|捐赠|捐贈|捐款)[^<]*<\/td>\s*<td[^>]*>([+-]?[\d.]+)<\/td>/i);
    return match && match.length >= 2 ? +match[1] : null;
  }
  function parseImageLimits(html) {
    var text = String(html || "");
    var plain = text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
    var suspended = text.indexOf("as your account has been suspended") >= 0 || /(?:account|账号|帳號|账户|帳戶)[^<]{0,30}(?:suspended|暂停|暫停|封禁|停用)/i.test(plain);
    if (suspended) {
      return { suspended: true, ipBanned: false, cur: null, total: null, donatorPower: null, complete: true, ipBanExpiresIn: null, mode: null, restricted: false };
    }
    var ipBanned = text.indexOf("Your IP address has been temporarily banned") >= 0 || /IP\s*(?:address|地址)?[^<]{0,30}(?:temporarily\s+)?(?:banned|封禁|禁用|禁止)/i.test(plain);
    if (ipBanned) {
      return { suspended: false, ipBanned: true, cur: null, total: null, donatorPower: null, complete: true, ipBanExpiresIn: parseBanExpirySeconds(text), mode: null, restricted: false };
    }
    var data = text.match(ehDownloadRegex.imageLimits);
    if (!data) {
      data = plain.match(/([\d,]+)[^\d]{0,40}(?:account\s+limit|账户限制|帳戶限制|账号限制|帳號限制|账户上限|帳戶上限|账号上限|帳號上限|上限|限制)[^\d]{0,20}([\d,]+)/i) || plain.match(/(?:currently at|已使用|已用|当前|當前|目前)[^\d]{0,20}([\d,]+)[^\d]{1,20}([\d,]+)/i);
    }
    if (data && data.length >= 3) {
      var cur = +data[1].replace(/,/g, "");
      var total = +data[2].replace(/,/g, "");
      var donatorPower = parseDonatorPower(text);
      var accountFormat = /towards\s+(?:your\s+)?account\s+limit/i.test(text) || /(?:account|账号|帳號|账户|帳戶)[^<]{0,20}(?:limit|上限|限制)/i.test(plain);
      if (donatorPower === null && !accountFormat) {
        return { suspended: false, ipBanned: false, cur, total, donatorPower: null, complete: false, ipBanExpiresIn: null, mode: "account", restricted: false };
      }
      return { suspended: false, ipBanned: false, cur, total, donatorPower, complete: true, ipBanExpiresIn: null, mode: "account", restricted: false };
    }
    var ipBased = /IP-based limits/i.test(plain) || /No restrictions/i.test(plain) || /high-resolution images can be limited/i.test(plain) || /restricted to lower-resolution images/i.test(plain) || /currently restricted/i.test(plain) || /1280/i.test(plain) || /IP\s*的?限制/i.test(plain) || /基于\s*IP/i.test(plain) || /无限制|無限制/.test(plain) || /没有任何限制|沒有任何限制/.test(plain) || /高分辨率|高解析度/.test(plain) || /低分辨率|低解析度/.test(plain) || /受限/.test(plain);
    if (ipBased) {
      var unrestricted = /No restrictions/i.test(plain) || /无限制|無限制/.test(plain) || /没有任何限制|沒有任何限制/.test(plain);
      var restricted = !unrestricted && (/restricted/i.test(plain) || /high-resolution/i.test(plain) || /1280/i.test(plain) || /受限/.test(plain) || /高分辨率|高解析度/.test(plain) || /低分辨率|低解析度/.test(plain) || /只能查看低分辨率|只能查看低解析度/.test(plain));
      return { suspended: false, ipBanned: false, cur: null, total: null, donatorPower: parseDonatorPower(text), complete: true, ipBanExpiresIn: null, mode: "ip", restricted };
    }
    return null;
  }
  function parseResolutionSetting(html) {
    var responseText = String(html || "");
    return {
      withoutHentaiAtHome: +((responseText.match(/id="uh_(\d)" checked/) || [])[1] || 0),
      resolution: +((responseText.match(/id="xr_(\d)" checked/) || [])[1] || 0),
      originalImages: +((responseText.match(/id="oi_(\d)".*? checked/) || [])[1] || 0),
      mpvAvailable: responseText.indexOf('name="qb"') >= 0
    };
  }

  // src/i18n/zh-CN.js
  var zh_CN_default = {
    "alert.opera": "当前 Opera 不支持 E-Hentai 下载器，请升级到 Opera 15 或更高版本。",
    "alert.ie": "当前浏览器不支持 E-Hentai 下载器，请换用其他浏览器。",
    "alert.greasemonkey": "当前 GreaseMonkey 不支持 E-Hentai 下载器。最低支持版本为 GreaseMonkey 3.2 beta 2，请先升级。",
    "alert.singleThread": "单线程下载已不可用，相关代码过旧，难以继续维护新功能。\n\n如果仍需要该功能，请回退到最后支持的版本 1.17.4。\n\n获取地址：\n- GitHub: https://github.com/ccloli/E-Hentai-Downloader/releases\n- GreasyFork: https://greasyfork.org/scripts/10379-e-hentai-downloader/versions（需登录并开启成人内容）\n- SleazyFork: https://sleazyfork.org/scripts/10379-e-hentai-downloader/versions",
    "alert.pagesRangeInvalid": "页码范围格式不正确。",
    "box.title": "E-Hentai 下载器",
    "box.download": "下载压缩包",
    "box.numberImages": "为图片编号",
    "box.range": "页码范围",
    "box.range.placeholder": "例如 -10,!8,12,14-20,!15-17,30-40/2,50-60/3,70-",
    "box.range.title": "按页码范围下载，多个范围用逗号 (,) 分隔&#13;以 ! 开头表示排除该范围&#13;示例：&#13;  -10：下载第 1 到 10 页&#13;  !8：排除第 8 页&#13;  12：下载第 12 页&#13;  14-20：下载第 14 到 20 页&#13;  !15-17：排除第 15 到 17 页&#13;  30-40/2：在 30-40 中每隔 2 页下载（30, 32, 34, 36, 38, 40）&#13;  50-60/3：在 50-60 中每隔 3 页下载（50, 53, 56, 59）&#13;  70-：从第 70 页下载到最后一页&#13;范围按书写顺序生效，排除范围可去掉已选页面，后面的正范围可再加回来&#13;示例：&#13;  !10-20：下载除第 10 到 20 页以外的全部页面&#13;  1-10,!1-8/2,!4,5：先选 1 到 10 页，去掉 1、3、5、7 和 4，再把 5 加回（结果为 2, 5, 6, 8, 9, 10）",
    "box.settings": "设置",
    "box.peakHint": "高峰时段：当前处于高峰时段，下载 90 天前画廊的原图会消耗 GP",
    "box.ancientHint": "旧画廊：下载 1 年前画廊的原图会消耗 GP",
    "box.fileName": "文件名",
    "box.dirName": "文件夹名",
    "box.cost": "预估消耗：",
    "box.cost.tooltip.extra": "……若浏览额度不足，则消耗 {leastCost} Image Limits + {gp} GP。&#10;",
    "box.cost.tooltip": "自 2019 年 8 月起，每 0.1 MB 消耗 1 点额度，不足 0.1 MB 也按 0.1 MB 计算。&#10;高峰时段下载原图会消耗 GP。&#10;自 2023 年 7 月起，下载上传超过 1 年的画廊原图会消耗 GP。&#10;消耗的 GP 与重置浏览额度相同。&#10;预估 GP 消耗比使用官方归档下载略高，因为逐张图片大小之和可能大于打包后的体积。",
    "pause.pause": "暂停",
    "pause.resume": "继续",
    "pause.force": "暂停（正在下载的图片会被中断）",
    "pause.normal": "暂停（正在下载的图片会继续完成）",
    "progress.waiting": "等待中...",
    "progress.downloading": "下载中...",
    "progress.retrying": "重试中 ({current}/{max}) ...",
    "progress.retryingPage": "重试中 ({current}/{max})...",
    "progress.success": "成功！",
    "progress.verifying": "校验中...",
    "progress.failed.lowSpeed": "失败！(速度过低)",
    "progress.failed.empty": "失败！(空响应)",
    "progress.failed.missingData": "失败！(数据缺失)",
    "progress.failed.403": "失败！(错误 403)",
    "progress.failed.quota": "失败！(额度/GP 不足)",
    "progress.failed.ipBanned": "失败！(IP 被封)",
    "progress.failed.suspended": "失败！(账号已停用)",
    "progress.failed.status": "失败！(状态 {status})",
    "progress.failed.mime": "失败！(MIME 错误)",
    "progress.failed.checksumMismatch": "失败！(校验不匹配)",
    "progress.failed.checksumError": "失败！(校验出错)",
    "progress.failed.unknown": "失败！(未知错误)",
    "progress.failed.network": "失败！(网络错误)",
    "progress.failed.timeout": "失败！(超时)",
    "progress.failed.aborted": "失败！(用户中止)",
    "progress.failed.fetchUrl": "获取链接失败",
    "progress.failed.response": "响应错误",
    "progress.autoPaused": "已自动暂停",
    "progress.forcePaused": "已强制暂停",
    "progress.abort": "强制中止",
    "status.total": "总计：{total} | 下载中：{fetching} | 成功：{success} | 失败：{failed}",
    "dialog.blobError": "生成 Blob 对象时出错。",
    "dialog.blobErrorConfirm": "生成 Blob 对象时出错。\n\n错误名称：{name}\n错误信息：{message}\n\n是否重试？",
    "dialog.downloadFinishedAt": "\n下载完成时间：{time}\n",
    "dialog.generatingZip": "\n\n正在生成 Zip 文件...\n",
    "dialog.generatingBlob": "正在生成 Blob 对象...",
    "dialog.redownload": "没有开始下载？点此重新下载",
    "dialog.zipArrayBufferError": "将 Zip 生成为 ArrayBuffer 时出错。",
    "dialog.zipArrayBufferErrorConfirm": "将 Zip 生成为 ArrayBuffer 时出错。是否重试？",
    "dialog.writingFile": "正在写入文件...",
    "dialog.zipSavedToFile": "\n\nZip 已保存到所选文件。\n",
    "dialog.writeFileError": "写入文件时出错。\n错误名称：{name}\n错误信息：{message}\n\n已改用浏览器下载。",
    "dialog.unknownError": "未知错误",
    "dialog.calculatingExtra": "正在计算额外数据...",
    "dialog.preparingSaveLocation": "正在准备保存位置...",
    "dialog.partialFailedConfirm": "部分图片下载失败，是否重试？",
    "dialog.fetchImagesFailed": "\n获取图片失败。\n失败页：{pages}\n",
    "dialog.fetchImagesFailedConfirm": "获取图片失败，请稍后再试。\n\n是否保存已下载的图片？",
    "dialog.quotaExceeded": "已超出图片浏览额度，或需要 GP 才能下载。\n",
    "dialog.quotaConfirm": "暂时达到了可浏览图片数量上限。\n额度不足、处于高峰时段，或画廊上传时间过久时，下载原图需要 GP，但当前 GP 不足以增加额度。\n\n增加浏览额度的方法：\n- 未登录时先登录以获得额度。\n- 运行 Hentai@Home，用获得的积分提高额度。\n- 过几小时额度会缓慢恢复（默认每分钟 3 点）。\n- 可用 GP 或 Credits 重置额度。\n\n获得 GP 的方法：\n- 上传画廊，通过访问量和官方压缩包下载获得 GP。\n- 运行 Hentai@Home，通过命中获得 GP。\n- 上传种子。\n- 写评论并获得他人投票。\n- 用 Credits、Hath 兑换，或捐赠。\n- 等待额度恢复或高峰时段结束。\n\n若要立即用 GP/Credits 重置额度或兑换 GP，请选「确定」并在打开的窗口中操作；若想稍等额度恢复后再继续，请选「取消」。",
    "dialog.resetLimits": "重置额度",
    "dialog.continueDownload": "继续下载",
    "dialog.cancelDownload": "取消下载",
    "dialog.quotaCancelConfirm": "已超出图片浏览额度。是否保存已下载的图片？",
    "dialog.ipBanned": "你的 IP 已被暂时封禁。\n",
    "dialog.ipBannedAlert": "你的 IP 已被暂时封禁。\n\n						请确认下载设置没有过快。如果规则已经比较保守，请检查电脑是否中毒，或是否与他人共用 IP。\n						如果可以更换 IP（例如使用代理）或等到解封后再继续下载；也可以取消下载并保存已下好的图片。\n\n",
    "dialog.saveDownloadedConfirm": "是否保存已下载的图片？",
    "dialog.suspendedConfirm": "你的账号已被停用。\n\n						E-Hentai 已停用该账号，可在论坛查看解封时间。此时无法访问任何用户相关页面，也无法下载原图。\n						仍可下载缩放图，是否改为下载缩放图？",
    "dialog.retrying": "失败！正在重试... ",
    "dialog.failedPrefix": "失败！\n{failMessage}",
    "dialog.fetchPagesFailed": "获取画廊页面链接失败，请稍后再试。",
    "dialog.parsePagesFailed": "无法从响应内容中解析页面链接。",
    "dialog.succeed": "成功！",
    "dialog.wrongPages": "\n第 {pages} 页不存在，将被忽略。\n",
    "dialog.noMatchingPages": "没有匹配指定页码范围的页面，已停止下载。",
    "dialog.fetchingFromMpv": "正在从 MPV 获取画廊页面链接...",
    "dialog.mpvAvailable": "可使用 MPV，改为通过 MPV 获取全部页面。\n",
    "dialog.mpvLink": "页面链接为 MPV 地址\n",
    "dialog.fetchingPages": "\n正在获取画廊页面链接 ({current}/{total}) ... ",
    "dialog.startDownloadingAt": "开始下载时间：{time}\n",
    "dialog.largeGalleryConfirm": "这个压缩包体积较大（按原图估算），建议换一种方式下载。\n\n浏览器允许的大致上限：Chrome 56 及更早 500MB | Chrome 57+ 2 GB | Firefox 约 800 MB（取决于内存）\n\n请同时注意系统可用内存，生成 ZIP 时可能占用大约两倍压缩包大小的内存。\n\n* 若继续，内存不足时可能出现「Failed - No File」或「内存不足」，导致无法保存。\n\n* 若使用 Chrome / Edge，可在设置中启用「使用 File System Access API 流式保存大型 Zip」。\n\n* 也可设置页码范围分段下载。若已启用页码范围，可忽略本提示。\n\n确定继续下载？",
    "dialog.runningConfirm": "E-Hentai 下载器正在运行，确定要停止当前任务并开始新的下载吗？",
    "dialog.torrentConfirm": "这个画廊有 {count} 个种子可用。用种子下载更稳定、可控，还不消耗图片额度，有时还能得到额外内容。\n\n继续用 E-Hentai 下载器下载请选「确定」，直接使用种子请选「取消」。\n（可在设置中关闭此提示）",
    "dialog.notLoggedInConfirm": "尚未登录 E-Hentai 论坛，因此无法下载原图。\n如果其实已经登录，请先登出再重新登录。\n是否继续下载缩放图？",
    "dialog.ancientConfirm": "这个画廊上传时间很久了，下载原图会消耗 GP 而不是浏览额度。\n可以改下缩放图，或在脚本设置中关闭此提示。\n\n仍要下载原图吗？",
    "dialog.peakConfirm": "当前是高峰时段，下载原图会消耗 GP 而不是浏览额度。\n可以改下缩放图，或在脚本设置中关闭此提示。\n\n仍要下载原图吗？",
    "dialog.limitsConfirm": "图片额度可能已经用尽或即将用尽。超出额度后会改消耗 GP，GP 用尽则会消耗 Credits。\n已用 + 预估 = {cur} + {cost} = {final} > {total}\n\n仍要继续下载吗？",
    "dialog.patchFailed": "修补 GM_xhr 失败，可能需要强制刷新页面后才会生效。",
    "dialog.revertPatchFailed": "撤销 GM_xhr 补丁失败，可能需要强制刷新页面后才会生效。",
    "dialog.close": "关闭",
    "dialog.forceDownloadTips.before": "如果出错导致脚本无法继续，可点",
    "dialog.forceDownloadTips.link": "这里",
    "dialog.forceDownloadTips.after": "强制保存已下载的图片。",
    "dialog.forceDownloadTips.linkTitle": "强制保存不会中止当前下载任务。",
    "dialog.closeTips.title": "E-Hentai 下载器仍在运行，请等下载完成后再关闭此标签页。",
    "dialog.closeTips.detail": "如果脚本出错无法继续，可将鼠标移到进度框上，在离开前强制保存已下载的图片。",
    "dialog.beforeUnload": "E-Hentai 下载器仍在运行，请等下载完成后再关闭此标签页。",
    "info.page": "\n\n页面 {index}：{url}\n图片 {index}：{name}",
    "info.downloadedAt": "\n\n下载时间：{time}\n\n由 E-Hentai / ExHentai Ultimate 生成。https://github.com/yuxic9894/e-hentai-exhentai-ultimate（基于 ccloli/E-Hentai-Downloader）",
    "info.category": "分类：",
    "info.uploader": "上传者：",
    "info.rating": "评分：",
    "info.tags": "标签：\n",
    "info.uploaderComment": "上传者评论：\n",
    "panel.title": "E-Hentai / ExHentai Ultimate",
    "panel.minimize": "缩小到右下角",
    "panel.expand": "放大面板",
    "panel.restore": "还原面板",
    "tab.current": "当前画廊",
    "tab.listing": "本页画廊",
    "tab.list": "下载清单",
    "tab.settings": "设置",
    "account.toggle": "账号状态",
    "account.quotaLabel": "图片配额",
    "account.quotaValue": "{cur}/{total}（可用 {available}）",
    "account.quota.ip": "按 IP 计算（不显示具体数值）",
    "account.quota.loading": "加载中…",
    "account.quota.empty": "—",
    "account.ip": "IP 状态",
    "account.ip.normal": "正常",
    "account.ip.banned": "受限（IP 被暂时封禁）",
    "account.ip.bannedRemaining": "受限 · 剩余 {time}",
    "account.ip.restricted": "受限（1280x）",
    "account.ip.suspended": "账号被暂停",
    "account.ip.loading": "加载中",
    "account.ip.unknown": "未知",
    "account.ip.fetchFailed": "获取失败",
    "account.fetchFailed": "获取失败",
    "account.fetchFailedCache": "获取失败 · 显示缓存（{time}）",
    "account.updated": "更新于 {time}",
    "account.updated.never": "未更新",
    "account.refresh": "刷新图片配额与 IP 状态",
    "account.duration.hm": "{hours} 小时 {minutes} 分钟",
    "account.duration.h": "{hours} 小时",
    "account.duration.m": "{minutes} 分钟",
    "account.duration.s": "{seconds} 秒",
    "launcher.label": "EH 下载器",
    "launcher.open": "打开 E-Hentai 下载器",
    "launcher.aria": "E-Hentai 下载器，{meta}",
    "launcher.active": "下载中 {percent}%",
    "launcher.paused": "已暂停 {percent}%",
    "launcher.queued": "队列 {n}",
    "launcher.failed": "失败 {n}",
    "gallery.cost": "预计成本: {cost}",
    "gallery.quotaShort": "预计成本: {cost}",
    "cost.gp": "{leastCost} Image Limits + {gp} GP",
    "cost.gp.title": "预计成本：{leastCost} Image Limits（图片浏览额度）+ {gp} GP（Gallery Points，下载原图所需）",
    "gallery.peak": "高峰时段",
    "gallery.cost.title": "预计成本：自 2019 年 8 月起，每 0.1 MB 消耗 1 点额度；高峰时段或旧画廊下载原图会消耗 GP。",
    "gallery.addToList": "加入清单",
    "gallery.inList": "已在清单中",
    "gallery.viewList": "查看下载清单",
    "gallery.start": "下载压缩包",
    "gallery.addedToast": "已加入清单：{title}",
    "gallery.inListToast": "已在清单中：{title}",
    "gallery.startedToast": "已开始下载：{title}",
    "gallery.busyToast": "当前有下载任务进行中，请先暂停或等待完成",
    "gallery.range": "页码范围",
    "gallery.range.placeholder": "例如 -10,!8,12,14-20,70-",
    "gallery.range.title": "按页码范围下载，多个范围用逗号分隔；! 开头表示排除；30-40/2 表示步长；70- 表示到最后一页",
    "gallery.statusInList": "已在清单中 · {status}",
    "gallery.notGallery": "当前页面没有可添加的画廊",
    "gallery.notGalleryDesc": "打开画廊页或列表页，或切换到下载清单查看队列。",
    "gallery.peak.note": "当前处于高峰时段，下载 90 天前画廊的原图会消耗 GP",
    "gallery.ancient.note": "旧画廊：下载 1 年前画廊的原图会消耗 GP",
    "gallery.torrent.note": "这个画廊有 {count} 个种子可用，用种子下载不消耗图片额度",
    "gallery.notLoggedIn.note": "尚未登录 E-Hentai 论坛，无法下载原图，将下载缩放图",
    "gallery.large.note": "这个压缩包体积较大（约 {size}），生成 Zip 时可能占用较多内存；可在设置中启用 File System Access API 流式保存",
    "gallery.large.batchNote": "这个画廊较大（约 {size}，{pages} 页）；超过单包安全阈值（约 {limit}）时会自动拆分为多个 Zip 分批生成和保存，无需手动分批。",
    "gallery.limits.note": "图片额度可能不足：已用 {cur} + 预估 {cost} = {final} > 总额 {total}",
    "gallery.suspended.note": "账号已停用，无法下载原图",
    "gallery.ipBanned.note": "IP 已被暂时封禁",
    "listing.heading": "本页画廊",
    "listing.detected": "检测到 {n} 个画廊 · 已加入 {added} 个",
    "listing.detected.one": "检测到 1 个画廊 · 已加入 {added} 个",
    "listing.addAll": "添加本页全部",
    "listing.addAllDone": "本页已全部加入",
    "listing.addAllInline": "添加本页全部 ({n})",
    "listing.addAllInlineDone": "本页已全部加入",
    "listing.addAllToast": "已添加 {n} 个画廊到下载清单",
    "listing.addAllToast.one": "已添加 1 个画廊到下载清单",
    "listing.addOne": "加入清单",
    "listing.added": "已加入清单",
    "listing.removeOne": "从清单移除",
    "listing.pages": "{n} 页",
    "listing.pages.one": "1 页",
    "meta.filtered": "筛选{selected}页",
    "list.heading": "下载清单",
    "list.summary": "{count} 个画廊 · 共 {pages} 页",
    "list.summary.one": "1 个画廊 · 共 1 页",
    "list.summary.g1": "1 个画廊 · 共 {pages} 页",
    "list.summary.p1": "{count} 个画廊 · 共 1 页",
    "list.startAll": "全部开始",
    "list.pauseAll": "全部暂停",
    "list.resumeAll": "全部继续",
    "list.clearDone": "清除已完成 ({n})",
    "list.clearAll": "清空清单",
    "list.clearAllConfirm": "确认清空？",
    "list.empty.title": "清单还是空的",
    "list.empty.desc": "在画廊页或列表页点「＋」把画廊加入清单，下载时会按顺序逐个处理。",
    "list.empty.action": "添加本页全部",
    "list.empty.actionGallery": "下载当前画廊",
    "list.status.queued": "等待中",
    "list.status.downloading": "下载中 {percent}%",
    "list.status.paused": "已暂停 {percent}%",
    "list.status.done": "已完成",
    "list.status.failed": "失败",
    "list.detail.progress": "{done}/{total} 页 · {speed}",
    "list.detail.paused": "{done}/{total} 页 · 已暂停",
    "list.detail.queued": "{pages} 页 · 等待开始",
    "list.detail.filtered": "筛选{selected} 页",
    "list.detail.queued.one": "1 页 · 等待开始",
    "list.detail.done": "{size} · {time}",
    "list.detail.failed": "{error} · 已下载 {done}/{total} 页",
    "list.detail.expand": "展开详情",
    "list.detail.collapse": "收起详情",
    "list.error.network": "网络错误",
    "list.error.partial": "{n} 页失败",
    "list.error.partial.one": "1 页失败",
    "list.error.cancelled": "已取消",
    "list.action.start": "开始",
    "list.action.pause": "暂停",
    "list.action.resume": "继续",
    "list.action.retry": "重试",
    "list.action.remove": "移除",
    "list.action.cancel": "取消下载",
    "list.removedToast": "已移除：{title}",
    "list.clearedDoneToast": "已清除 {n} 个已完成项",
    "list.clearedDoneToast.one": "已清除 1 个已完成项",
    "list.clearedAllToast": "下载清单已清空",
    "list.startedToast": "已开始下载：{title}",
    "list.pausedToast": "已暂停：{title}",
    "list.resumedToast": "已继续：{title}",
    "list.restartedToast": "已重新开始下载（从头下载，非断点续传）：{title}",
    "list.retryToast": "正在重试：{title}",
    "list.busyToast": "当前有下载任务进行中",
    "list.activeCannotRemove": "正在下载中，请先暂停或取消",
    "list.pausedBanner": "队列已暂停，点击「全部继续」恢复下载",
    "list.limitToast": "下载清单已达上限（{max} 项）",
    "list.cost": "预计成本: {cost}",
    "list.output": "输出：{name}",
    "list.split": "分栏模式",
    "list.split.close": "退出分栏",
    "list.split.pages": "图片列表",
    "list.split.loading": "正在读取画廊页面…",
    "list.split.failed": "无法读取画廊页面：{reason}",
    "list.split.retry": "重试",
    "list.split.empty": "没有可显示的图片",
    "list.split.selected": "已选 {selected}/{total} 页",
    "list.split.more": "显示更多（还有 {n} 页）",
    "list.split.rangeApply": "应用",
    "list.split.rangeInvalid": "页码范围格式不正确",
    "list.split.page": "第 {n} 页",
    "list.split.excluded": "已排除",
    "list.split.hint": "勾选要下载的图片，或输入页码范围",
    "list.split.thumbAlt": "第 {n} 页缩略图",
    "list.split.noPages": "页数未知",
    "list.split.noSelection": "未选择任何图片",
    "list.split.allExcluded": "全部图片已排除",
    "list.split.estimated": "预估",
    "list.split.rangeTitle": "按页码范围选择图片，多个范围用逗号分隔；! 开头表示排除；30-40/2 表示步长；70- 表示到最后一页",
    "log.title": "日志",
    "log.empty": "暂无日志",
    "log.clear": "清空日志",
    "log.gallery.start": "开始下载：{title}",
    "log.gallery.retry": "重试下载：{title}",
    "log.gallery.pause": "已暂停：{title}",
    "log.gallery.resume": "继续下载：{title}",
    "log.gallery.done": "下载完成：{title}",
    "log.gallery.failed": "下载失败：{title}（{reason}）",
    "log.gallery.cancelled": "已取消：{title}",
    "log.page.start": "第 {page} 页开始：{name}",
    "log.page.done": "第 {page} 页完成：{name}",
    "log.page.failed": "第 {page} 页：{reason}",
    "log.page.retry": "第 {page} 页重连中（第 {current}/{max} 次）",
    "log.page.timeout": "第 {page} 页超时：{name}",
    "log.page.stuck": "第 {page} 页可能卡住：{name}",
    "log.quota": "图片额度 / GP 不足",
    "log.ipBanned": "IP 被暂时封禁",
    "log.suspended": "账号被暂停",
    "log.network": "网络错误：{reason}",
    "log.retry": "重试：{reason}",
    "log.zip.start": "正在生成 Zip…",
    "log.zip.done": "Zip 已保存：{name}",
    "log.zip.failed": "Zip 生成失败：{reason}",
    "viewer.title": "图片查看器",
    "viewer.page": "第 {n} / {total} 页",
    "viewer.prev": "上一页",
    "viewer.next": "下一页",
    "viewer.close": "关闭",
    "viewer.imageMode": "图片查看器：{mode}（点击切换为{next}）",
    "viewer.imageModeShort.sprite": "缩略图",
    "viewer.imageModeShort.resample": "1280x",
    "viewer.imageModeShort.full": "原图",
    "viewer.hint": "←/→ 翻页 · ↑/↓ 上一个/下一个漫画 · Esc 关闭",
    "viewer.loadingSwitch": "加载中…",
    "viewer.full.loading": "正在加载原图…",
    "viewer.resample.loading": "正在加载 1280x 缩放图…",
    "viewer.full.error": "原图加载失败：{reason}",
    "viewer.resample.error": "缩放图加载失败：{reason}",
    "viewer.full.fallback": "已回退为缩放图",
    "viewer.full.error.network": "网络错误",
    "viewer.full.error.timeout": "请求超时",
    "viewer.full.error.quota": "原图额度不足：查看原图会消耗图片配额；你正在使用共享 IP 节点，配额由同节点用户共享，可能已被耗尽。站点普通浏览会自动降级为 1280x 缩放图，可切换到「1280x 缩放图」继续查看。",
    "viewer.full.error.forbidden": "访问被拒绝",
    "viewer.full.error.parse": "无法解析图片地址",
    "viewer.full.error.mime": "不是有效图片",
    "viewer.full.error.http": "HTTP {status}",
    "viewer.full.error.unknown": "未知错误",
    "viewer.strip": "页面缩略图",
    "viewer.empty": "该页没有可显示的缩略图",
    "viewer.pageLoading": "正在加载此页缩略图…",
    "viewer.open": "查看第 {n} 页",
    "viewer.nextGallery": "下一个画廊：{title}",
    "viewer.prevGallery": "上一个画廊：{title}",
    "viewer.nextGalleryLabel": "下一个画廊",
    "viewer.prevGalleryLabel": "上一个画廊",
    "progress.heading": "下载进度",
    "progress.overall": "本次下载进度",
    "progress.queueKey": "当前队列",
    "progress.resultKey": "本次结果",
    "progress.metric.done": "成功",
    "progress.metric.failed": "失败",
    "progress.metric.waiting": "待处理",
    "progress.metric.speed": "速度",
    "progress.metric.size": "已下载",
    "progress.forceSave": "强制保存已下载图片",
    "progress.forceSaveToast": "已触发强制保存",
    "progress.cancel": "取消下载",
    "progress.cancelToast": "已取消下载：{title}",
    "progress.pause": "暂停",
    "progress.resume": "继续",
    "progress.pausedToast": "已暂停下载",
    "progress.resumedToast": "已继续下载",
    "progress.activity.downloading": "正在下载图片…",
    "progress.activity.fetching": "正在获取画廊页面链接 ({current}/{total})…",
    "progress.activity.generating": "正在生成 Zip 文件…",
    "progress.activity.saving": "正在保存文件…",
    "progress.activity.paused": "已暂停，点击「继续」恢复下载",
    "progress.activity.done": "下载完成",
    "progress.activity.failed": "下载失败：{reason}",
    "progress.page.done": "成功！",
    "progress.page.downloading": "下载中…",
    "progress.page.retrying": "重试中 ({current}/{max})…",
    "progress.page.failed": "失败！({reason})",
    "progress.page.waiting": "等待中…",
    "progress.page.abort": "强制中止",
    "progress.page.abortedToast": "已强制中止第 {n} 页",
    "progress.page.moreBefore": "… 前面还有 {n} 页",
    "progress.page.moreAfter": "… 后面还有 {n} 页",
    "progress.result.done": "已完成",
    "progress.result.doneSummary": "{pages} 页 · {size} · 用时 {time}",
    "progress.result.doneSummary.one": "1 页 · {size} · 用时 {time}",
    "progress.result.failed": "失败",
    "progress.result.failedSummary": "{failed} 页失败，{done} 页已下载",
    "progress.result.failedSummary.one": "1 页失败，{done} 页已下载",
    "progress.result.retryFailed": "重试失败页",
    "progress.result.redownload": "再次下载",
    "progress.result.viewList": "查看清单",
    "progress.result.dismiss": "关闭",
    "settings.tab.basic": "基础",
    "settings.tab.advanced": "高级",
    "settings.notes": "说明",
    "settings.savedToast": "设置已保存",
    "settings.dirty": "未保存",
    "settings.feedback": "反馈",
    "settings.save": "保存",
    "settings.cancel": "取消",
    "settings.theme": "界面主题",
    "settings.theme.auto": "跟随系统",
    "settings.theme.light": "浅色",
    "settings.theme.dark": "深色",
    "settings.language": "界面语言",
    "settings.language.auto": "自动",
    "settings.builtin.title": "已内置（无需设置）",
    "settings.builtin.list": "自动重试失败图片 · 取消时自动保存已下载图片 · 校验和校验 · 文件名与文件夹名始终可编辑 · 静音音频防后台冻结 · 始终显示图片额度与预估消耗 · 高峰/额度/大型画廊提示",
    "settings.template.note": "* 可用模板： ",
    "settings.template.gid": "<code>{gid}</code> 画廊 GID",
    "settings.template.gid.title": "可在地址栏找到，例如：exhentai.org/g/[GID]/[Token]/",
    "settings.template.token": "<code>{token}</code> 画廊 token",
    "settings.template.token.title": "画廊 token，可在地址栏找到，例如：exhentai.org/g/[GID]/[Token]/",
    "settings.template.title": "<code>{title}</code> 画廊标题",
    "settings.template.title.title": "英文标题或拉丁转写，通常是标题第一行。",
    "settings.template.subtitle": "<code>{subtitle}</code> 画廊副标题",
    "settings.template.subtitle.title": "原语言标题，通常是标题第二行。",
    "settings.template.category": "<code>{category}</code> 画廊分类（输出大写，如 DOUJINSHI）",
    "settings.template.category.title": "画廊分类名称，例如 Doujinshi、Manga、Non-H，输出为大写。",
    "settings.template.uploader": "<code>{uploader}</code> 上传者",
    "settings.template.uploader.title": "可在画廊页面左侧找到。",
    "s.viewer-image": "图片查看器",
    "s.viewer-image.sprite": "缩略图",
    "s.viewer-image.resample": "1280x 缩放图",
    "s.viewer-image.full": "原图",
    "s.viewer-batch": "查看器前后各预加载 {input} 张图片（1–10）",
    "s.download-image": "下载图片",
    "s.download-image.original": "原图",
    "s.download-image.resample": "1280x 缩放图",
    "s.thread-count": "同时下载 {input} 张图片（建议不超过 5）",
    "s.timeout": "当前图片下载超过 {input} 秒后中止（0 表示永不中止）",
    "s.speed-detect": "若速度连续 {expired} 秒低于 {min} KB/s，则中止当前图片",
    "s.retry-count": "重试 {input} 次后跳过当前图片",
    "s.number-images": "为图片编号添加分隔符 {input}",
    "s.dir-name": '文件夹名称设为 {input}（不想创建文件夹请填 "/"）*',
    "s.file-name": "Zip 文件名设为 {input} *",
    "s.compression-level": "压缩级别设为 {input}（0 ~ 9，0 表示仅存储）",
    "s.store-in-fs": "使用 File System Access API 流式保存大型 Zip",
    "s.store-in-fs.unsupported": "仅 Chrome / Edge 支持此功能",
    "n.compression": "更高的压缩级别可以得到更小的文件且不损失数据，但更耗时。CPU 较好可设高一些；macOS 建议至少设为 1。",
    "n.storeInFs": "需要 Chrome / Edge。启用后会在开始下载前选择保存位置，并以流式方式写入 Zip，内存占用更低，可保存更大的 Zip。"
  };

  // src/i18n/en.js
  var en_default = {
    "alert.opera": "Your Opera doesn't support E-Hentai Downloader. You need to upgrade it to Opera 15+.",
    "alert.ie": "Your browser doesn't support E-Hentai Downloader. You need to switch to other browsers.",
    "alert.greasemonkey": "Your GreaseMonkey doesn't support E-Hentai Downloader. The first supported version is GreaseMonkey 3.2 beta 2. Please update your GreaseMonkey to enjoy. =w=",
    "alert.singleThread": "Single-thread download is unavailable now, because its code is too old and it's hard to add new features on it.\n\nIf you still need it, please roll back to the last-supported version (1.17.4).\n\nYou can get it at:\n- GitHub: https://github.com/ccloli/E-Hentai-Downloader/releases\n- GreasyFork: https://greasyfork.org/scripts/10379-e-hentai-downloader/versions (requires log in and enable Adult content)\n- SleazyFork: https://sleazyfork.org/scripts/10379-e-hentai-downloader/versions",
    "alert.pagesRangeInvalid": "The format of Pages Range is incorrect.",
    "box.title": "E-Hentai Downloader",
    "box.download": "Download Archive",
    "box.numberImages": "Number Images",
    "box.range": "Pages Range",
    "box.range.placeholder": "eg. -10,!8,12,14-20,!15-17,30-40/2,50-60/3,70-",
    "box.range.title": "Download ranges of pages, split each range with comma (,)&#13;Ranges prefixed with ! means negative range, pages in these range will be excluded&#13;Example: &#13;  -10:   Download from page 1 to 10&#13;  !8:   Exclude page 8&#13;  12:   Download page 12&#13;  14-20:   Download from page 14 to 20&#13;  15-17:   Exclude page 15 to 17&#13;  30-40/2:   Download each 2 pages in 30-40 (30, 32, 34, 36, 38, 40)&#13;  50-60/3:   Download each 3 pages in 50-60 (50, 53, 56, 59)&#13;  70-:   Download from page 70 to the last page&#13;Pages range follows your order, a negative range can drop previous selected pages, the latter positive range can add it back&#13;Example: &#13;  !10-20:   Download every page except page 10 to 20&#13;  1-10,!1-8/2,!4,5:   Download page 1 to 10 but remove 1, 3, 5, 7 and 4, then add 5 back (2, 5, 6, 8, 9, 10)",
    "box.settings": "Settings",
    "box.peakHint": "Peak Hours: It's in peak hours now, during peak hours, downloading original images of 90 days ago cost GPs",
    "box.ancientHint": "Ancient Gallery: Downloading original images of 1 year ago cost GPs",
    "box.fileName": "File Name",
    "box.dirName": "Path Name",
    "box.cost": "Estimated Costs: ",
    "box.cost.tooltip.extra": "...or {leastCost} Image Limits + {gp} GP if you don't have enough viewing limits.&#10;",
    "box.cost.tooltip": "1 point per 0.1 MB since August 2019, less than 0.1 MB will also be counted.&#10;During peak hours, downloading original images will cost GPs.&#10;For gallery uploaded 1 year ago, downloading original images will cost GPs since July 2023.&#10;The GP cost is the same as resetting viewing limits.&#10;Estimated GP cost is a bit more than using offical archive download, in case the sum of each images will be larger than the packed.",
    "pause.pause": "Pause",
    "pause.resume": "Resume",
    "pause.force": "Pause (Downloading images will be aborted)",
    "pause.normal": "Pause (Downloading images will keep downloading)",
    "progress.waiting": "Waiting...",
    "progress.downloading": "Downloading...",
    "progress.retrying": "Retrying ({current}/{max}) ...",
    "progress.retryingPage": "Retrying ({current}/{max})...",
    "progress.success": "Succeed!",
    "progress.verifying": "Verifying...",
    "progress.failed.lowSpeed": "Failed! (Low Speed)",
    "progress.failed.empty": "Failed! (Empty Response)",
    "progress.failed.missingData": "Failed! (Missing Data)",
    "progress.failed.403": "Failed! (Error 403)",
    "progress.failed.quota": "Failed! (Exceed Limits/GPs)",
    "progress.failed.ipBanned": "Failed! (IP banned)",
    "progress.failed.suspended": "Failed! (Suspended)",
    "progress.failed.status": "Failed! (Status {status})",
    "progress.failed.mime": "Failed! (Wrong MIME)",
    "progress.failed.checksumMismatch": "Failed! (Checksum Mismatch)",
    "progress.failed.checksumError": "Failed! (Checksum Error)",
    "progress.failed.unknown": "Failed! (Unknown)",
    "progress.failed.network": "Failed! (Network Error)",
    "progress.failed.timeout": "Failed! (Timed Out)",
    "progress.failed.aborted": "Failed! (User Aborted)",
    "progress.failed.fetchUrl": "Failed getting URL",
    "progress.failed.response": "Response Error",
    "progress.autoPaused": "Auto Paused",
    "progress.forcePaused": "Force Paused",
    "progress.abort": "Force Abort",
    "status.total": "Total: {total} | Downloading: {fetching} | Succeed: {success} | Failed: {failed}",
    "dialog.blobError": "An error occurred when generating Blob object.",
    "dialog.blobErrorConfirm": "An error occurred when generating Blob object.\n\nError Name: {name}\nError Message: {message}\n\nTry again?",
    "dialog.downloadFinishedAt": "\nFinish downloading at {time}\n",
    "dialog.generatingZip": "\n\nGenerating Zip file...\n",
    "dialog.generatingBlob": "Generating Blob object...",
    "dialog.redownload": "Not download? Click here to download",
    "dialog.zipArrayBufferError": "An error occurred when generating Zip file as ArrayBuffer.",
    "dialog.zipArrayBufferErrorConfirm": "An error occurred when generating Zip file as ArrayBuffer. Try again?",
    "dialog.writingFile": "Writing file...",
    "dialog.zipSavedToFile": "\n\nZip saved to the selected file.\n",
    "dialog.writeFileError": "An error occurred when writing file.\nError Name: {name}\nError Message: {message}\n\nFalling back to browser download.",
    "dialog.unknownError": "Unknown Error",
    "dialog.calculatingExtra": "Calculating extra data...",
    "dialog.preparingSaveLocation": "Preparing save location...",
    "dialog.partialFailedConfirm": "Some images failed to download. Would you like to try them again?",
    "dialog.fetchImagesFailed": "\nFetch images failed.\nFailed Pages: {pages}\n",
    "dialog.fetchImagesFailedConfirm": "Fetch images failed, Please try again later.\n\nWould you like to download downloaded images?",
    "dialog.quotaExceeded": "You have exceeded your image viewing limits, or you need GP to download.\n",
    "dialog.quotaConfirm": "You have temporarily reached the limit for how many images you can browse.\nIf you don't have enough limit, or it's in site's peak hours, or the gallery is uploaded for a long time, you need to use GP to download, but you don't have enough GP to add quota.\n\nTo increase viewing limits, you can:\n- If you are not signed in, sign in to get quota.\n- Run Hentai@Home to get points which you can pay to increase your limit.\n- Check back in a few hours, and it'll slowly recovered (3 points per minute by default).\n- You can reset it by paying your GPs or credits.\n\nTo gain GP, you can:\n- Upload galleries and earn GP from visits and users using offical archive download.\n- Run Hentai@Home to earn GP from hit.\n- Upload torrents.\n- Write comments and gain from others voting.\n- Exchange GP with credits or hath, or donation.\n- Wait till your limits recovered or the peak hours passed.\n\nIf you want to reset your limits by paying your GPs or credits right now, or exchange GPs, choose YES, and do it in the opened window. Or if you want to wait a few minutes until you have enough free limit, then continue, choose NO.",
    "dialog.resetLimits": "Reset Limits",
    "dialog.continueDownload": "Continue Download",
    "dialog.cancelDownload": "Cancel Download",
    "dialog.quotaCancelConfirm": "You have exceeded your image viewing limits. Would you like to save downloaded images?",
    "dialog.ipBanned": "Your IP address has been temporarily banned.\n",
    "dialog.ipBannedAlert": "Your IP address has been temporarily banned. \n\nMake sure your download settings are not configured to download too fast. If you are using conservative rules, check if your computer is infected with malware, or if you are using a shared IP with others.\nIf you can change your IP (like using a proxy) or wait until you're unblocked, you can then continue your download; or cancel your download and get downloaded images.\n\n",
    "dialog.saveDownloadedConfirm": "Would you like to save downloaded images?",
    "dialog.suspendedConfirm": "Your account has been suspended.\n\nYour account is suspended by E-Hentai, and you can check your unblock time on E-Hentai forum. At this time, you cannot access to any user-related page and download original images.\nYou can still access to resized images, would you like to switch to download resized images?",
    "dialog.retrying": "Failed! Retrying... ",
    "dialog.failedPrefix": "Failed!\n{failMessage}",
    "dialog.fetchPagesFailed": "Fetch Pages' URL failed, Please try again later.",
    "dialog.parsePagesFailed": "Can't get pages URL from response content.",
    "dialog.succeed": "Succeed!",
    "dialog.wrongPages": "\nPage(s) {pages} do not exist and will be ignored.\n",
    "dialog.noMatchingPages": "Nothing matches provided pages range, stop downloading.",
    "dialog.fetchingFromMpv": "Fetching Gallery Pages URL From MPV...",
    "dialog.mpvAvailable": "MPV is available, use MPV to fetch all pages.\n",
    "dialog.mpvLink": "Pages URL is MPV link\n",
    "dialog.fetchingPages": "\nFetching Gallery Pages URL ({current}/{total}) ... ",
    "dialog.startDownloadingAt": "Start downloading at {time}\n",
    "dialog.largeGalleryConfirm": `This archive is too large (original size), please consider downloading this archive in a different way.

Maximum allowed file size: Chrome 56- 500MB | Chrome 57+ 2 GB | Firefox ~800 MB (depends on your RAM)

Please also consider your operating system's free memory (RAM), it may take about DOUBLE the size of archive file size when generating ZIP file.

* If you continue, you would probably get an error like "Failed - No File" or "Out Of Memory" if you don't have enough RAM and can't save the file successfully.

* If you are using Chrome / Edge, you can enable "Use File System Access API to stream large Zip files" in the settings.

* You can set Pages Range to download this archive in parts. If you have already enabled it, please ignore this message.

Are you sure to continue downloading?`,
    "dialog.runningConfirm": "E-Hentai Downloader is working now, are you sure to stop downloading and start a new download?",
    "dialog.torrentConfirm": "There are {count} torrent(s) available for this gallery. You can download the torrent(s) to get a stable and controllable download experience without spending your image limits, or even get bonus content.\n\nContinue downloading with E-Hentai Downloader (Yes) or use torrent(s) directly (No)?\n(You can disable this notification in the Settings)",
    "dialog.notLoggedInConfirm": "You are not logged in to E-Hentai Forums, so you can't download original images.\nIf you've already logged in, please try logout and login again.\nContinue with resized images?",
    "dialog.ancientConfirm": "The gallery has been uploaded for a very long time, downloading original images will cost your GPs instead of viewing limits.\nYou can download resized images or disable this notification in script's settings.\n\nContinue downloading with original images?",
    "dialog.peakConfirm": "It's peak hours now, downloading original images will cost your GPs instead of viewing limits.\nYou can download resized images or disable this notification in script's settings.\n\nContinue downloading with original images?",
    "dialog.limitsConfirm": "You may used up your image limits or will run it out, downloading images exceed your limits will cost GPs instead, or credits if you run out of GPs.\nUsed + Estimated = {cur} + {cost} = {final} > {total}\n\nContinue downloading?",
    "dialog.patchFailed": "Patch GM_xhr failed, you may need a hard reload to take effect.",
    "dialog.revertPatchFailed": "Revert GM_xhr patch failed, you may need a hard reload to take effect.",
    "dialog.close": "Close",
    "dialog.forceDownloadTips.before": "If an error occurred and the script doesn't work, click ",
    "dialog.forceDownloadTips.link": "here",
    "dialog.forceDownloadTips.after": " to force get your downloaded images.",
    "dialog.forceDownloadTips.linkTitle": "Force download won't stop current downloading task.",
    "dialog.closeTips.title": "E-Hentai Downloader is still running, please don't close this tab until it finished downloading.",
    "dialog.closeTips.detail": "If any bug occurred and the script doesn't work correctly, you can move your mouse pointer onto the progress box, and force to save downloaded images before you leave.",
    "dialog.beforeUnload": "E-Hentai Downloader is still running, please don't close this tab until it finished downloading.",
    "info.page": "\n\nPage {index}: {url}\nImage {index}: {name}",
    "info.downloadedAt": "\n\nDownloaded at {time}\n\nGenerated by E-Hentai / ExHentai Ultimate. https://github.com/yuxic9894/e-hentai-exhentai-ultimate (based on ccloli/E-Hentai-Downloader)",
    "info.category": "Category: ",
    "info.uploader": "Uploader: ",
    "info.rating": "Rating: ",
    "info.tags": "Tags:\n",
    "info.uploaderComment": "Uploader Comment:\n",
    "panel.title": "E-Hentai / ExHentai Ultimate",
    "panel.minimize": "Minimize to corner",
    "panel.expand": "Expand panel",
    "panel.restore": "Restore panel",
    "tab.current": "Current gallery",
    "tab.listing": "This page",
    "tab.list": "Download list",
    "tab.settings": "Settings",
    "account.toggle": "Account status",
    "account.quotaLabel": "Image quota",
    "account.quotaValue": "{cur}/{total} (available {available})",
    "account.quota.ip": "IP-based (no numbers)",
    "account.quota.loading": "Loading…",
    "account.quota.empty": "—",
    "account.ip": "IP status",
    "account.ip.normal": "Normal",
    "account.ip.banned": "Restricted (IP temporarily banned)",
    "account.ip.bannedRemaining": "Restricted · {time} left",
    "account.ip.restricted": "Restricted (1280x)",
    "account.ip.suspended": "Account suspended",
    "account.ip.loading": "Loading",
    "account.ip.unknown": "Unknown",
    "account.ip.fetchFailed": "Fetch failed",
    "account.fetchFailed": "Fetch failed",
    "account.fetchFailedCache": "Fetch failed · showing cache ({time})",
    "account.updated": "Updated {time}",
    "account.updated.never": "Never updated",
    "account.refresh": "Refresh image quota and IP status",
    "account.duration.hm": "{hours}h {minutes}m",
    "account.duration.h": "{hours}h",
    "account.duration.m": "{minutes}m",
    "account.duration.s": "{seconds}s",
    "launcher.label": "EH Downloader",
    "launcher.open": "Open E-Hentai Downloader",
    "launcher.aria": "E-Hentai Downloader, {meta}",
    "launcher.active": "Downloading {percent}%",
    "launcher.paused": "Paused {percent}%",
    "launcher.queued": "Queue {n}",
    "launcher.failed": "Failed {n}",
    "gallery.cost": "Estimated cost: {cost}",
    "gallery.quotaShort": "Estimated cost: {cost}",
    "cost.gp": "{leastCost} Image Limits + {gp} GP",
    "cost.gp.title": "Estimated cost: {leastCost} Image Limits (image viewing quota) + {gp} GP (Gallery Points, for original images)",
    "gallery.peak": "Peak hours",
    "gallery.cost.title": "Estimated cost: 1 point per 0.1 MB since Aug 2019; original images cost GP during peak hours or for old galleries.",
    "gallery.addToList": "Add to list",
    "gallery.inList": "In list",
    "gallery.viewList": "View download list",
    "gallery.start": "Download Archive",
    "gallery.addedToast": "Added to list: {title}",
    "gallery.inListToast": "Already in list: {title}",
    "gallery.startedToast": "Download started: {title}",
    "gallery.busyToast": "Another download is running — pause it or wait for it to finish",
    "gallery.range": "Pages Range",
    "gallery.range.placeholder": "e.g. -10,!8,12,14-20,70-",
    "gallery.range.title": "Download page ranges separated by commas; prefix ! to exclude; 30-40/2 sets a step; 70- goes to the last page",
    "gallery.statusInList": "In list · {status}",
    "gallery.notGallery": "No gallery detected on this page",
    "gallery.notGalleryDesc": "Open a gallery or listing page, or switch to the download list.",
    "gallery.peak.note": "Peak hours: downloading original images of galleries posted 90+ days ago costs GP",
    "gallery.ancient.note": "Old gallery: downloading original images of galleries posted 1+ year ago costs GP",
    "gallery.torrent.note": "This gallery has {count} torrent(s) available; torrents do not use image limits",
    "gallery.notLoggedIn.note": "Not logged in to E-Hentai Forums; original images are unavailable, resized images will be downloaded",
    "gallery.large.note": "This archive is large (about {size}); generating the Zip may use a lot of memory. Enable File System Access API streaming save in Settings.",
    "gallery.large.batchNote": "This gallery is large (about {size}, {pages} pages). When it exceeds the safe per-archive limit (about {limit}), it is split into multiple Zip files automatically, so no manual batching is needed.",
    "gallery.limits.note": "Image limits may run out: used {cur} + estimated {cost} = {final} > total {total}",
    "gallery.suspended.note": "Account suspended; original images are unavailable",
    "gallery.ipBanned.note": "IP address temporarily banned",
    "listing.heading": "Galleries on this page",
    "listing.detected": "{n} galleries detected · {added} added",
    "listing.detected.one": "1 gallery detected · {added} added",
    "listing.addAll": "Add all on this page",
    "listing.addAllDone": "All added",
    "listing.addAllInline": "Add all on this page ({n})",
    "listing.addAllInlineDone": "All added on this page",
    "listing.addAllToast": "Added {n} galleries to the download list",
    "listing.addAllToast.one": "Added 1 gallery to the download list",
    "listing.addOne": "Add to list",
    "listing.added": "Added to list",
    "listing.removeOne": "Remove from list",
    "listing.pages": "{n} pages",
    "listing.pages.one": "1 page",
    "meta.filtered": "{selected} selected",
    "list.heading": "Download list",
    "list.summary": "{count} galleries · {pages} pages",
    "list.summary.one": "1 gallery · 1 page",
    "list.summary.g1": "1 gallery · {pages} pages",
    "list.summary.p1": "{count} galleries · 1 page",
    "list.startAll": "Start all",
    "list.pauseAll": "Pause all",
    "list.resumeAll": "Resume all",
    "list.clearDone": "Clear finished ({n})",
    "list.clearAll": "Clear list",
    "list.clearAllConfirm": "Confirm clear?",
    "list.empty.title": "Your list is empty",
    "list.empty.desc": "Use + on a gallery or listing page to add galleries. They download one after another.",
    "list.empty.action": "Add all on this page",
    "list.empty.actionGallery": "Download current gallery",
    "list.status.queued": "Queued",
    "list.status.downloading": "Downloading {percent}%",
    "list.status.paused": "Paused {percent}%",
    "list.status.done": "Done",
    "list.status.failed": "Failed",
    "list.detail.progress": "{done}/{total} pages · {speed}",
    "list.detail.paused": "{done}/{total} pages · paused",
    "list.detail.queued": "{pages} pages · waiting",
    "list.detail.filtered": "{selected} pages selected",
    "list.detail.queued.one": "1 page · waiting",
    "list.detail.done": "{size} · {time}",
    "list.detail.failed": "{error} · {done}/{total} pages downloaded",
    "list.detail.expand": "Show details",
    "list.detail.collapse": "Hide details",
    "list.error.network": "Network error",
    "list.error.partial": "{n} pages failed",
    "list.error.partial.one": "1 page failed",
    "list.error.cancelled": "Cancelled",
    "list.action.start": "Start",
    "list.action.pause": "Pause",
    "list.action.resume": "Resume",
    "list.action.retry": "Retry",
    "list.action.remove": "Remove",
    "list.action.cancel": "Cancel download",
    "list.removedToast": "Removed: {title}",
    "list.clearedDoneToast": "Cleared {n} finished items",
    "list.clearedDoneToast.one": "Cleared 1 finished item",
    "list.clearedAllToast": "Download list cleared",
    "list.startedToast": "Download started: {title}",
    "list.pausedToast": "Paused: {title}",
    "list.resumedToast": "Resumed: {title}",
    "list.restartedToast": "Restarted download from scratch (not a resume): {title}",
    "list.retryToast": "Retrying: {title}",
    "list.busyToast": "Another download is running",
    "list.activeCannotRemove": "Downloading — pause or cancel it first",
    "list.pausedBanner": "Queue paused — click Resume all to continue",
    "list.limitToast": "Download list is full ({max} items)",
    "list.cost": "Estimated cost: {cost}",
    "list.output": "Output: {name}",
    "list.split": "Split view",
    "list.split.close": "Exit split view",
    "list.split.pages": "Pages",
    "list.split.loading": "Loading gallery pages…",
    "list.split.failed": "Failed to load gallery pages: {reason}",
    "list.split.retry": "Retry",
    "list.split.empty": "No pages to show",
    "list.split.selected": "{selected}/{total} pages selected",
    "list.split.more": "Show more ({n} more)",
    "list.split.rangeApply": "Apply",
    "list.split.rangeInvalid": "Invalid pages range",
    "list.split.page": "Page {n}",
    "list.split.excluded": "Excluded",
    "list.split.hint": "Tick pages to download, or enter a page range",
    "list.split.thumbAlt": "Page {n} thumbnail",
    "list.split.noPages": "Page count unknown",
    "list.split.noSelection": "No pages selected",
    "list.split.allExcluded": "All pages excluded",
    "list.split.estimated": "est.",
    "list.split.rangeTitle": "Select pages by range, separated by commas; prefix ! to exclude; 30-40/2 sets a step; 70- goes to the last page",
    "log.title": "Log",
    "log.empty": "No log entries yet",
    "log.clear": "Clear log",
    "log.gallery.start": "Started: {title}",
    "log.gallery.retry": "Retrying: {title}",
    "log.gallery.pause": "Paused: {title}",
    "log.gallery.resume": "Resumed: {title}",
    "log.gallery.done": "Completed: {title}",
    "log.gallery.failed": "Failed: {title} ({reason})",
    "log.gallery.cancelled": "Cancelled: {title}",
    "log.page.start": "Page {page} started: {name}",
    "log.page.done": "Page {page} done: {name}",
    "log.page.failed": "Page {page}: {reason}",
    "log.page.retry": "Page {page} reconnecting ({current}/{max})",
    "log.page.timeout": "Page {page} timed out: {name}",
    "log.page.stuck": "Page {page} may be stuck: {name}",
    "log.quota": "Image quota / GP issue",
    "log.ipBanned": "IP temporarily banned",
    "log.suspended": "Account suspended",
    "log.network": "Network error: {reason}",
    "log.retry": "Retry: {reason}",
    "log.zip.start": "Generating Zip…",
    "log.zip.done": "Zip saved: {name}",
    "log.zip.failed": "Zip generation failed: {reason}",
    "viewer.title": "Image viewer",
    "viewer.page": "Page {n} / {total}",
    "viewer.prev": "Previous",
    "viewer.next": "Next",
    "viewer.close": "Close",
    "viewer.imageMode": "Image viewer: {mode} (click to switch to {next})",
    "viewer.imageModeShort.sprite": "Thumb",
    "viewer.imageModeShort.resample": "1280x",
    "viewer.imageModeShort.full": "Original",
    "viewer.hint": "←/→ flip pages · ↑/↓ previous/next manga · Esc to close",
    "viewer.loadingSwitch": "Loading…",
    "viewer.full.loading": "Loading original image…",
    "viewer.resample.loading": "Loading 1280x image…",
    "viewer.full.error": "Failed to load original image: {reason}",
    "viewer.resample.error": "Failed to load 1280x image: {reason}",
    "viewer.full.fallback": "Fell back to 1280x image",
    "viewer.full.error.network": "Network error",
    "viewer.full.error.timeout": "Request timed out",
    "viewer.full.error.quota": 'Original image quota exhausted: viewing originals consumes image limits, and your shared IP node shares its quota with other users, so it may be used up. Normal browsing on the site falls back to 1280x images automatically; switch to "1280x resized image" to keep viewing.',
    "viewer.full.error.forbidden": "Access denied",
    "viewer.full.error.parse": "Unable to parse image URL",
    "viewer.full.error.mime": "Not a valid image",
    "viewer.full.error.http": "HTTP {status}",
    "viewer.full.error.unknown": "Unknown error",
    "viewer.strip": "Page thumbnails",
    "viewer.empty": "No thumbnail available for this page",
    "viewer.pageLoading": "Loading page thumbnail…",
    "viewer.open": "View page {n}",
    "viewer.nextGallery": "Next gallery: {title}",
    "viewer.prevGallery": "Previous gallery: {title}",
    "viewer.nextGalleryLabel": "Next gallery",
    "viewer.prevGalleryLabel": "Previous gallery",
    "progress.heading": "Download progress",
    "progress.overall": "Current download progress",
    "progress.queueKey": "Current queue",
    "progress.resultKey": "Session results",
    "progress.metric.done": "Done",
    "progress.metric.failed": "Failed",
    "progress.metric.waiting": "Waiting",
    "progress.metric.speed": "Speed",
    "progress.metric.size": "Downloaded",
    "progress.forceSave": "Force save downloaded images",
    "progress.forceSaveToast": "Force save triggered",
    "progress.cancel": "Cancel download",
    "progress.cancelToast": "Download cancelled: {title}",
    "progress.pause": "Pause",
    "progress.resume": "Resume",
    "progress.pausedToast": "Download paused",
    "progress.resumedToast": "Download resumed",
    "progress.activity.downloading": "Downloading images…",
    "progress.activity.fetching": "Fetching gallery page links ({current}/{total})…",
    "progress.activity.generating": "Generating Zip file…",
    "progress.activity.saving": "Saving file…",
    "progress.activity.paused": "Paused — click Resume to continue",
    "progress.activity.done": "Download complete",
    "progress.activity.failed": "Download failed: {reason}",
    "progress.page.done": "Succeed!",
    "progress.page.downloading": "Downloading…",
    "progress.page.retrying": "Retrying ({current}/{max})…",
    "progress.page.failed": "Failed! ({reason})",
    "progress.page.waiting": "Waiting…",
    "progress.page.abort": "Force abort",
    "progress.page.abortedToast": "Aborted page {n}",
    "progress.page.moreBefore": "… {n} earlier pages",
    "progress.page.moreAfter": "… {n} more pages",
    "progress.result.done": "Completed",
    "progress.result.doneSummary": "{pages} pages · {size} · {time}",
    "progress.result.doneSummary.one": "1 page · {size} · {time}",
    "progress.result.failed": "Failed",
    "progress.result.failedSummary": "{failed} pages failed, {done} downloaded",
    "progress.result.failedSummary.one": "1 page failed, {done} downloaded",
    "progress.result.retryFailed": "Retry failed pages",
    "progress.result.redownload": "Download again",
    "progress.result.viewList": "View list",
    "progress.result.dismiss": "Close",
    "settings.tab.basic": "Basic",
    "settings.tab.advanced": "Advanced",
    "settings.notes": "Notes",
    "settings.savedToast": "Settings saved",
    "settings.dirty": "Unsaved",
    "settings.feedback": "Feedback",
    "settings.save": "Save",
    "settings.cancel": "Cancel",
    "settings.theme": "Theme",
    "settings.theme.auto": "System",
    "settings.theme.light": "Light",
    "settings.theme.dark": "Dark",
    "settings.language": "Language",
    "settings.language.auto": "Auto",
    "settings.builtin.title": "Built in (no toggle)",
    "settings.builtin.list": "Auto-retry failed images · Save downloaded images on cancel · Checksum verification · File & folder names always editable · Silent audio to avoid background freeze · Image limits & estimated cost always shown · Peak / limits / large-gallery warnings",
    "settings.template.note": "* Available templates: ",
    "settings.template.gid": "<code>{gid}</code> Gallery GID",
    "settings.template.gid.title": "You can find GID and token at the address bar like this: exhentai.org/g/[GID]/[Token]/",
    "settings.template.token": "<code>{token}</code> Gallery token",
    "settings.template.token.title": "Gallery token, found in the address bar like exhentai.org/g/[GID]/[Token]/",
    "settings.template.title": "<code>{title}</code> Gallery title",
    "settings.template.title.title": "English title or romanized title, usually the first line of the title.",
    "settings.template.subtitle": "<code>{subtitle}</code> Gallery subtitle",
    "settings.template.subtitle.title": "Original language title, usually the second line of the title.",
    "settings.template.category": "<code>{category}</code> Gallery category (uppercase, e.g. DOUJINSHI)",
    "settings.template.category.title": "Gallery category name, e.g. Doujinshi, Manga, Non-H, output in uppercase.",
    "settings.template.uploader": "<code>{uploader}</code> Uploader",
    "settings.template.uploader.title": "Can be found on the left side of the gallery page.",
    "s.viewer-image": "Image viewer",
    "s.viewer-image.sprite": "Thumbnail",
    "s.viewer-image.resample": "1280x resized image",
    "s.viewer-image.full": "Original image",
    "s.viewer-batch": "Prefetch {input} viewer image(s) ahead and behind (1–10)",
    "s.download-image": "Download image",
    "s.download-image.original": "Original image",
    "s.download-image.resample": "1280x resized image",
    "s.thread-count": "Download {input} images at the same time (≤ 5 is recommended)",
    "s.timeout": "Abort downloading current image after {input} second(s) (0 is never abort)",
    "s.speed-detect": "Abort downloading current image if speed is less than {min} KB/s in {expired} second(s)",
    "s.retry-count": "Skip current image after retried {input} time(s)",
    "s.number-images": "Add separator to image numbering {input}",
    "s.dir-name": `Set folder name as {input} (if you don't want to create folder, use "/") *`,
    "s.file-name": "Set Zip file name as {input} *",
    "s.compression-level": "Set compression level as {input} (0 ~ 9, 0 is only store)",
    "s.store-in-fs": "Use File System Access API to stream large Zip files",
    "s.store-in-fs.unsupported": "Only Chrome / Edge supports this feature",
    "n.compression": "Higher compression level can get smaller file without losing any data, but may take more time. If you have a decent CPU you can set it higher, and if you're using macOS set it to at least 1.",
    "n.storeInFs": "Requires Chrome / Edge. When enabled, you choose the save location before downloading starts and the Zip is streamed to disk, using less memory and allowing larger Zip files."
  };

  // src/i18n/ja.js
  var ja_default = {
    "alert.opera": "現在の Opera は E-Hentai ダウンローダーに対応していません。Opera 15 以降にアップグレードしてください。",
    "alert.ie": "現在のブラウザは E-Hentai ダウンローダーに対応していません。別のブラウザに切り替えてください。",
    "alert.greasemonkey": "現在の GreaseMonkey は E-Hentai ダウンローダーに対応していません。対応する最低バージョンは GreaseMonkey 3.2 beta 2 です。先にアップグレードしてください。",
    "alert.singleThread": "シングルスレッドダウンロードは利用できなくなりました。関連コードが古く、新機能の追加と保守が難しいためです。\n\n引き続き必要な場合は、最後に対応していたバージョン 1.17.4 に戻してください。\n\n入手先：\n- GitHub: https://github.com/ccloli/E-Hentai-Downloader/releases\n- GreasyFork: https://greasyfork.org/scripts/10379-e-hentai-downloader/versions（ログインして成人向けコンテンツを有効にする必要があります）\n- SleazyFork: https://sleazyfork.org/scripts/10379-e-hentai-downloader/versions",
    "alert.pagesRangeInvalid": "ページ範囲の形式が正しくありません。",
    "box.title": "E-Hentai ダウンローダー",
    "box.download": "アーカイブをダウンロード",
    "box.numberImages": "画像に番号を付ける",
    "box.range": "ページ範囲",
    "box.range.placeholder": "例: -10,!8,12,14-20,!15-17,30-40/2,50-60/3,70-",
    "box.range.title": "ページ範囲でダウンロードします。複数の範囲はカンマ (,) で区切ります&#13;! で始まる範囲は除外されます&#13;例：&#13;  -10：1〜10 ページをダウンロード&#13;  !8：8 ページを除外&#13;  12：12 ページをダウンロード&#13;  14-20：14〜20 ページをダウンロード&#13;  !15-17：15〜17 ページを除外&#13;  30-40/2：30-40 で 2 ページおきにダウンロード（30, 32, 34, 36, 38, 40）&#13;  50-60/3：50-60 で 3 ページおきにダウンロード（50, 53, 56, 59）&#13;  70-：70 ページから最終ページまでダウンロード&#13;範囲は記述順に適用され、除外範囲で選択済みページを外し、後続の正の範囲で再度追加できます&#13;例：&#13;  !10-20：10〜20 ページを除くすべてのページをダウンロード&#13;  1-10,!1-8/2,!4,5：1〜10 ページを選択し、1、3、5、7 と 4 を除外してから 5 を追加（結果は 2, 5, 6, 8, 9, 10）",
    "box.settings": "設定",
    "box.peakHint": "ピーク時間帯：現在はピーク時間帯です。90 日前のギャラリーの原画像をダウンロードすると GP を消費します",
    "box.ancientHint": "古いギャラリー：1 年前のギャラリーの原画像をダウンロードすると GP を消費します",
    "box.fileName": "ファイル名",
    "box.dirName": "フォルダー名",
    "box.cost": "推定コスト：",
    "box.cost.tooltip.extra": "……閲覧枠が不足している場合は {leastCost} Image Limits + {gp} GP を消費します。&#10;",
    "box.cost.tooltip": "2019 年 8 月以降、0.1 MB ごとに 1 ポイントの枠を消費します（0.1 MB 未満も 0.1 MB として計算）。&#10;ピーク時間帯に原画像をダウンロードすると GP を消費します。&#10;2023 年 7 月以降、アップロードから 1 年を超えたギャラリーの原画像をダウンロードすると GP を消費します。&#10;消費する GP は閲覧枠のリセットと同じです。&#10;画像ごとのサイズの合計はアーカイブ後のサイズより大きくなる場合があるため、推定 GP 消費は公式アーカイブダウンロードよりやや多めです。",
    "pause.pause": "一時停止",
    "pause.resume": "再開",
    "pause.force": "一時停止（ダウンロード中の画像は中断されます）",
    "pause.normal": "一時停止（ダウンロード中の画像は完了まで続行されます）",
    "progress.waiting": "待機中...",
    "progress.downloading": "ダウンロード中...",
    "progress.retrying": "再試行中 ({current}/{max}) ...",
    "progress.retryingPage": "再試行中 ({current}/{max})...",
    "progress.success": "成功！",
    "progress.verifying": "検証中...",
    "progress.failed.lowSpeed": "失敗！(速度が遅すぎる)",
    "progress.failed.empty": "失敗！(空のレスポンス)",
    "progress.failed.missingData": "失敗！(データ欠落)",
    "progress.failed.403": "失敗！(エラー 403)",
    "progress.failed.quota": "失敗！(枠/GP 不足)",
    "progress.failed.ipBanned": "失敗！(IP 禁止)",
    "progress.failed.suspended": "失敗！(アカウント停止)",
    "progress.failed.status": "失敗！(ステータス {status})",
    "progress.failed.mime": "失敗！(MIME エラー)",
    "progress.failed.checksumMismatch": "失敗！(チェックサム不一致)",
    "progress.failed.checksumError": "失敗！(チェックサムエラー)",
    "progress.failed.unknown": "失敗！(不明なエラー)",
    "progress.failed.network": "失敗！(ネットワークエラー)",
    "progress.failed.timeout": "失敗！(タイムアウト)",
    "progress.failed.aborted": "失敗！(ユーザーによる中止)",
    "progress.failed.fetchUrl": "リンクの取得に失敗",
    "progress.failed.response": "レスポンスエラー",
    "progress.autoPaused": "自動一時停止",
    "progress.forcePaused": "強制一時停止",
    "progress.abort": "強制中止",
    "status.total": "合計：{total} | ダウンロード中：{fetching} | 成功：{success} | 失敗：{failed}",
    "dialog.blobError": "Blob オブジェクトの生成中にエラーが発生しました。",
    "dialog.blobErrorConfirm": "Blob オブジェクトの生成中にエラーが発生しました。\n\nエラー名：{name}\nエラーメッセージ：{message}\n\n再試行しますか？",
    "dialog.downloadFinishedAt": "\nダウンロード完了時刻：{time}\n",
    "dialog.generatingZip": "\n\nZip ファイルを生成中...\n",
    "dialog.generatingBlob": "Blob オブジェクトを生成中...",
    "dialog.redownload": "ダウンロードが始まらない？ここをクリックして再ダウンロード",
    "dialog.zipArrayBufferError": "Zip を ArrayBuffer として生成中にエラーが発生しました。",
    "dialog.zipArrayBufferErrorConfirm": "Zip を ArrayBuffer として生成中にエラーが発生しました。再試行しますか？",
    "dialog.writingFile": "ファイルを書き込み中...",
    "dialog.zipSavedToFile": "\n\nZip を選択したファイルに保存しました。\n",
    "dialog.writeFileError": "ファイルの書き込み中にエラーが発生しました。\nエラー名：{name}\nエラーメッセージ：{message}\n\nブラウザのダウンロードに切り替えました。",
    "dialog.unknownError": "不明なエラー",
    "dialog.calculatingExtra": "追加データを計算中...",
    "dialog.preparingSaveLocation": "保存先を準備中...",
    "dialog.partialFailedConfirm": "一部の画像のダウンロードに失敗しました。再試行しますか？",
    "dialog.fetchImagesFailed": "\n画像の取得に失敗しました。\n失敗ページ：{pages}\n",
    "dialog.fetchImagesFailedConfirm": "画像の取得に失敗しました。しばらくしてから再度お試しください。\n\nダウンロード済みの画像を保存しますか？",
    "dialog.quotaExceeded": "画像閲覧枠を超えたか、ダウンロードに GP が必要です。\n",
    "dialog.quotaConfirm": "一時的に閲覧できる画像数の上限に達しました。\n枠が不足している、ピーク時間帯である、またはギャラリーのアップロードから時間が経過している場合、原画像のダウンロードには GP が必要ですが、現在の GP では枠を増やせません。\n\n閲覧枠を増やす方法：\n- 未ログインの場合はログインして枠を取得する。\n- Hentai@Home を実行し、得たポイントで枠を増やす。\n- 数時間待つと枠はゆっくり回復します（既定では毎分 3 ポイント）。\n- GP または Credits で枠をリセットする。\n\nGP を獲得する方法：\n- ギャラリーをアップロードし、アクセス数や公式アーカイブのダウンロードで GP を得る。\n- Hentai@Home を実行し、ヒットで GP を得る。\n- トレントをアップロードする。\n- コメントを書いて他のユーザーの投票で得る。\n- Credits や Hath と交換する、または寄付する。\n- 枠の回復やピーク時間帯の終了を待つ。\n\n今すぐ GP/Credits で枠をリセットしたり GP を交換したりする場合は「OK」を選び、開いたウィンドウで操作してください。枠の回復を待ってから続行する場合は「キャンセル」を選んでください。",
    "dialog.resetLimits": "枠をリセット",
    "dialog.continueDownload": "ダウンロードを続ける",
    "dialog.cancelDownload": "ダウンロードをキャンセル",
    "dialog.quotaCancelConfirm": "画像閲覧枠を超えました。ダウンロード済みの画像を保存しますか？",
    "dialog.ipBanned": "あなたの IP は一時的に禁止されています。\n",
    "dialog.ipBannedAlert": "あなたの IP は一時的に禁止されています。\n\n						ダウンロード設定が速すぎないか確認してください。すでに控えめな設定の場合は、パソコンがウイルスに感染していないか、他の人と IP を共有していないか確認してください。\n						IP を変更できる場合（プロキシなど）や解除後に続行する場合はそのまま再開し、キャンセルしてダウンロード済みの画像を保存することもできます。\n\n",
    "dialog.saveDownloadedConfirm": "ダウンロード済みの画像を保存しますか？",
    "dialog.suspendedConfirm": "あなたのアカウントは停止されています。\n\n						E-Hentai によりアカウントが停止されました。解除時期はフォーラムで確認できます。現在はユーザー関連のページにアクセスできず、原画像もダウンロードできません。\n						リサイズ画像はダウンロードできるため、リサイズ画像のダウンロードに切り替えますか？",
    "dialog.retrying": "失敗！再試行中... ",
    "dialog.failedPrefix": "失敗！\n{failMessage}",
    "dialog.fetchPagesFailed": "ギャラリーページのリンク取得に失敗しました。しばらくしてから再度お試しください。",
    "dialog.parsePagesFailed": "レスポンスからページリンクを解析できませんでした。",
    "dialog.succeed": "成功！",
    "dialog.wrongPages": "\n{pages} ページは存在しないため無視されます。\n",
    "dialog.noMatchingPages": "指定したページ範囲に一致するページがないため、ダウンロードを停止しました。",
    "dialog.fetchingFromMpv": "MPV からギャラリーページのリンクを取得中...",
    "dialog.mpvAvailable": "MPV を利用できます。MPV から全ページを取得します。\n",
    "dialog.mpvLink": "ページリンクは MPV アドレスです\n",
    "dialog.fetchingPages": "\nギャラリーページのリンクを取得中 ({current}/{total}) ... ",
    "dialog.startDownloadingAt": "ダウンロード開始時刻：{time}\n",
    "dialog.largeGalleryConfirm": "このアーカイブはサイズが大きいため（原画像換算）、別の方法でダウンロードすることをおすすめします。\n\nブラウザで許可されるおおよその上限：Chrome 56 以前 500MB | Chrome 57+ 2 GB | Firefox 約 800 MB（メモリによる）\n\nZIP 生成時にはアーカイブサイズの約 2 倍のメモリを使用する可能性があるため、システムの空きメモリにも注意してください。\n\n* 続行すると、メモリ不足時に「Failed - No File」や「メモリ不足」が発生して保存できない場合があります。\n\n* Chrome / Edge をお使いの場合は、設定で「File System Access API で大きな Zip をストリーミング保存」を有効にできます。\n\n* ページ範囲を設定して分割ダウンロードすることもできます。すでにページ範囲を有効にしている場合はこのメッセージを無視してください。\n\nこのままダウンロードを続けますか？",
    "dialog.runningConfirm": "E-Hentai ダウンローダーが実行中です。現在のタスクを停止して新しいダウンロードを開始しますか？",
    "dialog.torrentConfirm": "このギャラリーには {count} 個のトレントが利用可能です。トレントでのダウンロードは安定していて管理しやすく、画像枠を消費せず、追加コンテンツが得られることもあります。\n\nE-Hentai ダウンローダーで続ける場合は「OK」、トレントを直接使う場合は「キャンセル」を選んでください。\n（この通知は設定でオフにできます）",
    "dialog.notLoggedInConfirm": "E-Hentai フォーラムにログインしていないため、原画像をダウンロードできません。\nすでにログインしている場合は、一度ログアウトしてから再度ログインしてください。\nリサイズ画像で続行しますか？",
    "dialog.ancientConfirm": "このギャラリーはアップロードからかなり時間が経っているため、原画像のダウンロードは閲覧枠ではなく GP を消費します。\nリサイズ画像に変更するか、スクリプトの設定でこの通知をオフにできます。\n\nこのまま原画像でダウンロードしますか？",
    "dialog.peakConfirm": "現在はピーク時間帯のため、原画像のダウンロードは閲覧枠ではなく GP を消費します。\nリサイズ画像に変更するか、スクリプトの設定でこの通知をオフにできます。\n\nこのまま原画像でダウンロードしますか？",
    "dialog.limitsConfirm": "画像枠を使い切ったか、使い切りそうになっています。枠を超えた分は GP を消費し、GP も尽きると Credits を消費します。\n使用済み + 推定 = {cur} + {cost} = {final} > {total}\n\nこのままダウンロードを続けますか？",
    "dialog.patchFailed": "GM_xhr のパッチに失敗しました。反映するにはページを強制再読み込みする必要がある場合があります。",
    "dialog.revertPatchFailed": "GM_xhr パッチの元に戻す処理に失敗しました。反映するにはページを強制再読み込みする必要がある場合があります。",
    "dialog.close": "閉じる",
    "dialog.forceDownloadTips.before": "エラーでスクリプトが続行できなくなった場合は、",
    "dialog.forceDownloadTips.link": "ここ",
    "dialog.forceDownloadTips.after": "をクリックして、ダウンロード済みの画像を強制保存できます。",
    "dialog.forceDownloadTips.linkTitle": "強制保存しても現在のダウンロードタスクは中止されません。",
    "dialog.closeTips.title": "E-Hentai ダウンローダーがまだ実行中です。ダウンロードが完了するまでこのタブを閉じないでください。",
    "dialog.closeTips.detail": "スクリプトがエラーで続行できなくなった場合は、プログレスボックスにマウスを合わせると、離れる前にダウンロード済みの画像を強制保存できます。",
    "dialog.beforeUnload": "E-Hentai ダウンローダーがまだ実行中です。ダウンロードが完了するまでこのタブを閉じないでください。",
    "info.page": "\n\nページ {index}：{url}\n画像 {index}：{name}",
    "info.downloadedAt": "\n\nダウンロード日時：{time}\n\nE-Hentai / ExHentai Ultimate により生成。https://github.com/yuxic9894/e-hentai-exhentai-ultimate（ccloli/E-Hentai-Downloader ベース）",
    "info.category": "カテゴリ：",
    "info.uploader": "アップロード者：",
    "info.rating": "評価：",
    "info.tags": "タグ：\n",
    "info.uploaderComment": "アップロード者のコメント：\n",
    "panel.title": "E-Hentai / ExHentai Ultimate",
    "panel.minimize": "右下に最小化",
    "panel.expand": "パネルを拡大",
    "panel.restore": "パネルを元に戻す",
    "tab.current": "現在のギャラリー",
    "tab.listing": "このページのギャラリー",
    "tab.list": "ダウンロードリスト",
    "tab.settings": "設定",
    "account.toggle": "アカウント状態",
    "account.quotaLabel": "画像枠",
    "account.quotaValue": "{cur}/{total}（利用可能 {available}）",
    "account.quota.ip": "IP 単位で計算（数値は非表示）",
    "account.quota.loading": "読み込み中…",
    "account.quota.empty": "—",
    "account.ip": "IP 状態",
    "account.ip.normal": "正常",
    "account.ip.banned": "制限中（IP が一時的に禁止）",
    "account.ip.bannedRemaining": "制限中 · 残り {time}",
    "account.ip.restricted": "制限中（1280x）",
    "account.ip.suspended": "アカウント停止",
    "account.ip.loading": "読み込み中",
    "account.ip.unknown": "不明",
    "account.ip.fetchFailed": "取得失敗",
    "account.fetchFailed": "取得失敗",
    "account.fetchFailedCache": "取得失敗 · キャッシュを表示（{time}）",
    "account.updated": "{time} に更新",
    "account.updated.never": "未更新",
    "account.refresh": "画像枠と IP 状態を更新",
    "account.duration.hm": "{hours} 時間 {minutes} 分",
    "account.duration.h": "{hours} 時間",
    "account.duration.m": "{minutes} 分",
    "account.duration.s": "{seconds} 秒",
    "launcher.label": "EH ダウンローダー",
    "launcher.open": "E-Hentai ダウンローダーを開く",
    "launcher.aria": "E-Hentai ダウンローダー、{meta}",
    "launcher.active": "ダウンロード中 {percent}%",
    "launcher.paused": "一時停止中 {percent}%",
    "launcher.queued": "キュー {n}",
    "launcher.failed": "失敗 {n}",
    "gallery.cost": "推定コスト: {cost}",
    "gallery.quotaShort": "推定コスト: {cost}",
    "cost.gp": "{leastCost} Image Limits + {gp} GP",
    "cost.gp.title": "推定コスト：{leastCost} Image Limits（画像閲覧枠）+ {gp} GP（Gallery Points、原画像のダウンロードに必要）",
    "gallery.peak": "ピーク時間帯",
    "gallery.cost.title": "推定コスト：2019 年 8 月以降、0.1 MB ごとに 1 ポイントの枠を消費します。ピーク時間帯や古いギャラリーの原画像ダウンロードでは GP を消費します。",
    "gallery.addToList": "リストに追加",
    "gallery.inList": "リストに追加済み",
    "gallery.viewList": "ダウンロードリストを表示",
    "gallery.start": "アーカイブをダウンロード",
    "gallery.addedToast": "リストに追加しました：{title}",
    "gallery.inListToast": "すでにリストにあります：{title}",
    "gallery.startedToast": "ダウンロードを開始しました：{title}",
    "gallery.busyToast": "現在ダウンロードタスクが実行中です。一時停止するか完了を待ってください",
    "gallery.range": "ページ範囲",
    "gallery.range.placeholder": "例: -10,!8,12,14-20,70-",
    "gallery.range.title": "ページ範囲でダウンロードします。複数の範囲はカンマで区切ります。! で始まると除外、30-40/2 はステップ、70- は最終ページまでを表します",
    "gallery.statusInList": "リストに追加済み · {status}",
    "gallery.notGallery": "現在のページに追加できるギャラリーがありません",
    "gallery.notGalleryDesc": "ギャラリーページまたはリストページを開くか、ダウンロードリストに切り替えてキューを確認してください。",
    "gallery.peak.note": "現在はピーク時間帯です。90 日前のギャラリーの原画像をダウンロードすると GP を消費します",
    "gallery.ancient.note": "古いギャラリー：1 年前のギャラリーの原画像をダウンロードすると GP を消費します",
    "gallery.torrent.note": "このギャラリーには {count} 個のトレントが利用可能です。トレントでのダウンロードは画像枠を消費しません",
    "gallery.notLoggedIn.note": "E-Hentai フォーラムにログインしていないため原画像をダウンロードできません。リサイズ画像をダウンロードします",
    "gallery.large.note": "このアーカイブはサイズが大きいため（約 {size}）、Zip の生成に多くのメモリを使用する可能性があります。設定で File System Access API のストリーミング保存を有効にできます",
    "gallery.large.batchNote": "このギャラリーは大きいです（約 {size}、{pages} ページ）。1 つの Zip の安全なしきい値（約 {limit}）を超える場合は、自動的に複数の Zip に分割して生成・保存するため、手動で分割する必要はありません。",
    "gallery.limits.note": "画像枠が不足する可能性があります：使用済み {cur} + 推定 {cost} = {final} > 合計 {total}",
    "gallery.suspended.note": "アカウントが停止されているため原画像をダウンロードできません",
    "gallery.ipBanned.note": "IP が一時的に禁止されています",
    "listing.heading": "このページのギャラリー",
    "listing.detected": "{n} 件のギャラリーを検出 · {added} 件追加済み",
    "listing.detected.one": "1 件のギャラリーを検出 · {added} 件追加済み",
    "listing.addAll": "このページをすべて追加",
    "listing.addAllDone": "このページはすべて追加済み",
    "listing.addAllInline": "このページをすべて追加 ({n})",
    "listing.addAllInlineDone": "このページはすべて追加済み",
    "listing.addAllToast": "{n} 件のギャラリーをダウンロードリストに追加しました",
    "listing.addAllToast.one": "1 件のギャラリーをダウンロードリストに追加しました",
    "listing.addOne": "リストに追加",
    "listing.added": "リストに追加済み",
    "listing.removeOne": "リストから削除",
    "listing.pages": "{n} ページ",
    "listing.pages.one": "1 ページ",
    "meta.filtered": "絞り込み {selected} ページ",
    "list.heading": "ダウンロードリスト",
    "list.summary": "{count} 件のギャラリー · 合計 {pages} ページ",
    "list.summary.one": "1 件のギャラリー · 合計 1 ページ",
    "list.summary.g1": "1 件のギャラリー · 合計 {pages} ページ",
    "list.summary.p1": "{count} 件のギャラリー · 合計 1 ページ",
    "list.startAll": "すべて開始",
    "list.pauseAll": "すべて一時停止",
    "list.resumeAll": "すべて再開",
    "list.clearDone": "完了をクリア ({n})",
    "list.clearAll": "リストを空にする",
    "list.clearAllConfirm": "空にしますか？",
    "list.empty.title": "リストはまだ空です",
    "list.empty.desc": "ギャラリーページやリストページで「＋」をクリックしてギャラリーを追加すると、順番にダウンロードされます。",
    "list.empty.action": "このページをすべて追加",
    "list.empty.actionGallery": "現在のギャラリーをダウンロード",
    "list.status.queued": "待機中",
    "list.status.downloading": "ダウンロード中 {percent}%",
    "list.status.paused": "一時停止中 {percent}%",
    "list.status.done": "完了",
    "list.status.failed": "失敗",
    "list.detail.progress": "{done}/{total} ページ · {speed}",
    "list.detail.paused": "{done}/{total} ページ · 一時停止中",
    "list.detail.queued": "{pages} ページ · 開始待ち",
    "list.detail.filtered": "絞り込み {selected} ページ",
    "list.detail.queued.one": "1 ページ · 開始待ち",
    "list.detail.done": "{size} · {time}",
    "list.detail.failed": "{error} · {done}/{total} ページをダウンロード済み",
    "list.detail.expand": "詳細を展開",
    "list.detail.collapse": "詳細を折りたたむ",
    "list.error.network": "ネットワークエラー",
    "list.error.partial": "{n} ページ失敗",
    "list.error.partial.one": "1 ページ失敗",
    "list.error.cancelled": "キャンセル済み",
    "list.action.start": "開始",
    "list.action.pause": "一時停止",
    "list.action.resume": "再開",
    "list.action.retry": "再試行",
    "list.action.remove": "削除",
    "list.action.cancel": "ダウンロードをキャンセル",
    "list.removedToast": "削除しました：{title}",
    "list.clearedDoneToast": "完了した {n} 件をクリアしました",
    "list.clearedDoneToast.one": "完了した 1 件をクリアしました",
    "list.clearedAllToast": "ダウンロードリストを空にしました",
    "list.startedToast": "ダウンロードを開始しました：{title}",
    "list.pausedToast": "一時停止しました：{title}",
    "list.resumedToast": "再開しました：{title}",
    "list.restartedToast": "最初からダウンロードをやり直しました（再開ではありません）：{title}",
    "list.retryToast": "再試行中：{title}",
    "list.busyToast": "現在ダウンロードタスクが実行中です",
    "list.activeCannotRemove": "ダウンロード中です。先に一時停止またはキャンセルしてください",
    "list.pausedBanner": "キューは一時停止中です。「すべて再開」をクリックして再開してください",
    "list.limitToast": "ダウンロードリストの上限に達しました（{max} 件）",
    "list.cost": "推定コスト: {cost}",
    "list.output": "出力：{name}",
    "list.split": "分割表示",
    "list.split.close": "分割表示を終了",
    "list.split.pages": "画像一覧",
    "list.split.loading": "ギャラリーページを読み込み中…",
    "list.split.failed": "ギャラリーページを読み込めません：{reason}",
    "list.split.retry": "再試行",
    "list.split.empty": "表示できる画像がありません",
    "list.split.selected": "{selected}/{total} ページ選択中",
    "list.split.more": "さらに表示（残り {n} ページ）",
    "list.split.rangeApply": "適用",
    "list.split.rangeInvalid": "ページ範囲の形式が正しくありません",
    "list.split.page": "{n} ページ",
    "list.split.excluded": "除外済み",
    "list.split.hint": "ダウンロードする画像にチェックを入れるか、ページ範囲を入力してください",
    "list.split.thumbAlt": "{n} ページのサムネイル",
    "list.split.noPages": "ページ数不明",
    "list.split.noSelection": "画像が選択されていません",
    "list.split.allExcluded": "すべての画像が除外されています",
    "list.split.estimated": "推定",
    "list.split.rangeTitle": "ページ範囲で画像を選択します。複数の範囲はカンマで区切ります。! で始まると除外、30-40/2 はステップ、70- は最終ページまでを表します",
    "log.title": "ログ",
    "log.empty": "ログはありません",
    "log.clear": "ログをクリア",
    "log.gallery.start": "ダウンロード開始：{title}",
    "log.gallery.retry": "ダウンロード再試行：{title}",
    "log.gallery.pause": "一時停止しました：{title}",
    "log.gallery.resume": "ダウンロードを再開：{title}",
    "log.gallery.done": "ダウンロード完了：{title}",
    "log.gallery.failed": "ダウンロード失敗：{title}（{reason}）",
    "log.gallery.cancelled": "キャンセルしました：{title}",
    "log.page.start": "{page} ページ開始：{name}",
    "log.page.done": "{page} ページ完了：{name}",
    "log.page.failed": "{page} ページ：{reason}",
    "log.page.retry": "{page} ページ再接続中（{current}/{max} 回目）",
    "log.page.timeout": "{page} ページがタイムアウト：{name}",
    "log.page.stuck": "{page} ページが停滞している可能性があります：{name}",
    "log.quota": "画像枠 / GP 不足",
    "log.ipBanned": "IP が一時的に禁止されています",
    "log.suspended": "アカウント停止",
    "log.network": "ネットワークエラー：{reason}",
    "log.retry": "再試行：{reason}",
    "log.zip.start": "Zip を生成中…",
    "log.zip.done": "Zip を保存しました：{name}",
    "log.zip.failed": "Zip の生成に失敗：{reason}",
    "viewer.title": "画像ビューア",
    "viewer.page": "{n} / {total} ページ",
    "viewer.prev": "前のページ",
    "viewer.next": "次のページ",
    "viewer.close": "閉じる",
    "viewer.imageMode": "画像ビューア：{mode}（クリックで{next}に切り替え）",
    "viewer.imageModeShort.sprite": "サムネイル",
    "viewer.imageModeShort.resample": "1280x",
    "viewer.imageModeShort.full": "原画像",
    "viewer.hint": "←/→ ページ送り · ↑/↓ 前後の漫画 · Esc で閉じる",
    "viewer.loadingSwitch": "読み込み中…",
    "viewer.full.loading": "原画像を読み込み中…",
    "viewer.resample.loading": "1280x リサイズ画像を読み込み中…",
    "viewer.full.error": "原画像の読み込みに失敗：{reason}",
    "viewer.resample.error": "リサイズ画像の読み込みに失敗：{reason}",
    "viewer.full.fallback": "リサイズ画像にフォールバックしました",
    "viewer.full.error.network": "ネットワークエラー",
    "viewer.full.error.timeout": "リクエストタイムアウト",
    "viewer.full.error.quota": "原画像の枠が不足：原画像の閲覧は画像枠を消費します。共有 IP ノードを使用しているため、枠は同じノードのユーザーと共有されており、使い切っている可能性があります。サイトの通常閲覧は自動的に 1280x リサイズ画像に切り替わるため、「1280x リサイズ画像」に切り替えて閲覧を続けられます。",
    "viewer.full.error.forbidden": "アクセスが拒否されました",
    "viewer.full.error.parse": "画像アドレスを解析できません",
    "viewer.full.error.mime": "有効な画像ではありません",
    "viewer.full.error.http": "HTTP {status}",
    "viewer.full.error.unknown": "不明なエラー",
    "viewer.strip": "ページのサムネイル",
    "viewer.empty": "このページに表示できるサムネイルがありません",
    "viewer.pageLoading": "このページのサムネイルを読み込み中…",
    "viewer.open": "{n} ページを表示",
    "viewer.nextGallery": "次のギャラリー：{title}",
    "viewer.prevGallery": "前のギャラリー：{title}",
    "viewer.nextGalleryLabel": "次のギャラリー",
    "viewer.prevGalleryLabel": "前のギャラリー",
    "progress.heading": "ダウンロード進捗",
    "progress.overall": "今回のダウンロード進捗",
    "progress.queueKey": "現在のキュー",
    "progress.resultKey": "今回の結果",
    "progress.metric.done": "成功",
    "progress.metric.failed": "失敗",
    "progress.metric.waiting": "待機中",
    "progress.metric.speed": "速度",
    "progress.metric.size": "ダウンロード済み",
    "progress.forceSave": "ダウンロード済み画像を強制保存",
    "progress.forceSaveToast": "強制保存を実行しました",
    "progress.cancel": "ダウンロードをキャンセル",
    "progress.cancelToast": "ダウンロードをキャンセルしました：{title}",
    "progress.pause": "一時停止",
    "progress.resume": "再開",
    "progress.pausedToast": "ダウンロードを一時停止しました",
    "progress.resumedToast": "ダウンロードを再開しました",
    "progress.activity.downloading": "画像をダウンロード中…",
    "progress.activity.fetching": "ギャラリーページのリンクを取得中 ({current}/{total})…",
    "progress.activity.generating": "Zip ファイルを生成中…",
    "progress.activity.saving": "ファイルを保存中…",
    "progress.activity.paused": "一時停止中です。「再開」をクリックして続行してください",
    "progress.activity.done": "ダウンロード完了",
    "progress.activity.failed": "ダウンロード失敗：{reason}",
    "progress.page.done": "成功！",
    "progress.page.downloading": "ダウンロード中…",
    "progress.page.retrying": "再試行中 ({current}/{max})…",
    "progress.page.failed": "失敗！({reason})",
    "progress.page.waiting": "待機中…",
    "progress.page.abort": "強制中止",
    "progress.page.abortedToast": "{n} ページを強制中止しました",
    "progress.page.moreBefore": "… 前にあと {n} ページ",
    "progress.page.moreAfter": "… 後ろにあと {n} ページ",
    "progress.result.done": "完了",
    "progress.result.doneSummary": "{pages} ページ · {size} · 所要時間 {time}",
    "progress.result.doneSummary.one": "1 ページ · {size} · 所要時間 {time}",
    "progress.result.failed": "失敗",
    "progress.result.failedSummary": "{failed} ページ失敗、{done} ページをダウンロード済み",
    "progress.result.failedSummary.one": "1 ページ失敗、{done} ページをダウンロード済み",
    "progress.result.retryFailed": "失敗ページを再試行",
    "progress.result.redownload": "再ダウンロード",
    "progress.result.viewList": "リストを表示",
    "progress.result.dismiss": "閉じる",
    "settings.tab.basic": "基本",
    "settings.tab.advanced": "詳細",
    "settings.notes": "説明",
    "settings.savedToast": "設定を保存しました",
    "settings.dirty": "未保存",
    "settings.feedback": "フィードバック",
    "settings.save": "保存",
    "settings.cancel": "キャンセル",
    "settings.theme": "テーマ",
    "settings.theme.auto": "システム",
    "settings.theme.light": "ライト",
    "settings.theme.dark": "ダーク",
    "settings.language": "表示言語",
    "settings.language.auto": "自動",
    "settings.builtin.title": "組み込み（設定不要）",
    "settings.builtin.list": "失敗画像の自動再試行 · キャンセル時のダウンロード済み画像の自動保存 · チェックサム検証 · ファイル名とフォルダー名は常に編集可能 · 無音オーディオでバックグラウンド凍結を防止 · 画像枠と推定コストを常に表示 · ピーク/枠/大型ギャラリーの通知",
    "settings.template.note": "* 利用可能なテンプレート： ",
    "settings.template.gid": "<code>{gid}</code> ギャラリー GID",
    "settings.template.gid.title": "アドレスバーで確認できます。例：exhentai.org/g/[GID]/[Token]/",
    "settings.template.token": "<code>{token}</code> ギャラリー token",
    "settings.template.token.title": "ギャラリー token。アドレスバーで確認できます。例：exhentai.org/g/[GID]/[Token]/",
    "settings.template.title": "<code>{title}</code> ギャラリータイトル",
    "settings.template.title.title": "英語タイトルまたはラテン文字転写。通常はタイトルの 1 行目です。",
    "settings.template.subtitle": "<code>{subtitle}</code> ギャラリーサブタイトル",
    "settings.template.subtitle.title": "原文言語のタイトル。通常はタイトルの 2 行目です。",
    "settings.template.category": "<code>{category}</code> ギャラリーカテゴリ（大文字で出力、例：DOUJINSHI）",
    "settings.template.category.title": "ギャラリーのカテゴリ名。例：Doujinshi、Manga、Non-H。大文字で出力されます。",
    "settings.template.uploader": "<code>{uploader}</code> アップロード者",
    "settings.template.uploader.title": "ギャラリーページの左側で確認できます。",
    "s.viewer-image": "画像ビューア",
    "s.viewer-image.sprite": "サムネイル",
    "s.viewer-image.resample": "1280x リサイズ画像",
    "s.viewer-image.full": "原画像",
    "s.viewer-batch": "ビューアの前後で {input} 枚の画像を先読み（1–10）",
    "s.download-image": "ダウンロードする画像",
    "s.download-image.original": "原画像",
    "s.download-image.resample": "1280x リサイズ画像",
    "s.thread-count": "同時に {input} 枚の画像をダウンロード（5 枚以下を推奨）",
    "s.timeout": "現在の画像のダウンロードが {input} 秒を超えたら中止（0 は中止しない）",
    "s.speed-detect": "速度が {expired} 秒間 {min} KB/s を下回ったら現在の画像を中止",
    "s.retry-count": "{input} 回再試行したら現在の画像をスキップ",
    "s.number-images": "画像番号に区切り文字 {input} を追加",
    "s.dir-name": 'フォルダー名を {input} に設定（フォルダーを作成しない場合は "/" を入力）*',
    "s.file-name": "Zip ファイル名を {input} に設定 *",
    "s.compression-level": "圧縮レベルを {input} に設定（0〜9、0 は無圧縮）",
    "s.store-in-fs": "File System Access API で大きな Zip をストリーミング保存",
    "s.store-in-fs.unsupported": "この機能は Chrome / Edge のみ対応しています",
    "n.compression": "圧縮レベルを高くするとデータを失わずにファイルを小さくできますが、時間がかかります。CPU 性能が高い場合は高めに設定でき、macOS では少なくとも 1 を推奨します。",
    "n.storeInFs": "Chrome / Edge が必要です。有効にするとダウンロード開始前に保存先を選択し、Zip をストリーミングで書き込むためメモリ使用量が減り、より大きな Zip を保存できます。"
  };

  // src/i18n/ko.js
  var ko_default = {
    "alert.opera": "현재 Opera는 E-Hentai 다운로더를 지원하지 않습니다. Opera 15 이상으로 업그레이드하세요.",
    "alert.ie": "현재 브라우저는 E-Hentai 다운로더를 지원하지 않습니다. 다른 브라우저로 전환하세요.",
    "alert.greasemonkey": "현재 GreaseMonkey는 E-Hentai 다운로더를 지원하지 않습니다. 최소 지원 버전은 GreaseMonkey 3.2 beta 2이므로 먼저 업그레이드하세요.",
    "alert.singleThread": "싱글 스레드 다운로드는 더 이상 사용할 수 없습니다. 관련 코드가 오래되어 새 기능을 추가하고 유지보수하기 어렵기 때문입니다.\n\n여전히 필요하다면 마지막으로 지원된 버전 1.17.4로 되돌리세요.\n\n다운로드 주소:\n- GitHub: https://github.com/ccloli/E-Hentai-Downloader/releases\n- GreasyFork: https://greasyfork.org/scripts/10379-e-hentai-downloader/versions (로그인 후 성인 콘텐츠를 활성화해야 합니다)\n- SleazyFork: https://sleazyfork.org/scripts/10379-e-hentai-downloader/versions",
    "alert.pagesRangeInvalid": "페이지 범위 형식이 올바르지 않습니다.",
    "box.title": "E-Hentai 다운로더",
    "box.download": "압축 파일 다운로드",
    "box.numberImages": "이미지 번호 매기기",
    "box.range": "페이지 범위",
    "box.range.placeholder": "예: -10,!8,12,14-20,!15-17,30-40/2,50-60/3,70-",
    "box.range.title": "페이지 범위로 다운로드합니다. 여러 범위는 쉼표 (,)로 구분합니다&#13;!로 시작하면 해당 범위를 제외합니다&#13;예시:&#13;  -10: 1~10 페이지 다운로드&#13;  !8: 8 페이지 제외&#13;  12: 12 페이지 다운로드&#13;  14-20: 14~20 페이지 다운로드&#13;  !15-17: 15~17 페이지 제외&#13;  30-40/2: 30-40에서 2페이지 간격으로 다운로드 (30, 32, 34, 36, 38, 40)&#13;  50-60/3: 50-60에서 3페이지 간격으로 다운로드 (50, 53, 56, 59)&#13;  70-: 70 페이지부터 마지막 페이지까지 다운로드&#13;범위는 적은 순서대로 적용되며, 제외 범위로 선택된 페이지를 뺀 뒤 뒤의 양수 범위로 다시 추가할 수 있습니다&#13;예시:&#13;  !10-20: 10~20 페이지를 제외한 모든 페이지 다운로드&#13;  1-10,!1-8/2,!4,5: 1~10 페이지를 선택하고 1, 3, 5, 7과 4를 제외한 뒤 5를 다시 추가 (결과는 2, 5, 6, 8, 9, 10)",
    "box.settings": "설정",
    "box.peakHint": "피크 시간대: 현재 피크 시간대입니다. 90일 전 갤러리의 원본 이미지를 다운로드하면 GP가 소모됩니다",
    "box.ancientHint": "오래된 갤러리: 1년 전 갤러리의 원본 이미지를 다운로드하면 GP가 소모됩니다",
    "box.fileName": "파일 이름",
    "box.dirName": "폴더 이름",
    "box.cost": "예상 비용: ",
    "box.cost.tooltip.extra": "……조회 한도가 부족하면 {leastCost} Image Limits + {gp} GP가 소모됩니다.&#10;",
    "box.cost.tooltip": "2019년 8월부터 0.1 MB마다 1포인트의 한도를 소모하며, 0.1 MB 미만도 0.1 MB로 계산합니다.&#10;피크 시간대에 원본 이미지를 다운로드하면 GP가 소모됩니다.&#10;2023년 7월부터 업로드 후 1년이 지난 갤러리의 원본 이미지를 다운로드하면 GP가 소모됩니다.&#10;소모되는 GP는 조회 한도 초기화와 같습니다.&#10;이미지별 크기의 합이 압축 후 크기보다 클 수 있어 예상 GP 소모는 공식 아카이브 다운로드보다 약간 높습니다.",
    "pause.pause": "일시정지",
    "pause.resume": "계속",
    "pause.force": "일시정지 (다운로드 중인 이미지는 중단됩니다)",
    "pause.normal": "일시정지 (다운로드 중인 이미지는 계속 완료됩니다)",
    "progress.waiting": "대기 중...",
    "progress.downloading": "다운로드 중...",
    "progress.retrying": "재시도 중 ({current}/{max}) ...",
    "progress.retryingPage": "재시도 중 ({current}/{max})...",
    "progress.success": "성공!",
    "progress.verifying": "검증 중...",
    "progress.failed.lowSpeed": "실패! (속도 저하)",
    "progress.failed.empty": "실패! (빈 응답)",
    "progress.failed.missingData": "실패! (데이터 누락)",
    "progress.failed.403": "실패! (오류 403)",
    "progress.failed.quota": "실패! (한도/GP 부족)",
    "progress.failed.ipBanned": "실패! (IP 차단)",
    "progress.failed.suspended": "실패! (계정 정지)",
    "progress.failed.status": "실패! (상태 {status})",
    "progress.failed.mime": "실패! (MIME 오류)",
    "progress.failed.checksumMismatch": "실패! (체크섬 불일치)",
    "progress.failed.checksumError": "실패! (체크섬 오류)",
    "progress.failed.unknown": "실패! (알 수 없는 오류)",
    "progress.failed.network": "실패! (네트워크 오류)",
    "progress.failed.timeout": "실패! (시간 초과)",
    "progress.failed.aborted": "실패! (사용자 중단)",
    "progress.failed.fetchUrl": "링크 가져오기 실패",
    "progress.failed.response": "응답 오류",
    "progress.autoPaused": "자동 일시정지",
    "progress.forcePaused": "강제 일시정지",
    "progress.abort": "강제 중단",
    "status.total": "총계: {total} | 다운로드 중: {fetching} | 성공: {success} | 실패: {failed}",
    "dialog.blobError": "Blob 객체를 생성하는 중 오류가 발생했습니다.",
    "dialog.blobErrorConfirm": "Blob 객체를 생성하는 중 오류가 발생했습니다.\n\n오류 이름: {name}\n오류 메시지: {message}\n\n다시 시도할까요?",
    "dialog.downloadFinishedAt": "\n다운로드 완료 시간: {time}\n",
    "dialog.generatingZip": "\n\nZip 파일 생성 중...\n",
    "dialog.generatingBlob": "Blob 객체 생성 중...",
    "dialog.redownload": "다운로드가 시작되지 않았나요? 여기를 클릭해 다시 다운로드",
    "dialog.zipArrayBufferError": "Zip을 ArrayBuffer로 생성하는 중 오류가 발생했습니다.",
    "dialog.zipArrayBufferErrorConfirm": "Zip을 ArrayBuffer로 생성하는 중 오류가 발생했습니다. 다시 시도할까요?",
    "dialog.writingFile": "파일 쓰는 중...",
    "dialog.zipSavedToFile": "\n\nZip이 선택한 파일에 저장되었습니다.\n",
    "dialog.writeFileError": "파일을 쓰는 중 오류가 발생했습니다.\n오류 이름: {name}\n오류 메시지: {message}\n\n브라우저 다운로드로 전환했습니다.",
    "dialog.unknownError": "알 수 없는 오류",
    "dialog.calculatingExtra": "추가 데이터 계산 중...",
    "dialog.preparingSaveLocation": "저장 위치 준비 중...",
    "dialog.partialFailedConfirm": "일부 이미지 다운로드에 실패했습니다. 다시 시도할까요?",
    "dialog.fetchImagesFailed": "\n이미지 가져오기 실패.\n실패 페이지: {pages}\n",
    "dialog.fetchImagesFailedConfirm": "이미지 가져오기에 실패했습니다. 잠시 후 다시 시도하세요.\n\n다운로드된 이미지를 저장할까요?",
    "dialog.quotaExceeded": "이미지 조회 한도를 초과했거나 다운로드에 GP가 필요합니다.\n",
    "dialog.quotaConfirm": '일시적으로 조회할 수 있는 이미지 수 상한에 도달했습니다.\n한도가 부족하거나 피크 시간대이거나 갤러리가 업로드된 지 오래된 경우 원본 이미지 다운로드에 GP가 필요하지만, 현재 GP가 부족해 한도를 늘릴 수 없습니다.\n\n조회 한도를 늘리는 방법:\n- 로그인하지 않았다면 로그인하여 한도를 받으세요.\n- Hentai@Home을 실행해 얻은 포인트로 한도를 늘리세요.\n- 몇 시간 기다리면 한도가 천천히 회복됩니다 (기본 분당 3포인트).\n- GP 또는 Credits로 한도를 초기화하세요.\n\nGP를 얻는 방법:\n- 갤러리를 업로드하고 방문 수와 공식 아카이브 다운로드로 GP를 얻으세요.\n- Hentai@Home을 실행해 히트로 GP를 얻으세요.\n- 토렌트를 업로드하세요.\n- 댓글을 작성하고 다른 사람의 투표로 얻으세요.\n- Credits, Hath로 교환하거나 기부하세요.\n- 한도 회복이나 피크 시간대 종료를 기다리세요.\n\n지금 바로 GP/Credits로 한도를 초기화하거나 GP를 교환하려면 "확인"을 선택하고 열린 창에서 작업하세요. 잠시 기다렸다가 계속하려면 "취소"를 선택하세요.',
    "dialog.resetLimits": "한도 초기화",
    "dialog.continueDownload": "다운로드 계속",
    "dialog.cancelDownload": "다운로드 취소",
    "dialog.quotaCancelConfirm": "이미지 조회 한도를 초과했습니다. 다운로드된 이미지를 저장할까요?",
    "dialog.ipBanned": "회원님의 IP가 일시적으로 차단되었습니다.\n",
    "dialog.ipBannedAlert": "회원님의 IP가 일시적으로 차단되었습니다.\n\n						다운로드 설정이 너무 빠르지 않은지 확인하세요. 이미 보수적인 설정이라면 컴퓨터가 악성코드에 감염되었거나 다른 사람과 IP를 공유하고 있는지 확인하세요.\n						IP를 변경할 수 있거나(예: 프록시 사용) 차단 해제 후 계속하려면 그대로 진행하고, 다운로드를 취소해 이미 다운로드한 이미지를 저장할 수도 있습니다.\n\n",
    "dialog.saveDownloadedConfirm": "다운로드된 이미지를 저장할까요?",
    "dialog.suspendedConfirm": "회원님의 계정이 정지되었습니다.\n\n						E-Hentai에서 계정을 정지했습니다. 해제 시기는 포럼에서 확인할 수 있습니다. 현재는 사용자 관련 페이지에 접근할 수 없으며 원본 이미지도 다운로드할 수 없습니다.\n						리사이즈 이미지는 다운로드할 수 있으므로 리사이즈 이미지 다운로드로 전환할까요?",
    "dialog.retrying": "실패! 재시도 중... ",
    "dialog.failedPrefix": "실패!\n{failMessage}",
    "dialog.fetchPagesFailed": "갤러리 페이지 링크를 가져오지 못했습니다. 잠시 후 다시 시도하세요.",
    "dialog.parsePagesFailed": "응답 내용에서 페이지 링크를 분석할 수 없습니다.",
    "dialog.succeed": "성공!",
    "dialog.wrongPages": "\n{pages} 페이지는 존재하지 않아 무시됩니다.\n",
    "dialog.noMatchingPages": "지정한 페이지 범위와 일치하는 페이지가 없어 다운로드를 중지했습니다.",
    "dialog.fetchingFromMpv": "MPV에서 갤러리 페이지 링크 가져오는 중...",
    "dialog.mpvAvailable": "MPV를 사용할 수 있습니다. MPV로 모든 페이지를 가져옵니다.\n",
    "dialog.mpvLink": "페이지 링크는 MPV 주소입니다\n",
    "dialog.fetchingPages": "\n갤러리 페이지 링크 가져오는 중 ({current}/{total}) ... ",
    "dialog.startDownloadingAt": "다운로드 시작 시간: {time}\n",
    "dialog.largeGalleryConfirm": '이 압축 파일은 용량이 큽니다(원본 이미지 기준). 다른 방법으로 다운로드하는 것을 권장합니다.\n\n브라우저에서 허용되는 대략적인 상한: Chrome 56 이하 500MB | Chrome 57+ 2 GB | Firefox 약 800 MB(메모리 용량에 따라 다름)\n\nZIP 생성 시 압축 파일 크기의 약 두 배에 달하는 메모리를 사용할 수 있으니 시스템의 여유 메모리도 확인하세요.\n\n* 계속 진행하면 메모리가 부족할 때 "Failed - No File" 또는 "메모리 부족" 오류가 발생해 저장하지 못할 수 있습니다.\n\n* Chrome / Edge를 사용하는 경우 설정에서 "File System Access API로 대용량 Zip 스트리밍 저장"을 활성화할 수 있습니다.\n\n* 페이지 범위를 설정해 분할 다운로드할 수도 있습니다. 이미 페이지 범위를 사용 중이라면 이 안내를 무시하세요.\n\n계속 다운로드할까요?',
    "dialog.runningConfirm": "E-Hentai 다운로더가 실행 중입니다. 현재 작업을 중지하고 새 다운로드를 시작할까요?",
    "dialog.torrentConfirm": '이 갤러리에는 {count}개의 토렌트를 사용할 수 있습니다. 토렌트로 다운로드하면 더 안정적이고 제어하기 쉬우며 이미지 한도도 소모하지 않고, 때로는 추가 콘텐츠를 얻을 수도 있습니다.\n\nE-Hentai 다운로더로 계속하려면 "확인", 토렌트를 바로 사용하려면 "취소"를 선택하세요.\n(이 알림은 설정에서 끌 수 있습니다)',
    "dialog.notLoggedInConfirm": "E-Hentai 포럼에 로그인하지 않아 원본 이미지를 다운로드할 수 없습니다.\n이미 로그인했다면 로그아웃한 뒤 다시 로그인하세요.\n리사이즈 이미지로 계속할까요?",
    "dialog.ancientConfirm": "이 갤러리는 업로드된 지 오래되어 원본 이미지를 다운로드하면 조회 한도 대신 GP가 소모됩니다.\n리사이즈 이미지로 변경하거나 스크립트 설정에서 이 알림을 끌 수 있습니다.\n\n그래도 원본 이미지로 다운로드할까요?",
    "dialog.peakConfirm": "현재 피크 시간대여서 원본 이미지를 다운로드하면 조회 한도 대신 GP가 소모됩니다.\n리사이즈 이미지로 변경하거나 스크립트 설정에서 이 알림을 끌 수 있습니다.\n\n그래도 원본 이미지로 다운로드할까요?",
    "dialog.limitsConfirm": "이미지 한도를 모두 사용했거나 곧 소진될 수 있습니다. 한도를 초과하면 GP가 소모되고, GP도 부족하면 Credits가 소모됩니다.\n사용 + 예상 = {cur} + {cost} = {final} > {total}\n\n계속 다운로드할까요?",
    "dialog.patchFailed": "GM_xhr 패치에 실패했습니다. 적용하려면 페이지를 강력 새로고침해야 할 수 있습니다.",
    "dialog.revertPatchFailed": "GM_xhr 패치 되돌리기에 실패했습니다. 적용하려면 페이지를 강력 새로고침해야 할 수 있습니다.",
    "dialog.close": "닫기",
    "dialog.forceDownloadTips.before": "오류로 스크립트가 계속 진행되지 않으면 ",
    "dialog.forceDownloadTips.link": "여기",
    "dialog.forceDownloadTips.after": "를 클릭해 다운로드된 이미지를 강제 저장하세요.",
    "dialog.forceDownloadTips.linkTitle": "강제 저장은 현재 다운로드 작업을 중단하지 않습니다.",
    "dialog.closeTips.title": "E-Hentai 다운로더가 아직 실행 중입니다. 다운로드가 완료될 때까지 이 탭을 닫지 마세요.",
    "dialog.closeTips.detail": "스크립트 오류로 계속할 수 없으면 진행 상자에 마우스를 올려 두고, 떠나기 전에 다운로드된 이미지를 강제 저장할 수 있습니다.",
    "dialog.beforeUnload": "E-Hentai 다운로더가 아직 실행 중입니다. 다운로드가 완료될 때까지 이 탭을 닫지 마세요.",
    "info.page": "\n\n페이지 {index}: {url}\n이미지 {index}: {name}",
    "info.downloadedAt": "\n\n다운로드 시간: {time}\n\nE-Hentai / ExHentai Ultimate에서 생성. https://github.com/yuxic9894/e-hentai-exhentai-ultimate (ccloli/E-Hentai-Downloader 기반)",
    "info.category": "카테고리: ",
    "info.uploader": "업로더: ",
    "info.rating": "평점: ",
    "info.tags": "태그:\n",
    "info.uploaderComment": "업로더 코멘트:\n",
    "panel.title": "E-Hentai / ExHentai Ultimate",
    "panel.minimize": "오른쪽 아래로 최소화",
    "panel.expand": "패널 확대",
    "panel.restore": "패널 복원",
    "tab.current": "현재 갤러리",
    "tab.listing": "이 페이지의 갤러리",
    "tab.list": "다운로드 목록",
    "tab.settings": "설정",
    "account.toggle": "계정 상태",
    "account.quotaLabel": "이미지 한도",
    "account.quotaValue": "{cur}/{total} (사용 가능 {available})",
    "account.quota.ip": "IP 기준 계산 (수치 미표시)",
    "account.quota.loading": "불러오는 중…",
    "account.quota.empty": "—",
    "account.ip": "IP 상태",
    "account.ip.normal": "정상",
    "account.ip.banned": "제한됨 (IP 일시 차단)",
    "account.ip.bannedRemaining": "제한됨 · 남은 시간 {time}",
    "account.ip.restricted": "제한됨 (1280x)",
    "account.ip.suspended": "계정 정지",
    "account.ip.loading": "불러오는 중",
    "account.ip.unknown": "알 수 없음",
    "account.ip.fetchFailed": "가져오기 실패",
    "account.fetchFailed": "가져오기 실패",
    "account.fetchFailedCache": "가져오기 실패 · 캐시 표시 ({time})",
    "account.updated": "{time} 업데이트",
    "account.updated.never": "업데이트 안 됨",
    "account.refresh": "이미지 한도 및 IP 상태 새로고침",
    "account.duration.hm": "{hours}시간 {minutes}분",
    "account.duration.h": "{hours}시간",
    "account.duration.m": "{minutes}분",
    "account.duration.s": "{seconds}초",
    "launcher.label": "EH 다운로더",
    "launcher.open": "E-Hentai 다운로더 열기",
    "launcher.aria": "E-Hentai 다운로더, {meta}",
    "launcher.active": "다운로드 중 {percent}%",
    "launcher.paused": "일시정지됨 {percent}%",
    "launcher.queued": "대기열 {n}",
    "launcher.failed": "실패 {n}",
    "gallery.cost": "예상 비용: {cost}",
    "gallery.quotaShort": "예상 비용: {cost}",
    "cost.gp": "{leastCost} Image Limits + {gp} GP",
    "cost.gp.title": "예상 비용: {leastCost} Image Limits(이미지 조회 한도) + {gp} GP(Gallery Points, 원본 이미지 다운로드에 필요)",
    "gallery.peak": "피크 시간대",
    "gallery.cost.title": "예상 비용: 2019년 8월부터 0.1 MB마다 1포인트의 한도를 소모합니다. 피크 시간대이거나 오래된 갤러리의 원본 이미지를 다운로드하면 GP가 소모됩니다.",
    "gallery.addToList": "목록에 추가",
    "gallery.inList": "목록에 있음",
    "gallery.viewList": "다운로드 목록 보기",
    "gallery.start": "압축 파일 다운로드",
    "gallery.addedToast": "목록에 추가됨: {title}",
    "gallery.inListToast": "이미 목록에 있음: {title}",
    "gallery.startedToast": "다운로드 시작됨: {title}",
    "gallery.busyToast": "현재 다운로드 작업이 진행 중입니다. 먼저 일시정지하거나 완료될 때까지 기다리세요",
    "gallery.range": "페이지 범위",
    "gallery.range.placeholder": "예: -10,!8,12,14-20,70-",
    "gallery.range.title": "페이지 범위로 다운로드합니다. 여러 범위는 쉼표로 구분하며 !로 시작하면 제외, 30-40/2는 간격, 70-는 마지막 페이지까지를 뜻합니다",
    "gallery.statusInList": "목록에 있음 · {status}",
    "gallery.notGallery": "현재 페이지에 추가할 수 있는 갤러리가 없습니다",
    "gallery.notGalleryDesc": "갤러리 페이지나 목록 페이지를 열거나, 다운로드 목록으로 전환해 대기열을 확인하세요.",
    "gallery.peak.note": "현재 피크 시간대입니다. 90일 전 갤러리의 원본 이미지를 다운로드하면 GP가 소모됩니다",
    "gallery.ancient.note": "오래된 갤러리: 1년 전 갤러리의 원본 이미지를 다운로드하면 GP가 소모됩니다",
    "gallery.torrent.note": "이 갤러리에는 {count}개의 토렌트를 사용할 수 있으며, 토렌트 다운로드는 이미지 한도를 소모하지 않습니다",
    "gallery.notLoggedIn.note": "E-Hentai 포럼에 로그인하지 않아 원본 이미지를 다운로드할 수 없습니다. 리사이즈 이미지를 다운로드합니다",
    "gallery.large.note": "이 압축 파일은 용량이 커서(약 {size}) Zip 생성 시 메모리를 많이 사용할 수 있습니다. 설정에서 File System Access API 스트리밍 저장을 활성화할 수 있습니다",
    "gallery.large.batchNote": "이 갤러리는 큽니다(약 {size}, {pages} 페이지). 단일 Zip의 안전 임계값(약 {limit})을 초과하면 자동으로 여러 Zip으로 분할하여 생성·저장하므로 수동으로 나눌 필요가 없습니다.",
    "gallery.limits.note": "이미지 한도가 부족할 수 있습니다: 사용 {cur} + 예상 {cost} = {final} > 총합 {total}",
    "gallery.suspended.note": "계정이 정지되어 원본 이미지를 다운로드할 수 없습니다",
    "gallery.ipBanned.note": "IP가 일시적으로 차단되었습니다",
    "listing.heading": "이 페이지의 갤러리",
    "listing.detected": "{n}개 갤러리 감지 · {added}개 추가됨",
    "listing.detected.one": "1개 갤러리 감지 · {added}개 추가됨",
    "listing.addAll": "이 페이지 모두 추가",
    "listing.addAllDone": "이 페이지 모두 추가됨",
    "listing.addAllInline": "이 페이지 모두 추가 ({n})",
    "listing.addAllInlineDone": "이 페이지 모두 추가됨",
    "listing.addAllToast": "갤러리 {n}개를 다운로드 목록에 추가했습니다",
    "listing.addAllToast.one": "갤러리 1개를 다운로드 목록에 추가했습니다",
    "listing.addOne": "목록에 추가",
    "listing.added": "목록에 추가됨",
    "listing.removeOne": "목록에서 제거",
    "listing.pages": "{n} 페이지",
    "listing.pages.one": "1 페이지",
    "meta.filtered": "필터 {selected} 페이지",
    "list.heading": "다운로드 목록",
    "list.summary": "갤러리 {count}개 · 총 {pages} 페이지",
    "list.summary.one": "갤러리 1개 · 총 1 페이지",
    "list.summary.g1": "갤러리 1개 · 총 {pages} 페이지",
    "list.summary.p1": "갤러리 {count}개 · 총 1 페이지",
    "list.startAll": "모두 시작",
    "list.pauseAll": "모두 일시정지",
    "list.resumeAll": "모두 계속",
    "list.clearDone": "완료 항목 지우기 ({n})",
    "list.clearAll": "목록 비우기",
    "list.clearAllConfirm": "비울까요?",
    "list.empty.title": "목록이 비어 있습니다",
    "list.empty.desc": "갤러리 페이지나 목록 페이지에서 「＋」를 눌러 갤러리를 추가하면 순서대로 하나씩 다운로드합니다.",
    "list.empty.action": "이 페이지 모두 추가",
    "list.empty.actionGallery": "현재 갤러리 다운로드",
    "list.status.queued": "대기 중",
    "list.status.downloading": "다운로드 중 {percent}%",
    "list.status.paused": "일시정지됨 {percent}%",
    "list.status.done": "완료",
    "list.status.failed": "실패",
    "list.detail.progress": "{done}/{total} 페이지 · {speed}",
    "list.detail.paused": "{done}/{total} 페이지 · 일시정지됨",
    "list.detail.queued": "{pages} 페이지 · 시작 대기",
    "list.detail.filtered": "필터 {selected} 페이지",
    "list.detail.queued.one": "1 페이지 · 시작 대기",
    "list.detail.done": "{size} · {time}",
    "list.detail.failed": "{error} · {done}/{total} 페이지 다운로드됨",
    "list.detail.expand": "세부 정보 펼치기",
    "list.detail.collapse": "세부 정보 접기",
    "list.error.network": "네트워크 오류",
    "list.error.partial": "{n} 페이지 실패",
    "list.error.partial.one": "1 페이지 실패",
    "list.error.cancelled": "취소됨",
    "list.action.start": "시작",
    "list.action.pause": "일시정지",
    "list.action.resume": "계속",
    "list.action.retry": "재시도",
    "list.action.remove": "제거",
    "list.action.cancel": "다운로드 취소",
    "list.removedToast": "제거됨: {title}",
    "list.clearedDoneToast": "완료된 항목 {n}개를 지웠습니다",
    "list.clearedDoneToast.one": "완료된 항목 1개를 지웠습니다",
    "list.clearedAllToast": "다운로드 목록을 비웠습니다",
    "list.startedToast": "다운로드 시작됨: {title}",
    "list.pausedToast": "일시정지됨: {title}",
    "list.resumedToast": "계속됨: {title}",
    "list.restartedToast": "처음부터 다운로드를 다시 시작했습니다(이어받기가 아님): {title}",
    "list.retryToast": "재시도 중: {title}",
    "list.busyToast": "현재 다운로드 작업이 진행 중입니다",
    "list.activeCannotRemove": "다운로드 중입니다. 먼저 일시정지하거나 취소하세요",
    "list.pausedBanner": "대기열이 일시정지되었습니다. 「모두 계속」을 눌러 다운로드를 재개하세요",
    "list.limitToast": "다운로드 목록이 가득 찼습니다 ({max}개)",
    "list.cost": "예상 비용: {cost}",
    "list.output": "출력: {name}",
    "list.split": "분할 보기",
    "list.split.close": "분할 보기 종료",
    "list.split.pages": "이미지 목록",
    "list.split.loading": "갤러리 페이지 불러오는 중…",
    "list.split.failed": "갤러리 페이지를 불러올 수 없습니다: {reason}",
    "list.split.retry": "재시도",
    "list.split.empty": "표시할 이미지가 없습니다",
    "list.split.selected": "{selected}/{total} 페이지 선택됨",
    "list.split.more": "더 보기 (남은 {n} 페이지)",
    "list.split.rangeApply": "적용",
    "list.split.rangeInvalid": "페이지 범위 형식이 올바르지 않습니다",
    "list.split.page": "{n} 페이지",
    "list.split.excluded": "제외됨",
    "list.split.hint": "다운로드할 이미지를 선택하거나 페이지 범위를 입력하세요",
    "list.split.thumbAlt": "{n} 페이지 썸네일",
    "list.split.noPages": "페이지 수 알 수 없음",
    "list.split.noSelection": "선택된 이미지가 없습니다",
    "list.split.allExcluded": "모든 이미지가 제외되었습니다",
    "list.split.estimated": "예상",
    "list.split.rangeTitle": "페이지 범위로 이미지를 선택합니다. 여러 범위는 쉼표로 구분하며 !로 시작하면 제외, 30-40/2는 간격, 70-는 마지막 페이지까지를 뜻합니다",
    "log.title": "로그",
    "log.empty": "로그가 없습니다",
    "log.clear": "로그 지우기",
    "log.gallery.start": "다운로드 시작: {title}",
    "log.gallery.retry": "다운로드 재시도: {title}",
    "log.gallery.pause": "일시정지됨: {title}",
    "log.gallery.resume": "다운로드 재개: {title}",
    "log.gallery.done": "다운로드 완료: {title}",
    "log.gallery.failed": "다운로드 실패: {title} ({reason})",
    "log.gallery.cancelled": "취소됨: {title}",
    "log.page.start": "{page} 페이지 시작: {name}",
    "log.page.done": "{page} 페이지 완료: {name}",
    "log.page.failed": "{page} 페이지: {reason}",
    "log.page.retry": "{page} 페이지 재연결 중 ({current}/{max}회)",
    "log.page.timeout": "{page} 페이지 시간 초과: {name}",
    "log.page.stuck": "{page} 페이지가 멈춘 것 같습니다: {name}",
    "log.quota": "이미지 한도 / GP 부족",
    "log.ipBanned": "IP가 일시적으로 차단되었습니다",
    "log.suspended": "계정 정지",
    "log.network": "네트워크 오류: {reason}",
    "log.retry": "재시도: {reason}",
    "log.zip.start": "Zip 생성 중…",
    "log.zip.done": "Zip 저장됨: {name}",
    "log.zip.failed": "Zip 생성 실패: {reason}",
    "viewer.title": "이미지 뷰어",
    "viewer.page": "{n} / {total} 페이지",
    "viewer.prev": "이전 페이지",
    "viewer.next": "다음 페이지",
    "viewer.close": "닫기",
    "viewer.imageMode": "이미지 뷰어: {mode} (클릭하여 전환: {next})",
    "viewer.imageModeShort.sprite": "썸네일",
    "viewer.imageModeShort.resample": "1280x",
    "viewer.imageModeShort.full": "원본",
    "viewer.hint": "←/→ 페이지 넘김 · ↑/↓ 이전/다음 만화 · Esc 닫기",
    "viewer.loadingSwitch": "불러오는 중…",
    "viewer.full.loading": "원본 이미지 불러오는 중…",
    "viewer.resample.loading": "1280x 리사이즈 이미지 불러오는 중…",
    "viewer.full.error": "원본 이미지 불러오기 실패: {reason}",
    "viewer.resample.error": "리사이즈 이미지 불러오기 실패: {reason}",
    "viewer.full.fallback": "리사이즈 이미지로 전환했습니다",
    "viewer.full.error.network": "네트워크 오류",
    "viewer.full.error.timeout": "요청 시간 초과",
    "viewer.full.error.quota": "원본 이미지 한도 부족: 원본 이미지를 보면 이미지 한도가 소모되며, 공유 IP 노드를 사용 중이라 같은 노드 사용자와 한도를 공유하므로 이미 소진되었을 수 있습니다. 사이트의 일반 조회는 자동으로 1280x 리사이즈 이미지로 전환되며, 「1280x 리사이즈 이미지」로 전환해 계속 볼 수 있습니다.",
    "viewer.full.error.forbidden": "접근이 거부되었습니다",
    "viewer.full.error.parse": "이미지 주소를 분석할 수 없습니다",
    "viewer.full.error.mime": "유효한 이미지가 아닙니다",
    "viewer.full.error.http": "HTTP {status}",
    "viewer.full.error.unknown": "알 수 없는 오류",
    "viewer.strip": "페이지 썸네일",
    "viewer.empty": "이 페이지에 표시할 썸네일이 없습니다",
    "viewer.pageLoading": "이 페이지 썸네일 불러오는 중…",
    "viewer.open": "{n} 페이지 보기",
    "viewer.nextGallery": "다음 갤러리: {title}",
    "viewer.prevGallery": "이전 갤러리: {title}",
    "viewer.nextGalleryLabel": "다음 갤러리",
    "viewer.prevGalleryLabel": "이전 갤러리",
    "progress.heading": "다운로드 진행률",
    "progress.overall": "현재 다운로드 진행률",
    "progress.queueKey": "현재 대기열",
    "progress.resultKey": "현재 결과",
    "progress.metric.done": "성공",
    "progress.metric.failed": "실패",
    "progress.metric.waiting": "대기",
    "progress.metric.speed": "속도",
    "progress.metric.size": "다운로드됨",
    "progress.forceSave": "다운로드된 이미지 강제 저장",
    "progress.forceSaveToast": "강제 저장을 실행했습니다",
    "progress.cancel": "다운로드 취소",
    "progress.cancelToast": "다운로드 취소됨: {title}",
    "progress.pause": "일시정지",
    "progress.resume": "계속",
    "progress.pausedToast": "다운로드를 일시정지했습니다",
    "progress.resumedToast": "다운로드를 재개했습니다",
    "progress.activity.downloading": "이미지 다운로드 중…",
    "progress.activity.fetching": "갤러리 페이지 링크 가져오는 중 ({current}/{total})…",
    "progress.activity.generating": "Zip 파일 생성 중…",
    "progress.activity.saving": "파일 저장 중…",
    "progress.activity.paused": "일시정지되었습니다. 「계속」을 눌러 다운로드를 재개하세요",
    "progress.activity.done": "다운로드 완료",
    "progress.activity.failed": "다운로드 실패: {reason}",
    "progress.page.done": "성공!",
    "progress.page.downloading": "다운로드 중…",
    "progress.page.retrying": "재시도 중 ({current}/{max})…",
    "progress.page.failed": "실패! ({reason})",
    "progress.page.waiting": "대기 중…",
    "progress.page.abort": "강제 중단",
    "progress.page.abortedToast": "{n} 페이지를 강제 중단했습니다",
    "progress.page.moreBefore": "… 앞에 {n} 페이지 더",
    "progress.page.moreAfter": "… 뒤에 {n} 페이지 더",
    "progress.result.done": "완료",
    "progress.result.doneSummary": "{pages} 페이지 · {size} · 소요 시간 {time}",
    "progress.result.doneSummary.one": "1 페이지 · {size} · 소요 시간 {time}",
    "progress.result.failed": "실패",
    "progress.result.failedSummary": "{failed} 페이지 실패, {done} 페이지 다운로드됨",
    "progress.result.failedSummary.one": "1 페이지 실패, {done} 페이지 다운로드됨",
    "progress.result.retryFailed": "실패한 페이지 재시도",
    "progress.result.redownload": "다시 다운로드",
    "progress.result.viewList": "목록 보기",
    "progress.result.dismiss": "닫기",
    "settings.tab.basic": "기본",
    "settings.tab.advanced": "고급",
    "settings.notes": "설명",
    "settings.savedToast": "설정이 저장되었습니다",
    "settings.dirty": "저장되지 않음",
    "settings.feedback": "피드백",
    "settings.save": "저장",
    "settings.cancel": "취소",
    "settings.theme": "테마",
    "settings.theme.auto": "시스템",
    "settings.theme.light": "라이트",
    "settings.theme.dark": "다크",
    "settings.language": "표시 언어",
    "settings.language.auto": "자동",
    "settings.builtin.title": "기본 내장 (설정 불필요)",
    "settings.builtin.list": "실패한 이미지 자동 재시도 · 취소 시 다운로드된 이미지 자동 저장 · 체크섬 검증 · 파일 이름과 폴더 이름 항상 편집 가능 · 무음 오디오로 백그라운드 정지 방지 · 이미지 한도와 예상 비용 항상 표시 · 피크/한도/대형 갤러리 알림",
    "settings.template.note": "* 사용 가능한 템플릿: ",
    "settings.template.gid": "<code>{gid}</code> 갤러리 GID",
    "settings.template.gid.title": "주소 표시줄에서 찾을 수 있습니다. 예: exhentai.org/g/[GID]/[Token]/",
    "settings.template.token": "<code>{token}</code> 갤러리 token",
    "settings.template.token.title": "갤러리 token으로 주소 표시줄에서 찾을 수 있습니다. 예: exhentai.org/g/[GID]/[Token]/",
    "settings.template.title": "<code>{title}</code> 갤러리 제목",
    "settings.template.title.title": "영어 제목 또는 로마자 표기로, 보통 제목의 첫 번째 줄입니다.",
    "settings.template.subtitle": "<code>{subtitle}</code> 갤러리 부제목",
    "settings.template.subtitle.title": "원문 언어 제목으로, 보통 제목의 두 번째 줄입니다.",
    "settings.template.category": "<code>{category}</code> 갤러리 카테고리 (대문자로 출력, 예: DOUJINSHI)",
    "settings.template.category.title": "갤러리 카테고리 이름입니다. 예: Doujinshi, Manga, Non-H. 대문자로 출력됩니다.",
    "settings.template.uploader": "<code>{uploader}</code> 업로더",
    "settings.template.uploader.title": "갤러리 페이지 왼쪽에서 찾을 수 있습니다.",
    "s.viewer-image": "이미지 뷰어",
    "s.viewer-image.sprite": "썸네일",
    "s.viewer-image.resample": "1280x 리사이즈 이미지",
    "s.viewer-image.full": "원본 이미지",
    "s.viewer-batch": "뷰어 앞뒤로 이미지 {input}장 미리 불러오기 (1–10)",
    "s.download-image": "다운로드할 이미지",
    "s.download-image.original": "원본 이미지",
    "s.download-image.resample": "1280x 리사이즈 이미지",
    "s.thread-count": "동시에 이미지 {input}장 다운로드 (5장 이하 권장)",
    "s.timeout": "현재 이미지 다운로드가 {input}초를 초과하면 중단 (0은 중단 안 함)",
    "s.speed-detect": "속도가 {expired}초 동안 {min} KB/s 미만이면 현재 이미지 중단",
    "s.retry-count": "{input}회 재시도 후 현재 이미지 건너뛰기",
    "s.number-images": "이미지 번호에 구분자 {input} 추가",
    "s.dir-name": '폴더 이름을 {input}(으)로 설정 (폴더를 만들지 않으려면 "/" 입력) *',
    "s.file-name": "Zip 파일 이름을 {input}(으)로 설정 *",
    "s.compression-level": "압축 수준을 {input}(으)로 설정 (0~9, 0은 저장만)",
    "s.store-in-fs": "File System Access API로 대용량 Zip 스트리밍 저장",
    "s.store-in-fs.unsupported": "이 기능은 Chrome / Edge만 지원합니다",
    "n.compression": "압축 수준이 높을수록 데이터 손실 없이 더 작은 파일을 만들 수 있지만 시간이 더 걸립니다. CPU 성능이 좋으면 높게 설정해도 되고, macOS에서는 최소 1 이상을 권장합니다.",
    "n.storeInFs": "Chrome / Edge가 필요합니다. 활성화하면 다운로드 시작 전에 저장 위치를 선택하고 Zip을 스트리밍으로 기록해 메모리 사용량이 줄어들며 더 큰 Zip을 저장할 수 있습니다."
  };

  // src/i18n/index.js
  var LANGUAGES = ["zh-CN", "en", "ja", "ko"];
  var AUTO_LANGUAGE = "auto";
  var tables = {
    "zh-CN": zh_CN_default,
    "en": en_default,
    "ja": ja_default,
    "ko": ko_default
  };
  var current = "zh-CN";
  function detectLanguage(navLangs) {
    var list = Array.isArray(navLangs) ? navLangs : navLangs ? [navLangs] : [];
    for (var i = 0; i < list.length; i++) {
      var tag = String(list[i] == null ? "" : list[i]).toLowerCase();
      if (!tag) continue;
      if (tag.indexOf("zh") === 0) return "zh-CN";
      if (tag.indexOf("ja") === 0) return "ja";
      if (tag.indexOf("ko") === 0) return "ko";
      if (tag.indexOf("en") === 0) return "en";
    }
    return "en";
  }
  function setLanguage(lang) {
    if (lang === AUTO_LANGUAGE) {
      var navLangs = "";
      if (typeof navigator !== "undefined" && navigator) {
        navLangs = navigator.languages || navigator.language || "";
      }
      current = detectLanguage(navLangs);
      return current;
    }
    current = tables[lang] ? lang : "zh-CN";
    return current;
  }
  function t(key, params) {
    var table = tables[current] || tables["zh-CN"];
    var str = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : tables["zh-CN"][key];
    if (str === void 0) return key;
    if (!params) return str;
    return str.replace(/\{(\w+)\}/g, function(match, name) {
      return params[name] !== void 0 && params[name] !== null ? String(params[name]) : match;
    });
  }

  // src/core/settings.js
  var SETTING_KEY = "ehD-setting";
  var THEMES = ["auto", "light", "dark"];
  var KEEP_KEYS = Object.keys(DEFAULT_SETTINGS);
  function resolveTheme(theme, win) {
    var value = THEMES.indexOf(theme) >= 0 ? theme : "auto";
    if (value === "light" || value === "dark") return value;
    var target = win || (typeof window !== "undefined" ? window : null);
    try {
      if (target && typeof target.matchMedia === "function" && target.matchMedia("(prefers-color-scheme: dark)").matches) {
        return "dark";
      }
    } catch (e) {
    }
    return "light";
  }
  function applyTheme(theme, doc, host) {
    var target = doc || (typeof document !== "undefined" ? document : null);
    var value = THEMES.indexOf(theme) >= 0 ? theme : "auto";
    if (target && target.documentElement) {
      target.documentElement.setAttribute("data-ehd-theme", value);
    }
    var resolved = resolveTheme(value);
    if (host && typeof host.setAttribute === "function") {
      host.setAttribute("data-theme", resolved);
    }
    return resolved;
  }
  function hasAsyncGmApi() {
    return typeof GM !== "undefined" && GM && typeof GM.getValue === "function" && typeof GM.setValue === "function" && typeof GM.xmlHttpRequest === "function";
  }
  function hasLegacyGmApi() {
    return typeof GM_getValue === "function" && typeof GM_setValue === "function";
  }
  function loadSetting() {
    if (hasLegacyGmApi()) {
      return new Promise(function(resolve, reject) {
        try {
          resolve(GM_getValue(SETTING_KEY));
        } catch (e) {
          reject(e);
        }
      });
    }
    if (hasAsyncGmApi()) {
      return Promise.resolve().then(function() {
        return GM.getValue(SETTING_KEY);
      });
    }
    return new Promise(function(resolve, reject) {
      try {
        resolve(localStorage.getItem(SETTING_KEY));
      } catch (e) {
        reject(e);
      }
    });
  }
  var pendingSettingValue = null;
  function saveSetting(value) {
    pendingSettingValue = value;
    try {
      var result;
      if (hasLegacyGmApi()) {
        result = GM_setValue(SETTING_KEY, value);
      } else if (hasAsyncGmApi()) {
        result = GM.setValue(SETTING_KEY, value);
      } else {
        result = localStorage.setItem(SETTING_KEY, value);
      }
      return Promise.resolve(result).then(function() {
        if (pendingSettingValue === value) pendingSettingValue = null;
      }, function(e) {
        console.error("[EHD] Failed to save setting.", e);
      });
    } catch (e) {
      console.error("[EHD] Failed to save setting.", e);
      return Promise.resolve();
    }
  }
  function flushSetting() {
    if (pendingSettingValue === null) return Promise.resolve();
    var value = pendingSettingValue;
    pendingSettingValue = null;
    try {
      if (hasLegacyGmApi()) {
        GM_setValue(SETTING_KEY, value);
        return Promise.resolve();
      }
      if (hasAsyncGmApi()) {
        try {
          var result = GM.setValue(SETTING_KEY, value);
          if (result && typeof result.catch === "function") {
            result.catch(function(e) {
              console.error("[EHD] Failed to flush setting.", e);
            });
          }
        } catch (e) {
          console.error("[EHD] Failed to flush setting.", e);
        }
        return Promise.resolve();
      }
      localStorage.setItem(SETTING_KEY, value);
    } catch (e) {
      console.error("[EHD] Failed to flush setting.", e);
    }
    return Promise.resolve();
  }
  function normalizeSetting(raw) {
    var s = {};
    KEEP_KEYS.forEach(function(key) {
      s[key] = DEFAULT_SETTINGS[key];
    });
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      KEEP_KEYS.forEach(function(key) {
        if (!Object.prototype.hasOwnProperty.call(raw, key)) return;
        var value = raw[key];
        if (value === void 0 || value === null) return;
        s[key] = value;
      });
    }
    if (LANGUAGES.indexOf(s["language"]) < 0 && s["language"] !== AUTO_LANGUAGE) s["language"] = DEFAULT_SETTINGS["language"];
    if (THEMES.indexOf(s["theme"]) < 0) s["theme"] = "auto";
    if (VIEWER_IMAGE_MODES.indexOf(s["viewer-image"]) < 0) s["viewer-image"] = "sprite";
    if (DOWNLOAD_IMAGE_MODES.indexOf(s["download-image"]) < 0) s["download-image"] = "original";
    if (typeof s["number-separator"] !== "string") s["number-separator"] = String(s["number-separator"] == null ? "" : s["number-separator"]);
    if (typeof s["dir-name"] !== "string") s["dir-name"] = String(s["dir-name"] == null ? "" : s["dir-name"]);
    if (typeof s["file-name"] !== "string") s["file-name"] = String(s["file-name"] == null ? "" : s["file-name"]);
    Object.keys(NUMERIC_SETTING_LIMITS).forEach(function(key) {
      var limits = NUMERIC_SETTING_LIMITS[key];
      var value = s[key];
      var num = value === "" || value === null || value === void 0 ? NaN : Number(value);
      if (!isFinite(num)) num = DEFAULT_SETTINGS[key];
      if (limits.min !== void 0 && num < limits.min) num = limits.min;
      if (limits.max !== void 0 && num > limits.max) num = limits.max;
      s[key] = num;
    });
    s.__version = SETTINGS_VERSION;
    return s;
  }
  function migrateSetting(raw) {
    var previousVersion = 0;
    if (raw && typeof raw === "object" && !Array.isArray(raw) && typeof raw.__version === "number" && isFinite(raw.__version)) {
      previousVersion = raw.__version;
    }
    var s = normalizeSetting(raw);
    var legacy = {
      imageLimitsBoth: false,
      singleThread: false
    };
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      if (raw["image-limits-both"]) legacy.imageLimitsBoth = true;
      if (raw["enable-multi-threading"] === false) legacy.singleThread = true;
    }
    s.__version = SETTINGS_VERSION;
    return {
      setting: s,
      changed: legacy.imageLimitsBoth || legacy.singleThread || previousVersion < SETTINGS_VERSION,
      legacy,
      previousVersion,
      versionChanged: previousVersion !== SETTINGS_VERSION
    };
  }

  // src/core/time.js
  function isInPeakHours(date) {
    var d = date || /* @__PURE__ */ new Date();
    var day = d.getUTCDay();
    var hour = d.getUTCHours();
    return (day === 0 ? hour >= 5 : hour >= 14) && hour < 20;
  }
  function parsePostedTime(postedTime) {
    if (typeof postedTime === "number") return postedTime;
    var text = String(postedTime == null ? "" : postedTime).trim();
    if (!text) return NaN;
    if (/^\d+$/.test(text)) return Number(text);
    if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?$/.test(text)) {
      return Date.parse(text.replace(" ", "T") + "Z");
    }
    return Date.parse(text);
  }
  function isRecentGallery(postedTime, now) {
    var time = parsePostedTime(postedTime);
    var current2 = now === void 0 ? Date.now() : now;
    if (!isFinite(time)) return true;
    return current2 - time < RECENT_GALLERY_DAYS * DAY_MS;
  }
  function isAncientGallery(postedTime, now) {
    var time = parsePostedTime(postedTime);
    var current2 = now === void 0 ? Date.now() : now;
    if (!isFinite(time)) return false;
    return current2 - time >= ANCIENT_GALLERY_DAYS * DAY_MS;
  }

  // src/core/gallery-meta.js
  var DONATOR_CACHE_TTL = 60 * 1e3;
  var galleryMeta = null;
  var postedTimeCache = null;
  var donatorCache = null;
  function invalidateDonatorCache() {
    donatorCache = null;
  }
  function getGlobalDocument() {
    return typeof document !== "undefined" ? document : null;
  }
  function readLoginState(globalDoc) {
    var cookieText = globalDoc && globalDoc.cookie || "";
    var cookieMatch = cookieText.match(/(?:^|;\s*)ipb_member_id=(\d+)/);
    var apiuid = cookieMatch ? Number(cookieMatch[1]) : -1;
    var loggedIn = apiuid !== -1;
    if (!loggedIn && globalDoc && typeof globalDoc.getElementById === "function") {
      var nav = globalDoc.getElementById("nb");
      if (nav) {
        var navText = nav.textContent || "";
        if (navText.indexOf("Settings") >= 0 || navText.indexOf("Logout") >= 0 || typeof nav.querySelector === "function" && nav.querySelector('a[href*="uconfig.php"]')) {
          loggedIn = true;
        }
      }
    }
    return { apiuid, loggedIn };
  }
  function readGalleryMeta(doc) {
    var globalDoc = getGlobalDocument();
    var target = doc || globalDoc;
    if (target && target !== globalDoc) {
      var login = readLoginState(globalDoc);
      var ratingEl = typeof target.getElementById === "function" ? target.getElementById("rating_label") : null;
      var averageRating = ratingEl ? (ratingEl.textContent.match(/[\d.]+/) || [""])[0] : "";
      var pathMatch = (target.location && target.location.pathname || "").match(/\/g\/(\d+)\/([0-9a-f]+)/i) || [];
      return {
        gid: pathMatch[1] || "",
        token: pathMatch[2] || "",
        apiuid: login.apiuid,
        loggedIn: login.loggedIn,
        averageRating
      };
    }
    if (galleryMeta) return galleryMeta;
    var pathMatchLive = (typeof location !== "undefined" && location.pathname || "").match(/\/g\/(\d+)\/([0-9a-f]+)/i) || [];
    var loginLive = readLoginState(globalDoc);
    var ratingElLive = globalDoc && typeof globalDoc.getElementById === "function" ? globalDoc.getElementById("rating_label") : null;
    var averageRatingLive = ratingElLive ? (ratingElLive.textContent.match(/[\d.]+/) || [""])[0] : "";
    galleryMeta = {
      gid: pathMatchLive[1] || "",
      token: pathMatchLive[2] || "",
      apiuid: loginLive.apiuid,
      loggedIn: loginLive.loggedIn,
      averageRating: averageRatingLive
    };
    return galleryMeta;
  }
  function readPostedTimeFromDoc(doc) {
    var posted = "";
    if (!doc) return posted;
    var rows = typeof doc.querySelectorAll === "function" ? doc.querySelectorAll("#gdd tr") : [];
    for (var i = 0; i < rows.length; i++) {
      var labelNode = rows[i].querySelector(".gdt1");
      var valueNode = rows[i].querySelector(".gdt2");
      if (!labelNode || !valueNode) continue;
      var label = (labelNode.textContent || "").trim();
      if (/^(?:Posted|发布于|發佈於|发布时间|發佈時間|投稿日|投稿時間|Publicado|Publié|Veröffentlicht|Опубликовано|게시)[:：]?$/i.test(label)) {
        posted = (valueNode.textContent || "").trim();
        break;
      }
    }
    if (!posted) {
      var gdd = typeof doc.getElementById === "function" ? doc.getElementById("gdd") : null;
      if (gdd) {
        var match = (gdd.innerHTML || "").match(ehDownloadRegex.postedTime) || (gdd.innerHTML || "").match(/<td[^>]*>(?:Posted|发布于|發佈於|发布时间|發佈時間|投稿日|投稿時間|Publicado|Publié|Veröffentlicht|Опубликовано|게시)[:：]?<\/td>\s*<td[^>]*>(.*?)<\/td>/i);
        if (match) posted = match[1];
      }
    }
    return posted;
  }
  function getPostedTime(doc) {
    var globalDoc = getGlobalDocument();
    if (doc && doc !== globalDoc) return readPostedTimeFromDoc(doc);
    if (postedTimeCache !== null) return postedTimeCache;
    postedTimeCache = readPostedTimeFromDoc(globalDoc);
    return postedTimeCache;
  }
  function isRecentGallery2(now, postedTime) {
    var current2 = now === void 0 ? Date.now() : now;
    var posted = postedTime !== void 0 ? postedTime : getPostedTime();
    return isRecentGallery(posted, current2);
  }
  function isAncientGallery2(now, postedTime) {
    var current2 = now === void 0 ? Date.now() : now;
    var posted = postedTime !== void 0 ? postedTime : getPostedTime();
    return isAncientGallery(posted, current2);
  }
  function isDonator(now) {
    var current2 = now === void 0 ? Date.now() : now;
    if (donatorCache && current2 - donatorCache.timestamp < DONATOR_CACHE_TTL) {
      return donatorCache.value;
    }
    var value = false;
    try {
      if (typeof localStorage !== "undefined" && localStorage) {
        value = Object.keys(localStorage).filter(function(elem) {
          return elem.indexOf("ehd-image-limits-") === 0;
        }).some(function(elem) {
          try {
            var curData = JSON.parse(localStorage.getItem(elem));
            return curData && curData.donatorPower;
          } catch (err) {
            console.error(err);
            return 0;
          }
        });
      }
    } catch (e) {
      value = false;
    }
    donatorCache = {
      value,
      timestamp: current2
    };
    return value;
  }
  function isGPRequiredFrom(flags) {
    flags = flags || {};
    return !!(flags.peak && !flags.recent && !flags.donator || flags.ancient && flags.donator < 1);
  }
  function isGPRequired(now, postedTime) {
    var current2 = now === void 0 ? Date.now() : now;
    var posted = postedTime !== void 0 ? postedTime : getPostedTime();
    return isGPRequiredFrom({
      peak: isInPeakHours(now === void 0 ? void 0 : new Date(now)),
      recent: isRecentGallery(posted, current2),
      ancient: isAncientGallery(posted, current2),
      donator: isDonator(current2)
    });
  }

  // src/core/checksum.js
  function getSha1Checksum(abData) {
    return new Promise(function(resolve, reject) {
      if (typeof crypto === "undefined" || !crypto.subtle || !crypto.subtle.digest) {
        resolve(null);
        return;
      }
      crypto.subtle.digest("SHA-1", abData).then(function(res) {
        var result = Array.from(new Uint8Array(res), function(item) {
          return item.toString(16).padStart(2, "0");
        }).join("");
        resolve(result);
      }).catch(reject);
    });
  }

  // src/core/zip/zip-builder.js
  function createGenerateConfig(setting2, type) {
    setting2 = setting2 || {};
    var level = Number(setting2["compression-level"]) || 0;
    return {
      type: type === "arraybuffer" ? "arraybuffer" : "blob",
      compression: level ? "DEFLATE" : "STORE",
      compressionOptions: {
        level: Math.min(Math.max(level, 1), 9)
      }
    };
  }
  function buildZipStream(zip, config, onProgress) {
    var streamConfig = Object.assign({}, config || {}, { type: "arraybuffer" });
    var stream = zip.generateInternalStream(streamConfig);
    if (typeof onProgress === "function") {
      stream.on("data", function(data, meta) {
        onProgress(meta);
      });
    }
    return stream;
  }
  function clearZip(zip) {
    if (!zip) return;
    Object.keys(zip.files).forEach(function(name) {
      zip.remove(name);
    });
  }
  function normalizeZipData(data) {
    if (typeof data === "string") return data;
    if (ArrayBuffer.isView(data)) {
      return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    }
    var tag = Object.prototype.toString.call(data);
    if (tag === "[object ArrayBuffer]") return new Uint8Array(data);
    if (tag === "[object Blob]" || tag === "[object File]") return data;
    return null;
  }

  // src/core/zip/zip-parts.js
  var import_jszip = __toESM(require_jszip(), 1);

  // src/core/zip/store-zip-writer.js
  var CRC32_TABLE = buildCrc32Tables();
  var LOCAL_HEADER_SIGNATURE = 67324752;
  var CENTRAL_HEADER_SIGNATURE = 33639248;
  var EOCD_SIGNATURE = 101010256;
  var UTF8_FLAG = 2048;
  var VERSION_NEEDED = 20;
  var VERSION_MADE_BY = 20;
  var MAX_UINT32 = 4294967295;
  var MAX_UINT16 = 65535;
  function buildCrc32Tables() {
    var t0 = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var k = 0; k < 8; k++) {
        c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      }
      t0[i] = c >>> 0;
    }
    var t1 = new Uint32Array(256);
    var t2 = new Uint32Array(256);
    var t3 = new Uint32Array(256);
    for (var j = 0; j < 256; j++) {
      t1[j] = (t0[j] >>> 8 ^ t0[t0[j] & 255]) >>> 0;
      t2[j] = (t1[j] >>> 8 ^ t0[t1[j] & 255]) >>> 0;
      t3[j] = (t2[j] >>> 8 ^ t0[t2[j] & 255]) >>> 0;
    }
    return { t0, t1, t2, t3 };
  }
  function crc32(bytes, seed) {
    var t0 = CRC32_TABLE.t0;
    var t1 = CRC32_TABLE.t1;
    var t2 = CRC32_TABLE.t2;
    var t3 = CRC32_TABLE.t3;
    var crc = ((seed === void 0 ? 0 : seed) ^ 4294967295) >>> 0;
    var i = 0;
    var len = bytes.length;
    while (i + 4 <= len) {
      var one = (bytes[i] | bytes[i + 1] << 8 | bytes[i + 2] << 16 | bytes[i + 3] << 24) ^ crc;
      crc = (t3[one & 255] ^ t2[one >>> 8 & 255] ^ t1[one >>> 16 & 255] ^ t0[one >>> 24 & 255]) >>> 0;
      i += 4;
    }
    while (i < len) {
      crc = (crc >>> 8 ^ t0[(crc ^ bytes[i]) & 255]) >>> 0;
      i++;
    }
    return (crc ^ 4294967295) >>> 0;
  }
  var sharedTextEncoder = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
  function encodeUtf8(str) {
    str = String(str == null ? "" : str);
    if (sharedTextEncoder) return sharedTextEncoder.encode(str);
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code >= 55296 && code <= 56319 && i + 1 < str.length) {
        var next = str.charCodeAt(i + 1);
        if (next >= 56320 && next <= 57343) {
          code = 65536 + (code - 55296 << 10) + (next - 56320);
          i++;
        }
      }
      if (code < 128) out.push(code);
      else if (code < 2048) out.push(192 | code >> 6, 128 | code & 63);
      else if (code < 65536) out.push(224 | code >> 12, 128 | code >> 6 & 63, 128 | code & 63);
      else out.push(240 | code >> 18, 128 | code >> 12 & 63, 128 | code >> 6 & 63, 128 | code & 63);
    }
    return new Uint8Array(out);
  }
  function writeUint16(bytes, offset, value) {
    bytes[offset] = value & 255;
    bytes[offset + 1] = value >>> 8 & 255;
  }
  function writeUint32(bytes, offset, value) {
    bytes[offset] = value & 255;
    bytes[offset + 1] = value >>> 8 & 255;
    bytes[offset + 2] = value >>> 16 & 255;
    bytes[offset + 3] = value >>> 24 & 255;
  }
  function getDosDateTime(date) {
    date = date instanceof Date ? date : /* @__PURE__ */ new Date();
    var year = date.getFullYear();
    if (year < 1980) year = 1980;
    var dosTime = (date.getHours() & 31) << 11 | (date.getMinutes() & 63) << 5 | Math.floor(date.getSeconds() / 2) & 31;
    var dosDate = (year - 1980 & 127) << 9 | (date.getMonth() + 1 & 15) << 5 | date.getDate() & 31;
    return { dosTime, dosDate };
  }
  function createStoreZipWriter(options) {
    options = options || {};
    var now = typeof options.now === "function" ? options.now : function() {
      return /* @__PURE__ */ new Date();
    };
    var parts = [];
    var entries = [];
    var names = /* @__PURE__ */ new Set();
    var offset = 0;
    var dataBytes = 0;
    var closed = false;
    var blob = null;
    function pushEntry(name, isDirectory, size, crc, dataBlob) {
      if (closed) throw new Error("Zip writer is already closed");
      if (typeof name !== "string" || !name) throw new Error("Zip entry name must be a non-empty string");
      if (names.has(name)) throw new Error("Duplicate zip entry name: " + name);
      if (!isDirectory) {
        if (!Number.isFinite(size) || size < 0 || size > MAX_UINT32) throw new Error("Zip entry is too large: " + name);
        if (!Number.isFinite(crc)) throw new Error("Zip entry CRC is invalid: " + name);
      }
      var nameBytes = encodeUtf8(name);
      if (nameBytes.length > MAX_UINT16) throw new Error("Zip entry name is too long: " + name);
      var entrySize = isDirectory ? 0 : size;
      var headerLength = 30 + nameBytes.length;
      if (offset + headerLength + entrySize > MAX_UINT32) throw new Error("Zip archive is too large (ZIP64 is not supported)");
      var dt = getDosDateTime(now());
      var header = new Uint8Array(headerLength);
      writeUint32(header, 0, LOCAL_HEADER_SIGNATURE);
      writeUint16(header, 4, VERSION_NEEDED);
      writeUint16(header, 6, UTF8_FLAG);
      writeUint16(header, 8, 0);
      writeUint16(header, 10, dt.dosTime);
      writeUint16(header, 12, dt.dosDate);
      writeUint32(header, 14, isDirectory ? 0 : crc);
      writeUint32(header, 18, entrySize);
      writeUint32(header, 22, entrySize);
      writeUint16(header, 26, nameBytes.length);
      writeUint16(header, 28, 0);
      header.set(nameBytes, 30);
      parts.push(header);
      if (dataBlob) parts.push(dataBlob);
      names.add(name);
      entries.push({
        nameBytes,
        crc: isDirectory ? 0 : crc,
        size: entrySize,
        offset,
        dosTime: dt.dosTime,
        dosDate: dt.dosDate,
        isDirectory
      });
      offset += headerLength + entrySize;
      dataBytes += entrySize;
    }
    function addEntry(name, data, size, crc) {
      var dataBlob = null;
      if (data instanceof Blob) {
        dataBlob = data;
      } else if (data && typeof data.byteLength === "number") {
        dataBlob = data;
      }
      if (size > 0 && !dataBlob) throw new Error("Zip entry data is missing: " + name);
      pushEntry(name, false, size, crc, dataBlob);
    }
    function addDirectory(name) {
      var dirName = name.charAt(name.length - 1) === "/" ? name : name + "/";
      pushEntry(dirName, true, 0, 0, null);
    }
    function close() {
      if (closed) return blob;
      closed = true;
      var centralParts = [];
      var centralSize = 0;
      for (var i = 0; i < entries.length; i++) {
        var entry = entries[i];
        var record = new Uint8Array(46 + entry.nameBytes.length);
        writeUint32(record, 0, CENTRAL_HEADER_SIGNATURE);
        writeUint16(record, 4, VERSION_MADE_BY);
        writeUint16(record, 6, VERSION_NEEDED);
        writeUint16(record, 8, UTF8_FLAG);
        writeUint16(record, 10, 0);
        writeUint16(record, 12, entry.dosTime);
        writeUint16(record, 14, entry.dosDate);
        writeUint32(record, 16, entry.crc);
        writeUint32(record, 20, entry.size);
        writeUint32(record, 24, entry.size);
        writeUint16(record, 28, entry.nameBytes.length);
        writeUint16(record, 30, 0);
        writeUint16(record, 32, 0);
        writeUint16(record, 34, 0);
        writeUint16(record, 36, 0);
        writeUint32(record, 38, entry.isDirectory ? 16 : 0);
        writeUint32(record, 42, entry.offset);
        record.set(entry.nameBytes, 46);
        centralParts.push(record);
        centralSize += record.length;
      }
      var eocd = new Uint8Array(22);
      writeUint32(eocd, 0, EOCD_SIGNATURE);
      writeUint16(eocd, 4, 0);
      writeUint16(eocd, 6, 0);
      writeUint16(eocd, 8, entries.length);
      writeUint16(eocd, 10, entries.length);
      writeUint32(eocd, 12, centralSize);
      writeUint32(eocd, 16, offset);
      writeUint16(eocd, 20, 0);
      blob = new Blob(parts.concat(centralParts, [eocd]), { type: "application/zip" });
      return blob;
    }
    function getEntryNames() {
      return entries.map(function(entry) {
        return decodeEntryName(entry.nameBytes);
      });
    }
    function dispose() {
      parts = [];
      entries = [];
      names.clear();
      blob = null;
    }
    return {
      addEntry,
      addDirectory,
      close,
      dispose,
      getEntryCount: function() {
        return entries.length;
      },
      getDataBytes: function() {
        return dataBytes;
      },
      getEntryNames,
      isClosed: function() {
        return closed;
      }
    };
  }
  function decodeEntryName(nameBytes) {
    if (typeof TextDecoder !== "undefined") return new TextDecoder().decode(nameBytes);
    return String.fromCharCode.apply(null, nameBytes);
  }

  // src/core/zip/zip-parts.js
  function createPageEntry(data, compressionLevel) {
    var level = Number(compressionLevel) || 0;
    var normalized = normalizeZipData(data);
    if (normalized === null) return null;
    if (!level) {
      var bytes = null;
      if (typeof normalized === "string") bytes = encodeText(normalized);
      else if (normalized instanceof Uint8Array) bytes = normalized;
      else if (ArrayBuffer.isView(normalized)) bytes = new Uint8Array(normalized.buffer, normalized.byteOffset, normalized.byteLength);
      else return null;
      var crc = crc32(bytes);
      var blob = new Blob([bytes], { type: "application/octet-stream" });
      return { zipEntry: true, mode: "store", blob, size: bytes.byteLength, crc32: crc };
    }
    if (typeof normalized === "string") {
      var encoded = encodeText(normalized);
      return { zipEntry: true, mode: "deflate", data: encoded, size: encoded.byteLength };
    }
    if (normalized instanceof Uint8Array) {
      return { zipEntry: true, mode: "deflate", data: normalized, size: normalized.byteLength };
    }
    if (ArrayBuffer.isView(normalized)) {
      var view = new Uint8Array(normalized.buffer, normalized.byteOffset, normalized.byteLength);
      return { zipEntry: true, mode: "deflate", data: view, size: view.byteLength };
    }
    if (typeof normalized.size === "number") {
      return { zipEntry: true, mode: "deflate", data: normalized, size: normalized.size };
    }
    return null;
  }
  function encodeText(str) {
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(str);
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 128) out.push(code);
      else if (code < 2048) out.push(192 | code >> 6, 128 | code & 63);
      else out.push(224 | code >> 12, 128 | code >> 6 & 63, 128 | code & 63);
    }
    return new Uint8Array(out);
  }
  function isPageEntry(value) {
    if (!value) return false;
    if (value.zipEntry === true) {
      if (value.mode === "store") {
        return !!value.blob && typeof value.size === "number" && typeof value.crc32 === "number";
      }
      if (value.mode === "deflate") {
        return value.data != null && typeof value.size === "number";
      }
      return false;
    }
    return normalizeZipData(value) !== null;
  }
  function makeUniqueEntryName(name, usedLower) {
    var base = name || "file";
    var candidate = base;
    var counter = 1;
    while (usedLower.has(candidate.toLowerCase())) {
      counter++;
      var dot = base.lastIndexOf(".");
      if (dot > 0) candidate = base.slice(0, dot) + " (" + counter + ")" + base.slice(dot);
      else candidate = base + " (" + counter + ")";
    }
    usedLower.add(candidate.toLowerCase());
    return candidate;
  }
  function cloneSeenMap(seen) {
    var copy = /* @__PURE__ */ new Map();
    seen.forEach(function(value, key) {
      copy.set(key, { count: value.count });
    });
    return copy;
  }
  function createZipPartCollector(options) {
    options = options || {};
    var budgetBytes = Math.max(1, Math.floor(Number(options.budgetBytes) || ZIP_PART_MAX_BYTES));
    var compressionLevel = Math.max(0, Math.min(9, Math.floor(Number(options.compressionLevel) || 0)));
    var dirName = options.dirName || "";
    var getImageMeta = options.getImageMeta || function(index) {
      return { base: "image-" + (index + 1), prefix: "" };
    };
    var onNameAllocated = options.onNameAllocated || function() {
    };
    var onPart = options.onPart || function() {
    };
    var onRelease = options.onRelease || function() {
    };
    var onProgress = options.onProgress || null;
    var onError = options.onError || function() {
    };
    var generateConfig = createGenerateConfig({ "compression-level": compressionLevel }, "blob");
    var pending = /* @__PURE__ */ new Map();
    var seen = /* @__PURE__ */ new Map();
    var usedNames = /* @__PURE__ */ new Set();
    var nextIndex = 0;
    var partNumber = 1;
    var partsClosed = 0;
    var current2 = null;
    var saveChain = Promise.resolve();
    var chainError = null;
    var finalized = false;
    var finalizedPromise = null;
    function allocateName(index, seenMap) {
      var meta = getImageMeta(index) || {};
      var base = meta.base || "image-" + (index + 1);
      if (meta.prefix) return meta.prefix + base;
      var key = base.toLowerCase();
      var entry = seenMap.get(key);
      if (!entry) {
        seenMap.set(key, { count: 1 });
        return base;
      }
      entry.count++;
      var dot = base.lastIndexOf(".");
      return dot > 0 ? base.slice(0, dot) + " (" + entry.count + ")" + base.slice(dot) : base + " (" + entry.count + ")";
    }
    function resolveEntryName(index, seenMap, usedLower, notify) {
      var raw = allocateName(index, seenMap);
      if (notify) onNameAllocated(index, raw);
      var sanitized = sanitizeZipFileName(raw);
      if (!sanitized) sanitized = "image-" + (index + 1);
      return makeUniqueEntryName(sanitized, usedLower);
    }
    function createPartState() {
      if (!compressionLevel) return { writer: createStoreZipWriter({}), entries: [], bytes: 0, dirAdded: false };
      return { zip: new import_jszip.default(), entries: [], bytes: 0, dirAdded: false };
    }
    function ensureDirEntry(part) {
      if (part.dirAdded || !dirName) return;
      if (!compressionLevel) part.writer.addDirectory(dirName + "/");
      else part.zip.folder(dirName);
      part.dirAdded = true;
    }
    function appendToPart(part, index, name, entry) {
      var fullName = dirName ? dirName + "/" + name : name;
      ensureDirEntry(part);
      if (!compressionLevel) part.writer.addEntry(fullName, entry.blob, entry.size, entry.crc32);
      else part.zip.file(fullName, entry.data);
      part.entries.push({ index, name, entry });
      part.bytes += entry.size;
    }
    function buildPartBlob(part) {
      if (!compressionLevel) {
        var blob = part.writer.close();
        part.writer.dispose();
        return Promise.resolve(blob);
      }
      var zip = part.zip;
      return zip.generateAsync(generateConfig, onProgress).then(function(blob2) {
        part.zip = null;
        return blob2;
      });
    }
    function closeCurrentPart(isFinal) {
      var part = current2;
      current2 = null;
      if (!part) return;
      var thisPartNumber = partNumber;
      partNumber++;
      partsClosed++;
      var indices = part.entries.map(function(item) {
        return item.index;
      });
      var entryCount = part.entries.length;
      var bytes = part.bytes;
      var blobPromise;
      try {
        blobPromise = buildPartBlob(part);
      } catch (error) {
        blobPromise = Promise.reject(error);
      }
      blobPromise.catch(function() {
      });
      part.entries = null;
      var savedPart = {
        partNumber: thisPartNumber,
        multi: thisPartNumber > 1 || !isFinal,
        isFinal: !!isFinal,
        entryCount,
        bytes,
        indices,
        blob: null
      };
      saveChain = saveChain.then(function() {
        if (chainError) return null;
        return blobPromise.then(function(blob) {
          savedPart.blob = blob;
          return Promise.resolve(onPart(savedPart));
        }).then(function() {
          savedPart.blob = null;
          onRelease(indices);
        });
      }).catch(function(error) {
        if (!chainError) chainError = error;
        onError(error);
      });
    }
    function pump() {
      while (pending.has(nextIndex)) {
        var entry = pending.get(nextIndex);
        if (current2 && current2.bytes > 0 && current2.bytes + entry.size > budgetBytes) {
          closeCurrentPart(false);
        }
        if (!current2) current2 = createPartState();
        var name = resolveEntryName(nextIndex, seen, usedNames, true);
        appendToPart(current2, nextIndex, name, entry);
        pending.delete(nextIndex);
        nextIndex++;
      }
    }
    function add(index, rawEntry) {
      if (finalized) return false;
      if (index < nextIndex || pending.has(index)) return false;
      var entry = rawEntry;
      if (!entry || entry.zipEntry !== true) entry = createPageEntry(rawEntry, compressionLevel);
      if (!entry) return false;
      pending.set(index, entry);
      pump();
      return true;
    }
    function finalize() {
      if (finalizedPromise) return finalizedPromise;
      finalized = true;
      var indices = Array.from(pending.keys()).sort(function(a, b) {
        return a - b;
      });
      for (var i = 0; i < indices.length; i++) {
        var index = indices[i];
        var entry = pending.get(index);
        pending.delete(index);
        if (current2 && current2.bytes > 0 && current2.bytes + entry.size > budgetBytes) {
          closeCurrentPart(false);
        }
        if (!current2) current2 = createPartState();
        var name = resolveEntryName(index, seen, usedNames, true);
        appendToPart(current2, index, name, entry);
      }
      if (current2 && current2.entries.length > 0) {
        closeCurrentPart(true);
      } else if (partsClosed === 0) {
        var emptyPart = createPartState();
        ensureDirEntry(emptyPart);
        current2 = emptyPart;
        closeCurrentPart(true);
      } else {
        current2 = null;
      }
      finalizedPromise = saveChain.then(function() {
        if (chainError) throw chainError;
        return { saved: partsClosed > 0, parts: partsClosed };
      });
      return finalizedPromise;
    }
    function snapshot() {
      var seenCopy = cloneSeenMap(seen);
      var usedCopy = new Set(usedNames);
      var items = [];
      if (current2) {
        for (var i = 0; i < current2.entries.length; i++) {
          var item = current2.entries[i];
          items.push({ index: item.index, name: item.name, entry: item.entry });
        }
      }
      var indices = Array.from(pending.keys()).sort(function(a, b) {
        return a - b;
      });
      for (var j = 0; j < indices.length; j++) {
        var index = indices[j];
        items.push({ index, name: resolveEntryName(index, seenCopy, usedCopy, false), entry: pending.get(index) });
      }
      if (items.length === 0) return Promise.resolve(null);
      var totalBytes = items.reduce(function(sum, item2) {
        return sum + item2.entry.size;
      }, 0);
      var snapshotPartNumber = partNumber;
      var snapshotMulti = partsClosed > 0 || snapshotPartNumber > 1;
      var blobPromise;
      try {
        if (!compressionLevel) {
          var writer = createStoreZipWriter({});
          if (dirName) writer.addDirectory(dirName + "/");
          for (var k = 0; k < items.length; k++) {
            var storeEntry = items[k].entry;
            writer.addEntry(dirName ? dirName + "/" + items[k].name : items[k].name, storeEntry.blob, storeEntry.size, storeEntry.crc32);
          }
          blobPromise = Promise.resolve(writer.close());
        } else {
          var zip = new import_jszip.default();
          if (dirName) zip.folder(dirName);
          for (var n = 0; n < items.length; n++) {
            zip.file(dirName ? dirName + "/" + items[n].name : items[n].name, items[n].entry.data);
          }
          blobPromise = zip.generateAsync(generateConfig);
        }
      } catch (error) {
        return Promise.reject(error);
      }
      return blobPromise.then(function(blob) {
        return {
          blob,
          partNumber: snapshotPartNumber,
          multi: snapshotMulti,
          entryCount: items.length,
          bytes: totalBytes
        };
      });
    }
    function dispose() {
      pending.clear();
      if (current2) {
        if (current2.writer) {
          try {
            current2.writer.dispose();
          } catch (e) {
          }
        }
        current2 = null;
      }
      seen.clear();
      usedNames.clear();
    }
    return {
      compressionLevel,
      add,
      finalize,
      snapshot,
      dispose,
      getPartsClosed: function() {
        return partsClosed;
      },
      getPartNumber: function() {
        return partNumber;
      },
      getPendingCount: function() {
        return pending.size;
      }
    };
  }

  // src/core/fs/file-system-access.js
  function getWindow(win) {
    if (win !== void 0) return win;
    return typeof window !== "undefined" ? window : null;
  }
  function isFileSystemAccessSupported(win) {
    var target = getWindow(win);
    return !!(target && typeof target.showSaveFilePicker === "function");
  }
  function pickSaveFileHandle(suggestedName, win) {
    var target = getWindow(win);
    if (!target || typeof target.showSaveFilePicker !== "function") {
      return Promise.resolve(null);
    }
    var pickerResult;
    try {
      pickerResult = target.showSaveFilePicker({ suggestedName });
    } catch (error) {
      console.warn("[EHD] showSaveFilePicker failed, fallback to Blob.", error);
      return Promise.resolve(null);
    }
    return Promise.resolve(pickerResult).catch(function(error) {
      if (!error || error.name !== "AbortError") {
        console.warn("[EHD] showSaveFilePicker rejected, fallback to Blob.", error);
      }
      return null;
    });
  }
  function createFileWriter(fileHandle) {
    if (!fileHandle || typeof fileHandle.createWritable !== "function") {
      return Promise.reject(new Error("FileSystemFileHandle.createWritable is not available."));
    }
    try {
      return Promise.resolve(fileHandle.createWritable());
    } catch (error) {
      return Promise.reject(error);
    }
  }

  // src/core/zip/save.js
  var DEFAULT_REVOKE_DELAY_MS = 6e4;
  function downloadBlob(blob, filename, options) {
    options = options || {};
    var revokeDelay = options.revokeDelayMs === void 0 ? DEFAULT_REVOKE_DELAY_MS : Number(options.revokeDelayMs);
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (!(revokeDelay > 0)) revokeDelay = DEFAULT_REVOKE_DELAY_MS;
    setTimeout(function() {
      URL.revokeObjectURL(url);
    }, revokeDelay);
    return url;
  }
  function saveWithFileSystemAccess(stream, fileHandle, options) {
    options = options || {};
    var onProgress = options.onProgress;
    var onChunk = options.onChunk;
    return createFileWriter(fileHandle).then(function(writer) {
      return new Promise(function(resolve, reject) {
        var settled = false;
        var failed = false;
        var writeChain = Promise.resolve();
        function fail(error) {
          if (settled) return;
          settled = true;
          failed = true;
          try {
            stream.pause();
          } catch (e) {
          }
          var abortResult = null;
          try {
            if (writer && typeof writer.abort === "function") {
              abortResult = writer.abort();
            } else if (writer && typeof writer.close === "function") {
              abortResult = writer.close();
            }
          } catch (e) {
            abortResult = null;
          }
          Promise.resolve(abortResult).catch(function() {
          }).then(function() {
            reject(error);
          });
        }
        stream.on("data", function(chunk, meta) {
          if (failed || settled) return;
          try {
            stream.pause();
          } catch (e) {
          }
          if (onProgress) onProgress(meta);
          if (onChunk) onChunk(chunk, meta);
          writeChain = writeChain.then(function() {
            if (failed || settled) return;
            return writer.write(chunk);
          }).then(function() {
            if (failed || settled) return;
            stream.resume();
          }).catch(fail);
        });
        stream.on("error", function(error) {
          fail(error);
        });
        stream.on("end", function() {
          writeChain.then(function() {
            if (failed || settled) return;
            return writer.close();
          }).then(function() {
            if (settled) return;
            settled = true;
            resolve();
          }).catch(fail);
        });
        stream.resume();
      });
    });
  }

  // src/core/net/gm-request.js
  function resolveGmXmlHttpRequest() {
    if (typeof GM !== "undefined" && GM && typeof GM.xmlHttpRequest === "function") {
      return function(details) {
        return GM.xmlHttpRequest(details);
      };
    }
    if (typeof GM_xmlhttpRequest === "function") {
      return function(details) {
        return GM_xmlhttpRequest(details);
      };
    }
    return null;
  }
  function gmXmlHttpRequest(details) {
    var impl = resolveGmXmlHttpRequest();
    if (!impl) {
      console.error("[EHD] GM_xmlhttpRequest is not available in this userscript manager.");
      if (details && typeof details.onerror === "function") {
        setTimeout(function() {
          try {
            details.onerror({ error: "GM_xmlhttpRequest is not available", readyState: 0, status: 0, statusText: "", finalUrl: details.url || "", responseHeaders: "" });
          } catch (e) {
            console.error("[EHD] Failed to handle unavailable GM_xmlhttpRequest.", e);
          }
        }, 0);
      }
      return { abort: function() {
      } };
    }
    return impl(details);
  }
  function createRequestError(message, kind, extra) {
    var error = new Error(message);
    error.name = kind === "abort" ? "AbortError" : kind === "timeout" ? "TimeoutError" : "GMRequestError";
    error.kind = kind;
    if (extra) {
      Object.keys(extra).forEach(function(key) {
        error[key] = extra[key];
      });
    }
    return error;
  }
  function gmRequest(details) {
    details = details || {};
    var settled = false;
    var timer = null;
    var request = null;
    var resolvePromise;
    var rejectPromise;
    var promise = new Promise(function(resolve, reject) {
      resolvePromise = resolve;
      rejectPromise = reject;
    });
    function clearTimer() {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    }
    function settle(handler, value) {
      if (settled) return;
      settled = true;
      clearTimer();
      handler(value);
    }
    function callCallback(name, arg) {
      if (typeof details[name] === "function") {
        try {
          details[name](arg);
        } catch (e) {
          console.error("[EHD] Error in GM request " + name + " handler.", e);
        }
      }
    }
    function syntheticResponse(error) {
      return {
        error,
        readyState: 0,
        status: 0,
        statusText: "",
        finalUrl: details.url || "",
        responseHeaders: ""
      };
    }
    var wrapped = {};
    Object.keys(details).forEach(function(key) {
      wrapped[key] = details[key];
    });
    wrapped.onprogress = function(res) {
      if (settled) return;
      callCallback("onprogress", res);
    };
    wrapped.onload = function(res) {
      if (settled) return;
      callCallback("onload", res);
      settle(resolvePromise, res);
    };
    wrapped.onerror = function(res) {
      if (settled) return;
      var unavailable = !!(res && res.error === "GM_xmlhttpRequest is not available");
      var error = createRequestError(res && res.error || "GM request failed", "error", {
        response: res,
        retryable: !unavailable
      });
      settle(rejectPromise, error);
      callCallback("onerror", res);
    };
    wrapped.ontimeout = function(res) {
      if (settled) return;
      var error = createRequestError("GM request timed out", "timeout", { response: res });
      settle(rejectPromise, error);
      callCallback("ontimeout", res);
    };
    wrapped.onabort = function(res) {
      if (settled) return;
      var error = createRequestError("GM request aborted", "abort", { response: res });
      settle(rejectPromise, error);
      callCallback("onabort", res);
    };
    var timeout = Number(details.timeout);
    if (isFinite(timeout) && timeout > 0) {
      timer = setTimeout(function() {
        timer = null;
        if (settled) return;
        var res = syntheticResponse("timeout");
        var error = createRequestError("GM request timed out", "timeout", { response: res });
        settle(rejectPromise, error);
        callCallback("ontimeout", res);
        if (request && typeof request.abort === "function") {
          try {
            request.abort();
          } catch (e) {
          }
        }
      }, timeout);
    }
    try {
      request = gmXmlHttpRequest(wrapped);
    } catch (e) {
      var requestError = createRequestError(e && e.message || String(e), "request", {
        cause: e,
        retryable: false
      });
      settle(rejectPromise, requestError);
      callCallback("onerror", syntheticResponse(e && e.message || String(e)));
      return { promise, abort: function() {
      } };
    }
    function abort() {
      if (settled) return;
      var res = syntheticResponse("aborted");
      var error = createRequestError("GM request aborted", "abort", { response: res });
      settle(rejectPromise, error);
      callCallback("onabort", res);
      if (request && typeof request.abort === "function") {
        try {
          request.abort();
        } catch (e) {
        }
      }
    }
    return { promise, abort };
  }

  // src/core/net/fetch-page.js
  var PAGE_FETCH_TIMEOUT = 3e4;
  var PAGE_FETCH_CONCURRENCY = 3;
  function createAbortError(message) {
    var error = new Error(message || "Request aborted");
    error.name = "AbortError";
    error.kind = "abort";
    return error;
  }
  function createTimeoutError(timeout) {
    var error = new Error("Request timed out after " + timeout + "ms");
    error.name = "TimeoutError";
    error.kind = "timeout";
    return error;
  }
  function isAbortError(error) {
    return !!error && (error.kind === "abort" || error.name === "AbortError");
  }
  function fetchPageViaGm(url, options) {
    options = options || {};
    var method = options.method || "GET";
    var timeout = options.timeout === void 0 ? PAGE_FETCH_TIMEOUT : Number(options.timeout);
    if (!isFinite(timeout) || timeout < 0) timeout = 0;
    var handle = gmRequest({
      method,
      url,
      timeout,
      anonymous: false,
      headers: options.headers
    });
    var promise = handle.promise.then(function(res) {
      var status = res && res.status;
      var responseText = res && res.responseText;
      if (status !== 200 || !responseText) {
        var error = new Error("Failed to fetch page: HTTP " + status);
        error.name = "FetchPageError";
        error.kind = "http";
        error.status = status;
        error.responseText = responseText;
        error.url = url;
        throw error;
      }
      return {
        status,
        responseText,
        responseURL: res && res.finalUrl || url,
        url
      };
    }, function(error) {
      var kind = error && error.kind;
      if (kind === "abort") {
        var abortError = createAbortError();
        abortError.url = url;
        throw abortError;
      }
      if (kind === "timeout") {
        var timeoutError = createTimeoutError(timeout);
        timeoutError.url = url;
        throw timeoutError;
      }
      var networkError = new Error(error && error.message || "Network error while fetching page");
      networkError.name = "FetchPageError";
      networkError.kind = "network";
      networkError.url = url;
      networkError.cause = error;
      throw networkError;
    });
    return { promise, abort: handle.abort };
  }
  function fetchPage(url, options) {
    options = options || {};
    if (options.transport === "gm") return fetchPageViaGm(url, options);
    var method = options.method || "GET";
    var timeout = options.timeout === void 0 ? PAGE_FETCH_TIMEOUT : Number(options.timeout);
    if (!isFinite(timeout) || timeout < 0) timeout = 0;
    var xhr = new XMLHttpRequest();
    var settled = false;
    var timer = null;
    var resolvePromise;
    var rejectPromise;
    var promise = new Promise(function(resolve, reject) {
      resolvePromise = resolve;
      rejectPromise = reject;
    });
    function cleanup() {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      xhr.onload = null;
      xhr.onerror = null;
      xhr.ontimeout = null;
      xhr.onabort = null;
    }
    function settle(handler, value) {
      if (settled) return;
      settled = true;
      cleanup();
      handler(value);
    }
    function createHttpError(status, responseText) {
      var error = new Error("Failed to fetch page: HTTP " + status);
      error.name = "FetchPageError";
      error.kind = "http";
      error.status = status;
      error.responseText = responseText;
      error.url = url;
      return error;
    }
    xhr.onload = function() {
      if (settled) return;
      var status = xhr.status;
      var responseText = xhr.responseText;
      if (status !== 200 || !responseText) {
        settle(rejectPromise, createHttpError(status, responseText));
        return;
      }
      settle(resolvePromise, {
        status,
        responseText,
        responseURL: xhr.responseURL || url,
        url
      });
    };
    xhr.onerror = function() {
      if (settled) return;
      var error = new Error("Network error while fetching page");
      error.name = "FetchPageError";
      error.kind = "network";
      error.url = url;
      settle(rejectPromise, error);
    };
    xhr.ontimeout = function() {
      if (settled) return;
      var error = createTimeoutError(timeout);
      error.url = url;
      settle(rejectPromise, error);
    };
    xhr.onabort = function() {
      if (settled) return;
      settle(rejectPromise, createAbortError());
    };
    function abort() {
      if (settled) return;
      var error = createAbortError();
      error.url = url;
      settle(rejectPromise, error);
      try {
        xhr.abort();
      } catch (e) {
      }
    }
    try {
      xhr.open(method, url, true);
      if (options.headers && typeof xhr.setRequestHeader === "function") {
        Object.keys(options.headers).forEach(function(name) {
          xhr.setRequestHeader(name, options.headers[name]);
        });
      }
      if (timeout > 0) {
        xhr.timeout = timeout;
        timer = setTimeout(function() {
          timer = null;
          if (settled) return;
          var error = createTimeoutError(timeout);
          error.url = url;
          settle(rejectPromise, error);
          try {
            xhr.abort();
          } catch (e) {
          }
        }, timeout);
      }
      xhr.send(options.body === void 0 ? null : options.body);
    } catch (e) {
      var requestError = e instanceof Error ? e : new Error(String(e));
      requestError.kind = requestError.kind || "request";
      requestError.retryable = false;
      requestError.url = url;
      settle(rejectPromise, requestError);
    }
    return { promise, abort };
  }
  function fetchPageWithRetry(url, options) {
    options = options || {};
    var maxRetries = options.maxRetries === void 0 ? 0 : Math.max(0, Number(options.maxRetries) || 0);
    var attempt = 0;
    var current2 = null;
    var stopped = false;
    var settled = false;
    var resolvePromise;
    var rejectPromise;
    var promise = new Promise(function(resolve, reject) {
      resolvePromise = resolve;
      rejectPromise = reject;
    });
    function isActive2() {
      if (stopped) return false;
      if (typeof options.isActive === "function") {
        try {
          return !!options.isActive();
        } catch (e) {
          return false;
        }
      }
      return true;
    }
    function finishResolve(value) {
      if (settled) return;
      settled = true;
      resolvePromise(value);
    }
    function finishReject(error) {
      if (settled) return;
      settled = true;
      rejectPromise(error);
    }
    function handleError(error) {
      if (settled || stopped) return;
      if (isAbortError(error)) {
        stopped = true;
        finishReject(error);
        return;
      }
      if (!isActive2()) {
        stopped = true;
        finishReject(createAbortError());
        return;
      }
      if (attempt < maxRetries && !(error && error.retryable === false)) {
        attempt++;
        if (typeof options.onRetry === "function") {
          try {
            options.onRetry(attempt, error);
          } catch (e) {
            console.error("[EHD] Error in page retry handler.", e);
          }
        }
        start();
        return;
      }
      finishReject(error);
    }
    function start() {
      if (settled || stopped) return;
      if (!isActive2()) {
        finishReject(createAbortError());
        return;
      }
      var handle = fetchPage(url, options);
      current2 = handle;
      handle.promise.then(function(res) {
        if (current2 === handle) current2 = null;
        if (settled || stopped) return;
        if (!isActive2()) {
          finishReject(createAbortError());
          return;
        }
        var value;
        try {
          value = typeof options.validate === "function" ? options.validate(res) : res;
        } catch (error) {
          handleError(error);
          return;
        }
        finishResolve(value);
      }, function(error) {
        if (current2 === handle) current2 = null;
        if (settled || stopped) return;
        handleError(error);
      });
    }
    function abort() {
      if (settled) return;
      stopped = true;
      var handle = current2;
      current2 = null;
      if (handle && typeof handle.abort === "function") {
        try {
          handle.abort();
        } catch (e) {
        }
      }
      finishReject(createAbortError());
    }
    start();
    return { promise, abort };
  }
  function fetchPagesPool(count, fetchOne, options) {
    options = options || {};
    count = Math.max(0, Number(count) || 0);
    var concurrency = Math.max(1, Math.min(Number(options.concurrency) || PAGE_FETCH_CONCURRENCY, count || 1));
    var continueOnError = !!options.continueOnError;
    var results = new Array(count);
    var next = 0;
    var stopped = false;
    var settled = false;
    var active = /* @__PURE__ */ new Set();
    var resolvePool;
    var rejectPool;
    var promise = new Promise(function(resolve, reject) {
      resolvePool = resolve;
      rejectPool = reject;
    });
    function abortActive() {
      active.forEach(function(handle) {
        if (handle && typeof handle.abort === "function") {
          try {
            handle.abort();
          } catch (e) {
          }
        }
      });
      active.clear();
    }
    function fail(error) {
      if (settled) return;
      stopped = true;
      settled = true;
      abortActive();
      rejectPool(error);
    }
    function abort() {
      if (settled) return;
      stopped = true;
      settled = true;
      abortActive();
      rejectPool(createAbortError());
    }
    function worker() {
      if (stopped || settled) return Promise.resolve();
      var index = next++;
      if (index >= count) return Promise.resolve();
      var result;
      try {
        result = fetchOne(index);
      } catch (error) {
        if (continueOnError) {
          results[index] = { error };
          return worker();
        }
        fail(error);
        return Promise.resolve();
      }
      var handle = null;
      var pagePromise;
      if (result && typeof result.then === "function") {
        pagePromise = result;
      } else if (result && result.promise && typeof result.promise.then === "function") {
        handle = result;
        pagePromise = result.promise;
      } else {
        pagePromise = Promise.resolve(result);
      }
      if (handle) active.add(handle);
      return Promise.resolve(pagePromise).then(function(value) {
        if (handle) active.delete(handle);
        if (stopped || settled) return;
        results[index] = value;
        return worker();
      }, function(error) {
        if (handle) active.delete(handle);
        if (stopped || settled) return;
        if (continueOnError) {
          results[index] = { error };
          return worker();
        }
        fail(error);
      });
    }
    if (count === 0) {
      settled = true;
      resolvePool(results);
      return { promise, abort };
    }
    var workers = [];
    for (var i = 0; i < concurrency; i++) {
      workers.push(worker());
    }
    Promise.all(workers).then(function() {
      if (settled) return;
      settled = true;
      resolvePool(results);
    }, function(error) {
      fail(error);
    });
    return { promise, abort };
  }

  // src/ui/progress-table.js
  function setText(element, value) {
    var text = value == null ? "" : String(value);
    if (element.textContent !== text) element.textContent = text;
  }
  function createField(initial) {
    var field = {
      textContent: initial == null ? "" : String(initial),
      dataset: {},
      setAttribute: function(name, value) {
        this.dataset[name] = String(value);
      },
      getAttribute: function(name) {
        return Object.prototype.hasOwnProperty.call(this.dataset, name) ? this.dataset[name] : null;
      }
    };
    return field;
  }
  function updateProgress(nodeList, data) {
    if (!nodeList) return;
    if (data.name !== void 0) setText(nodeList.fileName, data.name);
    if (data.progress !== void 0 && !Number.isNaN(data.progress)) {
      var nextValue = Number(data.progress);
      if (Number.isNaN(nextValue)) nextValue = 0;
      if (nodeList.progress.value !== nextValue) nodeList.progress.value = nextValue;
    }
    if (data.progressText !== void 0) setText(nodeList.progressText, data.progressText);
    if (data.status !== void 0) setText(nodeList.statusText, data.status);
    if (data.class !== void 0) {
      var className = ["ehD-page-row", data.class == null ? "" : data.class].join(" ").trim();
      if (nodeList.current.className !== className) nodeList.current.className = className;
    }
    if (typeof nodeList.onUpdate === "function") nodeList.onUpdate(data);
  }
  function createProgressTable(deps) {
    deps = deps || {};
    var getRealIndex = deps.getRealIndex || function(index) {
      return index + 1;
    };
    var onAbort = deps.onAbort || function() {
    };
    var onNameClick = deps.onNameClick || function() {
    };
    var onUpdate = deps.onUpdate || null;
    var rowCache = /* @__PURE__ */ new Map();
    function createRow(index, name) {
      var row = {
        index,
        current: { className: "ehD-page-row" },
        fileName: createField(name),
        status: createField(""),
        statusText: createField(t("progress.waiting")),
        progress: { value: 0 },
        progressText: createField(""),
        abort: createField(t("progress.abort")),
        downloadId: void 0,
        onUpdate: onUpdate ? function(data) {
          onUpdate(index, data);
        } : null
      };
      return row;
    }
    function getRow(index, name) {
      var cached = rowCache.get(index);
      if (cached) return cached;
      var row = createRow(index, name !== void 0 ? name : "#" + getRealIndex(index));
      rowCache.set(index, row);
      return row;
    }
    function getCachedRow(index) {
      return rowCache.get(index);
    }
    function handleClick(event) {
      var target = event && event.target;
      if (!target || typeof target.closest !== "function") return;
      var abortNode = target.closest(".ehD-page-abort");
      if (abortNode) {
        var abortRow = abortNode.closest("[data-index]");
        if (!abortRow) return;
        var abortAttr = abortRow.getAttribute("data-index");
        if (abortAttr === null) return;
        var abortIndex = Number(abortAttr);
        if (!Number.isNaN(abortIndex)) onAbort(abortIndex, rowCache.get(abortIndex), event);
        return;
      }
      var nameNode = target.closest(".ehD-page-name");
      if (nameNode) {
        if (!event.ctrlKey && !event.altKey) return;
        var nameRow = nameNode.closest("[data-index]");
        if (!nameRow) return;
        var nameAttr = nameRow.getAttribute("data-index");
        if (nameAttr === null) return;
        var nameIndex = Number(nameAttr);
        if (!Number.isNaN(nameIndex)) onNameClick(nameIndex, rowCache.get(nameIndex), event);
      }
    }
    function init() {
      rowCache.clear();
    }
    function clear() {
      rowCache.clear();
    }
    return {
      init,
      clear,
      getRow,
      getCachedRow,
      handleClick,
      rowCache
    };
  }

  // src/core/download/helpers.js
  function createDownloadHelpers(deps) {
    deps = deps || {};
    var getImageList = deps.getImageList || function() {
      return [];
    };
    var getSetting = deps.getSetting || function() {
      return {};
    };
    var getRetryCount = deps.getRetryCount || function() {
      return [];
    };
    var setPauseActions = deps.setPauseActions || function() {
    };
    var log = deps.log || function() {
    };
    function logImage2(index, tag, res, requestURL) {
      var item = getImageList()[index] || {};
      console.log("[EHD] #" + (index + 1) + ": " + tag);
      console.log("[EHD] #" + (index + 1) + ": RealIndex >", item["realIndex"], " | ReadyState >", res.readyState, " | Status >", res.status, " | StatusText >", res.statusText + "\nRequest URL >", requestURL, "\nFinal URL >", res.finalUrl, "\nResposeHeaders >" + res.responseHeaders);
    }
    function markFailed2(nodeList, text, cls) {
      var index = nodeList && nodeList.index !== void 0 ? nodeList.index : -1;
      var item = index >= 0 ? getImageList()[index] || {} : {};
      log("log.page.failed", { page: item.realIndex || (index >= 0 ? index + 1 : "?"), reason: text }, "error");
      updateProgress(nodeList, {
        status: text,
        progress: "0",
        progressText: "",
        class: cls || "ehD-pt-warning",
        state: "failed",
        error: text
      });
    }
    function markSucceeded2(nodeList, index) {
      var item = getImageList()[index] || {};
      var alreadyDone = !!(nodeList && nodeList.current && nodeList.current.className && nodeList.current.className.indexOf("ehD-pt-succeed") >= 0);
      if (!alreadyDone) log("log.page.done", { page: item.realIndex || index + 1, name: item.imageName || "" }, "success");
      updateProgress(nodeList, {
        name: "#" + item["realIndex"] + ": " + item["imageName"],
        status: t("progress.success"),
        progress: "1",
        progressText: "100%",
        class: "ehD-pt-succeed",
        state: "done"
      });
    }
    function updateFinalURL2(index, res) {
      var list = getImageList();
      if (ehDownloadRegex.originalImagePattern.test(list[index]["imageURL"]) && list[index]["imageURL"] !== res.finalUrl) {
        list[index]["imageFinalURL"] = res.finalUrl;
      }
    }
    function retryPageFetch2(nodeList, index) {
      var counts = getRetryCount();
      counts[index]++;
      var item = getImageList()[index] || {};
      log("log.page.retry", { page: item.realIndex || index + 1, current: counts[index], max: getSetting()["retry-count"] }, "warn");
      updateProgress(nodeList, {
        status: t("progress.retryingPage", { current: counts[index], max: getSetting()["retry-count"] }),
        progress: "",
        progressText: "",
        class: "ehD-pt-warning",
        state: "retrying",
        retry: counts[index]
      });
    }
    function showPauseActions2(options) {
      options = options || {};
      setPauseActions({
        resetLink: options.resetLink || "",
        message: options.message || "",
        onContinue: options.onContinue || function() {
        },
        onCancel: options.onCancel || function() {
        }
      });
    }
    return {
      logImage: logImage2,
      markFailed: markFailed2,
      markSucceeded: markSucceeded2,
      updateFinalURL: updateFinalURL2,
      retryPageFetch: retryPageFetch2,
      showPauseActions: showPauseActions2
    };
  }

  // src/core/parse/image-url.js
  function parseImageUrl(url) {
    var result = {};
    if (url.includes("/om/")) {
      result.serverType = "om";
    } else if (url.includes("/h/")) {
      result.serverType = "h";
    }
    if (result.serverType === "h") {
      var pattern = url.match(ehDownloadRegex.imageUrlParse.h);
      if (!pattern) {
        return result;
      }
      var signature = pattern[1], params = pattern[2], fileName = pattern[3];
      var parsedParams = params.split(";").reduce(function(res, item) {
        var i = item.split("=");
        res[i[0]] = i[1];
        return res;
      }, {});
      var parsedSignature = signature.match(ehDownloadRegex.imageUrlParse.signature) || [];
      result.sha1 = parsedSignature[1];
      result.fileSize = parsedSignature[2];
      result.width = parsedSignature[3];
      result.height = parsedSignature[4];
      result.fileType = parsedSignature[5];
      result.fileIndex = parsedParams.fileindex;
      result.xres = parsedParams.xres === "org" ? "0" : parsedParams.xres;
      result.fileName = fileName;
    } else if (result.serverType === "om") {
      pattern = url.match(ehDownloadRegex.imageUrlParse.om);
      if (!pattern) {
        return result;
      }
      var fileIndex = pattern[1], originalSignature = pattern[2], xres = pattern[4];
      signature = pattern[3];
      fileName = pattern[5];
      var parsedOriginalSignature = originalSignature.match(ehDownloadRegex.imageUrlParse.signature) || [];
      parsedSignature = signature === "x" ? parsedOriginalSignature : signature.match(ehDownloadRegex.imageUrlParse.signature) || [];
      result.sha1 = parsedSignature[1];
      result.fileSize = parsedSignature[2];
      result.width = parsedSignature[3];
      result.height = parsedSignature[4];
      result.fileType = parsedSignature[5];
      result.originalSha1 = parsedOriginalSignature[1];
      result.originalFileSize = parsedOriginalSignature[2];
      result.originalWidth = parsedOriginalSignature[3];
      result.originalHeight = parsedOriginalSignature[4];
      result.originalFileType = parsedOriginalSignature[5];
      result.fileIndex = fileIndex;
      result.xres = xres;
      result.fileName = fileName;
    }
    return result;
  }

  // src/core/download/image-fetcher.js
  function createImageResponseHandlers(deps) {
    deps = deps || {};
    var getImageList = deps.getImageList || function() {
      return [];
    };
    var getIsPausing = deps.getIsPausing || function() {
      return false;
    };
    var setIsDownloading = deps.setIsDownloading || function() {
    };
    var setIsPausing = deps.setIsPausing || function() {
    };
    var incrementFailedCount = deps.incrementFailedCount || function() {
    };
    var decrementFetchCount = deps.decrementFetchCount || function() {
    };
    var getEmptyAudio = deps.getEmptyAudio || function() {
      return null;
    };
    var logImage2 = deps.logImage || function() {
    };
    var markFailed2 = deps.markFailed || function() {
    };
    var markSucceeded2 = deps.markSucceeded || function() {
    };
    var updateProgress2 = deps.updateProgress || function() {
    };
    var releaseResponse2 = deps.releaseResponse || function() {
    };
    var failedFetching2 = deps.failedFetching || function() {
    };
    var storeRes2 = deps.storeRes || function() {
    };
    var saveDownloaded2 = deps.saveDownloaded || function() {
    };
    var abortAllRequests2 = deps.abortAllRequests || function() {
    };
    var loadImageLimits2 = deps.loadImageLimits || function() {
    };
    var updateTotalStatus2 = deps.updateTotalStatus || function() {
    };
    var pushDialog = deps.pushDialog || function() {
    };
    var initProgressTable2 = deps.initProgressTable || function() {
    };
    var checkFailed2 = deps.checkFailed || function() {
    };
    var showPauseActions2 = deps.showPauseActions || function() {
    };
    var alertDialog = deps.alert || function() {
    };
    var getSafeName3 = deps.getSafeName || function(name) {
      return name;
    };
    var getSha1Checksum2 = deps.getSha1Checksum || getSha1Checksum;
    var hasCrypto = deps.hasCrypto || function() {
      return typeof crypto !== "undefined";
    };
    var getDownloadId = deps.getDownloadId || function() {
      return 0;
    };
    var log = deps.log || function() {
    };
    function handleEmpty(ctx) {
      var res = ctx.res;
      logImage2(ctx.index, "Empty Response (See: https://github.com/ccloli/E-Hentai-Downloader/issues/16 )", res, ctx.requestURL);
      markFailed2(ctx.nodeList, t("progress.failed.empty"), "ehD-pt-warning");
      releaseResponse2(res);
      return failedFetching2(ctx.index, ctx.nodeList);
    }
    function handleForbidden(ctx, classification) {
      var res = ctx.res;
      var tag = classification.reason === "access-denied" ? "403 Access Denied" : "An error has occurred. (403)";
      logImage2(ctx.index, tag, res, ctx.requestURL);
      markFailed2(ctx.nodeList, t("progress.failed.403"), "ehD-pt-warning");
      releaseResponse2(res);
      return failedFetching2(ctx.index, ctx.nodeList, true);
    }
    function handleQuota(ctx) {
      var res = ctx.res;
      var index = ctx.index;
      var nodeList = ctx.nodeList;
      var myId = ctx.downloadId !== void 0 ? ctx.downloadId : getDownloadId();
      logImage2(index, "Exceed Image Viewing Limits / 509 Bandwidth Exceeded", res, ctx.requestURL);
      log("log.quota", {}, "warn");
      markFailed2(nodeList, t("progress.failed.quota"), "ehD-pt-failed");
      releaseResponse2(res);
      incrementFailedCount(index);
      decrementFetchCount(index);
      updateTotalStatus2();
      if (getIsPausing()) return;
      pushDialog(t("dialog.quotaExceeded"));
      setIsPausing(true);
      updateTotalStatus2();
      var emptyAudio = getEmptyAudio();
      if (emptyAudio) {
        emptyAudio.pause();
      }
      showPauseActions2({
        resetLink: "https://e-hentai.org/home.php",
        message: t("dialog.quotaExceeded"),
        onContinue: function() {
          if (myId !== getDownloadId()) return;
          setIsPausing(false);
          initProgressTable2();
          checkFailed2();
        },
        onCancel: function() {
          if (myId !== getDownloadId()) return;
          setIsPausing(false);
          setIsDownloading(false);
          abortAllRequests2();
          saveDownloaded2();
          loadImageLimits2(true);
        }
      });
    }
    function handleIpBanned(ctx, classification) {
      var res = ctx.res;
      var index = ctx.index;
      var nodeList = ctx.nodeList;
      var myId = ctx.downloadId !== void 0 ? ctx.downloadId : getDownloadId();
      logImage2(index, "IP address banned", res, ctx.requestURL);
      log("log.ipBanned", {}, "error");
      markFailed2(nodeList, t("progress.failed.ipBanned"), "ehD-pt-failed");
      releaseResponse2(res);
      incrementFailedCount(index);
      decrementFetchCount(index);
      updateTotalStatus2();
      if (getIsPausing()) return;
      pushDialog(t("dialog.ipBanned"));
      setIsPausing(true);
      updateTotalStatus2();
      var emptyAudio = getEmptyAudio();
      if (emptyAudio) {
        emptyAudio.pause();
      }
      var expiredTime = classification.expires;
      alertDialog(t("dialog.ipBannedAlert") + (expiredTime ? "\n" + expiredTime[0] : ""));
      showPauseActions2({
        message: t("dialog.ipBanned"),
        onContinue: function() {
          if (myId !== getDownloadId()) return;
          setIsPausing(false);
          initProgressTable2();
          checkFailed2();
        },
        onCancel: function() {
          if (myId !== getDownloadId()) return;
          setIsPausing(false);
          setIsDownloading(false);
          abortAllRequests2();
          saveDownloaded2();
          loadImageLimits2(true);
        }
      });
    }
    function handleSuspended(ctx) {
      var res = ctx.res;
      var index = ctx.index;
      var nodeList = ctx.nodeList;
      logImage2(index, "Account Suspended", res, ctx.requestURL);
      log("log.suspended", {}, "error");
      markFailed2(nodeList, t("progress.failed.suspended"), "ehD-pt-failed");
      releaseResponse2(res);
      incrementFailedCount(index);
      decrementFetchCount(index);
      updateTotalStatus2();
      setIsDownloading(false);
      abortAllRequests2();
      saveDownloaded2();
      loadImageLimits2(true);
    }
    function handleBadStatus(ctx) {
      var res = ctx.res;
      var is404 = res.status === 404;
      logImage2(ctx.index, "Wrong Response Status (" + res.status + ")", res, ctx.requestURL);
      markFailed2(ctx.nodeList, t("progress.failed.status", { status: res.status }), "ehD-pt-warning");
      releaseResponse2(res);
      return failedFetching2(ctx.index, ctx.nodeList, is404);
    }
    function handleBadMime(ctx) {
      var res = ctx.res;
      logImage2(ctx.index, "Wrong Content-Type", res, ctx.requestURL);
      markFailed2(ctx.nodeList, t("progress.failed.mime"), "ehD-pt-warning");
      releaseResponse2(res);
      return failedFetching2(ctx.index, ctx.nodeList);
    }
    function handleOk(ctx) {
      var index = ctx.index;
      var nodeList = ctx.nodeList;
      var res = ctx.res;
      var requestURL = ctx.requestURL;
      var response = ctx.response;
      var imageList = getImageList();
      var myId = ctx.downloadId !== void 0 ? ctx.downloadId : getDownloadId();
      try {
        var imageName = imageList[index]["imageName"];
        if (ehDownloadRegex.resFileName.test(res.responseHeaders)) {
          imageName = getSafeName3(res.responseHeaders.match(ehDownloadRegex.resFileName)[1].trim());
        } else {
          var fileNameFromUrl = (res.finalUrl || requestURL).split("/").pop().split("?").shift();
          if (fileNameFromUrl.indexOf(".") > 0 && fileNameFromUrl.indexOf(".php") < 0) {
            imageName = getSafeName3(fileNameFromUrl);
          } else {
            imageName = imageList[index]["imageName"];
          }
        }
        imageList[index]["_imageName"] = imageList[index]["imageName"] = imageName;
      } catch (error) {
        logImage2(index, "Parse file name failed", res, requestURL);
        imageList[index]["_imageName"] = imageList[index]["imageName"];
      }
      if (hasCrypto()) {
        var parsedImageUrl = parseImageUrl(res.finalUrl || requestURL);
        var checksum = parsedImageUrl.sha1;
        if (!checksum) {
          var parsedPageUrl = imageList[index]["pageURL"].match(ehDownloadRegex.pageUrlParse) || [];
          checksum = parsedPageUrl[1];
        }
        if (checksum) {
          updateProgress2(nodeList, {
            name: "#" + imageList[index]["realIndex"] + ": " + imageList[index]["imageName"],
            status: t("progress.verifying"),
            progress: "1",
            progressText: "100%",
            state: "downloading"
          });
          getSha1Checksum2(response).then(function(hash) {
            if (myId !== getDownloadId()) {
              releaseResponse2(res);
              response = null;
              return;
            }
            if (!hash) {
              logImage2(index, "Checksum is empty", res, requestURL);
              console.log("[EHD] #" + (index + 1) + ": Expected Checksum >", checksum, " | Actual Checksum >", hash);
            } else if (hash.indexOf(checksum) !== 0) {
              logImage2(index, "Checksum mismatch", res, requestURL);
              console.log("[EHD] #" + (index + 1) + ": Expected Checksum >", checksum, " | Actual Checksum >", hash);
              markFailed2(nodeList, t("progress.failed.checksumMismatch"), "ehD-pt-warning");
              releaseResponse2(res);
              response = null;
              return failedFetching2(index, nodeList);
            }
            markSucceeded2(nodeList, index);
            storeRes2(response, index);
            releaseResponse2(res);
            response = null;
          }).catch(function(error) {
            if (myId !== getDownloadId()) {
              releaseResponse2(res);
              response = null;
              return;
            }
            logImage2(index, "Checksum failed", res, requestURL);
            console.error(error);
            markFailed2(nodeList, t("progress.failed.checksumError"), "ehD-pt-failed");
            releaseResponse2(res);
            return failedFetching2(index, nodeList);
          });
          return;
        }
      }
      markSucceeded2(nodeList, index);
      storeRes2(response, index);
      releaseResponse2(res);
      response = null;
    }
    function handleUnknownError(ctx, error) {
      var res = ctx.res;
      logImage2(ctx.index, "Unknown Error (Please send feedback)", res, ctx.requestURL);
      console.error(error);
      markFailed2(ctx.nodeList, t("progress.failed.unknown"), "ehD-pt-failed");
      releaseResponse2(res);
      return failedFetching2(ctx.index, ctx.nodeList);
    }
    function handle(classification, ctx) {
      switch (classification.kind) {
        case "empty":
          return handleEmpty(ctx);
        case "forbidden":
          return handleForbidden(ctx, classification);
        case "quota":
          return handleQuota(ctx);
        case "ip-banned":
          return handleIpBanned(ctx, classification);
        case "suspended":
          return handleSuspended(ctx);
        case "bad-status":
          return handleBadStatus(ctx);
        case "bad-mime":
          return handleBadMime(ctx);
        case "ok":
        default:
          return handleOk(ctx);
      }
    }
    return {
      handle,
      handleEmpty,
      handleForbidden,
      handleQuota,
      handleIpBanned,
      handleSuspended,
      handleBadStatus,
      handleBadMime,
      handleOk,
      handleUnknownError
    };
  }

  // src/core/state.js
  var import_jszip2 = __toESM(require_jszip(), 1);
  var state = {
    downloadId: 0,
    isDownloading: false,
    isPausing: false,
    isSaving: false,
    results: /* @__PURE__ */ new Map(),
    savedPages: /* @__PURE__ */ new Set(),
    inFlight: /* @__PURE__ */ new Set(),
    retryCount: [],
    failed: /* @__PURE__ */ new Set(),
    imageList: [],
    pageURLs: [],
    pagesRange: [],
    totalCount: 0,
    downloadedCount: 0,
    failedCount: 0,
    dirName: "",
    fileName: "",
    infoStr: "",
    zip: null,
    zipLegacy: false,
    progressTable: null,
    fetchThread: [],
    fetchPagesHandle: null,
    getAllPagesURLFin: false,
    pendingQueue: [],
    nextSlotTime: 0,
    limitsTimer: null,
    limitsLoading: false,
    limitsRequestHandle: null,
    resolutionSettingCache: null,
    resolutionLoading: false,
    sharedTextDecoder: null,
    cachedFileSize: null,
    pendingSaveHandlePromise: null,
    emptyAudio: null,
    serializedRequestPatched: false,
    visibleState: true,
    windowFocused: true,
    needNumberImages: false,
    needTitleStatus: false,
    pretitle: "",
    isTor: false,
    autoRetryRounds: 0,
    cancelRequested: false,
    currentItemId: null,
    currentContext: null,
    currentOptions: null,
    activity: { kind: "idle" },
    pageStates: [],
    downloadedBytes: 0,
    speeds: {},
    pauseActions: null,
    get status() {
      if (this.isSaving) return "saving";
      if (!this.isDownloading) return "idle";
      return this.isPausing ? "pausing" : "downloading";
    }
  };
  function resetDownloadState() {
    state.downloadId++;
    state.isDownloading = false;
    state.isPausing = false;
    state.isSaving = false;
    state.results.clear();
    state.savedPages.clear();
    state.inFlight.clear();
    state.retryCount = [];
    state.failed.clear();
    state.imageList = [];
    state.pageURLs = [];
    state.pagesRange = [];
    state.totalCount = 0;
    state.downloadedCount = 0;
    state.failedCount = 0;
    state.dirName = "";
    state.fileName = "";
    state.infoStr = "";
    state.zip = new import_jszip2.default();
    state.zipLegacy = false;
    state.progressTable = null;
    state.fetchThread = [];
    state.fetchPagesHandle = null;
    state.getAllPagesURLFin = false;
    state.pendingQueue = [];
    state.nextSlotTime = 0;
    state.autoRetryRounds = 0;
    state.cancelRequested = false;
    state.activity = { kind: "idle" };
    state.pageStates = [];
    state.downloadedBytes = 0;
    state.speeds = {};
    state.pauseActions = null;
  }
  function isActive() {
    return state.isDownloading;
  }
  function isPageDone(index) {
    return state.results.has(index) || state.savedPages.has(index);
  }

  // src/core/download/scheduler.js
  var AUTO_RETRY_ROUNDS = 1;
  function createPendingQueue(totalCount) {
    var queue = [];
    for (var i = 0; i < totalCount; i++) {
      queue.push({ index: i, mode: "page" });
    }
    return queue;
  }
  function requeuePage(entry) {
    var pos = 0;
    while (pos < state.pendingQueue.length && state.pendingQueue[pos].mode === "image") pos++;
    while (pos < state.pendingQueue.length && state.pendingQueue[pos].index < entry.index) pos++;
    state.pendingQueue.splice(pos, 0, entry);
  }
  function createScheduler(deps) {
    deps = deps || {};
    var getSetting = deps.getSetting || function() {
      return {};
    };
    var getPageData2 = deps.getPageData || function() {
    };
    var fetchOriginalImage2 = deps.fetchOriginalImage || function() {
    };
    var generateZip2 = deps.generateZip || function() {
    };
    var saveDownloaded2 = deps.saveDownloaded || function() {
    };
    var loadImageLimits2 = deps.loadImageLimits || function() {
    };
    var updateTotalStatus2 = deps.updateTotalStatus || function() {
    };
    var pushDialog = deps.pushDialog || function() {
    };
    var initProgressTable2 = deps.initProgressTable || function() {
    };
    var getProgressRow = deps.getProgressRow || function() {
      return null;
    };
    var log = deps.log || function() {
    };
    function requeueFront(entry) {
      if (entry.mode === "image") {
        state.pendingQueue.unshift(entry);
        return;
      }
      requeuePage(entry);
    }
    function requestDownload2() {
      if (!isActive() || state.isPausing) return;
      var setting2 = getSetting();
      var threadCount = Number(setting2["thread-count"]) || 5;
      var slots = threadCount - state.inFlight.size;
      while (slots > 0 && state.pendingQueue.length > 0) {
        var entry = state.pendingQueue.shift();
        var index = entry.index;
        if (isPageDone(index) || state.inFlight.has(index) || state.failed.has(index)) continue;
        slots--;
        if (entry.mode === "image") {
          state.inFlight.add(index);
          fetchOriginalImage2(index);
        } else {
          getPageData2(index);
          state.inFlight.add(index);
        }
      }
    }
    function failedFetching2(index, nodeList, forced) {
      var setting2 = getSetting();
      if (!isActive() || !state.inFlight.has(index) || isPageDone(index)) return;
      var handle = state.fetchThread[index];
      if (handle && typeof handle.abort === "function") handle.abort();
      console.log("[EHD] Index >", index + 1, " | RealIndex >", (state.imageList[index] || {})["realIndex"], " | Name >", (state.imageList[index] || {})["imageName"], " | RetryCount >", state.retryCount[index], " | DownloadedCount >", state.downloadedCount, " | FetchCount >", state.inFlight.size, " | FailedCount >", state.failedCount);
      var retryCount = state.retryCount[index] || 0;
      if (!forced && retryCount < setting2["retry-count"]) {
        state.retryCount[index] = retryCount + 1;
        if (state.isPausing) {
          state.inFlight.delete(index);
          requeueFront({ index, mode: "page" });
          updateTotalStatus2();
          return;
        }
        state.inFlight.delete(index);
        requeueFront({ index, mode: "page" });
        log("log.page.retry", { page: (state.imageList[index] || {}).realIndex || index + 1, current: retryCount + 1, max: setting2["retry-count"] }, "warn");
        requestDownload2();
        return;
      }
      updateProgress(nodeList, {
        class: "ehD-pt-failed",
        state: "failed"
      });
      if (state.imageList[index]) {
        state.imageList[index]["imageFinalURL"] = null;
      }
      state.failedCount++;
      state.failed.add(index);
      state.inFlight.delete(index);
      updateTotalStatus2();
      checkFailed2();
    }
    function checkFailed2() {
      if (!isActive()) return;
      var setting2 = getSetting();
      if (state.downloadedCount + state.failedCount < state.totalCount) {
        requestDownload2();
      } else if (state.failedCount > 0) {
        if (state.inFlight.size === 0) {
          for (var i = 0; i < state.fetchThread.length; i++) {
            if (state.fetchThread[i] && typeof state.fetchThread[i].abort === "function") state.fetchThread[i].abort();
          }
          if (state.autoRetryRounds < AUTO_RETRY_ROUNDS) {
            state.autoRetryRounds++;
            retryAllFailed();
          } else {
            var failedPages = [];
            for (var j = 0; j < state.totalCount; j++) {
              if (!isPageDone(j)) {
                failedPages.push(j + 1);
              }
            }
            pushDialog(t("dialog.fetchImagesFailed", { pages: failedPages.join(",") }));
            saveDownloaded2();
            state.isDownloading = false;
            loadImageLimits2(true);
          }
        }
      } else {
        var missing = [];
        for (var n = 0; n < state.totalCount; n++) {
          if (state.savedPages.has(n)) continue;
          if (!state.results.has(n) || !isPageEntry(state.results.get(n))) {
            missing.push(n);
          }
        }
        if (missing.length > 0) {
          for (var m = 0; m < missing.length; m++) {
            markMissingDataFailed(missing[m]);
          }
          updateTotalStatus2();
          checkFailed2();
          return;
        }
        renameImages(state.imageList, { needNumberImages: state.needNumberImages, numberSeparator: setting2["number-separator"] });
        if (state.zipLegacy) {
          var safeDirName = sanitizeZipPath(state.dirName);
          var target = safeDirName ? state.zip.folder(safeDirName) : state.zip;
          for (var k = 0; k < state.totalCount; k++) {
            var data = normalizeZipData(state.results.get(k));
            target.file(sanitizeZipFileName(state.imageList[k]["imageName"]), data);
            state.results.delete(k);
          }
          data = null;
        }
        generateZip2();
        state.isDownloading = false;
        loadImageLimits2(true);
      }
    }
    function markMissingDataFailed(index) {
      state.results.delete(index);
      state.savedPages.delete(index);
      state.failed.add(index);
      state.failedCount++;
      state.downloadedCount--;
      updateProgress(getProgressRow(index), {
        status: t("progress.failed.missingData"),
        progress: "0",
        progressText: "",
        class: "ehD-pt-failed",
        state: "failed"
      });
    }
    function retryAllFailed() {
      initProgressTable2();
      var failedIndices = Array.from(state.failed).sort(function(a, b) {
        return a - b;
      });
      for (var i = 0; i < failedIndices.length; i++) {
        state.retryCount[failedIndices[i]] = 0;
      }
      state.failed.clear();
      state.failedCount = 0;
      state.inFlight.clear();
      state.pendingQueue = failedIndices.map(function(index) {
        return { index, mode: "page" };
      });
      requestDownload2();
    }
    function retryFailedPages() {
      state.autoRetryRounds = 0;
      retryAllFailed();
    }
    return {
      requestDownload: requestDownload2,
      checkFailed: checkFailed2,
      failedFetching: failedFetching2,
      retryAllFailed,
      retryFailedPages
    };
  }

  // src/core/page-list-cache.js
  function createPageListCache(maxEntries) {
    var limit = Math.max(1, Number(maxEntries) || 1);
    var entries = /* @__PURE__ */ new Map();
    var cache = {
      get: function(key) {
        if (!entries.has(key)) return void 0;
        var value = entries.get(key);
        entries.delete(key);
        entries.set(key, value);
        return value;
      },
      set: function(key, value) {
        if (entries.has(key)) entries.delete(key);
        entries.set(key, value);
        while (entries.size > limit) {
          var oldest = entries.keys().next().value;
          entries.delete(oldest);
        }
        return cache;
      },
      has: function(key) {
        return entries.has(key);
      },
      delete: function(key) {
        return entries.delete(key);
      },
      clear: function() {
        entries.clear();
      },
      keys: function() {
        return entries.keys();
      },
      get size() {
        return entries.size;
      }
    };
    return cache;
  }

  // src/core/parse/file-size.js
  var PAGES_TEXT_RE = /(\d[\d,]*)\s*(?:pages?|页|頁|ページ|페이지|seiten|páginas|pagine|страниц)(?![a-z])/i;
  var PAGES_LABEL_RE = /(?:pages?|页数|頁數|ページ数|페이지\s*수|页|頁|ページ|페이지|seiten|páginas|pagine|страниц)\s*[:：]?\s*(\d[\d,]*)/i;
  var IMAGE_COUNT_RE = /(\d[\d,]*)\s*(?:images?|张图片|張圖片|张图像|張圖像|张图|張圖|张|張|枚|장|画像|이미지|Bilder|imágenes|immagini|изображений)(?![a-z])/i;
  var SIZE_TEXT_RE = /([\d.]+)\s*(Gi?B|Mi?B|Ki?B)/i;
  function parseFileSizeAndLength(gddText, gpcText) {
    var gdd = String(gddText || "");
    var gpc = String(gpcText || "");
    var sizeText = ((gdd.split("File Size:")[1] || "").split("Length:")[0] || "").trim();
    var gddLengthText = ((gdd.split("Length:")[1] || "").split("page")[0] || "").trim();
    var gpcPageText = (gpc.split("of").pop().split("images").shift() || "").trim();
    var sizeKB;
    if (/Gi?B/.test(sizeText)) sizeKB = (parseFloat(sizeText) + 0.01) * 1024 * 1024;
    else if (/Mi?B/.test(sizeText)) sizeKB = (parseFloat(sizeText) + 0.01) * 1024;
    else sizeKB = parseFloat(sizeText);
    if (!isFinite(sizeKB) || !sizeKB) {
      var sizeMatch = gdd.match(SIZE_TEXT_RE);
      if (sizeMatch) {
        var sizeValue = parseFloat(sizeMatch[1]);
        var unit = sizeMatch[2].toLowerCase();
        if (unit === "gib" || unit === "gb") sizeKB = (sizeValue + 0.01) * 1024 * 1024;
        else if (unit === "mib" || unit === "mb") sizeKB = (sizeValue + 0.01) * 1024;
        else sizeKB = sizeValue;
      }
    }
    if (!isFinite(sizeKB)) sizeKB = 0;
    var page = Number(gddLengthText);
    if (!isFinite(page) || !page) {
      var gddPageMatch = gdd.match(PAGES_TEXT_RE) || gdd.match(PAGES_LABEL_RE);
      if (gddPageMatch) page = Number(gddPageMatch[1].replace(/,/g, ""));
    }
    if (!isFinite(page) || !page) page = Number(gpcPageText);
    if (!isFinite(page) || !page) {
      var gpcPageMatch = gpc.match(PAGES_TEXT_RE) || gpc.match(IMAGE_COUNT_RE);
      if (gpcPageMatch) page = Number(gpcPageMatch[1].replace(/,/g, ""));
    }
    if (!isFinite(page)) page = 0;
    return { sizeKB, sizeMB: sizeKB / 1024, size: sizeKB * 1024, page };
  }

  // src/core/parse/listing.js
  var GALLERY_PATH_RE = /\/g\/(\d+)\/([0-9a-f]{10})\/?$/i;
  var GALLERY_HREF_RE = /\/g\/(\d+)\/([0-9a-f]{10})\/?/i;
  var PAGES_RE = /^(\d[\d,]*)\s*(?:pages?|p|页|頁|ページ|페이지|seiten|páginas|pagine|страниц)$/i;
  var PAGES_TEXT_RE2 = /(\d[\d,]*)\s*(?:pages?|p|页|頁|ページ|페이지|seiten|páginas|pagine|страниц)(?![a-z])/i;
  var PAGES_LABEL_RE2 = /(?:pages?|页|頁|ページ|페이지|seiten|páginas|pagine|страниц)\s*[:：]?\s*(\d[\d,]*)/i;
  function trimText(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  }
  function resolveUrl(href, baseUrl) {
    try {
      var base = baseUrl || (typeof location !== "undefined" ? location.href : void 0);
      return new URL(href, base).href;
    } catch (e) {
      return String(href || "");
    }
  }
  function hostOf2(url) {
    try {
      return new URL(url).hostname;
    } catch (e) {
      return "";
    }
  }
  function parseGalleryRefFromUrl(url) {
    if (!url) return null;
    var parsed;
    try {
      parsed = new URL(url, typeof location !== "undefined" ? location.href : void 0);
    } catch (e) {
      return null;
    }
    var match = parsed.pathname.match(GALLERY_PATH_RE);
    if (!match) return null;
    var gid = match[1];
    var token = match[2].toLowerCase();
    var normalized = parsed.origin + "/g/" + gid + "/" + token + "/";
    return {
      gid,
      token,
      url: normalized,
      host: parsed.hostname
    };
  }
  function isGalleryUrl(url) {
    return !!parseGalleryRefFromUrl(url);
  }
  function isListingDoc(doc) {
    if (!doc || typeof doc.querySelector !== "function") return false;
    return !!doc.querySelector("table.itg, div.itg.gld, div.itg");
  }
  function pickImgSrc(img) {
    if (!img) return "";
    var dataSrc = img.getAttribute("data-src");
    var src = img.getAttribute("src");
    if (dataSrc && dataSrc.indexOf("data:") !== 0) return dataSrc;
    if (src && src.indexOf("data:") !== 0) return src;
    return "";
  }
  function findGalleryLink(item) {
    return item.querySelector('td.gl3c.glname a[href*="/g/"]') || item.querySelector('td.gl3c a[href*="/g/"]') || item.querySelector('td.gl3m.glname a[href*="/g/"]') || item.querySelector('td.gl3m a[href*="/g/"]') || item.querySelector('.gl4e a[href*="/g/"]') || item.querySelector('.gl4t a[href*="/g/"]') || item.querySelector('.gl3t a[href*="/g/"]') || item.querySelector('a[href*="/g/"]');
  }
  function findTitle(item, link) {
    var titleNode = item.querySelector("td.gl3c .glink") || item.querySelector(".gl4e .glink") || item.querySelector(".gl4t.glname") || item.querySelector(".glink");
    var title = trimText(titleNode && titleNode.textContent);
    if (!title) title = trimText(link.getAttribute("title"));
    if (!title) {
      var img = item.querySelector("img[alt]");
      if (img) title = trimText(img.getAttribute("alt"));
    }
    return title;
  }
  function parsePagesText(text, allowBare) {
    var normalized = trimText(text);
    var match = normalized.match(PAGES_TEXT_RE2) || normalized.match(PAGES_LABEL_RE2);
    if (!match && allowBare) match = normalized.match(/(\d[\d,]*)/);
    if (!match) return null;
    var pages = Number(match[1].replace(/,/g, ""));
    return isFinite(pages) ? pages : null;
  }
  function findPages(item) {
    var divs = item.querySelectorAll("div");
    for (var i = 0; i < divs.length; i++) {
      var text = trimText(divs[i].textContent);
      var match = text.match(PAGES_RE);
      if (match) {
        var pages = Number(match[1].replace(/,/g, ""));
        return isFinite(pages) ? pages : null;
      }
    }
    var gl5t = item.querySelector(".gl5t");
    if (gl5t) {
      var nodes = gl5t.querySelectorAll("div, span, a");
      for (var j = 0; j < nodes.length; j++) {
        var parsed = parsePagesText(nodes[j].textContent, false);
        if (parsed !== null) return parsed;
      }
      var direct = item.querySelector(".gl5t > div:nth-child(2) > div:nth-child(2)");
      if (direct) {
        var directPages = parsePagesText(direct.textContent, true);
        if (directPages !== null) return directPages;
      }
      var link = item.querySelector('a[href*="/g/"]');
      var gidMatch = link ? (link.getAttribute("href") || "").match(/\/g\/(\d+)\//) : null;
      console.log("[EHD] Listing page count not found for gid " + (gidMatch ? gidMatch[1] : "?") + ": " + trimText(gl5t.textContent));
    }
    return null;
  }
  function findCategory(item) {
    var node = item.querySelector("td.gl1c .cn") || item.querySelector("td.gl1c .cs") || item.querySelector("td.gl1m .cs") || item.querySelector("td.gl1m .cn") || item.querySelector("td.gl2e .cn") || item.querySelector("td.gl2e .cs") || item.querySelector(".gl5t .cs") || item.querySelector(".gl5t .cn") || item.querySelector(".cn") || item.querySelector(".cs");
    return trimText(node && node.textContent);
  }
  function findUploader(item) {
    var node = item.querySelector('td.gl4c a[href*="/uploader/"]') || item.querySelector('td.gl5m a[href*="/uploader/"]') || item.querySelector('td.gl2e a[href*="/uploader/"]') || item.querySelector('a[href*="/uploader/"]');
    return trimText(node && node.textContent);
  }
  function findPosted(item) {
    var node = item.querySelector('[id^="posted_"]');
    return trimText(node && node.textContent);
  }
  function findThumb(item, baseUrl) {
    var img = item.querySelector("td.gl2c img[data-src], td.gl2c img[src], td.gl2m img[data-src], td.gl2m img[src], td.gl1e img[data-src], td.gl1e img[src], .gl3t img[data-src], .gl3t img[src]") || item.querySelector("img[data-src], img[src]");
    var candidate = pickImgSrc(img);
    return candidate ? resolveUrl(candidate, baseUrl) : "";
  }
  function parseListingItem(item, baseUrl, seen, result) {
    var link = findGalleryLink(item);
    if (!link) return;
    var href = link.getAttribute("href") || "";
    var match = href.match(GALLERY_HREF_RE);
    if (!match) return;
    var gid = match[1];
    var token = match[2].toLowerCase();
    if (seen[gid]) return;
    var title = findTitle(item, link);
    if (!title) return;
    var url = resolveUrl(href, baseUrl);
    var ref = parseGalleryRefFromUrl(url);
    if (ref) url = ref.url;
    seen[gid] = true;
    result.push({
      gid,
      token,
      url,
      host: hostOf2(url),
      title,
      pages: findPages(item),
      category: findCategory(item),
      uploader: findUploader(item),
      posted: findPosted(item),
      thumb: findThumb(item, baseUrl)
    });
  }
  function parseListingRows(doc, baseUrl) {
    if (!doc || typeof doc.querySelectorAll !== "function") return [];
    var result = [];
    var seen = {};
    var rows = doc.querySelectorAll("table.itg tr");
    for (var i = 0; i < rows.length; i++) {
      parseListingItem(rows[i], baseUrl, seen, result);
    }
    var items = doc.querySelectorAll("div.itg.gld > div.gl1t, div.itg > div.gl1t");
    for (var j = 0; j < items.length; j++) {
      parseListingItem(items[j], baseUrl, seen, result);
    }
    return result;
  }

  // src/core/gallery-context.js
  function resolveUrl2(href, baseUrl) {
    try {
      return new URL(href, baseUrl).href;
    } catch (e) {
      return String(href || "");
    }
  }
  function createContextError(kind, message) {
    var error = new Error(message || "Failed to load gallery context");
    error.name = "GalleryContextError";
    error.kind = kind || "unknown";
    return error;
  }
  function textOf(doc, selector) {
    if (!doc || typeof doc.querySelector !== "function") return "";
    var node = doc.querySelector(selector);
    return node ? String(node.textContent || "").trim() : "";
  }
  function parsePx(value) {
    if (value === void 0 || value === null) return null;
    var text = String(value).trim();
    if (!text) return null;
    var match = text.match(/^(-?\d+(?:\.\d+)?)px$/i);
    if (match) return Number(match[1]);
    if (/^-?0$/.test(text)) return 0;
    return null;
  }
  function parseBackgroundStyle(styleText, baseUrl) {
    var style = String(styleText || "");
    if (!style) return null;
    var urlMatch = style.match(/url\(\s*(['"]?)(.*?)\1\s*\)/i);
    var rawUrl = urlMatch ? String(urlMatch[2] || "").trim() : "";
    if (rawUrl.indexOf("data:") === 0) rawUrl = "";
    var widthMatch = style.match(/(?:^|;)\s*width\s*:\s*([^;]+)/i);
    var heightMatch = style.match(/(?:^|;)\s*height\s*:\s*([^;]+)/i);
    var w = parsePx(widthMatch && widthMatch[1]);
    var h = parsePx(heightMatch && heightMatch[1]);
    var x = 0;
    var y = 0;
    var hasPos = false;
    var posMatch = style.match(/(?:^|;)\s*background-position\s*:\s*([^;]+)/i);
    var posText = posMatch ? posMatch[1] : "";
    if (posText) hasPos = true;
    if (!posText && urlMatch) {
      var afterUrl = style.slice(urlMatch.index + urlMatch[0].length);
      var tokens = afterUrl.split(/\s+/);
      var pxTokens = [];
      for (var i = 0; i < tokens.length && pxTokens.length < 2; i++) {
        var token = tokens[i].replace(/;+$/, "");
        if (!token) continue;
        if (/^-?\d+(?:\.\d+)?px$/i.test(token) || /^-?0$/.test(token)) pxTokens.push(token);
        else if (pxTokens.length > 0) break;
      }
      if (pxTokens.length) {
        posText = pxTokens.join(" ");
        hasPos = true;
      }
    }
    var posTokens = posText.trim().split(/\s+/).filter(Boolean);
    if (posTokens.length >= 1) {
      var px = parsePx(posTokens[0]);
      if (px !== null) x = Math.abs(px);
    }
    if (posTokens.length >= 2) {
      var py = parsePx(posTokens[1]);
      if (py !== null) y = Math.abs(py);
    }
    return {
      url: rawUrl ? resolveUrl2(rawUrl, baseUrl) : "",
      x,
      y,
      w: w && w > 0 ? w : 0,
      h: h && h > 0 ? h : 0,
      hasPos
    };
  }
  function parseStyledThumb(container, baseUrl) {
    if (!container || typeof container.getAttribute !== "function") return { thumb: "", sprite: null };
    var styles = [];
    var ownStyle = container.getAttribute("style");
    if (ownStyle) styles.push(ownStyle);
    if (typeof container.querySelectorAll === "function") {
      var styled = container.querySelectorAll("[style]");
      for (var i = 0; i < styled.length; i++) styles.push(styled[i].getAttribute("style"));
    }
    var urlCandidate = null;
    var geometry = null;
    var pos = null;
    for (var s = 0; s < styles.length; s++) {
      var parsed = parseBackgroundStyle(styles[s], baseUrl);
      if (!parsed) continue;
      if (parsed.url && !urlCandidate) urlCandidate = parsed;
      if (parsed.w > 0 && parsed.h > 0 && !geometry) geometry = parsed;
      if (parsed.hasPos && !pos) pos = parsed;
      if (parsed.url && parsed.w > 0 && parsed.h > 0) {
        return { thumb: parsed.url, sprite: { x: parsed.x, y: parsed.y, w: parsed.w, h: parsed.h } };
      }
    }
    if (urlCandidate) {
      if (geometry) {
        var x = pos ? pos.x : urlCandidate.hasPos ? urlCandidate.x : geometry.x;
        var y = pos ? pos.y : urlCandidate.hasPos ? urlCandidate.y : geometry.y;
        return { thumb: urlCandidate.url, sprite: { x, y, w: geometry.w, h: geometry.h } };
      }
      return { thumb: urlCandidate.url, sprite: null };
    }
    return { thumb: "", sprite: null };
  }
  function parsePageTitleName(title) {
    var text = String(title || "").trim();
    if (!text) return "";
    var match = text.match(/^(?:Page\s+|第\s*|페이지\s*)?\d+\s*(?:页|頁|ページ|페이지)?\s*[:：]\s*(.*)$/i);
    if (match) return match[1].trim();
    if (/^(?:Page\s+|第\s*|페이지\s*)?\d+\s*(?:页|頁|ページ|페이지)?$/i.test(text)) return "";
    return text;
  }
  function pickImgSrc2(img) {
    if (!img) return "";
    var dataSrc = img.getAttribute("data-src");
    var src = img.getAttribute("src");
    if (dataSrc && dataSrc.indexOf("data:") !== 0) return dataSrc;
    if (src && src.indexOf("data:") !== 0) return src;
    return "";
  }
  function parseGdtCellWidth(doc) {
    if (!doc || typeof doc.querySelector !== "function") return 0;
    var gdt = doc.querySelector("#gdt");
    if (!gdt) return 0;
    var classes = String(gdt.getAttribute("class") || "").split(/\s+/);
    if (classes.indexOf("gt100") >= 0) return 100;
    if (classes.indexOf("gt200") >= 0) return 200;
    if (classes.indexOf("gt400") >= 0) return 400;
    return 0;
  }
  function sheetPitch(xs) {
    var sorted = [];
    for (var i = 0; i < xs.length; i++) sorted.push(Number(xs[i]) || 0);
    sorted.sort(function(a, b) {
      return a - b;
    });
    var diffs = [];
    for (var j = 1; j < sorted.length; j++) {
      var diff = sorted[j] - sorted[j - 1];
      if (diff > 0.5) diffs.push(diff);
    }
    if (!diffs.length) return 0;
    var best = 0;
    var bestCount = 0;
    for (var k = 0; k < diffs.length; k++) {
      var count = 0;
      for (var m = 0; m < diffs.length; m++) {
        if (Math.abs(diffs[m] - diffs[k]) <= diffs[k] * 0.02) count++;
      }
      if (count > bestCount || count === bestCount && diffs[k] < best) {
        best = diffs[k];
        bestCount = count;
      }
    }
    return best;
  }
  function inferSheetCellBase(pitch, maxW) {
    if (pitch > 0) {
      var canonical = [100, 200, 400];
      for (var i = 0; i < canonical.length; i++) {
        if (Math.abs(pitch - canonical[i]) <= canonical[i] * 0.02) return canonical[i];
      }
      if (pitch > 200 * 1.02) return 200;
      if (pitch < 100 * 0.98) return 100;
      return pitch > 150 ? 200 : 100;
    }
    if (maxW > 200 * 1.05) return 200;
    return 0;
  }
  function gridCellIndex(x, base, gridStep, preferScaled) {
    var unscaledIndex = Math.max(0, Math.round(x / base));
    var unscaledError = Math.abs(x - unscaledIndex * base) / base;
    if (!gridStep || Math.abs(gridStep - base) <= 0.5) return unscaledIndex;
    var scaledIndex = Math.max(0, Math.round(x / gridStep));
    var scaledError = Math.abs(x - scaledIndex * gridStep) / gridStep;
    if (scaledError > 0.02 && unscaledError <= 0.02) return unscaledIndex;
    if (unscaledError > 0.02 && scaledError <= 0.02) return scaledIndex;
    if (preferScaled) return scaledError <= unscaledError + 1e-3 ? scaledIndex : unscaledIndex;
    return scaledError < unscaledError - 1e-3 ? scaledIndex : unscaledIndex;
  }
  function modeValue(values) {
    var best = null;
    var bestCount = 0;
    for (var i = 0; i < values.length; i++) {
      var count = 0;
      for (var j = 0; j < values.length; j++) {
        if (values[j] === values[i]) count++;
      }
      if (count > bestCount || count === bestCount && (best === null || values[i] < best)) {
        best = values[i];
        bestCount = count;
      }
    }
    return best;
  }
  function detectSheetScales(pages, cellWidth) {
    var sheets = {};
    for (var i = 0; i < pages.length; i++) {
      var page = pages[i];
      var sprite = page && page.sprite;
      if (!sprite) continue;
      var w = Number(sprite.w) || 0;
      var h = Number(sprite.h) || 0;
      if (w <= 0 || h <= 0) continue;
      var key = page.thumb || "";
      if (!sheets[key]) sheets[key] = { entries: [] };
      sheets[key].entries.push({
        page,
        pos: sheets[key].entries.length,
        x: Math.max(0, Number(sprite.x) || 0),
        y: Math.max(0, Number(sprite.y) || 0),
        w,
        h
      });
    }
    var detected = {};
    Object.keys(sheets).forEach(function(key2) {
      var entries = sheets[key2].entries;
      var xs = [];
      var maxW = 0;
      for (var e = 0; e < entries.length; e++) {
        xs.push(entries[e].x);
        if (entries[e].w > maxW) maxW = entries[e].w;
      }
      var pitch = sheetPitch(xs);
      var base = cellWidth || inferSheetCellBase(pitch, maxW);
      if (!base) return;
      var pitchScale = pitch > 0 ? pitch / base : 0;
      var widthScale = maxW / base;
      var xScaled = pitchScale > 0 && Math.abs(pitchScale - 1) > 0.02;
      var sizeScale = 1;
      if (widthScale > 1.05) {
        sizeScale = xScaled && pitchScale > 1.05 && Math.abs(pitchScale - widthScale) <= pitchScale * 0.15 ? pitchScale : widthScale;
      }
      var gridStep = base;
      if (sizeScale > 1.05) gridStep = base * sizeScale;
      else if (xScaled) gridStep = base * pitchScale;
      var positioned = [];
      for (var p = 0; p < entries.length; p++) {
        if (entries[p].x > 0.5) positioned.push(entries[p]);
      }
      var offset = null;
      if (positioned.length) {
        var offsets = [];
        for (var q = 0; q < positioned.length; q++) {
          var entry = positioned[q];
          var positionedScaled = sizeScale !== 1 && entry.w > base * 1.02;
          offsets.push(gridCellIndex(entry.x, base, gridStep, positionedScaled) - entry.pos);
        }
        offset = modeValue(offsets);
      }
      detected[key2] = {
        entries,
        base,
        sizeScale,
        gridStep,
        scaled: sizeScale !== 1 || xScaled,
        hasPositioned: positioned.length > 0,
        offset
      };
    });
    return detected;
  }
  function normalizeGallerySprites(pages, doc) {
    if (!pages || !pages.length) return pages;
    var sheets = detectSheetScales(pages, parseGdtCellWidth(doc));
    Object.keys(sheets).forEach(function(key) {
      var sheet = sheets[key];
      for (var i = 0; i < sheet.entries.length; i++) {
        var entry = sheet.entries[i];
        var page = entry.page;
        var sprite = page.sprite;
        var placeholder = entry.x <= 0.5;
        var cellScaled = sheet.sizeScale !== 1 && entry.w > sheet.base * 1.02;
        var cellIndex;
        if (!placeholder) {
          if (!sheet.scaled) continue;
          cellIndex = gridCellIndex(entry.x, sheet.base, sheet.gridStep, cellScaled);
        } else if (sheet.hasPositioned && sheet.offset !== null) {
          cellIndex = Math.max(0, entry.pos + sheet.offset);
        } else if (sheet.scaled) {
          cellIndex = entry.pos;
        } else {
          continue;
        }
        var x = cellIndex * sheet.base;
        var y = cellScaled ? Math.max(0, Math.round(entry.y / sheet.sizeScale)) : entry.y;
        var w = cellScaled ? Math.max(1, Math.round(entry.w / sheet.sizeScale)) : entry.w;
        var h = cellScaled ? Math.max(1, Math.round(entry.h / sheet.sizeScale)) : entry.h;
        if (x === sprite.x && y === (Number(sprite.y) || 0) && w === sprite.w && h === sprite.h) continue;
        page.sprite = { x, y, w, h };
      }
    });
    return pages;
  }
  function parseGalleryPages(doc, baseUrl) {
    if (!doc || typeof doc.querySelectorAll !== "function") return [];
    var links = doc.querySelectorAll("#gdt a[href]");
    var pages = [];
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var href = a.getAttribute("href") || "";
      if (!href || href === "#" || /^javascript:/i.test(href)) continue;
      var img = a.querySelector("img");
      var imgThumb = img ? pickImgSrc2(img) : "";
      var name = "";
      var styledThumb = parseStyledThumb(a, baseUrl);
      var thumb = "";
      var sprite = null;
      if (styledThumb.sprite) {
        thumb = styledThumb.thumb;
        sprite = styledThumb.sprite;
      } else if (imgThumb) {
        thumb = imgThumb;
      } else if (styledThumb.thumb) {
        thumb = styledThumb.thumb;
      }
      var styled = a.querySelectorAll("[style]");
      for (var s = 0; s < styled.length; s++) {
        var styledTitle = parsePageTitleName(styled[s].getAttribute("title"));
        if (styledTitle) {
          name = styledTitle;
          break;
        }
      }
      if (!name && img) name = String(img.getAttribute("alt") || img.getAttribute("title") || "").trim();
      if (!name) name = parsePageTitleName(a.getAttribute("title"));
      var page = {
        index: pages.length + 1,
        name,
        thumb: thumb ? resolveUrl2(thumb, baseUrl) : "",
        url: resolveUrl2(href, baseUrl)
      };
      if (sprite) page.sprite = sprite;
      pages.push(page);
    }
    return normalizeGallerySprites(pages, doc);
  }
  function parseCoverThumb(doc, baseUrl) {
    if (!doc || typeof doc.querySelector !== "function") return { thumb: "", sprite: null };
    var gd1 = doc.querySelector("#gd1");
    if (gd1) {
      var styledThumb = parseStyledThumb(gd1, baseUrl);
      if (styledThumb.thumb) return { thumb: styledThumb.thumb, sprite: styledThumb.sprite };
      var coverImg = gd1.querySelector("img");
      if (coverImg) {
        var picked = pickImgSrc2(coverImg);
        if (picked) return { thumb: resolveUrl2(picked, baseUrl), sprite: null };
      }
    }
    var pages = parseGalleryPages(doc, baseUrl);
    if (pages.length && pages[0].thumb) {
      return { thumb: pages[0].thumb, sprite: pages[0].sprite || null };
    }
    var gdtImg = doc.querySelector("#gdt img");
    if (gdtImg) {
      var gdtPicked = pickImgSrc2(gdtImg);
      if (gdtPicked) return { thumb: resolveUrl2(gdtPicked, baseUrl), sprite: null };
    }
    return { thumb: "", sprite: null };
  }
  function readTags(doc) {
    var tags = [];
    if (!doc || typeof doc.querySelectorAll !== "function") return tags;
    var rows = doc.querySelectorAll("#taglist tr");
    for (var i = 0; i < rows.length; i++) {
      var tds = rows[i].querySelectorAll("td");
      if (tds.length < 2) continue;
      var links = tds[1].querySelectorAll("a");
      for (var j = 0; j < links.length; j++) {
        var text = String(links[j].textContent || "").trim();
        if (text) tags.push(text);
      }
    }
    return tags;
  }
  function createGalleryContext(doc, ref) {
    ref = ref || {};
    var gdd = doc && typeof doc.getElementById === "function" ? doc.getElementById("gdd") : null;
    var gpc = doc && typeof doc.querySelector === "function" ? doc.querySelector(".gpc") : null;
    var fileInfo = parseFileSizeAndLength(gdd ? gdd.textContent : "", gpc ? gpc.textContent : "");
    var pageList = parseGalleryPages(doc, ref.url);
    var pageCount = fileInfo.page || pageList.length || 0;
    var thumbPageCount = parseGalleryPageCount(doc);
    var cover = parseCoverThumb(doc, ref.url);
    var mpvUrl = "";
    if (ref.url) {
      try {
        mpvUrl = new URL("/mpv/" + ref.gid + "/" + ref.token + "/", ref.url).href;
      } catch (e) {
      }
    }
    var liveDoc = typeof document !== "undefined" ? document : null;
    return {
      ref,
      doc,
      isLive: !!doc && doc === liveDoc,
      gid: ref.gid || "",
      token: ref.token || "",
      url: ref.url || "",
      host: ref.host || "",
      title: textOf(doc, "#gn"),
      subtitle: textOf(doc, "#gj"),
      category: textOf(doc, "#gdc .cs"),
      uploader: textOf(doc, "#gdn"),
      pages: pageCount,
      pageList,
      pageIndex: 0,
      pageCount: thumbPageCount,
      tags: readTags(doc),
      posted: getPostedTime(doc),
      fileSizeKB: fileInfo.sizeKB,
      fileSizeMB: fileInfo.sizeMB,
      size: fileInfo.size,
      thumb: cover.thumb,
      thumbSprite: cover.sprite,
      mpvUrl
    };
  }
  function parseGalleryPageCount(doc) {
    if (!doc || typeof doc.querySelectorAll !== "function") return 1;
    var max = 0;
    var cells = doc.querySelectorAll(".ptt td");
    for (var i = 0; i < cells.length; i++) {
      var text = String(cells[i].textContent || "").trim();
      if (/^\d+$/.test(text)) {
        var n = Number(text);
        if (n > max) max = n;
      }
    }
    var links = doc.querySelectorAll(".ptt a[href]");
    for (var j = 0; j < links.length; j++) {
      var href = links[j].getAttribute("href") || "";
      var match = href.match(/[?&]p=(\d+)/);
      if (match) {
        var p = Number(match[1]) + 1;
        if (p > max) max = p;
      }
    }
    return max > 0 ? max : 1;
  }
  function getPageIndexFromLocation(loc) {
    var href = loc && loc.href ? loc.href : typeof location !== "undefined" ? location.href : "";
    var match = String(href || "").match(/[?&]p=(\d+)/);
    return match ? Number(match[1]) : 0;
  }
  function parseGalleryPageDoc(html) {
    if (!html) throw createContextError("empty", "Empty gallery page");
    var parsedDoc;
    try {
      parsedDoc = new DOMParser().parseFromString(html, "text/html");
    } catch (e) {
      throw createContextError("parse", "Failed to parse gallery page");
    }
    if (!parsedDoc || !parsedDoc.querySelector("#gn")) {
      throw createContextError("login", "Unable to read gallery page; make sure you are logged in to exhentai.org");
    }
    return parsedDoc;
  }
  function isAbortError2(error) {
    return !!error && (error.kind === "abort" || error.name === "AbortError");
  }
  function waitForNextPage(ms, isActive2) {
    return new Promise(function(resolve, reject) {
      if (ms <= 0) {
        resolve();
        return;
      }
      function checkActive() {
        if (typeof isActive2 !== "function") return true;
        try {
          return !!isActive2();
        } catch (e) {
          return false;
        }
      }
      if (!checkActive()) {
        reject(createContextError("abort", "Request aborted"));
        return;
      }
      if (typeof isActive2 !== "function") {
        setTimeout(resolve, ms);
        return;
      }
      var remaining = ms;
      function tick() {
        if (!checkActive()) {
          reject(createContextError("abort", "Request aborted"));
          return;
        }
        var step = Math.min(100, remaining);
        remaining -= step;
        if (remaining <= 0) {
          resolve();
          return;
        }
        setTimeout(tick, step);
      }
      setTimeout(tick, Math.min(100, remaining));
    });
  }
  function loadRemainingPages(basePages, ref, deps, basePageIndex, pageCount, transport, fetchPage2) {
    var indices = [];
    for (var i = 0; i < pageCount; i++) {
      if (i !== basePageIndex) indices.push(i);
    }
    if (!indices.length) return Promise.resolve(basePages);
    var pagesByIndex = {};
    pagesByIndex[basePageIndex] = basePages || [];
    var delayMs = deps.pageDelayMs === void 0 ? PAGE_THUMB_LOAD_DELAY_MS : Math.max(0, Number(deps.pageDelayMs) || 0);
    function fetchPageAt(pageIndex) {
      var pageUrl = ref.url + "?p=" + pageIndex;
      return fetchPage2(pageUrl, {
        transport,
        timeout: 3e4,
        maxRetries: deps.maxRetries === void 0 ? 1 : deps.maxRetries,
        isActive: deps.isActive
      });
    }
    function fetchPageOnce(pageIndex) {
      var handle;
      try {
        handle = fetchPageAt(pageIndex);
      } catch (error) {
        return Promise.reject(error);
      }
      return handle.promise.catch(function(error) {
        if (isAbortError2(error)) throw error;
        var retryHandle;
        try {
          retryHandle = fetchPageAt(pageIndex);
        } catch (retryError) {
          throw retryError;
        }
        return retryHandle.promise;
      });
    }
    function mergePages() {
      var merged = [];
      for (var p = 0; p < pageCount; p++) {
        var list = pagesByIndex[p] || [];
        for (var j = 0; j < list.length; j++) {
          var page = list[j];
          var copy = { index: merged.length + 1, name: page.name, thumb: page.thumb, url: page.url };
          if (page.sprite) copy.sprite = page.sprite;
          merged.push(copy);
        }
      }
      return merged;
    }
    var chain = Promise.resolve();
    indices.forEach(function(pageIndex) {
      chain = chain.then(function() {
        if (typeof deps.isActive === "function") {
          var active = false;
          try {
            active = !!deps.isActive();
          } catch (e) {
            active = false;
          }
          if (!active) throw createContextError("abort", "Request aborted");
        }
        return waitForNextPage(delayMs, deps.isActive);
      }).then(function() {
        return fetchPageOnce(pageIndex);
      }).then(function(res) {
        var pageUrl = ref.url + "?p=" + pageIndex;
        var parsedDoc = parseGalleryPageDoc(res && res.responseText);
        pagesByIndex[pageIndex] = parseGalleryPages(parsedDoc, pageUrl);
      });
    });
    return chain.then(mergePages);
  }
  function loadGalleryContext(ref, deps) {
    deps = deps || {};
    var doc = deps.doc || (typeof document !== "undefined" ? document : null);
    var loc = deps.location || (typeof location !== "undefined" ? location : null);
    var fetchPage2 = deps.fetchPage || fetchPageWithRetry;
    if (!ref || !ref.url) {
      return Promise.reject(createContextError("missing-url", "Missing gallery URL"));
    }
    if (doc && loc) {
      var currentRef = parseGalleryRefFromUrl(loc.href);
      if (currentRef && currentRef.gid === String(ref.gid) && currentRef.token === String(ref.token).toLowerCase()) {
        var liveCtx = createGalleryContext(doc, currentRef);
        liveCtx.isLive = true;
        liveCtx.pageIndex = getPageIndexFromLocation(loc);
        if (!deps.allPages) return Promise.resolve(liveCtx);
        var livePageCount = parseGalleryPageCount(doc);
        if (livePageCount <= 1) return Promise.resolve(liveCtx);
        var liveTransport = deps.transport || "xhr";
        return loadRemainingPages(liveCtx.pageList || [], currentRef, deps, getPageIndexFromLocation(loc), livePageCount, liveTransport, fetchPage2).then(function(pages) {
          liveCtx.pageList = pages;
          return liveCtx;
        });
      }
    }
    var sameOrigin = false;
    try {
      sameOrigin = !!(loc && new URL(ref.url, loc.href).origin === loc.origin);
    } catch (e) {
    }
    var transport = deps.transport || (sameOrigin ? "xhr" : "gm");
    var handle = fetchPage2(ref.url, {
      transport,
      timeout: 3e4,
      maxRetries: deps.maxRetries === void 0 ? 1 : deps.maxRetries,
      isActive: deps.isActive
    });
    return handle.promise.then(function(res) {
      var parsedDoc = parseGalleryPageDoc(res && res.responseText);
      var ctx = createGalleryContext(parsedDoc, ref);
      if (!deps.allPages) return ctx;
      var pageCount = parseGalleryPageCount(parsedDoc);
      if (pageCount <= 1) return ctx;
      return loadRemainingPages(ctx.pageList || [], ref, deps, 0, pageCount, transport, fetchPage2).then(function(pages) {
        ctx.pageList = pages;
        return ctx;
      });
    });
  }

  // src/core/page-list-loader.js
  function isAbortError3(error) {
    return !!error && (error.kind === "abort" || error.name === "AbortError");
  }
  function copyPage(page) {
    var copy = { index: page.index, name: page.name, thumb: page.thumb, url: page.url };
    if (page.sprite) copy.sprite = page.sprite;
    return copy;
  }
  function createPageListLoader(ref, deps) {
    deps = deps || {};
    var delayMs = deps.pageDelayMs === void 0 ? PAGE_THUMB_LOAD_DELAY_MS : Math.max(0, Number(deps.pageDelayMs) || 0);
    var fetchPage2 = deps.fetchPage || fetchPageWithRetry;
    var maxRetries = deps.maxRetries === void 0 ? 1 : deps.maxRetries;
    var onUpdate = typeof deps.onUpdate === "function" ? deps.onUpdate : function() {
    };
    var onError = typeof deps.onError === "function" ? deps.onError : function() {
    };
    var isActive2 = function() {
      if (stopped) return false;
      if (typeof deps.isActive !== "function") return true;
      try {
        return !!deps.isActive();
      } catch (e) {
        return false;
      }
    };
    var stopped = false;
    var started = false;
    var startedPromise = null;
    var baseContext = null;
    var requestedPage = 1;
    var basePageIndex = 0;
    var pagesByThumb = {};
    var loadedThumbs = {};
    var loadingThumbs = {};
    var failedThumbs = {};
    var timer = null;
    var timerThumb = -1;
    var inFlight = null;
    var lastFetchAt = 0;
    var state2 = {
      loading: true,
      error: "",
      pages: [],
      complete: false,
      totalPages: 0,
      pageCount: 0,
      perPage: 0,
      loadedThumbs: {},
      activeThumb: 0
    };
    function thumbPageFor(pageNumber) {
      var page = Math.max(1, Number(pageNumber) || 1);
      if (state2.perPage > 0) return Math.max(0, Math.floor((page - 1) / state2.perPage));
      if (state2.pageCount > 1 && state2.totalPages > 0) return Math.max(0, Math.floor((page - 1) / Math.ceil(state2.totalPages / state2.pageCount)));
      return 0;
    }
    function pageStart(thumb, list) {
      if (state2.pageCount > 1 && thumb === state2.pageCount - 1 && state2.totalPages > 0) {
        return Math.max(0, state2.totalPages - list.length);
      }
      if (!state2.perPage) state2.perPage = list.length;
      return thumb * state2.perPage;
    }
    function rebuildPages() {
      var merged = [];
      var count = state2.pageCount || 1;
      for (var q = 0; q < count; q++) {
        var list = pagesByThumb[q];
        if (!list) continue;
        var start2 = pageStart(q, list);
        for (var i = 0; i < list.length; i++) {
          var copy = copyPage(list[i]);
          copy.index = start2 + i + 1;
          merged.push(copy);
        }
      }
      merged.sort(function(a, b) {
        return a.index - b.index;
      });
      state2.pages = merged;
    }
    function isAllLoaded() {
      var count = state2.pageCount || 1;
      for (var q = 0; q < count; q++) {
        if (!loadedThumbs[q]) return false;
      }
      return true;
    }
    function clearTimer() {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      timerThumb = -1;
    }
    function syncState() {
      var active = thumbPageFor(requestedPage);
      state2.activeThumb = active;
      state2.complete = isAllLoaded();
      state2.loading = !state2.complete && !state2.error && (!!inFlight || timer !== null || !loadedThumbs[active]);
      var copy = {};
      Object.keys(loadedThumbs).forEach(function(key) {
        copy[key] = true;
      });
      state2.loadedThumbs = copy;
    }
    function notify() {
      syncState();
      onUpdate(state2);
    }
    function fetchThumb(thumb) {
      var pageUrl = ref.url + "?p=" + thumb;
      var handle;
      try {
        handle = fetchPage2(pageUrl, {
          transport: deps.transport,
          timeout: 3e4,
          maxRetries,
          isActive: isActive2
        });
      } catch (error) {
        return { promise: Promise.reject(error), abort: null };
      }
      var promise = handle.promise.then(function(res) {
        var parsedDoc = parseGalleryPageDoc(res && res.responseText);
        return parseGalleryPages(parsedDoc, pageUrl);
      });
      return { promise, abort: handle.abort };
    }
    function startFetch(thumb) {
      if (stopped || !isActive2()) return false;
      if (inFlight) return false;
      if (loadedThumbs[thumb] || loadingThumbs[thumb]) return false;
      if (thumb < 0 || state2.pageCount > 0 && thumb >= state2.pageCount) return false;
      clearTimer();
      loadingThumbs[thumb] = true;
      delete failedThumbs[thumb];
      lastFetchAt = Date.now();
      var handle = null;
      var promise;
      try {
        handle = fetchThumb(thumb);
        promise = handle.promise;
      } catch (error) {
        promise = Promise.reject(error);
      }
      inFlight = { thumb, handle, promise };
      notify();
      promise.then(function(pages) {
        if (!inFlight || inFlight.promise !== promise) return;
        inFlight = null;
        delete loadingThumbs[thumb];
        if (stopped) return;
        if (!isActive2()) {
          stop();
          return;
        }
        loadedThumbs[thumb] = true;
        delete failedThumbs[thumb];
        pagesByThumb[thumb] = (pages || []).map(copyPage);
        rebuildPages();
        state2.error = "";
        update();
        notify();
      }, function(error) {
        if (!inFlight || inFlight.promise !== promise) return;
        inFlight = null;
        delete loadingThumbs[thumb];
        if (stopped) return;
        if (isAbortError3(error)) return;
        if (!isActive2()) return;
        var active = thumbPageFor(requestedPage);
        if (!state2.pages.length || thumb === active) {
          state2.error = error && error.message || "network";
          clearTimer();
          notify();
          onError(error);
          return;
        }
        failedThumbs[thumb] = true;
        update();
        notify();
      });
      return true;
    }
    function scheduleLookahead(thumb) {
      if (stopped || !isActive2()) return;
      if (loadedThumbs[thumb] || loadingThumbs[thumb] || failedThumbs[thumb]) return;
      if (thumb < 0 || state2.pageCount > 0 && thumb >= state2.pageCount) return;
      if (timer !== null) {
        if (timerThumb === thumb) return;
        clearTimer();
      }
      var wait = Math.max(0, delayMs - (Date.now() - lastFetchAt));
      if (wait <= 0) {
        startFetch(thumb);
        return;
      }
      timerThumb = thumb;
      timer = setTimeout(function() {
        timer = null;
        var target = timerThumb;
        timerThumb = -1;
        if (stopped || !isActive2()) return;
        if (target !== thumbPageFor(requestedPage) + 1) {
          update();
          return;
        }
        if (!startFetch(target)) update();
      }, wait);
    }
    function update() {
      if (stopped || !started || !state2.pageCount) return;
      var active = thumbPageFor(requestedPage);
      if (!loadedThumbs[active] && !loadingThumbs[active] && !failedThumbs[active]) {
        startFetch(active);
        return;
      }
      var next = active + 1;
      if (next < state2.pageCount && !loadedThumbs[next] && !loadingThumbs[next]) {
        if (!failedThumbs[next]) scheduleLookahead(next);
        else if (timer !== null && timerThumb !== next) clearTimer();
      } else if (timer !== null && timerThumb !== next) {
        clearTimer();
      }
    }
    function ensure(pageNumber) {
      var page = Math.max(1, Math.round(Number(pageNumber) || 1));
      var changed = page !== requestedPage;
      requestedPage = page;
      if (changed) {
        var active = thumbPageFor(page);
        if (failedThumbs[active]) delete failedThumbs[active];
      }
      update();
    }
    function start() {
      if (started) return startedPromise;
      started = true;
      lastFetchAt = Date.now();
      notify();
      startedPromise = loadGalleryContext(ref, {
        doc: deps.doc,
        location: deps.location,
        fetchPage: fetchPage2,
        transport: deps.transport,
        maxRetries,
        isActive: isActive2
      }).then(function(ctx) {
        if (stopped) return state2;
        if (!isActive2()) {
          stop();
          return state2;
        }
        baseContext = ctx || null;
        var baseList = ctx && ctx.pageList || [];
        state2.totalPages = Number(ctx && ctx.pages) || baseList.length || 0;
        basePageIndex = Math.max(0, Number(ctx && ctx.pageIndex) || 0);
        var pageCount = Math.max(1, Number(ctx && ctx.pageCount) || 1);
        if (pageCount <= 1 && basePageIndex === 0 && baseList.length > 0 && state2.totalPages > baseList.length) {
          pageCount = Math.ceil(state2.totalPages / baseList.length);
        }
        if (pageCount <= basePageIndex) pageCount = basePageIndex + 1;
        state2.pageCount = pageCount;
        loadedThumbs[basePageIndex] = true;
        pagesByThumb[basePageIndex] = baseList.map(copyPage);
        rebuildPages();
        state2.error = "";
        update();
        notify();
        return state2;
      }, function(error) {
        if (stopped) return state2;
        if (isAbortError3(error)) {
          stop();
          return state2;
        }
        state2.error = error && error.message || "network";
        state2.loading = false;
        onUpdate(state2);
        onError(error);
        return state2;
      });
      return startedPromise;
    }
    function stop() {
      if (stopped) return;
      stopped = true;
      clearTimer();
      if (inFlight && inFlight.handle && typeof inFlight.handle.abort === "function") {
        try {
          inFlight.handle.abort();
        } catch (e) {
        }
      }
      inFlight = null;
      loadingThumbs = {};
    }
    return {
      start,
      ensure,
      stop,
      getContext: function() {
        return baseContext;
      },
      getState: function() {
        return state2;
      },
      isStopped: function() {
        return stopped;
      }
    };
  }

  // src/core/viewer-image.js
  function createViewerImageError(kind, message, extra) {
    var error = new Error(message || "Viewer image error");
    error.name = "ViewerImageError";
    error.kind = kind || "unknown";
    if (extra) {
      Object.keys(extra).forEach(function(key) {
        error[key] = extra[key];
      });
    }
    return error;
  }
  function revokeViewerImageEntry(entry) {
    if (!entry || !entry.objectUrl) return;
    var revoke = entry.revokeObjectURL || (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function" ? URL.revokeObjectURL.bind(URL) : null);
    if (!revoke) return;
    try {
      revoke(entry.objectUrl);
    } catch (e) {
    }
  }
  function createViewerImageCache(maxEntries, maxBytes) {
    var limit = maxEntries === void 0 || maxEntries === null ? VIEWER_IMAGE_CACHE_MAX_ENTRIES : Math.max(1, Number(maxEntries) || 1);
    var byteLimit = maxBytes === void 0 || maxBytes === null ? VIEWER_IMAGE_CACHE_MAX_BYTES : Math.max(0, Number(maxBytes) || 0);
    var entries = /* @__PURE__ */ new Map();
    var totalBytes = 0;
    function entryBytes(entry) {
      var size = entry && Number(entry.size);
      return isFinite(size) && size > 0 ? size : 0;
    }
    function get(key) {
      if (!entries.has(key)) return null;
      var entry = entries.get(key);
      entries.delete(key);
      entries.set(key, entry);
      return entry;
    }
    function set(key, entry) {
      if (entries.has(key)) {
        var previous = entries.get(key);
        entries.delete(key);
        totalBytes -= entryBytes(previous);
        if (previous !== entry) revokeViewerImageEntry(previous);
      }
      entries.set(key, entry);
      totalBytes += entryBytes(entry);
      while (entries.size > limit || byteLimit > 0 && totalBytes > byteLimit && entries.size > 1) {
        var oldestKey = entries.keys().next().value;
        var oldest = entries.get(oldestKey);
        entries.delete(oldestKey);
        totalBytes -= entryBytes(oldest);
        revokeViewerImageEntry(oldest);
      }
      return entry;
    }
    function remove(key) {
      if (!entries.has(key)) return false;
      var entry = entries.get(key);
      entries.delete(key);
      totalBytes -= entryBytes(entry);
      revokeViewerImageEntry(entry);
      return true;
    }
    function clear() {
      entries.forEach(function(entry) {
        revokeViewerImageEntry(entry);
      });
      entries.clear();
      totalBytes = 0;
    }
    return {
      get,
      set,
      delete: remove,
      clear,
      has: function(key) {
        return entries.has(key);
      },
      size: function() {
        return entries.size;
      },
      bytes: function() {
        return totalBytes;
      },
      maxEntries: limit,
      maxBytes: byteLimit
    };
  }
  function inferMimeFromUrl(url) {
    var path = String(url || "").split(/[?#]/)[0];
    var match = path.match(/\.([a-z0-9]+)$/i);
    var ext = match ? match[1].toLowerCase() : "";
    if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
    if (ext === "png") return "image/png";
    if (ext === "gif") return "image/gif";
    if (ext === "webp") return "image/webp";
    if (ext === "bmp") return "image/bmp";
    if (ext === "avif") return "image/avif";
    if (ext === "tif" || ext === "tiff") return "image/tiff";
    if (ext === "apng") return "image/apng";
    return "";
  }
  function decodeResponseText(response, mimeParts) {
    if (!response || !mimeParts || mimeParts[0] !== "text") return "";
    try {
      if (typeof TextDecoder !== "undefined") return new TextDecoder().decode(response);
    } catch (e) {
    }
    return "";
  }
  function handlePromise(handle) {
    if (handle && handle.promise && typeof handle.promise.then === "function") return handle.promise;
    return handle;
  }
  function loadViewerFullImage(page, options) {
    options = options || {};
    if (!page || !page.url) {
      return {
        promise: Promise.reject(createViewerImageError("missing-page", "Missing page URL")),
        abort: function() {
        }
      };
    }
    var fetchPageFn = options.fetchPage || fetchPageWithRetry;
    var parseFn = options.parseImagePage || parseImagePage;
    var requestFn = options.gmRequest || gmRequest;
    var classifyFn = options.classifyImageResponse || classifyImageResponse;
    var createObjectURL = options.createObjectURL || (typeof URL !== "undefined" && typeof URL.createObjectURL === "function" ? URL.createObjectURL.bind(URL) : null);
    var revokeObjectURL = options.revokeObjectURL || (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function" ? URL.revokeObjectURL.bind(URL) : null);
    var timeout = options.timeout === void 0 ? 3e4 : Number(options.timeout);
    var mode = options.mode === "resample" ? "resample" : "full";
    var fallbackOnQuota = mode === "full" && options.fallbackOnQuota !== false;
    var aborted = false;
    var pageHandle = null;
    var imageHandle = null;
    var promise = new Promise(function(resolve, reject) {
      function rejectAbort() {
        reject(createViewerImageError("abort", "Aborted"));
      }
      function parseHtml(html, forceResized) {
        var parsed;
        try {
          parsed = parseFn(html, {
            isLoggedIn: !!options.isLoggedIn,
            forceAsLogin: false,
            forceResized,
            neverSendNL: false,
            prevNextNL: null
          });
        } catch (error) {
          throw createViewerImageError("parse", "Failed to parse image page", { cause: error });
        }
        if (!parsed || !parsed.imageURL) {
          throw createViewerImageError("parse", "Failed to parse image page");
        }
        return parsed;
      }
      function requestImage(imageURL) {
        var handle;
        try {
          handle = requestFn({
            method: "GET",
            url: imageURL,
            responseType: "arraybuffer",
            timeout,
            headers: {
              Referer: page.url,
              "X-Alt-Referer": page.url
            }
          });
        } catch (error) {
          return Promise.reject(error);
        }
        imageHandle = handle;
        return handlePromise(handle).then(function(imageRes) {
          if (aborted) throw createViewerImageError("abort", "Aborted");
          if (!imageRes || imageRes.status !== 200) {
            throw createViewerImageError("http", "HTTP " + (imageRes && imageRes.status), { status: imageRes && imageRes.status });
          }
          var response = imageRes.response;
          if (!response) throw createViewerImageError("empty", "Empty image response");
          var headerMatch = String(imageRes.responseHeaders || "").match(/content-type:\s*([^\r\n;]+)/i);
          var mimeText = headerMatch ? headerMatch[1].trim() : inferMimeFromUrl(imageURL);
          var mimeParts = mimeText ? mimeText.split("/") : ["image", ""];
          var responseText = decodeResponseText(response, mimeParts);
          var classification = classifyFn(imageRes, responseText, mimeParts);
          if (classification && classification.kind && classification.kind !== "ok") {
            var kind = classification.kind === "bad-status" ? "http" : classification.kind === "bad-mime" ? "mime" : classification.kind;
            throw createViewerImageError(kind, "Image request failed: " + classification.kind, {
              status: imageRes.status,
              classification
            });
          }
          var blob = new Blob([response], { type: mimeText || "image/jpeg" });
          var objectUrl = "";
          if (createObjectURL) {
            try {
              objectUrl = createObjectURL(blob);
            } catch (e) {
              objectUrl = "";
            }
          }
          return {
            src: objectUrl || imageURL,
            imageURL,
            objectUrl,
            revokeObjectURL,
            pageURL: page.url,
            mode,
            fallback: false,
            size: response.byteLength || 0
          };
        });
      }
      try {
        pageHandle = fetchPageFn(page.url, {
          transport: options.transport || "gm",
          timeout,
          maxRetries: options.maxRetries === void 0 ? 1 : options.maxRetries,
          isActive: options.isActive
        });
      } catch (error) {
        reject(error);
        return;
      }
      handlePromise(pageHandle).then(function(res) {
        if (aborted) {
          rejectAbort();
          return;
        }
        var html = res && res.responseText;
        var parsed;
        try {
          parsed = parseHtml(html, mode === "resample");
        } catch (error) {
          reject(error);
          return;
        }
        requestImage(parsed.imageURL).then(function(entry) {
          resolve(entry);
        }, function(error) {
          if (aborted) {
            rejectAbort();
            return;
          }
          if (error && error.kind === "quota" && fallbackOnQuota) {
            var fallbackParsed;
            try {
              fallbackParsed = parseHtml(html, true);
            } catch (parseError) {
              reject(error);
              return;
            }
            requestImage(fallbackParsed.imageURL).then(function(entry) {
              entry.fallback = true;
              entry.mode = "resample";
              resolve(entry);
            }, function(fallbackError) {
              if (aborted) {
                rejectAbort();
                return;
              }
              if (fallbackError && fallbackError.kind === "quota") reject(error);
              else reject(fallbackError);
            });
            return;
          }
          reject(error);
        });
      }, function(error) {
        reject(error);
      });
    });
    function abort() {
      if (aborted) return;
      aborted = true;
      if (pageHandle && typeof pageHandle.abort === "function") {
        try {
          pageHandle.abort();
        } catch (e) {
        }
      }
      if (imageHandle && typeof imageHandle.abort === "function") {
        try {
          imageHandle.abort();
        } catch (e) {
        }
      }
    }
    return { promise, abort };
  }

  // src/ui/visibility.js
  function createVisibilityHandler(deps) {
    deps = deps || {};
    var getState = deps.getState || function() {
      return {};
    };
    var getDocument = deps.getDocument || function() {
      return document;
    };
    var onVisible = deps.onVisible || function() {
    };
    var onTitleChange = deps.onTitleChange || function() {
    };
    function handleVisibilityChange() {
      var state2 = getState();
      var doc = getDocument();
      var isHidden = !!(doc && doc.hidden);
      state2.visibleState = !isHidden;
      onTitleChange();
      var emptyAudio = state2.emptyAudio;
      if (!emptyAudio) return;
      if (isHidden && (state2.isDownloading && !state2.isPausing || state2.isSaving)) {
        var playPromise = emptyAudio.play();
        if (playPromise && typeof playPromise.catch === "function") playPromise.catch(function() {
        });
      } else {
        emptyAudio.pause();
        onVisible();
      }
    }
    return { handleVisibilityChange };
  }

  // src/core/parse/cost.js
  function preCalculateCost(input) {
    var resolutionSetting = input.resolutionSetting || {};
    var size = input.size;
    var page = input.page;
    var perCost = RESOLUTION_COST[resolutionSetting.resolution || 0];
    if ((resolutionSetting.withoutHentaiAtHome || 0) > 1) {
      perCost += 10;
    }
    var leastCost = page * perCost;
    var normalCost = Math.ceil(size / 1e5 + page * (1 + perCost));
    var cost = leastCost;
    var gp = Math.ceil(size / 1e5) * 2 + page;
    var isUsingGP = false;
    var isUsingOriginal = !input.forceResized && !input.isTor;
    if (isUsingOriginal) {
      if (input.isGPRequired) {
        isUsingGP = true;
      }
      if (!isUsingGP) {
        cost = normalCost;
      } else {
        cost = leastCost + " + " + gp + " GP";
      }
    }
    return {
      cost,
      normalCost,
      leastCost,
      perCost,
      gp,
      isUsingOriginal,
      isUsingGP
    };
  }

  // src/core/cost-estimate.js
  function estimateCost(input) {
    input = input || {};
    var pages = Number(input.pages) || 0;
    if (pages <= 0) return null;
    var totalPages = Number(input.totalPages) || 0;
    var hasSelection = typeof input.selectedPages === "number" && isFinite(input.selectedPages) && totalPages > 0;
    var effectivePages = hasSelection ? input.selectedPages : pages;
    if (effectivePages <= 0) return null;
    var sizeKB = Number(input.sizeKB) || 0;
    var estimated = !(sizeKB > 0);
    var size = estimated ? effectivePages * ESTIMATED_PAGE_SIZE_MB * 1024 * 1024 : sizeKB * 1024;
    if (!estimated && hasSelection && input.selectedPages < totalPages) {
      size = size * input.selectedPages / totalPages;
    }
    var now = input.now;
    var posted = input.posted || new Date(now === void 0 ? Date.now() : now).toISOString();
    var gpRequired = isGPRequired(now, posted);
    var result = preCalculateCost({
      resolutionSetting: input.resolutionSetting || {},
      size,
      page: effectivePages,
      forceResized: !!input.forceResized,
      isTor: !!input.isTor,
      isGPRequired: gpRequired
    });
    return {
      cost: result.cost,
      normalCost: result.normalCost,
      leastCost: result.leastCost,
      perCost: result.perCost,
      gp: result.gp,
      isUsingOriginal: result.isUsingOriginal,
      isUsingGP: result.isUsingGP,
      estimated
    };
  }

  // src/core/derived-cache.js
  function optionsKey(options) {
    if (!options) return "";
    var excluded = Array.isArray(options.excludedPages) && options.excludedPages.length ? options.excludedPages.join(",") : "";
    return [options.range || "", excluded, options.fileName || "", options.dirName || ""].join("\0");
  }
  function envKey(env) {
    var res = env.resolutionSetting || {};
    return [
      env.forceResized ? 1 : 0,
      env.isTor ? 1 : 0,
      res.resolution || 0,
      res.withoutHentaiAtHome || 0,
      res.originalImages ? 1 : 0,
      res.mpvAvailable ? 1 : 0,
      env.setting && env.setting["download-image"] || "",
      env.setting && env.setting["file-name"] || "",
      env.setting && env.setting["dir-name"] || ""
    ].join("\0");
  }
  function createDerivedCache(deps) {
    deps = deps || {};
    var countSelected = deps.countSelectedPages || countSelectedPages;
    var estimate = deps.estimateCost || estimateCost;
    var outputName = deps.computeOutputName || computeOutputName;
    var gpRequired = deps.isGPRequired || isGPRequired;
    var cache = /* @__PURE__ */ new WeakMap();
    function read(owner, key, compute) {
      var entry = cache.get(owner);
      if (entry && entry.key === key) return entry.value;
      var value = compute();
      cache.set(owner, { key, value });
      return value;
    }
    function buildKey(meta, options, total, sizeKB, env) {
      var posted = meta.posted || "";
      var now = env.now === void 0 ? Date.now() : env.now;
      return [
        meta.gid || "",
        meta.token || "",
        meta.title || "",
        meta.subtitle || "",
        meta.category || "",
        meta.uploader || "",
        Number(sizeKB) || 0,
        posted,
        total,
        gpRequired(now, posted || new Date(now).toISOString()) ? 1 : 0,
        optionsKey(options),
        envKey(env)
      ].join("");
    }
    function costOf(meta, total, sizeKB, selectedPages, env) {
      return estimate({
        pages: total,
        selectedPages,
        totalPages: total,
        sizeKB,
        posted: meta.posted,
        resolutionSetting: env.resolutionSetting,
        forceResized: env.forceResized,
        isTor: env.isTor,
        now: env.now
      });
    }
    function getItem(item, env) {
      var total = Number(item.totalPages || item.pages) || 0;
      var options = item.options;
      var key = buildKey(item, options, total, item.sizeKB, env);
      return read(item, key, function() {
        var selectedPages = countSelected(options, total);
        return {
          selectedPages,
          cost: costOf(item, total, item.sizeKB, selectedPages, env),
          outputName: outputName(item, options, env.setting)
        };
      });
    }
    function getListing(ref, options, env) {
      var total = Number(ref.pages) || 0;
      var key = buildKey(ref, options, total, ref.sizeKB, env);
      return read(ref, key, function() {
        var selectedPages = total > 0 ? countSelected(options || {}, total) : 0;
        return {
          selectedPages,
          cost: costOf(ref, total, ref.sizeKB, selectedPages, env),
          outputName: outputName(ref, options, env.setting)
        };
      });
    }
    function getCurrent(ctx, options, env) {
      var total = Number(ctx.pages) || 0;
      var key = buildKey(ctx, options, total, ctx.fileSizeKB, env);
      return read(ctx, key, function() {
        var selectedPages = countSelected(options, total);
        return {
          selectedPages,
          cost: costOf(ctx, total, ctx.fileSizeKB, selectedPages, env)
        };
      });
    }
    return {
      getItem,
      getListing,
      getCurrent
    };
  }

  // src/core/download-log.js
  var DEFAULT_LOG_LIMIT = 200;
  function createDownloadLog(options) {
    options = options || {};
    var limit = Math.max(1, Number(options.limit) || DEFAULT_LOG_LIMIT);
    var now = options.now || function() {
      return Date.now();
    };
    var entries = [];
    var seq = 0;
    function add(key, params, level) {
      if (!key) return null;
      var entry = {
        id: ++seq,
        timestamp: now(),
        key: String(key),
        params: params && typeof params === "object" ? params : {},
        level: level || "info"
      };
      entries.push(entry);
      if (entries.length > limit) entries.splice(0, entries.length - limit);
      return entry;
    }
    function clear() {
      entries.length = 0;
    }
    function list() {
      return entries.slice();
    }
    function size() {
      return entries.length;
    }
    return {
      add,
      clear,
      list,
      size,
      limit
    };
  }

  // src/core/queue-runner.js
  var FAILURE_REASONS = ["network", "cancelled", "partial"];
  var PROGRESS_PATCH_FIELDS = {
    progress: true,
    downloaded: true,
    failed: true,
    totalPages: true,
    selectedPages: true,
    speed: true,
    sizeMB: true,
    pages: true
  };
  function isProgressPatch(patch) {
    if (!patch || typeof patch !== "object") return false;
    if (!Object.prototype.hasOwnProperty.call(patch, "progress")) return false;
    var keys = Object.keys(patch);
    for (var i = 0; i < keys.length; i++) {
      if (!PROGRESS_PATCH_FIELDS[keys[i]]) return false;
    }
    return true;
  }
  function createQueueRunner(deps) {
    deps = deps || {};
    var list = deps.list;
    if (!list) throw new Error("createQueueRunner requires a download list");
    var engine2 = deps.engine || {};
    var now = deps.now || function() {
      return Date.now();
    };
    var listeners = [];
    var clearing = false;
    function emit(event) {
      listeners.slice().forEach(function(fn) {
        try {
          fn(event);
        } catch (e) {
          console.error("[EHD] Queue runner listener error.", e);
        }
      });
    }
    function subscribe(fn) {
      if (typeof fn !== "function") return function() {
      };
      listeners.push(fn);
      return function() {
        var index = listeners.indexOf(fn);
        if (index >= 0) listeners.splice(index, 1);
      };
    }
    function getActive() {
      var state2 = list.getState();
      return state2.activeId ? list.getItem(state2.activeId) : null;
    }
    function hasResumableSession(item) {
      return typeof engine2.canResumeItem === "function" && !!engine2.canResumeItem(item);
    }
    function startNext() {
      var state2 = list.getState();
      if (state2.queuePaused) return null;
      var active = getActive();
      if (active && (active.status === "downloading" || active.status === "paused")) return null;
      for (var i = 0; i < state2.items.length; i++) {
        if (state2.items[i].status === "queued") {
          return startItem(state2.items[i].id);
        }
      }
      return null;
    }
    function launch(item, options) {
      var startResult;
      try {
        startResult = engine2.start ? engine2.start(item, options || {}) : null;
      } catch (error) {
        startResult = Promise.reject(error);
      }
      if (!startResult || typeof startResult.then !== "function") return;
      startResult.catch(function(error) {
        if (clearing) return;
        var current2 = list.getItem(item.id);
        if (!current2 || current2.status !== "downloading") return;
        if (error && error.kind !== "range" && error.kind !== "empty-selection") {
          console.error("[EHD] Failed to start download.", error);
        }
        var reason = error && error.kind === "cancelled" ? "cancelled" : "network";
        reportFailed(reason, { detail: error && error.message ? error.message : "" });
      });
    }
    function startItem(id) {
      var item = list.getItem(id);
      if (!item) return { ok: false, reason: "missing" };
      var active = getActive();
      if (active && active.id !== id && active.status === "downloading") {
        emit({ type: "busy", item, id });
        return { ok: false, reason: "busy", item };
      }
      if (active && active.id !== id && active.status === "paused") {
        list.update(active.id, { status: "queued", speed: "" });
      }
      if (item.status === "paused" && list.getState().activeId === id) return resumeItem(id);
      if (item.status === "downloading") return { ok: true, item };
      list.setQueuePaused(false);
      list.setActive(id);
      list.update(id, {
        status: "downloading",
        error: "",
        speed: "",
        progress: 0,
        downloaded: 0,
        failed: 0,
        startedAt: now(),
        finishedAt: 0
      });
      emit({ type: "item:started", item: list.getItem(id), id });
      launch(list.getItem(id), { retryFailed: false });
      return { ok: true, item: list.getItem(id) };
    }
    function pauseItem(id) {
      var item = list.getItem(id);
      if (!item) return { ok: false, reason: "missing" };
      if (item.status !== "downloading") return { ok: false, reason: "not-downloading", item };
      var state2 = list.getState();
      if (state2.activeId !== id) return { ok: false, reason: "not-active", item };
      list.update(id, { status: "paused", speed: "" });
      if (typeof engine2.pause === "function") engine2.pause();
      emit({ type: "item:paused", item: list.getItem(id), id });
      return { ok: true, item: list.getItem(id) };
    }
    function resumeItem(id) {
      var item = list.getItem(id);
      if (!item) return { ok: false, reason: "missing" };
      if (item.status !== "paused") return { ok: false, reason: "not-paused", item };
      var active = getActive();
      if (active && active.id !== id && active.status === "downloading") {
        emit({ type: "busy", item, id });
        return { ok: false, reason: "busy", item };
      }
      var state2 = list.getState();
      if (state2.activeId === id) {
        if (hasResumableSession(item)) {
          list.setQueuePaused(false);
          list.update(id, { status: "downloading", error: "", speed: "" });
          if (typeof engine2.resume === "function") engine2.resume();
          emit({ type: "item:resumed", item: list.getItem(id), id });
          return { ok: true, item: list.getItem(id) };
        }
        list.setQueuePaused(false);
        list.update(id, {
          status: "downloading",
          error: "",
          speed: "",
          progress: 0,
          downloaded: 0,
          failed: 0,
          startedAt: now(),
          finishedAt: 0
        });
        emit({ type: "item:resumed", item: list.getItem(id), id, restarted: true });
        launch(list.getItem(id), { retryFailed: false });
        return { ok: true, item: list.getItem(id) };
      }
      return startItem(id);
    }
    function retryItem(id) {
      var item = list.getItem(id);
      if (!item) return { ok: false, reason: "missing" };
      if (item.status !== "failed") return startItem(id);
      var active = getActive();
      if (active && active.id !== id && active.status === "downloading") {
        emit({ type: "busy", item, id });
        return { ok: false, reason: "busy", item };
      }
      if (active && active.id !== id && active.status === "paused") {
        list.update(active.id, { status: "queued", speed: "" });
      }
      list.setQueuePaused(false);
      list.setActive(id);
      list.update(id, {
        status: "downloading",
        error: "",
        speed: "",
        progress: 0,
        downloaded: 0,
        failed: 0,
        startedAt: now(),
        finishedAt: 0
      });
      emit({ type: "item:started", item: list.getItem(id), id, retry: true });
      launch(list.getItem(id), { retryFailed: true });
      return { ok: true, item: list.getItem(id) };
    }
    function removeItem(id) {
      var item = list.getItem(id);
      if (!item) return { ok: false, reason: "missing" };
      if (item.status === "downloading") {
        emit({ type: "busy", item, id });
        return { ok: false, reason: "active", item };
      }
      var state2 = list.getState();
      var wasActive = state2.activeId === id;
      if (wasActive) {
        if (typeof engine2.cancel === "function") engine2.cancel();
        list.setActive(null);
      }
      list.remove(id);
      emit({ type: "item:removed", item, id });
      if (wasActive && !list.getState().queuePaused) startNext();
      return { ok: true, item };
    }
    function pauseAll() {
      list.setQueuePaused(true);
      var active = getActive();
      if (active && active.status === "downloading") {
        list.update(active.id, { status: "paused", speed: "" });
        if (typeof engine2.pause === "function") engine2.pause();
        emit({ type: "item:paused", item: list.getItem(active.id), id: active.id });
      }
      emit({ type: "queue:paused" });
      return { ok: true };
    }
    function resumeAll() {
      list.setQueuePaused(false);
      var active = getActive();
      if (active && active.status === "paused") {
        resumeItem(active.id);
      } else if (!active || active.status !== "downloading") {
        startNext();
      }
      emit({ type: "queue:resumed" });
      return { ok: true };
    }
    function startAll() {
      list.setQueuePaused(false);
      var active = getActive();
      if (active && active.status === "downloading") return { ok: true };
      if (active && active.status === "paused") return resumeItem(active.id);
      return startNext() || { ok: true };
    }
    function clearDone() {
      var removed = list.clearDone();
      if (removed > 0) emit({ type: "queue:cleared-done", removed });
      return removed;
    }
    function clearAll() {
      var active = getActive();
      clearing = true;
      try {
        list.setActive(null);
        if (active && (active.status === "downloading" || active.status === "paused")) {
          if (typeof engine2.cancel === "function") engine2.cancel();
        }
        var removed = list.clearAll();
        emit({ type: "queue:cleared", removed });
        return removed;
      } finally {
        clearing = false;
      }
    }
    function reportProgress(progress) {
      var active = getActive();
      if (!active || active.status !== "downloading") return;
      progress = progress || {};
      var selectedTotal = Number(progress.total) || Number(active.selectedPages) || Number(active.totalPages) || Number(active.pages) || 0;
      var galleryTotal = Math.max(Number(active.totalPages) || 0, Number(active.pages) || 0) || selectedTotal;
      var done = Number(progress.done) || 0;
      var failed = Number(progress.failed) || 0;
      var percent = progress.percent;
      if (percent === void 0 || percent === null || !isFinite(Number(percent))) {
        percent = selectedTotal > 0 ? Math.round((done + failed) / selectedTotal * 100) : 0;
      }
      percent = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
      var patch = {
        progress: percent,
        downloaded: done,
        failed,
        totalPages: galleryTotal,
        selectedPages: selectedTotal,
        speed: progress.speed || "",
        sizeMB: Number(progress.sizeMB) || active.sizeMB || 0
      };
      if (progress.pages !== void 0 && progress.pages !== null) patch.pages = progress.pages;
      var item = list.update(active.id, patch, { immediate: false });
      emit({ type: "item:progress", item, id: active.id, progress });
    }
    function reportDone(result) {
      var active = getActive();
      if (!active) return;
      result = result || {};
      var selectedTotal = Number(active.selectedPages) || Number(active.totalPages) || Number(active.pages) || Number(active.downloaded) || 0;
      var galleryTotal = Math.max(Number(active.totalPages) || 0, Number(active.pages) || 0) || selectedTotal;
      list.update(active.id, {
        status: "done",
        progress: 100,
        downloaded: selectedTotal,
        failed: 0,
        totalPages: galleryTotal,
        selectedPages: selectedTotal,
        sizeMB: Number(result.sizeMB) || active.sizeMB || 0,
        speed: "",
        error: "",
        finishedAt: result.finishedAt || now()
      });
      list.setActive(null);
      emit({ type: "item:done", item: list.getItem(active.id), id: active.id });
      if (!list.getState().queuePaused) startNext();
    }
    function reportFailed(reason, detail) {
      var active = getActive();
      if (!active) return;
      var normalized = FAILURE_REASONS.indexOf(reason) >= 0 ? reason : "network";
      var patch = {
        status: "failed",
        error: normalized,
        speed: "",
        finishedAt: now()
      };
      if (detail && typeof detail === "object") {
        if (detail.failed !== void 0) patch.failed = Number(detail.failed) || 0;
        if (detail.done !== void 0) patch.downloaded = Number(detail.done) || 0;
        if (detail.total !== void 0) patch.selectedPages = Number(detail.total) || Number(active.selectedPages) || 0;
      }
      list.update(active.id, patch);
      list.setActive(null);
      emit({ type: "item:failed", item: list.getItem(active.id), id: active.id, reason: normalized });
      if (!list.getState().queuePaused) startNext();
    }
    return {
      subscribe,
      getActive,
      startItem,
      pauseItem,
      resumeItem,
      retryItem,
      removeItem,
      pauseAll,
      resumeAll,
      startAll,
      clearDone,
      clearAll,
      startNext,
      reportProgress,
      reportDone,
      reportFailed
    };
  }

  // src/ui/icons.js
  var ICONS = {
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
    minus: '<path d="M5 12h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m5 12 5 5L20 7"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
    play: '<path d="m8 5 11 7-11 7V5Z"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    retry: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronLeft: '<path d="m15 6-6 6 6 6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    restore: '<path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    loader: '<path d="M12 3a9 9 0 1 0 9 9"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5-9 9"/>',
    inbox: '<path d="M4 13h4l2 3h4l2-3h4"/><path d="M5 5h14l2 8v6H3v-6l2-8Z"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
    columns: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5"/>',
    checkSquare: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
    square: '<rect x="4" y="4" width="16" height="16" rx="3"/>'
  };
  function icon(name, cls) {
    return '<svg class="ehD-icon' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || "") + "</svg>";
  }

  // src/ui/format.js
  function esc(value) {
    return String(value == null ? "" : value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function fmtNum(n) {
    var v = Number(n);
    if (!isFinite(v)) return String(n == null ? "" : n);
    return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function formatSize(mb) {
    var v = Number(mb) || 0;
    if (v >= 1024) return (v / 1024).toFixed(1) + " GB";
    return v.toFixed(1) + " MB";
  }
  function tp(key, n, params) {
    var oneKey = key + ".one";
    var useOne = Number(n) === 1 && t(oneKey) !== oneKey;
    return t(useOne ? oneKey : key, params);
  }
  function summaryText(count, pages) {
    var key = "list.summary";
    if (count === 1 && pages === 1) key = "list.summary.one";
    else if (count === 1) key = "list.summary.g1";
    else if (pages === 1) key = "list.summary.p1";
    return t(key, { count: fmtNum(count), pages: fmtNum(pages) });
  }
  function metaFilterText(totalPages, selectedPages) {
    var total = Number(totalPages) || 0;
    var selected = Number(selectedPages);
    if (total > 0 && isFinite(selected) && selected >= 0 && selected < total) {
      return t("meta.filtered", { selected: fmtNum(selected) });
    }
    return "";
  }
  function metaPartsHtml(parts, costTitle) {
    return parts.map(function(part) {
      if (part.cost) {
        return '<span class="ehD-meta-cost"' + (costTitle ? ' title="' + esc(costTitle) + '"' : "") + ">" + esc(part.text) + "</span>";
      }
      return esc(part.text);
    }).join(" · ");
  }
  function galleryMetaParts(g, opts) {
    g = g || {};
    opts = opts || {};
    var parts = [];
    if (g.category) parts.push({ text: g.category });
    if (g.pages !== void 0 && g.pages !== null && g.pages !== "") parts.push({ text: tp("listing.pages", g.pages, { n: fmtNum(g.pages) }) });
    var filterText = metaFilterText(g.pages, opts.selectedPages);
    if (filterText) parts.push({ text: filterText });
    if (opts.costText) parts.push({ text: t("gallery.cost", { cost: opts.costText }), cost: true });
    return parts;
  }
  function galleryMetaHtml(g, opts) {
    opts = opts || {};
    return metaPartsHtml(galleryMetaParts(g, opts), opts.costTitle);
  }
  function itemTotalPages(item) {
    var total = Number(item && item.pages);
    if (!isFinite(total) || total <= 0) total = Number(item && item.totalPages) || 0;
    return total;
  }
  function itemSelectedTotal(item, selectedPages) {
    var total = itemTotalPages(item);
    if (selectedPages !== void 0 && selectedPages !== null && isFinite(Number(selectedPages))) return Number(selectedPages);
    if (total > 0 && item && item.options) return countSelectedPages(item.options, total);
    return total;
  }
  function itemMeta(item, selectedPages) {
    item = item || {};
    var parts = [];
    if (item.category) parts.push(item.category);
    var total = itemTotalPages(item);
    if (total > 0) parts.push(tp("listing.pages", total, { n: fmtNum(total) }));
    if (selectedPages !== void 0 && selectedPages !== null && isFinite(Number(selectedPages))) {
      var filterText = metaFilterText(total, selectedPages);
      if (filterText) parts.push(filterText);
    }
    return parts.join(" · ");
  }
  function detectedText(n, added) {
    return tp("listing.detected", n, { n: fmtNum(n), added: fmtNum(added) });
  }
  function formatTime(value) {
    if (!value) return "—";
    if (typeof value === "string") return value;
    var date = new Date(Number(value));
    if (isNaN(date.getTime())) return "—";
    var hh = String(date.getHours()).padStart(2, "0");
    var mm = String(date.getMinutes()).padStart(2, "0");
    return hh + ":" + mm;
  }
  function formatClock(value) {
    if (!value) return "--:--:--";
    var date = new Date(Number(value));
    if (isNaN(date.getTime())) return "--:--:--";
    var hh = String(date.getHours()).padStart(2, "0");
    var mm = String(date.getMinutes()).padStart(2, "0");
    var ss = String(date.getSeconds()).padStart(2, "0");
    return hh + ":" + mm + ":" + ss;
  }
  function formatDuration(ms) {
    var total = Math.max(0, Math.round((Number(ms) || 0) / 1e3));
    if (total < 60) return total + "s";
    var minutes = Math.floor(total / 60);
    var seconds = total % 60;
    if (minutes < 60) return minutes + "m " + String(seconds).padStart(2, "0") + "s";
    var hours = Math.floor(minutes / 60);
    return hours + "h " + String(minutes % 60).padStart(2, "0") + "m";
  }
  function overallPercent(item, progress) {
    if (!item) return 0;
    if (item.status === "done") return 100;
    if (progress && progress.percent !== void 0 && progress.percent !== null && isFinite(Number(progress.percent))) {
      return Math.max(0, Math.min(100, Math.round(Number(progress.percent))));
    }
    var value = Number(item.progress);
    if (!isFinite(value)) value = 0;
    return Math.max(0, Math.min(100, Math.round(value)));
  }
  function statusLabel(item, percent) {
    if (!item) return "";
    var pct = percent === void 0 ? overallPercent(item) : percent;
    if (item.status === "downloading") return t("list.status.downloading", { percent: pct });
    if (item.status === "paused") return t("list.status.paused", { percent: pct });
    if (item.status === "done") return t("list.status.done");
    if (item.status === "failed") return t("list.status.failed");
    return t("list.status.queued");
  }
  function statusPillClass(item) {
    if (!item) return "";
    if (item.status === "downloading") return "ehD-state-pill--active";
    if (item.status === "paused") return "ehD-state-pill--paused";
    if (item.status === "done") return "ehD-state-pill--success";
    if (item.status === "failed") return "ehD-state-pill--danger";
    return "";
  }
  function errorText(item) {
    item = item || {};
    if (item.error === "network") return t("list.error.network");
    if (item.error === "cancelled") return t("list.error.cancelled");
    if (item.error === "partial") return tp("list.error.partial", item.failed || 1, { n: fmtNum(item.failed || 1) });
    return item.error || t("list.error.network");
  }
  function itemPageTotal(item, selectedPages) {
    if (selectedPages !== void 0 && selectedPages !== null && isFinite(Number(selectedPages))) return Number(selectedPages);
    var total = Number(item.totalPages || item.pages) || 0;
    if (total > 0 && item.options) return countSelectedPages(item.options, total);
    return total;
  }
  function itemDetail(item, progress, selectedPages) {
    if (!item) return "";
    var total = itemPageTotal(item, selectedPages);
    if (item.status === "downloading") {
      var speed = progress && progress.speed || item.speed || "—";
      return t("list.detail.progress", { done: fmtNum(item.downloaded), total: fmtNum(total), speed });
    }
    if (item.status === "paused") return t("list.detail.paused", { done: fmtNum(item.downloaded), total: fmtNum(total) });
    if (item.status === "done") return t("list.detail.done", { size: formatSize(item.sizeMB || 0), time: formatTime(item.finishedAt) });
    if (item.status === "failed") return t("list.detail.failed", { error: errorText(item), done: fmtNum(item.downloaded), total: fmtNum(total) });
    var galleryTotal = itemTotalPages(item);
    var selected = itemSelectedTotal(item, selectedPages);
    if (galleryTotal > 0 && selected < galleryTotal) return t("list.detail.filtered", { selected: fmtNum(selected) });
    return "";
  }
  function launcherInfo(queueState, activeProgress) {
    var items = queueState && queueState.items || [];
    var activeId = queueState && queueState.activeId;
    var active = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === activeId) {
        active = items[i];
        break;
      }
    }
    var queued = 0;
    var failed = 0;
    for (var j = 0; j < items.length; j++) {
      if (items[j].status === "queued") queued++;
      if (items[j].status === "failed") failed++;
    }
    var parts = [];
    var tone = "";
    if (active && active.status === "downloading") {
      parts.push(t("launcher.active", { percent: overallPercent(active, activeProgress) }));
      tone = "accent";
    } else if (active && active.status === "paused") {
      parts.push(t("launcher.paused", { percent: overallPercent(active, activeProgress) }));
      tone = "warning";
    } else if (queued > 0) {
      parts.push(t("launcher.queued", { n: fmtNum(queued) }));
      tone = "accent";
    }
    if (failed > 0) {
      parts.push(t("launcher.failed", { n: fmtNum(failed) }));
      tone = "danger";
    }
    return { text: parts.join(" · "), tone };
  }
  function parseGPCost(cost) {
    if (typeof cost !== "string") return null;
    var match = cost.match(/^\s*(\d[\d,]*)\s*\+\s*(\d[\d,]*)\s*GP\s*$/i);
    if (!match) return null;
    return {
      leastCost: match[1].replace(/,/g, ""),
      gp: match[2].replace(/,/g, "")
    };
  }
  function formatCost(cost) {
    if (cost === null || cost === void 0 || cost === "") return "—";
    var gp = parseGPCost(cost);
    if (gp) return t("cost.gp", { leastCost: fmtNum(gp.leastCost), gp: fmtNum(gp.gp) });
    return String(cost);
  }
  function formatCostTitle(cost) {
    var gp = parseGPCost(cost);
    if (!gp) return "";
    return t("cost.gp.title", { leastCost: fmtNum(gp.leastCost), gp: fmtNum(gp.gp) });
  }

  // src/ui/thumb.js
  var SPLIT_THUMB_WIDTH = 64;
  var SPLIT_THUMB_HEIGHT = 80;
  function round(value, digits) {
    var factor = Math.pow(10, digits === void 0 ? 2 : digits);
    return Math.round(Number(value) * factor) / factor;
  }
  function spriteInnerHtml(url, sprite, boxW, boxH, fit) {
    var w = Number(sprite && sprite.w) || 0;
    var h = Number(sprite && sprite.h) || 0;
    if (!url || w <= 0 || h <= 0) return "";
    var scale = fit === "contain" ? Math.min(boxW / w, boxH / h) : Math.max(boxW / w, boxH / h);
    var left = (boxW - w * scale) / 2;
    var top = (boxH - h * scale) / 2;
    var x = Math.max(0, Number(sprite.x) || 0);
    var y = Math.max(0, Number(sprite.y) || 0);
    var style = "left:" + round(left) + "px;top:" + round(top) + "px;width:" + round(w) + "px;height:" + round(h) + 'px;background-image:url("' + url + '");background-position:-' + round(x) + "px -" + round(y) + "px;transform:scale(" + round(scale, 4) + ")";
    return '<span class="ehD-sprite-inner" style="' + esc(style) + '"></span>';
  }
  function sharedThumbUrls(pages) {
    var counts = {};
    for (var i = 0; i < (pages || []).length; i++) {
      var page = pages[i];
      if (!page || !page.thumb) continue;
      counts[page.thumb] = (counts[page.thumb] || 0) + 1;
    }
    var shared = /* @__PURE__ */ new Set();
    Object.keys(counts).forEach(function(url) {
      if (counts[url] > 1) shared.add(url);
    });
    return shared;
  }
  function looksLikeSpriteSheetUrl(url) {
    return /\/c2\/[^/?#]+\/[^/?#]+-\d+\.webp(?:[?#]|$)/i.test(String(url || ""));
  }
  function isSheetThumb(page, shared) {
    if (!page || !page.thumb) return false;
    if (page.sprite && Number(page.sprite.w) > 0 && Number(page.sprite.h) > 0) return false;
    if (shared && shared.has(page.thumb)) return true;
    return looksLikeSpriteSheetUrl(page.thumb);
  }
  function renderCoverThumb(thumb, sprite, boxW, boxH, cls) {
    var extra = cls ? " " + cls : "";
    if (thumb && sprite && Number(sprite.w) > 0 && Number(sprite.h) > 0) {
      return '<span class="ehD-cover ehD-cover--sprite' + extra + '">' + spriteInnerHtml(thumb, sprite, boxW, boxH, "cover") + "</span>";
    }
    if (thumb && !looksLikeSpriteSheetUrl(thumb)) {
      return '<span class="ehD-cover' + extra + '"><img src="' + esc(thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></span>';
    }
    return '<span class="ehD-cover' + extra + '"></span>';
  }

  // src/ui/panel-current.js
  function pad2(n) {
    var s = String(n);
    return s.length < 2 ? "0" + s : s;
  }
  function costTitleText(ctx) {
    if (!ctx || !ctx.cost) return "";
    var gpTitle = formatCostTitle(ctx.cost.cost);
    var costTitle = gpTitle || t("gallery.cost.title");
    if (!gpTitle && ctx.cost.isUsingOriginal && !ctx.cost.isUsingGP) {
      costTitle = t("box.cost.tooltip.extra", { leastCost: fmtNum(ctx.cost.leastCost), gp: fmtNum(ctx.cost.gp) }) + costTitle;
    }
    return costTitle;
  }
  function renderChips(ctx) {
    var chips = [];
    if (ctx.isPeak) {
      chips.push('<span class="ehD-chip ehD-chip--warn" title="' + esc(t("gallery.peak.note")) + '">' + esc(t("gallery.peak")) + "</span>");
    }
    if (!chips.length) return "";
    return '<div class="ehD-chips">' + chips.join("") + "</div>";
  }
  function renderWarnings(ctx) {
    var warnings = ctx.warnings || [];
    if (!warnings.length) return "";
    return warnings.map(function(warning) {
      var tone = warning.tone === "danger" ? " ehD-inline-note--danger" : warning.tone === "warn" ? " ehD-inline-note--warn" : "";
      return '<div class="ehD-inline-note' + tone + '">' + icon(warning.tone === "danger" ? "alert" : "info") + "<span>" + esc(warning.text) + "</span></div>";
    }).join("");
  }
  function renderGallerySummary(gallery, ctx) {
    ctx = ctx || {};
    var costText = ctx.cost ? formatCost(ctx.cost.cost) : "";
    var metaHtml = galleryMetaHtml(gallery, {
      selectedPages: ctx.selectedPages,
      costText,
      costTitle: costText ? costTitleText(ctx) : ""
    });
    return '<div class="ehD-gallery">' + renderCoverThumb(gallery.thumb, gallery.thumbSprite, 48, 48) + '<div class="ehD-gallery-copy"><span class="ehD-gallery-title" title="' + esc(gallery.title) + '">' + esc(gallery.title) + '</span><span class="ehD-gallery-meta">' + metaHtml + "</span></div></div>";
  }
  function renderOptions(ctx) {
    var options = ctx.options || {};
    var rangeTitle = t("gallery.range.title");
    return '<section class="ehD-options" aria-label="' + esc(t("gallery.range")) + '"><div class="ehD-field"><div class="ehD-field-top"><label for="ehd-range">' + esc(t("gallery.range")) + '</label><button class="ehD-info-btn" type="button" data-action="noop" title="' + esc(rangeTitle) + '" aria-label="' + esc(rangeTitle) + '">' + icon("info") + '</button></div><input class="ehD-text-input ehD-text-input--mono" id="ehd-range" type="text" data-option="range" value="' + esc(options.range || "") + '" placeholder="' + esc(t("gallery.range.placeholder")) + '" autocomplete="off" spellcheck="false"></div></section>';
  }
  function renderCurrentPages(ctx) {
    var pagesState = ctx.currentPages || { loading: false, error: "", pages: [] };
    var pages = pagesState.pages || [];
    var total = Number(ctx.gallery && ctx.gallery.pages) || pages.length;
    var windowSize = Number(ctx.currentPageWindow) || SPLIT_PAGE_WINDOW;
    var pageByIndex = {};
    var sharedThumbs = sharedThumbUrls(pages);
    pages.forEach(function(page2) {
      pageByIndex[page2.index] = page2;
    });
    var totalRows = Math.max(total, pages.length);
    var visibleCount = Math.min(totalRows, windowSize);
    var rows = "";
    for (var idx = 1; idx <= visibleCount; idx++) {
      var page = pageByIndex[idx] || { index: idx, name: "", thumb: "" };
      var name = page.name || "#" + pad2(idx);
      var thumb;
      if (page.thumb && page.sprite && Number(page.sprite.w) > 0 && Number(page.sprite.h) > 0) {
        thumb = '<span class="ehD-split-thumb ehD-cover--sprite">' + spriteInnerHtml(page.thumb, page.sprite, SPLIT_THUMB_WIDTH, SPLIT_THUMB_HEIGHT, "contain") + "</span>";
      } else if (page.thumb && !isSheetThumb(page, sharedThumbs)) {
        thumb = '<span class="ehD-split-thumb"><img src="' + esc(page.thumb) + '" alt="' + esc(t("list.split.thumbAlt", { n: idx })) + '" loading="lazy" referrerpolicy="no-referrer"></span>';
      } else if (page.thumb) {
        thumb = '<span class="ehD-split-thumb ehD-split-thumb--empty">' + idx + "</span>";
      } else {
        thumb = '<span class="ehD-split-thumb"></span>';
      }
      var thumbHtml = page.thumb ? '<button class="ehD-split-thumb-btn" type="button" data-action="open-page-viewer" data-page="' + idx + '" aria-label="' + esc(t("viewer.open", { n: idx })) + '" title="' + esc(t("viewer.open", { n: idx })) + '">' + thumb + "</button>" : thumb;
      rows += '<div class="ehD-split-page ehD-current-page" data-current-page="' + idx + '">' + thumbHtml + '<span class="ehD-split-page-label"><span class="ehD-split-page-idx">#' + pad2(idx) + '</span><span class="ehD-split-page-name" title="' + esc(name) + '">' + esc(name) + "</span></span></div>";
    }
    var body = "";
    if (pagesState.loading && !pages.length) {
      body = '<div class="ehD-split-empty">' + icon("loader", "is-spinning") + " " + esc(t("list.split.loading")) + "</div>";
    } else if (pagesState.error && !pages.length) {
      body = '<div class="ehD-split-empty"><span class="ehD-split-error">' + esc(t("list.split.failed", { reason: pagesState.error })) + '</span><button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="current-pages-retry">' + icon("retry") + "<span>" + esc(t("list.split.retry")) + "</span></button></div>";
    } else if (!visibleCount) {
      body = '<div class="ehD-split-empty">' + esc(t("list.split.empty")) + "</div>";
    } else {
      var notes = "";
      if (pagesState.loading) notes += '<div class="ehD-split-note">' + icon("loader", "is-spinning") + " " + esc(t("list.split.loading")) + "</div>";
      if (pagesState.error) {
        notes += '<div class="ehD-split-note"><span class="ehD-split-error">' + esc(t("list.split.failed", { reason: pagesState.error })) + '</span><button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="current-pages-retry">' + icon("retry") + "<span>" + esc(t("list.split.retry")) + "</span></button></div>";
      }
      body = '<div class="ehD-split-pages">' + rows + notes + "</div>";
      if (totalRows > visibleCount) {
        body += '<div class="ehD-split-more"><button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="current-more">' + esc(t("list.split.more", { n: fmtNum(totalRows - visibleCount) })) + "</button></div>";
      }
    }
    var countText = total > 0 ? tp("listing.pages", total, { n: fmtNum(total) }) : "";
    return '<section class="ehD-current-pages" aria-label="' + esc(t("list.split.pages")) + '"><div class="ehD-current-pages-head"><span class="ehD-section-label">' + esc(t("list.split.pages")) + "</span>" + (countText ? '<span class="ehD-helper">' + esc(countText) + "</span>" : "") + "</div>" + body + "</section>";
  }
  function pageStatusText(p, retryMax) {
    if (p.state === "done") return t("progress.page.done");
    if (p.state === "downloading") return t("progress.page.downloading");
    if (p.state === "retrying") return t("progress.page.retrying", { current: p.retry || 1, max: retryMax || 3 });
    if (p.state === "failed") return p.error || t("progress.page.failed", { reason: t("list.error.network") });
    return t("progress.page.waiting");
  }
  function renderPageRows(progress, options) {
    options = options || {};
    var all = progress && progress.pageStates || [];
    var total = all.length;
    if (!total) return "";
    var windowRows = Number(options.windowRows) || PAGE_LIST_WINDOW_ROWS;
    var start = 0;
    var end = total;
    if (total > windowRows) {
      var firstActive = 0;
      for (var k = 0; k < total; k++) {
        if (all[k].state !== "done") {
          firstActive = k;
          break;
        }
      }
      start = Math.max(0, firstActive - 3);
      end = Math.min(total, start + windowRows);
      if (end - start < windowRows) start = Math.max(0, end - windowRows);
    }
    var retryMax = options.retryCount || 3;
    var rows = "";
    if (start > 0) rows += '<span class="ehD-page-list-note">' + esc(t("progress.page.moreBefore", { n: fmtNum(start) })) + "</span>";
    for (var i = start; i < end; i++) {
      var p = all[i] || {};
      var state2 = p.state || "waiting";
      var pct = Math.round((state2 === "done" ? 1 : Number(p.progress) || 0) * 100);
      var barPct = state2 === "failed" ? 100 : pct;
      var canAbort = state2 !== "done" && state2 !== "waiting";
      var realIndex = p.realIndex || i + 1;
      var name = p.name || "#" + pad2(realIndex);
      rows += '<div class="ehD-page-row ehD-page-row--' + esc(state2) + '" data-page-row="' + i + '"><span class="ehD-page-line"><span class="ehD-page-idx">#' + pad2(realIndex) + '</span><span class="ehD-page-name" title="' + esc(name) + '">' + esc(name) + '</span><span class="ehD-page-pct">' + pct + '%</span><span class="ehD-page-status">' + esc(pageStatusText({ state: state2, retry: p.retry, error: p.error }, retryMax)) + "</span>" + (canAbort ? '<button class="ehD-page-abort" type="button" data-action="abort-page" data-page="' + i + '">' + esc(t("progress.page.abort")) + "</button>" : "") + '</span><div class="ehD-page-track"><i style="width:' + barPct + '%"></i>' + (state2 === "failed" ? '<span class="ehD-page-fail-mark" aria-hidden="true">!</span>' : "") + "</div></div>";
    }
    if (end < total) rows += '<span class="ehD-page-list-note">' + esc(t("progress.page.moreAfter", { n: fmtNum(total - end) })) + "</span>";
    return rows;
  }
  function renderPageList(ctx) {
    var rows = renderPageRows(ctx.currentProgress || {}, { retryCount: ctx.retryCount, windowRows: PAGE_LIST_WINDOW_ROWS });
    if (!rows) return "";
    return '<div class="ehD-page-list" id="ehd-page-list" aria-label="' + esc(t("progress.heading")) + '">' + rows + "</div>";
  }
  function renderQueuePageList(progress, options) {
    var rows = renderPageRows(progress, options || {});
    if (!rows) return "";
    return '<div class="ehD-page-list ehD-page-list--queue" aria-label="' + esc(t("progress.heading")) + '">' + rows + "</div>";
  }
  function activityText(progress) {
    var activity = progress && progress.activity || progress || { kind: "downloading" };
    if (activity.kind === "fetching") return t("progress.activity.fetching", { current: fmtNum(activity.current || 0), total: fmtNum(activity.total || 0) });
    if (activity.kind === "generating") return t("progress.activity.generating");
    if (activity.kind === "saving") return t("progress.activity.saving");
    if (activity.kind === "paused") return t("progress.activity.paused");
    if (activity.kind === "done") return t("progress.activity.done");
    if (activity.kind === "failed") return t("progress.activity.failed", { reason: activity.reason || t("list.error.network") });
    return t("progress.activity.downloading");
  }
  function renderPauseActions(ctx) {
    var actions = ctx.pauseActions;
    if (!actions) return "";
    var buttons = [];
    if (actions.resetLink) {
      buttons.push('<a class="ehD-btn ehD-btn--secondary ehD-btn--sm" href="' + esc(actions.resetLink) + '" target="_blank" rel="noopener noreferrer">' + esc(t("dialog.resetLimits")) + "</a>");
    }
    buttons.push('<button class="ehD-btn ehD-btn--primary ehD-btn--sm" type="button" data-action="pause-continue">' + esc(t("dialog.continueDownload")) + "</button>");
    buttons.push('<button class="ehD-btn ehD-btn--danger-ghost ehD-btn--sm" type="button" data-action="pause-cancel">' + esc(t("dialog.cancelDownload")) + "</button>");
    return '<div class="ehD-inline-note ehD-inline-note--warn ehD-inline-note--stack"><div class="ehD-inline-note-row">' + icon("alert") + "<span>" + esc(actions.message || t("dialog.quotaExceeded")) + '</span></div><div class="ehD-inline-note-actions">' + buttons.join("") + "</div></div>";
  }
  function renderTaskWell(ctx) {
    var item = ctx.currentItem || {};
    var progress = ctx.currentProgress || {};
    var pct = Math.max(0, Math.min(100, Math.round(Number(progress.percent) || 0)));
    var paused = item.status === "paused" || !!progress.paused;
    var pages = progress.pageStates || [];
    var done = 0;
    var failed = 0;
    for (var i = 0; i < pages.length; i++) {
      if (pages[i].state === "done") done++;
      else if (pages[i].state === "failed") failed++;
    }
    if (progress.done !== void 0) done = Number(progress.done) || done;
    if (progress.failed !== void 0) failed = Number(progress.failed) || failed;
    var total = Number(progress.total) || pages.length || item.totalPages || item.pages || 0;
    var waiting = Math.max(0, total - done - failed);
    var speedText = paused ? "—" : progress.speed || "—";
    var sizeText = formatSize(progress.sizeMB || 0);
    var activity = paused ? { kind: "paused" } : progress.activity || { kind: "downloading" };
    var noteClass = paused ? " ehD-task-note--warn" : "";
    return '<section class="ehD-task-well" aria-label="' + esc(t("progress.heading")) + '"><div class="ehD-task-head"><span class="ehD-task-title"><span class="ehD-section-label">' + esc(t("progress.heading")) + '</span><span class="ehD-state-pill ' + (paused ? "ehD-state-pill--paused" : "ehD-state-pill--active") + '">' + esc(paused ? t("list.status.paused", { percent: pct }) : t("list.status.downloading", { percent: pct })) + '</span></span><button class="ehD-btn ehD-btn--ghost ehD-btn--sm ehD-pause-button" type="button" data-action="pause-current">' + icon(paused ? "play" : "pause") + "<span>" + esc(paused ? t("progress.resume") : t("progress.pause")) + '</span></button></div><span class="ehD-progress-head"><span>' + esc(t("progress.overall")) + "</span><strong>" + pct + '%</strong></span><div class="ehD-progress-track' + (paused ? " ehD-progress-track--paused" : "") + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="ehD-progress-fill" style="width:' + pct + '%"></div></div><div class="ehD-task-metrics"><span class="ehD-metric-group"><span class="ehD-metric-key">' + esc(t("progress.queueKey")) + '</span><span class="ehD-metric-values"><span class="ehD-metric ehD-metric--success"><strong>' + fmtNum(done) + "</strong>" + esc(t("progress.metric.done")) + '</span><span class="ehD-metric' + (failed ? " ehD-metric--danger" : "") + '"><strong>' + fmtNum(failed) + "</strong>" + esc(t("progress.metric.failed")) + '</span><span class="ehD-metric"><strong>' + fmtNum(waiting) + "</strong>" + esc(t("progress.metric.waiting")) + '</span></span></span><span class="ehD-metric-group"><span class="ehD-metric-key">' + esc(t("progress.resultKey")) + '</span><span class="ehD-metric-values"><span class="ehD-metric"><strong>' + esc(speedText) + "</strong>" + esc(t("progress.metric.speed")) + '</span><span class="ehD-metric"><strong>' + esc(sizeText) + "</strong>" + esc(t("progress.metric.size")) + '</span></span></span></div><div class="ehD-task-actions"><button class="ehD-btn ehD-btn--danger-ghost ehD-btn--sm" type="button" data-action="cancel-current">' + icon("x") + "<span>" + esc(t("progress.cancel")) + '</span></button><button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="force-save">' + icon("download") + "<span>" + esc(t("progress.forceSave")) + "</span></button></div>" + renderPauseActions(ctx) + '<p class="ehD-task-note' + noteClass + '">' + icon("info") + "<span>" + esc(activityText(activity)) + "</span></p>" + renderPageList(ctx) + "</section>";
  }
  function renderResultWell(ctx) {
    var item = ctx.currentItem || {};
    var result = ctx.currentResult || {};
    var done = item.status === "done";
    var pct = done ? 100 : Math.max(0, Math.min(100, Math.round(Number(item.progress) || 0)));
    var pages = Number(item.totalPages || item.pages || result.pages || 0);
    var summary;
    if (done) {
      summary = tp("progress.result.doneSummary", pages, {
        pages: fmtNum(pages),
        size: formatSize(item.sizeMB || result.sizeMB || 0),
        time: formatDuration(result.durationMs || (item.finishedAt && item.startedAt ? item.finishedAt - item.startedAt : 0))
      });
    } else {
      var failedCount = Number(item.failed || result.failed || 1) || 1;
      summary = tp("progress.result.failedSummary", failedCount, {
        failed: fmtNum(failedCount),
        done: fmtNum(item.downloaded || result.done || 0)
      });
    }
    return '<section class="ehD-task-well" aria-label="' + esc(t("progress.heading")) + '"><div class="ehD-task-head"><span class="ehD-task-title"><span class="ehD-section-label">' + esc(t("progress.heading")) + '</span><span class="ehD-state-pill ' + (done ? "ehD-state-pill--success" : "ehD-state-pill--danger") + '">' + esc(done ? t("progress.result.done") : t("progress.result.failed")) + '</span></span></div><span class="ehD-progress-head"><span>' + esc(t("progress.overall")) + "</span><strong>" + pct + '%</strong></span><div class="ehD-progress-track ' + (done ? "ehD-progress-track--done" : "ehD-progress-track--failed") + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="ehD-progress-fill" style="width:' + pct + '%"></div></div><p class="ehD-task-note ' + (done ? "ehD-task-note--success" : "ehD-task-note--danger") + '">' + icon(done ? "check" : "alert") + "<span>" + esc(summary) + '</span></p><div class="ehD-task-actions">' + (done ? '<button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="redownload-current">' + icon("retry") + "<span>" + esc(t("progress.result.redownload")) + "</span></button>" : '<button class="ehD-btn ehD-btn--primary ehD-btn--sm" type="button" data-action="retry-current">' + icon("retry") + "<span>" + esc(t("progress.result.retryFailed")) + "</span></button>") + '<button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="tab" data-tab="list">' + icon("list") + "<span>" + esc(t("progress.result.viewList")) + "</span></button></div></section>";
  }
  function renderCurrentTab(ctx) {
    var gallery = ctx.gallery;
    if (!gallery) {
      return '<div class="ehD-empty"><span class="ehD-empty-icon">' + icon("image") + "</span><h3>" + esc(t("gallery.notGallery")) + "</h3><p>" + esc(t("gallery.notGalleryDesc")) + "</p></div>";
    }
    var item = ctx.currentItem;
    var html = renderGallerySummary(gallery, ctx) + renderChips(ctx) + renderWarnings(ctx);
    if (item && (item.status === "downloading" || item.status === "paused")) {
      html += renderTaskWell(ctx);
      html += renderOptions(ctx);
      html += renderCurrentPages(ctx);
      return html;
    }
    if (item && (item.status === "done" || item.status === "failed")) {
      html += renderResultWell(ctx);
      html += renderOptions(ctx);
      html += renderCurrentPages(ctx);
      return html;
    }
    var inList = !!item;
    html += '<div class="ehD-actions"><div class="ehD-collect-row"><button class="ehD-btn ehD-btn--subtle ehD-btn--md ehD-collect-btn" type="button" data-action="collect-current"' + (inList ? ' aria-pressed="true"' : "") + ">" + icon(inList ? "check" : "plus") + "<span>" + esc(inList ? t("gallery.inList") : t("gallery.addToList")) + '</span></button><button class="ehD-btn ehD-btn--subtle ehD-btn--md ehD-square-btn" type="button" data-action="tab" data-tab="list" aria-label="' + esc(t("gallery.viewList")) + '" title="' + esc(t("gallery.viewList")) + '">' + icon("list") + '</button></div><button class="ehD-btn ehD-btn--primary ehD-btn--md ehD-save-all" type="button" data-action="start-current">' + icon("download") + "<span>" + esc(t("gallery.start")) + "</span></button></div>";
    if (inList) {
      html += '<div class="ehD-inline-note">' + icon("clock") + "<span>" + esc(t("gallery.statusInList", { status: ctx.currentStatusLabel || "" })) + '</span><span class="ehD-inline-spacer"></span><button type="button" data-action="tab" data-tab="list">' + esc(t("progress.result.viewList")) + "</button></div>";
    }
    html += renderOptions(ctx);
    html += renderCurrentPages(ctx);
    return html;
  }

  // src/ui/panel-detail.js
  function pad22(n) {
    var s = String(n);
    return s.length < 2 ? "0" + s : s;
  }
  function itemCostText(ctx, item) {
    var cost = ctx.itemCosts && ctx.itemCosts[item.id];
    if (!cost || cost.cost === void 0 || cost.cost === null) return "";
    return formatCost(cost.cost);
  }
  function itemCostTitle(ctx, item) {
    var cost = ctx.itemCosts && ctx.itemCosts[item.id];
    if (!cost || cost.cost === void 0 || cost.cost === null) return "";
    return formatCostTitle(cost.cost);
  }
  function renderSplitDetail(ctx) {
    var item = ctx.splitItem;
    if (!item) {
      return '<div class="ehD-split-detail"><div class="ehD-split-empty">' + esc(t("list.split.empty")) + "</div></div>";
    }
    var total = Number(ctx.splitTotal) || 0;
    var selected = ctx.splitSelected || [];
    var selectedSet = new Set(selected);
    var selectedCount = selected.length;
    var pagesState = ctx.splitPages || {};
    var pages = pagesState.pages || [];
    var costText = itemCostText(ctx, item);
    var costTitle = itemCostTitle(ctx, item);
    var output = ctx.itemOutputs && ctx.itemOutputs[item.id];
    var head = '<div class="ehD-split-head"><span class="ehD-split-title" title="' + esc(item.title) + '">' + esc(item.title) + '</span><span class="ehD-split-count">' + esc(total > 0 ? t("list.split.selected", { selected: fmtNum(selectedCount), total: fmtNum(total) }) : t("list.split.noPages")) + "</span></div>";
    var metaLine = "";
    if (output && output.outputName) {
      metaLine += '<span class="ehD-queue-output" title="' + esc(t("list.output", { name: output.outputName })) + '">' + icon("file") + "<span>" + esc(output.outputName) + "</span></span>";
    }
    if (costText) {
      metaLine += '<span class="ehD-queue-cost"' + (costTitle ? ' title="' + esc(costTitle) + '"' : "") + ">" + esc(t("list.cost", { cost: costText })) + "</span>";
    }
    var rangeRow = '<div class="ehD-split-range"><input class="ehD-text-input ehD-text-input--mono" type="text" data-split-range value="' + esc(ctx.splitRangeDraft || "") + '" placeholder="' + esc(t("gallery.range.placeholder")) + '" aria-label="' + esc(t("gallery.range")) + '" title="' + esc(t("list.split.rangeTitle")) + '" autocomplete="off" spellcheck="false"><button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="split-apply-range">' + esc(t("list.split.rangeApply")) + "</button></div>";
    var rangeError = ctx.splitRangeError ? '<span class="ehD-split-error">' + esc(ctx.splitRangeError) + "</span>" : "";
    var activePageStates = ctx.activeId === item.id && ctx.activeProgress && ctx.activeProgress.pageStates ? ctx.activeProgress.pageStates : [];
    var pageStateByIndex = {};
    activePageStates.forEach(function(ps, i) {
      if (!ps) return;
      var realIndex = Number(ps.realIndex) || i + 1;
      pageStateByIndex[realIndex] = ps;
    });
    var pageProgress = "";
    if (activePageStates.length && !pages.length) {
      pageProgress = '<div class="ehD-split-progress">' + renderQueuePageList(ctx.activeProgress, { retryCount: ctx.retryCount }) + "</div>";
    }
    var body = "";
    if (pagesState.loading && !pages.length) {
      body = '<div class="ehD-split-empty">' + icon("loader", "is-spinning") + " " + esc(t("list.split.loading")) + "</div>";
    } else if (pagesState.error && !pages.length) {
      body = '<div class="ehD-split-empty"><span class="ehD-split-error">' + esc(t("list.split.failed", { reason: pagesState.error })) + '</span><button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="split-retry">' + icon("retry") + "<span>" + esc(t("list.split.retry")) + "</span></button></div>";
    } else if (!pages.length) {
      body = '<div class="ehD-split-empty">' + esc(t("list.split.empty")) + "</div>";
    } else {
      var windowSize = Number(ctx.splitPageWindow) || 150;
      var pageByIndex = {};
      var sharedThumbs = sharedThumbUrls(pages);
      pages.forEach(function(page2) {
        pageByIndex[page2.index] = page2;
      });
      var totalRows = Math.max(total, pages.length);
      var visibleCount = Math.min(totalRows, windowSize);
      var rows = "";
      for (var idx = 1; idx <= visibleCount; idx++) {
        var page = pageByIndex[idx] || { index: idx, name: "", thumb: "" };
        var index = idx;
        var isSelected = selectedSet.has(index);
        var name = page.name || "#" + pad22(index);
        var thumb;
        if (page.thumb && page.sprite && Number(page.sprite.w) > 0 && Number(page.sprite.h) > 0) {
          thumb = '<span class="ehD-split-thumb ehD-cover--sprite">' + spriteInnerHtml(page.thumb, page.sprite, SPLIT_THUMB_WIDTH, SPLIT_THUMB_HEIGHT, "contain") + "</span>";
        } else if (page.thumb && !isSheetThumb(page, sharedThumbs)) {
          thumb = '<span class="ehD-split-thumb"><img src="' + esc(page.thumb) + '" alt="' + esc(t("list.split.thumbAlt", { n: index })) + '" loading="lazy" referrerpolicy="no-referrer"></span>';
        } else if (page.thumb) {
          thumb = '<span class="ehD-split-thumb ehD-split-thumb--empty">' + index + "</span>";
        } else {
          thumb = '<span class="ehD-split-thumb"></span>';
        }
        var checkboxId = "ehd-split-page-" + index;
        var thumbHtml = page.thumb ? '<button class="ehD-split-thumb-btn" type="button" data-action="open-page-viewer" data-page="' + index + '" aria-label="' + esc(t("viewer.open", { n: index })) + '" title="' + esc(t("viewer.open", { n: index })) + '">' + thumb + "</button>" : thumb;
        var pageState = pageStateByIndex[index];
        var progressHtml = "";
        if (pageState) {
          var state2 = pageState.state || "waiting";
          var pct = Math.round((state2 === "done" ? 1 : Number(pageState.progress) || 0) * 100);
          var barPct = state2 === "failed" ? 100 : pct;
          progressHtml = '<div class="ehD-split-page-progress ehD-page-row--' + esc(state2) + '" data-split-progress="' + index + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="ehD-page-track"><i style="width:' + barPct + '%"></i>' + (state2 === "failed" ? '<span class="ehD-page-fail-mark" aria-hidden="true">!</span>' : "") + "</div></div>";
        }
        rows += '<div class="ehD-split-page' + (isSelected ? "" : " is-excluded") + '" data-split-page="' + index + '"><div class="ehD-split-page-main"><input class="ehD-input-check" id="' + checkboxId + '" type="checkbox" data-action="split-toggle-page" data-page="' + index + '"' + (isSelected ? " checked" : "") + ' aria-label="' + esc(t("list.split.page", { n: index })) + '">' + thumbHtml + '<label class="ehD-split-page-label" for="' + checkboxId + '"><span class="ehD-split-page-idx">#' + pad22(index) + '</span><span class="ehD-split-page-name" title="' + esc(name) + '">' + esc(name) + "</span></label></div>" + progressHtml + "</div>";
      }
      if (totalRows > visibleCount) {
        rows += '<div class="ehD-split-more"><button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="split-more">' + esc(t("list.split.more", { n: fmtNum(totalRows - visibleCount) })) + "</button></div>";
      }
      var notes = "";
      if (pagesState.loading) notes += '<div class="ehD-split-note">' + icon("loader", "is-spinning") + " " + esc(t("list.split.loading")) + "</div>";
      if (pagesState.error) {
        notes += '<div class="ehD-split-note"><span class="ehD-split-error">' + esc(t("list.split.failed", { reason: pagesState.error })) + '</span><button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="split-retry">' + icon("retry") + "<span>" + esc(t("list.split.retry")) + "</span></button></div>";
      }
      body = '<div class="ehD-split-pages">' + rows + notes + "</div>";
    }
    var hint = '<p class="ehD-helper" style="margin-top:5px">' + esc(t("list.split.hint")) + "</p>";
    return '<div class="ehD-split-detail">' + head + metaLine + rangeRow + rangeError + pageProgress + hint + body + "</div>";
  }

  // src/ui/panel-listing.js
  function renderListingSplitItem(ctx, g) {
    var selected = !!(ctx.splitItem && String(ctx.splitItem.gid) === String(g.gid));
    return '<button class="ehD-split-item' + (selected ? " is-selected" : "") + '" type="button" data-action="listing-split-select" data-gid="' + esc(g.gid) + '" aria-pressed="' + (selected ? "true" : "false") + '">' + renderCoverThumb(g.thumb, g.thumbSprite, 32, 40, "ehD-split-item-cover") + '<span class="ehD-split-item-copy"><span class="ehD-split-item-title" title="' + esc(g.title) + '">' + esc(g.title) + '</span><span class="ehD-split-item-meta">' + esc(itemMeta(g)) + "</span></span></button>";
  }
  function renderListingTab(ctx) {
    var listing = ctx.listing || [];
    if (!listing.length) {
      return '<div class="ehD-empty"><span class="ehD-empty-icon">' + icon("image") + "</span><h3>" + esc(t("gallery.notGallery")) + "</h3><p>" + esc(t("gallery.notGalleryDesc")) + "</p></div>";
    }
    var added = Number(ctx.listingAdded) || 0;
    var remaining = listing.length - added;
    var helper = detectedText(listing.length, added);
    var costs = ctx.listingCosts || {};
    var splitToggle = '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="toggle-listing-split" aria-pressed="' + (ctx.listingSplitMode ? "true" : "false") + '" aria-label="' + esc(ctx.listingSplitMode ? t("list.split.close") : t("list.split")) + '" title="' + esc(ctx.listingSplitMode ? t("list.split.close") : t("list.split")) + '">' + icon("columns") + "</button>";
    var head = '<div class="ehD-list-head"><span class="ehD-section-label">' + esc(t("listing.heading")) + '</span><span class="ehD-helper">' + esc(helper) + "</span>" + splitToggle + '<button class="ehD-btn ehD-btn--primary ehD-btn--sm" type="button" data-action="add-all"' + (remaining === 0 ? " disabled" : "") + ">" + icon(remaining === 0 ? "check" : "plus") + "<span>" + esc(remaining === 0 ? t("listing.addAllDone") : t("listing.addAll")) + "</span></button></div>";
    if (ctx.listingSplitMode) {
      var splitCtx = Object.assign({}, ctx, { splitItem: ctx.splitItem || null });
      return head + '<div class="ehD-split"><div class="ehD-split-list" role="listbox" aria-label="' + esc(t("listing.heading")) + '">' + listing.map(function(g) {
        return renderListingSplitItem(splitCtx, g);
      }).join("") + "</div>" + renderSplitDetail(splitCtx) + "</div>";
    }
    var rows = listing.map(function(g) {
      var item = ctx.queueByGid ? ctx.queueByGid[g.gid] : null;
      var isAdded = !!item;
      var label = isAdded ? t("listing.added") : t("listing.addOne");
      var cost = costs[g.gid];
      var selected = ctx.listingSelectedPages ? ctx.listingSelectedPages[g.gid] : void 0;
      var meta = itemMeta(g, selected);
      var metaTitle = "";
      if (cost && cost.cost !== void 0 && cost.cost !== null) {
        meta += (meta ? " · " : "") + t("gallery.quotaShort", { cost: formatCost(cost.cost) });
        metaTitle = formatCostTitle(cost.cost);
      }
      var cover = renderCoverThumb(g.thumb, g.thumbSprite, 36, 36);
      var expanded = !!(ctx.expandedListingGid && String(ctx.expandedListingGid) === String(g.gid));
      var expandLabel = expanded ? t("list.detail.collapse") : t("list.detail.expand");
      var detail = expanded ? '<div class="ehD-queue-detail-panel">' + renderSplitDetail(Object.assign({}, ctx, { splitItem: ctx.splitItem && String(ctx.splitItem.gid) === String(g.gid) ? ctx.splitItem : null })) + "</div>" : "";
      return '<article class="ehD-pick-item' + (expanded ? " is-expanded" : "") + '" data-gid="' + esc(g.gid) + '"><div class="ehD-pick-row">' + cover + '<div class="ehD-pick-copy"><span class="ehD-pick-title" title="' + esc(g.title) + '">' + esc(g.title) + '</span><span class="ehD-pick-meta"' + (metaTitle ? ' title="' + esc(metaTitle) + '"' : "") + ">" + esc(meta) + '</span></div><button class="ehD-icon-btn ehD-icon-btn--sm ehD-queue-expand" type="button" data-action="toggle-listing-detail" data-gid="' + esc(g.gid) + '" aria-expanded="' + (expanded ? "true" : "false") + '" aria-label="' + esc(expandLabel) + '" title="' + esc(expandLabel) + '">' + icon("chevronDown") + '</button><button class="ehD-add-toggle" type="button" data-action="toggle-gallery" data-gid="' + esc(g.gid) + '" aria-pressed="' + (isAdded ? "true" : "false") + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon(isAdded ? "check" : "plus") + "</button></div>" + detail + "</article>";
    }).join("");
    return head + '<div class="ehD-pick-list">' + rows + "</div>";
  }

  // src/ui/panel-list.js
  function renderQueueItem(ctx, item) {
    var progress = ctx.activeId === item.id ? ctx.activeProgress : null;
    var pct = overallPercent(item, progress);
    var active = item.status === "downloading" || item.status === "paused";
    var expanded = !!(ctx.expandedItemId && ctx.expandedItemId === item.id);
    var actions = "";
    if (item.status === "downloading") {
      actions += '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="pause-item" data-id="' + esc(item.id) + '" aria-label="' + esc(t("list.action.pause")) + '" title="' + esc(t("list.action.pause")) + '">' + icon("pause") + "</button>";
    } else if (item.status === "paused") {
      actions += '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="resume-item" data-id="' + esc(item.id) + '" aria-label="' + esc(t("list.action.resume")) + '" title="' + esc(t("list.action.resume")) + '">' + icon("play") + "</button>";
    } else if (item.status === "queued") {
      actions += '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="start-item" data-id="' + esc(item.id) + '" aria-label="' + esc(t("list.action.start")) + '" title="' + esc(t("list.action.start")) + '">' + icon("play") + "</button>";
    } else if (item.status === "failed") {
      actions += '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="retry-item" data-id="' + esc(item.id) + '" aria-label="' + esc(t("list.action.retry")) + '" title="' + esc(t("list.action.retry")) + '">' + icon("retry") + "</button>";
    }
    var expandLabel = expanded ? t("list.detail.collapse") : t("list.detail.expand");
    actions += '<button class="ehD-icon-btn ehD-icon-btn--sm ehD-queue-expand" type="button" data-action="toggle-item-detail" data-id="' + esc(item.id) + '" aria-expanded="' + (expanded ? "true" : "false") + '" aria-label="' + esc(expandLabel) + '" title="' + esc(expandLabel) + '">' + icon("chevronDown") + "</button>";
    actions += '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="open-split" data-id="' + esc(item.id) + '" aria-label="' + esc(t("list.split")) + '" title="' + esc(t("list.split")) + '">' + icon("columns") + "</button>";
    actions += '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="remove-item" data-id="' + esc(item.id) + '" aria-label="' + esc(t("list.action.remove")) + '" title="' + esc(t("list.action.remove")) + '">' + icon("trash") + "</button>";
    var trackClass = item.status === "paused" ? " ehD-progress-track--paused" : item.status === "failed" ? " ehD-progress-track--failed" : item.status === "done" ? " ehD-progress-track--done" : "";
    var showTrack = active || item.status === "failed";
    var activeCls = item.id === ctx.activeId ? " is-active" + (item.status === "paused" ? " is-paused" : "") : "";
    var output = ctx.itemOutputs && ctx.itemOutputs[item.id];
    var outputLine = output && output.outputName ? '<span class="ehD-queue-output" title="' + esc(t("list.output", { name: output.outputName })) + '">' + icon("file") + "<span>" + esc(output.outputName) + "</span></span>" : "";
    var selectedPages = ctx.itemSelectedPages && ctx.itemSelectedPages[item.id];
    var costText = itemCostText(ctx, item);
    var costTitle = itemCostTitle(ctx, item);
    var costHtml = costText ? '<span class="ehD-queue-cost"' + (costTitle ? ' title="' + esc(costTitle) + '"' : "") + ">" + esc(t("list.cost", { cost: costText })) + "</span>" : "";
    var detailText = itemDetail(item, progress, selectedPages);
    var detailHtml = detailText ? ' <span class="ehD-queue-sep" aria-hidden="true">·</span> <span class="ehD-queue-detail' + (item.status === "failed" ? " ehD-queue-detail--danger" : "") + '">' + esc(detailText) + "</span>" : "";
    var costSepHtml = costHtml && (detailHtml || itemMeta(item)) ? ' <span class="ehD-queue-sep" aria-hidden="true">·</span> ' : "";
    var detail = expanded ? '<div class="ehD-queue-detail-panel">' + renderSplitDetail(Object.assign({}, ctx, { splitItem: item })) + "</div>" : "";
    var pageProgress = active && !expanded && progress && progress.pageStates && progress.pageStates.length ? '<div class="ehD-queue-pages">' + renderQueuePageList(progress, { retryCount: ctx.retryCount }) + "</div>" : "";
    return '<article class="ehD-queue-item' + activeCls + (expanded ? " is-expanded" : "") + '" data-item-id="' + esc(item.id) + '">' + renderCoverThumb(item.thumb, item.thumbSprite, 40, 40) + '<div class="ehD-queue-body"><div class="ehD-queue-top"><span class="ehD-queue-title" title="' + esc(item.title) + '">' + esc(item.title) + '</span><div class="ehD-queue-actions">' + actions + "</div></div>" + outputLine + '<div class="ehD-queue-status"><span class="ehD-state-pill ' + statusPillClass(item) + '">' + esc(statusLabel(item, pct)) + '</span> <span class="ehD-queue-meta">' + esc(itemMeta(item)) + "</span>" + detailHtml + costSepHtml + costHtml + "</div>" + (showTrack ? '<div class="ehD-progress-track ehD-progress-track--sm' + trackClass + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="ehD-progress-fill" style="width:' + pct + '%"></div></div>' : "") + pageProgress + detail + "</div></article>";
  }
  function renderSplitItem(ctx, item) {
    var selected = ctx.splitItem && ctx.splitItem.id === item.id;
    var pct = overallPercent(item, ctx.activeId === item.id ? ctx.activeProgress : null);
    var status = item.status === "downloading" ? t("list.status.downloading", { percent: pct }) : item.status === "paused" ? t("list.status.paused", { percent: pct }) : item.status === "done" ? t("list.status.done") : item.status === "failed" ? t("list.status.failed") : t("list.status.queued");
    return '<button class="ehD-split-item' + (selected ? " is-selected" : "") + '" type="button" data-action="split-select" data-id="' + esc(item.id) + '" aria-pressed="' + (selected ? "true" : "false") + '">' + renderCoverThumb(item.thumb, item.thumbSprite, 32, 40, "ehD-split-item-cover") + '<span class="ehD-split-item-copy"><span class="ehD-split-item-title" title="' + esc(item.title) + '">' + esc(item.title) + '</span><span class="ehD-split-item-meta">' + esc(status) + "</span></span></button>";
  }
  function sortQueueForDisplay(queue) {
    var pending = [];
    var done = [];
    for (var i = 0; i < queue.length; i++) {
      if (queue[i].status === "done") done.push(queue[i]);
      else pending.push(queue[i]);
    }
    return pending.concat(done);
  }
  function renderListItems(ctx) {
    var queue = sortQueueForDisplay(ctx.queue || []);
    if (!queue.length) return null;
    if (ctx.splitMode) {
      var splitCtx = Object.assign({}, ctx, { splitItem: ctx.splitItem || queue[0] });
      return {
        mode: "split",
        keyAttr: "data-id",
        items: queue.map(function(item) {
          return { id: String(item.id), html: renderSplitItem(splitCtx, item) };
        })
      };
    }
    return {
      mode: "queue",
      keyAttr: "data-item-id",
      items: queue.map(function(item) {
        return { id: String(item.id), html: renderQueueItem(ctx, item) };
      })
    };
  }
  function renderListTab(ctx, options) {
    var deferItems = !!(options && options.deferItems);
    var queue = sortQueueForDisplay(ctx.queue || []);
    if (!queue.length) {
      var isListing = ctx.scenario === "listing";
      return '<div class="ehD-empty"><span class="ehD-empty-icon">' + icon("inbox") + "</span><h3>" + esc(t("list.empty.title")) + "</h3><p>" + esc(t("list.empty.desc")) + '</p><div class="ehD-empty-actions">' + (isListing ? '<button class="ehD-btn ehD-btn--primary ehD-btn--md" type="button" data-action="add-all">' + icon("plus") + "<span>" + esc(t("list.empty.action")) + "</span></button>" : '<button class="ehD-btn ehD-btn--primary ehD-btn--md" type="button" data-action="start-current">' + icon("download") + "<span>" + esc(t("list.empty.actionGallery")) + "</span></button>") + "</div></div>";
    }
    var active = null;
    for (var i = 0; i < queue.length; i++) {
      if (queue[i].id === ctx.activeId) {
        active = queue[i];
        break;
      }
    }
    var startable = queue.some(function(item) {
      return item.status === "queued" || item.status === "paused" || item.status === "failed";
    });
    var headBtn;
    if (active && active.status === "downloading") {
      headBtn = '<button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="pause-all">' + icon("pause") + "<span>" + esc(t("list.pauseAll")) + "</span></button>";
    } else if (ctx.queuePaused || active && active.status === "paused") {
      headBtn = '<button class="ehD-btn ehD-btn--primary ehD-btn--sm" type="button" data-action="resume-all">' + icon("play") + "<span>" + esc(t("list.resumeAll")) + "</span></button>";
    } else {
      headBtn = '<button class="ehD-btn ehD-btn--primary ehD-btn--sm" type="button" data-action="start-all"' + (startable ? "" : " disabled") + ">" + icon("play") + "<span>" + esc(t("list.startAll")) + "</span></button>";
    }
    var totalPages = queue.reduce(function(sum, item) {
      return sum + (Number(item.pages) || 0);
    }, 0);
    var summary = summaryText(queue.length, totalPages);
    var banner = ctx.queuePaused ? '<div class="ehD-inline-note" style="margin-top:8px">' + icon("pause") + "<span>" + esc(t("list.pausedBanner")) + "</span></div>" : "";
    var listCost = 0;
    var hasCost = false;
    queue.forEach(function(item) {
      if (item.status === "done") return;
      var cost = ctx.itemCosts && ctx.itemCosts[item.id];
      if (cost && typeof cost.cost === "number") {
        listCost += cost.cost;
        hasCost = true;
      }
    });
    var costChip = hasCost ? '<span class="ehD-chip ehD-chip--accent">' + esc(t("list.cost", { cost: fmtNum(listCost) })) + "</span>" : "";
    var splitToggle = '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="toggle-split" aria-pressed="' + (ctx.splitMode ? "true" : "false") + '" aria-label="' + esc(ctx.splitMode ? t("list.split.close") : t("list.split")) + '" title="' + esc(ctx.splitMode ? t("list.split.close") : t("list.split")) + '">' + icon("columns") + "</button>";
    var head = '<div class="ehD-list-head"><span class="ehD-section-label">' + esc(t("list.heading")) + '</span><span class="ehD-helper">' + esc(summary) + (costChip ? " " + costChip : "") + "</span>" + splitToggle + headBtn + "</div>" + banner;
    if (ctx.splitMode) {
      var splitItem = ctx.splitItem || queue[0];
      var splitCtx = Object.assign({}, ctx, { splitItem });
      return head + '<div class="ehD-split"><div class="ehD-split-list" role="listbox" aria-label="' + esc(t("list.heading")) + '">' + (deferItems ? "" : queue.map(function(item) {
        return renderSplitItem(splitCtx, item);
      }).join("")) + "</div>" + renderSplitDetail(splitCtx) + "</div>";
    }
    return head + '<div class="ehD-queue-list">' + (deferItems ? "" : queue.map(function(item) {
      return renderQueueItem(ctx, item);
    }).join("")) + "</div>";
  }
  function renderListFooter(ctx) {
    var queue = ctx.queue || [];
    if (!queue.length) return "";
    var doneCount = queue.filter(function(item) {
      return item.status === "done";
    }).length;
    return '<footer class="ehD-panel-footer ehD-list-foot"><button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="clear-done"' + (doneCount ? "" : " disabled") + ">" + icon("check") + "<span>" + esc(t("list.clearDone", { n: fmtNum(doneCount) })) + '</span></button><button class="ehD-btn ehD-btn--danger-ghost ehD-btn--sm" type="button" data-action="clear-all">' + icon("trash") + "<span>" + esc(ctx.confirmClearAll ? t("list.clearAllConfirm") : t("list.clearAll")) + "</span></button></footer>";
  }

  // src/ui/panel-log.js
  function renderLogSection(ctx) {
    var logs = Array.isArray(ctx.logs) ? ctx.logs : [];
    var open = !!ctx.logOpen;
    var rows = "";
    if (open) {
      if (!logs.length) {
        rows = '<div class="ehD-log-empty">' + esc(t("log.empty")) + "</div>";
      } else {
        rows = logs.map(function(entry) {
          var text = entry.key ? t(entry.key, entry.params || {}) : entry.message || "";
          var level = entry.level || "info";
          return '<div class="ehD-log-row ehD-log-row--' + esc(level) + '" data-log-id="' + esc(entry.id) + '"><span class="ehD-log-time">' + esc(formatClock(entry.timestamp)) + '</span><span class="ehD-log-text">' + esc(text) + "</span></div>";
        }).join("");
      }
    }
    return '<section class="ehD-log' + (open ? " is-open" : "") + '" aria-label="' + esc(t("log.title")) + '"><div class="ehD-log-head"><button class="ehD-log-toggle" type="button" data-action="toggle-log" aria-expanded="' + (open ? "true" : "false") + '"><span class="ehD-log-count">' + fmtNum(logs.length) + "</span><span>" + esc(t("log.title")) + "</span>" + icon("chevronDown", "ehD-log-chevron") + '</button><button class="ehD-btn ehD-btn--ghost ehD-btn--sm ehD-log-clear" type="button" data-action="clear-logs"' + (logs.length ? "" : " disabled") + ">" + icon("trash") + "<span>" + esc(t("log.clear")) + "</span></button></div>" + (open ? '<div class="ehD-log-body" id="ehd-log-body" role="log" aria-live="polite">' + rows + "</div>" : "") + "</section>";
  }

  // src/ui/panel-settings.js
  var SETTINGS_SCHEMA = [
    {
      key: "viewer-image",
      type: "segment",
      group: "basic",
      default: "sprite",
      action: "set-viewer-image",
      options: [["sprite", "s.viewer-image.sprite"], ["resample", "s.viewer-image.resample"], ["full", "s.viewer-image.full"]]
    },
    {
      key: "viewer-batch",
      type: "number",
      group: "basic",
      min: 1,
      max: 10,
      default: 5,
      inputWidth: "46px"
    },
    {
      key: "download-image",
      type: "segment",
      group: "basic",
      default: "original",
      action: "set-download-image",
      options: [["resample", "s.download-image.resample"], ["original", "s.download-image.original"]]
    },
    {
      key: "thread-count",
      type: "number",
      group: "basic",
      min: 1,
      default: 5,
      inputWidth: "46px"
    },
    {
      key: "timeout",
      type: "number",
      group: "basic",
      min: 0,
      default: 300,
      inputWidth: "46px"
    },
    {
      key: "speed-detect",
      type: "checkbox",
      group: "basic",
      default: false,
      inline: [
        { key: "speed-expired", type: "number", paramName: "expired", min: 1, default: 30, inputWidth: "46px" },
        { key: "speed-min", type: "number", paramName: "min", min: 0, default: 5, inputWidth: "46px" }
      ]
    },
    {
      key: "retry-count",
      type: "number",
      group: "basic",
      min: 1,
      default: 3,
      inputWidth: "46px"
    },
    {
      key: "number-images",
      type: "checkbox",
      group: "basic",
      default: false,
      inline: [
        { key: "number-separator", type: "text", paramName: "input", placeholder: "：", default: "", inputWidth: "46px" }
      ]
    },
    {
      key: "dir-name",
      type: "text",
      group: "basic",
      placeholder: "{gid}_{token}",
      default: "{subtitle} ",
      inputWidth: "112px"
    },
    {
      key: "file-name",
      type: "text",
      group: "basic",
      placeholder: "{title}",
      default: "{subtitle} ",
      inputWidth: "112px"
    },
    {
      key: "compression-level",
      type: "number",
      group: "advanced",
      min: 0,
      max: 9,
      default: 0,
      inputWidth: "46px"
    },
    {
      key: "store-in-fs",
      type: "checkbox",
      group: "advanced",
      default: false,
      disabled: function(ctx) {
        return !ctx.isFileSystemAccessSupported;
      },
      disabledTitleKey: "s.store-in-fs.unsupported"
    }
  ];
  var THEME_OPTIONS = ["auto", "light", "dark"];
  var LANGUAGE_OPTIONS = [
    ["auto", "settings.language.auto"],
    ["zh-CN", "简体中文"],
    ["en", "English"],
    ["ja", "日本語"],
    ["ko", "한국어"]
  ];
  var TEMPLATE_KEYS = ["gid", "token", "title", "subtitle", "category", "uploader"];
  function renderControl(entry, setting2) {
    var value = setting2[entry.key];
    var attrs = 'class="ehD-text-input ehD-text-input--sm ehD-setting-num" data-setting="' + esc(entry.key) + '"';
    if (entry.type === "number") {
      attrs = 'type="number" ' + attrs;
      if (entry.min !== void 0) attrs += ' min="' + entry.min + '"';
      if (entry.max !== void 0) attrs += ' max="' + entry.max + '"';
      if (entry.step !== void 0) attrs += ' step="' + entry.step + '"';
      attrs += ' value="' + esc(value === void 0 || value === null ? entry.default : value) + '"';
      return "<input " + attrs + ">";
    }
    if (entry.type === "text") {
      attrs = 'type="text" class="ehD-text-input ehD-text-input--sm ehD-setting-text" data-setting="' + esc(entry.key) + '"';
      if (entry.placeholder !== void 0) attrs += ' placeholder="' + esc(entry.placeholder) + '"';
      attrs += ' value="' + esc(value === void 0 || value === null ? entry.default === void 0 ? "" : entry.default : value) + '" autocomplete="off" spellcheck="false"';
      return "<input " + attrs + ">";
    }
    if (entry.type === "checkbox") {
      return '<input class="ehD-input-check" type="checkbox" data-setting="' + esc(entry.key) + '"' + (value ? " checked" : "") + ">";
    }
    return "";
  }
  function interpolateLabel(label, controls) {
    var parts = String(label).split(/(\{input\}|\{select\}|\{expired\}|\{min\})/g);
    return parts.map(function(part) {
      var key = part.replace(/[{}]/g, "");
      if (controls[key] !== void 0) return controls[key];
      return esc(part);
    }).join("");
  }
  function renderTemplateList() {
    return '<div class="ehD-token-list">' + TEMPLATE_KEYS.map(function(key) {
      return '<span title="' + esc(t("settings.template." + key + ".title")) + '">' + t("settings.template." + key) + "</span>";
    }).join("") + "</div>";
  }
  function renderSettingRow(entry, ctx) {
    var setting2 = ctx.settingsDraft || {};
    if (entry.type === "segment") {
      var options = (entry.options || []).map(function(option) {
        return [option[0], t(option[1])];
      });
      return renderSegment(t("s." + entry.key), entry.action, options, setting2[entry.key] || entry.default);
    }
    var label = t("s." + entry.key);
    var disabled = typeof entry.disabled === "function" && entry.disabled(ctx);
    var disabledClass = disabled ? " ehD-setting-row--disabled" : "";
    var disabledTitle = disabled && entry.disabledTitleKey ? ' title="' + esc(t(entry.disabledTitleKey)) + '"' : "";
    var content = "";
    if (entry.type === "checkbox") {
      var controls = {};
      (entry.inline || []).forEach(function(sub) {
        controls[sub.paramName || sub.key] = renderControl(sub, setting2);
      });
      var inner = entry.inline && entry.inline.length ? interpolateLabel(label, controls) : esc(label);
      content = '<label class="ehD-check-row"><input class="ehD-input-check" type="checkbox" data-setting="' + esc(entry.key) + '"' + (setting2[entry.key] ? " checked" : "") + (disabled ? " disabled" : "") + "><span>" + inner + "</span></label>";
    } else if (entry.type === "number" || entry.type === "text") {
      var input = renderControl(entry, setting2);
      content = "<label>" + interpolateLabel(label, { input }) + "</label>";
    } else {
      content = esc(label);
    }
    return '<div class="ehD-setting-row' + disabledClass + '"' + disabledTitle + ">" + content + "</div>";
  }
  function resolveLanguageOptions() {
    return LANGUAGE_OPTIONS.map(function(option) {
      var label = option[1];
      if (label.indexOf("settings.") === 0) label = t(label);
      return [option[0], label];
    });
  }
  function renderSegment(label, action, options, current2) {
    return '<div class="ehD-setting-row ehD-setting-row--stack"><span class="ehD-setting-label">' + esc(label) + '</span><div class="ehD-seg" role="radiogroup" aria-label="' + esc(label) + '">' + options.map(function(option) {
      var value = option[0];
      var text = option[1];
      return '<button type="button" role="radio" aria-checked="' + (current2 === value ? "true" : "false") + '" data-action="' + action + '" data-value="' + esc(value) + '">' + esc(text) + "</button>";
    }).join("") + "</div></div>";
  }
  function renderSettingsTab(ctx) {
    var setting2 = ctx.settingsDraft || {};
    var html = '<div class="ehD-subtabs" role="tablist" aria-label="' + esc(t("tab.settings")) + '"><button class="ehD-subtab" type="button" role="tab" data-action="settings-tab" data-subtab="basic" aria-selected="' + (ctx.settingsTab === "basic" ? "true" : "false") + '">' + esc(t("settings.tab.basic")) + '</button><button class="ehD-subtab" type="button" role="tab" data-action="settings-tab" data-subtab="advanced" aria-selected="' + (ctx.settingsTab === "advanced" ? "true" : "false") + '">' + esc(t("settings.tab.advanced")) + "</button></div>";
    html += '<div class="ehD-settings-body">';
    if (ctx.settingsTab === "advanced") {
      SETTINGS_SCHEMA.filter(function(entry) {
        return entry.group === "advanced";
      }).forEach(function(entry) {
        html += renderSettingRow(entry, ctx);
      });
      html += '<div class="ehD-inline-note" style="margin-top:10px;align-items:flex-start">' + icon("info") + "<span><strong>" + esc(t("settings.builtin.title")) + "</strong><br>" + esc(t("settings.builtin.list")) + "</span></div>";
      html += '<div class="ehD-disclosure ehD-notes"><button class="ehD-disclosure-trigger" type="button" data-action="toggle-notes" aria-expanded="' + (ctx.notesOpen ? "true" : "false") + '">' + icon("info") + '<span class="ehD-disclosure-label">' + esc(t("settings.notes")) + "</span>" + icon("chevronDown", "ehD-disclosure-chevron") + '</button><div class="ehD-notes-body"' + (ctx.notesOpen ? "" : " hidden") + "><p>" + esc(t("n.compression")) + "</p><p>" + esc(t("n.storeInFs")) + "</p></div></div>";
      html += renderLogSection(ctx);
      html += '<div class="ehD-settings-feedback"><button class="ehD-btn ehD-btn--text ehD-btn--sm" type="button" data-action="feedback">' + icon("external") + "<span>" + esc(t("settings.feedback")) + "</span></button></div>";
    } else {
      html += renderSegment(t("settings.theme"), "set-theme", THEME_OPTIONS.map(function(value) {
        return [value, t("settings.theme." + value)];
      }), setting2.theme);
      html += renderSegment(t("settings.language"), "set-lang", resolveLanguageOptions(), setting2.language);
      SETTINGS_SCHEMA.filter(function(entry) {
        return entry.group === "basic";
      }).forEach(function(entry) {
        html += renderSettingRow(entry, ctx);
      });
      html += '<div class="ehD-setting-templates ehD-setting-templates--shared"><p class="ehD-helper">' + esc(t("settings.template.note")) + "</p>" + renderTemplateList() + "</div>";
    }
    html += "</div>";
    return html;
  }

  // src/ui/styles.css
  var styles_default = `/* E-Hentai / ExHentai Ultimate v2.0.41 — floating widget styles (Shadow DOM) */

:host {
  all: initial;
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  display: block;
  pointer-events: none;
  color-scheme: light;
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans", "Helvetica Neue", sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --bg-window: #ffffff;
  --bg-subtle: #f5f5f7;
  --bg-inset: #f0f0f3;
  --bg-hover: #e9e9ed;
  --bg-active: #dfdfe5;
  --border: #d2d2d7;
  --border-subtle: #e7e7ec;
  --border-strong: #aeaeb5;
  --text: #1d1d1f;
  --text-2: #515154;
  --text-3: #6e6e73;
  --accent: #0a66d8;
  --accent-hover: #0756b8;
  --accent-fill: #0a66d8;
  --accent-fill-hover: #0756b8;
  --on-accent: #ffffff;
  --accent-soft: #e8f2ff;
  --accent-soft-border: #b8d4fa;
  --success: #176b36;
  --success-bg: #e7f5eb;
  --warning: #7a4a00;
  --warning-bg: #fff2d6;
  --danger: #b42318;
  --danger-bg: #fdecea;
  --danger-fill: #b42318;
  --danger-fill-hover: #951a12;
  --thumb-bg: #ebebef;
  --seg-active: #ffffff;
  --overlay: rgba(0, 0, 0, 0.36);
  --focus: #0a66d8;
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --shadow-window: 0 16px 40px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(0, 0, 0, 0.06);
  --shadow-dialog: 0 24px 64px rgba(0, 0, 0, 0.22), 0 2px 10px rgba(0, 0, 0, 0.1), 0 0 0 1px rgba(0, 0, 0, 0.06);
  --shadow-control: 0 1px 3px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.14);
  --scroll-thumb: #b9b9c2;
}
:host([data-theme="dark"]) {
  color-scheme: dark;
  --bg-window: #1c1c1e;
  --bg-subtle: #242426;
  --bg-inset: #151517;
  --bg-hover: #2c2c2f;
  --bg-active: #343438;
  --border: #3a3a3d;
  --border-subtle: #2b2b2e;
  --border-strong: #5c5c61;
  --text: #f5f5f7;
  --text-2: #c7c7cc;
  --text-3: #98989f;
  --accent: #6baeff;
  --accent-hover: #89c0ff;
  --accent-fill: #1769d2;
  --accent-fill-hover: #2a78df;
  --on-accent: #ffffff;
  --accent-soft: #142b46;
  --accent-soft-border: #27527e;
  --success: #6fd894;
  --success-bg: #153321;
  --warning: #f0c36b;
  --warning-bg: #3b2b12;
  --danger: #ff8f86;
  --danger-bg: #3a1b1a;
  --danger-fill: #b84038;
  --danger-fill-hover: #ca4a42;
  --thumb-bg: #151517;
  --seg-active: #353538;
  --overlay: rgba(0, 0, 0, 0.64);
  --focus: #6baeff;
  --shadow-window: 0 18px 46px rgba(0, 0, 0, 0.48), 0 2px 8px rgba(0, 0, 0, 0.28), 0 0 0 1px rgba(255, 255, 255, 0.08);
  --shadow-dialog: 0 28px 72px rgba(0, 0, 0, 0.62), 0 2px 10px rgba(0, 0, 0, 0.32), 0 0 0 1px rgba(255, 255, 255, 0.08);
  --shadow-control: 0 1px 3px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.16);
  --scroll-thumb: #505057;
}

.ehD-layer {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  pointer-events: none;
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 400;
  line-height: 1.45;
  text-align: left;
  color: var(--text);
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}
.ehD-layer *, .ehD-layer *::before, .ehD-layer *::after { box-sizing: border-box; }
.ehD-layer [hidden] { display: none !important; }
.ehD-layer :where(button, input, select) { margin: 0; color: inherit; font: inherit; }
.ehD-layer :where(button) { border: 0; background: none; padding: 0; cursor: pointer; }
.ehD-layer a { color: inherit; }
.ehD-panel, .ehD-launcher, .ehD-toasts, .ehD-viewer { pointer-events: auto; }

.ehD-icon { display: inline-block; width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; vertical-align: middle; }
.ehD-icon.is-spinning { animation: ehD-spin 1s linear infinite; }
@keyframes ehD-spin { to { transform: rotate(360deg); } }

/* Shared controls */
.ehD-btn, .ehD-icon-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  height: 32px; padding: 0 12px;
  border: 1px solid transparent; border-radius: 6px;
  background: transparent; color: var(--text);
  font-size: 12px; font-weight: 500; line-height: 1; white-space: nowrap;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 160ms var(--ease-out);
}
.ehD-btn:active:not(:disabled), .ehD-icon-btn:active:not(:disabled), .ehD-add-toggle:active, .ehD-add-btn:active, .ehD-page-addall:active:not(:disabled), .ehD-launcher:active, .ehD-split-item:active, .ehD-split-thumb-btn:active { transform: scale(0.97); }
.ehD-btn--md { height: 36px; padding: 0 14px; font-size: 12.5px; font-weight: 600; }
.ehD-btn--sm { gap: 5px; height: 28px; padding: 0 8px; font-size: 11.5px; }
.ehD-btn--primary { border-color: transparent; background: var(--accent-fill); color: var(--on-accent); }
.ehD-btn--primary:hover:not(:disabled) { background: var(--accent-fill-hover); }
.ehD-btn--primary:active:not(:disabled) { background: var(--accent-fill-hover); filter: brightness(0.94); }
.ehD-btn--secondary { border-color: var(--border); background: var(--bg-window); color: var(--text); }
.ehD-btn--secondary:hover:not(:disabled), .ehD-btn--secondary[aria-expanded="true"] { border-color: var(--border-strong); background: var(--bg-hover); }
.ehD-btn--subtle { border-color: var(--border); background: var(--bg-subtle); color: var(--text); }
.ehD-btn--subtle:hover:not(:disabled) { border-color: var(--border-strong); background: var(--bg-hover); }
.ehD-btn--secondary:active:not(:disabled), .ehD-btn--subtle:active:not(:disabled) { background: var(--bg-active); }
.ehD-btn--ghost { color: var(--text-2); }
.ehD-btn--ghost:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); }
.ehD-btn--ghost:active:not(:disabled) { background: var(--bg-active); color: var(--text); }
.ehD-btn--text { height: 28px; gap: 4px; padding: 0 6px; color: var(--accent); font-size: 11.5px; font-weight: 550; }
.ehD-btn--text:hover:not(:disabled) { background: var(--accent-soft); color: var(--accent-hover); }
.ehD-btn--danger-ghost { color: var(--danger); }
.ehD-btn--danger-ghost:hover:not(:disabled) { background: var(--danger-bg); color: var(--danger); }
.ehD-icon-btn { width: 32px; height: 32px; padding: 0; color: var(--text-2); }
.ehD-icon-btn:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); }
.ehD-icon-btn:active:not(:disabled) { background: var(--bg-active); }
.ehD-icon-btn--sm { width: 28px; height: 28px; }
.ehD-icon-btn--sm .ehD-icon { width: 14px; height: 14px; }
.ehD-btn:disabled, .ehD-icon-btn:disabled { opacity: 0.42; cursor: not-allowed; }
.ehD-btn:focus-visible, .ehD-icon-btn:focus-visible, .ehD-tab:focus-visible, .ehD-account-toggle:focus-visible, .ehD-account-refresh:focus-visible, .ehD-disclosure-trigger:focus-visible,
.ehD-launcher:focus-visible, .ehD-seg button:focus-visible, .ehD-add-toggle:focus-visible, .ehD-subtab:focus-visible,
.ehD-split-item:focus-visible, .ehD-split-page:focus-visible, .ehD-split-thumb-btn:focus-visible, .ehD-page-abort:focus-visible {
  outline: 2px solid var(--focus); outline-offset: 2px;
}
.ehD-btn[aria-pressed="true"] { border-color: var(--accent-soft-border); background: var(--accent-soft); color: var(--accent); }

.ehD-brand-mark {
  display: inline-grid; flex: none; place-items: center;
  width: 26px; height: 26px; border-radius: 6px;
  background: var(--text); color: var(--bg-window);
}
.ehD-brand-mark .ehD-icon { width: 15px; height: 15px; stroke-width: 1.9; }

.ehD-text-input {
  height: 32px; border: 1px solid var(--border); border-radius: 6px;
  background: var(--bg-inset); color: var(--text); font-size: 12px; line-height: 1.2;
  transition: border-color 140ms ease, background-color 140ms ease;
}
.ehD-text-input:hover { border-color: var(--border-strong); }
.ehD-text-input:focus-visible, .ehD-input-check:focus-visible {
  outline: 2px solid var(--focus); outline-offset: 2px;
}
.ehD-text-input { width: 100%; padding: 0 9px; }
.ehD-text-input::placeholder { color: var(--text-3); opacity: 1; }
.ehD-text-input--mono { font-family: var(--font-mono); font-size: 11px; }
.ehD-text-input--sm { height: 26px; padding: 0 6px; font-size: 11.5px; }
.ehD-input-check {
  appearance: none; -webkit-appearance: none;
  display: inline-grid; flex: none; place-items: center;
  width: 16px; height: 16px; margin: 0;
  border: 1px solid var(--border-strong); border-radius: 4px;
  background-color: var(--bg-window); background-position: center; background-repeat: no-repeat; background-size: 13px 13px;
  cursor: pointer; transition: background-color 120ms ease, border-color 120ms ease;
}
.ehD-input-check:checked {
  border-color: var(--accent-fill); background-color: var(--accent-fill);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m5 12 4.5 4.5L19 7'/%3E%3C/svg%3E");
}
.ehD-helper { display: block; margin: 0; color: var(--text-3); font-size: 10.5px; line-height: 1.5; }
.ehD-section-label { display: block; color: var(--text); font-size: 12.5px; font-weight: 650; line-height: 18px; }

.ehD-cover {
  position: relative; display: block; flex: none; width: 44px; height: 44px; border-radius: 6px; overflow: hidden;
  background-color: var(--thumb-bg); background-size: cover; background-position: center;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .06);
}
.ehD-cover img { display: block; width: 100%; height: 100%; object-fit: cover; }
.ehD-sprite-inner {
  position: absolute; display: block; background-repeat: no-repeat;
  transform-origin: top left; pointer-events: none;
}

/* Floating panel */
.ehD-panel {
  position: absolute; right: 16px; bottom: 16px; z-index: 10;
  display: flex; flex-direction: column;
  width: min(480px, calc(100% - 32px));
  height: min(680px, calc(100% - 32px));
  max-height: calc(100% - 32px);
  overflow: hidden;
  border: 0; border-radius: 12px;
  background: var(--bg-window); color: var(--text);
  box-shadow: var(--shadow-window);
  transform-origin: bottom right;
}
.ehD-panel--expanded {
  width: min(800px, calc(100% - 32px));
  height: min(85vh, calc(100% - 32px));
}
.ehD-panel--enter { animation: ehD-panel-in 200ms var(--ease-out); }
.ehD-panel--closing { opacity: 0; transform: translateY(6px) scale(.97); transition: opacity 160ms var(--ease-out), transform 160ms var(--ease-out); pointer-events: none; }
@keyframes ehD-panel-in { from { opacity: 0; transform: translateY(8px) scale(.97); } to { opacity: 1; transform: none; } }

.ehD-panel-header {
  display: flex; align-items: center; flex: none; gap: 9px;
  height: 48px; padding: 0 8px 0 14px;
  border-bottom: 1px solid var(--border-subtle);
}
.ehD-panel-title { display: flex; align-items: baseline; gap: 6px; flex: 1; min-width: 0; white-space: nowrap; }
.ehD-panel-title strong { overflow: hidden; color: var(--text); font-size: 13px; font-weight: 650; letter-spacing: -0.012em; text-overflow: ellipsis; }
.ehD-panel-version { flex: none; color: var(--text-3); font-size: 10.5px; font-weight: 500; font-variant-numeric: tabular-nums; }

.ehD-tabs-row {
  display: flex; align-items: center; flex: none; gap: 6px;
  margin: 8px 16px 0;
}
.ehD-tabs {
  display: flex; flex: 1; min-width: 0; gap: 2px;
  padding: 2px;
  border: 1px solid var(--border); border-radius: 7px; background: var(--bg-inset);
}
.ehD-account-toggle {
  position: relative; flex: none;
  display: inline-flex; align-items: center; justify-content: center; gap: 2px;
  width: 34px; height: 34px; padding: 0;
  border: 1px solid var(--border); border-radius: 7px;
  background: var(--bg-inset); color: var(--text-2);
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}
.ehD-account-toggle::before {
  content: ''; position: absolute; inset: 2px; border-radius: 5px;
  background: transparent; pointer-events: none;
  transition: background-color 140ms ease;
}
.ehD-account-toggle > * { position: relative; }
.ehD-account-toggle:hover { color: var(--text); }
.ehD-account-toggle:hover::before { background: var(--bg-hover); }
.ehD-account-toggle[aria-expanded="true"] { border-color: var(--accent-soft-border); background: var(--bg-inset); color: var(--accent); }
.ehD-account-toggle[aria-expanded="true"]::before { background: var(--accent-soft); }
.ehD-account-toggle[aria-expanded="true"]:hover::before { background: var(--accent-soft); }
.ehD-account-toggle .ehD-icon { width: 14px; height: 14px; }
.ehD-account-dot { width: 6px; height: 6px; flex: none; border-radius: 50%; background: var(--text-3); }
.ehD-account-dot[data-tone="ok"] { background: var(--success); }
.ehD-account-dot[data-tone="warn"] { background: var(--warning); }
.ehD-account-dot[data-tone="danger"] { background: var(--danger); }
.ehD-account-dot[data-tone="muted"] { background: var(--text-3); }

.ehD-account-strip {
  flex: none; overflow: hidden;
  max-height: 32px; opacity: 1;
  transition: max-height 200ms var(--ease-out), opacity 160ms ease;
}
.ehD-account-strip.is-collapsed { max-height: 0; opacity: 0; pointer-events: none; }
.ehD-account-strip-inner {
  display: flex; align-items: center; gap: 6px;
  padding: 5px 16px 6px;
  border-bottom: 1px solid var(--border-subtle); background: var(--bg-subtle);
  color: var(--text-3); font-size: 10.5px; line-height: 16px; white-space: nowrap;
  overflow: hidden;
}
.ehD-account-item { display: inline-block; min-width: 0; }
.ehD-account-quota { flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis; }
.ehD-account-ip { flex: none; }
.ehD-account-label { color: var(--text-3); }
.ehD-account-value { color: var(--text-2); font-variant-numeric: tabular-nums; }
.ehD-account-ip[data-tone="ok"] .ehD-account-value { color: var(--success); }
.ehD-account-ip[data-tone="warn"] .ehD-account-value { color: var(--warning); }
.ehD-account-ip[data-tone="danger"] .ehD-account-value { color: var(--danger); }
.ehD-account-ip[data-tone="muted"] .ehD-account-value { color: var(--text-3); }
.ehD-account-fetch-error { flex: none; color: var(--warning); font-size: 10.5px; white-space: nowrap; }
.ehD-account-sep { flex: none; color: var(--border-strong); }
.ehD-account-spacer { flex: 1 1 auto; min-width: 2px; }
.ehD-account-updated {
  display: inline-flex; align-items: center; gap: 3px; flex: none;
  color: var(--text-3); font-variant-numeric: tabular-nums;
}
.ehD-account-updated .ehD-icon { width: 12px; height: 12px; }
.ehD-account-refresh {
  display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 22px; height: 22px; padding: 0; border-radius: 5px;
  color: var(--text-3);
  transition: background-color 140ms ease, color 140ms ease;
}
.ehD-account-refresh:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); }
.ehD-account-refresh:disabled { opacity: 0.55; cursor: default; }
.ehD-account-refresh .ehD-icon { width: 13px; height: 13px; }
.ehD-tab {
  flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  height: 28px; padding: 0 6px; border-radius: 5px;
  background: transparent; color: var(--text-2);
  font-size: 11.5px; font-weight: 500; white-space: nowrap;
  transition: background-color 140ms ease, color 140ms ease;
}
.ehD-tab:hover { color: var(--text); background: var(--bg-hover); }
.ehD-tab[aria-selected="true"] { background: var(--seg-active); color: var(--text); font-weight: 600; box-shadow: 0 1px 2px rgba(0, 0, 0, .1); }
.ehD-tab-count {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 16px; height: 16px; padding: 0 4px; border-radius: 999px;
  background: var(--bg-hover); color: var(--text-2);
  font-size: 9.5px; font-weight: 600; font-variant-numeric: tabular-nums;
}
.ehD-tab[aria-selected="true"] .ehD-tab-count { background: var(--accent-soft); color: var(--accent); }

.ehD-panel-scroll {
  min-height: 0; flex: 1 1 auto; overflow-x: hidden; overflow-y: auto;
  padding: 10px 16px 10px;
  overscroll-behavior: contain;
  scrollbar-width: thin; scrollbar-color: var(--scroll-thumb) transparent;
}
.ehD-panel-scroll--split { display: flex; flex-direction: column; overflow: hidden; }
.ehD-panel-scroll--split > .ehD-list-head, .ehD-panel-scroll--split > .ehD-log { flex: none; }
.ehD-panel-scroll::-webkit-scrollbar, .ehD-page-list::-webkit-scrollbar, .ehD-pick-list::-webkit-scrollbar, .ehD-split-list::-webkit-scrollbar, .ehD-split-detail::-webkit-scrollbar, .ehD-split-pages::-webkit-scrollbar { width: 8px; height: 8px; }
.ehD-panel-scroll::-webkit-scrollbar-thumb, .ehD-page-list::-webkit-scrollbar-thumb, .ehD-pick-list::-webkit-scrollbar-thumb, .ehD-split-list::-webkit-scrollbar-thumb, .ehD-split-detail::-webkit-scrollbar-thumb, .ehD-split-pages::-webkit-scrollbar-thumb {
  border: 2px solid transparent; border-radius: 8px; background: var(--scroll-thumb); background-clip: content-box;
}
.ehD-panel-footer {
  display: flex; align-items: center; flex: none; gap: 8px;
  padding: 9px 14px; border-top: 1px solid var(--border-subtle); background: var(--bg-window);
}

/* Fixed download-list footer (outside the scroll area) */
.ehD-list-foot {
  display: flex; align-items: center; flex: none; gap: 6px;
  padding: 8px 14px 9px; border-top: 1px solid var(--border-subtle); background: var(--bg-window);
}

/* Launcher pill */
.ehD-launcher {
  position: absolute; right: 16px; bottom: 16px; z-index: 10;
  display: flex; align-items: center; gap: 8px;
  max-width: calc(100% - 32px); height: 40px; padding: 0 12px 0 8px;
  border: 0; border-radius: 999px;
  background: var(--bg-window); color: var(--text);
  box-shadow: var(--shadow-window);
  transform-origin: bottom right;
  transition: background-color 140ms ease, transform 160ms var(--ease-out);
}
.ehD-launcher--enter { animation: ehD-launcher-in 180ms var(--ease-out); }
@keyframes ehD-launcher-in { from { opacity: 0; transform: translateY(6px) scale(.97); } to { opacity: 1; transform: none; } }
.ehD-launcher:hover { background: var(--bg-subtle); }
.ehD-launcher:active { background: var(--bg-active); }
.ehD-launcher-label { font-size: 12px; font-weight: 600; white-space: nowrap; }
.ehD-launcher-meta {
  display: inline-flex; align-items: center; gap: 5px;
  padding-left: 8px; border-left: 1px solid var(--border);
  color: var(--text-2); font-size: 10.5px; white-space: nowrap; font-variant-numeric: tabular-nums;
}
.ehD-launcher-meta[data-tone="accent"] { color: var(--accent); }
.ehD-launcher-meta[data-tone="danger"] { color: var(--danger); }
.ehD-launcher-meta[data-tone="warning"] { color: var(--warning); }
.ehD-launcher-meta:empty { display: none; }

/* State pills */
.ehD-state-pill {
  display: inline-flex; align-items: center; gap: 5px;
  height: 20px; padding: 0 7px; border: 1px solid var(--border); border-radius: 999px;
  background: var(--bg-window); color: var(--text-2);
  font-size: 10px; font-weight: 550; line-height: 1; white-space: nowrap; font-variant-numeric: tabular-nums;
}
.ehD-state-pill::before { width: 5px; height: 5px; border-radius: 50%; background: var(--text-3); content: ""; }
.ehD-state-pill--active { color: var(--accent); border-color: var(--accent-soft-border); background: var(--accent-soft); }
.ehD-state-pill--active::before { background: var(--accent); }
.ehD-state-pill--success { color: var(--success); border-color: transparent; background: var(--success-bg); }
.ehD-state-pill--success::before { background: var(--success); }
.ehD-state-pill--danger { color: var(--danger); border-color: transparent; background: var(--danger-bg); }
.ehD-state-pill--danger::before { background: var(--danger); }
.ehD-state-pill--paused { color: var(--warning); border-color: transparent; background: var(--warning-bg); }
.ehD-state-pill--paused::before { border-radius: 1px; background: var(--warning); box-shadow: 3px 0 0 var(--warning); transform: translateX(-1.5px); }

/* Progress */
.ehD-progress-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-top: 10px; color: var(--text-2); font-size: 11px; line-height: 16px; }
.ehD-progress-head strong { color: var(--text); font-size: 12.5px; font-weight: 650; font-variant-numeric: tabular-nums; }
.ehD-progress-track { position: relative; height: 6px; margin-top: 5px; overflow: hidden; border-radius: 999px; background: var(--bg-inset); }
.ehD-progress-track--sm { height: 4px; margin-top: 6px; }
.ehD-progress-fill { height: 100%; border-radius: inherit; background: var(--accent); transition: width 180ms ease; }
.ehD-progress-track--paused .ehD-progress-fill { background: var(--warning); }
.ehD-progress-track--done .ehD-progress-fill { background: var(--success); }
.ehD-progress-track--failed .ehD-progress-fill { background: var(--danger); }

/* Gallery summary */
.ehD-gallery { display: flex; align-items: flex-start; gap: 10px; }
.ehD-gallery .ehD-cover { width: 48px; height: 48px; }
.ehD-gallery-copy { min-width: 0; flex: 1; }
.ehD-gallery-title { color: var(--text); font-size: 12.5px; font-weight: 600; line-height: 17px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.ehD-gallery-meta { display: block; margin-top: 2px; color: var(--text-3); font-size: 10.5px; line-height: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.ehD-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 9px; }
.ehD-chip {
  display: inline-flex; align-items: center; gap: 4px;
  height: 22px; padding: 0 8px; border: 1px solid var(--border); border-radius: 999px;
  background: var(--bg-window); color: var(--text-2);
  font-size: 10px; font-weight: 550; line-height: 1; white-space: nowrap; text-decoration: none;
  font-variant-numeric: tabular-nums;
}
a.ehD-chip:hover { border-color: var(--border-strong); color: var(--text); }
.ehD-chip--warn { border-color: transparent; background: var(--warning-bg); color: var(--warning); }
.ehD-chip--accent { border-color: var(--accent-soft-border); background: var(--accent-soft); color: var(--accent); }
.ehD-chip--danger { border-color: transparent; background: var(--danger-bg); color: var(--danger); }

/* Primary actions */
.ehD-actions { display: flex; flex-direction: column; gap: 8px; margin-top: 11px; }
.ehD-collect-row { display: flex; gap: 8px; }
.ehD-collect-btn { flex: 1; justify-content: flex-start; height: 36px; padding: 0 12px; }
.ehD-collect-btn span { overflow: hidden; text-overflow: ellipsis; }
.ehD-square-btn { width: 36px; height: 36px; padding: 0; flex: none; }
.ehD-save-all { width: 100%; }
.ehD-inline-note {
  display: flex; align-items: center; gap: 6px; margin-top: 8px;
  padding: 7px 9px; border: 1px solid var(--accent-soft-border); border-radius: 6px;
  background: var(--accent-soft); color: var(--accent); font-size: 11px; line-height: 16px;
}
.ehD-inline-note .ehD-icon { width: 14px; height: 14px; flex: none; }
.ehD-inline-note .ehD-inline-spacer { flex: 1; }
.ehD-inline-note button { color: var(--accent); font-weight: 600; font-size: 11px; text-decoration: underline; text-underline-offset: 2px; }
.ehD-inline-note--warn { border-color: transparent; background: var(--warning-bg); color: var(--warning); }
.ehD-inline-note--warn button { color: var(--warning); }
.ehD-inline-note--danger { border-color: transparent; background: var(--danger-bg); color: var(--danger); }
.ehD-inline-note--danger button { color: var(--danger); }
.ehD-inline-note--stack { align-items: flex-start; flex-direction: column; gap: 5px; }
.ehD-inline-note--stack .ehD-inline-note-row { display: flex; align-items: center; gap: 6px; width: 100%; }
.ehD-inline-note--stack .ehD-inline-note-actions { display: flex; flex-wrap: wrap; gap: 6px; }

/* Task well (progress view) */
.ehD-task-well {
  margin-top: 12px; padding: 11px 12px 10px;
  border: 1px solid var(--border); border-radius: 8px; background: var(--bg-subtle);
}
.ehD-task-head { display: flex; align-items: center; gap: 8px; }
.ehD-task-title { display: flex; align-items: center; gap: 7px; min-width: 0; flex: 1; }
.ehD-pause-button { flex: none; height: 26px; padding: 0 6px; }
.ehD-task-metrics { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; padding-top: 9px; border-top: 1px solid var(--border-subtle); }
.ehD-metric-group { display: flex; align-items: baseline; gap: 7px; min-width: 0; }
.ehD-metric-key { flex: none; width: 48px; color: var(--text-3); font-size: 10.5px; line-height: 17px; }
.ehD-metric-values { display: flex; flex-wrap: wrap; align-items: baseline; gap: 1px 9px; min-width: 0; }
.ehD-metric { display: inline-flex; align-items: baseline; gap: 3px; color: var(--text-2); font-size: 10.5px; line-height: 17px; white-space: nowrap; }
.ehD-metric strong { color: var(--text); font-size: 11.5px; font-weight: 650; font-variant-numeric: tabular-nums; }
.ehD-metric--success strong { color: var(--success); }
.ehD-metric--danger strong, .ehD-metric--danger { color: var(--danger); }
.ehD-task-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-top: 8px; }
.ehD-task-note { display: flex; align-items: flex-start; gap: 5px; margin: 8px 0 0; color: var(--text-3); font-size: 10px; line-height: 15px; }
.ehD-task-note .ehD-icon { width: 12px; height: 12px; margin-top: 1px; flex: none; }
.ehD-task-note--warn { color: var(--warning); }
.ehD-task-note--danger { color: var(--danger); }
.ehD-task-note--success { color: var(--success); }

.ehD-page-list {
  position: relative; max-height: 200px; overflow-y: auto; margin-top: 9px; padding-top: 4px;
  border-top: 1px solid var(--border-subtle);
  scrollbar-width: thin; scrollbar-color: var(--scroll-thumb) transparent;
}
.ehD-page-row { padding: 5px 2px 6px; }
.ehD-page-list-note { display: block; padding: 4px 2px; color: var(--text-3); font-size: 10px; line-height: 14px; text-align: center; font-variant-numeric: tabular-nums; }
.ehD-page-line { position: relative; display: flex; align-items: baseline; gap: 6px; min-width: 0; font-size: 10.5px; line-height: 15px; }
.ehD-page-idx { flex: none; width: 24px; color: var(--text-3); font-variant-numeric: tabular-nums; }
.ehD-page-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text); font-family: var(--font-mono); font-size: 10px; }
.ehD-page-pct { flex: none; width: 30px; text-align: right; color: var(--text-3); font-variant-numeric: tabular-nums; }
.ehD-page-status { flex: none; min-width: 62px; text-align: right; color: var(--text-3); white-space: nowrap; }
.ehD-page-row--done .ehD-page-status { color: var(--success); }
.ehD-page-row--downloading .ehD-page-status { color: var(--success); }
.ehD-page-row--retrying .ehD-page-status { color: var(--warning); }
.ehD-page-row--failed .ehD-page-status { color: var(--danger); }
.ehD-page-track { position: relative; height: 3px; margin-top: 4px; overflow: visible; border-radius: 999px; background: var(--bg-inset); }
.ehD-page-track i { display: block; height: 100%; border-radius: inherit; background: var(--success); }
.ehD-page-row--done .ehD-page-track i { background: var(--success); }
.ehD-page-row--retrying .ehD-page-track i { background: var(--warning); }
.ehD-page-row--failed .ehD-page-track { background: var(--danger-bg); }
.ehD-page-row--failed .ehD-page-track i { background: var(--danger); }
.ehD-page-fail-mark {
  position: absolute; left: 0; top: 50%; z-index: 1; transform: translateY(-50%);
  display: inline-grid; place-items: center; width: 12px; height: 12px;
  border-radius: 50%; background: var(--danger); color: #fff;
  font-size: 9px; font-weight: 700; line-height: 1; box-shadow: 0 0 0 1px var(--bg-window);
}
.ehD-page-abort {
  position: absolute; right: 0; top: 50%; transform: translateY(-50%);
  height: 18px; padding: 0 6px; border-radius: 4px;
  background: var(--bg-window); border: 1px solid var(--border); color: var(--danger);
  font-size: 10px; font-weight: 550; line-height: 1; white-space: nowrap;
  opacity: 0; pointer-events: none; transition: opacity 120ms ease;
}
@media (hover: hover) and (pointer: fine) {
  .ehD-page-row:hover .ehD-page-abort { opacity: 1; pointer-events: auto; }
}
.ehD-page-abort:focus-visible { opacity: 1; pointer-events: auto; }
@media (hover: none), (pointer: coarse) {
  .ehD-page-abort { position: static; transform: none; opacity: 1; pointer-events: auto; margin-left: 4px; }
}

/* Options */
.ehD-options { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 9px; }
.ehD-field { display: flex; flex-direction: column; gap: 5px; }
.ehD-field-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ehD-field-top label, .ehD-field > label { color: var(--text); font-size: 11.5px; font-weight: 500; }
.ehD-info-btn { display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; color: var(--text-3); }
.ehD-info-btn:hover { background: var(--bg-hover); color: var(--text); }
.ehD-info-btn .ehD-icon { width: 13px; height: 13px; }
.ehD-check-row { display: flex; align-items: center; gap: 8px; min-height: 24px; color: var(--text); font-size: 11.5px; line-height: 17px; cursor: pointer; }
.ehD-check-row input { cursor: pointer; }
.ehD-disclosure { border-top: 1px solid var(--border-subtle); margin-top: 1px; }
.ehD-disclosure-trigger {
  display: flex; align-items: center; gap: 7px; width: 100%; height: 34px; padding: 0 2px;
  border-radius: 6px; background: transparent; color: var(--text-2); text-align: left;
}
.ehD-disclosure-trigger:hover { background: var(--bg-hover); color: var(--text); }
.ehD-disclosure-trigger > .ehD-icon:first-child { width: 15px; height: 15px; color: var(--text-3); }
.ehD-disclosure-label { flex: none; color: var(--text); font-size: 11.5px; font-weight: 600; }
.ehD-disclosure-chevron { width: 14px !important; height: 14px !important; flex: none; color: var(--text-3); transition: transform 150ms ease; }
.ehD-disclosure-trigger[aria-expanded="true"] .ehD-disclosure-chevron { transform: rotate(180deg); }
.ehD-token-list { display: flex; flex-wrap: wrap; gap: 3px 5px; color: var(--text-3); font-size: 10px; line-height: 16px; }
.ehD-token-list > span { display: inline-flex; align-items: center; gap: 3px; }
.ehD-token-list code { padding: 0 3px; border: 1px solid var(--border-subtle); border-radius: 3px; background: var(--bg-subtle); color: var(--text-2); font-family: var(--font-mono); font-size: 9.5px; }

/* Listing tab (本页画廊) */
.ehD-list-head { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; grid-template-areas: "title split primary" "helper split primary"; column-gap: 10px; align-items: center; }
.ehD-list-head > .ehD-section-label { grid-area: title; }
.ehD-list-head > .ehD-helper { grid-area: helper; display: flex; align-items: center; flex-wrap: wrap; gap: 3px 6px; min-width: 0; margin-top: 1px; font-variant-numeric: tabular-nums; }
.ehD-list-head > .ehD-helper .ehD-chip { flex: none; }
.ehD-list-head > .ehD-icon-btn { grid-area: split; }
.ehD-list-head > .ehD-btn { grid-area: primary; }
.ehD-pick-list { margin-top: 8px; }
.ehD-pick-item { border-bottom: 1px solid var(--border-subtle); }
.ehD-pick-item:last-child { border-bottom: 0; }
.ehD-pick-row { display: flex; align-items: center; gap: 9px; padding: 8px 0; }
.ehD-pick-item .ehD-queue-detail-panel { margin-top: 0; padding-bottom: 8px; }
.ehD-pick-row .ehD-cover { width: 36px; height: 36px; border-radius: 5px; }
.ehD-pick-copy { min-width: 0; flex: 1; }
.ehD-pick-title { color: var(--text); font-size: 11.5px; font-weight: 550; line-height: 16px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.ehD-pick-meta { display: block; margin-top: 1px; color: var(--text-3); font-size: 10px; line-height: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }
.ehD-add-toggle {
  display: inline-grid; place-items: center; flex: none;
  width: 28px; height: 28px; border: 1px solid var(--border); border-radius: 50%;
  background: var(--bg-window); color: var(--text-2);
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}
.ehD-add-toggle:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); }
.ehD-add-toggle[aria-pressed="true"] { border-color: var(--accent-fill); background: var(--accent-fill); color: var(--on-accent); }
.ehD-add-toggle .ehD-icon { width: 14px; height: 14px; }

/* Download list tab */
.ehD-queue-list { margin-top: 5px; }
.ehD-queue-item {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 7px 0; border-bottom: 1px solid var(--border-subtle);
}
.ehD-queue-item:last-child { border-bottom: 0; }
.ehD-queue-item.is-active {
  margin: 0 -8px; padding: 7px 8px 7px 10px; border-radius: 8px;
  background: var(--bg-subtle); box-shadow: inset 2px 0 0 var(--accent); border-bottom-color: transparent;
}
.ehD-queue-item.is-active.is-paused { box-shadow: inset 2px 0 0 var(--warning); }
.ehD-queue-item .ehD-cover { width: 40px; height: 40px; }
.ehD-queue-body { min-width: 0; flex: 1; }
.ehD-queue-top { display: flex; align-items: flex-start; gap: 6px; }
.ehD-queue-title { min-width: 0; flex: 1; color: var(--text); font-size: 11.5px; font-weight: 600; line-height: 15px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.ehD-queue-actions { display: flex; flex: none; gap: 1px; margin: -4px -4px 0 0; }
.ehD-queue-expand .ehD-icon { transition: transform 150ms ease; }
.ehD-queue-expand[aria-expanded="true"] .ehD-icon { transform: rotate(180deg); }
.ehD-queue-detail-panel { margin-top: 6px; }
.ehD-queue-detail-panel .ehD-split-detail { background: var(--bg-window); }
.ehD-queue-meta { margin-top: 1px; color: var(--text-3); font-size: 10px; line-height: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ehD-queue-status .ehD-queue-meta { margin-top: 0; min-width: 0; flex: 0 1 auto; }
.ehD-meta-cost { font-variant-numeric: tabular-nums; }
.ehD-queue-output { display: flex; align-items: center; gap: 4px; margin-top: 1px; color: var(--text-3); font-size: 10px; line-height: 14px; min-width: 0; }
.ehD-queue-output .ehD-icon { width: 11px; height: 11px; flex: none; }
.ehD-queue-output span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--font-mono); font-size: 9.5px; }
.ehD-queue-cost { display: block; color: var(--text-3); font-size: 10px; line-height: 14px; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.ehD-queue-status { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 7px; margin-top: 4px; }
.ehD-queue-sep { color: var(--text-3); font-size: 10px; line-height: 14px; }
.ehD-queue-detail { color: var(--text-3); font-size: 10px; line-height: 14px; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.ehD-queue-detail--danger { color: var(--danger); }
.ehD-queue-item .ehD-progress-track { margin-top: 5px; }
.ehD-queue-pages { margin-top: 6px; }
.ehD-page-list--queue { max-height: 160px; margin-top: 0; padding-top: 2px; }
.ehD-split-progress { margin-top: 6px; }
.ehD-split-progress .ehD-page-list--queue { max-height: 150px; }
.ehD-log { margin-top: 8px; }
.ehD-log-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ehD-log-toggle { display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 6px; border-radius: 6px; background: transparent; color: var(--text-2); font-size: 11px; font-weight: 550; }
.ehD-log-toggle:hover { background: var(--bg-hover); color: var(--text); }
.ehD-log-chevron { width: 13px; height: 13px; transition: transform 150ms ease; }
.ehD-log.is-open .ehD-log-chevron { transform: rotate(180deg); }
.ehD-log-count { display: inline-grid; place-items: center; min-width: 18px; height: 16px; padding: 0 5px; border-radius: 999px; background: var(--bg-inset); color: var(--text-3); font-size: 9.5px; font-variant-numeric: tabular-nums; }
.ehD-log-clear { height: 24px; padding: 0 6px; font-size: 10.5px; }
.ehD-log-clear .ehD-icon { width: 12px; height: 12px; }
.ehD-log-body { max-height: 160px; overflow-y: auto; margin-top: 5px; padding: 6px 8px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg-subtle); font-family: var(--font-mono); font-size: 10px; line-height: 15px; scrollbar-width: thin; scrollbar-color: var(--scroll-thumb) transparent; }
.ehD-log-row { display: flex; align-items: baseline; gap: 6px; padding: 1px 0; }
.ehD-log-time { flex: none; color: var(--text-3); font-variant-numeric: tabular-nums; }
.ehD-log-text { min-width: 0; color: var(--text-2); overflow-wrap: anywhere; }
.ehD-log-row--success .ehD-log-text { color: var(--success); }
.ehD-log-row--warn .ehD-log-text { color: var(--warning); }
.ehD-log-row--error .ehD-log-text { color: var(--danger); }
.ehD-log-empty { padding: 8px 4px; color: var(--text-3); text-align: center; }
.ehD-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 26px 12px 18px; text-align: center; }
.ehD-empty-icon { display: grid; place-items: center; width: 46px; height: 46px; margin-bottom: 11px; border: 1px solid var(--border); border-radius: 10px; background: var(--bg-subtle); color: var(--text-3); }
.ehD-empty-icon .ehD-icon { width: 21px; height: 21px; }
.ehD-empty h3 { margin: 0; color: var(--text); font-size: 13px; font-weight: 650; line-height: 20px; }
.ehD-empty p { max-width: 280px; margin: 5px 0 0; color: var(--text-2); font-size: 11.5px; line-height: 18px; }
.ehD-empty-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 13px; }

/* Download list split view (分栏模式) */
.ehD-split { display: grid; grid-template-columns: 132px minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); gap: 8px; margin-top: 8px; align-items: stretch; flex: 1 1 auto; min-height: 0; }
.ehD-panel--expanded .ehD-split { grid-template-columns: 180px minmax(0, 1fr); }
.ehD-split-list { display: flex; flex-direction: column; gap: 3px; min-width: 0; min-height: 0; overflow-y: auto; padding-right: 2px; scrollbar-width: thin; scrollbar-color: var(--scroll-thumb) transparent; }
.ehD-split-item {
  display: flex; flex-direction: row; align-items: center; gap: 6px; width: 100%; padding: 6px 7px;
  border: 1px solid transparent; border-radius: 6px; background: transparent; text-align: left;
  transition: background-color 140ms ease, border-color 140ms ease;
}
.ehD-split-item:hover { background: var(--bg-hover); }
.ehD-split-item.is-selected { border-color: var(--accent-soft-border); background: var(--accent-soft); }
.ehD-split-item-cover { width: 32px; height: 40px; border-radius: 4px; }
.ehD-split-item-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.ehD-split-item-title { color: var(--text); font-size: 10.5px; font-weight: 600; line-height: 14px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.ehD-split-item-meta { color: var(--text-3); font-size: 9.5px; line-height: 13px; font-variant-numeric: tabular-nums; }
.ehD-split-item.is-selected .ehD-split-item-meta { color: var(--accent); }
.ehD-split-detail { min-width: 0; min-height: 0; overflow-y: auto; padding: 8px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg-subtle); scrollbar-width: thin; scrollbar-color: var(--scroll-thumb) transparent; }
.ehD-panel-scroll--split .ehD-split-pages { max-height: none; overflow-y: visible; }
.ehD-split-head { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; }
.ehD-split-title { min-width: 0; color: var(--text); font-size: 11px; font-weight: 600; line-height: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ehD-split-count { flex: none; color: var(--text-3); font-size: 10px; font-variant-numeric: tabular-nums; }
.ehD-split-range { display: flex; align-items: center; gap: 4px; margin-top: 6px; }
.ehD-split-range .ehD-text-input { flex: 1; min-width: 0; height: 26px; font-size: 10.5px; }
.ehD-split-error { display: block; margin-top: 5px; color: var(--danger); font-size: 10px; line-height: 14px; }
.ehD-split-pages { max-height: 360px; overflow-y: auto; margin-top: 6px; padding-top: 4px; border-top: 1px solid var(--border-subtle); scrollbar-width: thin; scrollbar-color: var(--scroll-thumb) transparent; }
.ehD-split-page { display: flex; flex-direction: column; align-items: stretch; gap: 4px; padding: 5px 2px; border-bottom: 1px solid var(--border-subtle); }
.ehD-split-page:last-child { border-bottom: 0; }
.ehD-split-page-main { display: flex; align-items: center; gap: 7px; min-width: 0; }
.ehD-split-page-progress { min-width: 0; }
.ehD-split-page-progress .ehD-page-track { margin-top: 0; }
.ehD-split-page-label { display: flex; align-items: center; gap: 7px; flex: 1; min-width: 0; cursor: pointer; }
.ehD-split-page.is-excluded .ehD-split-page-name, .ehD-split-page.is-excluded .ehD-split-page-idx { color: var(--text-3); text-decoration: line-through; opacity: 0.7; }
.ehD-split-page.is-excluded .ehD-split-thumb { opacity: 0.45; }
.ehD-split-thumb-btn { display: block; flex: none; padding: 0; border-radius: 5px; cursor: zoom-in; transition: box-shadow 140ms ease; }
.ehD-split-thumb-btn:hover .ehD-split-thumb { box-shadow: 0 0 0 2px var(--accent-soft-border), inset 0 0 0 1px rgba(0, 0, 0, .06); }
.ehD-split-thumb { position: relative; display: block; flex: none; width: 64px; height: 80px; border-radius: 5px; overflow: hidden; background: var(--thumb-bg); box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .06); }
.ehD-split-thumb img { display: block; width: 100%; height: 100%; object-fit: contain; }
.ehD-split-thumb--empty { display: grid; place-items: center; color: var(--text-3); font-size: 10px; font-variant-numeric: tabular-nums; }
.ehD-split-page-idx { flex: none; width: 26px; color: var(--text-3); font-size: 10px; font-variant-numeric: tabular-nums; }
.ehD-split-page-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text); font-family: var(--font-mono); font-size: 10px; }
.ehD-split-note { padding: 5px 2px; color: var(--text-3); font-size: 10px; line-height: 14px; text-align: center; }
.ehD-split-more { display: flex; justify-content: center; margin-top: 4px; }
.ehD-split-empty { padding: 10px 4px; color: var(--text-3); font-size: 10.5px; line-height: 15px; text-align: center; }
.ehD-current-pages { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--border-subtle); }
.ehD-current-pages-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
.ehD-current-pages .ehD-split-pages { max-height: 240px; margin-top: 0; border-top: 0; }
.ehD-current-page .ehD-split-page-label { cursor: default; }

/* Page image viewer (lightbox) */
.ehD-viewer { position: fixed; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center; padding: 16px; }
.ehD-viewer-backdrop { position: absolute; inset: 0; background: var(--overlay); }
.ehD-viewer-panel {
  position: relative; display: flex; flex-direction: column;
  width: min(860px, calc(100% - 32px)); height: min(90vh, calc(100% - 32px)); max-height: calc(100% - 32px);
  overflow: hidden; border-radius: 12px; background: var(--bg-window); color: var(--text); box-shadow: var(--shadow-dialog);
}
.ehD-viewer-head { display: flex; align-items: center; flex: none; gap: 8px; padding: 8px 8px 8px 14px; border-bottom: 1px solid var(--border-subtle); }
.ehD-viewer-actions { display: flex; align-items: center; flex: none; gap: 4px; }
.ehD-viewer-mode { display: inline-flex; align-items: center; gap: 4px; width: auto; height: 32px; padding: 0 8px; border: 1px solid var(--border); border-radius: 999px; background: var(--bg-window); color: var(--text-2); font-size: 11px; font-weight: 550; white-space: nowrap; }
.ehD-viewer-mode:hover:not(:disabled) { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }
.ehD-viewer-mode .ehD-icon { width: 14px; height: 14px; }
.ehD-viewer-add { border: 1px solid var(--border); border-radius: 50%; background: var(--bg-window); }
.ehD-viewer-add:hover:not(:disabled) { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }
.ehD-viewer-add[aria-pressed="true"] { border-color: var(--accent-fill); background: var(--accent-fill); color: var(--on-accent); }
.ehD-viewer-add[aria-pressed="true"]:hover:not(:disabled) { border-color: var(--accent-fill-hover); background: var(--accent-fill-hover); color: var(--on-accent); }
.ehD-viewer-info { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
.ehD-viewer-gallery-row { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
.ehD-viewer-gallery { min-width: 0; overflow: hidden; color: var(--text); font-size: 11.5px; font-weight: 600; line-height: 16px; text-overflow: ellipsis; white-space: nowrap; }
.ehD-viewer-gallery-count { flex: none; color: var(--text-3); font-size: 10px; line-height: 14px; font-variant-numeric: tabular-nums; }
.ehD-viewer-sub { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.ehD-viewer-page { flex: none; color: var(--text-2); font-size: 10.5px; font-weight: 550; line-height: 14px; font-variant-numeric: tabular-nums; }
.ehD-viewer-name { min-width: 0; overflow: hidden; color: var(--text-3); font-family: var(--font-mono); font-size: 10px; line-height: 14px; text-overflow: ellipsis; white-space: nowrap; }
.ehD-viewer-body { display: flex; align-items: center; justify-content: space-between; flex: 1 1 auto; gap: 8px; min-height: 0; overflow: hidden; padding: 10px; background: var(--bg-subtle); }
.ehD-viewer-stage { position: relative; display: flex; align-items: center; justify-content: center; flex: none; max-width: 100%; max-height: 100%; min-width: 0; min-height: 0; overflow: hidden; }
.ehD-viewer-sprite { position: relative; flex: none; overflow: hidden; border-radius: 4px; background: var(--thumb-bg); box-shadow: var(--shadow-control); }
.ehD-viewer-img { display: block; max-width: 100%; max-height: 100%; border-radius: 4px; object-fit: contain; box-shadow: var(--shadow-control); }
.ehD-viewer-full-img { display: block; width: auto; height: auto; max-width: 100%; max-height: 100%; border-radius: 4px; object-fit: contain; box-shadow: var(--shadow-control); }
.ehD-viewer-full-status { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 16px; pointer-events: none; }
.ehD-viewer-full-status > * { pointer-events: auto; }
.ehD-viewer-full-pill { display: inline-flex; align-items: center; gap: 6px; padding: 7px 11px; border-radius: 999px; background: var(--bg-window); color: var(--text-2); box-shadow: var(--shadow-control); font-size: 11px; line-height: 16px; }
.ehD-viewer-full-status--error .ehD-viewer-full-pill { flex-direction: column; border-radius: 8px; padding: 10px 12px; max-width: 360px; text-align: center; }
.ehD-viewer-fallback-badge { position: absolute; left: 8px; top: 8px; z-index: 1; display: inline-flex; align-items: center; padding: 3px 8px; border-radius: 999px; background: var(--bg-window); color: var(--warning); box-shadow: var(--shadow-control); font-size: 10px; line-height: 14px; pointer-events: none; }
.ehD-viewer-empty { padding: 20px; color: var(--text-3); font-size: 11px; line-height: 16px; text-align: center; }
.ehD-viewer-nav { flex: none; width: 36px; height: 36px; border: 1px solid var(--border); border-radius: 50%; background: var(--bg-window); color: var(--text-2); }
.ehD-viewer-nav:hover:not(:disabled) { border-color: var(--border-strong); background: var(--bg-hover); color: var(--text); }
.ehD-viewer-foot { display: flex; align-items: center; justify-content: space-between; flex: none; gap: 8px; padding: 8px 14px 10px; border-top: 1px solid var(--border-subtle); }
.ehD-viewer-step { min-width: 84px; }
.ehD-viewer-hint { color: var(--text-3); font-size: 10px; line-height: 14px; text-align: center; }
.ehD-viewer-strip { display: flex; align-items: center; flex: none; gap: 8px; padding: 6px 10px 4px; border-top: 1px solid var(--border-subtle); background: var(--bg-window); }
.ehD-viewer-strip-track { display: flex; align-items: center; gap: 6px; flex: 1 1 auto; min-width: 0; overflow-x: auto; overflow-y: hidden; padding: 2px 2px 4px; scrollbar-width: thin; scrollbar-color: var(--scroll-thumb) transparent; }
.ehD-viewer-strip-page, .ehD-viewer-strip-cover { display: flex; flex-direction: column; align-items: center; gap: 2px; flex: none; padding: 0; border: 0; background: transparent; color: var(--text-3); }
.ehD-viewer-strip-thumb { position: relative; display: block; width: 40px; height: 52px; border-radius: 4px; overflow: hidden; background: var(--thumb-bg); box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .06); }
.ehD-viewer-strip-thumb img { display: block; width: 100%; height: 100%; object-fit: contain; }
.ehD-viewer-strip-thumb-loading { position: absolute; inset: 0; display: block; border-radius: inherit; background: var(--thumb-bg); pointer-events: none; }
[data-sprite-url].is-loaded .ehD-viewer-strip-thumb-loading { display: none; }
.ehD-viewer-strip-thumb--empty { display: grid; place-items: center; color: var(--text-3); font-size: 9px; font-variant-numeric: tabular-nums; }
.ehD-viewer-strip-page:hover .ehD-viewer-strip-thumb, .ehD-viewer-strip-cover:hover .ehD-cover { box-shadow: 0 0 0 2px var(--accent-soft-border), inset 0 0 0 1px rgba(0, 0, 0, .06); }
.ehD-viewer-strip-page.is-current .ehD-viewer-strip-thumb { box-shadow: 0 0 0 2px var(--accent), inset 0 0 0 1px rgba(0, 0, 0, .06); }
.ehD-viewer-strip-num { color: var(--text-3); font-size: 9px; line-height: 11px; font-variant-numeric: tabular-nums; }
.ehD-viewer-strip-page.is-current .ehD-viewer-strip-num { color: var(--accent); font-weight: 650; }
.ehD-viewer-strip-cover .ehD-cover { width: 40px; height: 52px; border-radius: 4px; }
.ehD-viewer-strip-cover-sprite { position: relative; display: block; width: 40px; height: 52px; border-radius: 4px; overflow: hidden; }
.ehD-viewer-strip-cover-sprite .ehD-cover { width: 100%; height: 100%; }
.ehD-viewer-strip-empty { padding: 18px 8px; color: var(--text-3); font-size: 10px; line-height: 14px; text-align: center; }
.ehD-viewer-strip-empty--loading { display: inline-flex; align-items: center; gap: 5px; }
.ehD-viewer-strip-empty--error { display: inline-flex; align-items: center; gap: 6px; }

/* Settings tab */
.ehD-subtabs { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border: 1px solid var(--border); border-radius: 7px; background: var(--bg-inset); }
.ehD-subtab { display: inline-flex; align-items: center; gap: 3px; height: 26px; padding: 0 10px; border-radius: 5px; background: transparent; color: var(--text-2); font-size: 11.5px; font-weight: 500; white-space: nowrap; }
.ehD-subtab:hover { color: var(--text); background: var(--bg-hover); }
.ehD-subtab[aria-selected="true"] { background: var(--seg-active); color: var(--text); font-weight: 600; box-shadow: 0 1px 2px rgba(0, 0, 0, .1); }
.ehD-settings-body { margin-top: 10px; }
.ehD-setting-row { padding: 7px 0; border-bottom: 1px solid var(--border-subtle); color: var(--text); font-size: 11.5px; line-height: 18px; }
.ehD-setting-row:last-child { border-bottom: 0; }
.ehD-setting-row label { cursor: pointer; }
.ehD-setting-num { width: 46px; height: 26px; padding: 0 4px; text-align: center; font-size: 11.5px; }
.ehD-setting-text { width: 112px; height: 26px; padding: 0 6px; font-size: 11px; }
.ehD-setting-row--stack { display: flex; flex-direction: column; gap: 6px; }
.ehD-setting-row--stack .ehD-setting-label { font-weight: 500; }
.ehD-setting-row--disabled { opacity: 0.5; }
.ehD-seg { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border: 1px solid var(--border); border-radius: 7px; background: var(--bg-inset); align-self: flex-start; }
.ehD-seg button { height: 24px; padding: 0 9px; border-radius: 5px; background: transparent; color: var(--text-2); font-size: 11px; font-weight: 500; white-space: nowrap; }
.ehD-seg button:hover { color: var(--text); background: var(--bg-hover); }
.ehD-seg button[aria-checked="true"] { background: var(--seg-active); color: var(--text); font-weight: 600; box-shadow: 0 1px 2px rgba(0, 0, 0, .1); }
.ehD-setting-templates { display: flex; flex-direction: column; gap: 4px; margin-top: 6px; }
.ehD-setting-templates--shared { margin-top: 0; padding: 6px 0 2px; }
.ehD-setting-templates .ehD-helper { font-size: 10px; }
.ehD-notes { margin-top: 8px; }
.ehD-settings-feedback { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--border-subtle); }
.ehD-notes-body { display: flex; flex-direction: column; gap: 5px; padding: 2px 2px 8px; color: var(--text-3); font-size: 10px; line-height: 15px; }
.ehD-notes-body p { margin: 0; }

/* Toasts */
.ehD-toasts {
  position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); z-index: 50;
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  pointer-events: none; max-width: calc(100% - 32px);
}
.ehD-toasts--raised { bottom: 68px; }
.ehD-toasts--viewer { top: 8px; bottom: auto; }
.ehD-toast {
  display: inline-flex; align-items: center; gap: 6px;
  max-width: 100%; padding: 7px 12px; border-radius: 999px;
  background: var(--text); color: var(--bg-window);
  box-shadow: var(--shadow-window);
  font-size: 11.5px; font-weight: 550; line-height: 16px;
  opacity: 1; transform: translateY(0);
  transition: opacity 220ms ease, transform 220ms ease;
}
@starting-style { .ehD-toast { opacity: 0; transform: translateY(8px); } }
.ehD-toast.is-leaving { opacity: 0; transform: translateY(6px); }
.ehD-toast span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

@media (prefers-reduced-motion: reduce) {
  .ehD-panel--enter { animation: ehD-fade-in 160ms ease; }
  .ehD-launcher--enter { animation: ehD-fade-in 160ms ease; }
  .ehD-panel--closing { transform: none; transition: opacity 140ms ease; }
  .ehD-account-strip { transition: none; }
  .ehD-toast { transition: opacity 200ms ease; }
  @starting-style { .ehD-toast { opacity: 0; transform: none; } }
  .ehD-toast.is-leaving { transform: none; }
  .ehD-btn:active:not(:disabled), .ehD-icon-btn:active:not(:disabled), .ehD-add-toggle:active, .ehD-add-btn:active, .ehD-page-addall:active:not(:disabled), .ehD-launcher:active, .ehD-split-item:active, .ehD-split-thumb-btn:active { transform: none; }
  .ehD-queue-expand .ehD-icon { transition: none; }
  @media (hover: hover) and (pointer: fine) { .ehD-add-btn:hover { transform: none; } }
}
@keyframes ehD-fade-in { from { opacity: 0; } to { opacity: 1; } }

@media (max-width: 520px) {
  .ehD-panel { right: 8px; bottom: 8px; width: calc(100% - 16px); height: calc(100% - 16px); max-height: calc(100% - 16px); }
  .ehD-panel--expanded { width: calc(100% - 16px); height: calc(100% - 16px); }
  .ehD-launcher { right: 8px; bottom: 8px; }
  .ehD-toasts { bottom: 58px; }
  .ehD-toasts--raised { bottom: 58px; }
  .ehD-toasts--viewer { top: 8px; bottom: auto; }
  .ehD-split { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr); }
  .ehD-panel--expanded .ehD-split { grid-template-columns: 1fr; }
  .ehD-split-list { flex-direction: row; overflow-x: auto; overflow-y: hidden; padding-bottom: 2px; padding-right: 0; }
  .ehD-split-item { flex: 0 0 132px; }
  .ehD-viewer { padding: 8px; }
  .ehD-viewer-panel { width: 100%; height: 100%; max-height: 100%; }
  .ehD-viewer-hint { display: none; }
  .ehD-viewer-strip { padding: 5px 8px 3px; gap: 6px; }
  .ehD-account-strip-inner { padding: 5px 12px 6px; gap: 5px; }
}

`;

  // src/ui/widget.js
  var VERSION = "2.0.41";
  var LISTING_SCROLL_SETTLE_MS = 700;
  function prefersReducedMotion(container) {
    try {
      var view = container && container.ownerDocument && container.ownerDocument.defaultView || (typeof window !== "undefined" ? window : null);
      if (!view || typeof view.matchMedia !== "function") return false;
      var query = view.matchMedia("(prefers-reduced-motion: reduce)");
      return !!(query && query.matches);
    } catch (e) {
      return false;
    }
  }
  function computeCenteredScroll(container, target) {
    if (!container || !target) return null;
    if (typeof container.getBoundingClientRect !== "function" || typeof target.getBoundingClientRect !== "function") return null;
    var canScrollY = container.scrollHeight > container.clientHeight;
    var canScrollX = !canScrollY && container.scrollWidth > container.clientWidth;
    if (!canScrollY && !canScrollX) return null;
    var containerRect = container.getBoundingClientRect();
    var targetRect = target.getBoundingClientRect();
    if (!containerRect || !targetRect) return null;
    var offsetHeight = Number(container.offsetHeight) || 0;
    var offsetWidth = Number(container.offsetWidth) || 0;
    var scaleY = offsetHeight > 0 && containerRect.height > 0 ? containerRect.height / offsetHeight : 1;
    var scaleX = offsetWidth > 0 && containerRect.width > 0 ? containerRect.width / offsetWidth : 1;
    if (!(scaleY > 0)) scaleY = 1;
    if (!(scaleX > 0)) scaleX = 1;
    var result = { axis: canScrollY ? "y" : "x", top: null, left: null, moved: false };
    if (canScrollY) {
      var originTop = containerRect.top + (Number(container.clientTop) || 0) * scaleY;
      var viewHeight = Number(container.clientHeight) || 0;
      var currentTop = Number(container.scrollTop) || 0;
      var targetCenterY = ((targetRect.top + targetRect.bottom) / 2 - originTop) / scaleY + currentTop;
      var maxTop = Math.max(0, (Number(container.scrollHeight) || 0) - viewHeight);
      var desiredTop = Math.min(maxTop, Math.max(0, targetCenterY - viewHeight / 2));
      result.top = desiredTop;
      result.moved = Math.abs(desiredTop - currentTop) > 0.5;
    } else {
      var originLeft = containerRect.left + (Number(container.clientLeft) || 0) * scaleX;
      var viewWidth = Number(container.clientWidth) || 0;
      var currentLeft = Number(container.scrollLeft) || 0;
      var targetCenterX = ((targetRect.left + targetRect.right) / 2 - originLeft) / scaleX + currentLeft;
      var maxLeft = Math.max(0, (Number(container.scrollWidth) || 0) - viewWidth);
      var desiredLeft = Math.min(maxLeft, Math.max(0, targetCenterX - viewWidth / 2));
      result.left = desiredLeft;
      result.moved = Math.abs(desiredLeft - currentLeft) > 0.5;
    }
    return result;
  }
  function scrollIntoViewCenter(container, target, options) {
    var computed = computeCenteredScroll(container, target);
    if (!computed || !computed.moved) return false;
    var behavior = options && options.smooth === false ? "auto" : prefersReducedMotion(container) ? "auto" : "smooth";
    if (typeof container.scrollTo === "function") {
      if (computed.axis === "y") container.scrollTo({ top: computed.top, behavior });
      else container.scrollTo({ left: computed.left, behavior });
    } else if (computed.axis === "y") {
      container.scrollTop = computed.top;
    } else {
      container.scrollLeft = computed.left;
    }
    return true;
  }
  function mountWidget(deps) {
    deps = deps || {};
    var doc = deps.document || (typeof document !== "undefined" ? document : null);
    if (!doc) throw new Error("mountWidget requires a document");
    var win = deps.window || (typeof window !== "undefined" ? window : null);
    var initialSettings = normalizeSetting(deps.getSettings ? deps.getSettings() : {});
    function readStoredBool(key, fallback) {
      try {
        var raw = win && win.localStorage ? win.localStorage.getItem(key) : null;
        if (raw === "1" || raw === "true") return true;
        if (raw === "0" || raw === "false") return false;
      } catch (e) {
      }
      return fallback;
    }
    function writeStoredBool(key, value) {
      try {
        if (win && win.localStorage) win.localStorage.setItem(key, value ? "1" : "0");
      } catch (e) {
      }
    }
    var ui = {
      open: readStoredBool("ehd-panel-open", true),
      tab: "current",
      settingsTab: "basic",
      notesOpen: false,
      logOpen: false,
      confirmClearAll: false,
      panelAnim: "enter",
      panelClosing: false,
      settingsDraft: normalizeSetting(initialSettings),
      settingsSaved: normalizeSetting(initialSettings),
      splitMode: false,
      splitSelectedId: null,
      expandedItemId: null,
      listingSplitMode: false,
      listingSplitSelectedGid: null,
      expandedListingGid: null,
      panelExpanded: readStoredBool("ehd-panel-expanded", false),
      accountStripOpen: true,
      viewer: null,
      splitRangeDraft: "",
      splitRangeError: "",
      splitPageWindow: SPLIT_PAGE_WINDOW,
      currentPageWindow: SPLIT_PAGE_WINDOW,
      scrollByTab: {},
      resetScroll: false,
      lastTab: null,
      pageListScroll: { firstActive: null, scrollTop: 0 }
    };
    var lastCtx = null;
    var loadedSpriteUrls = /* @__PURE__ */ new Set();
    var pendingSpriteUrls = /* @__PURE__ */ new Set();
    var stripObserver = null;
    var stripObserverTrack = null;
    var lastRenderedViewerKey = null;
    var pendingListingScrollGid = null;
    var listingFollowGid = null;
    var listingFollowHeight = null;
    var listingScrollAnim = null;
    var lastLogId = null;
    var logOpenLast = false;
    var boundPanel = null;
    var boundStrip = null;
    var boundStripTrack = null;
    var animBoundNodes = /* @__PURE__ */ new WeakSet();
    var listItemHtmlCache = /* @__PURE__ */ new WeakMap();
    var confirmTimer = null;
    var closingTimer = null;
    var accountStripTimer = null;
    var panelHover = false;
    var accountStripFocus = false;
    var destroyed = false;
    var host = doc.createElement("div");
    host.id = "ehd-root";
    host.setAttribute("data-theme", "light");
    var shadow = host.attachShadow ? host.attachShadow({ mode: "open" }) : null;
    if (!shadow) throw new Error("Shadow DOM is not supported");
    shadow.innerHTML = "<style>" + styles_default + '</style><div class="ehD-layer"><div id="ehd-widget"></div><div class="ehD-toasts" id="ehd-toasts" role="status" aria-live="polite"></div></div>';
    (doc.documentElement || doc.body).appendChild(host);
    var widgetEl = shadow.getElementById("ehd-widget");
    var toastsEl = shadow.getElementById("ehd-toasts");
    function attrValue(node, attr) {
      return attr.namespaceURI ? node.getAttributeNS(attr.namespaceURI, attr.localName) : node.getAttribute(attr.name);
    }
    function hasNodeAttr(node, attr) {
      return attr.namespaceURI ? node.hasAttributeNS(attr.namespaceURI, attr.localName) : node.hasAttribute(attr.name);
    }
    function setNodeAttr(node, attr) {
      if (attr.namespaceURI) node.setAttributeNS(attr.namespaceURI, attr.name, attr.value);
      else node.setAttribute(attr.name, attr.value);
    }
    function removeNodeAttr(node, attr) {
      if (attr.namespaceURI) node.removeAttributeNS(attr.namespaceURI, attr.localName);
      else node.removeAttribute(attr.name);
    }
    function morphAttributes(from, to) {
      var i;
      var attr;
      var fromAttrs = from.attributes;
      for (i = fromAttrs.length - 1; i >= 0; i--) {
        attr = fromAttrs[i];
        if (!hasNodeAttr(to, attr)) removeNodeAttr(from, attr);
      }
      var toAttrs = to.attributes;
      for (i = 0; i < toAttrs.length; i++) {
        attr = toAttrs[i];
        if (attrValue(from, attr) !== attr.value) setNodeAttr(from, attr);
      }
    }
    function isTextLikeInputType(type) {
      return type === "text" || type === "number" || type === "search" || type === "tel" || type === "url" || type === "password" || type === "email";
    }
    function syncFormState(from, to) {
      var tag = from.tagName;
      var active = shadow.activeElement;
      if (tag === "INPUT") {
        var type = (to.getAttribute("type") || "text").toLowerCase();
        if (type === "checkbox" || type === "radio") {
          var checked = to.hasAttribute("checked");
          if (from.checked !== checked) from.checked = checked;
        } else if (type !== "file") {
          var value = to.hasAttribute("value") ? to.getAttribute("value") : "";
          if (from.value !== value && !(active === from && isTextLikeInputType(type))) from.value = value;
        }
      } else if (tag === "TEXTAREA") {
        if (from.value !== to.value && active !== from) from.value = to.value;
      } else if (tag === "OPTION") {
        var selected = to.hasAttribute("selected");
        if (from.selected !== selected) from.selected = selected;
      }
      if ("disabled" in from) {
        var disabled = to.hasAttribute("disabled");
        if (from.disabled !== disabled) from.disabled = disabled;
      }
    }
    function morphNode(from, to, skipSelector) {
      if (from.nodeType !== to.nodeType) return false;
      if (from.nodeType === 3 || from.nodeType === 8) {
        if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue;
        return true;
      }
      if (from.nodeType !== 1) return false;
      if (from.tagName !== to.tagName || from.namespaceURI !== to.namespaceURI) return false;
      morphAttributes(from, to);
      if (!(skipSelector && typeof to.matches === "function" && to.matches(skipSelector))) morphChildren(from, to, skipSelector);
      syncFormState(from, to);
      return true;
    }
    function morphChildren(fromParent, toParent, skipSelector) {
      var fromChild = fromParent.firstChild;
      var toChild = toParent.firstChild;
      while (toChild) {
        var nextTo = toChild.nextSibling;
        if (!fromChild) {
          fromParent.appendChild(toChild.cloneNode(true));
        } else {
          var nextFrom = fromChild.nextSibling;
          if (!morphNode(fromChild, toChild, skipSelector)) {
            fromParent.replaceChild(toChild.cloneNode(true), fromChild);
          }
          fromChild = nextFrom;
        }
        toChild = nextTo;
      }
      while (fromChild) {
        var next = fromChild.nextSibling;
        fromParent.removeChild(fromChild);
        fromChild = next;
      }
    }
    function patchWidgetHtml(html, skipSelector) {
      var template = doc.createElement("template");
      template.innerHTML = html;
      morphChildren(widgetEl, template.content || template, skipSelector);
    }
    function patchListItems(container, items, keyAttr) {
      if (!container || !items) return;
      var existing = /* @__PURE__ */ new Map();
      var child = container.firstChild;
      while (child) {
        var nextChild = child.nextSibling;
        var key = child.nodeType === 1 ? child.getAttribute(keyAttr) : null;
        if (key !== null && !existing.has(key)) existing.set(key, child);
        else container.removeChild(child);
        child = nextChild;
      }
      var wanted = /* @__PURE__ */ new Set();
      for (var w = 0; w < items.length; w++) wanted.add(String(items[w].id));
      existing.forEach(function(node2, existingKey) {
        if (!wanted.has(existingKey)) {
          container.removeChild(node2);
          existing.delete(existingKey);
        }
      });
      if (!existing.size) {
        var batchHtml = "";
        for (var b = 0; b < items.length; b++) batchHtml += items[b].html;
        var batchTemplate = doc.createElement("template");
        batchTemplate.innerHTML = batchHtml;
        var batchFragment = batchTemplate.content || batchTemplate;
        var batchNodes = [];
        var batchChild = batchFragment.firstChild;
        while (batchChild) {
          var nextBatch = batchChild.nextSibling;
          if (batchChild.nodeType === 1) batchNodes.push(batchChild);
          batchChild = nextBatch;
        }
        if (batchNodes.length === items.length && batchFragment.childNodes.length === items.length) {
          for (var n = 0; n < batchNodes.length; n++) listItemHtmlCache.set(batchNodes[n], items[n].html);
          container.appendChild(batchFragment);
          return;
        }
      }
      var template = null;
      function parseItem(html2) {
        if (!template) template = doc.createElement("template");
        template.innerHTML = html2;
        return (template.content || template).firstElementChild;
      }
      var nodes = [];
      for (var i = 0; i < items.length; i++) {
        var id = String(items[i].id);
        var html = items[i].html;
        var node = existing.get(id) || null;
        if (node) existing.delete(id);
        if (node && listItemHtmlCache.get(node) === html) {
          nodes.push(node);
          continue;
        }
        var fresh = parseItem(html);
        if (!fresh) {
          if (node) container.removeChild(node);
          continue;
        }
        if (node && morphNode(node, fresh)) {
          listItemHtmlCache.set(node, html);
          nodes.push(node);
        } else {
          listItemHtmlCache.set(fresh, html);
          if (node) container.replaceChild(fresh, node);
          nodes.push(fresh);
        }
      }
      var cursor = container.firstChild;
      for (var k = 0; k < nodes.length; k++) {
        var target = nodes[k];
        if (target === cursor) {
          cursor = cursor.nextSibling;
          continue;
        }
        container.insertBefore(target, cursor);
      }
      while (cursor) {
        var removeNext = cursor.nextSibling;
        container.removeChild(cursor);
        cursor = removeNext;
      }
    }
    function patchListDom(ctx) {
      var data = renderListItems(ctx);
      if (!data || !data.items.length) return;
      var container = shadow.querySelector(data.mode === "split" ? ".ehD-split-list" : ".ehD-queue-list");
      if (container) patchListItems(container, data.items, data.keyAttr);
    }
    function getViewModel2() {
      var ctx = deps.getViewModel ? deps.getViewModel(ui) : {};
      ctx = ctx || {};
      ctx.tab = ui.tab;
      ctx.settingsTab = ui.settingsTab;
      ctx.notesOpen = ui.notesOpen;
      ctx.logOpen = ui.logOpen;
      ctx.logs = Array.isArray(ctx.logs) ? ctx.logs : [];
      ctx.confirmClearAll = ui.confirmClearAll;
      ctx.splitMode = ui.splitMode;
      ctx.splitSelectedId = ui.splitSelectedId;
      ctx.expandedItemId = ui.expandedItemId;
      ctx.listingSplitMode = ui.listingSplitMode;
      ctx.listingSplitSelectedGid = ui.listingSplitSelectedGid;
      ctx.expandedListingGid = ui.expandedListingGid;
      ctx.panelExpanded = ui.panelExpanded;
      ctx.accountStripOpen = ui.accountStripOpen;
      ctx.splitRangeDraft = ui.splitRangeDraft !== "" ? ui.splitRangeDraft : ctx.splitItem && ctx.splitItem.options && ctx.splitItem.options.range || "";
      ctx.splitRangeError = ui.splitRangeError;
      ctx.splitPageWindow = ui.splitPageWindow;
      ctx.currentPageWindow = ui.currentPageWindow;
      ctx.settings = ui.settingsSaved;
      ctx.settingsDraft = ui.settingsDraft;
      ctx.version = VERSION;
      return ctx;
    }
    function captureFocus() {
      var el = shadow.activeElement;
      if (!el) return null;
      return {
        el,
        id: el.id || null,
        action: el.dataset ? el.dataset.action : null,
        setting: el.dataset ? el.dataset.setting : null,
        value: el.dataset ? el.dataset.value : null,
        page: el.dataset ? el.dataset.page : null,
        gid: el.dataset ? el.dataset.gid : null,
        itemId: el.dataset ? el.dataset.id : null,
        inViewer: !!(el.closest && el.closest(".ehD-viewer")),
        start: typeof el.selectionStart === "number" ? el.selectionStart : null,
        end: typeof el.selectionEnd === "number" ? el.selectionEnd : null
      };
    }
    function restoreFocus(focus) {
      if (!focus) return;
      var el = focus.el && shadow.contains(focus.el) ? focus.el : null;
      if (!el && focus.id) el = shadow.getElementById(focus.id);
      if (!el && focus.setting) el = shadow.querySelector('[data-setting="' + focus.setting + '"]');
      if (!el && focus.action) {
        var scope = focus.inViewer ? shadow.querySelector(".ehD-viewer") : shadow;
        el = (scope || shadow).querySelector('[data-action="' + focus.action + '"]' + (focus.value ? '[data-value="' + focus.value + '"]' : "") + (focus.page ? '[data-page="' + focus.page + '"]' : "") + (focus.gid ? '[data-gid="' + focus.gid + '"]' : "") + (focus.itemId ? '[data-id="' + focus.itemId + '"]' : ""));
      }
      if (el && typeof el.focus === "function") {
        if (shadow.activeElement !== el) {
          try {
            el.focus({ preventScroll: true });
          } catch (e) {
            try {
              el.focus();
            } catch (e2) {
            }
          }
        }
        if (focus.start !== null && typeof el.setSelectionRange === "function") {
          try {
            el.setSelectionRange(focus.start, focus.end);
          } catch (e3) {
          }
        }
      }
    }
    function firstActivePageIndex(listEl) {
      if (!listEl) return null;
      var rows = listEl.querySelectorAll(".ehD-page-row");
      for (var i = 0; i < rows.length; i++) {
        if (!rows[i].classList.contains("ehD-page-row--done")) {
          return rows[i].getAttribute("data-page-row");
        }
      }
      return null;
    }
    function scrollPageListToActive() {
      var listEl = shadow.getElementById("ehd-page-list");
      if (!listEl) return;
      var row = listEl.querySelector(".ehD-page-row:not(.ehD-page-row--done)");
      if (row) {
        var top = row.offsetTop || 0;
        listEl.scrollTop = Math.max(0, top - 30);
      }
    }
    function findListingScrollTarget(gid) {
      if (gid === null || gid === void 0) return null;
      var container;
      var selector;
      if (ui.listingSplitMode) {
        container = shadow.querySelector(".ehD-split-list");
        selector = ".ehD-split-item";
      } else {
        container = shadow.querySelector(".ehD-panel-scroll");
        selector = ".ehD-pick-item";
      }
      if (!container) return null;
      var items = container.querySelectorAll(selector);
      for (var i = 0; i < items.length; i++) {
        if (String(items[i].getAttribute("data-gid")) !== String(gid)) continue;
        return { container, target: items[i] };
      }
      return null;
    }
    function listingItemHeight(target) {
      if (!target) return 0;
      var offsetHeight = Number(target.offsetHeight) || 0;
      if (offsetHeight > 0) return offsetHeight;
      if (typeof target.getBoundingClientRect === "function") {
        var rect = target.getBoundingClientRect();
        if (rect && rect.height > 0) return Math.round(rect.height);
      }
      return 0;
    }
    function clearListingScrollTracking() {
      if (!listingScrollAnim) return;
      var anim = listingScrollAnim;
      listingScrollAnim = null;
      if (anim.timer !== null) clearTimeout(anim.timer);
      if (anim.onScrollEnd && anim.container && typeof anim.container.removeEventListener === "function") {
        anim.container.removeEventListener("scrollend", anim.onScrollEnd);
      }
    }
    function stopListingScrollAnimation() {
      var anim = listingScrollAnim;
      if (!anim) return;
      clearListingScrollTracking();
      var container = anim.container;
      if (!container) return;
      var currentTop = Number(container.scrollTop) || 0;
      var currentLeft = Number(container.scrollLeft) || 0;
      if (typeof container.scrollTo === "function") {
        if (anim.top === null && anim.left !== null) container.scrollTo({ left: currentLeft, behavior: "auto" });
        else container.scrollTo({ top: currentTop, behavior: "auto" });
      } else {
        container.scrollTop = currentTop;
        container.scrollLeft = currentLeft;
      }
    }
    function startListingScrollAnimation(gid, found, computed) {
      clearListingScrollTracking();
      if (typeof found.container.scrollTo !== "function") return;
      var anim = {
        gid: String(gid),
        kind: ui.listingSplitMode ? "split" : "panel",
        container: found.container,
        top: computed.top,
        left: computed.left,
        timer: null,
        onScrollEnd: null
      };
      anim.onScrollEnd = function() {
        if (listingScrollAnim !== anim) return;
        var current2 = anim.top !== null ? Number(found.container.scrollTop) || 0 : Number(found.container.scrollLeft) || 0;
        var destination = anim.top !== null ? anim.top : anim.left;
        if (Math.abs(current2 - destination) <= 1) clearListingScrollTracking();
      };
      if (typeof found.container.addEventListener === "function") {
        found.container.addEventListener("scrollend", anim.onScrollEnd);
      }
      anim.timer = setTimeout(function() {
        if (listingScrollAnim === anim) clearListingScrollTracking();
      }, LISTING_SCROLL_SETTLE_MS);
      listingScrollAnim = anim;
    }
    function scrollListingItemIntoView(gid) {
      var found = findListingScrollTarget(gid);
      if (!found) return null;
      var computed = computeCenteredScroll(found.container, found.target);
      if (!computed || !computed.moved) {
        clearListingScrollTracking();
        return found;
      }
      startListingScrollAnimation(gid, found, computed);
      scrollIntoViewCenter(found.container, found.target);
      return found;
    }
    function applyListingScroll(gid) {
      var found = scrollListingItemIntoView(gid);
      if (!found) return false;
      listingFollowGid = String(gid);
      listingFollowHeight = listingItemHeight(found.target);
      return true;
    }
    function clearListingFollow() {
      listingFollowGid = null;
      listingFollowHeight = null;
    }
    function syncListingScrollMemory(tab, scrollEl) {
      if (!scrollEl) return;
      if (listingScrollAnim && listingScrollAnim.container === scrollEl && listingScrollAnim.top !== null) {
        ui.scrollByTab[tab] = listingScrollAnim.top;
      } else {
        ui.scrollByTab[tab] = scrollEl.scrollTop;
      }
    }
    function onListingUserScroll(event) {
      if (!event || event.defaultPrevented) return;
      if (listingFollowGid === null && !listingScrollAnim) return;
      var target = event.target;
      if (!target || typeof target.closest !== "function") return;
      if (!target.closest(".ehD-panel-scroll, .ehD-split-list")) return;
      clearListingFollow();
      stopListingScrollAnimation();
    }
    function onListingScrollKeydown(event) {
      if (!event || event.defaultPrevented) return;
      var key = event.key;
      if (key !== "ArrowUp" && key !== "ArrowDown" && key !== "PageUp" && key !== "PageDown" && key !== "Home" && key !== "End" && key !== " " && key !== "Spacebar" && key !== "Space") return;
      onListingUserScroll(event);
    }
    function renderLauncherHtml(anim, ctx) {
      var info = ctx.launcher || { text: "", tone: "" };
      var aria = info.text ? t("launcher.aria", { meta: info.text }) : t("launcher.open");
      return '<button class="ehD-launcher' + (anim === "enter" ? " ehD-launcher--enter" : "") + '" id="ehd-launcher" type="button" data-action="open-panel" aria-label="' + esc(aria) + '" title="' + esc(t("launcher.open")) + '"><span class="ehD-brand-mark" aria-hidden="true">' + icon("download") + '</span><span class="ehD-launcher-label">' + esc(t("launcher.label")) + '</span><span class="ehD-launcher-meta"' + (info.tone ? ' data-tone="' + info.tone + '"' : "") + ">" + esc(info.text) + "</span></button>";
    }
    function formatBanRemaining(ms) {
      var total = Math.floor((Number(ms) || 0) / 1e3);
      if (total <= 0) return "";
      var hours = Math.floor(total / 3600);
      var minutes = Math.floor(total % 3600 / 60);
      var seconds = total % 60;
      if (hours > 0) {
        if (minutes > 0) return t("account.duration.hm", { hours, minutes });
        return t("account.duration.h", { hours });
      }
      if (minutes > 0) return t("account.duration.m", { minutes });
      return t("account.duration.s", { seconds });
    }
    function accountFetchFailed(limits) {
      return limits.lastFetchOk === false && !limits.loading;
    }
    function accountIpState(limits) {
      var failed = accountFetchFailed(limits);
      if (limits.suspended) return { tone: "danger", text: t("account.ip.suspended") };
      if (limits.ipBanned) {
        var remaining = formatBanRemaining(limits.ipBanRemainingMs);
        if (remaining) return { tone: "warn", text: t("account.ip.bannedRemaining", { time: remaining }) };
        return { tone: "warn", text: t("account.ip.banned") };
      }
      if (limits.mode === "ip") {
        if (limits.restricted) return { tone: "warn", text: t("account.ip.restricted") };
        if (failed) return { tone: "warn", text: t("account.ip.unknown") };
        return { tone: "ok", text: t("account.ip.normal") };
      }
      if (limits.cur !== null && limits.cur !== void 0 && limits.total !== null && limits.total !== void 0) {
        if (failed) return { tone: "warn", text: t("account.ip.unknown") };
        return { tone: "ok", text: t("account.ip.normal") };
      }
      if (limits.loading) return { tone: "muted", text: t("account.ip.loading") };
      if (failed) return { tone: "warn", text: t("account.ip.fetchFailed") };
      return { tone: "muted", text: t("account.ip.unknown") };
    }
    function renderAccountStripHtml(ctx) {
      var limits = ctx.limits || {};
      var loading = !!limits.loading;
      var hasQuota = limits.cur !== null && limits.cur !== void 0 && limits.total !== null && limits.total !== void 0;
      var quotaValue;
      if (hasQuota) quotaValue = t("account.quotaValue", { cur: fmtNum(limits.cur), total: fmtNum(limits.total), available: fmtNum(limits.available) });
      else if (limits.mode === "ip") quotaValue = t("account.quota.ip");
      else if (loading) quotaValue = t("account.quota.loading");
      else quotaValue = t("account.quota.empty");
      var ipState = accountIpState(limits);
      var failed = accountFetchFailed(limits);
      var fetchErrorHtml = "";
      if (failed) {
        var failText = limits.timestamp ? t("account.fetchFailedCache", { time: formatTime(limits.timestamp) }) : t("account.fetchFailed");
        fetchErrorHtml = '<span class="ehD-account-sep" aria-hidden="true">·</span><span class="ehD-account-item ehD-account-fetch-error" data-tone="warn" title="' + esc(limits.lastError || "") + '">' + esc(failText) + "</span>";
      }
      var updatedText = limits.timestamp ? formatTime(limits.timestamp) : t("account.updated.never");
      var updatedTitle = limits.timestamp ? t("account.updated", { time: formatTime(limits.timestamp) }) : t("account.updated.never");
      var refreshLabel = t("account.refresh");
      var open = ctx.accountStripOpen !== false;
      return '<div class="ehD-account-strip' + (open ? "" : " is-collapsed") + '" id="ehd-account-strip" aria-hidden="' + (open ? "false" : "true") + '"><div class="ehD-account-strip-inner"><span class="ehD-account-item ehD-account-quota" title="' + esc(t("account.quotaLabel") + " " + quotaValue) + '"><span class="ehD-account-label">' + esc(t("account.quotaLabel")) + '</span> <span class="ehD-account-value">' + esc(quotaValue) + '</span></span><span class="ehD-account-sep" aria-hidden="true">·</span><span class="ehD-account-item ehD-account-ip" data-tone="' + ipState.tone + '" title="' + esc(t("account.ip") + " " + ipState.text) + '"><span class="ehD-account-label">' + esc(t("account.ip")) + '</span> <span class="ehD-account-value">' + esc(ipState.text) + "</span></span>" + fetchErrorHtml + '<span class="ehD-account-spacer"></span><span class="ehD-account-updated" title="' + esc(updatedTitle) + '" aria-label="' + esc(updatedTitle) + '">' + icon("clock") + "<span>" + esc(updatedText) + '</span></span><button class="ehD-account-refresh" type="button" data-action="refresh-limits" aria-label="' + esc(refreshLabel) + '" title="' + esc(refreshLabel) + '"' + (loading ? " disabled" : "") + ">" + icon("retry", loading ? "is-spinning" : "") + "</button></div></div>";
    }
    function renderAccountToggleHtml(ctx) {
      var limits = ctx.limits || {};
      var ipState = accountIpState(limits);
      var dotTone = accountFetchFailed(limits) && ipState.tone !== "danger" ? "warn" : ipState.tone;
      var label = t("account.toggle");
      var open = ctx.accountStripOpen !== false;
      return '<button class="ehD-account-toggle" type="button" data-action="toggle-account-strip" aria-expanded="' + (open ? "true" : "false") + '" aria-controls="ehd-account-strip" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon("user") + '<span class="ehD-account-dot" data-tone="' + dotTone + '" aria-hidden="true"></span></button>';
    }
    function renderPanelHtml(anim, ctx) {
      var scenario = ctx.scenario || "none";
      var tabs = [
        { id: "current", label: scenario === "listing" ? t("tab.listing") : t("tab.current") },
        { id: "list", label: t("tab.list"), count: (ctx.queue || []).length },
        { id: "settings", label: t("tab.settings") }
      ];
      var tabHtml = tabs.map(function(tab) {
        return '<button class="ehD-tab" type="button" role="tab" id="ehd-tab-' + tab.id + '" data-action="tab" data-tab="' + tab.id + '" aria-selected="' + (ctx.tab === tab.id ? "true" : "false") + '" aria-controls="ehd-tabpanel"><span>' + esc(tab.label) + "</span>" + (tab.count !== void 0 ? '<span class="ehD-tab-count">' + tab.count + "</span>" : "") + "</button>";
      }).join("");
      var body = "";
      if (ctx.tab === "list") body = renderListTab(ctx, { deferItems: true });
      else if (ctx.tab === "settings") body = renderSettingsTab(ctx);
      else if (scenario === "listing") body = renderListingTab(ctx);
      else body = renderCurrentTab(ctx);
      var footer = "";
      if (ctx.tab === "list") footer = renderListFooter(ctx);
      var splitScrollActive = ctx.tab === "list" && ctx.splitMode || ctx.tab === "current" && ctx.scenario === "listing" && ctx.listingSplitMode;
      var scrollClass = "ehD-panel-scroll" + (splitScrollActive ? " ehD-panel-scroll--split" : "");
      var expandLabel = ctx.panelExpanded ? t("panel.restore") : t("panel.expand");
      var accountHtml = renderAccountStripHtml(ctx);
      var accountToggleHtml = renderAccountToggleHtml(ctx);
      return '<section class="ehD-panel' + (ctx.panelExpanded ? " ehD-panel--expanded" : "") + (anim === "enter" ? " ehD-panel--enter" : anim === "closing" ? " ehD-panel--closing" : "") + '" id="ehd-panel" role="dialog" aria-label="' + esc(t("panel.title")) + '"><header class="ehD-panel-header"><span class="ehD-brand-mark" aria-hidden="true">' + icon("download") + '</span><div class="ehD-panel-title"><strong>' + esc(t("panel.title")) + '</strong><span class="ehD-panel-version">v' + esc(ctx.version || VERSION) + '</span></div><button class="ehD-icon-btn" type="button" data-action="toggle-expand" aria-pressed="' + (ctx.panelExpanded ? "true" : "false") + '" aria-label="' + esc(expandLabel) + '" title="' + esc(expandLabel) + '">' + icon(ctx.panelExpanded ? "restore" : "maximize") + '</button><button class="ehD-icon-btn" type="button" data-action="minimize" aria-label="' + esc(t("panel.minimize")) + '" title="' + esc(t("panel.minimize")) + '">' + icon("minus") + '</button></header><div class="ehD-tabs-row"><div class="ehD-tabs" role="tablist" aria-label="' + esc(t("panel.title")) + '">' + tabHtml + "</div>" + accountToggleHtml + "</div>" + accountHtml + '<div class="' + scrollClass + '" id="ehd-tabpanel" role="tabpanel" aria-labelledby="ehd-tab-' + ctx.tab + '">' + body + "</div>" + footer + "</section>";
    }
    function stripPageThumbHtml(page, index, sharedThumbs) {
      if (page && page.thumb && page.sprite && Number(page.sprite.w) > 0 && Number(page.sprite.h) > 0) {
        var loaded = loadedSpriteUrls.has(page.thumb);
        var loading = !loaded && pendingSpriteUrls.has(page.thumb);
        var inner = loaded || loading ? spriteInnerHtml(page.thumb, page.sprite, 40, 52, "contain") : "";
        return '<span class="ehD-viewer-strip-thumb' + (loaded ? " is-loaded" : "") + '" data-sprite-url="' + esc(page.thumb) + '" data-sprite-x="' + (Number(page.sprite.x) || 0) + '" data-sprite-y="' + (Number(page.sprite.y) || 0) + '" data-sprite-w="' + (Number(page.sprite.w) || 0) + '" data-sprite-h="' + (Number(page.sprite.h) || 0) + '" data-sprite-state="' + (loaded ? "loaded" : loading ? "loading" : "pending") + '">' + inner + '<span class="ehD-viewer-strip-thumb-loading" aria-hidden="true"></span></span>';
      }
      if (page && page.thumb && !isSheetThumb(page, sharedThumbs)) {
        return '<span class="ehD-viewer-strip-thumb"><img src="' + esc(page.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></span>';
      }
      return '<span class="ehD-viewer-strip-thumb ehD-viewer-strip-thumb--empty">' + index + "</span>";
    }
    function stripPageButtonHtml(index, page, current2, sharedThumbs) {
      var label = esc(t("viewer.open", { n: index }));
      return '<button class="ehD-viewer-strip-page' + (current2 ? " is-current" : "") + '" type="button" data-action="viewer-page" data-page="' + index + '" aria-label="' + label + '" title="' + label + '"' + (current2 ? ' aria-current="page"' : "") + ">" + stripPageThumbHtml(page, index, sharedThumbs) + '<span class="ehD-viewer-strip-num">' + index + "</span></button>";
    }
    function stripCoverThumbHtml(target) {
      var thumb = renderCoverThumb(target.thumb, target.thumbSprite, 40, 52, "ehD-viewer-strip-cover-thumb");
      if (target.thumb && target.thumbSprite && Number(target.thumbSprite.w) > 0 && Number(target.thumbSprite.h) > 0) {
        var loaded = loadedSpriteUrls.has(target.thumb);
        thumb = '<span class="ehD-viewer-strip-cover-sprite' + (loaded ? " is-loaded" : "") + '" data-sprite-url="' + esc(target.thumb) + '">' + thumb + '<span class="ehD-viewer-strip-thumb-loading" aria-hidden="true"></span></span>';
      }
      return thumb;
    }
    function markStripSpritesLoaded(url) {
      var nodes = shadow.querySelectorAll("[data-sprite-url]");
      for (var i = 0; i < nodes.length; i++) {
        if (nodes[i].getAttribute("data-sprite-url") !== url) continue;
        if (!nodes[i].querySelector(".ehD-sprite-inner")) continue;
        nodes[i].classList.add("is-loaded");
        nodes[i].setAttribute("data-sprite-state", "loaded");
      }
    }
    function preloadStripSprite(url) {
      if (!url || loadedSpriteUrls.has(url) || pendingSpriteUrls.has(url)) return;
      if (!win || typeof win.Image !== "function") {
        loadedSpriteUrls.add(url);
        markStripSpritesLoaded(url);
        return;
      }
      pendingSpriteUrls.add(url);
      var img = new win.Image();
      img.onload = function() {
        pendingSpriteUrls.delete(url);
        loadedSpriteUrls.add(url);
        markStripSpritesLoaded(url);
      };
      img.onerror = function() {
        pendingSpriteUrls.delete(url);
        loadedSpriteUrls.add(url);
        markStripSpritesLoaded(url);
      };
      img.src = url;
    }
    function activateStripSpriteThumb(node) {
      if (!node) return;
      var state2 = node.getAttribute("data-sprite-state");
      if (state2 === "loading" || state2 === "loaded") return;
      var url = node.getAttribute("data-sprite-url");
      var w = Number(node.getAttribute("data-sprite-w")) || 0;
      var h = Number(node.getAttribute("data-sprite-h")) || 0;
      if (!url || w <= 0 || h <= 0) {
        node.setAttribute("data-sprite-state", "loaded");
        return;
      }
      node.setAttribute("data-sprite-state", "loading");
      if (!node.querySelector(".ehD-sprite-inner")) {
        var inner = spriteInnerHtml(url, {
          x: Number(node.getAttribute("data-sprite-x")) || 0,
          y: Number(node.getAttribute("data-sprite-y")) || 0,
          w,
          h
        }, 40, 52, "contain");
        var overlay = node.querySelector(".ehD-viewer-strip-thumb-loading");
        if (overlay) overlay.insertAdjacentHTML("beforebegin", inner);
        else node.insertAdjacentHTML("afterbegin", inner);
      }
      if (loadedSpriteUrls.has(url)) {
        node.classList.add("is-loaded");
        node.setAttribute("data-sprite-state", "loaded");
      } else {
        preloadStripSprite(url);
      }
    }
    function disconnectStripObserver() {
      if (stripObserver) {
        try {
          stripObserver.disconnect();
        } catch (e) {
        }
        stripObserver = null;
      }
      stripObserverTrack = null;
    }
    function hydrateViewerStripSprites() {
      var coverNodes = shadow.querySelectorAll(".ehD-viewer-strip-cover-sprite[data-sprite-url]");
      for (var c = 0; c < coverNodes.length; c++) {
        var coverUrl = coverNodes[c].getAttribute("data-sprite-url");
        if (!coverUrl) continue;
        if (loadedSpriteUrls.has(coverUrl)) {
          coverNodes[c].classList.add("is-loaded");
          coverNodes[c].setAttribute("data-sprite-state", "loaded");
        } else preloadStripSprite(coverUrl);
      }
      var track = shadow.querySelector(".ehD-viewer-strip-track");
      if (!track) {
        disconnectStripObserver();
        return;
      }
      var thumbs = Array.prototype.slice.call(track.querySelectorAll(".ehD-viewer-strip-thumb[data-sprite-url]"));
      if (!thumbs.length) {
        disconnectStripObserver();
        return;
      }
      var currentPage = Number(ui.viewer && ui.viewer.page) || 0;
      var currentBtn = track.querySelector(".ehD-viewer-strip-page.is-current");
      if (currentBtn) currentPage = Number(currentBtn.getAttribute("data-page")) || currentPage;
      function pageOfThumb(thumb) {
        var button = thumb.parentElement;
        return button ? Number(button.getAttribute("data-page")) || 0 : 0;
      }
      for (var i = 0; i < thumbs.length; i++) {
        var page = pageOfThumb(thumbs[i]);
        if (currentPage && Math.abs(page - currentPage) <= VIEWER_STRIP_LAZY_NEIGHBORS) activateStripSpriteThumb(thumbs[i]);
      }
      if (win && typeof win.IntersectionObserver === "function") {
        if (!stripObserver || stripObserverTrack !== track || !track.isConnected) {
          disconnectStripObserver();
          try {
            stripObserver = new win.IntersectionObserver(function(entries) {
              for (var e = 0; e < entries.length; e++) {
                if (entries[e].isIntersecting) activateStripSpriteThumb(entries[e].target);
              }
            }, { root: track, rootMargin: "0px 160px", threshold: 0.01 });
            stripObserverTrack = track;
          } catch (e) {
            stripObserver = null;
            stripObserverTrack = null;
          }
        }
        if (stripObserver) {
          for (var j = 0; j < thumbs.length; j++) {
            if (thumbs[j].getAttribute("data-sprite-state") !== "loaded") stripObserver.observe(thumbs[j]);
          }
        }
      } else {
        disconnectStripObserver();
      }
      if (!stripObserver) {
        for (var k = 0; k < thumbs.length; k++) {
          var fallbackPage = pageOfThumb(thumbs[k]);
          if (currentPage && Math.abs(fallbackPage - currentPage) <= VIEWER_STRIP_LAZY_NEIGHBORS + 1) activateStripSpriteThumb(thumbs[k]);
        }
      }
    }
    function expandViewerStrip(track, from, to, prepend) {
      if (!track || !lastCtx || !lastCtx.viewer) return;
      var pages = lastCtx.viewer.pages && lastCtx.viewer.pages.pages ? lastCtx.viewer.pages.pages : [];
      var pageByIndex = {};
      for (var i = 0; i < pages.length; i++) pageByIndex[pages[i].index] = pages[i];
      var sharedThumbs = sharedThumbUrls(pages);
      var html = "";
      for (var index = from; index <= to; index++) html += stripPageButtonHtml(index, pageByIndex[index], false, sharedThumbs);
      if (!html) return;
      var oldScrollWidth = track.scrollWidth;
      var oldScrollLeft = track.scrollLeft;
      if (prepend) track.insertAdjacentHTML("afterbegin", html);
      else track.insertAdjacentHTML("beforeend", html);
      var currentStart = Number(track.getAttribute("data-strip-start")) || 0;
      var currentEnd = Number(track.getAttribute("data-strip-end")) || 0;
      track.setAttribute("data-strip-start", String(prepend ? from : currentStart));
      track.setAttribute("data-strip-end", String(prepend ? currentEnd : to));
      if (prepend) {
        var addedWidth = track.scrollWidth - oldScrollWidth;
        track.scrollLeft = oldScrollLeft + addedWidth;
      }
      hydrateViewerStripSprites();
    }
    function onViewerStripScroll(event) {
      var track = event.currentTarget;
      if (!track || !lastCtx || !lastCtx.viewer) return;
      if (track.getAttribute("data-strip-all") === "1") return;
      var total = Number(track.getAttribute("data-strip-total")) || 0;
      if (total <= VIEWER_STRIP_ALL_LIMIT) return;
      var start = Number(track.getAttribute("data-strip-start")) || 0;
      var end = Number(track.getAttribute("data-strip-end")) || 0;
      if (!start || !end) return;
      var threshold = 80;
      if (track.scrollLeft <= threshold && start > 1) {
        expandViewerStrip(track, Math.max(1, start - VIEWER_STRIP_WINDOW), start - 1, true);
      } else if (track.scrollLeft + track.clientWidth >= track.scrollWidth - threshold && end < total) {
        expandViewerStrip(track, end + 1, Math.min(total, end + VIEWER_STRIP_WINDOW), false);
      }
    }
    function renderViewerHtml(ctx) {
      var viewer = ctx.viewer;
      if (!ui.viewer || !viewer) return "";
      var pagesState = viewer.pages || {};
      var pages = pagesState.pages || [];
      var total = Math.max(Number(viewer.total) || 0, pages.length);
      var pageIndex = ui.viewer.page === null ? total || 1 : Math.max(1, Math.min(total || 1, Number(ui.viewer.page) || 1));
      var pageByIndex = {};
      pages.forEach(function(page2) {
        pageByIndex[page2.index] = page2;
      });
      var sharedThumbs = sharedThumbUrls(pages);
      var page = pageByIndex[pageIndex] || { index: pageIndex, name: "", thumb: "" };
      var name = page.name || "#" + (pageIndex < 10 ? "0" : "") + pageIndex;
      var gallery = viewer.gallery || {};
      var galleryTitle = gallery.title || "#" + (gallery.gid || "");
      var vw = win && win.innerWidth || 1024;
      var vh = win && win.innerHeight || 768;
      var stageW = Math.min(720, Math.max(100, vw - 160));
      var stageH = Math.min(720, Math.max(240, vh - 300));
      var imageMode = VIEWER_IMAGE_MODES.indexOf(viewer.imageMode) >= 0 ? viewer.imageMode : "sprite";
      var fullImage = viewer.fullImage || null;
      var imageHtml;
      if (pagesState.loading && !pages.length) {
        imageHtml = '<div class="ehD-viewer-empty">' + icon("loader", "is-spinning") + " " + esc(t("list.split.loading")) + "</div>";
      } else if (pagesState.error) {
        imageHtml = '<div class="ehD-viewer-empty"><span class="ehD-split-error">' + esc(t("list.split.failed", { reason: pagesState.error })) + '</span><button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="viewer-pages-retry">' + icon("retry") + "<span>" + esc(t("list.split.retry")) + "</span></button></div>";
      } else {
        var baseImageHtml;
        if (imageMode !== "sprite" && fullImage && fullImage.src) {
          baseImageHtml = '<img class="ehD-viewer-img ehD-viewer-full-img" src="' + esc(fullImage.src) + '" alt="' + esc(name) + '" referrerpolicy="no-referrer">';
        } else if (page.thumb && page.sprite && Number(page.sprite.w) > 0 && Number(page.sprite.h) > 0) {
          baseImageHtml = '<div class="ehD-viewer-sprite" style="width:' + stageW + "px;height:" + stageH + 'px">' + spriteInnerHtml(page.thumb, page.sprite, stageW, stageH, "contain") + "</div>";
        } else if (page.thumb && !isSheetThumb(page, sharedThumbs)) {
          baseImageHtml = '<img class="ehD-viewer-img" src="' + esc(page.thumb) + '" alt="' + esc(name) + '" referrerpolicy="no-referrer">';
        } else if (page.thumb) {
          baseImageHtml = '<div class="ehD-viewer-empty">#' + pageIndex + "</div>";
        } else if (pagesState.complete === false) {
          baseImageHtml = '<div class="ehD-viewer-empty">' + icon("loader", "is-spinning") + " " + esc(t("viewer.pageLoading")) + "</div>";
        } else {
          baseImageHtml = '<div class="ehD-viewer-empty">' + esc(t("viewer.empty")) + "</div>";
        }
        var fullOverlayHtml = "";
        if (imageMode !== "sprite" && fullImage && !fullImage.src) {
          if (fullImage.error) {
            var errorKey = imageMode === "full" ? "viewer.full.error" : "viewer.resample.error";
            fullOverlayHtml = '<div class="ehD-viewer-full-status ehD-viewer-full-status--error"><span class="ehD-viewer-full-pill"><span class="ehD-split-error">' + esc(t(errorKey, { reason: fullImage.error })) + '</span><button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="viewer-full-retry" data-page="' + pageIndex + '">' + icon("retry") + "<span>" + esc(t("list.split.retry")) + "</span></button></span></div>";
          } else if (fullImage.loading) {
            var loadingKey = imageMode === "full" ? "viewer.full.loading" : "viewer.resample.loading";
            fullOverlayHtml = '<div class="ehD-viewer-full-status ehD-viewer-full-status--loading"><span class="ehD-viewer-full-pill">' + icon("loader", "is-spinning") + "<span>" + esc(t(loadingKey)) + "</span></span></div>";
          }
        }
        var fallbackHtml = imageMode !== "sprite" && fullImage && fullImage.src && fullImage.fallback ? '<span class="ehD-viewer-fallback-badge">' + esc(t("viewer.full.fallback")) + "</span>" : "";
        imageHtml = baseImageHtml + fullOverlayHtml + fallbackHtml;
      }
      var hasPrev = pageIndex > 1 || !!viewer.prev;
      var hasNext = total > 0 && pageIndex < total || !!viewer.next;
      var prevDisabled = !hasPrev;
      var nextDisabled = !hasNext;
      var prevBoundary = pageIndex <= 1 && !!viewer.prev;
      var nextBoundary = (total === 0 || pageIndex >= total) && !!viewer.next;
      var prevLabel = prevBoundary ? t("viewer.prevGalleryLabel") : t("viewer.prev");
      var nextLabel = nextBoundary ? t("viewer.nextGalleryLabel") : t("viewer.next");
      var closeLabel = t("viewer.close");
      var viewerGid = gallery.gid || (viewer.source === "listing" ? viewer.id : "");
      var viewerAdded = !!(viewerGid && ctx.queueByGid && ctx.queueByGid[viewerGid]);
      var viewerAddLabel = viewerAdded ? t("listing.added") : t("listing.addOne");
      var viewerAddButton = viewerGid ? '<button class="ehD-icon-btn ehD-viewer-add" type="button" data-action="toggle-gallery" data-gid="' + esc(viewerGid) + '" aria-pressed="' + (viewerAdded ? "true" : "false") + '" aria-label="' + esc(viewerAddLabel) + '" title="' + esc(viewerAddLabel) + '">' + icon(viewerAdded ? "check" : "plus") + "</button>" : "";
      var modeIndex = VIEWER_IMAGE_MODES.indexOf(imageMode);
      if (modeIndex < 0) modeIndex = 1;
      var nextImageMode = VIEWER_IMAGE_MODES[(modeIndex + 1) % VIEWER_IMAGE_MODES.length];
      var imageModeLabel = t("viewer.imageMode", {
        mode: t("s.viewer-image." + imageMode),
        next: t("s.viewer-image." + nextImageMode)
      });
      var viewerModeButton = '<button class="ehD-icon-btn ehD-viewer-mode" type="button" data-action="toggle-viewer-image" data-mode="' + imageMode + '" aria-label="' + esc(imageModeLabel) + '" title="' + esc(imageModeLabel) + '">' + icon("image") + '<span class="ehD-viewer-mode-label">' + esc(t("viewer.imageModeShort." + imageMode)) + "</span></button>";
      var galleryCount = viewer.count > 1 ? '<span class="ehD-viewer-gallery-count">' + ((Number(viewer.index) || 0) + 1) + "/" + viewer.count + "</span>" : "";
      var stripAll = total > 0 && total <= VIEWER_STRIP_ALL_LIMIT;
      var stripStart = stripAll ? 1 : Math.max(1, pageIndex - VIEWER_STRIP_WINDOW);
      var stripEnd = stripAll ? total : Math.min(total || pageIndex, pageIndex + VIEWER_STRIP_WINDOW);
      var stripPagesHtml = "";
      var stripRenderedStart = 0;
      var stripRenderedEnd = 0;
      if (pagesState.loading && !pages.length) {
        stripPagesHtml = '<span class="ehD-viewer-strip-empty ehD-viewer-strip-empty--loading">' + icon("loader", "is-spinning") + " " + esc(t("list.split.loading")) + "</span>";
      } else if (pagesState.error && !pages.length) {
        stripPagesHtml = '<span class="ehD-viewer-strip-empty ehD-viewer-strip-empty--error"><span>' + esc(t("list.split.failed", { reason: pagesState.error })) + '</span><button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="viewer-pages-retry">' + icon("retry") + "<span>" + esc(t("list.split.retry")) + "</span></button></span>";
      } else if (total > 0) {
        stripRenderedStart = stripStart;
        stripRenderedEnd = stripEnd;
        for (var stripIndex = stripStart; stripIndex <= stripEnd; stripIndex++) {
          stripPagesHtml += stripPageButtonHtml(stripIndex, pageByIndex[stripIndex], stripIndex === pageIndex, sharedThumbs);
        }
      } else {
        stripPagesHtml = '<span class="ehD-viewer-strip-empty">' + esc(t("viewer.empty")) + "</span>";
      }
      var prevCoverHtml = "";
      if (viewer.prev) {
        var prevCoverLabel = t("viewer.prevGalleryLabel");
        prevCoverHtml = '<button class="ehD-viewer-strip-cover" type="button" data-action="viewer-gallery-prev" aria-label="' + esc(prevCoverLabel) + '" title="' + esc(prevCoverLabel) + '">' + stripCoverThumbHtml(viewer.prev) + "</button>";
      }
      var nextCoverHtml = "";
      if (viewer.next) {
        var nextCoverLabel = t("viewer.nextGalleryLabel");
        nextCoverHtml = '<button class="ehD-viewer-strip-cover" type="button" data-action="viewer-gallery-next" aria-label="' + esc(nextCoverLabel) + '" title="' + esc(nextCoverLabel) + '">' + stripCoverThumbHtml(viewer.next) + "</button>";
      }
      var stripHtml = '<div class="ehD-viewer-strip" role="region" aria-label="' + esc(t("viewer.strip")) + '">' + prevCoverHtml + '<div class="ehD-viewer-strip-track" data-strip-start="' + stripRenderedStart + '" data-strip-end="' + stripRenderedEnd + '" data-strip-total="' + total + '" data-strip-all="' + (stripAll ? "1" : "0") + '">' + stripPagesHtml + "</div>" + nextCoverHtml + "</div>";
      return '<div class="ehD-viewer" role="dialog" aria-modal="true" aria-label="' + esc(t("viewer.title")) + '"><div class="ehD-viewer-backdrop" data-action="close-viewer"></div><div class="ehD-viewer-panel"><div class="ehD-viewer-head"><span class="ehD-viewer-info"><span class="ehD-viewer-gallery-row"><span class="ehD-viewer-gallery" title="' + esc(galleryTitle) + '">' + esc(galleryTitle) + "</span>" + galleryCount + '</span><span class="ehD-viewer-sub"><span class="ehD-viewer-page">' + esc(t("viewer.page", { n: pageIndex, total: total || "?" })) + '</span><span class="ehD-viewer-name" title="' + esc(name) + '">' + esc(name) + '</span></span></span><div class="ehD-viewer-actions">' + viewerModeButton + viewerAddButton + '<button class="ehD-icon-btn ehD-viewer-close" id="ehd-viewer-close" type="button" data-action="close-viewer" aria-label="' + esc(closeLabel) + '" title="' + esc(closeLabel) + '">' + icon("x") + '</button></div></div><div class="ehD-viewer-body"><button class="ehD-icon-btn ehD-viewer-nav ehD-viewer-nav--prev" type="button" data-action="viewer-prev"' + (prevDisabled ? " disabled" : "") + ' aria-label="' + esc(prevLabel) + '" title="' + esc(prevLabel) + '">' + icon("chevronLeft") + '</button><div class="ehD-viewer-stage" style="width:' + stageW + "px;height:" + stageH + 'px">' + imageHtml + '</div><button class="ehD-icon-btn ehD-viewer-nav ehD-viewer-nav--next" type="button" data-action="viewer-next"' + (nextDisabled ? " disabled" : "") + ' aria-label="' + esc(nextLabel) + '" title="' + esc(nextLabel) + '">' + icon("chevronRight") + "</button></div>" + stripHtml + '<div class="ehD-viewer-foot"><button class="ehD-btn ehD-btn--secondary ehD-btn--sm ehD-viewer-step" type="button" data-action="viewer-prev"' + (prevDisabled ? " disabled" : "") + ">" + icon("chevronLeft") + "<span>" + esc(prevLabel) + '</span></button><span class="ehD-viewer-hint">' + esc(t("viewer.hint")) + '</span><button class="ehD-btn ehD-btn--secondary ehD-btn--sm ehD-viewer-step" type="button" data-action="viewer-next"' + (nextDisabled ? " disabled" : "") + ">" + icon("chevronRight") + "<span>" + esc(nextLabel) + "</span></button></div></div></div>";
    }
    function centerViewerStrip() {
      var track = shadow.querySelector(".ehD-viewer-strip-track");
      var current2 = track ? track.querySelector(".ehD-viewer-strip-page.is-current") : null;
      if (!track || !current2) return;
      var trackRect = track.getBoundingClientRect();
      var currentRect = current2.getBoundingClientRect();
      if (!trackRect.width || !currentRect.width) return;
      var delta = currentRect.left + currentRect.width / 2 - (trackRect.left + trackRect.width / 2);
      track.scrollLeft = Math.max(0, track.scrollLeft + delta);
    }
    function clearAccountStripTimer() {
      if (accountStripTimer !== null) {
        clearTimeout(accountStripTimer);
        accountStripTimer = null;
      }
    }
    function accountStripPaused() {
      return panelHover || accountStripFocus;
    }
    function applyAccountStripState() {
      var strip = shadow.getElementById("ehd-account-strip");
      if (strip) {
        strip.classList.toggle("is-collapsed", !ui.accountStripOpen);
        strip.setAttribute("aria-hidden", ui.accountStripOpen ? "false" : "true");
      }
      var toggle = shadow.querySelector('[data-action="toggle-account-strip"]');
      if (toggle) toggle.setAttribute("aria-expanded", ui.accountStripOpen ? "true" : "false");
    }
    function setAccountStripRefreshLoading(loading) {
      var btn = shadow.querySelector(".ehD-account-refresh");
      if (!btn) return;
      btn.disabled = !!loading;
      var svg = btn.querySelector(".ehD-icon");
      if (svg) svg.classList.toggle("is-spinning", !!loading);
    }
    function scheduleAccountStripAutoHide(reset) {
      if (!ui.accountStripOpen || !ui.open || accountStripPaused()) {
        clearAccountStripTimer();
        return;
      }
      if (!reset && accountStripTimer !== null) return;
      clearAccountStripTimer();
      accountStripTimer = setTimeout(function() {
        accountStripTimer = null;
        if (!ui.accountStripOpen || accountStripPaused()) return;
        ui.accountStripOpen = false;
        applyAccountStripState();
      }, ACCOUNT_STRIP_AUTO_HIDE_MS);
    }
    function refreshAccountStripData() {
      if (typeof deps.onRefreshLimits !== "function") return;
      deps.onRefreshLimits();
      setAccountStripRefreshLoading(true);
    }
    function setAccountStripOpen(open, options) {
      var next = !!open;
      var wasOpen = ui.accountStripOpen;
      ui.accountStripOpen = next;
      applyAccountStripState();
      if (next) {
        if (!wasOpen || options && options.refresh) refreshAccountStripData();
        scheduleAccountStripAutoHide(true);
      } else {
        clearAccountStripTimer();
      }
    }
    function onPanelEnter() {
      panelHover = true;
      clearAccountStripTimer();
    }
    function onPanelLeave() {
      panelHover = false;
      scheduleAccountStripAutoHide(false);
    }
    function onAccountStripFocusIn() {
      accountStripFocus = true;
      clearAccountStripTimer();
    }
    function onAccountStripFocusOut(event) {
      var strip = shadow.getElementById("ehd-account-strip");
      if (strip && event.relatedTarget && strip.contains(event.relatedTarget)) return;
      accountStripFocus = false;
      scheduleAccountStripAutoHide(false);
    }
    function attachAccountStripListeners() {
      var panel = shadow.querySelector(".ehD-panel");
      if (panel && panel !== boundPanel) {
        boundPanel = panel;
        panel.addEventListener("mouseenter", onPanelEnter);
        panel.addEventListener("mouseleave", onPanelLeave);
      }
      var strip = shadow.getElementById("ehd-account-strip");
      if (strip && strip !== boundStrip) {
        boundStrip = strip;
        strip.addEventListener("focusin", onAccountStripFocusIn);
        strip.addEventListener("focusout", onAccountStripFocusOut);
      }
    }
    function render() {
      if (destroyed) return;
      var focus = captureFocus();
      var hadViewer = !!shadow.querySelector(".ehD-viewer");
      var prevViewerPage = ui.viewer ? ui.viewer.page : null;
      var hadViewerStripCurrent = !!shadow.querySelector(".ehD-viewer-strip-page.is-current");
      var oldScroll = shadow.querySelector(".ehD-panel-scroll");
      if (oldScroll && ui.lastTab) {
        var oldScrollTop = oldScroll.scrollTop;
        if (listingScrollAnim && listingScrollAnim.container === oldScroll && listingScrollAnim.top !== null) oldScrollTop = listingScrollAnim.top;
        ui.scrollByTab[ui.lastTab] = oldScrollTop;
      }
      var oldPageList = shadow.getElementById("ehd-page-list");
      if (oldPageList) {
        ui.pageListScroll = {
          firstActive: firstActivePageIndex(oldPageList),
          scrollTop: oldPageList.scrollTop
        };
      }
      var oldSplitList = shadow.querySelector(".ehD-split-list");
      var oldSplitDetail = shadow.querySelector(".ehD-split-detail");
      var oldSplitPages = shadow.querySelector(".ehD-split-pages");
      var splitListTop = oldSplitList ? oldSplitList.scrollTop : 0;
      var splitListLeft = oldSplitList ? oldSplitList.scrollLeft : 0;
      if (oldSplitList && listingScrollAnim && listingScrollAnim.container === oldSplitList) {
        if (listingScrollAnim.top !== null) splitListTop = listingScrollAnim.top;
        if (listingScrollAnim.left !== null) splitListLeft = listingScrollAnim.left;
      }
      var splitScroll = {
        itemId: lastCtx && lastCtx.splitItem ? lastCtx.splitItem.id : null,
        listTop: splitListTop,
        listLeft: splitListLeft,
        detailTop: oldSplitDetail ? oldSplitDetail.scrollTop : 0,
        pagesTop: oldSplitPages ? oldSplitPages.scrollTop : 0
      };
      var ctx = getViewModel2();
      lastCtx = ctx;
      if (ui.viewer && (!ctx.viewer || ctx.viewer.source !== ui.viewer.source || ctx.viewer.id !== ui.viewer.id)) {
        ui.viewer = null;
      }
      if (!ui.viewer || ui.viewer.source !== "listing") clearListingFollow();
      if (ui.resetScroll) {
        ui.scrollByTab[ctx.tab] = 0;
        ui.resetScroll = false;
        clearListingScrollTracking();
      }
      var currentViewerKey = ui.viewer ? ui.viewer.source + ":" + ui.viewer.id + ":" + ui.viewer.page : null;
      var viewerKeyChanged = currentViewerKey !== lastRenderedViewerKey;
      var anim = ui.panelClosing ? "closing" : ui.panelAnim;
      var html = (ui.open ? renderPanelHtml(anim, ctx) : renderLauncherHtml(anim, ctx)) + renderViewerHtml(ctx);
      var deferList = !!(ui.open && ctx.tab === "list");
      patchWidgetHtml(html, deferList ? ctx.splitMode ? ".ehD-split-list" : ".ehD-queue-list" : null);
      if (deferList) patchListDom(ctx);
      if (listingScrollAnim && (!shadow.contains(listingScrollAnim.container) || ctx.scenario !== "listing" || ctx.tab !== "current" || listingScrollAnim.kind === "split" !== !!ui.listingSplitMode)) {
        clearListingScrollTracking();
      }
      attachAccountStripListeners();
      applyAccountStripState();
      scheduleAccountStripAutoHide(false);
      var stripTrack = shadow.querySelector(".ehD-viewer-strip-track");
      if (stripTrack && stripTrack !== boundStripTrack) {
        boundStripTrack = stripTrack;
        stripTrack.addEventListener("scroll", onViewerStripScroll, { passive: true });
      }
      if (ui.panelAnim) ui.panelAnim = "";
      var entering = widgetEl.querySelector(".ehD-panel--enter, .ehD-launcher--enter");
      if (entering && !animBoundNodes.has(entering)) {
        animBoundNodes.add(entering);
        entering.addEventListener("animationend", function() {
          entering.classList.remove("ehD-panel--enter", "ehD-launcher--enter");
        }, { once: true });
      }
      if (ui.open) {
        var newScroll = shadow.querySelector(".ehD-panel-scroll");
        var panelScrollAnimating = !!(newScroll && newScroll === oldScroll && listingScrollAnim && listingScrollAnim.container === newScroll && listingScrollAnim.top !== null);
        if (newScroll && !panelScrollAnimating) newScroll.scrollTop = ui.scrollByTab[ctx.tab] || 0;
        ui.lastTab = ctx.tab;
        var newPageList = shadow.getElementById("ehd-page-list");
        if (newPageList) {
          var firstActive = firstActivePageIndex(newPageList);
          if (ui.pageListScroll.firstActive !== firstActive) {
            scrollPageListToActive();
          } else {
            newPageList.scrollTop = ui.pageListScroll.scrollTop || 0;
          }
        }
        var newSplitList = shadow.querySelector(".ehD-split-list");
        if (newSplitList) {
          var splitScrollAnimating = newSplitList === oldSplitList && !!listingScrollAnim && listingScrollAnim.container === newSplitList;
          if (!splitScrollAnimating) {
            newSplitList.scrollTop = splitScroll.listTop;
            newSplitList.scrollLeft = splitScroll.listLeft;
          }
        }
        var newSplitDetail = shadow.querySelector(".ehD-split-detail");
        var newSplitPages = shadow.querySelector(".ehD-split-pages");
        var newSplitItemId = ctx.splitItem ? ctx.splitItem.id : null;
        if (newSplitDetail && newSplitItemId && newSplitItemId === splitScroll.itemId) newSplitDetail.scrollTop = splitScroll.detailTop;
        else if (newSplitDetail) newSplitDetail.scrollTop = 0;
        if (newSplitPages && newSplitItemId && newSplitItemId === splitScroll.itemId) newSplitPages.scrollTop = splitScroll.pagesTop;
        else if (newSplitPages) newSplitPages.scrollTop = 0;
        var listingScrollApplied = false;
        if (pendingListingScrollGid !== null) {
          var pendingListingGid = pendingListingScrollGid;
          pendingListingScrollGid = null;
          if (ctx.scenario === "listing" && ctx.tab === "current") {
            applyListingScroll(pendingListingGid);
            syncListingScrollMemory(ctx.tab, newScroll);
            listingScrollApplied = true;
          }
        }
        if (!listingScrollApplied && listingFollowGid !== null && ctx.scenario === "listing" && ctx.tab === "current" && ui.viewer && ui.viewer.source === "listing" && String(ui.viewer.id) === listingFollowGid) {
          var followFound = findListingScrollTarget(listingFollowGid);
          if (followFound) {
            var followHeight = listingItemHeight(followFound.target);
            if (followHeight !== listingFollowHeight) {
              scrollListingItemIntoView(listingFollowGid);
              syncListingScrollMemory(ctx.tab, newScroll);
              listingFollowHeight = followHeight;
            }
          }
        }
      }
      toastsEl.classList.toggle("ehD-toasts--raised", !ui.open);
      toastsEl.classList.toggle("ehD-toasts--viewer", !!ui.viewer);
      restoreFocus(focus);
      if (ui.logOpen) {
        var logBody = shadow.getElementById("ehd-log-body");
        if (logBody) {
          var logEntries = ctx.logs || [];
          var newestLogId = logEntries.length ? logEntries[logEntries.length - 1].id : null;
          if (newestLogId !== lastLogId || !logOpenLast) logBody.scrollTop = logBody.scrollHeight;
        }
      }
      var currentLogEntries = ctx.logs || [];
      lastLogId = currentLogEntries.length ? currentLogEntries[currentLogEntries.length - 1].id : null;
      logOpenLast = ui.logOpen;
      if (ui.viewer) {
        if (viewerKeyChanged) disconnectStripObserver();
        if (viewerKeyChanged || !hadViewerStripCurrent) centerViewerStrip();
        hydrateViewerStripSprites();
      } else {
        disconnectStripObserver();
      }
      lastRenderedViewerKey = currentViewerKey;
      if (ui.viewer && !hadViewer) {
        var viewerClose = shadow.querySelector(".ehD-viewer-close");
        if (viewerClose && typeof viewerClose.focus === "function") {
          try {
            viewerClose.focus({ preventScroll: true });
          } catch (e) {
          }
        }
      } else if (hadViewer && !ui.viewer) {
        var viewerThumb = prevViewerPage !== null ? shadow.querySelector('[data-action="open-page-viewer"][data-page="' + prevViewerPage + '"]') : null;
        if (viewerThumb && typeof viewerThumb.focus === "function") {
          try {
            viewerThumb.focus({ preventScroll: true });
          } catch (e) {
          }
        } else if (!ui.open) {
          var launcher = shadow.querySelector(".ehD-launcher");
          if (launcher && typeof launcher.focus === "function") {
            try {
              launcher.focus({ preventScroll: true });
            } catch (e) {
            }
          }
        }
      }
    }
    function setPanelOpen(open) {
      if (open) {
        if (ui.open && !ui.panelClosing) return;
        if (closingTimer !== null) {
          clearTimeout(closingTimer);
          closingTimer = null;
        }
        ui.panelClosing = false;
        ui.open = true;
        panelHover = false;
        accountStripFocus = false;
        ui.panelAnim = "enter";
        writeStoredBool("ehd-panel-open", true);
        setAccountStripOpen(true, { refresh: true });
        if (typeof deps.onOpenChange === "function") deps.onOpenChange(true);
        render();
        return;
      }
      if (!ui.open || ui.panelClosing) return;
      ui.viewer = null;
      ui.panelClosing = true;
      panelHover = false;
      accountStripFocus = false;
      clearAccountStripTimer();
      writeStoredBool("ehd-panel-open", false);
      render();
      closingTimer = setTimeout(function() {
        closingTimer = null;
        if (!ui.panelClosing) return;
        ui.panelClosing = false;
        ui.open = false;
        ui.panelAnim = "enter";
        if (typeof deps.onOpenChange === "function") deps.onOpenChange(false);
        render();
      }, 160);
    }
    function toast2(text, duration) {
      if (!text) return;
      var el = doc.createElement("div");
      el.className = "ehD-toast";
      var span = doc.createElement("span");
      span.textContent = String(text);
      el.appendChild(span);
      toastsEl.appendChild(el);
      while (toastsEl.children.length > 3) toastsEl.removeChild(toastsEl.firstChild);
      var ttl = typeof duration === "number" && duration > 0 ? duration : 2400;
      setTimeout(function() {
        el.classList.add("is-leaving");
        setTimeout(function() {
          if (el.parentNode) el.parentNode.removeChild(el);
        }, 240);
      }, ttl);
    }
    function saveSettingsPatch(patch, changedKeys) {
      var nextSaved = normalizeSetting(Object.assign({}, ui.settingsSaved, patch || {}));
      var nextDraft = normalizeSetting(Object.assign({}, ui.settingsDraft, patch || {}));
      var keys = (changedKeys || Object.keys(nextSaved)).filter(function(key) {
        return key !== "__version" && nextSaved[key] !== ui.settingsSaved[key];
      });
      ui.settingsSaved = nextSaved;
      ui.settingsDraft = nextDraft;
      if (keys.length && typeof deps.onSaveSettings === "function") deps.onSaveSettings(nextSaved, keys);
      render();
    }
    function currentSplitItem() {
      if (!lastCtx) return null;
      return lastCtx.splitItem || null;
    }
    function currentSplitTotal() {
      if (!lastCtx) return 0;
      var total = Number(lastCtx.splitTotal) || 0;
      if (total <= 0 && lastCtx.splitPages && Array.isArray(lastCtx.splitPages.pages)) total = lastCtx.splitPages.pages.length;
      return total;
    }
    function currentDetailSource() {
      if (ui.tab === "list") return "queue";
      if (lastCtx && lastCtx.scenario === "listing") return "listing";
      return "queue";
    }
    function viewerPagesLoading() {
      var pagesState = lastCtx && lastCtx.viewer && lastCtx.viewer.pages;
      if (!pagesState || !pagesState.loading) return false;
      return !(pagesState.pages && pagesState.pages.length);
    }
    function blockViewerGallerySwitch() {
      if (!viewerPagesLoading()) return false;
      toast2(t("viewer.loadingSwitch"), 1200);
      return true;
    }
    function selectViewerGallery(target, direction) {
      if (!target) return;
      if (blockViewerGallerySwitch()) return;
      ui.viewer = { source: target.source, id: String(target.id), page: 1 };
      if (target.source === "listing") {
        if (ui.listingSplitMode) ui.listingSplitSelectedGid = String(target.id);
        else ui.expandedListingGid = String(target.id);
        pendingListingScrollGid = String(target.id);
      } else {
        if (ui.splitMode) ui.splitSelectedId = target.id;
        else ui.expandedItemId = target.id;
      }
      ui.splitRangeDraft = "";
      ui.splitRangeError = "";
      if (typeof deps.onSplitRequest === "function") deps.onSplitRequest(target.detailKey || target.id);
      render();
      if (direction === "next") toast2(t("viewer.nextGallery", { title: target.title || String(target.id) }), 2e3);
      else if (direction === "prev") toast2(t("viewer.prevGallery", { title: target.title || String(target.id) }), 2e3);
    }
    function openViewer(target) {
      if (!target || !target.source || target.id === void 0 || target.id === null) return;
      var source = target.source === "listing" ? "listing" : target.source === "current" ? "current" : "queue";
      var id = String(target.id);
      var page = Number(target.page) || 1;
      ui.tab = source === "queue" ? "list" : "current";
      ui.viewer = { source, id, page };
      if (source === "listing") {
        if (ui.listingSplitMode) ui.listingSplitSelectedGid = id;
        else ui.expandedListingGid = id;
        pendingListingScrollGid = id;
      } else if (source === "queue") {
        if (ui.splitMode) ui.splitSelectedId = id;
        else ui.expandedItemId = id;
      }
      ui.splitRangeDraft = "";
      ui.splitRangeError = "";
      if (typeof deps.onSplitRequest === "function") deps.onSplitRequest(target.detailKey || id);
      render();
    }
    function stepViewer(delta) {
      if (!ui.viewer || !lastCtx || !lastCtx.viewer) return;
      var viewer = lastCtx.viewer;
      var pages = viewer.pages && viewer.pages.pages ? viewer.pages.pages : [];
      var total = Math.max(Number(viewer.total) || 0, pages.length);
      var current2 = ui.viewer.page === null ? total || 1 : Math.max(1, Math.min(total || 1, Number(ui.viewer.page) || 1));
      if (delta > 0) {
        if (total > 0 && current2 < total) {
          ui.viewer = { source: ui.viewer.source, id: ui.viewer.id, page: current2 + 1 };
          render();
          return;
        }
        if (viewer.next) {
          if (blockViewerGallerySwitch()) return;
          selectViewerGallery(viewer.next, "next");
        }
        return;
      }
      if (total > 0 && current2 > 1) {
        ui.viewer = { source: ui.viewer.source, id: ui.viewer.id, page: current2 - 1 };
        render();
        return;
      }
      if (viewer.prev) {
        if (blockViewerGallerySwitch()) return;
        selectViewerGallery(viewer.prev, "prev");
      }
    }
    function stepViewerGallery(delta) {
      if (!ui.viewer || !lastCtx || !lastCtx.viewer) return;
      if (blockViewerGallerySwitch()) return;
      var viewer = lastCtx.viewer;
      if (delta > 0) {
        if (viewer.next) selectViewerGallery(viewer.next, "next");
        return;
      }
      if (viewer.prev) selectViewerGallery(viewer.prev, "prev");
    }
    function closeViewer() {
      ui.viewer = null;
      render();
    }
    function currentSplitOptions() {
      var item = currentSplitItem();
      return item && item.options ? item.options : { range: "", excludedPages: [] };
    }
    function applySplitSelection(patch) {
      var item = currentSplitItem();
      if (!item || !patch) return;
      if (typeof deps.onSplitSelectionChange === "function") deps.onSplitSelectionChange(item.id, patch);
    }
    function handleUiAction(action, el) {
      if (action === "noop") return true;
      if (action === "minimize") {
        setPanelOpen(false);
        return true;
      }
      if (action === "open-panel") {
        setPanelOpen(true);
        return true;
      }
      if (action === "toggle-expand") {
        ui.panelExpanded = !ui.panelExpanded;
        writeStoredBool("ehd-panel-expanded", ui.panelExpanded);
        render();
        return true;
      }
      if (action === "open-page-viewer") {
        var viewerPage = Number(el.dataset.page) || 0;
        if (!viewerPage) return true;
        if (ui.tab === "current" && lastCtx && lastCtx.scenario === "gallery" && lastCtx.gallery) {
          ui.viewer = { source: "current", id: String(lastCtx.gallery.gid), page: viewerPage };
          render();
          return true;
        }
        if (!lastCtx || !lastCtx.splitItem) return true;
        var viewerSource = currentDetailSource();
        var viewerId = viewerSource === "listing" ? String(lastCtx.splitItem.gid) : lastCtx.splitItem.id;
        ui.viewer = { source: viewerSource, id: viewerId, page: viewerPage };
        render();
        return true;
      }
      if (action === "current-more") {
        ui.currentPageWindow += SPLIT_PAGE_WINDOW;
        render();
        return true;
      }
      if (action === "current-pages-retry") {
        if (typeof deps.onCurrentPagesRequest === "function") deps.onCurrentPagesRequest(true);
        render();
        return true;
      }
      if (action === "close-viewer") {
        closeViewer();
        return true;
      }
      if (action === "viewer-prev") {
        stepViewer(-1);
        return true;
      }
      if (action === "viewer-next") {
        stepViewer(1);
        return true;
      }
      if (action === "viewer-page") {
        var stripPage = Number(el.dataset.page) || 0;
        if (!stripPage || !ui.viewer) return true;
        var viewerCtx = lastCtx && lastCtx.viewer;
        var viewerTotal = viewerCtx ? Math.max(Number(viewerCtx.total) || 0, viewerCtx.pages && viewerCtx.pages.pages ? viewerCtx.pages.pages.length : 0) : 0;
        if (viewerTotal > 0) stripPage = Math.max(1, Math.min(viewerTotal, stripPage));
        ui.viewer = { source: ui.viewer.source, id: ui.viewer.id, page: stripPage };
        render();
        return true;
      }
      if (action === "viewer-full-retry") {
        var fullRetryPage = Number(el.dataset.page) || ui.viewer && ui.viewer.page || 1;
        if (typeof deps.onViewerFullImageRetry === "function") deps.onViewerFullImageRetry(fullRetryPage);
        render();
        return true;
      }
      if (action === "viewer-pages-retry") {
        if (!ui.viewer || !lastCtx || !lastCtx.viewer) return true;
        var retryViewerCtx = lastCtx.viewer;
        if (retryViewerCtx.source === "current") {
          if (typeof deps.onCurrentPagesRequest === "function") deps.onCurrentPagesRequest(true);
        } else if (typeof deps.onSplitRequest === "function") {
          deps.onSplitRequest(retryViewerCtx.detailKey || retryViewerCtx.id, { force: true });
        }
        render();
        return true;
      }
      if (action === "viewer-gallery-prev") {
        stepViewerGallery(-1);
        return true;
      }
      if (action === "viewer-gallery-next") {
        stepViewerGallery(1);
        return true;
      }
      if (action === "toggle-account-strip") {
        setAccountStripOpen(!ui.accountStripOpen);
        return true;
      }
      if (action === "refresh-limits") {
        refreshAccountStripData();
        scheduleAccountStripAutoHide(true);
        return true;
      }
      if (action === "tab") {
        ui.tab = el.dataset.tab || "current";
        ui.confirmClearAll = false;
        ui.viewer = null;
        render();
        return true;
      }
      if (action === "settings-tab") {
        ui.settingsTab = el.dataset.subtab === "advanced" ? "advanced" : "basic";
        render();
        return true;
      }
      if (action === "toggle-notes") {
        ui.notesOpen = !ui.notesOpen;
        render();
        return true;
      }
      if (action === "toggle-log") {
        ui.logOpen = !ui.logOpen;
        render();
        return true;
      }
      if (action === "set-theme") {
        var themeValue = normalizeSetting({ theme: el.dataset.value }).theme;
        if (typeof deps.onPreviewTheme === "function") deps.onPreviewTheme(themeValue);
        saveSettingsPatch({ theme: themeValue }, ["theme"]);
        return true;
      }
      if (action === "set-lang") {
        var langValue = normalizeSetting({ language: el.dataset.value }).language;
        if (typeof deps.onPreviewLanguage === "function") deps.onPreviewLanguage(langValue);
        saveSettingsPatch({ language: langValue }, ["language"]);
        return true;
      }
      if (action === "toggle-viewer-image") {
        var currentImageMode = lastCtx && lastCtx.viewer && VIEWER_IMAGE_MODES.indexOf(lastCtx.viewer.imageMode) >= 0 ? lastCtx.viewer.imageMode : "sprite";
        var nextImageMode = VIEWER_IMAGE_MODES[(VIEWER_IMAGE_MODES.indexOf(currentImageMode) + 1) % VIEWER_IMAGE_MODES.length];
        var nextSaved = normalizeSetting(Object.assign({}, ui.settingsSaved, { "viewer-image": nextImageMode }));
        ui.settingsSaved = nextSaved;
        ui.settingsDraft = normalizeSetting(Object.assign({}, ui.settingsDraft, { "viewer-image": nextImageMode }));
        if (typeof deps.onSaveSettings === "function") deps.onSaveSettings(nextSaved, ["viewer-image"]);
        render();
        return true;
      }
      if (action === "set-viewer-image") {
        var imageValue = VIEWER_IMAGE_MODES.indexOf(el.dataset.value) >= 0 ? el.dataset.value : "sprite";
        saveSettingsPatch({ "viewer-image": imageValue }, ["viewer-image"]);
        return true;
      }
      if (action === "set-download-image") {
        var downloadImageValue = DOWNLOAD_IMAGE_MODES.indexOf(el.dataset.value) >= 0 ? el.dataset.value : "original";
        saveSettingsPatch({ "download-image": downloadImageValue }, ["download-image"]);
        return true;
      }
      if (action === "feedback") {
        if (win && typeof win.open === "function") {
          try {
            win.open("https://github.com/yuxic9894/e-hentai-exhentai-ultimate/issues", "_blank");
          } catch (e) {
          }
        }
        return true;
      }
      if (action === "toggle-split") {
        ui.splitMode = !ui.splitMode;
        ui.expandedItemId = null;
        ui.viewer = null;
        ui.splitRangeDraft = "";
        ui.splitRangeError = "";
        ui.resetScroll = true;
        if (ui.splitMode) {
          var queue = lastCtx && lastCtx.queue || [];
          var activeId = lastCtx && lastCtx.activeId;
          var target = null;
          for (var i = 0; i < queue.length; i++) {
            if (queue[i].id === activeId) {
              target = queue[i];
              break;
            }
          }
          if (!target) target = queue[0] || null;
          ui.splitSelectedId = target ? target.id : null;
          if (target && typeof deps.onSplitRequest === "function") deps.onSplitRequest(target.id);
        }
        render();
        return true;
      }
      if (action === "open-split") {
        ui.splitMode = true;
        ui.expandedItemId = null;
        ui.viewer = null;
        ui.splitSelectedId = el.dataset.id || null;
        ui.splitRangeDraft = "";
        ui.splitRangeError = "";
        ui.resetScroll = true;
        if (ui.splitSelectedId && typeof deps.onSplitRequest === "function") deps.onSplitRequest(ui.splitSelectedId);
        render();
        return true;
      }
      if (action === "toggle-listing-split") {
        ui.listingSplitMode = !ui.listingSplitMode;
        ui.expandedListingGid = null;
        ui.viewer = null;
        ui.splitRangeDraft = "";
        ui.splitRangeError = "";
        ui.resetScroll = true;
        if (ui.listingSplitMode) {
          var listing = lastCtx && lastCtx.listing || [];
          var listingTarget = listing[0] || null;
          ui.listingSplitSelectedGid = listingTarget ? String(listingTarget.gid) : null;
          if (listingTarget && typeof deps.onSplitRequest === "function") deps.onSplitRequest("listing:" + listingTarget.gid);
        }
        render();
        return true;
      }
      if (action === "listing-split-select") {
        ui.listingSplitSelectedGid = el.dataset.gid || null;
        ui.viewer = null;
        ui.splitRangeDraft = "";
        ui.splitRangeError = "";
        if (ui.listingSplitSelectedGid && typeof deps.onSplitRequest === "function") deps.onSplitRequest("listing:" + ui.listingSplitSelectedGid);
        render();
        return true;
      }
      if (action === "toggle-listing-detail") {
        var listingDetailGid = el.dataset.gid || null;
        if (!listingDetailGid) return true;
        if (String(ui.expandedListingGid) === String(listingDetailGid)) {
          ui.expandedListingGid = null;
        } else {
          ui.expandedListingGid = listingDetailGid;
          if (typeof deps.onSplitRequest === "function") deps.onSplitRequest("listing:" + listingDetailGid);
        }
        ui.viewer = null;
        ui.splitRangeDraft = "";
        ui.splitRangeError = "";
        render();
        return true;
      }
      if (action === "toggle-item-detail") {
        var detailId = el.dataset.id || null;
        if (!detailId) return true;
        if (ui.expandedItemId === detailId) {
          ui.expandedItemId = null;
        } else {
          ui.expandedItemId = detailId;
          if (typeof deps.onSplitRequest === "function") deps.onSplitRequest(detailId);
        }
        ui.viewer = null;
        ui.splitRangeDraft = "";
        ui.splitRangeError = "";
        render();
        return true;
      }
      if (action === "split-select") {
        ui.splitSelectedId = el.dataset.id || null;
        ui.viewer = null;
        ui.splitRangeDraft = "";
        ui.splitRangeError = "";
        if (ui.splitSelectedId && typeof deps.onSplitRequest === "function") deps.onSplitRequest(ui.splitSelectedId);
        render();
        return true;
      }
      if (action === "split-apply-range") {
        var input = shadow.querySelector("[data-split-range]");
        var text = input ? input.value : ui.splitRangeDraft;
        var result = applyRangeSelection(currentSplitOptions(), text, currentSplitTotal());
        if (result.error) {
          ui.splitRangeError = result.error === "empty" ? t("list.split.noSelection") : t("list.split.rangeInvalid");
          render();
          return true;
        }
        ui.splitRangeDraft = result.range;
        ui.splitRangeError = "";
        applySplitSelection(result);
        render();
        return true;
      }
      if (action === "split-more") {
        ui.splitPageWindow += SPLIT_PAGE_WINDOW;
        render();
        return true;
      }
      if (action === "split-retry") {
        var retryItem = currentSplitItem();
        if (retryItem && typeof deps.onSplitRequest === "function") deps.onSplitRequest(retryItem.id, { force: true });
        render();
        return true;
      }
      if (action === "clear-all") {
        if (!ui.confirmClearAll) {
          ui.confirmClearAll = true;
          render();
          if (confirmTimer !== null) clearTimeout(confirmTimer);
          confirmTimer = setTimeout(function() {
            confirmTimer = null;
            if (ui.confirmClearAll) {
              ui.confirmClearAll = false;
              render();
            }
          }, 3e3);
          return true;
        }
        ui.confirmClearAll = false;
        ui.expandedItemId = null;
        ui.viewer = null;
        if (confirmTimer !== null) {
          clearTimeout(confirmTimer);
          confirmTimer = null;
        }
        if (typeof deps.onAction === "function") deps.onAction("clear-all", {});
        render();
        return true;
      }
      return false;
    }
    function onClick(event) {
      var target = event.target;
      if (!target || typeof target.closest !== "function") return;
      var el = target.closest("[data-action]");
      if (!el) return;
      var action = el.dataset.action;
      if (action === "split-toggle-page") return;
      if (handleUiAction(action, el)) {
        if (action === "noop" || action === "open-page-viewer") event.preventDefault();
        return;
      }
      var payload = {
        id: el.dataset.id || null,
        gid: el.dataset.gid || null,
        page: el.dataset.page !== void 0 ? Number(el.dataset.page) : null,
        tab: el.dataset.tab || null
      };
      if (action === "remove-item" && payload.id && ui.expandedItemId === payload.id) ui.expandedItemId = null;
      if (action === "remove-item" && payload.id && ui.viewer && ui.viewer.source === "queue" && ui.viewer.id === payload.id) ui.viewer = null;
      if (typeof deps.onAction === "function") deps.onAction(action, payload, event);
      render();
    }
    function onInput(event) {
      var el = event.target;
      if (!el || !el.dataset) return;
      if (el.dataset.option) {
        var key = el.dataset.option;
        var value = el.type === "checkbox" ? !!el.checked : el.value;
        if (typeof deps.onOptionChange === "function") deps.onOptionChange(key, value);
        return;
      }
      if (el.dataset.splitRange !== void 0) {
        ui.splitRangeDraft = el.value;
        return;
      }
      if (el.dataset.setting) {
        var settingKey = el.dataset.setting;
        if (el.type === "checkbox") {
          ui.settingsDraft[settingKey] = !!el.checked;
        } else if (el.type === "number") {
          var num = Number(el.value);
          ui.settingsDraft[settingKey] = isNaN(num) ? 0 : num;
        } else {
          ui.settingsDraft[settingKey] = el.value;
        }
      }
    }
    function onChange(event) {
      var el = event.target;
      if (!el || !el.dataset) return;
      if (el.dataset.action === "split-toggle-page") {
        var page = Number(el.dataset.page);
        var total = currentSplitTotal();
        var patch = togglePageSelection(currentSplitOptions(), page, total);
        applySplitSelection(patch);
        ui.splitRangeDraft = "";
        ui.splitRangeError = "";
        render();
        return;
      }
      if (el.dataset.setting) {
        var key = el.dataset.setting;
        var settingPatch = {};
        settingPatch[key] = el.type === "checkbox" ? !!el.checked : el.value;
        saveSettingsPatch(settingPatch, [key]);
      }
    }
    function onKeydown(event) {
      if (event.defaultPrevented) return;
      if (ui.viewer) {
        if (event.key === "Escape") {
          event.preventDefault();
          closeViewer();
          return;
        }
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          stepViewer(-1);
          return;
        }
        if (event.key === "ArrowRight") {
          event.preventDefault();
          stepViewer(1);
          return;
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          stepViewerGallery(-1);
          return;
        }
        if (event.key === "ArrowDown") {
          event.preventDefault();
          stepViewerGallery(1);
          return;
        }
      }
      if (event.key === "Escape" && ui.open) {
        event.preventDefault();
        setPanelOpen(false);
        return;
      }
      var target = event.target;
      if (!target || typeof target.closest !== "function") return;
      var tab = target.closest(".ehD-tab");
      if (tab && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        var ids = ["current", "list", "settings"];
        var idx = ids.indexOf(ui.tab);
        idx = (idx + (event.key === "ArrowRight" ? 1 : -1) + ids.length) % ids.length;
        ui.tab = ids[idx];
        render();
        var next = shadow.getElementById("ehd-tab-" + ui.tab);
        if (next && typeof next.focus === "function") next.focus();
      }
    }
    shadow.addEventListener("click", onClick);
    shadow.addEventListener("input", onInput);
    shadow.addEventListener("change", onChange);
    shadow.addEventListener("keydown", onKeydown);
    shadow.addEventListener("wheel", onListingUserScroll, { passive: true });
    shadow.addEventListener("touchmove", onListingUserScroll, { passive: true });
    shadow.addEventListener("pointerdown", onListingUserScroll);
    shadow.addEventListener("keydown", onListingScrollKeydown);
    doc.addEventListener("keydown", onKeydown);
    function destroy() {
      destroyed = true;
      disconnectStripObserver();
      clearListingScrollTracking();
      if (confirmTimer !== null) clearTimeout(confirmTimer);
      if (closingTimer !== null) clearTimeout(closingTimer);
      clearAccountStripTimer();
      shadow.removeEventListener("click", onClick);
      shadow.removeEventListener("input", onInput);
      shadow.removeEventListener("change", onChange);
      shadow.removeEventListener("keydown", onKeydown);
      shadow.removeEventListener("wheel", onListingUserScroll, { passive: true });
      shadow.removeEventListener("touchmove", onListingUserScroll, { passive: true });
      shadow.removeEventListener("pointerdown", onListingUserScroll);
      shadow.removeEventListener("keydown", onListingScrollKeydown);
      doc.removeEventListener("keydown", onKeydown);
      if (host.parentNode) host.parentNode.removeChild(host);
    }
    render();
    return {
      open: function() {
        setPanelOpen(true);
      },
      close: function() {
        setPanelOpen(false);
      },
      setTab: function(tab) {
        ui.tab = tab;
        ui.viewer = null;
        render();
      },
      toast: toast2,
      openViewer,
      refresh: render,
      destroy,
      getHost: function() {
        return host;
      },
      getShadow: function() {
        return shadow;
      },
      getUi: function() {
        return ui;
      },
      setTheme: function(resolved) {
        host.setAttribute("data-theme", resolved === "dark" ? "dark" : "light");
      },
      syncSettings: function(setting2, options) {
        var nextSaved = normalizeSetting(setting2);
        if (options && options.keepDraft) {
          var prevSaved = ui.settingsSaved;
          var nextDraft = normalizeSetting(ui.settingsDraft);
          Object.keys(nextSaved).forEach(function(key) {
            if (key === "__version") return;
            if (ui.settingsDraft[key] === prevSaved[key]) nextDraft[key] = nextSaved[key];
          });
          ui.settingsSaved = nextSaved;
          ui.settingsDraft = normalizeSetting(nextDraft);
          return;
        }
        ui.settingsSaved = nextSaved;
        ui.settingsDraft = normalizeSetting(nextSaved);
      },
      render
    };
  }

  // src/ui/listing-style.css
  var listing_style_default = '.ehD-page-scope {\n  color-scheme: light;\n  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans", "Helvetica Neue", sans-serif;\n  --bg-window: #ffffff;\n  --bg-subtle: #f5f5f7;\n  --bg-hover: #e9e9ed;\n  --bg-active: #dfdfe5;\n  --border: #d2d2d7;\n  --border-strong: #aeaeb5;\n  --text: #1d1d1f;\n  --text-2: #515154;\n  --text-3: #6e6e73;\n  --accent: #0a66d8;\n  --accent-fill: #0a66d8;\n  --on-accent: #ffffff;\n  --accent-soft: #e8f2ff;\n  --focus: #0a66d8;\n  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);\n  --shadow-control: 0 1px 3px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.14);\n  font-family: var(--font-sans);\n}\nhtml[data-ehd-theme="dark"] .ehD-page-scope {\n  color-scheme: dark;\n  --bg-window: #1c1c1e;\n  --bg-subtle: #242426;\n  --bg-hover: #2c2c2f;\n  --bg-active: #343438;\n  --border: #3a3a3d;\n  --border-strong: #5c5c61;\n  --text: #f5f5f7;\n  --text-2: #c7c7cc;\n  --text-3: #98989f;\n  --accent: #6baeff;\n  --accent-fill: #1769d2;\n  --on-accent: #ffffff;\n  --accent-soft: #142b46;\n  --focus: #6baeff;\n  --shadow-control: 0 1px 3px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.16);\n}\n@media (prefers-color-scheme: dark) {\n  html:not([data-ehd-theme="light"]) .ehD-page-scope {\n    color-scheme: dark;\n    --bg-window: #1c1c1e;\n    --bg-subtle: #242426;\n    --bg-hover: #2c2c2f;\n    --bg-active: #343438;\n    --border: #3a3a3d;\n    --border-strong: #5c5c61;\n    --text: #f5f5f7;\n    --text-2: #c7c7cc;\n    --text-3: #98989f;\n    --accent: #6baeff;\n    --accent-fill: #1769d2;\n    --on-accent: #ffffff;\n    --accent-soft: #142b46;\n    --focus: #6baeff;\n    --shadow-control: 0 1px 3px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.16);\n  }\n}\n.ehD-page-scope *, .ehD-page-scope *::before, .ehD-page-scope *::after { box-sizing: border-box; }\n.ehD-listing-bar { display: flex; justify-content: flex-end; align-items: center; gap: 6px; padding: 4px 0 6px; }\n.ehD-page-scope .ehD-page-addall {\n  all: unset;\n  box-sizing: border-box;\n  display: inline-flex; align-items: center; gap: 5px;\n  height: 26px; padding: 0 10px; border: 1px solid transparent; border-radius: 999px;\n  background: var(--bg-window); color: var(--text); box-shadow: var(--shadow-control);\n  font-family: var(--font-sans); font-size: 11px; font-weight: 600; line-height: 1; white-space: nowrap;\n  cursor: pointer; transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 160ms var(--ease-out);\n}\n.ehD-page-scope .ehD-page-addall:hover:not(:disabled) { background: var(--bg-subtle); border-color: var(--accent); color: var(--accent); }\n.ehD-page-scope .ehD-page-addall:disabled { opacity: .6; cursor: default; }\n.ehD-page-scope .ehD-page-addall:active:not(:disabled) { transform: scale(0.97); }\n.ehD-page-scope .ehD-page-addall .ehD-icon { width: 13px; height: 13px; display: inline-block; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }\n.ehD-add-btn,\n.ehD-view-btn {\n  all: unset;\n  box-sizing: border-box;\n  display: inline-grid; place-items: center; flex: none;\n  float: left; width: 24px; height: 24px; margin: 1px 6px 0 0; border: 1px solid transparent; border-radius: 50%;\n  background: var(--bg-window); color: var(--text-2);\n  box-shadow: var(--shadow-control);\n  cursor: pointer; transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 160ms var(--ease-out);\n}\n.ehD-view-btn { position: relative; margin-left: 0; }\n.ehD-view-btn::before {\n  content: ""; position: absolute; left: -4px; top: 50%; width: 1px; height: 14px; margin-top: -7px;\n  background: var(--border-strong); opacity: .65; pointer-events: none;\n}\n@media (hover: hover) and (pointer: fine) {\n  .ehD-add-btn:hover, .ehD-view-btn:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); transform: scale(1.06); }\n}\n.ehD-add-btn[aria-pressed="true"] { border-color: var(--accent-fill); background: var(--accent-fill); color: var(--on-accent); }\n.ehD-add-btn:active, .ehD-view-btn:active { transform: scale(0.97); }\n.ehD-add-btn .ehD-icon, .ehD-view-btn .ehD-icon { width: 13px; height: 13px; display: inline-block; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }\n.ehD-add-btn:focus-visible, .ehD-view-btn:focus-visible, .ehD-page-scope .ehD-page-addall:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }\n.ehD-thumb-host { position: relative; }\n.ehD-thumb-host > .ehD-add-btn, .ehD-thumb-host > .ehD-view-btn { position: absolute; top: 6px; float: none; margin: 0; z-index: 2; }\n.ehD-thumb-host > .ehD-add-btn { left: 6px; }\n.ehD-thumb-host > .ehD-view-btn { left: 36px; }\n@media (prefers-reduced-motion: reduce) {\n  .ehD-add-btn:active, .ehD-view-btn:active, .ehD-page-scope .ehD-page-addall:active:not(:disabled) { transform: none; }\n  @media (hover: hover) and (pointer: fine) { .ehD-add-btn:hover, .ehD-view-btn:hover { transform: none; } }\n}\n';

  // src/ui/listing-buttons.js
  function mountListingButtons(deps) {
    deps = deps || {};
    var doc = deps.document || (typeof document !== "undefined" ? document : null);
    if (!doc) return null;
    var getRefs = deps.getRefs || function() {
      return [];
    };
    var isInList = deps.isInList || function() {
      return false;
    };
    var onToggle = deps.onToggle || function() {
    };
    var onView = deps.onView || function() {
    };
    var onAddAll = deps.onAddAll || function() {
    };
    var observer = null;
    var throttleTimer = null;
    var destroyed = false;
    function ensureStyle() {
      if (doc.getElementById("ehd-listing-style")) return;
      var style = doc.createElement("style");
      style.id = "ehd-listing-style";
      style.textContent = listing_style_default;
      (doc.head || doc.documentElement).appendChild(style);
    }
    function buttonLabel(added) {
      return added ? t("listing.added") : t("listing.addOne");
    }
    function createAddButton(gid) {
      var btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "ehD-page-scope ehD-add-btn";
      btn.setAttribute("data-ehd-add", gid);
      btn.setAttribute("aria-pressed", "false");
      btn.innerHTML = icon("plus");
      return btn;
    }
    function createViewButton(gid) {
      var btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "ehD-page-scope ehD-view-btn";
      btn.setAttribute("data-ehd-view", gid);
      var label = t("viewer.title");
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
      btn.innerHTML = icon("eye");
      return btn;
    }
    function syncButton(btn, gid) {
      var added = !!isInList(gid);
      var label = buttonLabel(added);
      var pressed = added ? "true" : "false";
      if (btn.getAttribute("aria-pressed") !== pressed) {
        btn.setAttribute("aria-pressed", pressed);
        btn.innerHTML = icon(added ? "check" : "plus");
      }
      if (btn.getAttribute("aria-label") !== label) {
        btn.setAttribute("aria-label", label);
        btn.setAttribute("title", label);
      }
    }
    function ensureBar(container) {
      var existing = doc.querySelector(".ehD-listing-bar");
      if (existing) {
        if (container && container.parentNode && existing.nextElementSibling !== container) {
          container.parentNode.insertBefore(existing, container);
        }
        return existing;
      }
      var bar = doc.createElement("div");
      bar.className = "ehD-page-scope ehD-listing-bar";
      var btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "ehD-page-addall";
      btn.setAttribute("data-ehd-addall", "");
      bar.appendChild(btn);
      if (container && container.parentNode) container.parentNode.insertBefore(bar, container);
      return bar;
    }
    function findContainer() {
      return doc.querySelector("table.itg, div.itg.gld, div.itg");
    }
    function findItemLink(item) {
      return item.querySelector('td.gl3c.glname a[href*="/g/"]') || item.querySelector('td.gl3c a[href*="/g/"]') || item.querySelector('td.gl3m.glname a[href*="/g/"]') || item.querySelector('td.gl3m a[href*="/g/"]') || item.querySelector('.gl4e a[href*="/g/"]') || item.querySelector('.gl4t a[href*="/g/"]') || item.querySelector('.gl3t a[href*="/g/"]') || item.querySelector('a[href*="/g/"]');
    }
    function findButtonHost(item, link) {
      if (item.classList && item.classList.contains("gl1t")) {
        var thumb = item.querySelector(".gl3t");
        if (thumb) {
          thumb.classList.add("ehD-thumb-host");
          return thumb;
        }
      }
      var thumbCell = item.querySelector("td.gl1e > div");
      if (thumbCell) {
        thumbCell.classList.add("ehD-thumb-host");
        return thumbCell;
      }
      return link.closest("td.gl3c, td.gl3m") || link.parentNode;
    }
    function syncBar() {
      var bar = doc.querySelector(".ehD-listing-bar");
      if (!bar) return;
      var btn = bar.querySelector("[data-ehd-addall]");
      if (!btn) return;
      var refs = getRefs();
      var remaining = 0;
      refs.forEach(function(ref) {
        if (!isInList(ref.gid)) remaining++;
      });
      var done = refs.length > 0 && remaining === 0;
      var label = done ? t("listing.addAllInlineDone") : t("listing.addAllInline", { n: remaining });
      if (btn.textContent !== label) {
        btn.innerHTML = icon(done ? "check" : "plus") + "<span>" + esc(label) + "</span>";
      }
      if (done) {
        if (!btn.disabled) btn.disabled = true;
      } else if (btn.disabled) {
        btn.disabled = false;
      }
    }
    function mount() {
      if (destroyed) return;
      var container = findContainer();
      if (!container) return;
      ensureStyle();
      ensureBar(container);
      if (typeof deps.onMount === "function") deps.onMount();
      var refs = getRefs();
      var refByGid = {};
      refs.forEach(function(ref) {
        refByGid[ref.gid] = ref;
      });
      var items = container.querySelectorAll("tr, .gl1t");
      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        var link = findItemLink(item);
        if (!link) continue;
        var href = link.getAttribute("href") || "";
        var match = href.match(/\/g\/(\d+)\/([0-9a-f]{10})\/?/i);
        if (!match) continue;
        var gid = match[1];
        if (!refByGid[gid]) continue;
        var host = findButtonHost(item, link);
        if (!host) continue;
        var existingAdd = host.querySelector("[data-ehd-add]");
        var existingView = host.querySelector("[data-ehd-view]");
        if (existingAdd) {
          syncButton(existingAdd, gid);
          if (!existingView) {
            existingView = createViewButton(gid);
            host.insertBefore(existingView, existingAdd.nextSibling);
          } else if (existingAdd.nextSibling !== existingView) {
            host.insertBefore(existingView, existingAdd.nextSibling);
          }
          continue;
        }
        var btn = createAddButton(gid);
        syncButton(btn, gid);
        host.insertBefore(btn, host.firstChild);
        if (existingView) {
          if (existingView.previousSibling !== btn) host.insertBefore(existingView, btn.nextSibling);
        } else {
          host.insertBefore(createViewButton(gid), btn.nextSibling);
        }
      }
      syncBar();
    }
    function scheduleMount() {
      if (destroyed || throttleTimer !== null) return;
      throttleTimer = setTimeout(function() {
        throttleTimer = null;
        mount();
      }, 150);
    }
    function onClick(event) {
      var target = event.target;
      if (!target || typeof target.closest !== "function") return;
      var addBtn = target.closest("[data-ehd-add]");
      if (addBtn) {
        event.preventDefault();
        event.stopPropagation();
        onToggle(addBtn.getAttribute("data-ehd-add"));
        return;
      }
      var viewBtn = target.closest("[data-ehd-view]");
      if (viewBtn) {
        event.preventDefault();
        event.stopPropagation();
        onView(viewBtn.getAttribute("data-ehd-view"));
        return;
      }
      var addAll = target.closest("[data-ehd-addall]");
      if (addAll) {
        event.preventDefault();
        event.stopPropagation();
        if (!addAll.disabled) onAddAll();
      }
    }
    function refresh() {
      if (destroyed) return;
      var buttons = doc.querySelectorAll("[data-ehd-add]");
      for (var i = 0; i < buttons.length; i++) {
        syncButton(buttons[i], buttons[i].getAttribute("data-ehd-add"));
      }
      var viewLabel = t("viewer.title");
      var viewButtons = doc.querySelectorAll("[data-ehd-view]");
      for (var j = 0; j < viewButtons.length; j++) {
        if (viewButtons[j].getAttribute("aria-label") !== viewLabel) {
          viewButtons[j].setAttribute("aria-label", viewLabel);
          viewButtons[j].setAttribute("title", viewLabel);
        }
      }
      syncBar();
    }
    function destroy() {
      destroyed = true;
      if (throttleTimer !== null) clearTimeout(throttleTimer);
      if (observer) observer.disconnect();
      doc.removeEventListener("click", onClick, true);
      var buttons = doc.querySelectorAll("[data-ehd-add], [data-ehd-view]");
      for (var i = 0; i < buttons.length; i++) {
        if (buttons[i].parentNode) buttons[i].parentNode.removeChild(buttons[i]);
      }
      var bar = doc.querySelector(".ehD-listing-bar");
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
      var hosts = doc.querySelectorAll(".ehD-thumb-host");
      for (var j = 0; j < hosts.length; j++) hosts[j].classList.remove("ehD-thumb-host");
      var style = doc.getElementById("ehd-listing-style");
      if (style && style.parentNode) style.parentNode.removeChild(style);
    }
    doc.addEventListener("click", onClick, true);
    var observeRoot = doc.documentElement || doc.body;
    if (typeof MutationObserver !== "undefined" && observeRoot) {
      observer = new MutationObserver(function(mutations) {
        for (var i = 0; i < mutations.length; i++) {
          var target = mutations[i].target;
          if (target && target.closest && target.closest(".ehD-listing-bar")) continue;
          scheduleMount();
          break;
        }
      });
      observer.observe(observeRoot, { childList: true, subtree: true });
    }
    mount();
    return {
      mount,
      refresh,
      destroy
    };
  }

  // src/main.js
  window.JSZip = import_jszip3.default;
  console.log("[EHD] E-Hentai / ExHentai Ultimate is running.");
  console.log("[EHD] Bugs Report >", "https://github.com/yuxic9894/e-hentai-exhentai-ultimate/issues");
  console.log(`[EHD] To report a bug, it's recommended to provide the logs started with "[EHD]", thanks. =w=`);
  var gmInfo = typeof GM_info !== "undefined" && GM_info || typeof GM !== "undefined" && GM.info || {};
  var gmScript = gmInfo.script && typeof gmInfo.script === "object" ? gmInfo.script : {};
  if (navigator.userAgent.indexOf("Presto") >= 0) {
    alert(t("alert.opera"));
    console.error("[EHD] Opera 12- (Presto) doesn't support E-Hentai / ExHentai Ultimate. UserAgent > " + navigator.userAgent);
  } else if (navigator.userAgent.indexOf("Trident") >= 0) {
    alert(t("alert.ie"));
    console.error("[EHD] IE doesn't support E-Hentai / ExHentai Ultimate. UserAgent > " + navigator.userAgent);
  } else if ((!gmInfo.scriptHandler || String(gmInfo.scriptHandler).indexOf("GreaseMonkey") >= 0) && typeof gmInfo.version === "string" && (gmInfo.version.split(".")[0] - 0 < 3 || gmInfo.version.split(".")[0] - 0 == 3 && ((gmInfo.version.split(".")[1] || "").split("beta")[0] - 0 <= 2 && gmInfo.version.indexOf("beta") >= 0 && gmInfo.version.split("beta")[1] - 0 < 2))) {
    alert(t("alert.greasemonkey"));
    console.error("[EHD] GreaseMonkey doesn't support E-Hentai / ExHentai Ultimate. GreaseMonkey Version > " + gmInfo.version);
  }
  function parseJson(text, fallback) {
    try {
      if (!text) return fallback;
      var value = JSON.parse(text);
      return value == null ? fallback : value;
    } catch (e) {
      console.warn("[EHD] Failed to parse JSON:", e);
      return fallback;
    }
  }
  function readJson(key, fallback) {
    try {
      return parseJson(localStorage.getItem(key), fallback);
    } catch (e) {
      console.warn("[EHD] Failed to read localStorage key:", key, e);
      return fallback;
    }
  }
  var setting = normalizeSetting({});
  state.pretitle = document.title;
  state.windowFocused = typeof document.hasFocus === "function" ? document.hasFocus() : true;
  state.isTor = location.hostname === "exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion";
  state.sharedTextDecoder = typeof TextDecoder !== "undefined" ? new TextDecoder() : null;
  var emptyAudioFile = "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU3LjcxLjEwMAAAAAAAAAAAAAAA/+M4wAAAAAAAAAAAAEluZm8AAAAPAAAAEAAABVgANTU1NTU1Q0NDQ0NDUFBQUFBQXl5eXl5ea2tra2tra3l5eXl5eYaGhoaGhpSUlJSUlKGhoaGhoaGvr6+vr6+8vLy8vLzKysrKysrX19fX19fX5eXl5eXl8vLy8vLy////////AAAAAExhdmM1Ny44OQAAAAAAAAAAAAAAACQCgAAAAAAAAAVY82AhbwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+MYxAALACwAAP/AADwQKVE9YWDGPkQWpT66yk4+zIiYPoTUaT3tnU487uNhOvEmQDaCm1Yz1c6DPjbs6zdZVBk0pdGpMzxF/+MYxA8L0DU0AP+0ANkwmYaAMkOKDDjmYoMtwNMyDxMzDHE/MEsLow9AtDnBlQgDhTx+Eye0GgMHoCyDC8gUswJcMVMABBGj/+MYxBoK4DVpQP8iAtVmDk7LPgi8wvDzI4/MWAwK1T7rxOQwtsItMMQBazAowc4wZMC5MF4AeQAGDpruNuMEzyfjLBJhACU+/+MYxCkJ4DVcAP8MAO9J9THVg6oxRMGNMIqCCTAEwzwwBkINOPAs/iwjgBnMepYyId0PhWo+80PXMVsBFzD/AiwwfcKGMEJB/+MYxDwKKDVkAP8eAF8wMwIxMlpU/OaDPLpNKkEw4dRoBh6qP2FC8jCJQFcweQIPMHOBtTBoAVcwOoCNMYDI0u0Dd8ANTIsy/+MYxE4KUDVsAP8eAFBVpgVVPjdGeTEWQr0wdcDtMCeBgDBkgRgwFYB7Pv/zqx0yQQMCCgKNgonHKj6RRVkxM0GwML0AhDAN/+MYxF8KCDVwAP8MAIHZMDDA3DArAQo3K+TF5WOBDQw0lgcKQUJxhT5sxRcwQQI+EIPWMA7AVBoTABgTgzfBN+ajn3c0lZMe/+MYxHEJyDV0AP7MAA4eEwsqP/PDmzC/gNcwXUGaMBVBIwMEsmB6gaxhVuGkpoqMZMQjooTBwM0+S8FTMC0BcjBTgPwwOQDm/+MYxIQKKDV4AP8WADAzAKQwI4CGPhWOEwCFAiBAYQnQMT+uwXUeGzjBWQVkwTcENMBzA2zAGgFEJfSPkPSZzPXgqFy2h0xB/+MYxJYJCDV8AP7WAE0+7kK7MQrATDAvQRIwOADKMBuA9TAYQNM3AiOSPjGxowgHMKFGcBNMQU1FMy45OS41VVU/31eYM4sK/+MYxKwJaDV8AP7SAI4y1Yq0MmOIADGwBZwwlgIJMztCM0qU5TQPG/MSkn8yEROzCdAxECVMQU1FMy45OS41VTe7Ohk+Pqcx/+MYxMEJMDWAAP6MADVLDFUx+4J6Mq7NsjN2zXo8V5fjVJCXNOhwM0vTCDAxFpMYYQU+RlVMQU1FMy45OS41VVVVVVVVVVVV/+MYxNcJADWAAP7EAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxOsJwDWEAP7SAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxPMLoDV8AP+eAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxPQL0DVcAP+0AFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV";
  var dateOffset = (/* @__PURE__ */ new Date()).getTimezoneOffset() * 6e4;
  Object.defineProperty(import_jszip3.default.defaults, "date", {
    get: function() {
      return new Date(Date.now() - dateOffset);
    }
  });
  var downloadList = null;
  var derivedCache = createDerivedCache();
  var runner = null;
  var widget = null;
  var listingButtons = null;
  var listingRefs = [];
  var listingDetails = {};
  var listingDraftOptions = {};
  var currentContext = null;
  var currentDraftOptions = { range: "", numberImages: null, fileName: "", dirName: "" };
  var pageListCache = createPageListCache(PAGE_LIST_CACHE_MAX_ENTRIES);
  var pageListLoaders = /* @__PURE__ */ new Map();
  var pageListRequestSeq = 0;
  var downloadLog = createDownloadLog({ limit: 200 });
  var zipSession = null;
  var lastZipProgressTime = 0;
  function logEvent(key, params, level) {
    downloadLog.add(key, params, level);
    scheduleWidgetRefresh();
  }
  var viewerImageCache = createViewerImageCache(VIEWER_IMAGE_CACHE_MAX_ENTRIES, VIEWER_IMAGE_CACHE_MAX_BYTES);
  var viewerImagePending = /* @__PURE__ */ new Map();
  var viewerImageErrors = /* @__PURE__ */ new Map();
  var viewerImageGeneration = 0;
  var viewerImageGalleryKey = "";
  var viewerImageModeState = "sprite";
  var viewerPrefetchTimer = null;
  var viewerPrefetchKey = null;
  var lastViewerContext = null;
  var refreshTimer = null;
  var limitsTimer = null;
  var mq = null;
  function shouldMount() {
    if (window.top !== window.self) return false;
    var path = location.pathname || "";
    var skip = [/^\/gallerypopups\.php/i, /^\/mpv\//i, /^\/uconfig\.php/i, /^\/gallerytorrents\.php/i, /^\/act\.php/i, /^\/api\.php/i, /^\/news\.php/i];
    for (var i = 0; i < skip.length; i++) {
      if (skip[i].test(path)) return false;
    }
    return true;
  }
  function detectScenario() {
    if (isGalleryUrl(location.href)) return "gallery";
    if (isListingDoc(document) && listingRefs.length > 0) return "listing";
    return "none";
  }
  function getCurrentGalleryRef() {
    return parseGalleryRefFromUrl(location.href);
  }
  function getCurrentGalleryContext() {
    var ref = getCurrentGalleryRef();
    if (!ref) return null;
    if (currentContext && currentContext.gid === ref.gid && currentContext.token === ref.token && currentContext.isLive) return currentContext;
    currentContext = createGalleryContext(document, ref);
    currentContext.pageIndex = getPageIndexFromLocation(location);
    return currentContext;
  }
  function getListingRefs() {
    return listingRefs;
  }
  function refreshListingRefs() {
    listingRefs = parseListingRows(document, location.href);
    listingRefs.forEach(function(ref) {
      var extra = listingDetails[ref.gid];
      if (extra) Object.assign(ref, extra);
    });
  }
  function refreshWidget() {
    if (refreshTimer !== null) {
      clearTimeout(refreshTimer);
      refreshTimer = null;
    }
    if (widget) widget.refresh();
  }
  function scheduleWidgetRefresh() {
    if (refreshTimer !== null) return;
    refreshTimer = setTimeout(function() {
      refreshTimer = null;
      if (widget) widget.refresh();
    }, 120);
  }
  function refreshAll() {
    refreshWidget();
    if (listingButtons) listingButtons.refresh();
  }
  function toast(text) {
    if (widget) widget.toast(text);
  }
  function getImageLimits() {
    var host = location.hostname;
    if (host === "exhentai.org") host = "e-hentai.org";
    return readJson("ehd-image-limits-" + host, { timestamp: 0 });
  }
  function getLimitsView() {
    var data = getImageLimits();
    var loading = !!state.limitsLoading;
    var timestamp = Number(data.timestamp) || 0;
    var ipBanExpiresAt = Number(data.ipBanExpiresAt) || 0;
    var ipBanRemainingMs = ipBanExpiresAt > 0 ? Math.max(0, ipBanExpiresAt - Date.now()) : 0;
    var mode = data.mode === "account" || data.mode === "ip" ? data.mode : null;
    var restricted = !!data.restricted;
    var lastFetchOk = data.lastFetchOk === void 0 ? timestamp > 0 : !!data.lastFetchOk;
    var lastError = typeof data.lastError === "string" ? data.lastError : "";
    var base = { loading, timestamp, lastFetchOk, lastError };
    if (data.suspended) return Object.assign({ suspended: true, ipBanned: false, cur: null, total: null, available: null, ipBanExpiresAt: 0, ipBanRemainingMs: 0, mode: null, restricted: false }, base);
    if (data.ipBanned) return Object.assign({ suspended: false, ipBanned: true, cur: null, total: null, available: null, ipBanExpiresAt, ipBanRemainingMs, mode: null, restricted: false }, base);
    if (mode === "ip") return Object.assign({ suspended: false, ipBanned: false, cur: null, total: null, available: null, ipBanExpiresAt: 0, ipBanRemainingMs: 0, mode: "ip", restricted }, base);
    if (data.cur == null || data.total == null) return Object.assign({ suspended: false, ipBanned: false, cur: null, total: null, available: null, ipBanExpiresAt: 0, ipBanRemainingMs: 0, mode, restricted: false }, base);
    var cur = Number(data.cur) || 0;
    var total = Number(data.total) || 0;
    return Object.assign({ suspended: false, ipBanned: false, cur, total, available: Math.max(0, total - cur), ipBanExpiresAt: 0, ipBanRemainingMs: 0, mode: mode || "account", restricted: false }, base);
  }
  function saveImageLimits(host, data) {
    try {
      localStorage.setItem("ehd-image-limits-" + host, JSON.stringify(data));
    } catch (e) {
      console.warn("[EHD] Failed to save image limits.", e);
    }
  }
  function limitsErrorReason(error) {
    var kind = error && error.kind;
    if (kind === "timeout") return "timeout";
    if (kind === "error" || kind === "request") return "network";
    return kind || "network";
  }
  function markLimitsFailure(host, reason) {
    var latest = getImageLimits();
    latest.lastFetchOk = false;
    latest.lastError = reason || "network";
    saveImageLimits(host, latest);
    refreshAll();
  }
  function startLimitsPolling() {
    if (limitsTimer !== null) return;
    loadImageLimits(true);
    limitsTimer = setInterval(loadImageLimits, 6e4);
  }
  function loadImageLimits(forced, host) {
    if (!state.visibleState) return;
    if (state.limitsLoading) return;
    host = host || location.hostname;
    if (host === "exhentai.org") host = "e-hentai.org";
    var url = "https://" + host + "/home.php";
    var preData = getImageLimits();
    if (!forced && /* @__PURE__ */ new Date() - preData.timestamp < LIMITS_CACHE_TTL) {
      refreshAll();
      return;
    }
    console.log("[EHD] Request Image Limits From " + host);
    state.limitsLoading = true;
    var attempt = 0;
    var request = function() {
      var handle = gmRequest({ method: "GET", url, timeout: 3e5 });
      state.limitsRequestHandle = handle;
      handle.promise.then(function(res) {
        state.limitsRequestHandle = null;
        state.limitsLoading = false;
        var responseText = res && res.responseText;
        if (!responseText) {
          markLimitsFailure(host, "empty");
          return;
        }
        preData.timestamp = (/* @__PURE__ */ new Date()).getTime();
        var parsedLimits = parseImageLimits(responseText);
        if (!parsedLimits) {
          markLimitsFailure(host, "parse");
          return;
        }
        if (parsedLimits.suspended) {
          preData.suspended = true;
          delete preData.ipBanned;
          delete preData.ipBanExpiresIn;
          delete preData.ipBanExpiresAt;
          delete preData.mode;
          delete preData.restricted;
        } else if (parsedLimits.ipBanned) {
          preData.ipBanned = true;
          delete preData.suspended;
          delete preData.mode;
          delete preData.restricted;
          if (parsedLimits.ipBanExpiresIn != null) {
            preData.ipBanExpiresIn = parsedLimits.ipBanExpiresIn;
            preData.ipBanExpiresAt = preData.timestamp + parsedLimits.ipBanExpiresIn * 1e3;
          } else {
            delete preData.ipBanExpiresIn;
            delete preData.ipBanExpiresAt;
          }
        } else if (parsedLimits.mode === "ip") {
          preData.mode = "ip";
          preData.restricted = !!parsedLimits.restricted;
          delete preData.cur;
          delete preData.total;
          preData.donatorPower = parsedLimits.donatorPower;
          delete preData.suspended;
          delete preData.ipBanned;
          delete preData.ipBanExpiresIn;
          delete preData.ipBanExpiresAt;
        } else {
          preData.cur = parsedLimits.cur;
          preData.total = parsedLimits.total;
          if (!parsedLimits.complete) {
            markLimitsFailure(host, "parse");
            return;
          }
          preData.mode = "account";
          preData.restricted = false;
          preData.donatorPower = parsedLimits.donatorPower;
          delete preData.suspended;
          delete preData.ipBanned;
          delete preData.ipBanExpiresIn;
          delete preData.ipBanExpiresAt;
        }
        preData.lastFetchOk = true;
        delete preData.lastError;
        console.log("[EHD] Image Limits >", JSON.stringify(preData));
        saveImageLimits(host, preData);
        invalidateDonatorCache();
        refreshAll();
      }, function(error) {
        state.limitsRequestHandle = null;
        if (isAbortError(error)) {
          state.limitsLoading = false;
          return;
        }
        var res = error && error.response;
        if (error && error.kind === "request") {
          console.warn("[EHD] Failed to request image limits.", res || error);
        } else if (error && error.kind === "timeout") {
          console.warn("[EHD] Timeout loading image limits.", res || error);
        } else {
          console.warn("[EHD] Failed to load image limits.", res || error);
        }
        if (error && error.retryable === false) {
          state.limitsLoading = false;
          markLimitsFailure(host, limitsErrorReason(error));
          return;
        }
        if (attempt < LIMITS_MAX_RETRIES) {
          attempt++;
          request();
          return;
        }
        state.limitsLoading = false;
        markLimitsFailure(host, limitsErrorReason(error));
      });
    };
    request();
  }
  function readResolutionSetting() {
    if (!state.resolutionSettingCache) {
      state.resolutionSettingCache = readJson("ehd-resolution", { timestamp: 0 });
    }
    return state.resolutionSettingCache;
  }
  function writeResolutionSetting(data) {
    state.resolutionSettingCache = data;
    try {
      localStorage.setItem("ehd-resolution", JSON.stringify(data));
    } catch (e) {
      console.warn("[EHD] Failed to save resolution setting.", e);
    }
  }
  function getResolutionSetting(forced) {
    var url = "/uconfig.php";
    var preData = readResolutionSetting();
    if (!forced && /* @__PURE__ */ new Date() - preData.timestamp < RESOLUTION_CACHE_TTL) return;
    if (state.resolutionLoading) return;
    if (state.isTor) {
      writeResolutionSetting({ withoutHentaiAtHome: 0, resolution: 0, timestamp: Date.now() });
      return;
    }
    console.log("[EHD] Request Resolution Setting");
    state.resolutionLoading = true;
    var attempt = 0;
    var request = function() {
      var handle = fetchPage(url, { timeout: 3e4 });
      handle.promise.then(function(res) {
        state.resolutionLoading = false;
        var responseText = res.responseText;
        if (!responseText) return;
        var parsedResolution = parseResolutionSetting(responseText);
        var nextData = {
          withoutHentaiAtHome: parsedResolution.withoutHentaiAtHome,
          resolution: parsedResolution.resolution,
          originalImages: parsedResolution.originalImages,
          mpvAvailable: parsedResolution.mpvAvailable,
          timestamp: Date.now()
        };
        console.log("[EHD] Resolution Setting >", JSON.stringify(nextData));
        writeResolutionSetting(nextData);
        refreshAll();
      }, function(error) {
        if (isAbortError(error)) {
          state.resolutionLoading = false;
          return;
        }
        console.warn("[EHD] Failed to load resolution setting.", error);
        if (attempt < RESOLUTION_MAX_RETRIES) {
          attempt++;
          request();
          return;
        }
        state.resolutionLoading = false;
      });
    };
    request();
  }
  function isMPVAvailable() {
    var curData = readResolutionSetting();
    return !!curData.mpvAvailable;
  }
  function getDerivedEnv() {
    return {
      setting,
      resolutionSetting: readResolutionSetting(),
      forceResized: setting["download-image"] === "resample",
      isTor: state.isTor,
      now: Date.now()
    };
  }
  function getSafeName2(str, ignoreSlash) {
    return getSafeName(str, ignoreSlash, false);
  }
  function resolveFileNames(ctx, options) {
    var meta = {
      gid: ctx.gid,
      token: ctx.token,
      title: ctx.title,
      subtitle: ctx.subtitle,
      category: ctx.category,
      uploader: ctx.uploader,
      useFullWidth: false
    };
    var dirTemplate = options.dirName || setting["dir-name"] || "{gid}_{token}";
    var fileTemplate = options.fileName || setting["file-name"] || "{title}";
    var dirName = getReplacedName(dirTemplate, meta);
    var fileName = getReplacedName(fileTemplate, meta);
    if (dirName.trim() === "/") dirName = "";
    dirName = sanitizeZipPath(dirName);
    fileName = sanitizeZipFileName(fileName);
    if (!fileName) fileName = sanitizeZipFileName(ctx.gid + "_" + ctx.token);
    return { dirName, fileName };
  }
  function resolveEffectiveOptions(item) {
    var opts = item && item.options || {};
    return {
      range: opts.range || "",
      numberImages: typeof opts.numberImages === "boolean" ? opts.numberImages : !!setting["number-images"],
      fileName: opts.fileName || "",
      dirName: opts.dirName || "",
      excludedPages: Array.isArray(opts.excludedPages) ? opts.excludedPages : []
    };
  }
  function getCurrentOptions() {
    var item = downloadList ? downloadList.findByGid(currentContext ? currentContext.gid : "") : null;
    if (item) return resolveEffectiveOptions(item);
    return {
      range: currentDraftOptions.range || "",
      numberImages: typeof currentDraftOptions.numberImages === "boolean" ? currentDraftOptions.numberImages : !!setting["number-images"],
      fileName: currentDraftOptions.fileName || "",
      dirName: currentDraftOptions.dirName || "",
      excludedPages: []
    };
  }
  function PageData(pageURL, imageURL, imageName, nextNL, realIndex, imageNumber) {
    this.pageURL = pageURL.split("?")[0];
    this.imageURL = imageURL;
    this.imageName = getSafeName2(imageName);
    this._imageName = this.imageName;
    this.nextNL = nextNL;
    this.realIndex = realIndex;
    this.imageNumber = imageNumber;
  }
  function pushDialogText(str) {
    console.log("[EHD] " + String(str == null ? "" : str).trim());
  }
  function clearZip2() {
    clearZip(state.zip);
  }
  function releaseResponse(res) {
    if (!res) return;
    for (var key in res) {
      try {
        delete res[key];
      } catch (e) {
      }
    }
  }
  function finishDownload() {
    var itemId = state.currentItemId;
    var cancelled = state.cancelRequested;
    var failedCount = state.failedCount;
    var done = state.downloadedCount;
    var total = state.totalCount;
    var sizeMB = state.downloadedBytes / 1048576;
    state.cancelRequested = false;
    state.isDownloading = false;
    state.isPausing = false;
    state.pauseActions = null;
    state.activity = cancelled ? { kind: "failed", reason: t("list.error.cancelled") } : failedCount > 0 ? { kind: "failed", reason: t("list.error.network") } : { kind: "done" };
    var item = itemId && downloadList ? downloadList.getItem(itemId) : null;
    var logTitle = item ? item.title || item.gid || "" : "";
    if (cancelled) logEvent("log.gallery.cancelled", { title: logTitle }, "warn");
    else if (failedCount > 0) logEvent("log.gallery.failed", { title: logTitle, reason: failedCount === 1 ? t("list.error.partial.one") : t("list.error.partial", { n: failedCount }) }, "error");
    else logEvent("log.gallery.done", { title: logTitle }, "success");
    if (item && runner) {
      if (cancelled) runner.reportFailed("cancelled", { failed: failedCount, done, total });
      else if (failedCount > 0) runner.reportFailed("partial", { failed: failedCount, done, total });
      else runner.reportDone({ sizeMB });
    }
    refreshAll();
  }
  function getZipPartBudgetBytes() {
    var deviceMemory = typeof navigator !== "undefined" && navigator ? navigator.deviceMemory : void 0;
    return resolveZipPartBudgetBytes(deviceMemory);
  }
  function getZipPartFileName(part) {
    if (part.multi) return formatZipPartName(state.fileName, part.partNumber);
    return state.fileName + ".zip";
  }
  function deliverZipPart(part) {
    var name = getZipPartFileName(part);
    if (part.partNumber === 1) logEvent("log.zip.start", {}, "info");
    if (part.isFinal) {
      state.activity = { kind: "saving" };
      scheduleWidgetRefresh();
    }
    downloadBlob(part.blob, name, { revokeDelayMs: ZIP_PART_URL_REVOKE_MS });
    part.blob = null;
    logEvent("log.zip.done", { name }, "success");
  }
  function createZipSession() {
    var myId = state.downloadId;
    var compressionLevel = Number(setting["compression-level"]) || 0;
    return createZipPartCollector({
      budgetBytes: getZipPartBudgetBytes(),
      compressionLevel,
      dirName: sanitizeZipPath(state.dirName),
      getImageMeta: function(index) {
        var item = state.imageList[index];
        if (!item) return { base: "", prefix: "" };
        var base = item._imageName != null ? item._imageName : item.imageName;
        var prefix = state.needNumberImages ? (item.imageNumber || "") + (setting["number-separator"] || "") : "";
        return { base: base || "", prefix };
      },
      onNameAllocated: function(index, name) {
        if (state.imageList[index]) state.imageList[index].imageName = name;
      },
      onPart: function(part) {
        if (myId !== state.downloadId) return;
        deliverZipPart(part);
      },
      onRelease: function(indices) {
        if (myId !== state.downloadId) return;
        for (var i = 0; i < indices.length; i++) {
          state.results.delete(indices[i]);
          state.savedPages.add(indices[i]);
        }
      },
      onProgress: function(meta) {
        var thisMetaTime = Date.now();
        if (thisMetaTime - lastZipProgressTime < 300) return;
        lastZipProgressTime = thisMetaTime;
        state.activity = { kind: "generating", percent: meta.percent };
        scheduleWidgetRefresh();
      },
      onError: function(error) {
        console.error("[EHD] An error occurred when generating Zip part.", error);
        logEvent("log.zip.failed", { reason: error && error.message || t("dialog.unknownError") }, "error");
      }
    });
  }
  function finalizeStreamingZip() {
    state.isSaving = true;
    var myId = state.downloadId;
    state.activity = { kind: "generating" };
    lastZipProgressTime = 0;
    scheduleWidgetRefresh();
    var session = zipSession;
    Promise.resolve().then(function() {
      return session ? session.finalize() : { saved: false, parts: 0 };
    }).then(function() {
      if (myId !== state.downloadId) return;
      if (session) session.dispose();
      if (state.emptyAudio) state.emptyAudio.pause();
      state.isSaving = false;
      finishDownload();
    }).catch(function(error) {
      if (myId !== state.downloadId) return;
      console.error("[EHD] An error occurred when generating Zip file as Blob.", error);
      logEvent("log.zip.failed", { reason: error && error.message || t("dialog.unknownError") }, "error");
      state.isSaving = false;
      state.isDownloading = false;
      state.cancelRequested = false;
      if (runner) runner.reportFailed("network");
      refreshAll();
    });
  }
  function saveZipSnapshot() {
    var session = zipSession;
    if (!session) return;
    var myId = state.downloadId;
    state.isSaving = true;
    logEvent("log.zip.start", {}, "info");
    Promise.resolve().then(function() {
      return session.snapshot();
    }).then(function(result) {
      if (myId !== state.downloadId) return;
      if (result && result.blob) {
        var name = result.multi ? formatZipPartName(state.fileName, result.partNumber) : state.fileName + ".zip";
        state.activity = { kind: "saving" };
        scheduleWidgetRefresh();
        downloadBlob(result.blob, name, { revokeDelayMs: ZIP_PART_URL_REVOKE_MS });
        result.blob = null;
        logEvent("log.zip.done", { name }, "success");
      }
      state.isSaving = false;
      refreshWidget();
    }).catch(function(error) {
      if (myId !== state.downloadId) return;
      console.error("[EHD] An error occurred when generating Zip file as Blob.", error);
      logEvent("log.zip.failed", { reason: error && error.message || t("dialog.unknownError") }, "error");
      state.isSaving = false;
      refreshWidget();
    });
  }
  function generateZip(isRetry, forced) {
    if (!state.zipLegacy) {
      if (forced) saveZipSnapshot();
      else finalizeStreamingZip();
      return;
    }
    state.isSaving = true;
    var myId = state.downloadId;
    state.activity = { kind: "generating" };
    logEvent("log.zip.start", {}, "info");
    scheduleWidgetRefresh();
    var saveToBlob = function(blob) {
      state.activity = { kind: "saving" };
      scheduleWidgetRefresh();
      clearZip2();
      downloadBlob(blob, state.fileName + ".zip");
      logEvent("log.zip.done", { name: state.fileName + ".zip" }, "success");
      setTimeout(function() {
        blob = null;
      }, 1e4);
      if (!forced) {
        if (state.emptyAudio) state.emptyAudio.pause();
        state.isSaving = false;
        finishDownload();
      } else {
        state.isSaving = false;
        refreshWidget();
      }
    };
    var errorHandler = function(error) {
      if (myId !== state.downloadId) return;
      console.error("[EHD] An error occurred when generating Zip file as Blob.", error);
      logEvent("log.zip.failed", { reason: error && error.message || t("dialog.unknownError") }, "error");
      state.isSaving = false;
      if (!forced) {
        state.isDownloading = false;
        state.cancelRequested = false;
        if (runner) runner.reportFailed("network");
      }
      refreshAll();
    };
    var defaultHandle = function() {
      state.zip.generateAsync(blobConfig, onProgress).then(function(blob) {
        if (myId !== state.downloadId) return;
        saveToBlob(blob);
        blob = void 0;
      }).catch(errorHandler);
    };
    var saveWithStream = function(fileHandle) {
      state.activity = { kind: "saving" };
      scheduleWidgetRefresh();
      var stream = buildZipStream(state.zip, streamConfig, onProgress);
      saveWithFileSystemAccess(stream, fileHandle).then(function() {
        if (myId !== state.downloadId) return;
        clearZip2();
        logEvent("log.zip.done", { name: state.fileName + ".zip" }, "success");
        if (!forced) {
          if (state.emptyAudio) state.emptyAudio.pause();
          state.isSaving = false;
          finishDownload();
        } else {
          state.isSaving = false;
          refreshWidget();
        }
      }).catch(function(error) {
        if (myId !== state.downloadId) return;
        console.error("[EHD] An error occurred when writing Zip file with File System Access API.", error);
        defaultHandle();
      });
    };
    try {
      var lastMetaTime = 0;
      var blobConfig = createGenerateConfig(setting, "blob");
      var streamConfig = createGenerateConfig(setting, "arraybuffer");
      var onProgress = function(meta) {
        var thisMetaTime = Date.now();
        if (thisMetaTime - lastMetaTime < 300) return;
        lastMetaTime = thisMetaTime;
        state.activity = { kind: "generating", percent: meta.percent };
        scheduleWidgetRefresh();
      };
      var handlePromise2 = null;
      if (!forced && state.pendingSaveHandlePromise) {
        handlePromise2 = state.pendingSaveHandlePromise;
        state.pendingSaveHandlePromise = null;
      }
      if (handlePromise2) {
        handlePromise2.then(function(fileHandle) {
          if (myId !== state.downloadId) return;
          if (fileHandle) saveWithStream(fileHandle);
          else defaultHandle();
        }).catch(errorHandler);
      } else {
        defaultHandle();
      }
    } catch (error) {
      errorHandler(error);
    }
  }
  function storeRes(res, index) {
    if (!state.isDownloading) return;
    if (isPageDone(index)) return;
    var entry = null;
    if (!state.zipLegacy && zipSession) entry = createPageEntry(res, zipSession.compressionLevel);
    state.results.set(index, entry || res);
    if (entry && zipSession) zipSession.add(index, entry);
    state.failed.delete(index);
    state.inFlight.delete(index);
    state.downloadedCount++;
    delete state.speeds[index];
    if (res && typeof res.byteLength === "number") state.downloadedBytes += res.byteLength;
    console.log("[EHD] Index >", index + 1, " | RealIndex >", state.imageList[index]["realIndex"], " | Name >", state.imageList[index]["imageName"], " | RetryCount >", state.retryCount[index], " | DownloadedCount >", state.downloadedCount, " | FetchCount >", state.inFlight.size, " | FailedCount >", state.failedCount);
    updateTotalStatus();
    if (!state.isPausing) checkFailed();
  }
  function getCurrentProgress() {
    var total = state.totalCount || 0;
    var done = state.downloadedCount || 0;
    var failed = state.failedCount || 0;
    var waiting = Math.max(0, total - done - failed);
    var percent = total > 0 ? Math.max(0, Math.min(100, Math.round(done / total * 100))) : 0;
    var speedSum = 0;
    Object.keys(state.speeds).forEach(function(key) {
      speedSum += Number(state.speeds[key]) || 0;
    });
    var speed = "";
    if (speedSum > 0) speed = speedSum >= 1024 ? (speedSum / 1024).toFixed(2) + " MB/s" : speedSum.toFixed(0) + " KB/s";
    return {
      done,
      failed,
      waiting,
      total,
      percent,
      speed,
      sizeMB: state.downloadedBytes / 1048576,
      pageStates: state.pageStates,
      activity: state.activity,
      paused: state.isPausing
    };
  }
  function buildInitialPageStates(total) {
    var out = [];
    var pageList = state.currentContext && state.currentContext.pageList || [];
    for (var i = 0; i < total; i++) {
      var realIndex = state.pagesRange.length ? state.pagesRange[i] : i + 1;
      var page = pageList[realIndex - 1];
      out.push({
        state: "waiting",
        progress: 0,
        name: page && page.name ? page.name : "",
        realIndex,
        retry: 0,
        error: ""
      });
    }
    return out;
  }
  function updateTotalStatus(immediate) {
    if (!state.isDownloading && !state.isPausing) {
      scheduleWidgetRefresh();
      return;
    }
    if (runner) runner.reportProgress(getCurrentProgress());
    if (immediate) refreshWidget();
    else scheduleWidgetRefresh();
  }
  var fetchCleanups = /* @__PURE__ */ new Map();
  var progressTableController = createProgressTable({
    getRealIndex: function(index) {
      return state.pagesRange.length ? state.pagesRange[index] : index + 1;
    },
    onAbort: handleRowAbort,
    onNameClick: handleRowNameClick,
    onUpdate: function(index, data) {
      var ps = state.pageStates[index];
      if (!ps) {
        ps = state.pageStates[index] = { state: "waiting", progress: 0, name: "", retry: 0, error: "" };
      }
      if (data.state) ps.state = data.state;
      if (data.progress !== void 0 && data.progress !== "") {
        var p = Number(data.progress);
        if (isFinite(p)) ps.progress = Math.max(0, Math.min(1, p));
      }
      if (data.state === "done") ps.progress = 1;
      if (data.retry !== void 0) ps.retry = data.retry;
      if (data.error) ps.error = data.error;
      if (data.name) {
        var idx = String(data.name).indexOf(": ");
        if (idx >= 0) ps.name = String(data.name).slice(idx + 2);
      }
      scheduleWidgetRefresh();
    }
  });
  function handleRowAbort(index, row) {
    var cleanup = fetchCleanups.get(index);
    if (cleanup) {
      fetchCleanups.delete(index);
      cleanup();
    }
    if (!row || row.abort.getAttribute("data-inited-abort") !== "1") return;
    if (!state.isDownloading || isPageDone(index)) return;
    var handle = state.fetchThread[index];
    if (handle && typeof handle.abort === "function") handle.abort();
    console.log("[EHD] #" + (index + 1) + ": Force Aborted By User");
    markFailed(row, t("progress.failed.aborted"), "ehD-pt-warning");
    failedFetching(index, row);
    var realIndex = state.pagesRange.length ? state.pagesRange[index] : index + 1;
    toast(t("progress.page.abortedToast", { n: realIndex }));
  }
  function handleRowNameClick(index, row) {
    if (!row || row.fileName.getAttribute("data-inited-click") !== "2") return;
    if (row.downloadId !== void 0 && row.downloadId !== state.downloadId) return;
    var item = state.imageList[index];
    if (!item) return;
    var targetWindow = window.open(item["imageFinalURL"] || item["imageURL"]);
    try {
      targetWindow.focus();
    } catch (e) {
    }
  }
  function saveDownloaded(forced) {
    if (!state.zipLegacy) {
      if (forced) saveZipSnapshot();
      else generateZip();
      return;
    }
    renameImages(state.imageList, { needNumberImages: state.needNumberImages, numberSeparator: setting["number-separator"] });
    var safeDirName = sanitizeZipPath(state.dirName);
    var target = safeDirName ? state.zip.folder(safeDirName) : state.zip;
    var data = null;
    for (var j = 0; j < state.totalCount; j++) {
      if (state.results.has(j)) {
        data = normalizeZipData(state.results.get(j));
        if (data === null) {
          state.results.delete(j);
          continue;
        }
        target.file(sanitizeZipFileName(state.imageList[j]["imageName"]), data);
        data = null;
        if (!forced) state.results.delete(j);
      }
    }
    data = null;
    generateZip(false, forced);
    if (forced) {
      state.imageList.forEach(function(elem) {
        elem.imageName = elem._imageName;
      });
    }
  }
  function cancelDownload() {
    if (!state.isDownloading && !state.isPausing) return;
    state.cancelRequested = true;
    state.isPausing = false;
    state.isDownloading = false;
    abortAllRequests();
    fetchCleanups.forEach(function(cleanup) {
      try {
        cleanup();
      } catch (e) {
      }
    });
    fetchCleanups.clear();
    state.pendingQueue = [];
    state.pauseActions = null;
    if (state.emptyAudio) state.emptyAudio.pause();
    updateTotalStatus();
    if (state.results.size > 0) {
      saveDownloaded();
    } else {
      finishDownload();
    }
    loadImageLimits(true);
  }
  function pauseCurrentDownload() {
    if (!state.isDownloading || state.isPausing) return;
    var pauseItem = state.currentItemId && downloadList ? downloadList.getItem(state.currentItemId) : null;
    logEvent("log.gallery.pause", { title: pauseItem ? pauseItem.title || pauseItem.gid || "" : "" }, "warn");
    state.isPausing = true;
    state.activity = { kind: "paused" };
    if (state.emptyAudio) state.emptyAudio.pause();
    updateTotalStatus();
    refreshWidget();
  }
  function resumeCurrentDownload() {
    if (!state.isPausing) return;
    var resumeItem = state.currentItemId && downloadList ? downloadList.getItem(state.currentItemId) : null;
    logEvent("log.gallery.resume", { title: resumeItem ? resumeItem.title || resumeItem.gid || "" : "" }, "info");
    state.isPausing = false;
    state.activity = { kind: "downloading" };
    checkFailed();
    updateTotalStatus();
    refreshWidget();
  }
  function forceSaveCurrent() {
    if (!state.currentContext) return;
    saveDownloaded(true);
    toast(t("progress.forceSaveToast"));
  }
  var scheduler = createScheduler({
    getSetting: function() {
      return setting;
    },
    getPageData,
    fetchOriginalImage,
    generateZip,
    saveDownloaded,
    insertCloseButton: function() {
    },
    loadImageLimits,
    updateTotalStatus,
    pushDialog: pushDialogText,
    confirm: function(message) {
      return confirm(message);
    },
    initProgressTable,
    getProgressRow: function(index) {
      return progressTableController.getCachedRow(index);
    },
    log: logEvent
  });
  var requestDownload = scheduler.requestDownload;
  var checkFailed = scheduler.checkFailed;
  var failedFetching = scheduler.failedFetching;
  var downloadHelpers = createDownloadHelpers({
    getImageList: function() {
      return state.imageList;
    },
    getSetting: function() {
      return setting;
    },
    getRetryCount: function() {
      return state.retryCount;
    },
    setPauseActions: function(actions) {
      state.pauseActions = actions;
      refreshWidget();
    },
    log: logEvent
  });
  var logImage = downloadHelpers.logImage;
  var markFailed = downloadHelpers.markFailed;
  var markSucceeded = downloadHelpers.markSucceeded;
  var updateFinalURL = downloadHelpers.updateFinalURL;
  var retryPageFetch = downloadHelpers.retryPageFetch;
  var showPauseActions = downloadHelpers.showPauseActions;
  var imageResponseHandlers = createImageResponseHandlers({
    getImageList: function() {
      return state.imageList;
    },
    getSetting: function() {
      return setting;
    },
    getIsPausing: function() {
      return state.isPausing;
    },
    setIsDownloading: function(value) {
      state.isDownloading = value;
    },
    setIsPausing: function(value) {
      state.isPausing = value;
    },
    incrementFailedCount: function(index) {
      state.failedCount++;
      if (index !== void 0) state.failed.add(index);
    },
    decrementFetchCount: function(index) {
      if (index !== void 0) state.inFlight.delete(index);
    },
    getEmptyAudio: function() {
      return state.emptyAudio;
    },
    getDownloadId: function() {
      return state.downloadId;
    },
    logImage,
    markFailed,
    markSucceeded,
    updateProgress,
    releaseResponse,
    failedFetching,
    storeRes,
    getPageData,
    saveDownloaded,
    insertCloseButton: function() {
    },
    abortAllRequests,
    loadImageLimits,
    updateTotalStatus,
    pushDialog: pushDialogText,
    initProgressTable,
    checkFailed,
    showPauseActions,
    confirm: function(message) {
      return confirm(message);
    },
    alert: function(message) {
      alert(message);
    },
    openWindow: function(url) {
      return window.open(url);
    },
    getSafeName: getSafeName2,
    getSha1Checksum,
    hasCrypto: function() {
      return typeof crypto !== "undefined";
    },
    log: logEvent
  });
  function fetchOriginalImage(index, nodeList) {
    if (!state.isDownloading || state.isPausing) return;
    var myId = state.downloadId;
    if (state.retryCount[index] === void 0) state.retryCount[index] = 0;
    var requestURL = state.imageList[index]["imageFinalURL"] || state.imageList[index]["imageURL"];
    if (nodeList === void 0) {
      nodeList = progressTableController.getRow(index, "#" + state.imageList[index]["realIndex"] + ": " + state.imageList[index]["imageName"]);
    }
    updateProgress(nodeList, { state: "downloading", status: t("progress.downloading"), progress: 0, progressText: "", class: "" });
    var speedInfo = {
      lastProgress: 0,
      lastTimestamp: (/* @__PURE__ */ new Date()).getTime(),
      zeroDetect: null,
      expiredDetect: null
    };
    var zeroSpeedHandler = function(res) {
      if (myId !== state.downloadId) return;
      if (isPageDone(index)) {
        markSucceeded(nodeList, index);
        return;
      }
      if (!state.isDownloading) return;
      var stuckItem = state.imageList[index] || {};
      logEvent("log.page.stuck", { page: stuckItem.realIndex || index + 1, name: stuckItem.imageName || "" }, "warn");
      updateProgress(nodeList, { progressText: "0 KB/s" });
      if (setting["speed-detect"] && res.lengthComputable && speedInfo.expiredDetect === null) {
        speedInfo.expiredDetect = setTimeout(expiredSpeedHandler, setting["speed-expired"] * 1e3, res);
      }
    };
    var expiredSpeedHandler = function(res) {
      if (myId !== state.downloadId) return;
      if (isPageDone(index)) {
        markSucceeded(nodeList, index);
        return;
      }
      if (!state.isDownloading) return;
      if (typeof state.fetchThread[index] !== "undefined" && "abort" in state.fetchThread[index]) state.fetchThread[index].abort();
      logImage(index, "Speed Too Low", res, requestURL);
      markFailed(nodeList, t("progress.failed.lowSpeed"), "ehD-pt-warning");
      updateFinalURL(index, res);
      releaseResponse(res);
      failedFetching(index, nodeList);
    };
    var removeTimerHandler = function() {
      if (speedInfo.expiredDetect !== null) {
        clearTimeout(speedInfo.expiredDetect);
        speedInfo.expiredDetect = null;
      }
      if (speedInfo.zeroDetect !== null) {
        clearTimeout(speedInfo.zeroDetect);
        speedInfo.zeroDetect = null;
      }
    };
    fetchCleanups.set(index, removeTimerHandler);
    var requestHeaders = {
      Referer: state.imageList[index]["pageURL"],
      "X-Alt-Referer": state.imageList[index]["pageURL"]
    };
    if (ehDownloadRegex.originalImagePattern.test(requestURL)) {
      requestHeaders["Cache-Control"] = "no-cache";
    }
    state.fetchThread[index] = gmXmlHttpRequest({
      method: "GET",
      url: requestURL,
      responseType: "arraybuffer",
      timeout: Number(setting["timeout"]) * 1e3 || void 0,
      headers: requestHeaders,
      onprogress: function(res) {
        if (myId !== state.downloadId) return;
        if (!state.isDownloading) return;
        var now = (/* @__PURE__ */ new Date()).getTime();
        var elapsed = now - speedInfo.lastTimestamp;
        var speedText;
        var speedKBs = res.lengthComputable && elapsed > 0 ? (res.loaded - speedInfo.lastProgress) / elapsed / 1.024 : null;
        if (elapsed >= 1e3 || speedInfo.lastProgress === 0) {
          speedText = speedKBs !== null ? speedKBs.toFixed(2) + " KB/s" : "";
          speedInfo.lastProgress = res.loaded;
          speedInfo.lastTimestamp = now;
        }
        if (speedKBs !== null) state.speeds[index] = speedKBs;
        updateProgress(nodeList, {
          name: "#" + state.imageList[index]["realIndex"] + ": " + state.imageList[index]["imageName"],
          progress: res.lengthComputable ? res.loaded / (res.total || 1) : "",
          progressText: speedText,
          class: "",
          status: state.retryCount[index] === 0 ? t("progress.downloading") : t("progress.retrying", { current: state.retryCount[index], max: setting["retry-count"] }),
          state: state.retryCount[index] === 0 ? "downloading" : "retrying",
          retry: state.retryCount[index]
        });
        if (speedInfo.zeroDetect !== null) {
          clearTimeout(speedInfo.zeroDetect);
          speedInfo.zeroDetect = null;
        }
        speedInfo.zeroDetect = setTimeout(zeroSpeedHandler, 3e3, res);
        if (setting["speed-detect"] && speedKBs !== null) {
          if (speedKBs >= Number(setting["speed-min"])) {
            if (speedInfo.expiredDetect !== null) {
              clearTimeout(speedInfo.expiredDetect);
              speedInfo.expiredDetect = null;
            }
          } else if (speedInfo.expiredDetect === null) {
            speedInfo.expiredDetect = setTimeout(expiredSpeedHandler, setting["speed-expired"] * 1e3, res);
            console.log("[EHD] Speed detect handler is inited for", index + 1, "!");
          }
        }
        updateFinalURL(index, res);
      },
      onload: function(res) {
        if (myId !== state.downloadId) {
          removeTimerHandler();
          return;
        }
        try {
          removeTimerHandler();
          if (!state.isDownloading || isPageDone(index)) return;
          var response = res.response;
          var responseHeaders = res.responseHeaders;
          var mimeMatch = (responseHeaders || "").match(/content-type:\s*([^\r\n;]+)/i);
          var mime = mimeMatch ? mimeMatch[1].trim().split("/") : ["", ""];
          var responseText;
          if (response && mime[0] === "text") {
            if (!state.sharedTextDecoder) state.sharedTextDecoder = new TextDecoder();
            responseText = state.sharedTextDecoder.decode(new DataView(response));
          }
          var classification = classifyImageResponse(res, responseText, mime);
          return imageResponseHandlers.handle(classification, {
            index,
            nodeList,
            res,
            requestURL,
            response,
            responseText,
            mime,
            downloadId: myId
          });
        } catch (error) {
          return imageResponseHandlers.handleUnknownError({
            index,
            nodeList,
            res,
            requestURL
          }, error);
        }
      },
      onerror: function(res) {
        if (myId !== state.downloadId) {
          removeTimerHandler();
          return;
        }
        removeTimerHandler();
        if (!state.isDownloading || isPageDone(index)) return;
        logImage(index, "Network Error", res, requestURL);
        logEvent("log.network", { reason: t("progress.failed.network") }, "error");
        markFailed(nodeList, t("progress.failed.network"), "ehD-pt-warning");
        updateFinalURL(index, res);
        releaseResponse(res);
        failedFetching(index, nodeList);
      },
      ontimeout: function(res) {
        if (myId !== state.downloadId) {
          removeTimerHandler();
          return;
        }
        removeTimerHandler();
        if (!state.isDownloading || isPageDone(index)) return;
        logImage(index, "Timed Out", res, requestURL);
        var timeoutItem = state.imageList[index] || {};
        logEvent("log.page.timeout", { page: timeoutItem.realIndex || index + 1, name: timeoutItem.imageName || "" }, "warn");
        markFailed(nodeList, t("progress.failed.timeout"), "ehD-pt-warning");
        updateFinalURL(index, res);
        releaseResponse(res);
        failedFetching(index, nodeList);
      }
    });
    if (nodeList.status.getAttribute("data-inited-abort") !== "2") {
      nodeList.status.setAttribute("data-inited-abort", "2");
    }
    if (nodeList.fileName.getAttribute("data-inited-click") !== "2") {
      nodeList.fileName.setAttribute("data-inited-click", "2");
    }
    nodeList.downloadId = myId;
    updateTotalStatus();
  }
  function transportFor(url) {
    try {
      return new URL(url, location.href).origin === location.origin ? "xhr" : "gm";
    } catch (e) {
      return "xhr";
    }
  }
  function finalizePages() {
    var wrongPages = state.pagesRange.filter(function(elem) {
      return elem > state.pageURLs.length;
    });
    if (wrongPages.length !== 0) {
      state.pagesRange = state.pagesRange.filter(function(elem) {
        return elem <= state.pageURLs.length;
      });
      console.warn("[EHD] Page(s) out of range ignored:", wrongPages.join(", "));
      if (state.pagesRange.length === 0) {
        state.isDownloading = false;
        state.cancelRequested = false;
        if (state.emptyAudio) state.emptyAudio.pause();
        if (runner) runner.reportFailed("network");
        refreshAll();
        return;
      }
    }
    state.totalCount = state.pagesRange.length || state.pageURLs.length;
    initProgressTable();
    state.pendingQueue = createPendingQueue(state.totalCount);
    state.activity = { kind: "downloading" };
    requestDownload();
    updateTotalStatus(true);
  }
  function handlePagesFetchFailure(error) {
    if (!state.isDownloading) return;
    if (isAbortError(error)) return;
    var isParse = !!(error && error.kind === "parse");
    var failMessage = isParse ? t("dialog.parsePagesFailed") : t("dialog.fetchPagesFailed");
    pushDialogText(t("dialog.failedPrefix", { failMessage }));
    logEvent("log.network", { reason: failMessage }, "error");
    state.isDownloading = false;
    state.cancelRequested = false;
    state.activity = { kind: "failed", reason: failMessage };
    if (runner) runner.reportFailed("network");
    refreshAll();
  }
  function getPagesURLFromMPV() {
    var myId = state.downloadId;
    var ctx = state.currentContext;
    var mpvURL = ctx.mpvUrl || new URL("/mpv/" + ctx.gid + "/" + ctx.token + "/", ctx.url).href;
    state.activity = { kind: "fetching", current: 0, total: ctx.pages || 0 };
    scheduleWidgetRefresh();
    var handle = fetchPageWithRetry(mpvURL, {
      transport: transportFor(mpvURL),
      timeout: 3e4,
      maxRetries: setting["retry-count"],
      isActive: function() {
        return myId === state.downloadId && state.isDownloading;
      },
      onRetry: function() {
        if (myId !== state.downloadId) return;
        pushDialogText(t("dialog.retrying"));
      },
      validate: function(res) {
        var parsedMpv = parseMpvResponse(res.responseText);
        if (parsedMpv.jsonError) {
          console.warn("[EHD] Failed to parse MPV response as JSON, fallback to regex.", parsedMpv.jsonError);
        }
        if (parsedMpv.error) {
          console.error("[EHD] Response content is incorrect!");
          var error = new Error("Response content is incorrect");
          error.kind = "parse";
          throw error;
        }
        return parsedMpv.list;
      }
    });
    state.fetchPagesHandle = handle;
    handle.promise.then(function(list) {
      if (state.fetchPagesHandle === handle) state.fetchPagesHandle = null;
      if (myId !== state.downloadId) return;
      if (!state.isDownloading) return;
      list.forEach(function(elem, index) {
        var curURL = new URL("/s/" + elem.k + "/" + ctx.gid + "-" + (index + 1), ctx.url).href;
        state.pageURLs.push(curURL);
      });
      state.getAllPagesURLFin = true;
      finalizePages();
    }, function(error) {
      if (state.fetchPagesHandle === handle) state.fetchPagesHandle = null;
      if (myId !== state.downloadId) return;
      handlePagesFetchFailure(error);
    });
  }
  function fetchGalleryPage(pageIndex) {
    var myId = state.downloadId;
    var ctx = state.currentContext;
    var url = ctx.url + "?p=" + pageIndex;
    var handle = fetchPageWithRetry(url, {
      transport: transportFor(url),
      timeout: 3e4,
      maxRetries: setting["retry-count"],
      isActive: function() {
        return myId === state.downloadId && state.isDownloading;
      },
      onRetry: function() {
        if (myId !== state.downloadId) return;
        pushDialogText(t("dialog.retrying"));
      },
      validate: function(res) {
        var responseText = res.responseText;
        var gdtStart = responseText.indexOf('<div id="gdt"');
        if (gdtStart < 0) {
          console.error("[EHD] Response content is incorrect!");
          var gdtError = new Error("Response content is incorrect");
          gdtError.kind = "parse";
          throw gdtError;
        }
        var gdtEnd = responseText.indexOf('<div class="gtb"', gdtStart);
        var gdtHtml = responseText.slice(gdtStart, gdtEnd >= 0 ? gdtEnd : void 0);
        var pagesURL = gdtHtml.match(ehDownloadRegex.pagesURL);
        if (!pagesURL) {
          console.error("[EHD] Response content is incorrect!");
          var parseError = new Error("Response content is incorrect");
          parseError.kind = "parse";
          throw parseError;
        }
        if (pagesURL[0].indexOf("/mpv/") >= 0) {
          return { mpv: true, mpvURL: pagesURL[0] };
        }
        var urls = [];
        for (var i = 0; i < pagesURL.length; i++) {
          urls.push(replaceHTMLEntites(pagesURL[i].split('"')[1]));
        }
        var pagesLengthMatch = responseText.match(ehDownloadRegex.pagesLength);
        return {
          mpv: false,
          urls,
          pagesLength: pagesLengthMatch ? Number(pagesLengthMatch[1]) : null
        };
      }
    });
    return {
      promise: handle.promise.then(function(result) {
        if (myId === state.downloadId && !result.mpv) pushDialogText(t("dialog.succeed"));
        return result;
      }),
      abort: handle.abort
    };
  }
  function getAllPagesURL() {
    if (state.getAllPagesURLFin) {
      finalizePages();
      return;
    }
    state.pageURLs = [];
    var myId = state.downloadId;
    var ctx = state.currentContext;
    if (isMPVAvailable()) {
      console.log("[EHD] MPV is available, use MPV to fetch all pages");
      pushDialogText(t("dialog.mpvAvailable"));
      return getPagesURLFromMPV();
    }
    var pagesLength = 0;
    try {
      var doc = ctx.doc || document;
      pagesLength = [].reduce.call(doc.querySelectorAll(".ptt td"), function(x, y) {
        var i = Number(y.textContent);
        if (!isNaN(i)) return x > i ? x : i;
        return x;
      }, 0);
    } catch (error) {
    }
    if (!pagesLength) pagesLength = ctx.pages || 0;
    state.activity = { kind: "fetching", current: 1, total: pagesLength || 0 };
    scheduleWidgetRefresh();
    pushDialogText(t("dialog.fetchingPages", { current: 1, total: pagesLength || "?" }));
    var page0Handle = fetchGalleryPage(0);
    state.fetchPagesHandle = page0Handle;
    page0Handle.promise.then(function(firstPage) {
      if (state.fetchPagesHandle === page0Handle) state.fetchPagesHandle = null;
      if (myId !== state.downloadId) return;
      if (!state.isDownloading) return;
      if (firstPage.mpv) {
        console.log("[EHD] Page 1 URL > " + firstPage.mpvURL + " , use MPV fetch");
        pushDialogText(t("dialog.mpvLink"));
        getPagesURLFromMPV();
        return;
      }
      for (var i = 0; i < firstPage.urls.length; i++) {
        state.pageURLs.push(firstPage.urls[i]);
      }
      if (!pagesLength) pagesLength = firstPage.pagesLength || 1;
      if (pagesLength <= 1) {
        state.getAllPagesURLFin = true;
        finalizePages();
        return;
      }
      var remaining = pagesLength - 1;
      var poolHandle = fetchPagesPool(remaining, function(offset) {
        var pageIndex = offset + 1;
        if (myId === state.downloadId) {
          state.activity = { kind: "fetching", current: pageIndex + 1, total: pagesLength };
          scheduleWidgetRefresh();
          pushDialogText(t("dialog.fetchingPages", { current: pageIndex + 1, total: pagesLength }));
        }
        return fetchGalleryPage(pageIndex);
      }, { concurrency: PAGE_FETCH_CONCURRENCY });
      state.fetchPagesHandle = poolHandle;
      poolHandle.promise.then(function(pages) {
        if (state.fetchPagesHandle === poolHandle) state.fetchPagesHandle = null;
        if (myId !== state.downloadId) return;
        if (!state.isDownloading) return;
        for (var i2 = 0; i2 < pages.length; i2++) {
          if (pages[i2].mpv) {
            console.log("[EHD] Page " + (i2 + 2) + " URL > " + pages[i2].mpvURL + " , use MPV fetch");
            pushDialogText(t("dialog.mpvLink"));
            getPagesURLFromMPV();
            return;
          }
          for (var j = 0; j < pages[i2].urls.length; j++) {
            state.pageURLs.push(pages[i2].urls[j]);
          }
        }
        state.getAllPagesURLFin = true;
        finalizePages();
      }, function(error) {
        if (state.fetchPagesHandle === poolHandle) state.fetchPagesHandle = null;
        if (myId !== state.downloadId) return;
        handlePagesFetchFailure(error);
      });
    }, function(error) {
      if (state.fetchPagesHandle === page0Handle) state.fetchPagesHandle = null;
      if (myId !== state.downloadId) return;
      handlePagesFetchFailure(error);
    });
  }
  function abortAllRequests() {
    for (var i = 0; i < state.fetchThread.length; i++) {
      if (state.fetchThread[i] && typeof state.fetchThread[i].abort === "function") state.fetchThread[i].abort();
    }
    state.fetchThread = [];
    if (state.fetchPagesHandle && typeof state.fetchPagesHandle.abort === "function") state.fetchPagesHandle.abort();
    state.fetchPagesHandle = null;
  }
  function initProgressTable() {
    progressTableController.clear();
    state.pageStates = buildInitialPageStates(state.totalCount || state.pagesRange.length || state.pageURLs.length || 0);
    state.progressTable = null;
    scheduleWidgetRefresh();
  }
  function initEHDownload(pages, resolvedNames, ctx, itemId, options) {
    state.isDownloading = false;
    state.isPausing = false;
    abortAllRequests();
    resetDownloadState();
    fetchCleanups.clear();
    progressTableController.clear();
    state.currentItemId = itemId || null;
    state.currentContext = ctx;
    state.currentOptions = options;
    state.pagesRange = pages || [];
    state.dirName = resolvedNames.dirName;
    state.fileName = resolvedNames.fileName;
    state.needNumberImages = !!options.numberImages;
    state.zipLegacy = !!(state.pendingSaveHandlePromise && setting["store-in-fs"] && isFileSystemAccessSupported());
    if (zipSession) {
      zipSession.dispose();
      zipSession = null;
    }
    if (!state.zipLegacy) zipSession = createZipSession();
    state.cachedFileSize = { sizeKB: ctx.fileSizeKB, sizeMB: ctx.fileSizeMB, size: ctx.size, page: ctx.pages };
    state.pageStates = buildInitialPageStates(ctx.pages || ctx.pageList.length || 0);
    state.activity = { kind: "fetching", current: 0, total: ctx.pages || 0 };
    state.isDownloading = true;
    if (!state.emptyAudio) {
      state.emptyAudio = new Audio(emptyAudioFile);
      state.emptyAudio.loop = true;
    }
    getAllPagesURL();
    updateTotalStatus();
  }
  function getPageData(index) {
    if (!state.isDownloading || state.isPausing) return;
    var myId = state.downloadId;
    var realIndex = state.pagesRange.length ? state.pagesRange[index] : index + 1;
    var nodeList = progressTableController.getRow(index, "#" + realIndex);
    var pageStateBefore = state.pageStates[index];
    var pageName = state.imageList[index] && state.imageList[index].imageName || pageStateBefore && pageStateBefore.name || "#" + realIndex;
    if (!pageStateBefore || pageStateBefore.state === "waiting") logEvent("log.page.start", { page: realIndex, name: pageName }, "info");
    updateProgress(nodeList, { state: "downloading", status: t("progress.downloading"), progress: 0, progressText: "", class: "" });
    if (state.retryCount[index] === void 0) state.retryCount[index] = 0;
    var pageData = state.imageList[index];
    var fetchURL = replaceHTMLEntites(pageData ? pageData["pageURL"] + (pageData["nextNL"] ? (pageData["pageURL"].indexOf("?") >= 0 ? "&" : "?") + "nl=" + pageData["nextNL"] : "") : state.pageURLs[realIndex - 1]);
    var isActive2 = function() {
      return myId === state.downloadId && state.isDownloading;
    };
    var remainingRetries = Math.max(0, setting["retry-count"] - state.retryCount[index]);
    var handle = fetchPageWithRetry(fetchURL, {
      transport: transportFor(fetchURL),
      timeout: 3e4,
      maxRetries: remainingRetries,
      isActive: isActive2,
      onRetry: function() {
        if (myId !== state.downloadId) return;
        retryPageFetch(nodeList, index);
      },
      validate: function(res) {
        try {
          return parseImagePage(res.responseText, {
            isLoggedIn: readGalleryMeta().loggedIn,
            forceAsLogin: false,
            forceResized: setting["download-image"] === "resample",
            neverSendNL: false,
            prevNextNL: state.imageList[index] && state.imageList[index]["nextNL"]
          });
        } catch (error) {
          console.error("[EHD] Response content is not correct!", error);
          if (error && typeof error === "object") error.kind = "parse";
          throw error;
        }
      }
    });
    state.fetchThread[index] = handle;
    handle.promise.then(function(parsedPage) {
      if (myId !== state.downloadId) return;
      if (!isActive2()) return;
      var imageURL = parsedPage.imageURL;
      var fileName = parsedPage.fileName;
      var nextNL = parsedPage.nextNL;
      var imageNumber = formatImageNumber({
        enabled: state.needNumberImages,
        index,
        realIndex,
        pagesRangeLength: state.pagesRange.length,
        pageURLsLength: state.pageURLs.length,
        numberRealIndex: false
      });
      state.imageList[index] = new PageData(fetchURL, imageURL, fileName, nextNL, realIndex, imageNumber);
      if (state.pageStates[index]) state.pageStates[index].name = fileName;
      if (state.isPausing) {
        updateProgress(nodeList, {
          name: "#" + realIndex + ": " + fileName,
          status: t("progress.autoPaused"),
          progress: "",
          progressText: "",
          class: "ehD-pt-failed",
          state: "waiting"
        });
        state.inFlight.delete(index);
        requeuePage({ index, mode: "page" });
        updateTotalStatus();
      } else {
        fetchOriginalImage(index, nodeList);
      }
    }, function(error) {
      if (myId !== state.downloadId) return;
      if (!isActive2()) return;
      if (isAbortError(error)) return;
      logEvent("log.network", { reason: error && error.message || t("list.error.network") }, "error");
      state.failedCount++;
      state.failed.add(index);
      state.inFlight.delete(index);
      if (error && error.kind === "parse") {
        console.error("[EHD] #" + realIndex + ": Can't get request content from response content");
        markFailed(nodeList, t("progress.failed.response"), "ehD-pt-failed");
      } else {
        console.error("[EHD] #" + realIndex + ": Failed getting image URL");
        markFailed(nodeList, t("progress.failed.fetchUrl"), "ehD-pt-failed");
      }
      updateTotalStatus();
      checkFailed();
    });
    nodeList.abort.setAttribute("data-inited-abort", "1");
    nodeList.status.setAttribute("data-inited-abort", "1");
  }
  function startGalleryDownload(item, opts) {
    opts = opts || {};
    var logTitle = item ? item.title || item.gid || "" : "";
    if (opts.retryFailed) logEvent("log.gallery.retry", { title: logTitle }, "info");
    else logEvent("log.gallery.start", { title: logTitle }, "info");
    if (opts.retryFailed && state.currentItemId === item.id && state.currentContext && state.imageList && state.imageList.length && state.failed.size > 0 && (state.zipLegacy || state.savedPages.size === 0)) {
      state.isDownloading = true;
      state.isPausing = false;
      state.cancelRequested = false;
      state.activity = { kind: "downloading" };
      if (!state.zipLegacy) {
        state.results.clear();
        state.savedPages.clear();
        if (zipSession) zipSession.dispose();
        zipSession = createZipSession();
      }
      scheduler.retryFailedPages();
      updateTotalStatus(true);
      return Promise.resolve(true);
    }
    var ref = { gid: item.gid, token: item.token, url: item.url, host: item.host };
    return loadGalleryContext(ref).then(function(ctx) {
      var patch = {};
      if (ctx.title) patch.title = ctx.title;
      if (ctx.subtitle) patch.subtitle = ctx.subtitle;
      if (ctx.category) patch.category = ctx.category;
      if (ctx.uploader) patch.uploader = ctx.uploader;
      var pageTotal = Number(ctx.pages) || (ctx.pageList ? ctx.pageList.length : 0);
      if (pageTotal) {
        patch.pages = pageTotal;
        patch.totalPages = pageTotal;
      }
      if (ctx.thumb) {
        patch.thumb = ctx.thumb;
        patch.thumbSprite = ctx.thumbSprite || null;
      }
      if (ctx.fileSizeKB) patch.sizeKB = ctx.fileSizeKB;
      if (ctx.posted) patch.posted = ctx.posted;
      if (Object.keys(patch).length) downloadList.update(item.id, patch);
      var existingPages = pageListCache.get(item.id);
      var loadedPages = ctx.pageList || [];
      if (!existingPages || !existingPages.loading && !existingPages.requestId && !(existingPages.pages && existingPages.pages.length >= loadedPages.length)) {
        pageListCache.set(item.id, { loading: false, error: "", pages: loadedPages, complete: existingPages && existingPages.complete === true ? true : false });
      }
      var freshItem = downloadList.getItem(item.id) || item;
      var effective = resolveEffectiveOptions(freshItem);
      var totalPages = ctx.pages || ctx.pageList && ctx.pageList.length || freshItem.pages || 0;
      if (effective.range) {
        var parsed = parsePagesRange(effective.range, totalPages);
        if (parsed.error) {
          toast(t("alert.pagesRangeInvalid"));
          var rangeError = new Error("Invalid pages range");
          rangeError.kind = "range";
          throw rangeError;
        }
      }
      var selectedPages = resolveSelectedPages(effective, totalPages);
      if (totalPages > 0 && selectedPages.length === 0) {
        toast(t("list.split.noSelection"));
        var emptyError = new Error("No pages selected");
        emptyError.kind = "empty-selection";
        throw emptyError;
      }
      if (item && item.id) downloadList.update(item.id, { selectedPages: selectedPages.length });
      var selected = selectedPages.length === totalPages ? [] : selectedPages;
      var resolvedNames = resolveFileNames(ctx, effective);
      state.pendingSaveHandlePromise = null;
      if (setting["store-in-fs"] && isFileSystemAccessSupported()) {
        var requiredMBs = (ctx.fileSizeMB || 0) + 0.1;
        if (requiredMBs >= FS_STREAM_THRESHOLD_MB) {
          state.pendingSaveHandlePromise = pickSaveFileHandle(resolvedNames.fileName + ".zip");
        }
      }
      initEHDownload(selected, resolvedNames, ctx, item.id, effective);
      return true;
    });
  }
  var engine = {
    start: startGalleryDownload,
    pause: pauseCurrentDownload,
    resume: resumeCurrentDownload,
    cancel: cancelDownload,
    forceSave: forceSaveCurrent,
    isRunning: function() {
      return state.isDownloading && !state.isPausing;
    },
    isPaused: function() {
      return state.isPausing;
    },
    canResumeItem: function(item) {
      return !!state.isPausing && !!state.currentItemId && (!item || state.currentItemId === item.id);
    },
    getProgress: getCurrentProgress
  };
  function handleRunnerEvent(event) {
    var item = event.item;
    if (event.type === "item:progress") {
      scheduleWidgetRefresh();
      return;
    }
    if (event.type === "busy") {
      toast(t("list.busyToast"));
    } else if (event.type === "item:started") {
      toast(t(event.retry ? "list.retryToast" : "list.startedToast", { title: item ? item.title : "" }));
    } else if (event.type === "item:paused") {
      toast(t("list.pausedToast", { title: item ? item.title : "" }));
    } else if (event.type === "item:resumed") {
      toast(t(event.restarted ? "list.restartedToast" : "list.resumedToast", { title: item ? item.title : "" }));
    } else if (event.type === "item:failed" && event.reason === "cancelled") {
      toast(t("progress.cancelToast", { title: item ? item.title : "" }));
    } else if (event.type === "item:removed") {
      toast(t("list.removedToast", { title: item ? item.title : "" }));
    } else if (event.type === "queue:cleared-done") {
      toast(tp("list.clearedDoneToast", event.removed, { n: fmtNum(event.removed) }));
    } else if (event.type === "queue:cleared") {
      toast(t("list.clearedAllToast"));
    }
    refreshAll();
  }
  function addGalleryFromRef(ref, options) {
    if (!ref) return null;
    var draft = listingDraftOptions[ref.gid];
    var result = downloadList.add({
      gid: ref.gid,
      token: ref.token,
      url: ref.url,
      host: ref.host,
      title: ref.title,
      subtitle: ref.subtitle,
      category: ref.category,
      uploader: ref.uploader,
      pages: ref.pages,
      thumb: ref.thumb,
      thumbSprite: ref.thumbSprite || null,
      sizeKB: ref.sizeKB,
      posted: ref.posted,
      options: options || draft || void 0
    });
    if (!result.ok) {
      if (result.reason === "limit") toast(t("list.limitToast", { max: DOWNLOAD_LIST_MAX_ITEMS }));
      return null;
    }
    var listingKey = "listing:" + ref.gid;
    if (pageListCache.has(listingKey) && !pageListCache.has(result.item.id)) {
      pageListCache.set(result.item.id, pageListCache.get(listingKey));
    }
    if (draft) delete listingDraftOptions[ref.gid];
    return result.item;
  }
  function toggleGallery(gid) {
    var item = downloadList.findByGid(gid);
    if (item) {
      if (item.status === "downloading") {
        toast(t("list.activeCannotRemove"));
        return;
      }
      var listingKey = "listing:" + item.gid;
      if (pageListCache.has(item.id) && !pageListCache.has(listingKey)) pageListCache.set(listingKey, pageListCache.get(item.id));
      runner.removeItem(item.id);
      return;
    }
    var ref = null;
    for (var i = 0; i < listingRefs.length; i++) {
      if (listingRefs[i].gid === String(gid)) {
        ref = listingRefs[i];
        break;
      }
    }
    if (!ref) {
      var currentRef = getCurrentGalleryRef();
      if (currentRef && currentRef.gid === String(gid)) {
        var ctx = getCurrentGalleryContext();
        ref = Object.assign({}, currentRef, ctx ? {
          title: ctx.title,
          subtitle: ctx.subtitle,
          category: ctx.category,
          uploader: ctx.uploader,
          pages: ctx.pages,
          thumb: ctx.thumb,
          thumbSprite: ctx.thumbSprite || null,
          sizeKB: ctx.fileSizeKB,
          posted: ctx.posted
        } : {});
      }
    }
    if (!ref) return;
    var added = addGalleryFromRef(ref, ref.gid === (getCurrentGalleryRef() || {}).gid ? currentDraftOptions : void 0);
    if (added) toast(t("gallery.addedToast", { title: added.title }));
  }
  function addAllOnPage() {
    var added = 0;
    listingRefs.forEach(function(ref) {
      if (downloadList.findByGid(ref.gid)) return;
      if (addGalleryFromRef(ref)) added++;
    });
    if (added > 0) toast(tp("listing.addAllToast", added, { n: fmtNum(added) }));
    else toast(t("listing.addAllInlineDone"));
  }
  function findPageListLoader(key) {
    var cached = pageListCache.get(key);
    if (!cached || !cached.requestId) return null;
    var loader = pageListLoaders.get(cached.requestId);
    if (!loader || loader.isStopped()) return null;
    return loader;
  }
  function stopPageListLoader(key) {
    var cached = pageListCache.get(key);
    var requestId = cached && cached.requestId;
    if (!requestId) return;
    var loader = pageListLoaders.get(requestId);
    pageListLoaders.delete(requestId);
    if (loader) {
      try {
        loader.stop();
      } catch (e) {
      }
    }
  }
  function applyPageListLoaderState(requestId, loaderState) {
    var keys = [];
    pageListCache.keys().forEach(function(key) {
      keys.push(key);
    });
    var updated = false;
    for (var i = 0; i < keys.length; i++) {
      var current2 = pageListCache.get(keys[i]);
      if (!current2 || current2.requestId !== requestId) continue;
      pageListCache.set(keys[i], {
        loading: !!loaderState.loading,
        error: loaderState.error || "",
        pages: loaderState.pages && loaderState.pages.length ? loaderState.pages : current2.pages || [],
        complete: !!loaderState.complete,
        totalPages: Number(loaderState.totalPages) || 0,
        pageCount: Number(loaderState.pageCount) || 0,
        perPage: Number(loaderState.perPage) || 0,
        loadedThumbs: loaderState.loadedThumbs || {},
        requestId
      });
      updated = true;
    }
    return updated;
  }
  function startPageListLoader(key, ref, opts) {
    opts = opts || {};
    var requestId = ++pageListRequestSeq;
    opts.initialState = Object.assign({ requestId }, opts.initialState || {});
    pageListCache.set(key, opts.initialState);
    var loader = createPageListLoader(ref, {
      doc: opts.doc,
      location: opts.location,
      isActive: function() {
        var current2 = pageListCache.get(key);
        return !!(current2 && current2.requestId === requestId);
      },
      onUpdate: function(loaderState) {
        if (!applyPageListLoaderState(requestId, loaderState)) return;
        scheduleWidgetRefresh();
      }
    });
    pageListLoaders.set(requestId, loader);
    loader.ensure(opts.page || 1);
    loader.start();
    return loader;
  }
  function requestCurrentPages(force) {
    var ref = getCurrentGalleryRef();
    if (!ref) return;
    var key = "current:" + ref.gid;
    var cached = pageListCache.get(key);
    if (cached && cached.loading && !force) return;
    if (cached && cached.complete && !force) return;
    if (cached && cached.pages && cached.pages.length && cached.complete !== false && !force) return;
    var liveCtx = getCurrentGalleryContext();
    var basePages = liveCtx && liveCtx.pageList ? liveCtx.pageList : [];
    if (!basePages.length && !(cached && cached.pages && cached.pages.length)) {
      pageListCache.set(key, { loading: false, error: "", pages: [], complete: true });
      return;
    }
    if (!force && findPageListLoader(key)) return;
    stopPageListLoader(key);
    var livePageIndex = liveCtx ? Number(liveCtx.pageIndex) || 0 : 0;
    startPageListLoader(key, ref, {
      doc: document,
      location,
      initialState: {
        loading: true,
        error: "",
        pages: cached && cached.pages && cached.pages.length ? cached.pages : livePageIndex === 0 ? basePages : [],
        complete: false,
        totalPages: cached && cached.totalPages ? cached.totalPages : 0,
        pageCount: cached && cached.pageCount ? cached.pageCount : 0,
        perPage: cached && cached.perPage ? cached.perPage : 0,
        loadedThumbs: cached && cached.loadedThumbs ? cached.loadedThumbs : {}
      }
    });
    refreshWidget();
  }
  function requestSplitPages(itemId, opts) {
    var key = String(itemId || "");
    if (!key) return;
    var isListing = key.indexOf("listing:") === 0;
    var gid = isListing ? key.slice(8) : null;
    var item = isListing ? null : downloadList.getItem(key);
    var ref = null;
    if (isListing) {
      for (var i = 0; i < listingRefs.length; i++) {
        if (listingRefs[i].gid === gid) {
          ref = listingRefs[i];
          break;
        }
      }
      if (!ref) return;
      var queued = downloadList.findByGid(gid);
      if (queued) {
        key = queued.id;
        item = queued;
        isListing = false;
      }
    } else if (!item) return;
    var cached = pageListCache.get(key);
    if (!isListing && item && item.gid && (!cached || !(cached.pages && cached.pages.length))) {
      var listingCached = pageListCache.get("listing:" + item.gid);
      if (listingCached && listingCached.pages && listingCached.pages.length) {
        pageListCache.set(key, listingCached);
        cached = listingCached;
      }
    }
    var totalPages = item ? Number(item.totalPages || item.pages) || 0 : ref ? Number(ref.pages) || 0 : 0;
    var cachedComplete = cached && (cached.complete === true || totalPages > 0 && cached.pages && cached.pages.length >= totalPages);
    if (cached && cached.pages && cached.pages.length && cachedComplete && !(opts && opts.force)) {
      if (cached.complete !== true) pageListCache.set(key, Object.assign({}, cached, { complete: true, loading: false, error: "" }));
      return;
    }
    if (cached && cached.loading && !(opts && opts.force)) return;
    if (!(opts && opts.force) && findPageListLoader(key)) return;
    stopPageListLoader(key);
    var target = item ? { gid: item.gid, token: item.token, url: item.url, host: item.host } : { gid: ref.gid, token: ref.token, url: ref.url, host: ref.host };
    var loader = startPageListLoader(key, target, {
      initialState: {
        loading: true,
        error: "",
        pages: cached ? cached.pages : [],
        complete: false,
        totalPages: cached && cached.totalPages ? cached.totalPages : 0,
        pageCount: cached && cached.pageCount ? cached.pageCount : 0,
        perPage: cached && cached.perPage ? cached.perPage : 0,
        loadedThumbs: cached && cached.loadedThumbs ? cached.loadedThumbs : {}
      }
    });
    var requestId = pageListCache.get(key).requestId;
    refreshWidget();
    loader.start().then(function() {
      var current2 = pageListCache.get(key);
      if (!current2 || current2.requestId !== requestId) return;
      var ctx = loader.getContext();
      if (!ctx) {
        if (isListing) {
          var queuedError = downloadList.findByGid(gid);
          if (queuedError) pageListCache.set(queuedError.id, pageListCache.get(key));
        }
        refreshWidget();
        return;
      }
      var patch = {};
      if (ctx.title) patch.title = ctx.title;
      if (ctx.subtitle) patch.subtitle = ctx.subtitle;
      if (ctx.category) patch.category = ctx.category;
      if (ctx.uploader) patch.uploader = ctx.uploader;
      var pageTotal = Number(ctx.pages) || (ctx.pageList ? ctx.pageList.length : 0);
      if (pageTotal) {
        patch.pages = pageTotal;
        patch.totalPages = pageTotal;
      }
      if (ctx.thumb) {
        patch.thumb = ctx.thumb;
        patch.thumbSprite = ctx.thumbSprite || null;
      }
      if (ctx.fileSizeKB) patch.sizeKB = ctx.fileSizeKB;
      if (ctx.posted) patch.posted = ctx.posted;
      if (item) {
        if (Object.keys(patch).length) downloadList.update(item.id, patch);
      } else {
        listingDetails[gid] = Object.assign({}, listingDetails[gid] || {}, patch);
        for (var j = 0; j < listingRefs.length; j++) {
          if (listingRefs[j].gid === gid) {
            Object.assign(listingRefs[j], patch);
            break;
          }
        }
        var queuedAfter = downloadList.findByGid(gid);
        if (queuedAfter) {
          pageListCache.set(queuedAfter.id, pageListCache.get(key));
          if (Object.keys(patch).length) downloadList.update(queuedAfter.id, patch);
        }
      }
      refreshAll();
    });
  }
  function findListingRef(gid) {
    var target = String(gid);
    for (var i = 0; i < listingRefs.length; i++) {
      if (String(listingRefs[i].gid) === target) return listingRefs[i];
    }
    var currentRef = getCurrentGalleryRef();
    if (currentRef && String(currentRef.gid) === target) {
      var ctx = getCurrentGalleryContext();
      return Object.assign({}, currentRef, ctx ? {
        title: ctx.title,
        subtitle: ctx.subtitle,
        category: ctx.category,
        uploader: ctx.uploader,
        pages: ctx.pages,
        thumb: ctx.thumb,
        thumbSprite: ctx.thumbSprite || null,
        sizeKB: ctx.fileSizeKB,
        posted: ctx.posted
      } : {});
    }
    return null;
  }
  function onSplitSelectionChange(itemId, patch) {
    if (!itemId || !patch) return;
    var key = String(itemId);
    if (key.indexOf("listing:") === 0) {
      var gid = key.slice(8);
      var queued = downloadList.findByGid(gid);
      if (queued) {
        downloadList.update(queued.id, { options: patch });
        refreshAll();
        return;
      }
      var ref = findListingRef(gid);
      if (!ref) {
        listingDraftOptions[gid] = Object.assign({ range: "", excludedPages: [] }, listingDraftOptions[gid] || {}, patch);
        refreshAll();
        return;
      }
      var merged = Object.assign({ range: "", excludedPages: [] }, listingDraftOptions[gid] || {}, patch);
      var added = addGalleryFromRef(ref, merged);
      if (!added) {
        listingDraftOptions[gid] = merged;
        refreshAll();
        return;
      }
      toast(t("gallery.addedToast", { title: added.title }));
      refreshAll();
      return;
    }
    downloadList.update(key, { options: patch });
    refreshAll();
  }
  function onOptionChange(key, value) {
    var item = currentContext ? downloadList.findByGid(currentContext.gid) : null;
    if (item) {
      var patch = {};
      patch[key] = value;
      downloadList.update(item.id, { options: patch });
    } else {
      currentDraftOptions[key] = value;
      refreshAll();
    }
  }
  function handleAction(action, payload) {
    payload = payload || {};
    if (action === "clear-logs") {
      downloadLog.clear();
      refreshWidget();
      return;
    }
    var currentItem = currentContext ? downloadList.findByGid(currentContext.gid) : null;
    if (action === "collect-current") {
      if (!currentContext) return;
      if (currentItem) {
        toast(t("gallery.inListToast", { title: currentItem.title }));
        widget.setTab("list");
        return;
      }
      var ref = Object.assign({}, getCurrentGalleryRef(), {
        title: currentContext.title,
        subtitle: currentContext.subtitle,
        category: currentContext.category,
        uploader: currentContext.uploader,
        pages: currentContext.pages,
        thumb: currentContext.thumb,
        thumbSprite: currentContext.thumbSprite || null,
        sizeKB: currentContext.fileSizeKB,
        posted: currentContext.posted
      });
      var added = addGalleryFromRef(ref, currentDraftOptions);
      if (added) toast(t("gallery.addedToast", { title: added.title }));
      return;
    }
    if (action === "start-current") {
      if (!currentContext) return;
      var active = runner.getActive();
      if (active && active.gid !== currentContext.gid && active.status === "downloading") {
        toast(t("gallery.busyToast"));
        return;
      }
      var item = currentItem;
      if (!item) {
        var galleryRef = Object.assign({}, getCurrentGalleryRef(), {
          title: currentContext.title,
          subtitle: currentContext.subtitle,
          category: currentContext.category,
          uploader: currentContext.uploader,
          pages: currentContext.pages,
          thumb: currentContext.thumb,
          thumbSprite: currentContext.thumbSprite || null,
          sizeKB: currentContext.fileSizeKB,
          posted: currentContext.posted
        });
        item = addGalleryFromRef(galleryRef, currentDraftOptions);
      }
      if (!item) return;
      if (item.status === "downloading") {
        widget.setTab("current");
        return;
      }
      runner.startItem(item.id);
      widget.setTab("current");
      return;
    }
    if (action === "pause-current") {
      if (!currentItem) return;
      if (currentItem.status === "paused") runner.resumeItem(currentItem.id);
      else runner.pauseItem(currentItem.id);
      return;
    }
    if (action === "cancel-current") {
      cancelDownload();
      return;
    }
    if (action === "force-save") {
      forceSaveCurrent();
      return;
    }
    if (action === "retry-current" || action === "redownload-current") {
      if (currentItem) runner.retryItem(currentItem.id);
      return;
    }
    if (action === "abort-page") {
      var pageIndex = Number(payload.page);
      if (!Number.isNaN(pageIndex)) handleRowAbort(pageIndex, progressTableController.getCachedRow(pageIndex));
      return;
    }
    if (action === "pause-continue") {
      var actions = state.pauseActions;
      state.pauseActions = null;
      if (actions && typeof actions.onContinue === "function") actions.onContinue();
      refreshWidget();
      return;
    }
    if (action === "pause-cancel") {
      var cancelActions = state.pauseActions;
      state.pauseActions = null;
      if (cancelActions && typeof cancelActions.onCancel === "function") cancelActions.onCancel();
      refreshWidget();
      return;
    }
    if (action === "toggle-gallery") {
      toggleGallery(payload.gid);
      return;
    }
    if (action === "add-all") {
      addAllOnPage();
      return;
    }
    if (action === "start-item") {
      runner.startItem(payload.id);
      return;
    }
    if (action === "pause-item") {
      runner.pauseItem(payload.id);
      return;
    }
    if (action === "resume-item") {
      runner.resumeItem(payload.id);
      return;
    }
    if (action === "retry-item") {
      runner.retryItem(payload.id);
      return;
    }
    if (action === "remove-item") {
      var result = runner.removeItem(payload.id);
      if (result && result.reason === "active") toast(t("list.activeCannotRemove"));
      return;
    }
    if (action === "start-all") {
      runner.startAll();
      return;
    }
    if (action === "pause-all") {
      runner.pauseAll();
      return;
    }
    if (action === "resume-all") {
      runner.resumeAll();
      return;
    }
    if (action === "clear-done") {
      runner.clearDone();
      return;
    }
    if (action === "clear-all") {
      runner.clearAll();
      return;
    }
  }
  function parseStoredSetting(res) {
    var parsed = res;
    if (typeof res === "string") {
      try {
        parsed = res ? JSON.parse(res) : {};
      } catch (e) {
        parsed = {};
      }
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) parsed = {};
    return parsed;
  }
  var settingsTaskQueue = Promise.resolve();
  function enqueueSettingsTask(task) {
    var run = settingsTaskQueue.then(task, task);
    settingsTaskQueue = run.then(function() {
    }, function() {
    });
    return run;
  }
  function reloadSettingFromStorage(options) {
    options = options || {};
    return enqueueSettingsTask(function() {
      return loadSetting().then(function(res) {
        var migrated = migrateSetting(parseStoredSetting(res));
        setting = migrated.setting;
        if (widget && typeof widget.syncSettings === "function") widget.syncSettings(setting, options.keepDraft ? { keepDraft: true } : void 0);
        applySettingToUi();
        refreshAll();
        return setting;
      }, function() {
        return setting;
      });
    });
  }
  function onSaveSettings(next, changedKeys) {
    var normalizedNext = normalizeSetting(next);
    var keys = Array.isArray(changedKeys) ? changedKeys.filter(function(key) {
      return key !== "__version";
    }) : Object.keys(normalizedNext).filter(function(key) {
      return key !== "__version";
    });
    return enqueueSettingsTask(function() {
      var applyMerged = function(latestRaw) {
        var merged = normalizeSetting(parseStoredSetting(latestRaw));
        keys.forEach(function(key) {
          if (Object.prototype.hasOwnProperty.call(normalizedNext, key)) merged[key] = normalizedNext[key];
        });
        merged = normalizeSetting(merged);
        setting = merged;
        saveSetting(JSON.stringify(setting));
        if (widget && typeof widget.syncSettings === "function") widget.syncSettings(setting, { keepDraft: true });
        applySettingToUi();
        refreshAll();
      };
      return loadSetting().then(function(res) {
        applyMerged(res);
      }, function() {
        applyMerged(null);
      });
    });
  }
  function onPreviewTheme(theme) {
    applyTheme(theme, document, widget ? widget.getHost() : null);
  }
  function onPreviewLanguage(lang) {
    setLanguage(lang);
    refreshAll();
  }
  function applySettingToUi() {
    setLanguage(setting["language"]);
    applyTheme(setting["theme"], document, widget ? widget.getHost() : null);
    state.needNumberImages = !!setting["number-images"];
  }
  function viewerFullImageKey(detailKey, page) {
    return String(detailKey || "") + ":" + String(page && page.index || 0) + ":" + String(page && page.url || "");
  }
  function resetViewerImageState() {
    viewerImageGeneration++;
    if (viewerPrefetchTimer !== null) {
      clearTimeout(viewerPrefetchTimer);
      viewerPrefetchTimer = null;
    }
    viewerPrefetchKey = null;
    viewerImagePending.forEach(function(pending) {
      if (pending && pending.handle && typeof pending.handle.abort === "function") {
        try {
          pending.handle.abort();
        } catch (e) {
        }
      }
    });
    viewerImagePending.clear();
    viewerImageErrors.clear();
    viewerImageCache.clear();
  }
  function viewerFullImageErrorReason(error) {
    var kind = error && error.kind;
    if (kind === "quota") return t("viewer.full.error.quota");
    if (kind === "forbidden") return t("viewer.full.error.forbidden");
    if (kind === "timeout") return t("viewer.full.error.timeout");
    if (kind === "parse") return t("viewer.full.error.parse");
    if (kind === "http") return t("viewer.full.error.http", { status: error.status || "" });
    if (kind === "mime" || kind === "empty") return t("viewer.full.error.mime");
    if (kind === "ip-banned" || kind === "suspended" || kind === "unknown") return t("viewer.full.error.unknown");
    return t("viewer.full.error.network");
  }
  function findViewerPage(viewer, pageIndex) {
    var pages = viewer && viewer.pages && viewer.pages.pages ? viewer.pages.pages : [];
    for (var i = 0; i < pages.length; i++) {
      if (Number(pages[i].index) === Number(pageIndex)) return pages[i];
    }
    return pages[Number(pageIndex) - 1] || null;
  }
  function scheduleViewerFullImageLoad(viewer, page, key, mode) {
    if (!viewer || !page || !page.url || viewerImagePending.has(key)) return;
    var generation = viewerImageGeneration;
    var pending = { generation, handle: null, mode };
    viewerImagePending.set(key, pending);
    setTimeout(function() {
      if (generation !== viewerImageGeneration || !viewerImagePending.has(key)) return;
      var handle;
      try {
        handle = loadViewerFullImage(page, {
          transport: transportFor(page.url),
          timeout: 3e4,
          maxRetries: 1,
          mode,
          isLoggedIn: readGalleryMeta().loggedIn,
          isActive: function() {
            return generation === viewerImageGeneration;
          }
        });
      } catch (error) {
        viewerImagePending.delete(key);
        viewerImageErrors.set(key, viewerFullImageErrorReason(error));
        refreshWidget();
        return;
      }
      pending.handle = handle;
      handle.promise.then(function(entry) {
        if (generation !== viewerImageGeneration) {
          revokeViewerImageEntry(entry);
          return;
        }
        viewerImagePending.delete(key);
        viewerImageErrors.delete(key);
        viewerImageCache.set(key, entry);
        refreshWidget();
      }, function(error) {
        if (generation !== viewerImageGeneration) return;
        viewerImagePending.delete(key);
        if (isAbortError(error)) return;
        viewerImageErrors.set(key, viewerFullImageErrorReason(error));
        refreshWidget();
      });
    }, 0);
  }
  function getViewerFullImageState(viewer, page, mode) {
    mode = mode === "resample" ? "resample" : "full";
    if (!page || !page.url) return { loading: false, error: "", src: "", unavailable: true, mode, fallback: false };
    var key = viewerFullImageKey(viewer.detailKey || viewer.id, page);
    var cached = viewerImageCache.get(key);
    if (cached) return { loading: false, error: "", src: cached.src, imageURL: cached.imageURL, key, mode: cached.mode || mode, fallback: !!cached.fallback };
    if (viewerImagePending.has(key)) return { loading: true, error: "", src: "", key, mode, fallback: false };
    if (viewerImageErrors.has(key)) return { loading: false, error: viewerImageErrors.get(key), src: "", key, mode, fallback: false };
    scheduleViewerFullImageLoad(viewer, page, key, mode);
    return { loading: true, error: "", src: "", key, mode, fallback: false };
  }
  function retryViewerFullImage(pageIndex) {
    var viewer = lastViewerContext;
    if (!viewer) return;
    var index = Number(pageIndex) || 1;
    var page = findViewerPage(viewer, index);
    if (!page || !page.url) return;
    var key = viewerFullImageKey(viewer.detailKey || viewer.id, page);
    var mode = viewer.imageMode === "resample" ? "resample" : "full";
    viewerImageErrors.delete(key);
    if (viewerImagePending.has(key)) return;
    scheduleViewerFullImageLoad(viewer, page, key, mode);
    refreshWidget();
  }
  function viewerBatchSize() {
    var value = Number(setting["viewer-batch"]);
    if (!isFinite(value)) value = 5;
    return Math.max(1, Math.min(10, Math.round(value)));
  }
  function viewerPrefetchCandidates(viewer, mode) {
    if (!viewer || mode === "sprite") return [];
    var total = Math.max(Number(viewer.total) || 0, viewer.pages && viewer.pages.pages ? viewer.pages.pages.length : 0);
    if (total <= 1) return [];
    var current2 = Math.max(1, Math.min(total, Number(viewer.pageIndex) || 1));
    var batch = viewerBatchSize();
    var pages = [];
    for (var i = 1; i <= batch; i++) {
      var ahead = current2 + i;
      if (ahead <= total) pages.push(ahead);
    }
    for (var j = 1; j <= batch; j++) {
      var behind = current2 - j;
      if (behind >= 1) pages.push(behind);
    }
    return pages;
  }
  function isCurrentViewerPageKey(key) {
    if (!lastViewerContext) return false;
    var page = findViewerPage(lastViewerContext, lastViewerContext.pageIndex || 1);
    if (!page) return false;
    return viewerFullImageKey(lastViewerContext.detailKey || lastViewerContext.id, page) === key;
  }
  function scheduleViewerPrefetch(viewer, mode) {
    if (!viewer || mode === "sprite") return;
    if (viewerPrefetchTimer !== null || viewerPrefetchKey !== null) return;
    var generation = viewerImageGeneration;
    var candidates = viewerPrefetchCandidates(viewer, mode);
    var nextPage = null;
    var nextKey = "";
    for (var i = 0; i < candidates.length; i++) {
      var page = findViewerPage(viewer, candidates[i]);
      if (!page || !page.url) continue;
      var key = viewerFullImageKey(viewer.detailKey || viewer.id, page);
      if (viewerImageCache.has(key) || viewerImagePending.has(key) || viewerImageErrors.has(key)) continue;
      nextPage = page;
      nextKey = key;
      break;
    }
    if (!nextPage) return;
    viewerPrefetchTimer = setTimeout(function() {
      viewerPrefetchTimer = null;
      if (generation !== viewerImageGeneration) return;
      if (viewerImageCache.has(nextKey) || viewerImagePending.has(nextKey) || viewerImageErrors.has(nextKey)) {
        scheduleViewerPrefetch(lastViewerContext, lastViewerContext ? lastViewerContext.imageMode : mode);
        return;
      }
      startViewerPrefetch(viewer, nextPage, nextKey, mode, generation);
    }, 0);
  }
  function startViewerPrefetch(viewer, page, key, mode, generation) {
    var pending = { generation, handle: null, mode, prefetch: true };
    viewerImagePending.set(key, pending);
    viewerPrefetchKey = key;
    var handle;
    try {
      handle = loadViewerFullImage(page, {
        transport: transportFor(page.url),
        timeout: 3e4,
        maxRetries: 1,
        mode,
        isLoggedIn: readGalleryMeta().loggedIn,
        isActive: function() {
          return generation === viewerImageGeneration;
        }
      });
    } catch (error) {
      viewerImagePending.delete(key);
      viewerPrefetchKey = null;
      return;
    }
    pending.handle = handle;
    handle.promise.then(function(entry) {
      if (generation !== viewerImageGeneration) {
        revokeViewerImageEntry(entry);
        return;
      }
      viewerImagePending.delete(key);
      viewerPrefetchKey = null;
      viewerImageErrors.delete(key);
      viewerImageCache.set(key, entry);
      if (isCurrentViewerPageKey(key)) refreshWidget();
      scheduleViewerPrefetch(lastViewerContext, lastViewerContext ? lastViewerContext.imageMode : mode);
    }, function(error) {
      if (generation !== viewerImageGeneration) return;
      viewerImagePending.delete(key);
      viewerPrefetchKey = null;
      if (isAbortError(error)) return;
      if (isCurrentViewerPageKey(key)) refreshWidget();
    });
  }
  function getViewModel(ui) {
    var scenario = detectScenario();
    var gallery = scenario === "gallery" ? getCurrentGalleryContext() : null;
    var queueState = downloadList.getState();
    var queue = queueState.items;
    var activeId = queueState.activeId;
    var activeItem = activeId ? downloadList.getItem(activeId) : null;
    var currentItem = gallery ? downloadList.findByGid(gallery.gid) : null;
    var activeProgress = null;
    if (activeItem && state.currentItemId === activeItem.id && (activeItem.status === "downloading" || activeItem.status === "paused")) {
      activeProgress = getCurrentProgress();
    }
    var currentProgress = null;
    if (currentItem && state.currentItemId === currentItem.id && (currentItem.status === "downloading" || currentItem.status === "paused")) {
      currentProgress = getCurrentProgress();
    }
    var limits = getLimitsView();
    var env = getDerivedEnv();
    var options = gallery ? getCurrentOptions() : { range: "", numberImages: false, fileName: "", dirName: "" };
    var currentDerived = gallery ? derivedCache.getCurrent(gallery, options, env) : null;
    var cost = currentDerived ? currentDerived.cost : null;
    var currentPagesKey = gallery ? "current:" + gallery.gid : null;
    var currentPagesState = null;
    if (gallery) {
      var currentCached = pageListCache.get(currentPagesKey);
      if (!currentCached) {
        currentPagesState = { loading: true, error: "", pages: [] };
        setTimeout(requestCurrentPages, 0);
      } else {
        currentPagesState = currentCached;
        if (currentCached.complete === false && !currentCached.loading && !currentCached.error) setTimeout(requestCurrentPages, 0);
      }
    }
    var warnings = [];
    if (gallery) {
      if (limits.suspended) warnings.push({ tone: "danger", text: t("gallery.suspended.note") });
      if (limits.ipBanned) warnings.push({ tone: "danger", text: t("gallery.ipBanned.note") });
      var posted = gallery.posted;
      if (isInPeakHours() && !isRecentGallery2(void 0, posted)) warnings.push({ tone: "warn", text: t("gallery.peak.note") });
      if (isAncientGallery2(void 0, posted)) warnings.push({ tone: "warn", text: t("gallery.ancient.note") });
      if (gallery.isLive) {
        var torrentsNode = document.querySelector('#gd5 a[onclick*="gallerytorrents.php"]');
        var torrentsMatch = torrentsNode ? torrentsNode.textContent.match(/\d+/) : null;
        var torrentsCount = torrentsMatch ? Number(torrentsMatch[0]) : 0;
        if (torrentsCount > 0) warnings.push({ tone: "accent", text: t("gallery.torrent.note", { count: torrentsCount }) });
      }
      if (!state.isTor && !readGalleryMeta().loggedIn) warnings.push({ tone: "warn", text: t("gallery.notLoggedIn.note") });
      var galleryPages = Number(gallery.pages) || 0;
      var gallerySizeMB = Number(gallery.fileSizeMB) || galleryPages * ESTIMATED_PAGE_SIZE_MB;
      var largeGallery = gallerySizeMB >= LARGE_GALLERY_WARN_MB || galleryPages > LARGE_GALLERY_WARN_PAGES;
      if (largeGallery) {
        if (!isFileSystemAccessSupported()) {
          warnings.push({ tone: "warn", text: t("gallery.large.batchNote", { size: formatSize(gallerySizeMB), pages: fmtNum(galleryPages), limit: formatSize(getZipPartBudgetBytes() / 1048576) }) });
        } else if (gallerySizeMB >= LARGE_GALLERY_WARN_MB) {
          warnings.push({ tone: "warn", text: t("gallery.large.note", { size: formatSize(gallerySizeMB) }) });
        }
      }
      if (limits.cur !== null && limits.total !== null && cost) {
        var costValue = cost.isUsingGP ? cost.leastCost : cost.normalCost;
        var finalLimits = limits.cur + (Number(costValue) || 0);
        if (finalLimits > limits.total) {
          warnings.push({ tone: "warn", text: t("gallery.limits.note", { cur: fmtNum(limits.cur), cost: fmtNum(costValue), final: fmtNum(finalLimits), total: fmtNum(limits.total) }) });
        }
      }
    }
    var currentSelectedPages = currentDerived ? currentDerived.selectedPages : 0;
    var panelVisible = ui.open !== false;
    var listTabVisible = panelVisible && ui.tab === "list";
    var listingTabVisible = panelVisible && scenario === "listing" && ui.tab === "current";
    var queueByGid = {};
    var itemCosts = {};
    var itemSelectedPages = {};
    var itemOutputs = {};
    queue.forEach(function(item) {
      queueByGid[item.gid] = item;
    });
    if (listTabVisible) {
      queue.forEach(function(item) {
        var derived = derivedCache.getItem(item, env);
        itemCosts[item.id] = derived.cost;
        itemSelectedPages[item.id] = derived.selectedPages;
        itemOutputs[item.id] = derived.outputName;
      });
    }
    var listingCosts = {};
    var listingSelectedPages = {};
    if (listingTabVisible) {
      listingRefs.forEach(function(ref) {
        var queuedRef = queueByGid[ref.gid];
        var listingOptions = queuedRef ? queuedRef.options : listingDraftOptions[ref.gid];
        var derived = derivedCache.getListing(ref, listingOptions || {}, env);
        listingCosts[ref.gid] = derived.cost;
        listingSelectedPages[ref.gid] = derived.selectedPages;
      });
    }
    var listingAdded = 0;
    listingRefs.forEach(function(ref) {
      if (queueByGid[ref.gid]) listingAdded++;
    });
    var splitItem = null;
    var splitPages = null;
    var splitTotal = 0;
    var splitSelected = [];
    var listingDetailActive = scenario === "listing" && ui.tab !== "list" && (ui.listingSplitMode || ui.expandedListingGid);
    if (listingDetailActive) {
      var detailGid = ui.listingSplitMode ? ui.listingSplitSelectedGid : ui.expandedListingGid;
      var detailRef = null;
      for (var di = 0; di < listingRefs.length; di++) {
        if (String(listingRefs[di].gid) === String(detailGid)) {
          detailRef = listingRefs[di];
          break;
        }
      }
      if (!detailRef && ui.listingSplitMode) detailRef = listingRefs[0] || null;
      if (detailRef) {
        var detailQueueItem = downloadList.findByGid(detailRef.gid);
        var detailKey = detailQueueItem ? detailQueueItem.id : "listing:" + detailRef.gid;
        var detailOptions = detailQueueItem ? detailQueueItem.options : listingDraftOptions[detailRef.gid] || { range: "", excludedPages: [] };
        splitItem = Object.assign({}, detailRef, {
          id: detailKey,
          gid: detailRef.gid,
          token: detailRef.token,
          url: detailRef.url,
          host: detailRef.host,
          pages: detailRef.pages,
          totalPages: detailRef.pages,
          options: detailOptions,
          listing: true,
          listingGid: detailRef.gid
        });
        var detailCached = pageListCache.get(detailKey);
        splitPages = detailCached || { loading: false, error: "", pages: [] };
        var detailPageCount = splitPages.pages ? splitPages.pages.length : 0;
        splitTotal = Math.max(Number(detailRef.pages) || 0, detailPageCount);
        splitSelected = resolveSelectedPages(detailOptions, splitTotal);
        var detailDerived = detailQueueItem ? derivedCache.getItem(detailQueueItem, env) : derivedCache.getListing(detailRef, detailOptions, env);
        itemCosts[detailKey] = detailDerived.cost;
        itemOutputs[detailKey] = detailDerived.outputName;
      }
    } else if ((ui.splitMode || ui.expandedItemId) && queue.length) {
      var detailItemId = ui.splitMode ? ui.splitSelectedId : ui.expandedItemId;
      splitItem = detailItemId ? downloadList.getItem(detailItemId) : null;
      if (!splitItem && ui.splitMode) splitItem = activeItem || queue[0];
      if (splitItem) {
        var cached = pageListCache.get(splitItem.id);
        if ((!cached || !(cached.pages && cached.pages.length)) && splitItem.gid) {
          var listingCached = pageListCache.get("listing:" + splitItem.gid);
          if (listingCached && listingCached.pages && listingCached.pages.length) cached = listingCached;
        }
        splitPages = cached || { loading: false, error: "", pages: [] };
        var queuePageCount = splitPages.pages ? splitPages.pages.length : 0;
        splitTotal = Math.max(Number(splitItem.totalPages || splitItem.pages) || 0, queuePageCount);
        splitSelected = resolveSelectedPages(splitItem.options, splitTotal);
        if (!listTabVisible) {
          var splitDerived = derivedCache.getItem(splitItem, env);
          itemCosts[splitItem.id] = splitDerived.cost;
          itemOutputs[splitItem.id] = splitDerived.outputName;
        }
      }
    }
    var viewer = null;
    if (ui.viewer && ui.viewer.source) {
      var viewerSource = ui.viewer.source === "listing" ? "listing" : ui.viewer.source === "current" ? "current" : "queue";
      if (viewerSource === "current") {
        if (gallery && String(gallery.gid) === String(ui.viewer.id)) {
          var currentViewerPages = currentPagesState || { loading: false, error: "", pages: [] };
          viewer = {
            source: "current",
            id: String(gallery.gid),
            detailKey: currentPagesKey,
            gallery,
            pages: currentViewerPages,
            total: Number(gallery.pages) || (currentViewerPages.pages ? currentViewerPages.pages.length : 0),
            selected: [],
            index: 0,
            count: 1,
            prev: null,
            next: null
          };
        }
      } else {
        var viewerList = viewerSource === "listing" ? listingRefs : queue;
        var viewerIndex = -1;
        for (var vi = 0; vi < viewerList.length; vi++) {
          var viewerEntryId = viewerSource === "listing" ? String(viewerList[vi].gid) : viewerList[vi].id;
          if (viewerEntryId === String(ui.viewer.id)) {
            viewerIndex = vi;
            break;
          }
        }
        if (viewerIndex >= 0) {
          var viewerEntry = viewerList[viewerIndex];
          var viewerQueueItem = viewerSource === "listing" ? downloadList.findByGid(viewerEntry.gid) : viewerEntry;
          var viewerDetailKey = viewerSource === "listing" ? viewerQueueItem ? viewerQueueItem.id : "listing:" + viewerEntry.gid : viewerEntry.id;
          var viewerOptions = viewerSource === "listing" ? viewerQueueItem ? viewerQueueItem.options : listingDraftOptions[viewerEntry.gid] || { range: "", excludedPages: [] } : viewerEntry.options;
          var viewerCached = pageListCache.get(viewerDetailKey);
          var viewerPages = viewerCached || { loading: true, error: "", pages: [] };
          if (!viewerCached || viewerCached.complete === false && !viewerCached.loading && !viewerCached.error) {
            setTimeout(function() {
              requestSplitPages(viewerDetailKey);
            }, 0);
          }
          var viewerTotal = viewerSource === "listing" ? Number(viewerEntry.pages) || (viewerPages.pages ? viewerPages.pages.length : 0) : Number(viewerEntry.totalPages || viewerEntry.pages) || (viewerPages.pages ? viewerPages.pages.length : 0);
          var viewerGallery = viewerSource === "listing" ? Object.assign({}, viewerEntry, { id: viewerDetailKey, totalPages: viewerEntry.pages, options: viewerOptions }) : viewerEntry;
          var makeViewerTarget = function(entry) {
            if (!entry) return null;
            if (viewerSource === "listing") {
              var q = downloadList.findByGid(entry.gid);
              return { source: "listing", id: String(entry.gid), detailKey: q ? q.id : "listing:" + entry.gid, title: entry.title || "", thumb: entry.thumb || "", thumbSprite: entry.thumbSprite || null };
            }
            return { source: "queue", id: entry.id, detailKey: entry.id, title: entry.title || "", thumb: entry.thumb || "", thumbSprite: entry.thumbSprite || null };
          };
          viewer = {
            source: viewerSource,
            id: viewerSource === "listing" ? String(viewerEntry.gid) : viewerEntry.id,
            detailKey: viewerDetailKey,
            gallery: viewerGallery,
            pages: viewerPages,
            total: viewerTotal,
            selected: resolveSelectedPages(viewerOptions, viewerTotal),
            index: viewerIndex,
            count: viewerList.length,
            prev: makeViewerTarget(viewerIndex > 0 ? viewerList[viewerIndex - 1] : null),
            next: makeViewerTarget(viewerIndex < viewerList.length - 1 ? viewerList[viewerIndex + 1] : null)
          };
        }
      }
    }
    var viewerImageMode = VIEWER_IMAGE_MODES.indexOf(setting["viewer-image"]) >= 0 ? setting["viewer-image"] : "sprite";
    var nextViewerGalleryKey = viewer ? viewer.source + ":" + viewer.id : "";
    if (viewerImageMode !== viewerImageModeState || nextViewerGalleryKey !== viewerImageGalleryKey) {
      resetViewerImageState();
      viewerImageModeState = viewerImageMode;
      viewerImageGalleryKey = nextViewerGalleryKey;
    }
    if (viewer) {
      viewer.imageMode = viewerImageMode;
      var viewerPageTotal = Math.max(Number(viewer.total) || 0, viewer.pages && viewer.pages.pages ? viewer.pages.pages.length : 0);
      var viewerPageIndex = ui.viewer.page === null ? viewerPageTotal || 1 : Math.max(1, Math.min(viewerPageTotal || 1, Number(ui.viewer.page) || 1));
      viewer.pageIndex = viewerPageIndex;
      if (viewerImageMode !== "sprite") {
        var viewerPage = findViewerPage(viewer, viewerPageIndex);
        viewer.fullImage = getViewerFullImageState(viewer, viewerPage, viewerImageMode);
      } else {
        viewer.fullImage = null;
      }
      var viewerLoader = findPageListLoader(viewer.detailKey);
      if (viewerLoader) viewerLoader.ensure(viewerPageIndex);
    }
    lastViewerContext = viewer;
    if (viewer && viewerImageMode !== "sprite") scheduleViewerPrefetch(viewer, viewerImageMode);
    var currentStatusLabel = currentItem ? currentItem.status === "downloading" ? t("list.status.downloading", { percent: currentItem.progress || 0 }) : currentItem.status === "paused" ? t("list.status.paused", { percent: currentItem.progress || 0 }) : currentItem.status === "done" ? t("list.status.done") : currentItem.status === "failed" ? t("list.status.failed") : t("list.status.queued") : "";
    return {
      scenario,
      gallery,
      currentPages: currentPagesState,
      currentPageWindow: ui.currentPageWindow,
      currentItem,
      currentProgress,
      currentResult: currentItem ? {
        durationMs: currentItem.startedAt && currentItem.finishedAt ? currentItem.finishedAt - currentItem.startedAt : 0,
        failed: currentItem.failed || 0,
        done: currentItem.downloaded || 0,
        sizeMB: currentItem.sizeMB || 0,
        pages: currentItem.totalPages || currentItem.pages || 0
      } : null,
      currentStatusLabel,
      options,
      selectedPages: currentSelectedPages,
      limits,
      cost,
      isPeak: isInPeakHours(),
      warnings,
      pauseActions: state.pauseActions,
      retryCount: setting["retry-count"],
      listing: listingRefs,
      listingAdded,
      listingCosts,
      listingSelectedPages,
      queue,
      queueByGid,
      activeId,
      queuePaused: queueState.queuePaused,
      activeProgress,
      itemCosts,
      itemSelectedPages,
      itemOutputs,
      splitItem,
      splitPages,
      splitTotal,
      splitSelected,
      viewer,
      isFileSystemAccessSupported: isFileSystemAccessSupported(),
      logs: downloadLog.list(),
      launcher: launcherInfo(queueState, activeProgress)
    };
  }
  function initVisibilityListener() {
    var handler = createVisibilityHandler({
      getState: function() {
        return state;
      },
      onVisible: function() {
        loadImageLimits();
        if (downloadList) downloadList.load().then(refreshAll);
      },
      onTitleChange: function() {
      }
    });
    document.addEventListener("visibilitychange", function() {
      handler.handleVisibilityChange();
      if (!document.hidden) {
        loadImageLimits();
        if (downloadList) downloadList.load().then(refreshAll);
        reloadSettingFromStorage({ keepDraft: true });
      }
    });
    handler.handleVisibilityChange();
  }
  function initSetting() {
    return loadSetting().then(function(res) {
      var parsed;
      try {
        parsed = res ? JSON.parse(res) : {};
      } catch (e) {
        console.error("[EHD] Failed to parse setting, fallback to default.", e);
        parsed = {};
      }
      var migrated = migrateSetting(parsed);
      setting = migrated.setting;
      setLanguage(setting["language"]);
      if (localStorage.getItem("ehd-image-limits-g.e-hentai.org")) localStorage.removeItem("ehd-image-limits-g.e-hentai.org");
      if (localStorage.getItem("ehd-image-limits-r.e-hentai.org")) localStorage.removeItem("ehd-image-limits-r.e-hentai.org");
      console.log("[EHD] E-Hentai / ExHentai Ultimate Setting >", res, "-->", JSON.stringify(setting));
      if (migrated.legacy.singleThread) alert(t("alert.singleThread"));
      if (migrated.changed || migrated.versionChanged) saveSetting(JSON.stringify(setting));
      state.needNumberImages = !!setting["number-images"];
    }).catch(function(e) {
      console.error("[EHD] Failed to load setting, fallback to default.", e);
      setting = normalizeSetting({});
      setLanguage(setting["language"]);
      state.needNumberImages = !!setting["number-images"];
    });
  }
  function setupWidget() {
    widget = mountWidget({
      getSettings: function() {
        return setting;
      },
      getViewModel,
      onAction: handleAction,
      onOptionChange,
      onSaveSettings,
      onPreviewTheme,
      onPreviewLanguage,
      onSplitRequest: requestSplitPages,
      onCurrentPagesRequest: requestCurrentPages,
      onViewerFullImageRetry: retryViewerFullImage,
      onRefreshLimits: function() {
        loadImageLimits(true);
      },
      onSplitSelectionChange,
      onOpenChange: function(open) {
        if (open) {
          if (downloadList) downloadList.load().then(refreshAll);
          loadImageLimits();
          reloadSettingFromStorage({});
        }
      }
    });
    applyTheme(setting["theme"], document, widget.getHost());
  }
  function setupListing() {
    if (detectScenario() === "gallery") return;
    listingButtons = mountListingButtons({
      getRefs: getListingRefs,
      isInList: function(gid) {
        return !!downloadList.findByGid(gid);
      },
      onToggle: toggleGallery,
      onView: function(gid) {
        if (!widget) return;
        var queued = downloadList.findByGid(gid);
        var detailKey = queued ? queued.id : "listing:" + gid;
        widget.openViewer({ source: "listing", id: String(gid), page: 1, detailKey });
      },
      onAddAll: addAllOnPage,
      onMount: function() {
        refreshListingRefs();
        scheduleWidgetRefresh();
      }
    });
  }
  function setupThemeWatcher() {
    try {
      mq = window.matchMedia("(prefers-color-scheme: dark)");
    } catch (e) {
      mq = null;
    }
    if (!mq) return;
    var onMq = function() {
      if (setting.theme === "auto") {
        applyTheme("auto", document, widget ? widget.getHost() : null);
        refreshWidget();
      }
    };
    if (typeof mq.addEventListener === "function") mq.addEventListener("change", onMq);
    else if (typeof mq.addListener === "function") mq.addListener(onMq);
  }
  function initApp() {
    console.log("[EHD] UserAgent >", navigator.userAgent);
    console.log("[EHD] Script Handler >", gmInfo.scriptHandler || "Unknown");
    console.log("[EHD] Script Handler Version >", gmInfo.version || "Unknown");
    console.log("[EHD] E-Hentai / ExHentai Ultimate Version >", gmScript.version || "Unknown");
    console.log("[EHD] Current URL >", window.location.href);
    console.log("[EHD] Is Logged In >", readGalleryMeta().loggedIn);
    if (gmInfo.scriptHandler === "Tampermonkey" && compareVersions(gmInfo.version || "", "5.3.2") >= 0) {
      state.serializedRequestPatched = patchTMSerializedGMXhr();
    }
    refreshListingRefs();
    initSetting().then(function() {
      downloadList = createDownloadList({});
      return downloadList.load();
    }).then(function() {
      runner = createQueueRunner({ list: downloadList, engine });
      runner.subscribe(handleRunnerEvent);
      downloadList.subscribe(function(event) {
        if (event && event.type === "item:updated" && isProgressPatch(event.patch)) {
          scheduleWidgetRefresh();
          return;
        }
        refreshAll();
      });
      setupWidget();
      setupListing();
      setupThemeWatcher();
      initVisibilityListener();
      startLimitsPolling();
      getResolutionSetting(false);
      refreshAll();
    }).catch(function(e) {
      console.error("[EHD] Failed to initialize app.", e);
    });
  }
  window.getzip = function() {
    saveDownloaded(true);
  };
  function flushPersistence() {
    try {
      flushSetting();
    } catch (e) {
    }
    if (downloadList) {
      try {
        downloadList.flush();
      } catch (e) {
      }
    }
  }
  window.addEventListener("storage", function(event) {
    if (event && event.key === "ehd-resolution") {
      state.resolutionSettingCache = null;
    }
    if (event && event.key === "ehD-download-list" && downloadList) {
      downloadList.load().then(refreshAll);
    }
    if (event && event.key === SETTING_KEY) {
      reloadSettingFromStorage({ keepDraft: true });
    }
    refreshAll();
  });
  window.addEventListener("pagehide", function() {
    flushPersistence();
  });
  window.addEventListener("beforeunload", function(event) {
    flushPersistence();
    if (state.isDownloading || state.isPausing || state.isSaving) {
      event.returnValue = t("dialog.beforeUnload");
      return event.returnValue;
    }
    for (var i = 0; i < state.fetchThread.length; i++) {
      if (typeof state.fetchThread[i] !== "undefined" && "abort" in state.fetchThread[i]) state.fetchThread[i].abort();
    }
  });
  if (shouldMount()) {
    initApp();
  }
})();
