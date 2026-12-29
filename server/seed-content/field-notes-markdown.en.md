# How Notes Are Written: Markdown, Images and Video

> A note for the workshop keeper — and a quick manual for the new admin. You don't need complicated syntax: headings, paragraphs, images and video links cover almost everything.

## The everyday bits

Articles are written in Markdown in the admin. The source is on the left and the preview is one click away. The essentials:

```md
## A section heading

A normal paragraph. **Bold** uses two asterisks, *emphasis* uses one.

- First item
- Second item

> A pull quote

[A link](https://example.com)
```

## Adding images

Use “Insert image” in the toolbar, choose a local file, and the admin resizes it and inserts something like:

```md
![Alt text](/uploads/2026/12/example.webp)
```

Images scale to the article width and open in a lightbox on phones. Pasting an image file into the editor works too.

![A backup view of the workshop at night](/assets/img/fallback-room.jpg)

## Video: paste the link, play it here

Put a video link **on its own line** and it becomes an inline player after publishing. Bilibili links and direct MP4 / WebM files both work; `[video](url)` is accepted too:

```md
https://www.bilibili.com/video/BV1b6Lg6SEAa/

[video](https://www.bilibili.com/video/BV1UzMh6xEnK/)

[video](/uploads/demo/launcher-modes-slowmo.mp4)
```

For long videos, host them on Bilibili and embed the link. For short clips uploaded here, keep them to a few tens of MB to stay light on bandwidth.

## Before publishing

1. Finish at least one language version; if English is not ready, the English page falls back to Chinese for now.
2. Keep the slug lowercase with hyphens, and try not to change it after publishing.
3. Drafts never appear in the public list. Switch to “Published” only when you're happy with it.
4. Use a landscape cover image; it crops more reliably on phones.

Want another kind of formatting? [Leave me a note](/en/contact).
