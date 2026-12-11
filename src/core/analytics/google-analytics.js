(function (window, document) {
  const measurementId = "G-R9NTB4XP3S";

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };

  window.gtag("js", new Date());
  window.gtag("config", measurementId);

  // Product events (opening a case, generating a design, answering a drill)
  // are sent to Google Analytics as custom events. Nothing else is collected.
  window.image2Analytics = {
    track(name, properties = {}) {
      window.gtag("event", name, properties);
    },
  };

  if (document.querySelector(`script[data-google-analytics="${measurementId}"]`)) return;

  const googleTag = document.createElement("script");
  googleTag.async = true;
  googleTag.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  googleTag.dataset.googleAnalytics = measurementId;
  document.head.append(googleTag);
})(window, document);
