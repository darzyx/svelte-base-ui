import { describe, expect, it } from 'vitest';
import { getNumberLocaleDetails, isNumeralChar, parseNumber } from './parse.js';

const numberFormatLocales = `
af af-NA af-ZA agq agq-CM ak ak-GH am am-ET ar ar-001 ar-AE ar-BH ar-DJ ar-DZ ar-EG ar-EH ar-ER
ar-IL ar-IQ ar-JO ar-KM ar-KW ar-LB ar-LY ar-MA ar-MR ar-OM ar-PS ar-QA ar-SA ar-SD ar-SO ar-SS
ar-SY ar-TD ar-TN ar-YE as as-IN asa asa-TZ ast ast-ES az az-Cyrl az-Cyrl-AZ az-Latn az-Latn-AZ ba
ba-RU bas bas-CM be be-BY bem bem-ZM bez bez-TZ bg bg-BG bgc bgc-IN bho bho-IN blo blo-BJ bm bm-ML
bn bn-BD bn-IN bo bo-CN bo-IN br br-FR brx brx-IN bs bs-Cyrl bs-Cyrl-BA bs-Latn bs-Latn-BA bua
bua-RU ca ca-AD ca-ES ca-FR ca-IT ccp ccp-BD ccp-IN ce ce-RU ceb ceb-PH cgg cgg-UG chr chr-US ckb
ckb-IQ ckb-IR cs cs-CZ csw csw-CA cv cv-RU cy cy-GB da da-DK da-GL dav dav-KE de de-AT de-BE de-CH
de-DE de-IT de-LI de-LU dje dje-NE doi doi-IN dsb dsb-DE dua dua-CM dyo dyo-SN dz dz-BT ebu ebu-KE
ee ee-GH ee-TG el el-CY el-GR en en-001 en-150 en-AE en-AG en-AI en-AS en-AT en-AU en-BB en-BE
en-BI en-BM en-BS en-BW en-BZ en-CA en-CC en-CH en-CK en-CM en-CX en-CY en-CZ en-DE en-DG en-DK
en-DM en-EE en-ER en-ES en-FI en-FJ en-FK en-FM en-FR en-GB en-GD en-GE en-GG en-GH en-GI en-GM
en-GS en-GU en-GY en-HK en-HU en-ID en-IE en-IL en-IM en-IN en-IO en-IT en-JE en-JM en-JP en-KE
en-KI en-KN en-KY en-LC en-LR en-LS en-LT en-LV en-MG en-MH en-MO en-MP en-MS en-MT en-MU en-MV
en-MW en-MY en-NA en-NF en-NG en-NL en-NO en-NR en-NU en-NZ en-PG en-PH en-PK en-PL en-PN en-PR
en-PT en-PW en-RO en-RW en-SB en-SC en-SD en-SE en-SG en-SH en-SI en-SK en-SL en-SS en-SX en-SZ
en-TC en-TK en-TO en-TT en-TV en-TZ en-UA en-UG en-UM en-US en-US-u-va-posix en-VC en-VG en-VI
en-VU en-WS en-ZA en-ZM en-ZW eo eo-001 es es-419 es-AR es-BO es-BR es-BZ es-CL es-CO es-CR es-CU
es-DO es-EA es-EC es-ES es-GQ es-GT es-HN es-IC es-MX es-NI es-PA es-PE es-PH es-PR es-PY es-SV
es-US es-UY es-VE et et-EE eu eu-ES ewo ewo-CM fa fa-AF fa-IR ff ff-Adlm ff-Adlm-BF ff-Adlm-CM
ff-Adlm-GH ff-Adlm-GM ff-Adlm-GN ff-Adlm-GW ff-Adlm-LR ff-Adlm-MR ff-Adlm-NE ff-Adlm-NG ff-Adlm-SL
ff-Adlm-SN ff-Latn ff-Latn-BF ff-Latn-CM ff-Latn-GH ff-Latn-GM ff-Latn-GN ff-Latn-GW ff-Latn-LR
ff-Latn-MR ff-Latn-NE ff-Latn-NG ff-Latn-SL ff-Latn-SN fi fi-FI fil fil-PH fo fo-DK fo-FO fr fr-BE
fr-BF fr-BI fr-BJ fr-BL fr-CA fr-CD fr-CF fr-CG fr-CH fr-CI fr-CM fr-DJ fr-DZ fr-FR fr-GA fr-GF
fr-GN fr-GP fr-GQ fr-HT fr-KM fr-LU fr-MA fr-MC fr-MF fr-MG fr-ML fr-MQ fr-MR fr-MU fr-NC fr-NE
fr-PF fr-PM fr-RE fr-RW fr-SC fr-SN fr-SY fr-TD fr-TG fr-TN fr-VU fr-WF fr-YT fur fur-IT fy fy-NL
ga ga-GB ga-IE gaa gaa-GH gd gd-GB gl gl-ES gsw gsw-CH gsw-FR gsw-LI gu gu-IN guz guz-KE gv gv-IM
ha ha-GH ha-NE ha-NG haw haw-US he he-IL hi hi-IN hi-Latn hi-Latn-IN hr hr-BA hr-HR hsb hsb-DE hu
hu-HU hy hy-AM ia ia-001 id id-ID ie ie-EE ig ig-NG ii ii-CN is is-IS it it-CH it-IT it-SM it-VA
ja ja-JP jgo jgo-CM jmc jmc-TZ jv jv-ID ka ka-GE kab kab-DZ kam kam-KE kde kde-TZ kea kea-CV kgp
kgp-BR khq khq-ML ki ki-KE kk kk-Arab kk-Arab-CN kk-Cyrl kk-Cyrl-KZ kk-KZ kkj kkj-CM kl kl-GL kln
kln-KE km km-KH kn kn-IN ko ko-CN ko-KP ko-KR kok kok-Deva kok-Deva-IN kok-Latn kok-Latn-IN ks
ks-Arab ks-Arab-IN ks-Deva ks-Deva-IN ksb ksb-TZ ksf ksf-CM ksh ksh-DE ku ku-Latn ku-Latn-IQ
ku-Latn-SY ku-Latn-TR ku-TR kw kw-GB kxv kxv-Deva kxv-Deva-IN kxv-Latn kxv-Latn-IN kxv-Orya
kxv-Orya-IN kxv-Telu kxv-Telu-IN ky ky-KG lag lag-TZ lb lb-LU lg lg-UG lij lij-IT lkt lkt-US lmo
lmo-IT ln ln-AO ln-CD ln-CF ln-CG lo lo-LA lrc lrc-IQ lrc-IR lt lt-LT lu lu-CD luo luo-KE luy
luy-KE lv lv-LV mai mai-IN mas mas-KE mas-TZ mer mer-KE mfe mfe-MU mg mg-MG mgh mgh-MZ mgo mgo-CM
mi mi-NZ mk mk-MK ml ml-IN mn mn-MN mni mni-Beng mni-Beng-IN mr mr-IN ms ms-BN ms-ID ms-MY ms-SG
mt mt-MT mua mua-CM my my-MM mzn mzn-IR naq naq-NA nb nb-NO nb-SJ nd nd-ZW nds nds-DE nds-NL ne
ne-IN ne-NP nl nl-AW nl-BE nl-BQ nl-CW nl-NL nl-SR nl-SX nmg nmg-CM nn nn-NO nnh nnh-CM no nqo
nqo-GN nso nso-ZA nus nus-SS nyn nyn-UG oc oc-ES oc-FR om om-ET om-KE or or-IN os os-GE os-RU pa
pa-Arab pa-Arab-PK pa-Guru pa-Guru-IN pcm pcm-NG pl pl-PL pms pms-IT prg prg-PL ps ps-AF ps-PK pt
pt-AO pt-BR pt-CH pt-CV pt-GQ pt-GW pt-LU pt-MO pt-MZ pt-PT pt-ST pt-TL qu qu-BO qu-EC qu-PE raj
raj-IN rm rm-CH rn rn-BI ro ro-MD ro-RO rof rof-TZ ru ru-BY ru-KG ru-KZ ru-MD ru-RU ru-UA rw rw-RW
rwk rwk-TZ sa sa-IN sah sah-RU saq saq-KE sat sat-Olck sat-Olck-IN sbp sbp-TZ sc sc-IT scn scn-IT
sd sd-Arab sd-Arab-PK sd-Deva sd-Deva-IN se se-FI se-NO se-SE seh seh-MZ ses ses-ML sg sg-CF shi
shi-Latn shi-Latn-MA shi-Tfng shi-Tfng-MA shn shn-MM shn-TH si si-LK sk sk-SK sl sl-SI smn smn-FI
sn sn-ZW so so-DJ so-ET so-KE so-SO sq sq-AL sq-MK sq-XK sr sr-Cyrl sr-Cyrl-BA sr-Cyrl-ME
sr-Cyrl-RS sr-Cyrl-XK sr-Latn sr-Latn-BA sr-Latn-ME sr-Latn-RS sr-Latn-XK st st-LS st-ZA su
su-Latn su-Latn-ID sv sv-AX sv-FI sv-SE sw sw-CD sw-KE sw-TZ sw-UG syr syr-IQ syr-SY szl szl-PL ta
ta-IN ta-LK ta-MY ta-SG te te-IN teo teo-KE teo-UG tg tg-TJ th th-TH ti ti-ER ti-ET tk tk-TM tn
tn-BW tn-ZA to to-TO tok tok-001 tr tr-CY tr-TR tt tt-RU twq twq-NE tyv tyv-RU tzm tzm-MA ug ug-CN
uk uk-UA ur ur-IN ur-PK uz uz-Arab uz-Arab-AF uz-Cyrl uz-Cyrl-UZ uz-Latn uz-Latn-UZ vai vai-Latn
vai-Latn-LR vai-Vaii vai-Vaii-LR vec vec-IT vi vi-VN vmw vmw-MZ vun vun-TZ wae wae-CH wo wo-SN xh
xh-ZA xnr xnr-IN xog xog-UG yav yav-CM yi yi-UA yo yo-BJ yo-NG yrl yrl-BR yrl-CO yrl-VE yue
yue-Hans yue-Hans-CN yue-Hant yue-Hant-CN yue-Hant-HK yue-Hant-MO za za-CN zgh zgh-MA zh zh-Hans
zh-Hans-CN zh-Hans-HK zh-Hans-MO zh-Hans-MY zh-Hans-SG zh-Hant zh-Hant-HK zh-Hant-MO zh-Hant-MY
zh-Hant-TW zu zu-ZA
`
  .trim()
  .split(/\s+/);

