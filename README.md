<div align="center">

<img src="assets/img/banner.png" alt="PinkyM3U — M3U Link Extractor & Playlist Builder" width="100%">

# 🎀 PinkyM3U

**The prettiest way to extract M3U links and rebuild clean `.m3u` playlists — channels, movies & TV shows included.**

[![GitHub stars](https://img.shields.io/github/stars/pinkythegawd/pinkym3u?style=for-the-badge&logo=github&color=ff4fd8&label=Stars)](https://github.com/pinkythegawd/pinkym3u/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/pinkythegawd/pinkym3u?style=for-the-badge&logo=github&color=8b5cf6&label=Forks)](https://github.com/pinkythegawd/pinkym3u/network/members)
[![GitHub issues](https://img.shields.io/github/issues/pinkythegawd/pinkym3u?style=for-the-badge&logo=github&color=fbbf24&label=Issues)](https://github.com/pinkythegawd/pinkym3u/issues)
[![License](https://img.shields.io/github/license/pinkythegawd/pinkym3u?style=for-the-badge&logo=github&color=34d399&label=License)](LICENSE)
[![Made by pinkythegawd](https://img.shields.io/badge/Made%20by-pinkythegawd-ff4fd8?style=for-the-badge&logo=github)](https://github.com/pinkythegawd)
[![Live Site](https://img.shields.io/badge/🌐_Live-Demo_Online-8b5cf6?style=for-the-badge)](https://pinkythegawd.github.io/pinkym3u/)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![100% Client-Side](https://img.shields.io/badge/100%25-Client--Side-34d399?style=flat-square)
![No Tracking](https://img.shields.io/badge/Zero-Tracking-22d3ee?style=flat-square)
![PWA Ready](https://img.shields.io/badge/PWA-Ready-8b5cf6?style=flat-square)

</div>

---

## 📖 About

**PinkyM3U** is a free, open-source web tool that takes any **M3U link** (or raw playlist text), extracts **everything inside it** — live TV channels, movies and TV shows — and rebuilds it into a clean, organized **`.m3u` file** you can download in one click.

No accounts. No uploads. No bloat. Just paste a link and get a perfect playlist.

> 🎯 **One link in. One clean playlist out.**

---

## ✨ Features

| | Feature | Description |
|---|---|---|
| 🔗 | **Multi-URL extraction** | Combine up to 5 M3U links into one merged playlist |
| 🧠 | **Smart auto-categorization** | Entries are sorted into **📡 Live TV**, **🎬 Movies** and **📺 TV Shows** using names, group titles and stream paths |
| 🖼️ | **Metadata preserved** | `tvg-logo`, `tvg-id`, `tvg-name`, `group-title` and `catchup` attributes all survive the rebuild |
| 🔍 | **Instant search & filter** | Search thousands of entries live; filter by category with one click |
| 🧹 | **Duplicate remover** | Strip repeated stream URLs with a single toggle |
| 🔤 | **A→Z sorting** | Optional alphabetical sort (natural, numeric-aware) |
| 📥 | **Per-category downloads** | Download everything, or split into Live TV / Movies / TV Shows files |
| 📋 | **Copy to clipboard** | Grab the whole playlist or a single stream URL |
| 🔒 | **Private by design** | Parsing and file building happen 100% in your browser — nothing is stored or tracked |
| 📱 | **Fully responsive** | Works great on desktop, tablet and phone |
| ✨ | **Demo mode** | Try the tool instantly with a built-in sample playlist |

---

## 🚀 How to Use

1. **Paste your M3U link** — add up to 5 URLs with the `+` button, or switch to the **Paste M3U Text** tab to paste raw playlist content
2. **Hit `⚡ Extract Now`** — every entry is parsed and auto-sorted into channels, movies and TV shows
3. **Browse the results** — live stats, search, and category filters let you explore everything
4. **Download your `.m3u`** — full playlist or per-category, ready for any player

### 📺 Compatible players

VLC · IPTV Smarters Pro · TiviMate · Kodi · Perfect Player · GSE Smart IPTV · and any other M3U-compatible player.

---

## 📸 Preview

<div align="center">
<img src="assets/img/og-image.png" alt="PinkyM3U preview" width="800">
</div>

---

## 🛠️ Tech Stack

- **HTML5** — semantic, accessible single-page layout
- **CSS3** — custom design system, dark theme, gradients, glassmorphism & smooth animations
- **Vanilla JavaScript** — zero dependencies, zero frameworks
- **Google Fonts** — *Outfit* for headings, *Inter* for body, *JetBrains Mono* for code
- **GitHub REST API** — powers the live profile card in the *Who is pinkythegawd* section

## 🔒 Privacy

PinkyM3U is **fully client-side**:

- ❌ No accounts, no logins
- ❌ No analytics or tracking
- ❌ No playlist storage — nothing is ever uploaded to a server
- ✅ The only network request is fetching the raw M3U text through a public CORS proxy when you provide a URL

## 📁 Project Structure

```
pinkym3u/
├── index.html              # The website (extractor + FAQ + about + contact)
├── manifest.webmanifest    # PWA manifest
├── assets/
│   ├── css/style.css       # Full design system
│   ├── js/app.js           # M3U parser, classifier & builder
│   └── img/                # Logo, favicon.ico, icons, banner, OG image
├── tools/make_assets.py    # Brand asset generator (Pillow)
└── README.md
```

## 🤝 Contributing

Contributions are welcome! Open an [issue](https://github.com/pinkythegawd/pinkym3u/issues) or submit a pull request — bug reports, feature ideas and playlist-parsing edge cases are all appreciated. ⭐ Star the repo if it helped you!

## 👤 Who is pinkythegawd?

I'm **MikePinku** — aka [**pinkythegawd**](https://github.com/pinkythegawd) on GitHub. I build fun, useful, no-nonsense browser tools. PinkyM3U was born from the pain of scrolling through thousands of unorganized playlist entries by hand — so I automated it.

➡️ Follow me on GitHub: **[@pinkythegawd](https://github.com/pinkythegawd)**

## ⚖️ Disclaimer

PinkyM3U is a **neutral playlist format tool**. It parses and rebuilds files that *you* provide. No streams are provided, hosted or endorsed by this project — you are responsible for having the rights to the content you process.

## 📜 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file.

---

<div align="center">

**Made with 💗 by [MikePinku (pinkythegawd)](https://github.com/pinkythegawd)**

<br>

*#m3u #m3u-extractor #iptv #playlist #playlist-builder #live-tv #javascript #html5 #css3 #opensource #webapp #pinkythegawd*

</div>
