# glonks.github.io

Karan Khanna's portfolio. Plain HTML, CSS and JS, with no build step. It is served by GitHub Pages at https://glonks.github.io.

```
index.html            the whole home page (content is written inline)
assets/style.css      monochrome, hairline styling taken from the K-knot emblem
assets/knot.js        the animated hero: a trefoil ribbon of fine strands drawn on a canvas
assets/site.js        theme switch, nav line, reveal-on-scroll and clips that play on screen
assets/emblem.png     the original emblem (social preview); favicon.png (nav logo), apple-touch-icon.png
media/                project clips, poster PDFs and their preview images
Karan_Khanna_Resume.pdf  the resume linked from the nav
```

Preview it locally with `python3 -m http.server` and open http://localhost:8000.

Keep clips under about 5 MB each, re-encoded with `ffmpeg -i in.mp4 -vf scale=1280:-2 -crf 30 -an -movflags +faststart out.mp4`.
