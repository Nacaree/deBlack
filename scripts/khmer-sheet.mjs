// A printable page for whoever checks the Khmer: every English text beside its Khmer, with a
// box to tick. `npm run khmer-sheet > khmer-check.html`, then open or print it.
// Once the café has checked it all, set "reviewed": true in src/i18n/km.json.
import { loadStrings } from './render-page.mjs';

const { en, km, rielPerDollar } = await loadStrings();

// Words made by the scripts, not in km.json. Keep in step with TEXT in src/spin.js and the status in src/app.js.
const scriptRows = [
  ['src/spin.js', '60% off one drink', 'បញ្ចុះ 60% លើភេសជ្ជៈមួយកែវ'],
  ['src/spin.js', 'Valid today, Wed 16 Dec, until 6:30 PM', 'ប្រើបានថ្ងៃនេះ ពុធ 16 ធ្នូ រហូតដល់ម៉ោង 6:30 ល្ងាច'],
  ['src/spin.js', 'We’re closed for today. Come back tomorrow to spin.', 'យើងបិទហើយសម្រាប់ថ្ងៃនេះ។ ត្រឡប់មកបង្វិលវិញនៅថ្ងៃស្អែក។'],
  ['src/spin.js', 'AM / PM (clock)', 'ព្រឹក (before noon) / រសៀល (noon to 5 PM) / ល្ងាច (after 5 PM)'],
  ['src/app.js', '3 drinks shown (read out by screen readers after a search)', 'បង្ហាញភេសជ្ជៈ 3']
];

// The calls most worth a second opinion.
const questions = {
  'drink.passion-milk': 'Passion fruit: is ផាសិន what customers say?',
  'drink.green-lemon-honey': 'Green tea, lemon and honey: check the name customers use.',
  'drink.red-lemon-honey': 'Red tea, lemon and honey: check the name customers use.',
  'drink.fresh-passion': 'Fresh passion fruit juice: is ទឹកផាសិនស្រស់ what customers call it?',
  'drink.strawberry-smoothie': 'Do customers say ស្មូធី, or another word?',
  'drink.latte-frappe': 'Do customers say ហ្វ្រាប់ពេ for frappe?',
  'menu.viewLineup': 'Prototype switch: the two menu layouts.',
  'menu.viewGrid': 'Prototype switch: the two menu layouts.',
  'site.visit': 'Means "Visit us"; written as "location".',
  'site.address': 'Street name kept in English, as on Google Maps. Khmer spelling instead?',
  'home.hero': 'The big homepage headline.',
  'spin.hub': 'The word in the middle of the wheel. It must fit a small circle.'
};

const escape = text => String(text).replace(/&(?!amp;)/g, '&amp;').replace(/</g, '&lt;');
const row = (where, english, khmer, note = '') =>
  `<tr><td class="key">${escape(where)}</td><td>${escape(english)}</td><td lang="km">${escape(khmer)}</td><td>${escape(note)}</td><td class="box"></td></tr>`;

process.stdout.write(`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>DE BLACK Khmer text check</title>
<style>
  body { font: 14px/1.5 system-ui, "Kantumruy Pro", sans-serif; margin: 2rem; color: #111; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #bbb; padding: .4rem .6rem; vertical-align: top; text-align: left; }
  td[lang="km"] { font-size: 16px; line-height: 1.8; }
  .key { color: #777; font: 11px ui-monospace, monospace; }
  .box { width: 2rem; }
  h2 { margin-top: 2rem; }
</style>
<h1>DE BLACK Coffee website: Khmer text check</h1>
<p>Please read each Khmer line. Tick the box if it is right; if not, write the better Khmer beside it.
Notes mark the words we are least sure of. Prices on the Khmer pages also show riel at
<b>${rielPerDollar.toLocaleString('en-US')} riel to the dollar</b> ($1.50 = ${(1.5 * rielPerDollar).toLocaleString('en-US')}៛), rounded to 100 riel. Is that the rate the café uses?</p>
<table>
<tr><th>Where</th><th>English</th><th>Khmer</th><th>Note</th><th>OK</th></tr>
${Object.keys(en).map(key => row(key, en[key].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), km[key].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), questions[key])).join('\n')}
</table>
<h2>Made by the page's scripts</h2>
<table>
<tr><th>Where</th><th>English</th><th>Khmer</th><th>Note</th><th>OK</th></tr>
${scriptRows.map(([where, english, khmer]) => row(where, english, khmer)).join('\n')}
</table>
`);
