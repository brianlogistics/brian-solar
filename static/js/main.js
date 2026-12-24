(() => {
  "use strict";

  const form = document.getElementById("solarForm");
  const submitButton = document.getElementById("submitButton");
  const msg = document.getElementById("msg");

  if (!form || !submitButton || !msg) {
    return;
  }

  const GOOGLE_SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbzVL063Hv83xO3iPvBIva8uso4Bv0lJsGjRmSHxAR1mSOdnCJKzfRk-QYXCtA7i3ullNQ/exec";

  const WHATSAPP_NUMBER = "254796433537";
  const WEBSITE_URL = "https://www.briansolar.co.ke/";

  const RECAPTCHA_SITE_KEY = "6LcE014tAAAAAJbU1cRWMN397qHf2RfsbBUlKmn5";
  let submitting = false;
  let recaptchaLoadPromise = null;

  function getGa4Identifiers() {
    return new Promise((resolve) => {
      const measurementId = "G-642E54MEM4";
      let clientId = "";
      let sessionId = "";
      let finished = false;

      const finish = () => {
        if (finished) return;
        finished = true;
        resolve({ clientId, sessionId });
      };

      const timeout = setTimeout(finish, 1200);

      if (typeof window.gtag !== "function") {
        clearTimeout(timeout);
        finish();
        return;
      }

      const checkComplete = () => {
        if (clientId && sessionId) {
          clearTimeout(timeout);
          finish();
        }
      };

      window.gtag("get", measurementId, "client_id", (value) => {
        clientId = value ? String(value) : "";
        checkComplete();
      });

      window.gtag("get", measurementId, "session_id", (value) => {
        sessionId = value ? String(value) : "";
        checkComplete();
      });
    });
  }

  function loadRecaptcha() {
    if (recaptchaLoadPromise) {
      return recaptchaLoadPromise;
    }

    recaptchaLoadPromise = new Promise((resolve, reject) => {
      const waitForReady = () => {
        if (!window.grecaptcha ||
            typeof window.grecaptcha.ready !== "function") {
          recaptchaLoadPromise = null;
          reject(new Error("reCAPTCHA API is not ready."));
          return;
        }

        window.grecaptcha.ready(() => {
          if (typeof window.grecaptcha.execute !== "function") {
            recaptchaLoadPromise = null;
            reject(new Error("reCAPTCHA execute is unavailable."));
            return;
          }

          resolve(window.grecaptcha);
        });
      };

      if (window.grecaptcha &&
          typeof window.grecaptcha.ready === "function") {
        waitForReady();
        return;
      }

      const script = document.createElement("script");
      script.src = "https://www.google.com/recaptcha/api.js?render=" +
        encodeURIComponent(RECAPTCHA_SITE_KEY);
      script.async = true;
      script.onload = waitForReady;
      script.onerror = () => {
        recaptchaLoadPromise = null;
        reject(new Error("reCAPTCHA failed to load."));
      };

      document.head.appendChild(script);
    });

    return recaptchaLoadPromise;
  }

  function setMessage(message, type) {
    msg.textContent = message;
    msg.className = "form-message";

    if (type) {
      msg.classList.add(type);
    }
  }

  function normalisePhone(phone) {
    let value = phone.replace(/[^\d+]/g, "").trim();

    if (value.startsWith("07")) {
      value = "254" + value.substring(1);
    }

    if (value.startsWith("01")) {
      value = "254" + value.substring(1);
    }

    if (value.startsWith("+254")) {
      value = value.substring(1);
    }

    return value;
  }

  function isValidKenyanPhone(phone) {
    return /^254(7|1)\d{8}$/.test(phone);
  }

  function generateLeadId() {
    const now = new Date();

    const timestamp =
      now.getFullYear().toString() +
      String(now.getMonth() + 1).padStart(2, "0") +
      String(now.getDate()).padStart(2, "0") +
      "-" +
      String(now.getHours()).padStart(2, "0") +
      String(now.getMinutes()).padStart(2, "0") +
      String(now.getSeconds()).padStart(2, "0");

    const random = Math.random()
      .toString(36)
      .substring(2, 7)
      .toUpperCase();

    return "BS-" + timestamp + "-" + random;
  }

  function buildWhatsAppMessage(data) {
    return `NEW WEBSITE LEAD

Lead ID: ${data.leadId}

Name: ${data.name}

Phone: ${data.phone}

Location: ${data.location}

Service: ${data.service}

Budget: ${data.budget}

Project Details:
${data.notes}

Source: Website
${WEBSITE_URL}`;
  }

  function buildWhatsAppURL(message) {
    return (
      "https://wa.me/" +
      WHATSAPP_NUMBER +
      "?text=" +
      encodeURIComponent(message)
    );
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const name = document.getElementById("name").value.trim();
    const rawPhone = document.getElementById("phone").value.trim();
    const email = document.getElementById("email").value.trim();
    const location = document.getElementById("location").value.trim();
    const service = document.getElementById("service").value;
    const budget = document.getElementById("budget").value.trim() || "Not specified";
    const notes = document.getElementById("notes").value.trim() || "No additional project details provided.";
    const website = document.getElementById("website").value.trim();

    if (website !== "") {
      setMessage("Submission rejected.", "error");
      return;
    }

    if (email && !document.getElementById("email").checkValidity()) {
      setMessage("Please enter a valid email address, or leave the field blank.", "error");
      return;
    }

    if (!name) {
      setMessage("Please enter your full name.", "error");
      return;
    }

    if (!rawPhone) {
      setMessage("Please enter your phone number.", "error");
      return;
    }

    const phone = normalisePhone(rawPhone);

    if (!isValidKenyanPhone(phone)) {
      setMessage(
        "Please enter a valid Kenyan phone number, for example 0796 433 537.",
        "error"
      );
      return;
    }

    if (!location) {
      setMessage("Please enter your location.", "error");
      return;
    }

    if (!service) {
      setMessage("Please select the service you need.", "error");
      return;
    }

    submitting = true;
    submitButton.disabled = true;
    submitButton.textContent = "Processing Request...";

    const whatsappWindow = window.open("about:blank", "_blank");
    if (whatsappWindow) {
      whatsappWindow.opener = null;
    }

    const ga4IdentifiersPromise = getGa4Identifiers();

    let captchaToken;

    try {
      const captcha = await loadRecaptcha();
      captchaToken = await captcha.execute(RECAPTCHA_SITE_KEY, {
        action: "lead_submit"
      });

      if (!captchaToken) {
        throw new Error("reCAPTCHA returned an empty token.");
      }
    } catch (error) {
      console.error("reCAPTCHA v3 failed:", error);

      if (whatsappWindow) {
        whatsappWindow.close();
      }

      setMessage(
        "Security verification could not complete. Please try again.",
        "error"
      );

      submitting = false;
      submitButton.disabled = false;
      submitButton.textContent = "Request a Quotation";
      return;
    }

    const ga4Identifiers = await ga4IdentifiersPromise;

    const leadData = {
      leadId: generateLeadId(),
      name: name,
      email: email,
      phone: rawPhone,
      normalisedPhone: phone,
      location: location,
      service: service,
      budget: budget,
      notes: notes,
      website: website,
      recaptchaToken: captchaToken,
      captchaVersion: "v3",
      source: "website",
      page: window.location.pathname,
      pageUrl: window.location.href,
      referrer: document.referrer || "",
      clientId: ga4Identifiers.clientId,
      sessionId: ga4Identifiers.sessionId,
      userAgent: navigator.userAgent,
      submittedAt: new Date().toISOString()
    };

    const whatsappMessage = buildWhatsAppMessage(leadData);
    const whatsappURL = buildWhatsAppURL(whatsappMessage);

    if (whatsappWindow) {
      whatsappWindow.location.href = whatsappURL;
    }

    submitting = true;
    submitButton.disabled = true;
    submitButton.textContent = "Processing Request...";

    if (!whatsappWindow) {
      setMessage(
        "Your quotation request is ready. Please use the WhatsApp button to send the message.",
        "warning"
      );
    } else {
      setMessage(
        "Submitting your request. WhatsApp is ready; please press Send there.",
        "warning"
      );
    }

    try {
      const response = await fetch(
        GOOGLE_SCRIPT_URL,
        {
          method: "POST",
          headers: {
            "Content-Type": "text/plain;charset=utf-8"
          },
          body: JSON.stringify(leadData)
        }
      );

      let result = null;

      try {
        result = await response.json();
      } catch (error) {
        console.warn(
          "Google Apps Script did not return JSON.",
          error
        );
      }

      if (
        response.ok &&
        result &&
        result.success
      ) {
        if (typeof window.gtag === "function") {
          window.gtag("event", "generate_lead", {
            currency: "KES",
            value: 0
          });
        }

        setMessage(
          whatsappWindow
            ? "Request recorded successfully. Please press Send in WhatsApp to contact us."
            : "Request recorded successfully. Please use the WhatsApp button to contact us.",
          "success"
        );


        form.reset();
      } else {
        setMessage(
          "WhatsApp is ready. Your quotation request could not be confirmed in our records.",
          "warning"
        );
      }
    } catch (error) {
      console.error("Lead submission failed:", error);

      setMessage(
        "WhatsApp is ready. Please press Send in WhatsApp. We could not confirm the online lead record.",
        "warning"
      );
    } finally {
      submitting = false;
      submitButton.disabled = false;
      submitButton.textContent = "Request a Quotation";
    }
  });
})();

