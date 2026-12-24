---
name: anim-iris-shutter
description: "Geometric / pattern page-transition animation (pure HTML/CSS/JS, no deps). Use when you need a page-transition effect with a geometric / pattern feel — e.g. 作品インデックス／章送り／ギャラリー切替／ケーススタディ. 多枚葉のカメラ絞り（アイリス）を SVG で再現したページ／ビュー遷移。閉じる → 中身差替 → 開く の 3 フェーズ。架空映像レーベル **REEL ZERO** の short film index に組み込んだ実用デモ。"
---

# anim-iris-shutter (A·Tr · アイリスシャッター遷移)

Pure HTML + CSS + vanilla JS, **zero dependencies**. 多枚葉のカメラ絞り（アイリス）を SVG で再現したページ／ビュー遷移。閉じる → 中身差替 → 開く の 3 フェーズ。架空映像レーベル **REEL ZERO** の short film index に組み込んだ実用デモ。

## When to use / 使いどころ
- **EN:** a *page-transition* effect with a *geometric / pattern* feel.
- **JP:** 幾何学・パターン × ページ遷移。推奨配置: 作品インデックス／章送り／ギャラリー切替／ケーススタディ

## Bundled assets / 同梱アセット
This skill folder is the reference implementation — copy from these files:
- `index.html` — full working demo (open to preview)
- `style.css` — component styles
- `script.js` — the self-contained logic
- `README.md` — full human-facing doc (JP): mechanism, accessibility, constraints

## How to apply / 組み込み手順
Copy the component CSS block from `style.css` and the script from `script.js` (no build step), then follow the markup/parameters below.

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

## Customize / カスタマイズ
### カスタマイズ可能な属性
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

### カスタマイズ可能な CSS 変数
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

## 流用するときの決まり / Rules when reusing
- **使う所 / Where:** 見ているものが丸ごと替わる区切り（作品送り・章送り・頁の切り替え）。1 回に約 1.1 秒かかるので、何度も行き来する作業画面・見比べる一覧・入力欄には使わない。1 画面に 1 つ。 / For hard cuts between whole views. About 1.1 s per change, so not for task screens, comparison lists or forms. One per screen.
- **枚数と文字 / Count & text:** 作品は 3〜8 本、札は 4 本まで 1 段。枠の高さはいちばん長い作品に合うので、文の長さをそろえる。題名は 2 行・英字 22 字まで。 / 3–8 items. The frame takes the tallest item's height, so keep texts even. Titles up to two lines.
- **指 / Touch:** 横になぞると羽根が指に付いて閉じ、離すと次へ開く（足りなければ戻る）。絵を軽く押すと、押した所へ閉じる。縦の流しと拡大を止めないので `touch-action:pan-y pinch-zoom` を消さない。マウスでなぞれるのは `.film-visual` の上だけ（文字は選べるまま）。写真を置くなら `<img draggable="false">`。 / The blades follow a sideways drag, then commit or spring back. Keep `touch-action`. With a mouse only `.film-visual` drags, so text stays selectable.
- **動きを減らす設定 / Reduced motion:** 羽根は出さず、中身をその場で替えて .25 秒だけフェードする。足した動きは `@media (prefers-reduced-motion:no-preference)` の中に書く。 / No blades: content swaps in place with a short fade.
- **軽さ / Cost:** 毎コマ動く JS は無い。大きさを測るのは動き始めの 1 回だけで、動くのは羽根の `transform`。繰り返す動きは 1 つも無く、開いたあとの絵は 5 秒で止まる。長く動かすものは押してから・終わりのある回数で付ける。 / No per-frame JS and no endless loops. One measurement per run; only blade transforms move.
- **やってはいけないこと / Don't:** 差し替えは必ず `transition()` の中で行う（外で替えると、替わる瞬間が見える）。`[data-iris-target]` から中身をはみ出させない（はみ出した所は羽根に隠れず、替わる瞬間が見える）。動いている間にボタンを `disabled` にしない（選択の位置が失われる）。 / Swap only inside `transition()`, keep content inside the target, never disable buttons mid-run.

---
> Full mechanism, accessibility and known constraints: see **`README.md`** / 詳細・機構・アクセシビリティは README.md 参照。
