# A·Tr · アイリスシャッター遷移

> 多枚葉のカメラ絞り（アイリス）を SVG で再現したページ／ビュー遷移。閉じる → 中身差替 → 開く の 3 フェーズ。架空映像レーベル **REEL ZERO** の short film index に組み込んだ実用デモ。

**Live demo**: https://torifo.github.io/animation-iris-shutter/

![動きの見本](./preview.gif)

## 概要

| 項目 | 内容 |
|---|---|
| ジャンル | A · 幾何 |
| 用途 | Tr · ページ遷移 |
| 主な参考 | Awwwards SOTD（カメラ絞り系遷移）/ Igloo Inc |
| 依存 | なし（Pure HTML + CSS + Vanilla JS、SVG のみ） |
| 推奨配置 | 作品インデックス／章送り／ギャラリー切替／ケーススタディ |


## スキルとして導入 / Install as a skill

このリポジトリは Claude Code / Codex CLI 共通の **`SKILL.md`**（オープン標準）を同梱しており、AI エージェントのスキルとして使えます。リポジトリ自体をスキルディレクトリへリンクするだけです。

This repo ships a cross-agent **`SKILL.md`** (open standard) usable by both Claude Code and Codex CLI. Just link the repo into the agent's skills directory.

```bash
# Claude Code
ln -s "$(pwd)" ~/.claude/skills/anim-iris-shutter
# Codex CLI
ln -s "$(pwd)" ~/.codex/skills/anim-iris-shutter
```

エージェントを再起動すると `description` に基づき自動でマッチします（スキル名: `anim-iris-shutter`）。
Restart the agent; it is matched automatically by the skill's `description` (skill name: `anim-iris-shutter`).

## 仕組み（3 フェーズ）

| フェーズ | 羽根の回転 | 中身 |
|---|---|---|
| 既定（open） | 外向きに約 71° 逃げ、枠の外へ出切っている | アクティブ |
| ① closing | 0° へ（縁が中心を通り、穴が無くなる） | アクティブのまま |
| 〔swap〕 | 0°（覆い切った状態でホールド） | 差し替え |
| ② opening | 0° → 約 71°（絞り穴が広がる） | 新アクティブ |

羽根 1 枚は、縁の支点（`transform-origin: 106px 0`、中心からいちばん遠い角までを 100 とした長さ）で回る広い面。全部の面に囲まれて残った所が、羽根の枚数と同じ角の絞り穴になる。穴の半径は `sin(回転角)` に比例し、0° で全部の縁が中心を通るので、すき間なく閉じ切る。stagger で少しずつ遅らせ、機械的な絞り機構の質感を出す。

絞りの中心は、画面に見えている所の真ん中（絵を押したときは、押した所）。枠が画面より高いスマホでも、閉じる穴が見える。横になぞっている間は、指の動いた量がそのまま穴の半径になる。

## 組み込み手順

### 1. 2 ファイルをコピー

`style.css` の `COMPONENT ここから` 〜 `COMPONENT ここまで` と、`script.js` の IIFE 全体を移植先へ。
絞りだけを使うなら、CSS は印の中の「1. 絞りの本体」で足りる。外の変数（`--hi`・`--mono`・`--serif`）は、無くても動く値を添えてある。

### 2. マークアップ

絞りだけ（中身は何でもよい。差し替えは `transition()` で）:

```html
<div data-iris>
  <div data-iris-target> ... </div>
</div>
```

作品一覧（なぞる・押す・札・PREV / NEXT・← → まで付く。全部入りの実物は `index.html`）:

```html
<section class="reel" data-iris aria-label="作品一覧">
  <div class="reel-stage">
    <div class="reel-topbar">
      <span class="rp-track" aria-hidden="true"><i data-progress-bar></i></span>
      <p class="reel-counter" aria-live="polite" aria-atomic="true"><span data-counter-current>01</span> / <span data-counter-total>03</span><span class="reel-sr" data-counter-title></span></p>
    </div>

    <div class="reel-frame" data-iris-target>
      <article class="film is-active" data-film>
        <div class="film-visual"> ... </div>
        <div class="film-text"><h2 class="film-title" data-reveal>Title</h2> ... </div>
      </article>
      <article class="film" data-film> ... </article>
      <article class="film" data-film> ... </article>
    </div>

    <nav class="reel-thumbs" aria-label="作品を選ぶ">
      <button class="thumb" type="button" data-film-idx="0" aria-current="true"> ... </button>
      <!-- 作品の数だけ -->
    </nav>

    <div class="reel-controls">
      <button class="rn-btn" type="button" data-iris-prev>PREV</button>
      <button class="rn-btn" type="button" data-iris-next>NEXT</button>
    </div>
  </div>
</section>
```

### 3. API（任意 JS から呼ぶ場合）

