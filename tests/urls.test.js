import { expect, test } from "bun:test";
import { buildUrl, dictionaries } from "../src/dictionaries.js";

const byId = (id) => dictionaries.find((d) => d.id === id);

test("Chambers and OED keep raw + for multi-word queries", () => {
  expect(buildUrl(byId("chambers"), "mix up")).toContain("query=mix+up");
  expect(buildUrl(byId("oed"), "mix up")).toContain("q=mix+up");
});

test("Collins, Cambridge, Britannica, and Longman convert spaces to hyphens", () => {
  for (const id of ["collins", "cambridge", "britannica", "longman"]) {
    expect(buildUrl(byId(id), "mix up")).toEndWith("/mix-up");
  }
});

test("Merriam-Webster preserves %20 encoding for spaces", () => {
  expect(buildUrl(byId("merriam-webster"), "mix up")).toEndWith("/mix%20up");
});

test("Longman converts both ASCII and curly apostrophes to hyphens", () => {
  expect(buildUrl(byId("longman"), "o'clock")).toEndWith("/o-clock");
  expect(buildUrl(byId("longman"), "o’clock")).toEndWith("/o-clock");
});

test("AHD and Chambers normalize curly apostrophes to ASCII apostrophes", () => {
  expect(buildUrl(byId("american-heritage"), "o’clock")).toContain("q=o%27clock");
  expect(buildUrl(byId("chambers"), "o’clock")).toContain("query=o%27clock");
});

test("AHD converts spaces to hyphens for multi-word queries", () => {
  expect(buildUrl(byId("american-heritage"), "mix up")).toContain("q=mix-up");
});

test("normalizes en-dash (U+2013) to ASCII hyphen across dictionaries", () => {
  expect(buildUrl(byId("american-heritage"), "mix–up")).toContain("q=mix-up");
  expect(buildUrl(byId("longman"), "mix–up")).toEndWith("/mix-up");
  expect(buildUrl(byId("chambers"), "mix–up")).toContain("query=mix-up");
});
