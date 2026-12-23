/* Click-to-load YouTube: shows a local poster and only loads the
   youtube-nocookie player after a tap. Without JS the link opens YouTube. */
(() => {
  document.querySelectorAll("a[data-yt]").forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.dataset.yt;
      if (!/^[\w-]{11}$/.test(id)) return;
      e.preventDefault();
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      f.title = a.dataset.ytTitle || "YouTube video";
      f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin";
      a.replaceWith(f);
      f.focus();
    });
  });
})();
