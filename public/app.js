(() => {
  const ALGS = {
    HS256: { type: "hmac", hash: "SHA-256" },
    HS384: { type: "hmac", hash: "SHA-384" },
    HS512: { type: "hmac", hash: "SHA-512" },
    RS256: { type: "rsa", name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    RS384: { type: "rsa", name: "RSASSA-PKCS1-v1_5", hash: "SHA-384" },
    RS512: { type: "rsa", name: "RSASSA-PKCS1-v1_5", hash: "SHA-512" },
    PS256: { type: "pss", name: "RSA-PSS", hash: "SHA-256", salt: 32 },
    PS384: { type: "pss", name: "RSA-PSS", hash: "SHA-384", salt: 48 },
    PS512: { type: "pss", name: "RSA-PSS", hash: "SHA-512", salt: 64 },
    ES256: { type: "ec", name: "ECDSA", curve: "P-256", hash: "SHA-256" },
    ES384: { type: "ec", name: "ECDSA", curve: "P-384", hash: "SHA-384" },
    ES512: { type: "ec", name: "ECDSA", curve: "P-521", hash: "SHA-512" }
  };

  const SVG_NS = "http://www.w3.org/2000/svg";
  const ICONS = {
    valid: [
      ["path", { d: "M12 3.5 5 6v5.5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6z" }],
      ["path", { d: "m9 12 2 2 4-4" }]
    ],
    invalid: [
      ["path", { d: "M12 3.5 5 6v5.5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6z" }],
      ["path", { d: "m9.5 9.5 5 5M14.5 9.5l-5 5" }]
    ],
    warn: [
      ["path", { d: "M12 3.5 5 6v5.5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6z" }],
      ["path", { d: "M12 8.5v4.2M12 16h.01" }]
    ],
    idle: [
      ["path", { d: "M12 3.5 5 6v5.5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6z" }]
    ],
    clock: [
      ["circle", { cx: "12", cy: "12", r: "9" }],
      ["path", { d: "M12 7v5l3 2" }]
    ],
    calendar: [
      ["rect", { x: "3", y: "4.5", width: "18", height: "16.5", rx: "2" }],
      ["path", { d: "M16 2.5v4M8 2.5v4M3 10h18" }]
    ]
  };

  const makeSvg = name => {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "ico line");
    svg.setAttribute("aria-hidden", "true");
    for (const [tag, attrs] of ICONS[name] || ICONS.idle) {
      const node = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      svg.appendChild(node);
    }
    return svg;
  };

  const $ = id => document.getElementById(id);
  const el = {
    alg: $("alg"),
    status: $("status"),
    tokenInput: $("token-input"),
    tokenView: $("token-view"),
    tokenMeta: $("token-meta"),
    decodeError: $("decode-error"),
    headerInput: $("header-input"),
    payloadInput: $("payload-input"),
    payloadExpand: $("payload-expand"),
    payloadModal: $("payload-modal"),
    payloadModalInput: $("payload-modal-input"),
    payloadModalError: $("payload-modal-error"),
    payloadFormat: $("payload-format"),
    payloadSave: $("payload-save"),
    payloadMinimize: $("payload-minimize"),
    claimsBar: $("claims-bar"),
    sigAlgTag: $("sig-alg-tag"),
    hmacBox: $("hmac-box"),
    asymBox: $("asym-box"),
    secretInput: $("secret-input"),
    secretToggle: $("secret-toggle"),
    secretB64: $("secret-b64"),
    pubKey: $("pub-key"),
    privKey: $("priv-key"),
    asymHint: $("asym-hint"),
    btnGenKeys: $("btn-gen-keys"),
    btnSample: $("btn-sample"),
    btnClear: $("btn-clear"),
    copyToken: $("copy-token"),
    copyHeader: $("copy-header"),
    copyPayload: $("copy-payload"),
    themeToggle: $("theme-toggle"),
    notice: $("local-notice"),
    noticeOpen: $("notice-open"),
    noticeClose: $("notice-close"),
    noticeX: $("notice-x"),
    year: $("year")
  };

  const enc = new TextEncoder();
  const dec = new TextDecoder("utf-8", { fatal: true });
  let seq = 0;
  let lastSource = "decoded";
  let autoKeys = true;
  let activeKeyFamily = "";

  const b64uEncodeBytes = bytes => {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  };

  const b64uDecodeBytes = str => {
    if (!/^[A-Za-z0-9\-_]*$/.test(str)) throw new Error("Invalid Base64URL character");
    const pad = (4 - (str.length % 4)) % 4;
    const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(pad);
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  };

  const b64EncodeStandard = bytes => {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  };

  const parsePem = (pem, label) => {
    const clean = pem
      .replace(new RegExp(`-----BEGIN ${label}-----`, "g"), "")
      .replace(new RegExp(`-----END ${label}-----`, "g"), "")
      .replace(/\s+/g, "");
    if (!clean) return null;
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  };

  const formatPem = (der, label) => {
    const b64 = b64EncodeStandard(new Uint8Array(der));
    const lines = b64.match(/.{1,64}/g) || [];
    return `-----BEGIN ${label}-----\n${lines.join("\n")}\n-----END ${label}-----`;
  };

  const setStatus = (state, text) => {
    el.status.dataset.state = state;
    el.status.setAttribute("aria-label", text);
    el.status.dataset.tip = text;
    el.status.replaceChildren(makeSvg(state));
  };

  const renderTokenHighlight = raw => {
    const frag = document.createDocumentFragment();
    if (!raw) {
      el.tokenView.replaceChildren(frag);
      el.tokenMeta.textContent = "0 B";
      return;
    }
    const parts = raw.split(".");
    const classes = ["jwt-h", "jwt-p", "jwt-s"];
    parts.forEach((part, idx) => {
      if (idx > 0) {
        const dot = document.createElement("span");
        dot.className = "jwt-dot";
        dot.textContent = ".";
        frag.appendChild(dot);
      }
      const span = document.createElement("span");
      span.className = classes[idx] || "jwt-s";
      span.textContent = part;
      frag.appendChild(span);
    });
    if (raw.endsWith("\n")) frag.appendChild(document.createTextNode(" "));
    el.tokenView.replaceChildren(frag);
    el.tokenMeta.textContent = `${enc.encode(raw).length} B`;
  };

  const syncScroll = () => {
    el.tokenView.scrollTop = el.tokenInput.scrollTop;
    el.tokenView.scrollLeft = el.tokenInput.scrollLeft;
  };

  const makeClaimBadge = (iconName, variant, tip) => {
    const badge = document.createElement("span");
    badge.className = variant ? `claim-ico ${variant}` : "claim-ico";
    badge.setAttribute("aria-label", tip);
    badge.dataset.tip = tip;
    badge.tabIndex = 0;
    badge.appendChild(makeSvg(iconName));
    return badge;
  };

  const renderClaims = payload => {
    const frag = document.createDocumentFragment();
    if (payload && typeof payload === "object" && !Array.isArray(payload)) {
      const now = Math.floor(Date.now() / 1000);
      if (typeof payload.exp === "number" && Number.isFinite(payload.exp)) {
        const expired = now >= payload.exp;
        const when = new Date(payload.exp * 1000).toLocaleString();
        const tip = expired ? `exp: expired (${when})` : `exp: valid (${when})`;
        frag.appendChild(makeClaimBadge("clock", expired ? "expired" : "ok", tip));
      }
      if (typeof payload.nbf === "number" && Number.isFinite(payload.nbf) && now < payload.nbf) {
        const when = new Date(payload.nbf * 1000).toLocaleString();
        frag.appendChild(makeClaimBadge("clock", "warn", `nbf: active ${when}`));
      }
      if (typeof payload.iat === "number" && Number.isFinite(payload.iat)) {
        const when = new Date(payload.iat * 1000).toLocaleString();
        frag.appendChild(makeClaimBadge("calendar", "", `iat: ${when}`));
      }
    }
    el.claimsBar.replaceChildren(frag);
  };

  const algFamily = alg => {
    const spec = ALGS[alg];
    if (!spec) return "";
    return spec.type === "ec" ? spec.curve : spec.type;
  };

  const updateSigUI = alg => {
    const spec = ALGS[alg];
    el.sigAlgTag.textContent = alg || "NONE";
    const isHmac = !spec || spec.type === "hmac";
    el.hmacBox.hidden = !isHmac;
    el.asymBox.hidden = isHmac;
  };

  const isSecretB64 = () => el.secretB64.getAttribute("aria-pressed") === "true";

  const getSecretBytes = () => {
    const val = el.secretInput.value;
    if (!val) return new Uint8Array(0);
    if (!isSecretB64()) return enc.encode(val);
    const cleaned = val.trim().replace(/-/g, "+").replace(/_/g, "/");
    const pad = (4 - (cleaned.length % 4)) % 4;
    const bin = atob(cleaned + "=".repeat(pad));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  };

  const importHmacKey = async (hash, usage) => {
    const bytes = getSecretBytes();
    if (!bytes.length) return null;
    return crypto.subtle.importKey("raw", bytes, { name: "HMAC", hash }, false, [usage]);
  };

  const importAsymKey = async (alg, pem, isPrivate) => {
    const spec = ALGS[alg];
    const der = parsePem(pem, isPrivate ? "PRIVATE KEY" : "PUBLIC KEY");
    if (!der) return null;
    const algo = spec.type === "ec"
      ? { name: "ECDSA", namedCurve: spec.curve }
      : { name: spec.name, hash: spec.hash };
    return crypto.subtle.importKey(
      isPrivate ? "pkcs8" : "spki",
      der,
      algo,
      false,
      [isPrivate ? "sign" : "verify"]
    );
  };

  const signData = async (alg, signingInput) => {
    const spec = ALGS[alg];
    if (!spec) return { ok: false, reason: `Unsupported algorithm: ${alg}` };
    const data = enc.encode(signingInput);
    if (spec.type === "hmac") {
      let key;
      try {
        key = await importHmacKey(spec.hash, "sign");
      } catch {
        return { ok: false, reason: "Invalid Base64 secret" };
      }
      if (!key) return { ok: false, reason: "Enter secret to sign" };
      const sig = await crypto.subtle.sign("HMAC", key, data);
      return { ok: true, sig: b64uEncodeBytes(new Uint8Array(sig)) };
    }
    let key;
    try {
      key = await importAsymKey(alg, el.privKey.value, true);
    } catch {
      return { ok: false, reason: "Invalid PKCS#8 private key" };
    }
    if (!key) return { ok: false, reason: "Private key required to sign" };
    const params = spec.type === "pss"
      ? { name: "RSA-PSS", saltLength: spec.salt }
      : spec.type === "ec"
        ? { name: "ECDSA", hash: spec.hash }
        : { name: "RSASSA-PKCS1-v1_5" };
    const sig = await crypto.subtle.sign(params, key, data);
    return { ok: true, sig: b64uEncodeBytes(new Uint8Array(sig)) };
  };

  const verifyData = async (alg, signingInput, sigB64u) => {
    if (alg === "none") return { state: "warn", text: "Unsigned (alg: none)" };
    const spec = ALGS[alg];
    if (!spec) return { state: "warn", text: `Unsupported alg: ${alg}` };
    let sigBytes;
    try {
      sigBytes = b64uDecodeBytes(sigB64u);
    } catch {
      return { state: "invalid", text: "Invalid signature encoding" };
    }
    const data = enc.encode(signingInput);
    if (spec.type === "hmac") {
      let key;
      try {
        key = await importHmacKey(spec.hash, "verify");
      } catch {
        return { state: "invalid", text: "Invalid Base64 secret" };
      }
      if (!key) return { state: "warn", text: "Enter secret to verify" };
      const ok = await crypto.subtle.verify("HMAC", key, sigBytes, data);
      return ok ? { state: "valid", text: "Signature Verified" } : { state: "invalid", text: "Invalid Signature" };
    }
    let key;
    try {
      key = await importAsymKey(alg, el.pubKey.value, false);
    } catch {
      return { state: "invalid", text: "Invalid SPKI public key" };
    }
    if (!key) return { state: "warn", text: "Public key required to verify" };
    const params = spec.type === "pss"
      ? { name: "RSA-PSS", saltLength: spec.salt }
      : spec.type === "ec"
        ? { name: "ECDSA", hash: spec.hash }
        : { name: "RSASSA-PKCS1-v1_5" };
    try {
      const ok = await crypto.subtle.verify(params, key, sigBytes, data);
      return ok ? { state: "valid", text: "Signature Verified" } : { state: "invalid", text: "Invalid Signature" };
    } catch {
      return { state: "invalid", text: "Invalid Signature" };
    }
  };

  const generateKeypairFor = async alg => {
    const spec = ALGS[alg];
    if (!spec || spec.type === "hmac") return;
    el.asymHint.textContent = "Generating keypair locally...";
    const genAlg = spec.type === "ec"
      ? { name: "ECDSA", namedCurve: spec.curve }
      : { name: spec.name, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: spec.hash };
    const pair = await crypto.subtle.generateKey(genAlg, true, ["sign", "verify"]);
    const [spki, pkcs8] = await Promise.all([
      crypto.subtle.exportKey("spki", pair.publicKey),
      crypto.subtle.exportKey("pkcs8", pair.privateKey)
    ]);
    el.pubKey.value = formatPem(spki, "PUBLIC KEY");
    el.privKey.value = formatPem(pkcs8, "PRIVATE KEY");
    activeKeyFamily = algFamily(alg);
    el.asymHint.textContent = "Generated via Web Crypto API · Public verifies, private signs";
  };

  const decodeFromToken = async () => {
    const id = ++seq;
    const raw = el.tokenInput.value.trim();
    renderTokenHighlight(el.tokenInput.value);
    el.decodeError.hidden = true;
    el.headerInput.classList.remove("err");
    el.payloadInput.classList.remove("err");

    if (!raw) {
      el.headerInput.value = "";
      el.payloadInput.value = "";
      renderClaims(null);
      setStatus("idle", "Ready");
      return;
    }

    const parts = raw.split(".");
    if (parts.length !== 3) {
      el.decodeError.hidden = false;
      el.decodeError.textContent = "JWT must contain 3 segments separated by dots (header.payload.signature).";
      setStatus("invalid", "Malformed JWT");
      return;
    }

    const [hB64, pB64, sB64] = parts;
    let headerObj, payloadObj;
    try {
      headerObj = JSON.parse(dec.decode(b64uDecodeBytes(hB64)));
    } catch {
      el.decodeError.hidden = false;
      el.decodeError.textContent = "Header is not valid UTF-8 JSON.";
      setStatus("invalid", "Invalid Header");
      return;
    }

    try {
      payloadObj = JSON.parse(dec.decode(b64uDecodeBytes(pB64)));
    } catch {
      el.decodeError.hidden = false;
      el.decodeError.textContent = "Payload is not valid UTF-8 JSON.";
      setStatus("invalid", "Invalid Payload");
      return;
    }

    el.headerInput.value = JSON.stringify(headerObj, null, 2);
    el.payloadInput.value = JSON.stringify(payloadObj, null, 2);
    renderClaims(payloadObj);

    const alg = typeof headerObj?.alg === "string" ? headerObj.alg : "none";
    if (ALGS[alg]) {
      el.alg.value = alg;
      updateSigUI(alg);
      if (ALGS[alg].type !== "hmac" && autoKeys && activeKeyFamily !== algFamily(alg) && !el.pubKey.value.trim()) {
        el.asymHint.textContent = "Paste SPKI public key to verify";
      }
    } else {
      updateSigUI(alg);
    }

    const verdict = await verifyData(alg, `${hB64}.${pB64}`, sB64);
    if (id !== seq) return;
    setStatus(verdict.state, verdict.text);
  };

  const encodeFromDecoded = async () => {
    const id = ++seq;
    el.decodeError.hidden = true;
    let headerObj, payloadObj;

    try {
      headerObj = JSON.parse(el.headerInput.value);
      el.headerInput.classList.remove("err");
    } catch {
      el.headerInput.classList.add("err");
      setStatus("invalid", "Invalid Header JSON");
      return;
    }

    try {
      payloadObj = JSON.parse(el.payloadInput.value);
      el.payloadInput.classList.remove("err");
    } catch {
      el.payloadInput.classList.add("err");
      setStatus("invalid", "Invalid Payload JSON");
      return;
    }

    renderClaims(payloadObj);

    const alg = typeof headerObj?.alg === "string" ? headerObj.alg : el.alg.value;
    if (ALGS[alg]) {
      el.alg.value = alg;
    }
    updateSigUI(alg);

    const hB64 = b64uEncodeBytes(enc.encode(JSON.stringify(headerObj)));
    const pB64 = b64uEncodeBytes(enc.encode(JSON.stringify(payloadObj)));
    const signingInput = `${hB64}.${pB64}`;

    if (alg === "none") {
      const token = `${signingInput}.`;
      el.tokenInput.value = token;
      renderTokenHighlight(token);
      setStatus("warn", "Unsigned (alg: none)");
      return;
    }

    const signed = await signData(alg, signingInput);
    if (id !== seq) return;

    if (!signed.ok) {
      const token = `${signingInput}.`;
      el.tokenInput.value = token;
      renderTokenHighlight(token);
      setStatus("warn", signed.reason);
      return;
    }

    const token = `${signingInput}.${signed.sig}`;
    el.tokenInput.value = token;
    renderTokenHighlight(token);

    const verdict = await verifyData(alg, signingInput, signed.sig);
    if (id !== seq) return;
    setStatus(verdict.state, verdict.text);
  };

  const loadSample = async alg => {
    const selected = alg || el.alg.value;
    el.alg.value = selected;
    updateSigUI(selected);
    const now = Math.floor(Date.now() / 1000);
    const header = { alg: selected, typ: "JWT" };
    const payload = {
      sub: "usr_akarkode_01",
      name: "Akarkode Developer",
      scope: "local.debug",
      iat: now,
      exp: now + 3600
    };
    el.headerInput.value = JSON.stringify(header, null, 2);
    el.payloadInput.value = JSON.stringify(payload, null, 2);
    if (ALGS[selected].type === "hmac") {
      if (!el.secretInput.value) el.secretInput.value = "akarjwt-local-secret-key";
    } else if (autoKeys || activeKeyFamily !== algFamily(selected) || !el.privKey.value.trim()) {
      await generateKeypairFor(selected);
      autoKeys = true;
    }
    lastSource = "decoded";
    await encodeFromDecoded();
  };

  const handleAlgChange = async () => {
    const nextAlg = el.alg.value;
    updateSigUI(nextAlg);
    let headerObj;
    try {
      headerObj = JSON.parse(el.headerInput.value);
    } catch {
      headerObj = { typ: "JWT" };
    }
    if (!headerObj || typeof headerObj !== "object" || Array.isArray(headerObj)) {
      headerObj = { typ: "JWT" };
    }
    headerObj.alg = nextAlg;
    if (!headerObj.typ) headerObj.typ = "JWT";
    el.headerInput.value = JSON.stringify(headerObj, null, 2);

    if (ALGS[nextAlg].type !== "hmac") {
      const fam = algFamily(nextAlg);
      if ((autoKeys && activeKeyFamily !== fam) || (!el.pubKey.value.trim() && !el.privKey.value.trim())) {
        await generateKeypairFor(nextAlg);
        autoKeys = true;
      }
    } else if (!el.secretInput.value) {
      el.secretInput.value = "akarjwt-local-secret-key";
    }

    lastSource = "decoded";
    await encodeFromDecoded();
  };

  const copyText = async (btn, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      btn.dataset.copied = "true";
      btn.dataset.tip = "Copied";
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(() => {
        delete btn.dataset.copied;
        btn.dataset.tip = "Copy";
      }, 1200);
    } catch {}
  };

  const validateModalJson = () => {
    try {
      const parsed = JSON.parse(el.payloadModalInput.value);
      el.payloadModalInput.classList.remove("err");
      el.payloadModalError.hidden = true;
      return { ok: true, parsed };
    } catch (err) {
      el.payloadModalInput.classList.add("err");
      el.payloadModalError.hidden = false;
      el.payloadModalError.textContent = err instanceof Error ? err.message : "Invalid JSON";
      return { ok: false };
    }
  };

  const openPayloadModal = () => {
    const raw = el.payloadInput.value;
    try {
      el.payloadModalInput.value = raw.trim() ? JSON.stringify(JSON.parse(raw), null, 2) : "";
    } catch {
      el.payloadModalInput.value = raw;
    }
    el.payloadModalInput.classList.remove("err");
    el.payloadModalError.hidden = true;
    el.payloadModal.hidden = false;
    el.payloadModalInput.focus();
  };

  const closePayloadModal = () => {
    el.payloadModal.hidden = true;
    el.payloadExpand.focus();
  };

  const applyTheme = theme => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("akarjwt_theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#171b22" : "#f2f1ec";
  };

  const dismissNotice = () => {
    el.notice.hidden = true;
    localStorage.setItem("akarjwt_notice_v1", "1");
  };

  el.tokenInput.addEventListener("input", () => {
    lastSource = "token";
    decodeFromToken();
  });
  el.tokenInput.addEventListener("scroll", syncScroll);

  el.headerInput.addEventListener("input", () => {
    lastSource = "decoded";
    encodeFromDecoded();
  });
  el.payloadInput.addEventListener("input", () => {
    lastSource = "decoded";
    encodeFromDecoded();
  });

  el.payloadExpand.addEventListener("click", openPayloadModal);
  el.payloadMinimize.addEventListener("click", closePayloadModal);
  el.payloadModal.addEventListener("click", e => {
    if (e.target === el.payloadModal) closePayloadModal();
  });
  el.payloadModalInput.addEventListener("input", () => {
    if (!el.payloadModalInput.value.trim()) {
      el.payloadModalInput.classList.remove("err");
      el.payloadModalError.hidden = true;
      return;
    }
    validateModalJson();
  });
  el.payloadFormat.addEventListener("click", () => {
    const res = validateModalJson();
    if (res.ok) {
      el.payloadModalInput.value = JSON.stringify(res.parsed, null, 2);
    }
  });
  el.payloadSave.addEventListener("click", async () => {
    const res = validateModalJson();
    if (!res.ok) return;
    el.payloadInput.value = JSON.stringify(res.parsed, null, 2);
    lastSource = "decoded";
    await encodeFromDecoded();
    closePayloadModal();
  });

  const handleSecretOrPubChange = () => {
    if (lastSource === "token") {
      decodeFromToken();
    } else {
      encodeFromDecoded();
    }
  };

  el.secretInput.addEventListener("input", handleSecretOrPubChange);
  el.secretToggle.addEventListener("click", () => {
    const show = el.secretInput.type === "password";
    el.secretInput.type = show ? "text" : "password";
    el.secretToggle.setAttribute("aria-pressed", String(show));
    el.secretToggle.setAttribute("aria-label", show ? "Hide secret" : "Show secret");
    el.secretToggle.dataset.tip = show ? "Hide secret" : "Show secret";
  });
  el.secretB64.addEventListener("click", () => {
    const next = !isSecretB64();
    el.secretB64.setAttribute("aria-pressed", String(next));
    el.secretB64.dataset.tip = next ? "Base64 secret: On" : "Base64 secret: Off";
    handleSecretOrPubChange();
  });
  el.pubKey.addEventListener("input", () => {
    autoKeys = false;
    handleSecretOrPubChange();
  });
  el.privKey.addEventListener("input", () => {
    autoKeys = false;
    lastSource = "decoded";
    encodeFromDecoded();
  });

  el.alg.addEventListener("change", handleAlgChange);
  el.btnGenKeys.addEventListener("click", async () => {
    await generateKeypairFor(el.alg.value);
    autoKeys = true;
    lastSource = "decoded";
    await encodeFromDecoded();
  });
  el.btnSample.addEventListener("click", () => loadSample(el.alg.value));
  el.btnClear.addEventListener("click", () => {
    el.tokenInput.value = "";
    el.headerInput.value = "";
    el.payloadInput.value = "";
    el.decodeError.hidden = true;
    el.headerInput.classList.remove("err");
    el.payloadInput.classList.remove("err");
    renderTokenHighlight("");
    renderClaims(null);
    setStatus("idle", "Ready");
  });

  el.copyToken.addEventListener("click", () => copyText(el.copyToken, el.tokenInput.value));
  el.copyHeader.addEventListener("click", () => copyText(el.copyHeader, el.headerInput.value));
  el.copyPayload.addEventListener("click", () => copyText(el.copyPayload, el.payloadInput.value));

  el.themeToggle.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  el.noticeOpen.addEventListener("click", () => {
    el.notice.hidden = false;
  });
  el.noticeClose.addEventListener("click", dismissNotice);
  el.noticeX.addEventListener("click", dismissNotice);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if (!el.payloadModal.hidden) {
        closePayloadModal();
        return;
      }
      if (!el.notice.hidden) dismissNotice();
    }
  });

  if (el.year) {
    el.year.textContent = String(new Date().getFullYear());
  }

  if (!localStorage.getItem("akarjwt_notice_v1")) {
    el.notice.hidden = false;
  }

  loadSample("HS256");
})();
