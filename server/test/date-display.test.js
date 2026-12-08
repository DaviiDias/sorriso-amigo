import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../../code/assets/script.js", import.meta.url), "utf8");
const start = source.indexOf("function isValidCanonicalDate");
const end = source.indexOf("function createCalendarPicker");
const context = {};
vm.runInNewContext(`${source.slice(start, end)};this.api={isValidCanonicalDate, isValidCanonicalMonth, formatDateInput, formatMonthInput, setCanonicalDate, setCanonicalMonth, getCanonicalDate, getCanonicalMonth};`, context);
const api = context.api;

const input = () => ({ dataset: {}, value: "" });

test("exibe data ISO em formato brasileiro sem inverter dia/mês", () => {
  assert.equal(api.formatDateInput("2026-12-08"), "08/12/2026");
  assert.equal(api.formatDateInput("2026-08-12"), "12/08/2026");
});
test("exibe mês ISO em formato brasileiro", () => assert.equal(api.formatMonthInput("2026-12"), "12/2026"));
test("seleção preserva canonical ISO e reabertura lê o mesmo valor", () => {
  const el = input(); api.setCanonicalDate(el, "2026-12-08");
  assert.equal(el.value, "08/12/2026"); assert.equal(api.getCanonicalDate(el), "2026-12-08");
});
test("save/load usa ISO interno, nunca o texto brasileiro", () => {
  const el = input(); api.setCanonicalDate(el, "2026-12-08");
  assert.equal(api.getCanonicalDate(el), "2026-12-08"); assert.notEqual(api.getCanonicalDate(el), el.value);
});
test("valida calendário real, bissexto e rejeita inválidas", () => {
  assert.equal(api.isValidCanonicalDate("2024-02-29"), true);
  assert.equal(api.isValidCanonicalDate("2026-02-29"), false);
  assert.equal(api.isValidCanonicalDate("2026-02-31"), false);
  assert.equal(api.isValidCanonicalDate("2026-13-01"), false);
});
test("datas locais não sofrem deslocamento de fuso e mês é canônico", () => {
  const el = input(); api.setCanonicalDate(el, "2026-12-08");
  const month = input(); api.setCanonicalMonth(month, "2026-12");
  assert.equal(el.value, "08/12/2026"); assert.equal(month.value, "12/2026");
  assert.equal(api.getCanonicalMonth(month), "2026-12");
});
