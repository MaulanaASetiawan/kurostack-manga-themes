import json
import math
import os
import re
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MEDIA_DIR = ROOT / "assets" / "media"
SCRATCH_SHEET = Path(
    r"C:\Users\Svenn\.gemini\antigravity\brain\ddac3a28-f2c6-4cc6-85bf-9f7a10107bda\scratch\css_8gifs_icons_sheet.png"
)
SUPERSEDED_GIFS = [
    "css-tabs-and-activitybar.gif",
    "css-explorer-and-panel.gif",
    "css-editor-cursor-find-popups.gif",
    "css-toasts-statusbar-dimming.gif",
]
CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]


def find_browser():
    for p in CHROME_CANDIDATES:
        if os.path.exists(p):
            return p
    raise RuntimeError("No Chromium browser executable found")


def load_generated_css(theme_name="KuroStack: Seinen Ink Dark", focus_dimming=True):
    js = (
        "const {generateMangaUiCss}=require('./src/mangaCssGenerator');"
        f"process.stdout.write(generateMangaUiCss({{themeName:{json.dumps(theme_name)},focusDimming:{'true' if focus_dimming else 'false'}}}));"
    )
    res = subprocess.run(
        ["node", "-e", js],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    return res.stdout


def build_workbench_html(generated_css):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{
  width: 800px;
  height: 450px;
  overflow: hidden;
  background: #0F0F13;
  color: #F2F2F7;
  font-family: "Segoe UI", system-ui, sans-serif;
  font-size: 13px;
}}
.monaco-workbench {{
  position: relative;
  width: 800px;
  height: 450px;
  display: flex;
  flex-direction: column;
  background: #0F0F13;
  border: 1px solid #262632;
}}
.part.titlebar {{
  height: 30px;
  background: #0B0B0E;
  border-bottom: 1px solid #262632;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 14px;
}}
.title-brand {{ color: #8A8D9E; font-weight: 600; font-size: 11px; }}
.part.activitybar .action-item .action-label {{
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 0;
}}
.monaco-list-row .file-ico {{
  width: 14px;
  height: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}}
.tab .tab-ico {{
  width: 12px;
  height: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}}
.command-center .action-label {{
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 38px;
  border-radius: 5px;
  background: #16161E;
  border: 1px solid #2D2D3A;
  color: #F2F2F7;
  font-size: 11px;
}}
.command-center .action-label.sim-hover {{
  border-color: var(--ks-accent) !important;
  box-shadow: 0 0 10px var(--ks-accent);
  transform: scale(1.03);
}}
.workbench-body {{
  flex: 1;
  display: flex;
  min-height: 0;
  position: relative;
}}
.part.activitybar {{
  width: 46px;
  background: #0B0B0E;
  border-right: 1px solid #262632;
  padding-top: 10px;
}}
.part.activitybar .monaco-action-bar {{
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}}
.part.activitybar .action-item {{
  position: relative;
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  color: #7D8096;
}}
.part.activitybar .action-item.checked {{
  color: #FFFFFF;
}}
.part.activitybar .action-item.checked .active-item-indicator {{
  position: absolute;
  left: -6px;
  top: 4px;
  bottom: 4px;
  width: 3px;
  background: var(--ks-accent);
  border-radius: 2px;
}}
.part.activitybar .action-item.sim-hover {{
  transform: scale(1.12);
  filter: drop-shadow(0 0 6px var(--ks-accent));
  color: #FFFFFF;
}}
.part.sidebar {{
  width: 210px;
  background: #14141A;
  border-right: 1px solid #262632;
  padding: 10px 0;
  overflow: hidden;
}}
.sidebar-title {{
  font-size: 11px;
  font-weight: 700;
  color: #7D8096;
  padding: 0 14px 8px;
  letter-spacing: 0.7px;
}}
.monaco-list-row {{
  height: 28px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  color: #C9CBD8;
  font-size: 13px;
}}
.monaco-list-row.selected {{
  background: #1E1E28;
  color: #FFFFFF;
}}
.monaco-tl-twistie {{
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 12px;
  height: 12px;
  color: #7D8096;
}}
.monaco-list-row.sim-hover .monaco-tl-twistie {{
  color: var(--ks-accent) !important;
  transform: rotate(90deg);
}}
.main-area {{
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  position: relative;
}}
.part.editor {{
  flex: 1;
  display: flex;
  min-height: 0;
}}
.part.editor > .content {{
  flex: 1;
  display: flex;
  min-width: 0;
}}
.editor-group-container {{
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #0F0F13;
  border-right: 1px solid #262632;
  position: relative;
  overflow: hidden;
}}
.editor-group-container:last-child {{ border-right: none; }}
.title .tabs-container {{
  height: 34px;
  display: flex;
  background: #111117;
  border-bottom: 1px solid #262632;
}}
.title .tabs-container > .tab {{
  height: 34px;
  padding: 0 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  background: #14141C;
  color: #8A8D9E;
  border-right: 1px solid #262632;
  font-size: 12px;
}}
.title .tabs-container > .tab.active {{
  background: #0F0F13;
  color: #F2F2F7;
  font-weight: 600;
}}
.tab .tab-actions .action-label {{
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #7D8096;
  padding: 2px;
}}
.tab .tab-actions .action-label.sim-hover {{
  transform: scale(1.18);
  color: var(--ks-accent) !important;
}}
.monaco-editor {{
  position: relative;
  flex: 1;
  padding: 18px 20px;
  font-family: Consolas, monospace;
  font-size: 13px;
  line-height: 24px;
}}
.code-line {{ white-space: pre; color: #F2F2F7; }}
.ln {{ color: #54576B; margin-right: 16px; }}
.kw {{ color: #FF3B5C; }}
.fn {{ color: #FFD166; }}
.tp {{ color: #00E5FF; }}
.str {{ color: #7EE081; }}
.cmt {{ color: #7D8096; font-style: italic; }}
.monaco-editor .cursor {{
  position: absolute;
  width: 2px;
  height: 19px;
  background: #FF3B5C;
  left: 126px;
  top: 44px;
}}
.monaco-scrollable-element {{
  position: absolute;
  right: 3px;
  top: 4px;
  bottom: 4px;
  width: 10px;
}}
.monaco-scrollable-element > .scrollbar > .slider {{
  position: absolute;
  right: 1px;
  top: 12px;
  width: 7px;
  height: 64px;
  border-radius: 4px;
  background: rgba(255, 59, 92, 0.55);
  opacity: 0.45;
}}
.monaco-scrollable-element > .scrollbar > .slider.sim-active {{
  opacity: 0.95;
  background: var(--ks-accent);
}}
.monaco-editor .find-widget {{
  position: absolute;
  right: 16px;
  top: 8px;
  width: 256px;
  background: #1A1A23;
  border: 1px solid #2D2D3A;
  padding: 7px 10px;
  display: none;
  align-items: center;
  gap: 8px;
}}
.monaco-editor .find-widget.visible {{ display: flex; }}
.monaco-inputbox {{
  flex: 1;
  background: #0F0F13;
  border: 1px solid #2D2D3A;
  padding: 4px 8px;
  color: #F2F2F7;
  font-size: 12px;
}}
.monaco-hover {{
  position: absolute;
  left: 72px;
  top: 76px;
  background: #1A1A23;
  border: 1px solid #2D2D3A;
  padding: 8px 12px;
  font-size: 12px;
  display: none;
}}
.suggest-widget {{
  position: absolute;
  left: 140px;
  top: 100px;
  width: 230px;
  background: #1A1A23;
  border: 1px solid #2D2D3A;
  display: none;
}}
.suggest-row {{ padding: 5px 10px; font-size: 12px; color: #C9CBD8; }}
.suggest-row.hi {{ background: #262636; color: #FFD166; }}
.context-view {{
  position: absolute;
  right: 28px;
  top: 112px;
  display: none;
}}
.context-view .monaco-menu-container {{
  background: #1A1A23;
  border: 1px solid #2D2D3A;
  padding: 6px 12px;
  font-size: 12px;
}}
.part.panel {{
  height: 0px;
  background: #14141A;
  border-top: 1px solid #262632;
  overflow: hidden;
}}
.part.panel.open {{
  height: 120px;
  padding: 10px 16px;
}}
.panel-tabs {{
  font-size: 10px;
  font-weight: 700;
  color: #FFD166;
  margin-bottom: 6px;
  letter-spacing: 0.6px;
}}
.part.panel .composite.viewlet {{
  font-family: Consolas, monospace;
  font-size: 12px;
  color: #C9CBD8;
  line-height: 20px;
}}
.quick-input-widget {{
  position: absolute;
  left: 180px;
  top: 8px;
  width: 440px;
  background: #181822;
  border: 1px solid #2D2D3A;
  padding: 10px;
  z-index: 40;
  display: none;
}}
.qi-input {{
  background: #0F0F13;
  border: 1px solid #FF3B5C;
  padding: 6px 9px;
  color: #F2F2F7;
  margin-bottom: 7px;
  font-size: 12px;
}}
.qi-item {{ padding: 5px 9px; font-size: 12px; color: #C9CBD8; border-radius: 3px; }}
.qi-item.hi {{ background: #262636; color: #FFD166; }}
.notifications-toasts {{
  position: absolute;
  right: 14px;
  bottom: 34px;
  z-index: 45;
}}
.notifications-toasts .notification-toast {{
  width: 290px;
  background: #1A1A23;
  border: 1px solid #2D2D3A;
  padding: 10px 14px;
  font-size: 12px;
  display: none;
}}
.part.statusbar {{
  height: 24px;
  background: #0B0B0E;
  border-top: 1px solid #262632;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  font-size: 11px;
}}
.statusbar-left, .statusbar-right {{ display: flex; gap: 14px; align-items: center; }}
.part.statusbar .statusbar-item {{
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 7px;
  border-radius: 3px;
  color: #C9CBD8;
}}
.part.statusbar .statusbar-item.sim-hover {{
  transform: translateY(-1px);
  background: #222230;
  color: #FFD166;
}}
</style>
<style id="kurostack-css">
{generated_css}
</style>
</head>
<body>
<div class="monaco-workbench" id="wb">
  <div class="part titlebar">
    <span class="title-brand">antiPlugin2 - Antigravity IDE</span>
    <div class="command-center"><span class="action-label" id="cmdCenter"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14" stroke-linecap="round"/></svg><span>antiPlugin2</span></span></div>
    <span class="title-brand">KuroStack v0.7.0</span>
  </div>
  <div class="workbench-body">
    <div class="part activitybar">
      <div class="content">
        <div class="monaco-action-bar">
          <div class="action-item checked" id="act0"><div class="active-item-indicator"></div><span class="action-label"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V7z"/><polyline points="14 2 14 7 17 7"/><path d="M10 10h8v10a2 2 0 0 1-2 2h-6"/></svg></span></div>
          <div class="action-item" id="act1"><div class="active-item-indicator"></div><span class="action-label"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16" y2="16"/></svg></span></div>
          <div class="action-item" id="act2"><div class="active-item-indicator"></div><span class="action-label"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M6 8.5v7"/><path d="M18 10.5c0 4-6 3-12 5"/></svg></span></div>
          <div class="action-item" id="act3"><div class="active-item-indicator"></div><span class="action-label"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="13" width="7" height="7" rx="1"/><rect x="3" y="4" width="7" height="7" rx="1"/><rect x="12" y="13" width="7" height="7" rx="1"/><rect x="14" y="2" width="7" height="7" rx="1"/></svg></span></div>
        </div>
      </div>
    </div>
    <div class="part sidebar" id="sidebar">
      <div class="sidebar-title">EXPLORER</div>
      <div class="monaco-list-row" id="row0"><span class="monaco-tl-twistie"><svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 2.5 8 6 4 9.5"/></svg></span><span class="file-ico"><svg width="13" height="13" viewBox="0 0 16 16" fill="#FFD166" stroke="#0B0B0E" stroke-width="1"><path d="M2 3.5h4.5l1.5 1.8H14v7.7H2z"/></svg></span><span>assets</span></div>
      <div class="monaco-list-row" id="row1"><span class="monaco-tl-twistie"><svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 2.5 8 6 4 9.5"/></svg></span><span class="file-ico"><svg width="13" height="13" viewBox="0 0 16 16" fill="#FF3B5C" stroke="#0B0B0E" stroke-width="1"><path d="M2 3.5h4.5l1.5 1.8H14v7.7H2z"/></svg></span><span>overlay</span></div>
      <div class="monaco-list-row selected" id="row2"><span class="monaco-tl-twistie"></span><span class="file-ico"><svg width="13" height="13" viewBox="0 0 16 16"><rect x="2" y="1.5" width="12" height="13" rx="2" fill="#181822" stroke="#FFD166" stroke-width="1.4"/><text x="4" y="11" font-size="7" font-weight="700" fill="#FFD166" font-family="Segoe UI">JS</text></svg></span><span>extension.js</span></div>
      <div class="monaco-list-row" id="row3"><span class="monaco-tl-twistie"></span><span class="file-ico"><svg width="13" height="13" viewBox="0 0 16 16"><rect x="2" y="1.5" width="12" height="13" rx="2" fill="#181822" stroke="#FFD166" stroke-width="1.4"/><text x="4" y="11" font-size="7" font-weight="700" fill="#FFD166" font-family="Segoe UI">JS</text></svg></span><span>mangaCssGenerator.js</span></div>
      <div class="monaco-list-row" id="row4"><span class="monaco-tl-twistie"></span><span class="file-ico"><svg width="13" height="13" viewBox="0 0 16 16"><rect x="2" y="1.5" width="12" height="13" rx="2" fill="#181822" stroke="#FFD166" stroke-width="1.4"/><text x="4" y="11" font-size="7" font-weight="700" fill="#FFD166" font-family="Segoe UI">JS</text></svg></span><span>themePalettes.js</span></div>
      <div class="monaco-list-row" id="row5"><span class="monaco-tl-twistie"></span><span class="file-ico"><svg width="13" height="13" viewBox="0 0 16 16"><rect x="2" y="1.5" width="12" height="13" rx="2" fill="#181822" stroke="#FF8C61" stroke-width="1.4"/><text x="4" y="11" font-size="7" font-weight="700" fill="#FF8C61" font-family="Consolas">JSN</text></svg></span><span>package.json</span></div>
    </div>
    <div class="main-area">
      <div class="part editor">
        <div class="content">
          <div class="editor-group-container active" id="eg1">
            <div class="title">
              <div class="tabs-container">
                <div class="tab active" id="tab0"><span class="tab-ico"><svg width="12" height="12" viewBox="0 0 16 16"><rect x="2" y="1.5" width="12" height="13" rx="2" fill="#181822" stroke="#FFD166" stroke-width="1.4"/><text x="4" y="11" font-size="7" font-weight="700" fill="#FFD166" font-family="Segoe UI">JS</text></svg></span><span>extension.js</span><div class="tab-actions"><span class="action-label" id="tabClose0"><svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg></span></div></div>
                <div class="tab" id="tab1"><span class="tab-ico"><svg width="12" height="12" viewBox="0 0 16 16"><rect x="2" y="1.5" width="12" height="13" rx="2" fill="#181822" stroke="#FFD166" stroke-width="1.4"/><text x="4" y="11" font-size="7" font-weight="700" fill="#FFD166" font-family="Segoe UI">JS</text></svg></span><span>themePalettes.js</span><div class="tab-actions"><span class="action-label" id="tabClose1"><svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg></span></div></div>
                <div class="tab" id="tab2" style="display:none"><span class="tab-ico"><svg width="12" height="12" viewBox="0 0 16 16"><rect x="2" y="1.5" width="12" height="13" rx="2" fill="#181822" stroke="#FFD166" stroke-width="1.4"/><text x="4" y="11" font-size="7" font-weight="700" fill="#FFD166" font-family="Segoe UI">JS</text></svg></span><span>mangaCssGenerator.js</span><div class="tab-actions"><span class="action-label" id="tabClose2"><svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg></span></div></div>
              </div>
            </div>
            <div class="monaco-editor">
              <div class="code-line"><span class="ln"> 1</span><span class="cmt">// KuroStack Manga Theme workbench sync</span></div>
              <div class="code-line"><span class="ln"> 2</span><span class="kw">function</span> <span class="fn">syncUiCss</span>(context, theme) {{</div>
              <div class="code-line"><span class="ln"> 3</span>  <span class="kw">const</span> palette = <span class="fn">resolveThemePalette</span>(theme);</div>
              <div class="code-line"><span class="ln"> 4</span>  <span class="kw">const</span> uri = <span class="fn">writeMangaUiCss</span>(palette.name);</div>
              <div class="code-line"><span class="ln"> 5</span>  <span class="kw">return</span> <span class="str">"connected"</span>;</div>
              <div class="code-line"><span class="ln"> 6</span>}}</div>
              <div class="cursor" id="cursor"></div>
              <div class="monaco-scrollable-element"><div class="scrollbar"><div class="slider" id="slider"></div></div></div>
              <div class="find-widget visible" id="findWidget"><div class="monaco-inputbox synthetic-focus" id="findInput">kurostack</div><span style="font-size:11px;color:#8A8D9E">1/3</span></div>
              <div class="monaco-hover" id="hoverBox"><span class="kw">function</span> <span class="fn">resolveThemePalette</span>(themeName: <span class="tp">string</span>)</div>
              <div class="suggest-widget" id="suggestBox">
                <div class="suggest-row hi">writeMangaUiCss(dir, opts)</div>
                <div class="suggest-row">resolveThemePalette(name)</div>
                <div class="suggest-row">generateMangaUiCss(opts)</div>
              </div>
              <div class="context-view" id="ctxView"><div class="monaco-menu-container">Format Document</div></div>
            </div>
          </div>
          <div class="editor-group-container" id="eg2" style="display:none">
            <div class="title"><div class="tabs-container"><div class="tab active"><span class="tab-ico"><svg width="12" height="12" viewBox="0 0 16 16"><rect x="2" y="1.5" width="12" height="13" rx="2" fill="#181822" stroke="#00E5FF" stroke-width="1.4"/><text x="3.5" y="11" font-size="6.5" font-weight="700" fill="#00E5FF" font-family="Segoe UI">MD</text></svg></span><span>README.md</span></div></div></div>
            <div class="monaco-editor">
              <div class="code-line"><span class="ln"> 1</span># KuroStack Manga Themes</div>
              <div class="code-line"><span class="ln"> 2</span>Focus Dimming marks inactive</div>
              <div class="code-line"><span class="ln"> 3</span>editor splits at opacity 0.78</div>
            </div>
          </div>
        </div>
      </div>
      <div class="part panel" id="bottomPanel">
        <div class="panel-tabs">OUTPUT  |  TERMINAL  |  PROBLEMS</div>
        <div class="composite viewlet" id="panelView">[KuroStack Manga] READY frames=14,14,12</div>
      </div>
    </div>
  </div>
  <div class="quick-input-widget" id="quickPalette">
    <div class="qi-input">&gt; KuroStack Manga: Setup Manga UI Animations (CSS)</div>
    <div class="qi-item" id="qi0">KuroStack Manga: Apply Manga Preset (Theme + Icons + Font)</div>
    <div class="qi-item hi" id="qi1">KuroStack Manga: Setup Manga UI Animations (CSS)</div>
    <div class="qi-item" id="qi2">KuroStack Manga: Trigger Samurai Clash</div>
  </div>
  <div class="notifications-toasts">
    <div class="notification-toast" id="toastBox">Custom UI Style updated: KuroStack Seinen Ink Dark</div>
  </div>
  <div class="part statusbar">
    <div class="statusbar-left">
      <div class="statusbar-item" id="sb0"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="4.5" cy="4" r="1.8"/><circle cx="4.5" cy="12" r="1.8"/><circle cx="11.5" cy="5.5" r="1.8"/><path d="M4.5 5.8v4.4M11.5 7.3c0 2.5-3.5 2-7 3.2"/></svg><span>main*</span></div>
      <div class="statusbar-item" id="sb1"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="6"/><path d="M5.5 8.2l1.7 1.8 3.3-3.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>0 errors</span></div>
    </div>
    <div class="statusbar-right">
      <div class="statusbar-item" id="sb2"><svg width="11" height="11" viewBox="0 0 16 16" fill="#FF3B5C"><path d="M8.5 1.5C9.8 4.2 12 5.7 12 8.7A4 4 0 1 1 4 8.7c0-1.6.7-3 1.8-4.1.2 1.2.9 1.9 1.7 2-.5-1.7 0-3.7 1-5.1z"/></svg><span>KuroStack</span></div>
    </div>
  </div>
</div>
<pre id="audit" style="display:none"></pre>
<script>
(function() {{
  const q = new URLSearchParams(location.search);
  const mode = q.get('mode') || 'audit';
  const p = Math.max(0, Math.min(1, parseFloat(q.get('p') || '0.5')));

  if (mode === 'audit') {{
    const activeTabAfter = getComputedStyle(document.getElementById('tab0'), '::after');
    const results = {{
      paletteAnim: getComputedStyle(document.getElementById('quickPalette')).animationName,
      tabAnim: getComputedStyle(document.getElementById('tab0')).animationName,
      tabAfterAnim: activeTabAfter.animationName,
      tabAfterZIndex: activeTabAfter.zIndex,
      tabAfterPointerEvents: activeTabAfter.pointerEvents,
      listRowTransform: getComputedStyle(document.getElementById('row2')).transform,
      listRowShadow: getComputedStyle(document.getElementById('row2')).boxShadow,
      twistieTransition: getComputedStyle(document.querySelector('#row0 .monaco-tl-twistie')).transitionProperty,
      sidebarTransition: getComputedStyle(document.getElementById('sidebar')).transitionProperty,
      hoverAnim: getComputedStyle(document.getElementById('hoverBox')).animationName,
      suggestAnim: getComputedStyle(document.getElementById('suggestBox')).animationName,
      sliderTransition: getComputedStyle(document.getElementById('slider')).transitionProperty,
      actCheckedAnim: getComputedStyle(document.querySelector('#act0 .active-item-indicator')).animationName,
      cursorTransition: getComputedStyle(document.getElementById('cursor')).transitionProperty,
      cursorGlow: getComputedStyle(document.getElementById('cursor')).boxShadow,
      toastAnim: getComputedStyle(document.getElementById('toastBox')).animationName,
      findAnim: getComputedStyle(document.getElementById('findWidget')).animationName,
      inputGlow: getComputedStyle(document.getElementById('findInput')).boxShadow,
      panelAnim: getComputedStyle(document.getElementById('panelView')).animationName,
      focusDimOpacity: null,
    }};
    document.getElementById('eg2').style.display = 'flex';
    results.focusDimOpacity = getComputedStyle(document.getElementById('eg2')).opacity;
    document.getElementById('audit').textContent = JSON.stringify(results);
    return;
  }}

  const pauseAt = (el, ms) => {{
    if (!el) return;
    el.style.animationDelay = '-' + Math.round(ms) + 'ms';
    el.style.animationPlayState = 'paused';
  }};

  document.getElementById('findWidget').classList.remove('visible');
  document.getElementById('cursor').style.display = 'none';

  if (mode === 'palette') {{
    const qp = document.getElementById('quickPalette');
    if (p < 0.85) {{
      qp.style.display = 'block';
      pauseAt(qp, Math.min(180, (p / 0.35) * 180));
      const idx = Math.min(2, Math.floor(p * 3));
      [0, 1, 2].forEach(i => document.getElementById('qi' + i).classList.toggle('hi', i === idx));
    }}
  }} else if (mode === 'tabs') {{
    const t0 = document.getElementById('tab0');
    const t1 = document.getElementById('tab1');
    const t2 = document.getElementById('tab2');
    t2.style.display = 'flex';
    pauseAt(t2, Math.min(160, p * 220));
    [t0, t1, t2].forEach(t => t.classList.remove('active'));
    const activeTab = p < 0.4 ? t0 : (p < 0.72 ? t1 : t2);
    activeTab.classList.add('active');
    if (p > 0.55) {{
      document.getElementById('tabClose2').classList.add('sim-hover');
    }}
    const sheenStyle = document.createElement('style');
    sheenStyle.textContent = `.title .tabs-container > .tab.active::after {{ animation-delay: 0ms, -${{Math.round(p * 3200)}}ms !important; animation-play-state: paused !important; }}`;
    document.head.appendChild(sheenStyle);
  }} else if (mode === 'active_explorer') {{
    const rIdx = Math.min(5, Math.floor(p * 6));
    [0, 1, 2, 3, 4, 5].forEach(i => {{
      const row = document.getElementById('row' + i);
      row.classList.remove('selected', 'sim-hover');
      if (i === rIdx) {{
        row.classList.add('selected', 'sim-hover');
      }}
    }});
  }} else if (mode === 'cursor') {{
    const cur = document.getElementById('cursor');
    cur.style.display = 'block';
    const points = [
      [120, 44], [210, 44], [295, 68], [160, 92], [330, 92], [240, 116]
    ];
    const seg = p * (points.length - 1);
    const i0 = Math.min(points.length - 2, Math.floor(seg));
    const t = seg - i0;
    const x = points[i0][0] + (points[i0 + 1][0] - points[i0][0]) * t;
    const y = points[i0][1] + (points[i0 + 1][1] - points[i0][1]) * t;
    cur.style.left = Math.round(x) + 'px';
    cur.style.top = Math.round(y) + 'px';
  }} else if (mode === 'smooth_mode') {{
    const sb = document.getElementById('sidebar');
    const sbEase = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);
    sb.style.width = Math.round(135 + sbEase * 95) + 'px';
    const pnl = document.getElementById('bottomPanel');
    pnl.classList.add('open');
    const ph = Math.round(28 + Math.min(1, p * 1.35) * 96);
    pnl.style.height = ph + 'px';
    pnl.style.padding = '10px 16px';
    pauseAt(document.getElementById('panelView'), Math.min(170, p * 240));
    const sl = document.getElementById('slider');
    sl.classList.add('sim-active');
    sl.style.top = Math.round(12 + sbEase * 72) + 'px';
  }} else if (mode === 'find_popups') {{
    if (p < 0.36) {{
      const fw = document.getElementById('findWidget');
      fw.classList.add('visible');
      pauseAt(fw, Math.min(160, (p / 0.25) * 160));
    }} else if (p < 0.68) {{
      const hb = document.getElementById('hoverBox');
      hb.style.display = 'block';
      pauseAt(hb, Math.min(140, ((p - 0.36) / 0.22) * 140));
    }} else {{
      const sg = document.getElementById('suggestBox');
      sg.style.display = 'block';
      pauseAt(sg, Math.min(140, ((p - 0.68) / 0.22) * 140));
    }}
  }} else if (mode === 'activity_toasts') {{
    const idx = Math.min(3, Math.floor(p * 4));
    [0, 1, 2, 3].forEach(i => document.getElementById('act' + i).classList.remove('checked', 'sim-hover'));
    const curAct = document.getElementById('act' + idx);
    curAct.classList.add('checked', 'sim-hover');
    pauseAt(curAct.querySelector('.active-item-indicator'), ((p * 4) % 1) * 220);
    if (p > 0.25 && p < 0.75) {{
      document.getElementById('cmdCenter').classList.add('sim-hover');
    }}
    document.getElementById('sb' + (idx % 3)).classList.add('sim-hover');
    if (p > 0.2) {{
      const tb = document.getElementById('toastBox');
      tb.style.display = 'block';
      pauseAt(tb, Math.min(180, ((p - 0.2) / 0.25) * 180));
    }}
  }} else if (mode === 'focus_dimming') {{
    const eg1 = document.getElementById('eg1');
    const eg2 = document.getElementById('eg2');
    eg2.style.display = 'flex';
    const rightFocused = p >= 0.5;
    eg1.classList.toggle('active', !rightFocused);
    eg2.classList.toggle('active', rightFocused);
  }}
}})();
</script>
</body>
</html>
"""


def run_chrome_dump_dom(chrome_bin, url, work_dir):
    res = subprocess.run(
        [
            chrome_bin,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            f"--user-data-dir={work_dir}",
            "--virtual-time-budget=1200",
            "--dump-dom",
            url,
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    return res.stdout


def capture_frame(args):
    chrome_bin, html_uri, mode, progress, out_png = args
    with tempfile.TemporaryDirectory(prefix="ks_prof_") as prof:
        url = f"{html_uri}?mode={mode}&p={progress:.3f}"
        subprocess.run(
            [
                chrome_bin,
                "--headless=new",
                "--disable-gpu",
                "--no-sandbox",
                f"--user-data-dir={prof}",
                "--window-size=800,450",
                "--hide-scrollbars",
                f"--screenshot={out_png}",
                url,
            ],
            capture_output=True,
        )
    return out_png


def save_gif(out_path, frame_paths, duration_ms=115):
    rgb_imgs = [Image.open(p).convert("RGB") for p in frame_paths]
    # Build one shared 128-color palette across start, mid, and end keyframes for optimal delta compression
    sample_indices = sorted(set([0, len(rgb_imgs) // 3, (len(rgb_imgs) * 2) // 3, len(rgb_imgs) - 1]))
    w, h = rgb_imgs[0].size
    strip = Image.new("RGB", (w, h * len(sample_indices)))
    for i, idx in enumerate(sample_indices):
        strip.paste(rgb_imgs[idx], (0, i * h))
    master_pal = strip.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)

    pal_frames = [im.quantize(palette=master_pal, dither=Image.Dither.NONE) for im in rgb_imgs]
    pal_frames[0].save(
        out_path,
        save_all=True,
        append_images=pal_frames[1:],
        duration=[duration_ms] * len(pal_frames),
        loop=0,
        optimize=True,
    )


def main():
    chrome_bin = find_browser()
    generated_css = load_generated_css("KuroStack: Seinen Ink Dark", True)
    html = build_workbench_html(generated_css)

    for old_name in SUPERSEDED_GIFS:
        old_path = MEDIA_DIR / old_name
        if old_path.exists():
            old_path.unlink()
            print(f"REMOVED {old_name}")

    with tempfile.TemporaryDirectory(prefix="ks_ui8_") as tmp_dir:
        tmp_path = Path(tmp_dir)
        html_path = tmp_path / "workbench.html"
        html_path.write_text(html, encoding="utf-8")
        html_uri = html_path.as_uri()

        # Step A: Live CSS audit in Chromium Blink
        prof_audit = tmp_path / "prof_audit"
        prof_audit.mkdir()
        dom = run_chrome_dump_dom(chrome_bin, f"{html_uri}?mode=audit", str(prof_audit))
        m = re.search(r'<pre id="audit"[^>]*>(.*?)</pre>', dom, re.DOTALL)
        if not m:
            raise RuntimeError("Missing audit pre block in Chrome DOM output")
        audit = json.loads(m.group(1))
        print("LIVE_CHROMIUM_AUDIT:", json.dumps(audit))

        checks = {
            "paletteAnim": audit["paletteAnim"] == "kurostackPaletteIn",
            "tabAnim": audit["tabAnim"] == "kurostackTabIn",
            "tabAfterAnim": "kurostackSheen" in audit["tabAfterAnim"],
            "tabAfterZIndex": audit["tabAfterZIndex"] == "10",
            "tabAfterPointerEvents": audit["tabAfterPointerEvents"] == "none",
            "listRowTransform": "matrix(1, 0, 0, 1, 4, 0)" in audit["listRowTransform"],
            "listRowShadow": "255, 59, 92" in audit["listRowShadow"],
            "twistieTransition": "transform" in audit["twistieTransition"],
            "sidebarTransition": "width" in audit["sidebarTransition"],
            "hoverAnim": audit["hoverAnim"] == "kurostackPopIn",
            "suggestAnim": audit["suggestAnim"] == "kurostackPopIn",
            "sliderTransition": "opacity" in audit["sliderTransition"],
            "actCheckedAnim": audit["actCheckedAnim"] == "kurostackIconPop",
            "cursorTransition": "left" in audit["cursorTransition"] and "top" in audit["cursorTransition"],
            "cursorGlow": "255, 59, 92" in audit["cursorGlow"],
            "toastAnim": audit["toastAnim"] == "kurostackToastIn",
            "findAnim": audit["findAnim"] == "kurostackFindIn",
            "inputGlow": "255, 59, 92" in audit["inputGlow"],
            "panelAnim": audit["panelAnim"] == "kurostackPanelRise",
            "focusDimOpacity": abs(float(audit["focusDimOpacity"]) - 0.78) < 0.02,
        }
        failed = [k for k, v in checks.items() if not v]
        print(f"AUDIT_SUMMARY: {len(checks) - len(failed)}/{len(checks)} PASS")
        if failed:
            raise RuntimeError(f"Chromium CSS audit failed checks: {failed}")

        # Step B: Render 8 single-purpose 800x450 real-Chromium GIFs
        scenes = [
            ("palette", "css-command-palette.gif", 16),
            ("tabs", "css-tabs.gif", 16),
            ("active_explorer", "css-active-explorer.gif", 16),
            ("cursor", "css-cursor.gif", 16),
            ("smooth_mode", "css-smooth-mode.gif", 16),
            ("find_popups", "css-find-and-popups.gif", 18),
            ("activity_toasts", "css-activitybar-and-toasts.gif", 16),
            ("focus_dimming", "css-focus-dimming.gif", 14),
        ]
        tasks = []
        scene_frames = {}
        for mode, gif_name, n_frames in scenes:
            paths = []
            for idx in range(n_frames):
                out_png = tmp_path / f"{mode}_{idx:02d}.png"
                p_val = idx / max(1, n_frames - 1)
                tasks.append((chrome_bin, html_uri, mode, p_val, str(out_png)))
                paths.append(out_png)
            scene_frames[gif_name] = paths

        with ThreadPoolExecutor(max_workers=4) as pool:
            list(pool.map(capture_frame, tasks))

        tiles = []
        for _, gif_name, _ in scenes:
            paths = scene_frames[gif_name]
            for p in paths:
                if not p.exists():
                    raise RuntimeError(f"Missing Chrome screenshot: {p}")
            save_gif(MEDIA_DIR / gif_name, paths, duration_ms=115)
            pick = paths[len(paths) * 2 // 3]
            tiles.append(Image.open(pick).convert("RGB"))
            print(f"GIF {gif_name}: {(MEDIA_DIR / gif_name).stat().st_size} bytes")

        cols = 2
        rows = math.ceil(len(tiles) / cols)
        sheet = Image.new("RGB", (800 * cols, 450 * rows), (15, 15, 19))
        for idx, tile in enumerate(tiles):
            r, c = divmod(idx, cols)
            sheet.paste(tile, (c * 800, r * 450))
        sheet.save(SCRATCH_SHEET)
        print("CONTACT_SHEET_SAVED")


if __name__ == "__main__":
    main()