describe('NumberField parse', () => {
  describe('getNumberLocaleDetails', () => {
    it('returns the number locale details', () => {
      const details = getNumberLocaleDetails('en-US');
      expect(details.decimal).toBe('.');
      expect(details.group).toBe(',');
      expect(details.currency).toBe(undefined);
      expect(details.percentSign).toBe(undefined);
      expect(details.unit).toBe(undefined);
    });
  });

  describe('parseNumber', () => {
    it('parses a number', () => {
      const numberString = new Intl.NumberFormat().format(1234.56);
      expect(parseNumber(numberString)).toBe(1234.56);
    });

    it.each([
      { name: 'one alternate decimal', text: '1.5', value: 1.5 },
      { name: 'an ambiguous three-digit fraction', text: '1.234', value: 1.234 },
      { name: 'repeated groups', text: '1.234.567', value: 1234567 },
      { name: 'a group and native decimal', text: '1.234,5', value: 1234.5 },
      { name: 'a comma group and dot decimal', text: '1,234.56', value: 1234.56 },
      { name: 'a comma group and zero dot fraction', text: '100,000.00', value: 100000 },
      { name: 'a native decimal followed by a period', text: '12,50.', value: 12.5 },
      { name: 'a short native fraction followed by a period', text: '0,5.', value: 0.5 },
      { name: 'comma groups and dot decimal', text: '1,234,567.89', value: 1234567.89 },
    ])('reads $name with grouping disabled in de-DE', ({ text, value }) => {
      expect(parseNumber(text, 'de-DE', { useGrouping: false })).toBe(value);
    });

    describe.each([
      { name: 'currency', label: '€', format: { style: 'currency', currency: 'EUR' } },
      { name: 'unit', label: 'kg', format: { style: 'unit', unit: 'kilogram' } },
    ] as const)('with a $name label and grouping disabled in de-DE', ({ label, format }) => {
      it.each([
        { name: 'a short fraction', text: '1.5', expected: 1.5 },
        { name: 'a negative fraction', text: '-1.05', expected: -1.05 },
        { name: 'a fraction below one', text: '0.125', expected: 0.125 },
        { name: 'four fractional digits', text: '1.2345', expected: 1.2345 },
        { name: 'an ungrouped integer part', text: '1234.567', expected: 1234.567 },
        { name: 'a single thousands group', text: '12.345', expected: 12345 },
        { name: 'multiple thousands groups', text: '1.234.567', expected: 1234567 },
        { name: 'a group and native decimal', text: '12.345,67', expected: 12345.67 },
        { name: 'a comma group and dot decimal', text: '12,345.67', expected: 12345.67 },
      ])('reads $name', ({ text, expected }) => {
        expect(parseNumber(`${text} ${label}`, 'de-DE', { ...format, useGrouping: false })).toBe(
          expected,
        );
      });
    });

    it('parses percentages by default', () => {
      expect(parseNumber('12%')).toBe(0.12);
    });

    it('parses a number with Han numerals', () => {
      expect(parseNumber('一,二三四.五六')).toBe(1234.56);
    });

    it('parses percentages with Arabic numerals', () => {
      expect(parseNumber('١٢٪')).toBe(0.12);
    });

    it('parses percentages with Han numerals', () => {
      expect(parseNumber('一二%')).toBe(0.12);
    });

    it('returns null for an invalid number', () => {
      expect(parseNumber('invalid')).toBe(null);
    });

    it('handles percentages with style: "percent"', () => {
      expect(parseNumber('12%', 'en-US', { style: 'percent' })).toBe(0.12);
    });

    it('parses prefix percentages', () => {
      const format = { style: 'percent', maximumFractionDigits: 2 } as const;
      const formatted = new Intl.NumberFormat('tr-TR', format).format(0.0123);

      expect(parseNumber(formatted, 'tr-TR', format)).toBe(0.0123);
    });

    it('parses scientific notation percentages', () => {
      expect(parseNumber('1e-7%', 'en-US', { style: 'percent' })).toBe(1e-9);
    });

    it('handles percentages with style: "unit" and unit: "percent"', () => {
      expect(parseNumber('12%', 'en-US', { style: 'unit', unit: 'percent' })).toBe(12);
      expect(
        parseNumber('12%', 'en-US', { style: 'unit', unit: 'percent', unitDisplay: 'long' }),
      ).toBe(12);
    });

    it('strips an interleaved percent sign (1%2)', () => {
      expect(parseNumber('1%2', 'en-US', { style: 'percent' })).toBe(0.12);
      expect(parseNumber('1%2', 'en-US', { style: 'unit', unit: 'percent' })).toBe(12);
    });

    it('parses fullwidth digits and punctuation', () => {
      expect(parseNumber('１，２３４．５６')).toBe(1234.56);
      expect(parseNumber('１２％')).toBe(0.12);
    });

    it('parses Persian digits', () => {
      expect(parseNumber('۱۲۳۴')).toBe(1234);
      expect(parseNumber('۱۲٫۳۴')).toBe(12.34);
      expect(parseNumber('۱۲٪')).toBe(0.12);
    });

    it('parses Persian digits with Arabic thousands and decimal characters', () => {
      expect(parseNumber('۱۲٬۳۴۵٫۶۷')).toBe(12345.67);
    });

    it('parses permille values', () => {
      expect(parseNumber('12‰')).toBe(0.012);
      expect(parseNumber('12؉')).toBe(0.012);
    });

    it('strips bidi/control characters', () => {
      expect(parseNumber('1\u200E234.56')).toBe(1234.56);
      expect(parseNumber('\u200E12\u200F%')).toBe(0.12);
    });

    it('handles unicode minus and plus signs', () => {
      expect(parseNumber('−1234')).toBe(-1234);
      expect(parseNumber('1234−')).toBe(-1234);
      expect(parseNumber('＋1234')).toBe(1234);
      expect(parseNumber('1234＋')).toBe(1234);
    });

    it('parses french formatted numbers with narrow no-break space grouping', () => {
      const fr = new Intl.NumberFormat('fr-FR').format(1234.5);
      expect(parseNumber(fr, 'fr-FR')).toBe(1234.5);
      expect(parseNumber(`${fr}−`, 'fr-FR')).toBe(-1234.5);
    });

    it('parses currency when options specify currency style', () => {
      expect(parseNumber('$1,234.56', 'en-US', { style: 'currency', currency: 'USD' })).toBe(
        1234.56,
      );
    });

    it('parses scientific notation with currency codes', () => {
      const format = {
        style: 'currency',
        currency: 'EUR',
        currencyDisplay: 'code',
        notation: 'scientific',
        maximumFractionDigits: 2,
      } as const;
      const formatted = new Intl.NumberFormat('en-US', format).format(12345);

      expect(parseNumber(formatted, 'en-US', format)).toBe(12300);
    });

    it.each(['ar-EG', 'fa-IR'] as const)(
      'parses localized scientific notation for %s',
      (locale) => {
        const format = { notation: 'scientific', maximumFractionDigits: 2 } as const;
        const formatted = new Intl.NumberFormat(locale, format).format(12345);

        expect(parseNumber(formatted, locale, format)).toBe(12300);
      },
    );

    it.each(['ar-EG', 'fa-IR'] as const)(
      'parses localized percent scientific notation with a negative exponent for %s',
      (locale) => {
        const format = {
          style: 'percent',
          notation: 'scientific',
          maximumFractionDigits: 2,
        } as const;
        const value = 0.0000012345;
        const formatted = new Intl.NumberFormat(locale, format).format(value);

        expect(parseNumber(formatted, locale, format)).toBe(0.00000123);
      },
    );

    it.each(['ar-EG', 'fa-IR'] as const)(
      'parses localized tiny percent scientific notation for %s',
      (locale) => {
        const format = {
          style: 'percent',
          notation: 'scientific',
          maximumFractionDigits: 2,
        } as const;
        const value = 0.0000000000012345;
        const formatted = new Intl.NumberFormat(locale, format).format(value);

        expect(parseNumber(formatted, locale, format)).toBe(0.00000000000123);
      },
    );

    it('parses a localized exponent separator typed with ASCII digits', () => {
      const format = { notation: 'scientific' } as const;
      expect(parseNumber('1.235×10^3', 'fa-IR', format)).toBe(1235);
    });

    it('parses scientific notation permille values', () => {
      expect(parseNumber('1e-7‰', 'en-US')).toBe(1e-10);
    });

    it('parses units when options specify unit style', () => {
      expect(parseNumber('12 kg', 'en-US', { style: 'unit', unit: 'kilogram' })).toBe(12);
    });

    it('returns null for Infinity-like inputs', () => {
      expect(parseNumber('Infinity')).toBe(null);
      expect(parseNumber('-Infinity')).toBe(null);
      expect(parseNumber('∞')).toBe(null);
    });

    it('returns null when parsing overflows to Infinity', () => {
      const formatted = new Intl.NumberFormat('en-US', {
        style: 'percent',
        maximumFractionDigits: 2,
      }).format(Number.MAX_VALUE);

      expect(parseNumber(formatted, 'en-US', { style: 'percent' })).toBe(null);
    });

    it('collapses extra dots from mixed-locale inputs', () => {
      expect(parseNumber('1.234.567.89')).toBe(1234567.89);
    });

    it('parses number with mixed separators (FR)', () => {
      expect(parseNumber('1.234.567,89', 'fr-FR')).toBe(1234567.89);
    });

    it('parses number with mixed separators (US)', () => {
      expect(parseNumber('1.234.567,89', 'en-US')).toBe(1234.56789);
    });

    it('returns null for empty and whitespace-only input', () => {
      expect(parseNumber('')).toBe(null);
      expect(parseNumber('   ')).toBe(null);
    });

    it('returns null for just a sign', () => {
      expect(parseNumber('-')).toBe(null);
      expect(parseNumber('+')).toBe(null);
    });

    it('handles ASCII leading and trailing signs', () => {
      expect(parseNumber('+1234')).toBe(1234);
      expect(parseNumber('1234+')).toBe(1234);
      expect(parseNumber('-1234')).toBe(-1234);
      expect(parseNumber('1234-')).toBe(-1234);
    });

    it('supports multiple unicode minus variants', () => {
      expect(parseNumber('‒123')).toBe(-123);
      expect(parseNumber('–123')).toBe(-123);
      expect(parseNumber('—123')).toBe(-123);
      expect(parseNumber('－123')).toBe(-123);
      expect(parseNumber('﹣123')).toBe(-123);
    });

    it('supports additional unicode plus variants', () => {
      expect(parseNumber('﹢123')).toBe(123);
    });

    it('handles additional percent symbol variants', () => {
      expect(parseNumber('12％')).toBe(0.12);
      expect(parseNumber('12﹪')).toBe(0.12);
      expect(parseNumber('12٪')).toBe(0.12);
    });

    it('parses Arabic punctuation with ASCII digits', () => {
      expect(parseNumber('1٬234٫56')).toBe(1234.56);
    });

    it('removes various Unicode space groupings (fr-FR)', () => {
      expect(parseNumber('1\u202F234,56', 'fr-FR')).toBe(1234.56);
      expect(parseNumber('1\u2009234,56', 'fr-FR')).toBe(1234.56);
      expect(parseNumber('1\u2007234,56', 'fr-FR')).toBe(1234.56);
      expect(parseNumber('1\u00A0234,56', 'fr-FR')).toBe(1234.56);
    });

    it('reads a space between digits as grouping in a locale that does not group with spaces', () => {
      expect(parseNumber('1 234,56', 'de-DE')).toBe(1234.56);
      expect(parseNumber('1\u00A0234,56', 'de-DE')).toBe(1234.56);
      expect(parseNumber('1\u202F234,56', 'de-DE')).toBe(1234.56);
      expect(parseNumber('1 234.56', 'en-US')).toBe(1234.56);
      expect(parseNumber('-1 234,5', 'de-DE')).toBe(-1234.5);
    });

    it('handles Swiss grouping apostrophe', () => {
      expect(parseNumber('1’234.56', 'de-CH')).toBe(1234.56);
      expect(parseNumber("1'234.56", 'de-CH')).toBe(1234.56);
    });

    it('parses de-DE formatted numbers', () => {
      expect(parseNumber('1.234,56', 'de-DE')).toBe(1234.56);
      expect(parseNumber('1.234.567,89', 'de-DE')).toBe(1234567.89);
    });

    it('parses currency prefix/suffix across locales', () => {
      const en = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR' }).format(
        1234.56,
      );
      const fr = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(
        1234.56,
      );
      expect(parseNumber(en, 'en-US', { style: 'currency', currency: 'EUR' })).toBe(1234.56);
      expect(parseNumber(fr, 'fr-FR', { style: 'currency', currency: 'EUR' })).toBe(1234.56);
    });

    it.each([
      { name: 'pt-BR BRL', locale: 'pt-BR', format: { style: 'currency', currency: 'BRL' } },
      { name: 'pt-BR USD', locale: 'pt-BR', format: { style: 'currency', currency: 'USD' } },
      { name: 'pt-BR EUR', locale: 'pt-BR', format: { style: 'currency', currency: 'EUR' } },
      { name: 'en-US CHF', locale: 'en-US', format: { style: 'currency', currency: 'CHF' } },
      { name: 'eu-ES percent', locale: 'eu-ES', format: { style: 'percent' } },
    ] as const)('parses a prefix symbol followed by a space ($name)', ({ locale, format }) => {
      const formatter = new Intl.NumberFormat(locale, format);
      const value = format.style === 'percent' ? 0.14 : 13.5;

      expect(parseNumber(formatter.format(value), locale, format)).toBe(value);
      expect(parseNumber(formatter.format(-value), locale, format)).toBe(-value);
    });

    it('parses typed negatives with a spaced prefix symbol', () => {
      const brl = { style: 'currency', currency: 'BRL' } as const;
      expect(parseNumber('-R$ 14,00', 'pt-BR', brl)).toBe(-14);
      expect(parseNumber('-R$\u00a014,00', 'pt-BR', brl)).toBe(-14);
      expect(parseNumber('-R$ 1.234,567', 'pt-BR', brl)).toBe(-1234.567);
      expect(parseNumber('R$ 1.234,567', 'pt-BR', brl)).toBe(1234.567);
      expect(parseNumber('-US$ 13,00', 'pt-BR', { style: 'currency', currency: 'USD' })).toBe(-13);
      expect(parseNumber('-€ 13', 'pt-BR', { style: 'currency', currency: 'EUR' })).toBe(-13);
      expect(parseNumber('-CHF 13.50', 'en-US', { style: 'currency', currency: 'CHF' })).toBe(
        -13.5,
      );
      expect(parseNumber('−% 14', 'eu-ES', { style: 'percent' })).toBe(-0.14);
      expect(parseNumber('−%\u202f14', 'eu-ES', { style: 'percent' })).toBe(-0.14);
    });

    it.each([
      { name: 'pl-PL celsius', locale: 'pl-PL', unit: 'celsius' },
      { name: 'pl-PL hour', locale: 'pl-PL', unit: 'hour' },
      { name: 'pl-PL week', locale: 'pl-PL', unit: 'week' },
      { name: 'fr-FR week', locale: 'fr-FR', unit: 'week' },
      { name: 'de-CH hour', locale: 'de-CH', unit: 'hour' },
      { name: 'da-DK month', locale: 'da-DK', unit: 'month' },
      { name: 'ru-RU yard', locale: 'ru-RU', unit: 'yard' },
      { name: 'ru-RU fluid-ounce', locale: 'ru-RU', unit: 'fluid-ounce' },
      { name: 'en-US kilometer-per-hour', locale: 'en-US', unit: 'kilometer-per-hour' },
      { name: 'en-US mile-per-hour', locale: 'en-US', unit: 'mile-per-hour' },
    ] as const)('parses an abbreviated unit label ($name)', ({ locale, unit }) => {
      const format = { style: 'unit', unit } as const;
      const formatter = new Intl.NumberFormat(locale, format);

      [1, 2, 5, 21.5, -21.5, 1234.5].forEach((value) => {
        expect(parseNumber(formatter.format(value), locale, format)).toBe(value);
      });
    });

    it('parses typed values with a period in the unit label', () => {
      const celsius = { style: 'unit', unit: 'celsius' } as const;
      expect(parseNumber('21,7 st. C', 'pl-PL', celsius)).toBe(21.7);
      expect(parseNumber('-21,7 st. C', 'pl-PL', celsius)).toBe(-21.7);
      expect(parseNumber('21,7 st.', 'pl-PL', celsius)).toBe(21.7);
      expect(parseNumber('2,5 sem.', 'fr-FR', { style: 'unit', unit: 'week' })).toBe(2.5);
    });

    it.each([
      { name: 'bn-BD', locale: 'bn-BD-u-nu-beng' },
      { name: 'as-IN', locale: 'as-IN-u-nu-beng' },
      { name: 'mr-IN', locale: 'mr-IN-u-nu-deva' },
      { name: 'ne-NP', locale: 'ne-NP-u-nu-deva' },
      { name: 'my-MM', locale: 'my-MM-u-nu-mymr' },
      { name: 'dz-BT', locale: 'dz-BT-u-nu-tibt' },
      { name: 'en-US with Thai digits', locale: 'en-US-u-nu-thai' },
    ])('parses the digits of the locale numbering system ($name)', ({ locale }) => {
      const percent = { style: 'percent', maximumFractionDigits: 1 } as const;
      const currency = { style: 'currency', currency: 'USD' } as const;

      [1234.5, -1234.5, 0.07].forEach((value) => {
        expect(parseNumber(new Intl.NumberFormat(locale).format(value), locale)).toBe(value);
        expect(
          parseNumber(new Intl.NumberFormat(locale, currency).format(value), locale, currency),
        ).toBe(value);
      });
      expect(
        parseNumber(new Intl.NumberFormat(locale, percent).format(0.125), locale, percent),
      ).toBe(0.125);
    });

    it('parses ASCII digits in a locale with non-Latin digits', () => {
      expect(parseNumber('1234.5', 'bn-BD-u-nu-beng')).toBe(1234.5);
      expect(parseNumber('-12', 'mr-IN-u-nu-deva')).toBe(-12);
    });

    it('parses digits from the numberingSystem option', () => {
      const format = { numberingSystem: 'deva' } as const;
      const formatted = new Intl.NumberFormat('en-US', format).format(1234.5);

      expect(parseNumber(formatted, 'en-US', format)).toBe(1234.5);
    });

    it.each([
      { name: 'en-US USD', locale: 'en-US', currency: 'USD' },
      { name: 'fr-FR EUR', locale: 'fr-FR', currency: 'EUR' },
      { name: 'ja-JP JPY', locale: 'ja-JP', currency: 'JPY' },
      { name: 'ar USD', locale: 'ar', currency: 'USD' },
      { name: 'de-DE EUR (minus sign)', locale: 'de-DE', currency: 'EUR' },
    ])('parses accounting negatives ($name)', ({ locale, currency }) => {
      const format = { style: 'currency', currency, currencySign: 'accounting' } as const;
      const formatter = new Intl.NumberFormat(locale, format);

      expect(parseNumber(formatter.format(-13), locale, format)).toBe(-13);
      expect(parseNumber(formatter.format(13), locale, format)).toBe(13);
    });

    it('parses typed accounting negatives', () => {
      const format = { style: 'currency', currency: 'USD', currencySign: 'accounting' } as const;
      expect(parseNumber('($14.00)', 'en-US', format)).toBe(-14);
      expect(parseNumber('(14)', 'en-US', format)).toBe(-14);
      expect(parseNumber('($14.00)-', 'en-US', format)).toBe(-14);
    });

    it('reads an accounting negative without its closing parenthesis as negative', () => {
      const format = { style: 'currency', currency: 'USD', currencySign: 'accounting' } as const;
      expect(parseNumber('($14.00', 'en-US', format)).toBe(-14);
      expect(parseNumber('(14', 'en-US', format)).toBe(-14);
      expect(parseNumber('(', 'en-US', format)).toBe(null);
    });

    it('does not read parentheses as a negative without the accounting format', () => {
      expect(parseNumber('($14.00)', 'en-US', { style: 'currency', currency: 'USD' })).toBe(null);
    });

    const acre = { style: 'unit', unit: 'acre', unitDisplay: 'long' } as const;
    const gaAcre = new Intl.NumberFormat('ga', acre).format(7);

    it.skipIf(!gaAcre.includes('-'))(
      'does not read a hyphen inside a unit label as a minus sign',
      () => {
        expect(parseNumber(gaAcre, 'ga', acre)).toBe(7);
      },
    );

    const gram = { style: 'unit', unit: 'gram', unitDisplay: 'long' } as const;
    const akGram = new Intl.NumberFormat('ak', gram);

    it.skipIf(!akGram.format(1).startsWith('grame'))(
      'strips a label that contains a shorter label of the same format',
      () => {
        expect([0, 1, -1, 5].map((value) => parseNumber(akGram.format(value), 'ak', gram))).toEqual(
          [0, 1, -1, 5],
        );
      },
    );

    const siAmd = { style: 'currency', currency: 'AMD', currencyDisplay: 'name' } as const;
    const siFormatted = new Intl.NumberFormat('si', siAmd).format(12.5);

    it.skipIf(!/\p{Cf}/u.test(siFormatted))(
      'strips a label that contains a format control character',
      () => {
        expect(parseNumber(siFormatted, 'si', siAmd)).toBe(12.5);
      },
    );

    it('reads the group separator of locales that only group from six digits', () => {
      const currency = { style: 'currency', currency: 'USD' } as const;

      expect(parseNumber(new Intl.NumberFormat('ee').format(1234567.89), 'ee')).toBe(1234567.89);
      expect(
        parseNumber(new Intl.NumberFormat('ee', currency).format(1234567.89), 'ee', currency),
      ).toBe(1234567.89);
    });

    it('reads the decimal separator of the numberingSystem option', () => {
      const format = { numberingSystem: 'arab' } as const;
      const formatted = new Intl.NumberFormat('ur', format).format(1.5);

      expect(parseNumber(formatted, 'ur', format)).toBe(1.5);
      expect(parseNumber('21,7', 'de-DE', format)).toBe(21.7);
    });

    it.each([
      { name: 'de-DE', locale: 'de-DE' },
      { name: 'de-CH', locale: 'de-CH' },
    ])('reads group separators of compact values below the abbreviation ($name)', ({ locale }) => {
      const format = { notation: 'compact' } as const;
      const formatted = new Intl.NumberFormat(locale, format).format(10001);

      expect(parseNumber(formatted, locale, format)).toBe(10001);
    });

    it('reads a trailing minus after a complete label or Han numerals', () => {
      expect(parseNumber('12 kg-', 'en-US', { style: 'unit', unit: 'kilogram' })).toBe(-12);
      expect(
        parseNumber('12,00 USD-', 'de-DE', {
          style: 'currency',
          currency: 'USD',
          currencyDisplay: 'code',
        }),
      ).toBe(-12);
      expect(parseNumber('一二-', 'zh')).toBe(-12);
    });

    it('does not read the hyphen of an unfinished exponent as a minus sign', () => {
      expect(parseNumber('1.3E-', 'en-US', { notation: 'scientific' })).toBe(1.3);
    });

    it('does not read a hyphen left by a partly deleted label as a minus sign', () => {
      const format = { style: 'currency', currency: 'USD', currencyDisplay: 'name' } as const;

      expect(parseNumber('12,00 US-', 'de-DE', format)).toBe(12);
      expect(parseNumber('12,00-', 'de-DE', format)).toBe(-12);
    });

    it('keeps a dot typed before a separator or percent sign as the decimal', () => {
      expect(parseNumber('0.,25', 'en-US')).toBe(0.25);
      expect(parseNumber('$5.,00', 'en-US', { style: 'currency', currency: 'USD' })).toBe(5);
      expect(parseNumber("0.'25", 'de-CH')).toBe(0.25);
      expect(parseNumber('0.，25', 'en-US')).toBe(0.25);
      expect(parseNumber('0.٬25', 'en-US')).toBe(0.25);
      expect(parseNumber('0.%25', 'en-US', { style: 'percent' })).toBe(0.0025);
    });

    it('does not rescale a unit whose label contains a percent sign', () => {
      const format = { style: 'unit', unit: 'celsius-per-percent' } as const;
      const formatted = new Intl.NumberFormat('pl-PL', format).format(0.01);
      expect(formatted).toContain('%');

      expect(parseNumber(formatted, 'pl-PL', format)).toBe(0.01);
      const percent = { style: 'unit', unit: 'percent', unitDisplay: 'long' } as const;
      expect(parseNumber(new Intl.NumberFormat('ar-EG', percent).format(2), 'ar-EG', percent)).toBe(
        2,
      );
      expect(parseNumber('12%', 'en-US', { style: 'unit', unit: 'kilogram' })).toBe(0.12);
    });

    it('scales percent style even when a unit option is also set', () => {
      expect(parseNumber('13%', 'en-US', { style: 'percent', unit: 'percent' })).toBe(0.13);
    });

    it('keeps only the last of many dots', () => {
      expect(parseNumber(`${'.0'.repeat(40000)}.5`, 'en-US')).toBe(0.5);
    });

    it('parses units with different formats', () => {
      expect(parseNumber('12 km/h', 'en-US', { style: 'unit', unit: 'kilometer-per-hour' })).toBe(
        12,
      );
      expect(parseNumber('12 m/s', 'en-US', { style: 'unit', unit: 'meter-per-second' })).toBe(12);
    });

    it('treats bidi/format controls as ignorable in the middle of input', () => {
      expect(parseNumber('1\u202A234\u202C.56')).toBe(1234.56);
      expect(parseNumber('\u202A12\u202C%')).toBe(0.12);
    });

    it('returns null for Infinity with explicit sign and surrounding spaces', () => {
      expect(parseNumber(' +Infinity ')).toBe(null);
      expect(parseNumber(' -∞ ')).toBe(null);
      expect(parseNumber('+Infinity')).toBe(null);
    });

    it('collapses multiple consecutive dots keeping only the last as decimal', () => {
      expect(parseNumber('1..5')).toBe(1.5);
      expect(parseNumber('123..456..789.01')).toBe(123456789.01);
      expect(parseNumber('....5')).toBe(0.5);
    });

    it('maps the full Persian digit range', () => {
      expect(parseNumber('۹۸۷۶۵۴۳۲۱۰')).toBe(9876543210);
    });

    it('maps the full fullwidth digit range', () => {
      expect(parseNumber('０１２３４５６７８９')).toBe(123456789);
    });

    it('maps the full Arabic-Indic digit range', () => {
      expect(parseNumber('٩٨٧٦٥٤٣٢١٠')).toBe(9876543210);
    });

    it('maps the full Han digit range', () => {
      expect(parseNumber('九八七六五四三二一〇')).toBe(9876543210);
    });

    it('maps both Han zero forms to 0', () => {
      expect(parseNumber('零')).toBe(0);
      expect(parseNumber('〇')).toBe(0);
    });
  });

  describe('formatter round trip', () => {
    const FORMATS: Intl.NumberFormatOptions[] = [
      {},
      { maximumFractionDigits: 2 },
      { maximumFractionDigits: 0 },
      { maximumSignificantDigits: 3 },
      { useGrouping: false },
      { style: 'percent' },
      { style: 'percent', maximumFractionDigits: 1 },
      { notation: 'scientific' },
      { notation: 'engineering' },
      { notation: 'compact' },
      { signDisplay: 'exceptZero' },
      { numberingSystem: 'arab' },
      { numberingSystem: 'deva' },
      { style: 'currency', currency: 'USD' },
      { style: 'currency', currency: 'EUR' },
      { style: 'currency', currency: 'JPY' },
      { style: 'currency', currency: 'CVE' },
      { style: 'currency', currency: 'CVE', maximumFractionDigits: 0 },
      { style: 'currency', currency: 'EUR', numberingSystem: 'arab' },
      { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' },
      { style: 'currency', currency: 'BRL' },
      { style: 'currency', currency: 'CHF', currencyDisplay: 'code' },
      { style: 'currency', currency: 'USD', currencyDisplay: 'name' },
      { style: 'currency', currency: 'USD', currencySign: 'accounting' },
      { style: 'currency', currency: 'EUR', currencySign: 'accounting' },
      { style: 'unit', unit: 'kilogram' },
      { style: 'unit', unit: 'celsius' },
      { style: 'unit', unit: 'kilometer-per-hour', unitDisplay: 'long' },
      { style: 'unit', unit: 'foot', unitDisplay: 'long' },
      { style: 'unit', unit: 'day', unitDisplay: 'long' },
      { style: 'unit', unit: 'liter', unitDisplay: 'narrow' },
    ];

    const VALUES = [
      0, 1, 2, 5, 1.5, 21.7, 1234.5, 10001, 123456.7, 1234567.891, 0.05, -1, -21.7, -1234.5,
      -123456.7,
    ];

    const digitMaps = new Map<string, Map<string, string>>();

    function getDisplayedNumber(formatter: Intl.NumberFormat, value: number) {
      const parts = formatter.formatToParts(value);
      if (
        parts.some((part) => part.type === 'compact') ||
        !parts.some((part) => part.type === 'integer')
      ) {
        return undefined;
      }

      const { numberingSystem, style } = formatter.resolvedOptions();
      let digits = digitMaps.get(numberingSystem);
      if (!digits) {
        const digitFormatter = new Intl.NumberFormat('en', { numberingSystem, useGrouping: false });
        digits = new Map(
          Array.from({ length: 10 }, (_, digit) => [digitFormatter.format(digit), String(digit)]),
        );
        digitMaps.set(numberingSystem, digits);
      }

      let isNegative = false;
      let text = '';
      parts.forEach((part) => {
        if (
          part.type === 'integer' ||
          part.type === 'fraction' ||
          part.type === 'exponentInteger'
        ) {
          text += Array.from(part.value, (char) => digits!.get(char) ?? char).join('');
        } else if (part.type === 'decimal') {
          text += '.';
        } else if (part.type === 'exponentSeparator') {
          text += 'e';
        } else if (part.type === 'exponentMinusSign') {
          text += '-';
        } else if (
          part.type === 'minusSign' ||
          (part.type === 'literal' && part.value.includes('('))
        ) {
          isNegative = true;
        }
      });

      const number = Number(text) * (isNegative ? -1 : 1);
      return style === 'percent' ? Number(`${number}e-2`) : number;
    }

    const supportedLocales = Intl.NumberFormat.supportedLocalesOf(
      [
        ...numberFormatLocales,
        ...Intl.supportedValuesOf('numberingSystem').map((system) => `en-u-nu-${system}`),
        'bn-BD-u-nu-beng',
        'mr-IN-u-nu-deva',
        'th-TH-u-nu-thai',
        'my-MM-u-nu-mymr',
        'zh-CN',
        'zh-CN-u-nu-hanidec',
      ],
      {
        localeMatcher: 'lookup',
      },
    );

    const batches = Array.from({ length: Math.ceil(supportedLocales.length / 30) }, (_, index) => {
      const locales = supportedLocales.slice(index * 30, (index + 1) * 30);
      return { name: locales[0]!, locales };
    });

    it.each(batches)(
      'reads plain and currency amounts in every supported locale ($name)',
      ({ locales }) => {
        const failures: string[] = [];

        for (const locale of locales) {
          for (const currency of ['EUR', 'USD']) {
            for (const options of [
              {},
              { numberingSystem: 'arab' },
              { currencyDisplay: 'narrowSymbol' },
            ] as const) {
              const display = {
                ...options,
                style: 'currency',
                currency,
                useGrouping: false,
              } as const;
              const ordinary = new Intl.NumberFormat(locale, { useGrouping: true });
              const clipboards = [ordinary];
              if ('numberingSystem' in options) {
                clipboards.push(new Intl.NumberFormat(locale, { ...options, useGrouping: true }));
              }
              const monetary = new Intl.NumberFormat(locale, {
                ...display,
                useGrouping: true,
                minimumFractionDigits: 0,
              });

              const edited = monetary
                .formatToParts(1.5)
                .map(({ type, value }) => (type === 'decimal' ? '.' : value))
                .join('');
              const parsedEdit = parseNumber(edited, locale, display);
              if (parsedEdit !== 1.5) {
                failures.push(
                  `${locale} ${JSON.stringify(display)} ${edited}: ${parsedEdit} (expected 1.5)`,
                );
              }

              const template = monetary.formatToParts(1.5);
              for (const clipboard of clipboards) {
                for (const value of [0.67, 12345.67, -12345.67, 1234567, 1234567.89]) {
                  const text = template
                    .map((part) => {
                      if (part.type === 'integer') {
                        return clipboard.format(value);
                      }
                      return part.type === 'fraction' || part.type === 'decimal' ? '' : part.value;
                    })
                    .join('');
                  const parsed = parseNumber(text, locale, display);
                  if (parsed !== value) {
                    failures.push(
                      `${locale} ${JSON.stringify(display)} ${text}: ${parsed} (expected ${value})`,
                    );
                  }
                }
              }

              for (const clipboard of [...clipboards, monetary]) {
                for (const value of [
                  12345.67,
                  -12345.67,
                  0.67,
                  1234567,
                  ...(clipboard === monetary ? [12345] : []),
                ]) {
                  const text = clipboard.format(value);
                  const parsed = parseNumber(text, locale, display);
                  if (parsed !== value) {
                    failures.push(
                      `${locale} ${JSON.stringify(display)} ${text}: ${parsed} (expected ${value})`,
                    );
                  }
                }
              }
            }
          }
        }

        expect(failures).toEqual([]);
      },
    );

    const locales = supportedLocales.map((locale) => ({ name: locale, locale }));

    it.each(locales)(
      'reads grouped clipboard amounts across display formats ($name)',
      ({ locale }) => {
        const failures: string[] = [];

        for (const format of FORMATS) {
          const clipboards = [
            new Intl.NumberFormat(locale, { ...format, notation: 'standard', useGrouping: true }),
          ];
          if (format.style === 'currency') {
            clipboards.push(new Intl.NumberFormat(locale, { useGrouping: true }));
          }

          for (const clipboard of clipboards) {
            const values =
              format.style === 'percent'
                ? [9.99, 10, 12.34, -12.34, 123456789.125, -123456789.125]
                : [123456789.125, -123456789.125];
            for (const value of values) {
              const input = clipboard.format(value);
              const expected = getDisplayedNumber(clipboard, value);
              for (const display of [format, { ...format, useGrouping: false }]) {
                const parsed = parseNumber(input, locale, display);
                if (parsed !== expected) {
                  failures.push(
                    `${JSON.stringify(display)} ${input}: ${parsed} (expected ${expected})`,
                  );
                }
              }
            }
          }
        }

        expect(failures).toEqual([]);
      },
    );

    it.each(locales)(
      'reads back formatted values with and without a typed minus sign ($name)',
      ({ locale }) => {
        const failures: string[] = [];

        FORMATS.forEach((format) => {
          const formatter = new Intl.NumberFormat(locale, format);

          VALUES.forEach((value) => {
            const expected = getDisplayedNumber(formatter, value);
            if (expected === undefined) {
              return;
            }

            const text = formatter.format(value);
            const inputs: Array<[string, number]> = [[text, expected]];
            const hasSign = formatter.formatToParts(value).some((part) => part.type === 'plusSign');
            if (value > 0 && !hasSign) {
              inputs.push([`-${text}`, -expected], [`${text}-`, -expected]);
            }

            inputs.forEach(([input, number]) => {
              const parsed = parseNumber(input, locale, format);
              if (parsed !== number) {
                failures.push(
                  `${JSON.stringify(format)} ${JSON.stringify(input)}: ${parsed} (expected ${number})`,
                );
              }
            });
          });
        });

        expect(failures).toEqual([]);
      },
    );
  });

  describe('isNumeralChar', () => {
    it('accepts a digit from every supported numeral system', () => {
      for (const char of ['0', '9', '٠', '٩', '۰', '۹', '０', '９', '零', '〇', '九']) {
        expect(isNumeralChar(char)).toBe(true);
      }
    });

    it('rejects non-digit characters', () => {
      for (const char of ['.', ',', '-', '+', '%', '٫', 'a', ' ']) {
        expect(isNumeralChar(char)).toBe(false);
      }
    });
  });
});