/* MOBILE NAVIGATION */

(() => {
  "use strict";

  const navToggle = document.querySelector(".nav-toggle");
  const mainNavigation = document.getElementById("main-navigation");

  if (!navToggle || !mainNavigation) {
    return;
  }

  navToggle.addEventListener("click", () => {
    const isOpen = mainNavigation.classList.toggle("is-open");

    navToggle.setAttribute(
      "aria-expanded",
      isOpen ? "true" : "false"
    );

    navToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation"
    );
  });

  mainNavigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mainNavigation.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Open navigation");
    });
  });

  const revealItems = document.querySelectorAll(
    ".work-process-card, .why-choose-card"
  );

  if (revealItems.length) {
    if (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      revealItems.forEach((item) => item.classList.add("is-visible"));
    } else {
      const observer = new IntersectionObserver(
        (entries, revealObserver) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) {
              return;
            }

            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          });
        },
        {
          threshold: 0.15,
          rootMargin: "0px 0px -40px 0px"
        }
      );

      revealItems.forEach((item) => observer.observe(item));
    }
  }

})();

/* CONTACT CLICK TRACKING */

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");

  if (!link || typeof window.gtag !== "function") {
    return;
  }

  const href = link.getAttribute("href") || "";

  let eventName = "";

  if (/^https:\/\/wa\.me\//i.test(href)) {
    eventName = "whatsapp_click";
  } else if (/^tel:/i.test(href)) {
    eventName = "phone_click";
  } else if (/^mailto:/i.test(href)) {
    eventName = "email_click";
  }

  if (eventName) {
    window.gtag("event", eventName);
  }
});