import type { WordElement } from "./document";
import { dayLabel } from "./sections";
import { itineraryTable } from "./tables";
import { wordBlock, wordIssue, type WordIssue, type WordItineraryDay, type WordListRow } from "./types";

export function wordList<K extends "incluye" | "no_incluye">(elements: WordElement[], kind: K, checkTime: () => void) {
  const rows: WordListRow<K>[] = [];
  for (const element of elements) {
    checkTime();
    const lines = Array.isArray(element)
      ? element.map((row) => row.filter(Boolean)).filter((row) => row.length === 1).map(([value]) => value)
      : [element.text];
    for (const text of lines) {
      checkTime();
      for (const line of text.split("\n")) {
        const body = line.replace(/^\s*(?:[•●▪◦*–—-]\s*|\d+[.)]\s+)/, "").trim();
        if (!body) continue;
        const previous = rows.at(-1);
        if (previous && /^nota importante\s*:\s*$/i.test(previous.body)) previous.body += " " + body;
        else rows.push({ kind, body });
      }
    }
  }
  return wordBlock(rows, rows.length > 0, []);
}

export function itineraryCandidate(elements: WordElement[], checkTime: () => void) {
  const rows = new Map<number, WordItineraryDay>();
  const duplicates = new Set<number>();
  const issues: WordIssue[] = [];
  const paragraphs: WordItineraryDay[] = [];
  let current: { day: number; title: string; paragraphs: string[] } | undefined;
  const add = (day: number, title: string, body: string) => {
    if (!Number.isInteger(day) || day < 1 || day > 366) {
      issues.push(wordIssue("invalid", "day"));
      return;
    }
    if (rows.has(day) || duplicates.has(day)) {
      if (rows.delete(day)) issues.push(wordIssue("ambiguous", "day"));
      duplicates.add(day);
      return;
    }
    if (!title) issues.push(wordIssue("missing", "title", day));
    if (!body) issues.push(wordIssue("missing", "body", day));
    if (title) rows.set(day, { day, title, body });
  };
  const finish = () => {
    if (current) paragraphs.push({ day: current.day, title: current.title, body: current.paragraphs.join("\n") });
    current = undefined;
  };
  const addParagraphs = () => {
    finish();
    paragraphs.forEach(({ day, title, body }, i) => {
      checkTime();
      if (paragraphs[i - 1]?.day === day && paragraphs[i + 1]?.day === day + 2) {
        issues.push({ ...wordIssue("day_corrected", "day", day + 1), detail: `El Word repite el día ${day}.` });
        add(day + 1, title, body);
      } else add(day, title, body);
    });
    paragraphs.length = 0;
  };
  const line = (text: string, heading: boolean) => {
    const start = dayLabel.exec(text);
    if (start) {
      finish();
      const [title, ...rest] = start[2].split("\n");
      current = { day: Number(start[1]), title: title.trim(), paragraphs: rest };
    } else if (current && !current.title && heading) {
      current.title = text;
    } else if (current) {
      current.paragraphs.push(text);
    }
  };
  for (const element of elements) {
    checkTime();
    if (!Array.isArray(element)) line(element.text, element.heading);
    else {
      addParagraphs();
      for (const { fields } of itineraryTable(element, checkTime)) {
        const day = dayLabel.exec(fields.day)?.[1] ?? fields.day;
        add(/^\d{1,3}$/.test(day) ? Number(day) : NaN, fields.title, fields.body);
      }
    }
  }
  addParagraphs();
  const data = [...rows.values()].sort((a, b) => a.day - b.day);
  return wordBlock(data, data.length > 0, issues);
}
