// The visual template designer. Today it lists templates, shows their
// source and can display the plain sample letter. The canvas, element
// editing, data binding and live preview are tasks PL-1301 onwards.

import { getTemplate, listTemplates, preview, validate, type ApiError } from "./api-client.js";

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el as T;
};

const select = $<HTMLSelectElement>("template");
const source = $<HTMLPreElement>("source");
const status = $<HTMLElement>("status");
const pdf = $<HTMLIFrameElement>("pdf");
const page = $<HTMLDivElement>("page");

function say(text: string, isError = false): void {
  status.textContent = text;
  status.classList.toggle("error", isError);
}

function explain(err: ApiError): string {
  return err.task ? `${err.message}` : `${err.code}: ${err.message}`;
}

async function loadTemplate(name: string): Promise<void> {
  const r = await getTemplate(name);
  if (!r.ok) {
    say(explain(r.error), true);
    return;
  }
  source.textContent = r.value.source;
  say(`Loaded ${name}.ptl`);
}

async function init(): Promise<void> {
  const r = await listTemplates();
  if (!r.ok) {
    say(explain(r.error), true);
    return;
  }
  for (const name of r.value.templates) {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    select.append(opt);
  }
  if (r.value.templates.length > 0) await loadTemplate(r.value.templates[0]!);
}

select.addEventListener("change", () => void loadTemplate(select.value));

$("preview").addEventListener("click", async () => {
  const r = await preview(select.value);
  say(r.ok ? `Preview has ${r.value.pages} pages` : explain(r.error), !r.ok);
});

$("validate").addEventListener("click", async () => {
  const r = await validate(select.value, source.textContent ?? "");
  say(r.ok ? `${r.value.errors.length} problems` : explain(r.error), !r.ok);
});

$("sample").addEventListener("click", () => {
  pdf.src = "/api/sample/letter/0";
  pdf.hidden = false;
  page.hidden = true;
  say("Plain sample letter (first-fit, Courier, one page).");
});

for (const btn of document.querySelectorAll<HTMLButtonElement>("[data-element]")) {
  btn.addEventListener("click", () => say(`Adding a ${btn.dataset.element} is not built yet (PL-1303).`, true));
}

void init();
