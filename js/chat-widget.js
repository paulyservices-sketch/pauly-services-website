(function () {
  const ESTIMATOR_URL = "https://nexus-1.taila560af.ts.net";   // 2026-12-03: runs on the shop PC (was Google Cloud)
  const SITE_SOURCE   = "website-mi";

  let state = { stage: "greeting", collected: {}, open: false, offline: false, said: [] };

  // 2026-12-03: when the shop PC is off, the chat takes a message instead and emails it (same as the booking form).
  async function sendOfflineMessage(text) {
    const keyEl = document.getElementById("w3f-key");
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: keyEl ? keyEl.value : "66dcbcda-24cd-4d22-8c49-87438db9e6a2",
        subject: "Website chat message (chat was offline)",
        from_name: "Pauly Services Website Chat",
        message: text,
        earlier: state.said.join(" | ") || "(none)",
        submitted_at: new Date().toLocaleString("en-US", { timeZone: "America/Detroit" }),
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || "send failed");
  }

  const style = document.createElement("style");
  style.textContent = `
    #ps-chat-btn {
      position: fixed; bottom: 24px; right: 24px; z-index: 9999;
      background: #7c3aed; color: #fff; border: none; border-radius: 50px;
      padding: 14px 22px; font-size: 15px; font-weight: 600; cursor: pointer;
      box-shadow: 0 4px 20px rgba(124,58,237,0.5);
      display: flex; align-items: center; gap: 8px;
      font-family: Inter, sans-serif;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    #ps-chat-btn:hover { transform: translateY(-2px); box-shadow: 0 6px 24px rgba(124,58,237,0.6); }
    #ps-chat-window {
      position: fixed; bottom: 90px; right: 24px; z-index: 9998;
      width: 360px; max-height: 520px; background: #0f0f1a;
      border: 1px solid #2d2d4e; border-radius: 16px;
      display: flex; flex-direction: column;
      box-shadow: 0 8px 40px rgba(0,0,0,0.6);
      font-family: Inter, sans-serif;
      overflow: hidden;
      transition: opacity 0.2s, transform 0.2s;
    }
    #ps-chat-window.hidden { opacity: 0; pointer-events: none; transform: translateY(16px); }
    #ps-chat-header {
      background: #7c3aed; color: #fff; padding: 14px 18px;
      font-weight: 700; font-size: 15px;
      display: flex; justify-content: space-between; align-items: center;
    }
    #ps-chat-close { cursor: pointer; opacity: 0.8; font-size: 20px; line-height: 1; }
    #ps-chat-close:hover { opacity: 1; }
    #ps-chat-messages {
      flex: 1; overflow-y: auto; padding: 16px;
      display: flex; flex-direction: column; gap: 12px;
      scrollbar-width: thin; scrollbar-color: #2d2d4e transparent;
    }
    .ps-msg { display: flex; flex-direction: column; gap: 3px; max-width: 88%; }
    .ps-msg.agent { align-self: flex-start; }
    .ps-msg.user  { align-self: flex-end; }
    .ps-msg-name  { font-size: 11px; font-weight: 600; color: #9ca3af; padding-left: 2px; }
    .ps-msg.user .ps-msg-name { text-align: right; }
    .ps-msg-bubble {
      padding: 10px 14px; border-radius: 14px;
      font-size: 14px; line-height: 1.5; color: #f1f1f1;
    }
    .ps-msg.agent .ps-msg-bubble { background: #1e1e36; border-bottom-left-radius: 4px; }
    .ps-msg.user  .ps-msg-bubble { background: #7c3aed; border-bottom-right-radius: 4px; }
    #ps-chat-input-row {
      display: flex; gap: 8px; padding: 12px 14px;
      border-top: 1px solid #2d2d4e; background: #0f0f1a;
    }
    #ps-chat-input {
      flex: 1; background: #1e1e36; border: 1px solid #2d2d4e; border-radius: 10px;
      color: #f1f1f1; padding: 9px 14px; font-size: 14px; outline: none;
      font-family: Inter, sans-serif;
    }
    #ps-chat-input::placeholder { color: #6b7280; }
    #ps-chat-send {
      background: #7c3aed; color: #fff; border: none; border-radius: 10px;
      padding: 9px 16px; cursor: pointer; font-weight: 600; font-size: 14px;
    }
    #ps-chat-send:hover { background: #6d28d9; }
    #ps-chat-send:disabled { opacity: 0.5; cursor: default; }
    .ps-typing { display: flex; gap: 5px; align-items: center; padding: 10px 14px; }
    .ps-typing span { width: 7px; height: 7px; background: #7c3aed; border-radius: 50%;
      animation: ps-bounce 1.2s infinite; }
    .ps-typing span:nth-child(2) { animation-delay: 0.2s; }
    .ps-typing span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes ps-bounce {
      0%,80%,100% { transform: translateY(0); }
      40% { transform: translateY(-6px); }
    }
    @media (max-width: 420px) {
      #ps-chat-window { width: calc(100vw - 24px); right: 12px; bottom: 80px; }
      #ps-chat-btn { right: 12px; bottom: 16px; }
    }
    .ps-slots-wrap { padding: 0 16px 12px; display: flex; flex-direction: column; gap: 10px; }
    .ps-slot-day { font-size: 12px; font-weight: 700; color: #9ca3af; text-transform: uppercase; margin-bottom: 4px; }
    .ps-slot-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .ps-slot-btn {
      background: #1e1e36; border: 1px solid #2d2d4e; border-radius: 10px;
      color: #f1f1f1; padding: 8px 6px; font-size: 12px; font-weight: 600;
      cursor: pointer; text-align: center; transition: background 0.15s, border-color 0.15s;
    }
    .ps-slot-btn:hover { background: #2d2d50; border-color: #7c3aed; }
    .ps-slot-btn.selected { background: #7c3aed; border-color: #7c3aed; color: #fff; }
    .ps-weekend-note {
      font-size: 11px; color: #f97316; background: #1c1008;
      border: 1px solid #f9731633; border-radius: 8px;
      padding: 6px 10px; margin-bottom: 4px;
    }
    .ps-slots-full { font-size: 13px; color: #f87171; padding: 8px 0; }
  `;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.id = "ps-chat-btn";
  btn.innerHTML = "💬 Chat with Andy";

  const win = document.createElement("div");
  win.id = "ps-chat-window";
  win.classList.add("hidden");
  win.innerHTML = `
    <div id="ps-chat-header">
      <span>🔧 Pauly Services — Instant Estimate</span>
      <span id="ps-chat-close">✕</span>
    </div>
    <div id="ps-chat-messages"></div>
    <div id="ps-chat-input-row">
      <input id="ps-chat-input" type="text" placeholder="Describe your drain issue..." />
      <button id="ps-chat-send">Send</button>
    </div>
  `;

  document.body.appendChild(btn);
  document.body.appendChild(win);

  const msgContainer = win.querySelector("#ps-chat-messages");
  const input        = win.querySelector("#ps-chat-input");
  const sendBtn      = win.querySelector("#ps-chat-send");

  function addMsg(role, agentName, text) {
    const div = document.createElement("div");
    div.className = "ps-msg " + role;
    const formatted = text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    div.innerHTML =
      '<div class="ps-msg-name">' + agentName + '</div>' +
      '<div class="ps-msg-bubble">' + formatted + '</div>';
    msgContainer.appendChild(div);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }

  function showTyping() {
    const div = document.createElement("div");
    div.className = "ps-msg agent";
    div.id = "ps-typing";
    div.innerHTML = '<div class="ps-msg-name">...</div><div class="ps-typing"><span></span><span></span><span></span></div>';
    msgContainer.appendChild(div);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }

  function hideTyping() {
    const el = win.querySelector("#ps-typing");
    if (el) el.remove();
  }

  function renderSlots(days) {
    var existing = win.querySelector("#ps-slots-wrap");
    if (existing) existing.remove();

    if (!days || days.length === 0) {
      var full = document.createElement("div");
      full.id = "ps-slots-wrap";
      full.className = "ps-slots-wrap";
      full.innerHTML = '<div class="ps-slots-full">All slots are currently full. Please call <strong>(810) 479-5806</strong> to book.</div>';
      msgContainer.appendChild(full);
      msgContainer.scrollTop = msgContainer.scrollHeight;
      return;
    }

    input.style.display   = "none";
    sendBtn.style.display = "none";

    var wrap = document.createElement("div");
    wrap.id = "ps-slots-wrap";
    wrap.className = "ps-slots-wrap";

    days.forEach(function (day) {
      var dayEl = document.createElement("div");

      var header = '';
      if (day.weekend) {
        header += '<div class="ps-weekend-note">⚠️ Weekend rate: $197 trip charge. The office will confirm.</div>';
      }
      header += '<div class="ps-slot-day">' + day.label + '</div>';
      header += '<div class="ps-slot-grid">';
      day.slots.forEach(function (slot) {
        var val = day.label + " · " + slot.label + "|" + slot.id + "|" + day.date;
        header += '<button class="ps-slot-btn" data-val="' + val + '">' + slot.label + '</button>';
      });
      header += '</div>';
      dayEl.innerHTML = header;

      dayEl.querySelectorAll(".ps-slot-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          wrap.querySelectorAll(".ps-slot-btn").forEach(function (b) { b.classList.remove("selected"); });
          btn.classList.add("selected");
          var val = btn.getAttribute("data-val");
          setTimeout(function () {
            wrap.remove();
            input.style.display   = "";
            sendBtn.style.display = "";
            handleSend(val);
          }, 300);
        });
      });

      wrap.appendChild(dayEl);
    });

    msgContainer.appendChild(wrap);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }

  async function sendToApi(userMessage) {
    const payload = {
      stage:        state.stage,
      collected:    state.collected,
      user_message: userMessage,
      source:       SITE_SOURCE,
    };
    const res = await fetch(ESTIMATOR_URL + "/api/estimator/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.json();
  }

  async function handleSend(userText) {
    if (state.stage === "complete" || state.stage === "done") return;
    if (userText) addMsg("user", "You", userText);
    if (userText) state.said.push(userText);
    if (state.offline) {
      if (!userText) return;
      sendBtn.disabled = true;
      input.disabled   = true;
      try {
        await sendOfflineMessage(userText);
        addMsg("agent", "Andy", "Got it, thank you! We'll call you back as soon as we can. If it's urgent, call (810) 479-5806.");
      } catch (e) {
        addMsg("agent", "Andy", "Sorry, that didn't go through. Please call us at (810) 479-5806 or use the booking form below.");
      } finally {
        sendBtn.disabled = false;
        input.disabled   = false;
      }
      return;
    }
    sendBtn.disabled = true;
    input.disabled   = true;
    showTyping();
    try {
      const data = await sendToApi(userText);
      hideTyping();
      state.stage     = data.stage;
      state.collected = data.collected || {};
      addMsg("agent", data.agent || "Andy", data.reply);
      if (data.slots) {
        renderSlots(data.slots);
      } else if (data.stage === "complete" || data.stage === "done") {
        input.style.display   = "none";
        sendBtn.style.display = "none";
      }
    } catch (err) {
      hideTyping();
      state.offline = true;
      addMsg("agent", "Andy", "Our chat helper is off right now. Type your name, phone number, and what's going on in one message, and we'll call you back. Or call (810) 479-5806.");
    } finally {
      sendBtn.disabled = false;
      input.disabled   = false;
      input.focus();
    }
  }

  btn.addEventListener("click", function () {
    state.open = !state.open;
    win.classList.toggle("hidden", !state.open);
    if (state.open && msgContainer.children.length === 0) {
      handleSend("");
    } else {
      input.focus();
    }
  });

  win.querySelector("#ps-chat-close").addEventListener("click", function () {
    state.open = false;
    win.classList.add("hidden");
  });

  sendBtn.addEventListener("click", function () {
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    handleSend(text);
  });

  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      const text = input.value.trim();
      if (!text) return;
      input.value = "";
      handleSend(text);
    }
  });
})();