`data-iris` 要素に `_iris` が生える。

```js
const iris = document.querySelector('[data-iris]')._iris;

// 閉じる → 差し替え → 開く。Promise を返せば、終わるまで閉じたまま待つ
iris.transition(async () => {
  // ここで DOM 差し替え、route 切替、img.src 入れ替え 等
});

// その所だけを残して絞り、ひと呼吸おいて開く
iris.spot(document.querySelector('.film-schedule'));
```

閉じ切る前に重ねて呼ぶと、あとの差し替えだけが走る（連打しても、閉じるのは 1 回）。差し替えが失敗しても、絞りは必ず開く。

## カスタマイズ可能な属性

| データ属性 | 役割 | デフォルト | 範囲 |
|---|---|---|---|
| `data-iris-blades` | 羽根の枚数 | `6` | 3〜12 |
| `data-iris-close` | 閉じる総時間（最後の羽根まで含む、ms） | `440` | 80〜2000 |
| `data-iris-hold` | 閉じ切ってから開くまでの間（ms） | `120` | 0〜1200 |
| `data-iris-open` | 開く総時間（ms） | `520` | 80〜2000 |
| `data-iris-stagger` | 隣の羽根との遅れ（ms） | `12` | 0〜200 |

作品（`data-film`）の中で使う属性:

| 属性 | 付ける所 | 働き |
|---|---|---|
| `data-iris-toggle="class 名"` | ボタン | 閉じ切ったところで、その作品に class を付け外しする（見本：PLAY TRAILER） |
| `data-iris-spot="CSS の選び方"` | ボタン | その作品の中の 1 か所だけを残して絞る（見本：TICKETS） |
| `data-reveal` | 題名 | 開くたびに 1 文字ずつ立ち上がる。読み上げは元の文のまま |

## カスタマイズ可能な CSS 変数

| 変数 | 役割 | デフォルト |
|---|---|---|
| `--iris-blade` | 羽根の色（=閉じ切ったときの画面色） | `#0a0a0a` |
| `--iris-edge` | 羽根の縁の線と、縁に沿った光 | `rgba(255,255,255,.34)` |
| `--iris-ease` | 羽根 1 枚ごとの easing | `cubic-bezier(.4,0,.2,1)` |

### よくある調整例

```css
/* 速くキレよく */
.reel{ --iris-ease:cubic-bezier(.85,0,.15,1); }

/* 白いシャッター（光学レンズ的） */
.reel{ --iris-blade:#f4f3ee; --iris-edge:rgba(0,0,0,.3); }
```

```html
<!-- 8 枚葉で、より丸い穴 -->
<div data-iris data-iris-blades="8"> ... </div>
```

## アクセシビリティ

- `prefers-reduced-motion: reduce` 時は SVG アイリスを表示せず、作品のフェード（.25 秒）で差し替える。繰り返す動きは、ふだんから無い
- `← / →` キーで作品遷移。選んでいる場所が一覧の中ならその一覧に、どこも選んでいなければ画面に見えている一覧に効く（input / textarea / contenteditable と、Alt・Ctrl・⌘ との組み合わせでは無視）
- 遷移中もボタンは押せる。閉じ切る前に押し直すと、あとから選んだ作品が開く
- 選んでいる札は `aria-current`、何本目の何という作品かは `aria-live` で伝える。1 文字ずつに分けた題名は、元の文で 1 回だけ読まれる。SVG は `aria-hidden`
- 作品の中のボタンを選んだまま送ると、選択は次の作品の題名へ移る

## 制約 / 既知の挙動

- 各作品は DOM 常駐。非アクティブは `visibility:hidden`。枠の高さは、いちばん長い作品に合う。JS が動かないときは、全作品を縦に並べて見せる
- `data-iris-close`/`-open` は **stagger を含めた総時間**。最後の羽根は `total - (blades-1) * stagger` で動く
- 部品が画面の外にあるうちに読み込まれると、閉じて待ち、画面の中ほどまで来たときに 1 回だけ開く。はじめから見えているときは、いちど閉じて開く
- 下の札などを押したとき、枠の上半分が画面の外なら、閉じている間に枠の頭まで戻す
- still cut は実写画像を持たず、レイヤー化した CSS グラデーション + 走査線で代用

## 変更履歴

- **v0.2** — 羽根の形を作り直し（枠の隅まで閉じ切り、開くと枠の外へ出切る）。横になぞる・絵を押す操作、`spot()`、`data-iris-toggle` / `-spot` を追加。stagger の既定を 32 → 12 に。
- **v0.1** — 初版。SVG 6 枚葉アイリス、REEL ZERO short film index、4 作品 + クリック/← → 操作。

## ライセンス

[MIT](LICENSE) © 2026 torifo

ANIMATION DESIGN STUDY の一部として公開（コピペ自由）。
