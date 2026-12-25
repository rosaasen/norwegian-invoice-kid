import {
  calculateKidMod10CheckDigit,
  calculateKidMod11CheckDigit,
  generateKidMod10,
  generateKidMod11,
  validateKid,
  generateOrgNumber,
  validateOrgNumber,
  formatOrgNumber,
  generateAccountNumber,
  validateAccountNumber,
  formatAccountNumber,
} from "./norwegian-invoice-kid.js";

const $ = (id) => document.getElementById(id);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function show(target, ok, status, value, rows) {
  target.replaceChildren();
  const box = el("div", "out " + (ok ? "ok" : "bad"));
  box.dataset.state = ok ? "ok" : "bad";
  box.append(el("div", "status", status));
  if (value !== null && value !== undefined) {
    const row = el("div", "value-row");
    const v = el("span", "value", value);
    v.dataset.role = "value";
    const copy = el("button", "copy", "Copy");
    copy.type = "button";
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(value);
        copy.textContent = "Copied";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(v);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        copy.textContent = "Selected";
      }
      setTimeout(() => { copy.textContent = "Copy"; }, 1500);
    });
    row.append(v, copy);
    box.append(row);
  }
  if (rows && rows.length) {
    const dl = el("dl", "rows");
    for (const [k, val] of rows) {
      dl.append(el("dt", "", k), el("dd", "", val));
    }
    box.append(dl);
  }
  target.append(box);
}

function yesNo(b) { return b ? "valid" : "not valid"; }

// ---------------------------------------------------------------- KID generate
const kidGenForm = $("kid-gen-form");
function kidAlgorithm() {
  return kidGenForm.querySelector('input[name="kid-alg"]:checked').value;
}
function runKidGenerate() {
  const base = $("kid-base").value;
  const alg = kidAlgorithm();
  const out = $("kid-gen-result");
  const check = alg === "mod10" ? calculateKidMod10CheckDigit(base) : calculateKidMod11CheckDigit(base);
  const kidValue = alg === "mod10" ? generateKidMod10(base) : generateKidMod11(base);
  const name = alg === "mod10" ? "MOD10" : "MOD11";
  if (kidValue === null) {
    show(out, false, "Cannot generate", null, [["Reason", "Enter 1–24 digits (spaces allowed)."]]);
    return;
  }
  const rows = [["Algorithm", name], ["Check character", check]];
  if (check === "-") rows.push(["Note", "Remainder 1: the MOD11 check character is “-”."]);
  show(out, true, "Generated KID (" + name + ")", kidValue, rows);
}
kidGenForm.addEventListener("submit", (e) => { e.preventDefault(); runKidGenerate(); });
for (const btn of document.querySelectorAll("[data-kid-base]")) {
  btn.addEventListener("click", () => {
    $("kid-base").value = btn.dataset.kidBase;
    if (btn.dataset.kidAlg) kidGenForm.querySelector('input[name="kid-alg"][value="' + btn.dataset.kidAlg + '"]').checked = true;
    runKidGenerate();
  });
}

// ---------------------------------------------------------------- KID validate
function runKidValidate() {
  const input = $("kid-input").value;
  const allowDash = $("kid-allow-dash").checked;
  const r = validateKid(input, { allowDash });
  const out = $("kid-val-result");
  if (r.normalized === null || r.normalized === "") {
    show(out, false, "No KID entered", null, []);
    return;
  }
  const norm = r.normalized;
  const rows = [
    ["Normalized", norm],
    ["Length", String(norm.length)],
    ["MOD10", yesNo(r.mod10)],
    ["MOD11", yesNo(r.mod11)],
  ];
  if (norm.length >= 2 && norm.length <= 25 && /^[0-9]+$/.test(norm.slice(0, -1))) {
    rows.push(["Expected MOD10 check digit", calculateKidMod10CheckDigit(norm.slice(0, -1))]);
    rows.push(["Expected MOD11 check character", calculateKidMod11CheckDigit(norm.slice(0, -1))]);
    rows.push(["Given check character", norm.slice(-1)]);
  }
  let status;
  if (r.mod10 && r.mod11) status = "Valid KID (MOD10 and MOD11)";
  else if (r.mod10) status = "Valid KID (MOD10)";
  else if (r.mod11) status = "Valid KID (MOD11)";
  else status = "Not a valid KID";
  show(out, r.valid, status, null, rows);
}
$("kid-val-form").addEventListener("submit", (e) => { e.preventDefault(); runKidValidate(); });
for (const btn of document.querySelectorAll("[data-kid-validate]")) {
  btn.addEventListener("click", () => { $("kid-input").value = btn.dataset.kidValidate; runKidValidate(); });
}

