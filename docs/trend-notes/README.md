# Trend notes

Your own research log of **formats** you saw on Instagram or TikTok. It is written by you, or by Claude through the [`trend-hunt`](../../skills/trend-hunt/SKILL.md) skill in your own browser, and it stays yours.

## What belongs here
- One short entry per post you studied: date, platform, public handle, format, the **shape** of the hook in your own words, length, visual style, sound, caption habit, why it might work (a guess), and which of this kit's styles or funnel stages could use the idea.
- Numbers only as "shown on screen on [date], unverified".

## What does not
- Downloaded or re-uploaded videos, images, audio or transcripts. Nothing belongs here that you could not have written from memory.
- Copied captions, scripts or jokes (a few words at most), a creator's characters, or personal details of anyone.
- Links to media files, signed links, e-mail addresses, tokens.
- Claims about performance.

## How
- Copy the entry from [TEMPLATE.md](TEMPLATE.md), or run `python skills/trend-hunt/scripts/log_note.py --help`. The helper writes `docs/trend-notes/YYYY-MM.md`, refuses long fields and anything that looks like a media link, e-mail or credential.
- Review the notes with Claude before a film. A good note becomes a hook shape in [HOOKS-AND-STORY.md](../HOOKS-AND-STORY.md) or an idea in [FUNNEL.md](../FUNNEL.md); never a copy.
- Platform terms may restrict automated browsing. Read them and decide for yourself ([REFERENCES.md](../REFERENCES.md#10-platform-sources)).

Monthly files in this folder are your private log: if you publish your fork, check whether you want to include them.
