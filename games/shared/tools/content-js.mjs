#!/usr/bin/env node
// Writes a game's content.js (window.<NAME> = {lines, hints}) from the story team's content.json, so the game can load
// its words (lines, and each hint's character lines; the 'when' and 'picture' notes are for builders) without fetch (it also works when opened as a file). Run after content.json changes:
//   node games/shared/tools/content-js.mjs games/robot-rush ROBOT_CONTENT
import fs from 'node:fs';
const [dir, name] = process.argv.slice(2);
if (!dir || !name) { console.error('usage: content-js.mjs <game dir> <WINDOW_NAME>'); process.exit(1); }
const c = JSON.parse(fs.readFileSync(`${dir}/content.json`, 'utf8'));
const out = { lines: c.lines || {}, hints: Object.fromEntries(Object.entries(c.hints || {}).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([f]) => f !== 'when' && f !== 'picture'))])) };
fs.writeFileSync(`${dir}/content.js`, `/* Generated from content.json (story team) by games/shared/tools/content-js.mjs: do not edit by hand. */\nwindow.${name} = ${JSON.stringify(out, null, 1)};\n`);
console.log(`${dir}/content.js written (${Object.keys(out.hints).length} hints)`);