// ---------------------------------------------------------- Organisation number
function runOrgValidate() {
  const input = $("org-input").value;
  const out = $("org-val-result");
  const formatted = formatOrgNumber(input);
  if (formatted === null) {
    show(out, false, "Not a valid organisation number", null, [["Reason", "Enter exactly 9 digits (spaces allowed)."]]);
    return;
  }
  const ok = validateOrgNumber(input);
  show(out, ok, ok ? "Valid organisation number" : "Invalid check digit", formatted, [["Formatted", formatted]]);
}
$("org-val-form").addEventListener("submit", (e) => { e.preventDefault(); runOrgValidate(); });
for (const btn of document.querySelectorAll("[data-org-validate]")) {
  btn.addEventListener("click", () => { $("org-input").value = btn.dataset.orgValidate; runOrgValidate(); });
}

function runOrgGenerate() {
  const base = $("org-base").value;
  const out = $("org-gen-result");
  const org = generateOrgNumber(base);
  if (org === null) {
    const digits = typeof base === "string" ? base.replace(/\s+/g, "") : "";
    const reason = /^[0-9]{8}$/.test(digits)
      ? "Remainder 1: no valid check digit exists for this base."
      : "Enter exactly 8 digits (spaces allowed).";
    show(out, false, "Cannot generate", null, [["Reason", reason]]);
    return;
  }
  show(out, true, "Generated organisation number", org, [["Formatted", formatOrgNumber(org)]]);
}
$("org-gen-form").addEventListener("submit", (e) => { e.preventDefault(); runOrgGenerate(); });
for (const btn of document.querySelectorAll("[data-org-base]")) {
  btn.addEventListener("click", () => { $("org-base").value = btn.dataset.orgBase; runOrgGenerate(); });
}

// -------------------------------------------------------------- Account number
function runAccountValidate() {
  const input = $("account-input").value;
  const out = $("account-val-result");
  const formatted = formatAccountNumber(input);
  if (formatted === null) {
    show(out, false, "Not a valid account number", null, [["Reason", "Enter exactly 11 digits (dots and spaces allowed)."]]);
    return;
  }
  const ok = validateAccountNumber(input);
  show(out, ok, ok ? "Valid account number" : "Invalid check digit", formatted, [["Formatted", formatted]]);
}
$("account-val-form").addEventListener("submit", (e) => { e.preventDefault(); runAccountValidate(); });
for (const btn of document.querySelectorAll("[data-account-validate]")) {
  btn.addEventListener("click", () => { $("account-input").value = btn.dataset.accountValidate; runAccountValidate(); });
}

function runAccountGenerate() {
  const base = $("account-base").value;
  const out = $("account-gen-result");
  const acc = generateAccountNumber(base);
  if (acc === null) {
    const digits = typeof base === "string" ? base.replace(/[\s.]+/g, "") : "";
    const reason = /^[0-9]{10}$/.test(digits)
      ? "Remainder 1: no valid check digit exists for this base."
      : "Enter exactly 10 digits (dots and spaces allowed).";
    show(out, false, "Cannot generate", null, [["Reason", reason]]);
    return;
  }
  show(out, true, "Generated account number", acc, [["Formatted", formatAccountNumber(acc)]]);
}
$("account-gen-form").addEventListener("submit", (e) => { e.preventDefault(); runAccountGenerate(); });
for (const btn of document.querySelectorAll("[data-account-base]")) {
  btn.addEventListener("click", () => { $("account-base").value = btn.dataset.accountBase; runAccountGenerate(); });
}
